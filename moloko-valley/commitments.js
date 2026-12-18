// Reservations are derived from actual lots, pending jobs and promises.
// A preview applies the same transaction to a private copy before asking.
function DairyCommitments(D){
 'use strict'
 function coverage(s){
  let raw=D.raw(s),capacity=D.capacity(s)-s.today.made
  return D.promises(s).map(r=>{
   const have=Math.min(raw,r.litres),slots=Math.min(capacity,r.left)
   raw-=have;capacity-=slots
   return {id:r.o.id,p:r.o.p,store:r.o.store,until:r.o.until,boxes:r.left,ready:r.ready,queued:r.queued,
    have,required:r.litres,gap:r.litres-have,slots:r.o.until===s.day?r.left-slots:0,fine:D.penalty(r.o)}
  })
 }
 function regressions(before,after){
  return after.flatMap(a=>{
   const b=before.find(row=>row.id===a.id)
   return b&&(a.gap>b.gap||a.boxes>b.boxes||a.slots>b.slots)?[{before:b,after:a}]:[]
  })
 }
 function twoProducts(s,p,other,select=false,commit=false){
  if(!D.adult(s)||!s.recipes.includes(p)||!s.recipes.includes(other)||other===p)return {why:'Выберите два разных открытых рецепта'}
  const v=JSON.parse(JSON.stringify(s)),first=D.plan(v,p,1,select)
  if(first.why)return {why:first.why}
  D.produce(v,p,1,select)
  const second=D.plan(v,other,1,false)
  if(second.why)return {why:D.products[other].name+'. '+second.why}
  if(commit){D.produce(s,p,1,select);D.produce(s,other,1,false)}
  return {first,second,litres:first.litres+second.litres,fee:first.fee+second.fee,finish:second.finish,after:second.after}
 }
 const mixedBatch=(s,p,other,select)=>!twoProducts(s,p,other,select,true).why
 function previewUse(s,action,params=[]){
  if(!['research','produce','discard','sellRaw','spot','fair','acceptVisit','fundBlend','mixedBatch'].includes(action))return null
  const v=JSON.parse(JSON.stringify(s))
  if(!D[action](v,...params))return null
  return {action,params,raw:D.raw(v),litres:D.raw(s)-D.raw(v),stock:D.boxes(v),cash:v.cash,delta:v.cash-s.cash,
   time:v.today.minutes,loss:v.today.waste-s.today.waste,risks:regressions(coverage(s),coverage(v))}
 }
 // A staff member may run a batch against its own claim. A different
 // buyer's shortage must never increase as a side effect of the decision.
 function protects(s,p,n,select){
  if(!s.orders.some(o=>o.accepted))return true
  const after={...s,today:{...s.today},supplies:JSON.parse(JSON.stringify(s.supplies)),log:[],lots:s.lots.map(l=>({...l})),jobs:s.jobs.slice()}
  if(s.editions)after.editions=JSON.parse(JSON.stringify(s.editions))
  return D.produce(after,p,n,select)&&!regressions(coverage(s),coverage(after)).length
 }
 function compareBatch(s,p,n){
  const standard=D.plan(s,p,n,false),special=D.plan(s,p,n,true)
  return {standard,special,extra:special.fee-standard.fee,quality:special.quality-standard.quality,life:special.life-standard.life}
 }
 // Costs are taken from the specific cases a new customer could load.
 // Unfilled quantity has its own manufacturing quote, including stock
 // credits and current tariff. Milk shortfall is an estimate, not a debit.
 function saleCost(s,p,n,select=false,grade=0){
  const held=D.keepFor(s,p),stock=D.take(s,p,n,false,grade,held)
  const ready=n-stock.missing
  const pool=s.jobs.filter(j=>j.lot?.p===p&&j.end+(j.type==='make'?10:0)<(s.day+1)*840)
   .map(j=>({...j.lot,id:j.id,end:j.lot.end??Math.floor(j.end/840)+j.lot.life}))
  const pending=D.take({lots:pool},p,stock.missing,false,grade,held,s.day)
  const missing=pending.missing,queued=stock.missing-missing
  const q=missing?D.plan(s,p,missing,select):null
  const raw=q?Math.max(0,-q.after):0,units=Math.ceil(raw/D.materials.raw.step)
  const offer=raw?D.buyInfo(s,0,'raw',Math.min(D.sellers[0].max,units)):null
  const estimate=raw?Math.round(raw*offer.unit):0
  const why=q?.blocked?.find(x=>x.code!=='raw')?.text||(units>D.sellers[0].max?'Одной закупки не хватит':offer?.why)||
   (missing&&q.quality<grade&&!raw?'Проверьте качество выпуска':'')
  return {ready,missing,queued,waitingCost:pending.cost,stock:stock.cost,make:q?.cost||0,raw,estimate,litres:offer?.qty||0,
   purchase:offer?.cost||0,select,why:why||'',total:stock.cost+pending.cost+(q?.cost||0)+estimate}
 }
 return {coverage,regressions,previewUse,protects,compareBatch,saleCost,twoProducts,mixedBatch}
}
if(typeof module!=='undefined')module.exports=DairyCommitments
