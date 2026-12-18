// Player-facing records use stable ids, not a search through translated messages.
function DairyRecap(D){
 'use strict'
 const worksNow=s=>s.jobs.length>0||!!s.building
 const mapClock=s=>!!(s&&!s.booklet&&s.speed&&s.today.minutes<839&&(s.day>1||worksNow(s)))
 function speed(s,value){
  if(!s||s.booklet||value!==undefined&&![0,1,3].includes(value))return false
  if(s.speed)s.resumeSpeed=s.speed
  s.speed=value??(s.speed?0:s.resumeSpeed||1)
  return true
 }
 function timeChange(s,next){
  const at=D.now(next),finish=s.jobs.filter(j=>j.end<=at).map(j=>j.title)
  if(s.building&&s.building.end<=at)finish.push(D.buildings[s.building.id].name)
  const risk=[]
  for(const o of next.orders){
   if(!o.accepted||o.until>next.day)continue
   const c=D.cover(next,o)
   const q=c.missing?D.plan(next,o.p,c.missing,true):null
   const start=Math.max(at,c.at,q?.finish||0)
   const shadow={...next,today:{...next.today,minutes:Math.min(839,start%840)}}
   const best=D.freight(shadow,o,'hire','fast')
   const why=start+best.minutes>=o.until*840?'Даже на экспрессе можно опоздать':q?.why||
    (q&&q.quality<D.standard(o)?'Новая партия не пройдет приемку по качеству':
     c.ready>=o.q&&D.delivery(next,o).why||'')
   if(why)risk.push({store:o.store,id:o.id,fine:D.penalty(o),why})
  }
  return {to:next.today.minutes,finish,risk,cash:next.cash,made:next.today.made-s.today.made,
   arrived:next.today.done.slice(s.today.done.length).map(o=>o.id),remaining:next.jobs.length}
 }
 function skipPreview(s,to){
  if(!Number.isInteger(to)||to<=s.today.minutes||to>839)return null
  const v=JSON.parse(JSON.stringify(s))
  return D.advance(v,to-v.today.minutes)?timeChange(s,v):null
 }
 function traceDelivery(s,j){
  if(!j.order)return
  const {order:o,batch:b,p,value,qty,freight,lag}=j
  const rec={id:o.id,day:s.day,p,store:o.store,qty,value,freight,lag,cost:b.cost,grade:b.quality,
   loss:b.loss||0,lots:Array.isArray(b.origin)?b.origin.filter(n=>Number.isSafeInteger(n)&&n>0&&n<s.seq).slice(0,60):[],
   names:Array.isArray(b.sources)?b.sources.filter(n=>typeof n==='string'&&n.length<=160).slice(0,24):[],
   cows:b.cowIds||[],...(b.parts?{parts:b.parts}:{})}
  ;(s.receipts??=[]).unshift(rec)
  if(s.receipts.length>24)s.receipts.pop()
 }
 function rememberCow(s,id){
  if(D.cow(s,id))s.familiar={id,day:s.day}
 }
 return {mapClock,speed,timeChange,skipPreview,traceDelivery,rememberCow}
}
if(typeof module!=='undefined')module.exports=DairyRecap
