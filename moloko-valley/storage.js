// A slot has a current snapshot and a checkpoint from before its last day or replacement.
const FarmStore=(V=>{
 'use strict'
 function create(env,demo,onWarning){
  let db=null,storage=null,chain=Promise.resolve(),failed=false
  const conflicts=new Set()
  const records=[null,null,null],revs=[0,0,0],keys=[0,1,2].map(i=>(demo?'valley.demo.2.':'moloko.valley.2.')+i)
  const warn=msg=>{if(!failed)onWarning(msg);failed=true}
  const request=req=>new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})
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
     try{V.validate(item.state)}catch{
      if(!item.backup)throw Error('bad slot')
      V.validate(item.backup);item.state=item.backup;item.backup=null
      onWarning('Основная копия повреждена. Восстановили предыдущую версию фермы.')
     }
     if(item.backup)try{V.validate(item.backup)}catch{item.backup=null}
     records[i]=item
    }catch{records[i]={broken:true};onWarning('Не удалось прочитать хозяйство № '+(i+1)+'. Его данные не заменены.')}
   }
   if(!records.some(Boolean)&&storage)try{
    const old=JSON.parse(storage.getItem(demo?'valley.demo.1':'valley.mobile.3')||'null')
    if(old?.v===1)await save(0,V.validate(V.migrate(old)),true)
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
     if(current.result&&current.result.rev!==expected){tx.abort();return}
     os.put(item,i)
    }
   })
   if(!storage)throw Error('no storage')
   const fresh=JSON.parse(storage.getItem(keys[i])||'null')
   if(fresh&&fresh.rev!==expected)throw Error('conflict')
   storage.setItem(keys[i],JSON.stringify(item))
  }
  function save(i,state,replacing=false){
   if(!Number.isInteger(i)||i<0||i>2)throw Error('Unknown slot')
   const old=records[i],expected=revs[i]
   const snapshot=JSON.parse(JSON.stringify(state))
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
  return {records,open,save,flush:()=>chain,blocked:i=>failed||conflicts.has(i),get failed(){return failed||conflicts.size>0},get mode(){return db?'IndexedDB':demo?'Демоверсия':'Браузер'}}
 }
 return {create}
})(typeof module==='undefined'?ValleySaves:require('./saves.js'))
if(typeof module!=='undefined')module.exports=FarmStore
