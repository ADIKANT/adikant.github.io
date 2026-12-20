// One competition, one deadline for everyone. The buyer compares supply,
// outstanding promises and two days' work. Opening a quote consumes no RNG.
function DairyBids(D){
 'use strict'
 const {floor,ceil,min,max,round}=Math
 function bidInfo(s,p){
  if(D.archive(s))return D.historicBid(s,p)
  const buyers=D.shops.filter(b=>s.rep>=b.rep&&(b.id!==4||[0,4].includes(p))&&(b.id!==5||[1,3,7,10,11].includes(p)))
  const rotating=buyers.filter(b=>b.id!==s.lastBuyer)
  const pool=rotating.length?rotating:buyers
  const b=pool[floor(D.roll(s.seed,s.day,p,50311)*pool.length)]
  const size=b.priority==='size'?1.2:b.id===0?.62:.78+D.roll(s.seed,s.day,p,50312)*.35
  const q=min(D.capacity(s),max(1,ceil(s.cows.length*size)))
  const price=round(D.quote(s,p)*b.rate*1.06*(D.mods(s).tender||1))
  return {store:b.id,q,price,minUnit:ceil(price*.95),maxUnit:floor(price*1.1)}
 }
 // A deliberately conservative forecast. Collect milk only from the
 // existing herd, count paid supplies once, and leave earlier promises
 // untouched. No new loans, hires, upgrades or future receipts are assumed.
 function bidForecast(s,p,qty,store,select=false){
  const deadline=(s.day+1)*840,grade=D.shops[store].standard
  const o={id:-1,p,store,q:qty,unit:1,until:s.day+1}
  const travel=D.freight(s,o,D.bestMode(s,o),'safe')
  const free=D.capacity(s)-s.today.made,claims=D.promises(s)
  const contract=s.contract&&s.contract.start<=s.day+1&&s.contract.end>s.day?s.contract:null
  const busy=D.sum(claims,r=>r.left)+(contract?.q||0)
  const hold=D.sum(claims,r=>r.litres)+(contract?contract.q*D.products[contract.p].raw:0)
  const similar=(s.service||[]).filter(a=>a.q>=ceil(qty*.8)&&a.day>=s.day-28).length
  const client=D.client(s,store)
  const deposit=claims.length?D.sharedPlan(s).expense||0:0
  const debt=D.overhead(s)+D.debtProfile(s).interest
  const buyer={deposit,freight:travel.freight,overnight:0,shortfall:0,processing:0,hold,similar,known:client.delivered,trust:client.trust,free:max(0,free-busy),tomorrow:max(0,D.capacity(s)-max(0,busy-free))}
  const keep=D.keepFor(s,p)
  const now=D.take(s,p,qty,false,grade,keep,floor((D.now(s)+travel.minutes)/840)+1)
  if(!now.missing&&s.cash>=deposit+travel.freight&&D.now(s)+travel.minutes<deadline)return {...buyer,ready:qty,possible:qty,withBuy:qty,quality:now.quality,extra:0,why:''}
  const pools=s.jobs.filter(j=>j.lot?.p===p&&j.end+(j.type==='make'?10:0)+travel.minutes<deadline)
    .map(j=>({...j.lot,id:j.id,readyAt:j.end+(j.type==='make'?10:0),end:j.lot.end??floor(j.end/840)+j.lot.life}))
  const supply=D.take({lots:s.lots.concat(pools)},p,qty,false,grade,keep,s.day+1)
  const ready=qty-supply.missing,room=D.space(s)-D.boxes(s)-D.reserved(s,'boxes')
  const out={...buyer,ready,possible:0,withBuy:0,quality:supply.quality,extra:0,why:''}
  let cash=s.cash-deposit-travel.freight
  if(cash<0)return {...out,shortfall:-cash,why:'С учетом прежних заказов не хватает на дорогу'}
  const deliveryAt=max(D.now(s),...pools.map(j=>j.readyAt))
  if(!supply.missing){
   const overnight=deliveryAt>=s.day*840?debt:0
   if(cash<overnight)return {...out,overnight,shortfall:overnight-cash,why:'После ночных расходов не хватает на дорогу'}
   return {...out,possible:qty,withBuy:qty,overnight}
  }
  const lots=s.lots.filter(l=>l.p===-1&&l.end>=s.day+1).map(l=>({...l}))
  let id=s.seq,feed=s.feed,availableAt=D.now(s)
  const raw=(qty,quality,fat=3.9)=>{if(qty)lots.push({p:-1,qty,quality,fat,cost:0,id:id++,end:s.day+2})}
  for(const j of s.jobs)if(j.end<deadline-travel.minutes-30){
   if(j.kind==='raw'){raw(j.qty,j.quality,j.fat);availableAt=max(availableAt,j.end)}
   if(j.kind==='feed')feed+=j.qty
  }
  // Suppliers with a risk of delay are not guaranteed by the deadline.
  for(const a of s.inbound)if(a.day<=s.day+1&&(a.late||!D.sellers[a.i].risk)){
   if(a.kind==='raw'){raw(a.qty,a.quality);availableAt=max(availableAt,s.day*840+15)}
   if(a.kind==='feed')feed+=a.qty
  }
  const field=D.harvestInfo(s)
  if(feed<D.feedNeed(s)&&!field.why&&cash>=field.cost){cash-=field.cost;feed+=field.qty}
  const milk=D.milkInfo({...s,feed})
  if(!milk.why){raw(milk.qty,milk.quality,milk.fat);feed-=milk.feed;availableAt=max(availableAt,D.now(s)+14)}
  const beforeTomorrow=D.raw({lots})
  const next={...s,day:s.day+1,cows:s.cows.filter(c=>s.movingCow?.id!==c.id),feed,lots,jobs:[],inbound:[],today:{...s.today,cut:false,minutes:0}}
  if(next.pasture?.back===next.day)delete next.pasture
  const harvest=D.harvestInfo(next)
  if(feed<D.feedNeed(next)&&!harvest.why&&cash>=harvest.cost){cash-=harvest.cost;next.feed+=harvest.qty}
  const morning=D.milkInfo(next)
  if(!morning.why)raw(morning.qty,morning.quality,morning.fat)
  const rawTotal=D.raw({lots}),needed=max(0,supply.missing*D.products[p].raw+hold-rawTotal)
  D.take({lots},-1,hold,true)
  // Check cash at dispatch, including the night between bidding and
  // tomorrow's milk. Already-paid milk and queued batches incur no second fee.
  let budget=null
  const run=(stock,money)=>{
   const maxQty=min(supply.missing,room,buyer.free+buyer.tomorrow,floor(D.raw({lots:stock})/D.products[p].raw))
   if(maxQty<=0)return {n:ready,quality:supply.quality}
   const v={...s,lots:stock}
   for(let n=maxQty;n>=1;n--){
    let q=D.plan(v,p,n,select)
    const tomorrow=q.litres+hold>beforeTomorrow||n>buyer.free||availableAt>=s.day*840||q.busyUntil>=s.day*840
    if(tomorrow){
     const morning={...next,lots:stock,jobs:s.jobs.filter(j=>j.end>=s.day*840),today:{...next.today,minutes:60,made:0,grid:s.nextGrid||'flat'}}
     q=D.plan(morning,p,n,select)
    }
    const end=max(q.busyUntil,availableAt,tomorrow?s.day*840+60:0)+q.minutes+10+travel.minutes
    if(q.quality<grade||end>=deadline)continue
    const overnight=end-travel.minutes>=s.day*840?debt:0
    const shortfall=max(0,q.fee+overnight-money)
    if(n===supply.missing&&(!budget||shortfall<budget.shortfall))budget={overnight,processing:q.fee,shortfall}
    if(shortfall)continue
    return {n:ready+n,quality:round((supply.quality*ready+q.quality*n)/(ready+n))}
   }
   return {n:ready,quality:supply.quality}
  }
  const own=run(lots,cash)
  const units=min(D.supply(s,0,'raw').max,ceil(needed/D.materials.raw.step))
  const a=units&&D.buyInfo(s,0,'raw',units)
  let purchase=own
  if(a&&!a.why&&a.cost<=cash&&rawTotal+a.qty<=D.tank(s)){
   raw(max(0,a.qty-max(0,hold-rawTotal)),a.quality)
   purchase=run(lots,cash-a.cost)
  }
  const best=purchase.n>own.n?purchase:own
  const why=best.n===qty?'':budget?.shortfall?(budget.overnight?'С учетом ночных расходов':'До оплаты заказа')+' не хватает '+budget.shortfall+' ₽ на выпуск и рейс':room<supply.missing?'Мало места на складе':
   buyer.free+buyer.tomorrow<supply.missing?'Линия занята другими заказами':
   needed?'Не хватает свободного молока':'Проверьте качество, деньги и очередь в цехе'
  return {...out,...budget,possible:own.n,withBuy:best.n,quality:best.quality,extra:best===own?0:a.cost,why}
 }
 function reserveText(q){
  if(!q?.risk)return ''
  return 'Свободно '+q.free+' л из нужных '+q.needed+' л. Для розлива сейчас придется взять '+q.risk+' л из резерва на другие заказы ('+q.reserved+' л).'+(q.affected?' В очереди '+q.affected+'.':'')
 }
 function bidQuote(s,p,qty,select=false,info=bidInfo(s,p)){
  const b=D.shops[info.store],q=D.saleCost(s,p,qty,select,b.standard)
  const forecast=bidForecast(s,p,qty,b.id,select)
  const reserved=D.rawHold(s)
  const risk=min(D.raw(s),reserved,max(0,q.missing*D.products[p].raw-max(0,D.raw(s)-reserved)))
  const due=D.promises(s).find(r=>r.left)
  forecast.lag=D.payment({store:b.id})
  forecast.payDay=s.day+1+forecast.lag
  return {...q,forecast,risk,reserved,free:Math.max(0,D.raw(s)-reserved),needed:q.missing*D.products[p].raw,affected:risk&&due?D.shops[due.o.store].name:'',fine:D.penalty({unit:info.price,q:qty})}
 }
 const criteria={price:'цена',fresh:'качество и готовность партии',quality:'качество',trust:'надежность',size:'опыт крупных поставок'}
 function merit(key,ratio,grade,reputation,stock,history,relation){
  const parts=[
   (1-ratio)*(key==='price'?145:59),
   (grade-86)*(key==='quality'?.96:key==='fresh'?.63:.34),
   (reputation-75)*(key==='trust'?.51:.21),
   stock*(key==='fresh'?4.5:2),
   history*(key==='size'?8:4),relation*3
  ]
  return {parts,total:D.sum(parts,x=>x)}
 }
 // The full offer and any reduced offer use the same reservations.
 // Forecasts do not assume that a truck with an uncertain ETA arrives.
 // A smaller quantity may have a different freight bill. Apply the same
 // admission test as bidMatch before spending the player's daily attempt.
 function largestBid(s,p,select,info,forecast){
  if(forecast.withBuy>=info.q)return info.q
  for(let n=info.q-1;n>0;n--)if(bidForecast(s,p,n,info.store,select).withBuy>=n)return n
  return 0
 }
 function bidPlan(s,p,qty,select=false,info=bidInfo(s,p)){
  const q=bidQuote(s,p,qty,select,info),f=q.forecast
  const claims=D.promises(s),joint=D.sharedPlan(s),reserved=D.rawHold(s)
  const o={id:-1,p,q:qty,store:info.store,unit:info.price,until:s.day+1}
  const grade=D.standard(o),keep=D.keepFor(s,p)
  const current=D.stock(s,p,grade,keep),safe=D.stock(s,p,grade,keep,s.day+1)
  const trip=D.freight(s,o,D.bestMode(s,o),'safe')
  const unconfirmed=D.sum(s.inbound.filter(a=>a.kind==='raw'&&a.day<=s.day+1&&!a.late&&D.sellers[a.i].risk),a=>a.qty)
  const expense=joint.expense??0
  const reserve=f.shortfall||Math.max(0,expense+trip.freight+f.extra+f.overnight+f.processing-s.cash)
  const plan={qty,grade,price:info.price,raw:D.raw(s),free:Math.max(0,D.raw(s)-reserved),reserved,unconfirmed,
   ready:Math.min(current,qty),tomorrow:Math.min(safe,qty),promised:claims.length,previous:joint.risk,
   deposit:expense,overnight:f.overnight,processing:f.processing,reserve,lag:f.lag,payDay:f.payDay,freight:trip.freight,minutes:trip.minutes,
   possible:f.possible,extra:f.extra,withBuy:f.withBuy,why:f.why,waiting:q.queued,make:q.missing}
  return plan
 }
 // The starting offer is the same transaction, including when the round
 // is skipped or reopened. Score only the final terms, never the click.
 function rateBid(s,p,select=false,bid=bidInfo(s,p),unit=bid.price,qty=bid.q){
  const rounds=typeof module!=='undefined'&&module.exports?require('./rounds.js'):DairyRounds
  const {q,price,minUnit,store}=bid,t=D.products[p],b=D.shops[store]
  const costTable=Array.from({length:q+1},(_,n)=>n?bidQuote(s,p,n,select,bid):null)
  const m=rounds.create('trade',{quantity:q,price,minUnit,seed:s.seed,day:s.day,
   product:t.name+' "'+t.brand+'"',buyer:b.name,priority:b.priority,costTable})
  m.offer={unit,qty}
  return rounds.press(m,'agree')
 }
 const openingBid=(s,p,select,bid)=>rateBid(s,p,select,bid)
 function bidMatch(s,p,unit,qty,score,select=false){
  const a=bidInfo(s,p),b=D.shops[a.store],key=b.priority
  const f=bidForecast(s,p,qty,a.store,select)
  const similar=qty<=3?min(1,s.total.ship/6):min(1,f.similar/3)
  const me=merit(key,unit/a.price,f.quality,s.rep,f.ready/qty,similar,f.trust/100)
  // This score measures the farmer's return. It must not reward a higher
  // price a second time when the shop ranks the competing offers.
  score=rateBid(s,p,select,a,unit,qty).score
  if(f.possible<qty)me.total-=2
  const candidates=[]
  if(D.active(s))for(const r of s.rivals){
   if(r.quality<b.standard||s.story?.id===25&&r.id===1)continue
   const ready=min(qty,r.stock[p])
   const shift=floor(r.size*(1+.16*(s.recipes.length-1)))
   const tomorrow=max(0,floor(shift*.6)-(r.delivery?.q||0))
   if(ready+tomorrow<qty)continue
   // A normal shelf tag is not a guaranteed tender price. The farm
   // prices in delivery and the cost of tying up tomorrow's line.
   const ratio=1+(r.rates[p]-1)*.72+.023+.046*D.roll(s.seed,s.day,p,r.id,50313)+.025*(1-ready/qty)
   const deals=(s.trading||[]).filter(row=>row.sales.some(v=>v[r.id+1]>=ceil(qty*.8))).length
   const history=min(1,deals/4+min(.4,r.size/(qty*5)))
   const cmp=merit(key,ratio,r.quality,r.reliability,ready/qty,history,.25)
   if(s.story?.id===26&&r.id===2)cmp.total+=6
   candidates.push({...cmp,r,ready,unit:round(ratio*a.price)})
  }
  const other=candidates.sort((a,b)=>b.total-a.total||b.ready-a.ready||a.r.id-b.r.id)[0]
  const won=f.withBuy>=qty&&(!other||me.total>=other.total)
  let reason=''
  if(!won){
   if(f.withBuy<qty)reason='К сроку получается доставить '+f.withBuy+' из '+qty+'. '+f.why+'.'
   else{
    const diff=other.parts.map((v,i)=>v-me.parts[i])
    const reasonId=diff.indexOf(max(...diff))
    reason=['Сосед предложил '+other.unit+' ₽ за ящик, мы '+unit+' ₽.','Качество у соседа '+other.r.quality+', у нас '+f.quality+'.',
     'Надежность соседа '+other.r.reliability+', у нас '+s.rep+'.','У соседа больше готовых ящиков.',
     'У соседа больше опыта с такими партиями.','У соседа теснее связь с магазином.'][reasonId]
    if(max(...diff)<=0)reason='Покупатель учел условия акции соседа и готовность партии.'
   }
  }
  return {won,other,reason,f,score,store:a.store}
 }
 function negotiate(s,p,unit,qty,score,select=false){
  if(s.orders.length>=48&&qty)return false
  if(D.archive(s))return D.historicNegotiation(s,p,unit,qty,score,select)
  if(!s.recipes.includes(p)||s.today.bid||s.total.ship<2||!D.validScore(score))return false
  const a=bidInfo(s,p)
  if(!Number.isInteger(qty)||qty<0||qty>a.q||!Number.isInteger(unit)||qty&&(unit<a.minUnit||unit>a.maxUnit))return false
  const {won,other,reason,score:rating}=qty?bidMatch(s,p,unit,qty,score,select):{won:false,reason:''}
  s.today.bid={p,unit,qty,won,store:a.store,rival:other?.r.id??0,score:rating??score,reason,open:!won&&!other}
  s.lastBuyer=a.store
  if(won){
   const order=D.offer(s,p,qty,a.store,{unit,until:s.day+1,accepted:true,bid:true})
   // Keep today's promises ahead of any new bid, even on equal grades.
   s.orders.push(order)
  }
  else if(qty&&other){
   const {r,ready}=other
   r.won++;r.stock[p]-=ready
   if(ready===qty)r.sold[p]+=qty
   else r.delivery={p,ready,q:qty-ready}
  }
  return true
 }
 return {openingBid,rateBid,bidInfo,bidQuote,largestBid,reserveText,bidPlan,bidForecast,bidMatch,criteria,negotiate}
}
if(typeof module!=='undefined')module.exports=DairyBids
