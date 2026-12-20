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
  const arriving=D.sum(s.jobs,j=>j.kind==='boxes'&&j.end+(j.type==='make'?10:0)<=second.finish?j.qty:0)
  return {first,second,stock:D.boxes(s)+arriving+2,litres:first.litres+second.litres,fee:first.fee+second.fee,finish:second.finish,after:second.after}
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
  // Production mutates the locked tariff, spending history and lots.
  // A scratch simulation must own all nested objects, even after a mode switch.
  const after=JSON.parse(JSON.stringify({...s,log:[],journal:[],history:[],receipts:[]}))
  return D.produce(after,p,n,select)&&!regressions(coverage(s),coverage(after)).length
 }
 // All quotes use the lots, cooling and routes at the actual warehouse arrival.
 // Only the quote sees extra cash. No orders or funds are committed by a preview.
 function batchTrip(s,p,n,select=false,target){
  if(!D.adult(s)||!s.orders.some(o=>o.p===p&&!o.trial))return null
  const plan=D.plan(s,p,n,select)
  if(plan.why||plan.finish>=840*s.day)return null
  const v=JSON.parse(JSON.stringify(s))
  if(!D.produce(v,p,n,select))return null
  const left=v.cash
  if(!D.advance(v,plan.finish-D.now(v)))return null
  const free=v.cash
  const quote={...v,cash:Number.MAX_SAFE_INTEGER}
  const orders=v.orders.filter(o=>!o.trial&&o.p===p).sort((a,b)=>Number(b.id===target)-Number(a.id===target)||Number(b.accepted)-Number(a.accepted)||a.until-b.until||a.id-b.id)
  const first=orders.find(o=>(!target||target===o.id)&&!D.delivery(quote,o).why)
  if(!first)return null
  const trip=D.delivery(quote,first)
  let joint=null
  for(const other of orders){
   if(other.id===first.id)continue
   const q=D.bestTour(quote,[first.id,other.id])
   if(q&&!q.misses&&(!joint||q.freight<joint.freight))joint=q
  }
  return {id:first.id,store:first.store,arrival:trip.end,left,free,freight:trip.freight,missing:Math.max(0,trip.freight-free),
    joint:joint?{fee:joint.freight,ids:joint.ids,missing:Math.max(0,joint.freight-free)}:null}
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
 // 22:00 is already the next day. Count the last legal minute, and
 // include the best attainable loading result until it has been used.
 function firstRoad(s,o,at=D.now(s),allowLoad=true){
  const day=Math.floor(at/840)+1,minute=at%840
  s={...s,day,today:{...s.today,minutes:minute,...(day===s.day?{}:{load:{},drive:{}})}}
  const trained=s.today.load[o.id]!==undefined
  const load=trained||!allowLoad?s.today.load:{...s.today.load,[o.id]:100}
  const departures=[s.today.minutes,240,540,720].filter(m=>m>=s.today.minutes)
  let first=Infinity,normal=Infinity,wait=0
  for(const m of departures){
   if(m-s.today.minutes>=first)break
   const v={...s,today:{...s.today,minutes:m,load}}
   for(const route of Object.keys(D.paths)){
    const elapsed=m-s.today.minutes+D.freight(v,o,'hire',route).minutes
    if(elapsed<first){first=elapsed;wait=m-s.today.minutes}
    if(!wait&&m===s.today.minutes)normal=Math.min(normal,D.freight(s,o,'hire',route).minutes)
   }
  }
  return {first,normal,wait,trained,arrival:at+first}
 }
 function orderWindow(s,o){
  const now=D.now(s),last=o.until*840-1,left=last-now
  const {first,normal,wait,trained}=firstRoad(s,o)
  const late=left<first,loadFirst=!late&&normal>left&&!trained&&!wait
  const cover=D.cover(s,o)
  const ready=cover.missing?D.plan(s,o.p,cover.missing).finish:cover.at
  const risk=!late&&(ready>now&&ready+first>last||loadFirst||wait>0)
  const why=late?'Даже с готовым грузом нужно от '+first+' мин. До последней минуты приемки осталось '+Math.max(0,left)+' мин.':
   loadFirst?'Есть шанс успеть только с быстрой погрузкой. Попробуйте до принятия заказа.':
   risk?'Дорога еще позволяет успеть, но партия или погода могут задержать рейс. Проверьте время выезда.':''
  return {late,loadFirst,wait,risk,first,normal,left,last,why}
 }
 // Only block a binding promise if the physical upper bound rules it out.
 // Cash, a milk shortage and an occupied but expandable warehouse are recoverable.
 function promiseWindow(s,o){
  const route=orderWindow(s,o)
  if(route.late||o.until>s.day)return {...route,blocked:route.late,reason:route.late?route.why:''}
  const c=D.cover(s,o),now=D.now(s),last=route.last
  let ready=Math.max(now,c.at),reason='',upgrade=0
  if(c.missing){
   let v=s,from=now,plan=D.plan(s,o.p,c.missing)
   if(plan.line<c.missing){
    // An extension in progress or a build that can still finish today counts.
    const b=s.building
    from=b?b.end:now
    let level=b?.id==='works'?b.to:s.buildings.works
    for(;;){
     v={...s,buildings:{...s.buildings,works:level},building:null}
     plan=D.plan(v,o.p,c.missing)
     if(plan.line>=c.missing||level>=3||from>=last)break
     from+=D.buildInfo(v,'works').mins
     level++
    }
    upgrade=level-s.buildings.works
    if(plan.line<c.missing||from>=last)reason='Линия занята до завтра. Не хватит мест для выпуска еще '+c.missing+' ящ. Покупка молока не поможет.'
   }
   ready=Math.max(ready,Math.max(from,plan.busyUntil)+plan.minutes+10)
  }
  const fastest=firstRoad(s,o,ready)
  if(!reason&&fastest.arrival>last)reason='После розлива, упаковки и дороги груз прибудет уже после закрытия. Срок приема заявок на сегодня прошел.'
  return {...route,ready,upgrade,arrival:fastest.arrival,blocked:!!reason,reason}
 }
 function urgentOrder(s){
  const orders=s.orders.filter(o=>o.accepted&&o.until<=s.day)
  if(!orders.length)return null
  const queue=orders.map(o=>({o,...orderWindow(s,o)}))
  return queue.sort((a,b)=>Number(a.late)-Number(b.late)||a.left-a.first-(b.left-b.first)||
   Number(b.o.id===s.focusOrder)-Number(a.o.id===s.focusOrder)||D.penalty(b.o)-D.penalty(a.o))[0]
 }
 // Try a concrete sequence against isolated inventory, queue, cash and
 // receiving rules. No optimistic income from a buyer with deferred payment.
 function schedule(s,ids,serial=false,fast=false){
  const v=JSON.parse(JSON.stringify(s)),steps=[],trouble=new Map(),paid=[]
  const pending=new Set(ids),orders=ids.map(id=>v.orders.find(o=>o.id===id))
  const fail=(o,why,code)=>{if(!trouble.has(o.id))trouble.set(o.id,{id:o.id,store:o.store,fine:D.penalty(o),why,code})}
  for(let round=0;pending.size&&round<Math.min(250,8*ids.length+v.jobs.length*2+16);round++){
   let changed=false
   for(const o of orders){
    if(!pending.has(o.id))continue
    const c=D.cover(v,o)
    if(c.missing){
     let a=D.plan(v,o.p,c.missing),select=false
     if(a.quality<D.standard(o)){select=true;a=D.plan(v,o.p,c.missing,true)}
     if(a.why)fail(o,a.why,a.reason)
     else if(a.quality<D.standard(o))fail(o,'Новая партия не пройдет приемку по качеству','grade')
     else if(a.finish>=o.until*840)fail(o,'Линия не успеет закончить партию','deadline')
     else if(D.produce(v,o.p,c.missing,select)){
      steps.push({type:'make',id:o.id,store:o.store,p:o.p,at:D.now(v),qty:c.missing,fee:a.fee,select,end:a.finish})
      changed=true
     }
    }else if(!c.waiting||c.ready>=o.q){
     const choice=D.delivery(v,o)
     let a=choice.best||choice
     if(fast){
      const b=D.shipInfo(v,o,'hire','fast')
      if(!b.why)a=b
     }
     if(a.why)fail(o,a.why,'ship')
     else if(D.ship(v,o.id,a.mode,a.route)){
      steps.push({type:'ship',id:o.id,store:o.store,p:o.p,qty:o.q,at:D.now(v),fee:a.freight,end:a.end,mode:a.mode,route:a.route})
      paid.push({at:a.lag?(a.arrival+a.lag-1)*840:a.end,value:a.value,id:o.id,store:o.store})
      pending.delete(o.id);changed=true
     }
    }
    if(serial)break
   }
   if(!pending.size)break
   if(changed)continue
   const at=D.nextAt(v)
   if(at>=s.day*840||!D.advance(v,at-D.now(v)))break
   // Arrivals may start a driver's run before the next manual decision.
   // The job owns the stock now. Do not request another batch or display
   // a second dispatch button for an order already on its way.
   for(const id of pending){
    const job=v.jobs.find(j=>j.order?.id===id)
    if(job){
     const at=job.lag?(Math.floor(job.end/840)+job.lag)*840:job.end
     paid.push({at,value:job.value,id,store:job.order.store})
    }else if(!v.today.done.some(row=>row.id===id))continue
    pending.delete(id)
    trouble.delete(id)
   }
  }
  for(const o of orders)if(pending.has(o.id))fail(o,'До закрытия не успеют и партия, и рейс','deadline')
  paid.sort((a,b)=>a.at-b.at)
  return {steps,paid,expense:v.today.out-s.today.out,failed:[...pending].map(id=>trouble.get(id)),warnings:[...trouble.values()]}
 }
 function sharedPlan(s){
  const ids=D.promises(s).filter(a=>a.o.until<=s.day).map(a=>a.o.id)
  if(!ids.length)return {steps:[],paid:[],risk:[],failed:[]}
  const first=schedule(s,ids)
  let best=first
  if(first.failed.length&&ids.length>1){
   for(const seq of [ids,ids.slice().reverse(),...ids.slice(1,4).map(id=>[id,...ids.filter(x=>x!==id)])]){
    for(const serial of [false,true]){
     if(!serial&&seq===ids)continue
     const r=schedule(s,seq,serial)
     if(r.failed.length<best.failed.length)best=r
     if(!best.failed.length)break
    }
    if(!best.failed.length)break
   }
  }
  if(best.failed.length){
   const r=schedule(s,ids,false,true)
   if(r.failed.length<best.failed.length)best=r
  }
  const trouble=new Map([...first.warnings,...best.failed].map(row=>[row.id,row]))
  const risk=[...trouble.values()].map(x=>({...x,recoverable:!best.failed.some(y=>y.id===x.id),
   first:best.steps[0],payment:best.paid[0]}))
  return {...best,risk}
 }

 return {batchTrip,orderWindow,firstRoad,promiseWindow,urgentOrder,sharedPlan,coverage,regressions,previewUse,protects,compareBatch,saleCost,twoProducts,mixedBatch}
}
if(typeof module!=='undefined')module.exports=DairyCommitments
