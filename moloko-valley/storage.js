// A slot has a current snapshot and a checkpoint from before its last day or replacement.
const FarmStore=(V=>{
 'use strict'
 function create(env,demo,onWarning){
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
   if(db){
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
  async function open(){
   try{storage=demo?env.sessionStorage:env.localStorage}catch{}
   if(!demo)try{
    const req=env.indexedDB.open('moloko-valley',1)
    req.onupgradeneeded=()=>{req.result.createObjectStore('farms')}
    db=await request(req);db.onversionchange=()=>db.close()
   }catch{}
   for(let i=0;i<3;i++){
    try{
     let item
     if(db)item=await request(db.transaction('farms').objectStore('farms').get(i))
     if(!item&&storage)item=JSON.parse(storage.getItem(keys[i])||'null')
     if(!item)continue
     revs[i]=item.rev||0
     let original=item.state,unsafe
     if(original?.v>3)throw Error('future version')
     try{item.state=V.validate(original)}catch{
      if(!item.backup)throw Error('bad slot')
      unsafe={...item}
      original=item.backup
      item.state=V.validate(original);item.backup=null
      onWarning('В хозяйстве № '+(i+1)+' основная копия повреждена. Восстановили предыдущую версию фермы.')
     }
     if(item.backup)try{item.backup=V.validate(item.backup)}catch{unsafe={...item,state:original};item.backup=null}
     records[i]=item
     try{
      await archive(i,[1,2].includes(original.v)?original:null)
      await archive(i,unsafe,true)
     }catch{
      conflicts.add(i)
      onWarning('Не удалось проверить копию до обновления. Хозяйство № '+(i+1)+' можно скачать. Запись в него приостановлена.')
     }
    }catch{
     try{damaged[i]=(db&&await request(db.transaction('farms').objectStore('farms').get(i)))||storage?.getItem(keys[i])}catch{}
     conflicts.add(i);records[i]={broken:true};onWarning('Не удалось прочитать хозяйство № '+(i+1)+'. Его данные не заменены.')}
   }
   if(!records.some(Boolean)&&storage)try{
    const old=JSON.parse(storage.getItem(demo?'valley.demo.1':'valley.mobile.3')||'null')
    if(old?.v===1){const upgraded=V.validate(old);await archive(0,old);await save(0,upgraded,true)}
   }catch{onWarning('Не удалось перенести старую ферму. Сохранили исходные данные.')}
   if(!db&&!storage)warn('Браузер запретил хранение данных. Скачайте ферму перед выходом.')
   return records
  }
  function put(i,item,expected){
   if(db)return new Promise((resolve,reject)=>{
    const tx=db.transaction('farms','readwrite'),os=tx.objectStore('farms')
    const current=os.get(i)
    tx.oncomplete=resolve
    tx.onabort=()=>reject(new Error(tx.error?'store':'conflict'))
    current.onsuccess=()=>{
     if(current.result&&(current.result.rev??0)!==expected){tx.abort();return}
     os.put(item,i)
    }
   })
   if(!storage)throw Error('no storage')
   const fresh=JSON.parse(storage.getItem(keys[i])||'null')
   if(fresh&&(fresh.rev??0)!==expected)throw Error('conflict')
   storage.setItem(keys[i],JSON.stringify(item))
  }
  function save(i,state,replacing=false){
   if(!Number.isInteger(i)||i<0||i>2)throw Error('Unknown slot')
   const old=records[i],expected=revs[i]
   if(old?.broken)return Promise.resolve(false)
   const snapshot=JSON.parse(JSON.stringify(state))
   try{V.validate(snapshot)}catch{
    onWarning('Новая копия не прошла проверку. Последнее сохранение осталось без изменений.')
    return Promise.resolve(false)
   }
   const item={rev:++revs[i],at:Date.now(),state:snapshot,
    backup:old?.state&&(replacing||snapshot.day!==old.state.day)?old.state:old?.backup||null}
   records[i]=item
   chain=chain.then(async()=>{
    if(failed||conflicts.has(i))return false
    try{await put(i,item,expected);return true}catch(e){
     if(e.message==='conflict'){
      conflicts.add(i)
      onWarning('Хозяйство № '+(i+1)+' изменено в другой вкладке. Скачайте текущую копию и обновите страницу. Остальные хозяйства сохраняются.')
     }else warn('Не удалось сохранить в браузере. Скачайте ферму из меню сохранений.')
     return false
    }
   })
   return chain
  }
  return {records,originals,damaged,open,save,flush:()=>chain,blocked:i=>failed||conflicts.has(i),get failed(){return failed||conflicts.size>0},get mode(){return db?'IndexedDB':demo?'Демоверсия':'Браузер'}}
 }
 return {create}
})(typeof module==='undefined'?ValleySaves:require('./saves.js'))
if(typeof module!=='undefined')module.exports=FarmStore
