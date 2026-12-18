// A slot has a current snapshot and a checkpoint from before its last day or replacement.
const FarmStore=(V=>{
 'use strict'
 function create(env,demo,onWarning,onChange){
  let db=null,storage=null,chain=Promise.resolve(),failed=false
  const conflicts=new Set(),originals=[null,null,null],damaged=[null,null,null]
  const records=[null,null,null],revs=[0,0,0],keys=[0,1,2].map(i=>(demo?'valley.demo.2.':'moloko.valley.2.')+i)
  const warn=msg=>{if(!failed)onWarning(msg);failed=true}
  const request=req=>new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})
  // Keep the release checkpoint outside the rolling day pair, even after replacing a farm.
  // Never upgrade an occupied slot in place until this copy has survived a read-back.
  async function archive(i,state,salvage=false){
   const kind=salvage?'recovered-raw':'before-v3',id=kind+'-'+i,key=keys[i]+'.'+kind
   let raw
   if(db&&sources[i]==='db'){
    const tx=db.transaction('farms',state?'readwrite':'readonly'),os=tx.objectStore('farms')
    await new Promise((resolve,reject)=>{
     const get=os.get(id)
     get.onsuccess=()=>{
      raw=get.result
      if(!raw&&state)os.add(state,id)
     }
     tx.onabort=()=>reject(Error('archive'))
     tx.oncomplete=resolve
    })
    if(!raw&&state)raw=await request(db.transaction('farms').objectStore('farms').get(id))
   }else if(storage){
    if(!storage.getItem(key)&&state)storage.setItem(key,JSON.stringify(state))
    raw=JSON.parse(storage.getItem(key)||'null')
   }
   if(raw&&salvage)damaged[i]=raw
   else if(raw){V.validate(raw);originals[i]=raw}
   if(state&&!raw)throw Error('archive')
  }
  const copy=x=>JSON.parse(JSON.stringify(x))
  const committed=[null,null,null],sources=[null,null,null],branches=[null,null,null],pending=[0,0,0],errors=['','','']
  const lastWritten=[null,null,null],hasSlot=i=>Number.isInteger(i)&&i>=0&&i<3
  const signal=i=>onChange?.(i)
  const fallback=()=>!demo&&!db&&!!storage
  function status(i){
   const reason=errors[i]||(failed?'unavailable':'')
   return {saving:pending[i]>0,at:committed[i]?.at||0,reason,source:sources[i],fallback:fallback(),dirty:records[i]!==committed[i]}
  }
  async function fetchItem(i,source){
   if(source==='db')return (await request(db.transaction('farms').objectStore('farms').get(i)))??null
   const raw=storage?.getItem(keys[i])
   if(!raw)return null
   try{return JSON.parse(raw)}catch{return raw}
  }
  function decode(raw){
   const item=copy(raw)
   if(!item||typeof item!=='object'||item.state?.v>3)throw Error('bad slot')
   let original=item.state,unsafe=null,recovered=false
   try{item.state=V.validate(original)}catch{
    if(!item.backup)throw Error('no backup')
    unsafe=raw;recovered=true;original=item.backup
    item.state=V.validate(original);item.backup=null
   }
   for(const key of ['backup','returnPoint'])if(item[key]){
    try{item[key]=V.validate(item[key])}catch{unsafe=raw;delete item[key]}
   }
   if(item.weeks){
    try{V.checkWeeks(item.weeks,item.state)}catch{delete item.weeks}
   }
   if(!Number.isSafeInteger(item.rev)||item.rev<0)item.rev=0
   return {item,original,unsafe,recovered}
  }
  function variant(source,raw){
   try{return {source,raw,...decode(raw)}}catch{return {source,raw,item:{broken:true}}}
  }
  async function activate(i,v){
   const {source,raw,item,original,unsafe,recovered}=v
   sources[i]=source;lastWritten[i]=raw;conflicts.delete(i);errors[i]=''
   originals[i]=damaged[i]=null
   committed[i]=records[i]=item;revs[i]=item.rev||0
   if(item.broken){
    damaged[i]=raw;errors[i]='damaged';conflicts.add(i)
    onWarning('Не удалось прочитать хозяйство № '+(i+1)+'. Его данные защищены от замены.')
    return false
   }
   if(recovered)onWarning('В хозяйстве № '+(i+1)+' основная копия повреждена. Восстановили предыдущую версию фермы.')
   try{
    await archive(i,[1,2].includes(original.v)?original:null)
    await archive(i,unsafe,true)
   }catch{
    conflicts.add(i);errors[i]='archive'
    onWarning('Не удалось проверить копию до обновления. Хозяйство № '+(i+1)+' можно скачать. Запись приостановлена.')
   }
   return true
  }
  // Page teardown can cancel IDB before its read/compare/write callback.
  // Hand off only ordinary saves. A staged import or difficulty change must
  // never be applied after the fact. The full base is checked at read time
  // and again inside put, never inferred from a timestamp or a revision.
  const queued=keys.map(()=>new Set()),handoffs=[null,null,null]
  const exitKey=i=>keys[i]+'.leaving.'+sources[i]
  function exitStore(){
   try{return storage||env.sessionStorage}catch{return storage}
  }
  function clearExit(i,text){
   const store=exitStore(),key=exitKey(i)
   try{if(store?.getItem(key)===text)store.removeItem(key)}catch{}
  }
  function shelter(i){
   const item=records[i]
   if(!hasSlot(i)||blocked(i)||!queued[i].has(item))return false
   try{
    const store=exitStore(),prior=store.getItem(exitKey(i))
    if(prior&&prior!==handoffs[i]?.text)return false
    if(prior&&handoffs[i]?.item===item)return true
    const text=JSON.stringify({item,source:sources[i],bases:[lastWritten[i],...[...queued[i]].filter(v=>v!==item)]})
    store.setItem(exitKey(i),text)
    handoffs[i]={item,text}
    return true
   }catch{return false}
  }
  async function resumeWrite(i,raw){
   let text,item
   try{
    text=exitStore()?.getItem(exitKey(i))
    if(!text)return raw
    if(raw&&decode(raw).unsafe)return raw
    const pending=JSON.parse(text),current=JSON.stringify(raw)
    if(pending.source&&pending.source!==sources[i])return raw
    if(!pending.bases.some(base=>JSON.stringify(base)===current)){
     clearExit(i,text)
     return raw
    }
    item=pending.item
    if(item.state.v>3)return raw
    if(item.state.v!==3||!Number.isSafeInteger(item.rev)||item.rev<=(raw?.rev||0)||
       !Number.isSafeInteger(item.at)||item.at<=0||decode(item).unsafe){
     clearExit(i,text)
     return raw
    }
   }catch{
    if(text&&(!raw||!variant(sources[i],raw).item.broken))clearExit(i,text)
    return raw
   }
   try{
    await put(i,item,raw,text)
    clearExit(i,text)
    return item
   }catch{
    // Another tab may have finished saving while this page was opening.
    const fresh=await fetchItem(i,sources[i])
    if(JSON.stringify(fresh)!==JSON.stringify(raw))clearExit(i,text)
    else onWarning('Последняя запись при выходе не завершилась. Открыли сохраненную копию фермы № '+(i+1)+'.')
    return fresh
   }
  }
  async function open(){
   try{storage=demo?env.sessionStorage:env.localStorage}catch{}
   if(!demo)try{
    const req=env.indexedDB.open('moloko-valley',1)
    req.onupgradeneeded=()=>{req.result.createObjectStore('farms')}
    db=await request(req);db.onversionchange=()=>db.close()
   }catch{}
   for(let i=0;i<3;i++){
    sources[i]=db?'db':'local'
    try{
     let a=db?await fetchItem(i,'db'):null
     let b=null
     if(storage)try{b=await fetchItem(i,'local')}catch(e){if(!db)throw e}
     // These databases do not share a revision sequence. Do not promote or
     // replace either branch solely because its number or timestamp is larger.
     const payload=x=>JSON.stringify(x?.state?[x.state,x.backup,x.returnPoint,x.weeks]:x)
     // An interrupted write belongs to exactly one store. Compare only
     // against that store, then let the player choose between both copies.
     if(a&&b){
      sources[i]='db';a=await resumeWrite(i,a)
      sources[i]='local';b=await resumeWrite(i,b)
      sources[i]='db'
     }
     if(a&&b&&payload(a)!==payload(b)){
      branches[i]=[variant('db',a),variant('local',b)]
      records[i]={diverged:true};conflicts.add(i);errors[i]='branches'
      onWarning('В месте № '+(i+1)+' две разные копии. Выберите нужную в разделе хозяйств.')
     }else{
      if(!a&&b)sources[i]='local'
      // Do not resolve a split store on behalf of the player.
      const raw=a&&b?a:await resumeWrite(i,a||b)
      if(raw)await activate(i,variant(sources[i],raw))
     }
    }catch{
     conflicts.add(i);errors[i]='read';records[i]={broken:true}
     onWarning('Не удалось открыть место № '+(i+1)+'. Данные остались без изменений.')
    }
   }
   if(!records.some(Boolean)&&storage)try{
    const old=JSON.parse(storage.getItem(demo?'valley.demo.1':'valley.mobile.3')||'null')
    if(old?.v===1){const upgraded=V.validate(old);await archive(0,old);await save(0,upgraded,true)}
   }catch{onWarning('Не удалось перенести старую ферму. Сохранили исходные данные.')}
   if(!db&&!storage)warn('Браузер запретил хранение данных. Скачайте ферму перед выходом.')
   return records
  }
  function put(i,item,expected,resuming=''){
   // The compare and write are in the same IDB transaction. For the
   // synchronous fallback, use the origin lock as well when available.
   const changed=fresh=>{
    const found=JSON.stringify(fresh??null)
    return found!==JSON.stringify(expected??null)&&found!==JSON.stringify(item)
   }
   if(sources[i]==='db')return new Promise((resolve,reject)=>{
    const tx=db.transaction('farms','readwrite'),os=tx.objectStore('farms')
    const current=os.get(i)
    let stale=false
    tx.oncomplete=resolve
    tx.onabort=()=>reject(stale?new Error('conflict'):tx.error||new Error('store'))
    current.onsuccess=()=>{
     if(changed(current.result)){stale=true;tx.abort();return}
     os.put(item,i)
    }
   })
   if(!storage)throw Error('no storage')
   const write=()=>{
    const fresh=JSON.parse(storage.getItem(keys[i])||'null')
    if(changed(fresh))throw Error('conflict')
    const json=JSON.stringify(item)
    try{storage.setItem(keys[i],json)}catch(error){
     // The fallback and its handoff share a quota. Under the same origin
     // lock, free only our own temporary copy and retry synchronously.
     const text=resuming||handoffs[i]?.text
     if(error.name!=='QuotaExceededError'||!text||storage.getItem(exitKey(i))!==text)throw error
     clearExit(i,text)
     try{storage.setItem(keys[i],json)}catch(e){
      try{if(!storage.getItem(exitKey(i)))storage.setItem(exitKey(i),text)}catch{}
      throw e
     }
    }
    if(storage.getItem(keys[i])!==json)throw Error('store')
   }
   return !demo&&env.navigator?.locks?env.navigator.locks.request(keys[i],write):write()
  }
  function enqueue(i,item,stage=false){
   if(!stage)queued[i].add(item)
   pending[i]++;signal(i)
   chain=chain.then(async()=>{
    try{
     if(failed||conflicts.has(i)||errors[i])return false
     try{await put(i,item,lastWritten[i])}catch(e){
      // An optional replay must not block the real farm on small devices.
      if(e.name!=='QuotaExceededError'||!item.weeks)throw e
      delete item.weeks
      await put(i,item,lastWritten[i])
     }
     lastWritten[i]=item;committed[i]=item
     if(handoffs[i]?.item===item){
      clearExit(i,handoffs[i].text);handoffs[i]=null
     }
     if(stage){records[i]=item;revs[i]=item.rev}
     if(branches[i]){
      const j=branches[i].findIndex(v=>v.source===sources[i])
      branches[i][j]=variant(sources[i],item)
     }
     return true
    }catch(e){
     // A new copy is optional. Never claim the apparently free slot (or
     // disable it forever) if the transaction did not create that copy.
     if(stage&&!records[i]){
      if(e.message==='conflict'){
       try{
        const fresh=await fetchItem(i,sources[i])
        if(fresh)await activate(i,variant(sources[i],fresh))
       }catch{
        conflicts.add(i);errors[i]='read';records[i]={broken:true}
       }
       onWarning('Место № '+(i+1)+' заняли в другой вкладке. Обе фермы остались без изменений.')
      }else onWarning('Копия в месте № '+(i+1)+' не записана. Освободите место в браузере или скачайте файл. Исходная ферма не изменилась.')
     }else if(e.message==='conflict'){
      conflicts.add(i);errors[i]='conflict'
      onWarning('Хозяйство № '+(i+1)+' изменено в другой вкладке. Можно скачать свою копию или открыть записанную.')
     }else{
      errors[i]='write'
      onWarning('Не удалось записать хозяйство № '+(i+1)+'. Повторите запись или скачайте файл.')
     }
     return false
    }finally{queued[i].delete(item);pending[i]--;signal(i)}
   })
   return chain
  }
  function save(i,state,replacing=false,stage=false){
   if(!hasSlot(i))throw Error('Unknown slot')
   const old=records[i]
   if(old?.broken||old?.diverged)return Promise.resolve(false)
   let snapshot
   try{snapshot=V.validate(copy(state))}catch{
    errors[i]='invalid';signal(i)
    onWarning('Новая копия не прошла проверку. Последнее сохранение осталось без изменений.')
    return Promise.resolve(false)
   }
   if(errors[i]==='invalid')errors[i]=''
   if(!replacing&&!stage&&old?.state&&JSON.stringify(snapshot)===JSON.stringify(old.state))return chain.then(()=>!errors[i]&&!failed)
   const item={rev:revs[i]+1,at:Date.now(),state:snapshot,
    backup:old?.state&&(replacing||snapshot.day!==old.state.day)?old.state:old?.backup||null}
   const weeks=V.weekHistory(replacing?null:old,snapshot)
   if(weeks)item.weeks=weeks
   if(!replacing&&old?.returnPoint)item.returnPoint=old.returnPoint
   if(stage&&old?.state&&!replacing)item.returnPoint=old.returnPoint||old.state
   // Ordinary saves follow the latest in-memory game even after a failure.
   // A mode change becomes visible only after a successful durable commit.
   if(!stage){records[i]=item;revs[i]=item.rev}
   return enqueue(i,item,stage)
  }
  async function retry(i){
   await chain
   if(!hasSlot(i)||conflicts.has(i)||!records[i]?.state||failed||errors[i]==='invalid')return false
   errors[i]=''
   if(records[i]===committed[i]){signal(i);return true}
   const item={...records[i],at:Date.now(),rev:(committed[i]?.rev||0)+1}
   records[i]=item;revs[i]=item.rev
   return enqueue(i,item)
  }
  async function select(i,source){
   await chain
   if(!hasSlot(i)||!branches[i]?.some(v=>v.source===source))return false
   try{
    const fresh=await fetchItem(i,source)
    if(!fresh)return false
    return activate(i,variant(source,fresh))
   }catch{return false}
  }
  async function latest(i){
   await chain
   if(!hasSlot(i)||!['conflict','invalid'].includes(errors[i]))return false
   try{
    const fresh=variant(sources[i],await fetchItem(i,sources[i]))
    if(fresh.item.broken)return false
    return activate(i,fresh)
   }catch{return false}
  }
  const blocked=i=>failed||conflicts.has(i)||!!errors[i]
  return {records,originals,damaged,branches,committed,open,save,shelter,retry,select,latest,status,flush:()=>chain,blocked,
   get failed(){return failed||conflicts.size>0||errors.some(Boolean)},get fallback(){return fallback()},
   get mode(){return db?'IndexedDB':demo?'Демоверсия':'Браузер'}}
 }
 return {create}
})(typeof module==='undefined'?ValleySaves:require('./saves.js'))
if(typeof module!=='undefined')module.exports=FarmStore
