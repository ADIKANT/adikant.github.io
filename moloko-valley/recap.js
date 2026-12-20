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
  const {risk,steps,failed}=D.sharedPlan(next)
  const sequence=risk.length&&!failed.length?steps:[]
  const show=s.festival&&D.festivalWindow(s)
  const future=show&&D.festivalWindow(next)
  const missedShow=show?.possible&&!show.job&&!future?.possible&&!future?.earned?show.by:null
  const club=s.club?.active==='early'&&D.clubPlan(s)
  const missedClub=!!(club?.possible&&!club.won&&!club.today&&s.day>=club.start&&!D.clubPlan(next).possible)
  return {to:next.today.minutes,finish,risk,sequence,missedShow,missedClub,cash:next.cash,made:next.today.made-s.today.made,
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
