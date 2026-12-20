// Shift orders and working capital. A reserve constrains staff, never a
// direct player action. All payments still pass through ordinary game actions.
const DairyStrategy=D=>{
 const {min,max,ceil,round}=Math
 const {sum,shops,products}=D
 const shiftGoals={earn:'Прибыль',cash:'Деньги сегодня',cup:'Кубок',signed:'Обещания'}
 const shift=s=>s.shift||{goal:'earn',buffer:-1,milk:0,pause:false,care:0}
 const goodShift=(s,b)=>!!b&&Object.hasOwn(shiftGoals,b.goal)&&typeof b.goal==='string'&&typeof b.pause==='boolean'&&
  Number.isInteger(b.buffer)&&b.buffer>=-1&&b.buffer<=100000&&Number.isInteger(b.milk)&&b.milk>=0&&b.milk<=240&&
  (b.care===0||!!D.cow(s,b.care))
 function configure(s,key,value){
  if(!['goal','buffer','milk','pause','care'].includes(key))return false
  const b={...shift(s),[key]:value}
  if(!goodShift(s,b))return false
  s.shift=b
  return true
 }
 const wages=s=>sum(D.staff,a=>s.today.worked?.includes(a.id)||s.staff[a.id]&&!s.today.startsTomorrow?.includes(a.id)?a.wage:0)
 const fixed=s=>D.overhead(s)+round(min(s.loan,30000)*.006)
 const reserve=s=>shift(s).buffer===-1?fixed(s):shift(s).buffer
 const spendable=s=>max(0,s.cash-reserve(s))
 const waiting=(s,p,q=0)=>sum(s.jobs,j=>j.lot?.p===p&&j.lot.quality>=q?j.qty:0)
 const need=(s,o)=>D.cover(s,o).missing
 function choices(s,o,quick=false){
  const mode=D.bestMode(s,o)
  const quotes=m=>Object.keys(D.paths).map(r=>D.shipInfo(s,o,m,r)).filter(a=>!a.why)
  const options=quotes(mode)
  // The hired driver can leave immediately. Check this escape route only
  // if a collection run is too late, or the customer specifically needs speed.
  if(mode==='pool'&&!o.trial&&(!options.length||quick)&&!(s.replay&&s.replay.week===s.league?.start))
   options.push(...quotes('hire'))
  return options.sort((a,b)=>quick?a.minutes-b.minutes||a.freight-b.freight:a.freight-b.freight||a.minutes-b.minutes)
 }
 // Estimate only from stock, orders in transit and fresh farm milk. The final
 // decision to ship always checks the real lot, cash, vehicle and deadline.
 function candidate(s,o){
  if(o.trial||o.festival||o.accepted)return null
  // A special delivery still needs the player's decision. Do not use its
  // prepared cartons for a fresh automatic promise in the meantime.
  const held=s.orders.filter(t=>t.p===o.p&&(t.trial||t.festival)&&!t.accepted)
  if(held.length){
   const reserved=sum(held,t=>min(t.q,D.cover(s,t).ready+D.cover(s,t).waiting))
   if(reserved&&D.stock(s,o.p)+waiting(s,o.p)<o.q+reserved)return null
  }
  const n=need(s,o),b=shops[o.store],t=products[o.p],a=shift(s)
  if(!s.recipes.includes(o.p)||n>D.capacity(s)-s.today.made||n>D.space(s)-D.boxes(s)-D.reserved(s,'boxes'))return null
  const milk=D.milkInfo(s),fromBarn=s.staff[0]&&!milk.why?sum(milk.rows,r=>r.id!==a.care?r.liters:0):0
  if(n&&D.raw(s)+sum(s.jobs,j=>j.kind==='raw'?j.qty:0)+fromBarn-a.milk<n*t.raw)return null
  const base=D.take(s,o.p,o.q,false,D.standard(o),D.keepFor(s,o.p,o.id))
  const low=n&&D.raw(s)>=n*t.raw&&D.plan(s,o.p,n).quality<D.standard(o)
  const plan=n?D.recipe(s,o.p,n,!!low):{fee:0,cost:0}
  if(low&&D.plan(s,o.p,n,true).quality<D.standard(o))return null
  const mode=D.bestMode(s,o),duration=n?D.plan(s,o.p,n).minutes+10:0
  if(o.until===s.day&&max(D.cover(s,o).at,D.now(s)+duration)>=(s.day-1)*840+795)return null
  const modes=mode==='pool'&&!o.trial?['pool','hire']:[mode]
  const rates=modes.flatMap(m=>Object.keys(D.paths).map(r=>D.freight(s,o,m,r))).filter(a=>D.now(s)+duration+a.minutes<o.until*840)
  if(!rates.length)return null
  const fee=min(...rates.map(r=>r.freight)),cost=fee+plan.fee
  if(cost>spendable(s))return null
  const raw=D.take(s,-1,n*t.raw)
  const incoming=s.jobs.filter(j=>j.lot?.p===o.p&&j.lot.quality>=D.standard(o))
  const awaiting=round(sum(incoming,j=>j.lot.cost)*min(1,(base.missing-n)/max(1,sum(incoming,j=>j.qty))))
  const margin=o.q*o.unit-fee-base.cost-awaiting-plan.cost-raw.cost-raw.missing*24
  return {o,margin,cost,lag:D.payment(o),cup:Number(o.p===s.league?.p)}
 }
 function picks(s){
  const goal=shift(s).goal
  if(goal==='signed')return []
  return s.orders.filter(o=>!o.accepted).map(o=>candidate(s,o)).filter(a=>a&&a.margin>0)
   .sort((a,b)=>(goal==='cash'?a.lag-b.lag:goal==='cup'?b.cup-a.cup:0)||b.margin-a.margin||a.o.id-b.o.id)
 }
 // Dry-run the actual staff queue. The copy may only fulfil signed work,
 // so an arrival cannot recursively propose another automatic contract.
 function canDelegate(s,o){
  if(o.trial||o.festival||o.accepted||s.today.minutes>=795)return false
  if(!s.staff[2])return false
  const pending=s.orders.filter(a=>a.p===o.p&&(a.festival||a.trial)&&!a.accepted)
  const needs=pending.map(a=>need(s,a))
  const t=JSON.parse(JSON.stringify(s))
  t.shift={...shift(t),goal:'signed',pause:false}
  if(!D.accept(t,o.id))return false
  auto(t)
  // A future deadline alone does not supply a driver, stock or labour.
  // Simulate the next shift for two-day orders, with real receipts,
  // spoilage, capacity and wages when crossing midnight.
  for(let n=0;n<2;n++){
   const cutoff=(t.day-1)*840+795
   while(t.orders.some(q=>q.id===o.id)&&D.nextAt(t)<cutoff){
    if(!D.fast(t))break
   }
   if(t.jobs.some(j=>j.order?.id===o.id&&j.end<o.until*840)||t.today.done.some(d=>d.id===o.id)){
    // A lower-grade replacement does not protect a prepared sample.
    return t.day!==s.day||pending.every((a,i)=>need(t,a)<=needs[i])
   }
   if(n||t.day>=o.until||!D.closeDay(t))break
  }
  return false
 }
 function feedBudget(s,extra=0){
  const need=s.pasture?0:D.feedNeed(s)+extra
  const cutoff=(s.day-1)*840+795
  const trucks=s.jobs.filter(j=>j.kind==='feed'&&j.end<s.day*840)
  const incoming=sum(trucks,j=>j.qty),late=sum(trucks,j=>j.end>=cutoff?j.qty:0)
  const missing=max(0,need-s.feed-incoming),packs=ceil(missing/D.materials.feed.step)
  const available=spendable(s),remaining=max(0,s.budget-s.today.autoSpent)
  const supply=D.supply(s,0,'feed')
  // Quote actual batches, including supplier limits and discounts. A dry
  // run uses a large balance only to distinguish the price from affordability.
  const t={...s,cash:1e8,today:{...s.today,ordered:{...s.today.ordered}},jobs:s.jobs.slice(),
   log:[],loyalty:s.loyalty.slice(),total:{...s.total}}
  let taken=0,cost=0,first=null,batches=0
  while(taken<packs){
   let n=min(packs-taken,supply.max,supply.left-taken)
   for(;n>0;n--){
    const q=D.buyInfo(t,0,'feed',n)
    if(q.why)continue
    if(!first)for(let k=n;k>0;k--){
     const part=D.buyInfo(s,0,'feed',k)
     if(!part.why&&part.cost<=min(remaining,available)){first={n:k,cost:part.cost};break}
    }
    if(!D.buy(t,0,'feed',n))continue
    taken+=n;cost+=q.cost;batches++;break
   }
   if(!n)break
  }
  const budget=min(20000,ceil((cost+s.today.autoSpent)/500)*500)
  const shortage=max(0,missing-taken*D.materials.feed.step)
  return {need,incoming,late,missing,packs,taken,shortage,cost,available,remaining,first,budget,batches,
   afterClose:packs>0&&s.today.minutes+15>=840,
   afterShift:late>0||packs>0&&D.now(s)+15*batches>=cutoff}
 }
 function nurse(s){
  if(!s.staff[0]||!s.buildings.barn)return false
  const list=D.unmilked(s).filter(c=>c.id!==shift(s).care)
  if(!list.length)return false
  for(const c of list)D.pet(s,c.id)
  if(list.length===D.unmilked(s).length&&!D.milkInfo(s).why)return D.helpMilk(s)
  // A second cow or a full tank must never stop the whole herd eating.
  let changed=false
  for(const c of list){
   if(D.milk(s,c.id)||D.feedCow(s,c.id))changed=true
  }
  return changed
 }
 function staffTrip(s,o){
  const free=spendable(s)
  // Honor the same optional receiving window as the order card. The
  // player's reserve is unavailable, even to qualify for a showcase.
  if(Number.isFinite(D.showDeadline(s,o))){
   const q=D.delivery({...s,cash:free},o).best
   return q&&!q.why&&q.freight<=free?q:null
  }
  return choices(s,o).find(q=>q.freight<=free)
 }
 function auto(s){
  const a=shift(s)
  if(!s.staff.some(Boolean)||a.pause||s.today.minutes>=795)return
  const worked=s.today.worked??=[]
  for(const x of D.staff)if(s.staff[x.id]&&!worked.includes(x.id))worked.push(x.id)
  if(s.staff[3]){
   const q=feedBudget(s).first
   if(q&&D.buy(s,0,'feed',q.n))s.today.autoSpent+=q.cost
  }
  nurse(s)
  const targets=()=>s.orders.filter(o=>o.accepted).sort((x,y)=>x.until-y.until||Number(!!y.shelf)-Number(!!x.shelf))
  if(s.staff[2])for(const o of targets()){
   const q=staffTrip(s,o)
   if(q)D.ship(s,o.id,q.mode,q.route)
  }
  let proposals=[]
  if((s.staff[3]||s.staff[1])&&!targets().length){
   proposals=picks(s)
   if(s.staff[3]){
    const chosen=proposals.find(({o})=>canDelegate(s,o)&&D.accept(s,o.id))
    if(!chosen)proposals=[]
   }
  }
  const todo=targets()
  if(s.staff[2])for(const o of todo){
   const q=staffTrip(s,o)
   if(q)D.ship(s,o.id,q.mode,q.route)
  }
  if(!s.staff[1])return
  const orders=todo.length?targets():proposals.map(x=>x.o)
  for(const o of orders){
   const n=need(s,o)
   if(!n||D.raw(s)-a.milk<n*products[o.p].raw)continue
   const grade=D.standard(o)
   let plan=D.plan(s,o.p,n),select=plan.quality<grade
   if(select)plan=D.plan(s,o.p,n,true)
   if(plan.why||plan.quality<grade||plan.fee>spendable(s))continue
   if(D.protects(s,o.p,n,select)&&D.produce(s,o.p,n,select))break
  }
 }
 function shiftReason(s){
  const a=shift(s)
  if(!s.staff.some(Boolean))return 'Наймите первого помощника'
  if(a.pause)return 'Смена на паузе. Поручения не выполняются'
  if(s.today.minutes>=795)return 'Смена закончилась в 21:15'
  const hungry=D.feedNeed(s)-s.feed
  if(s.staff[0]&&hungry>0)return s.jobs.some(j=>j.kind==='feed')?'Нина ждет корм':'Для стада не хватает '+hungry+' кг корма'
  if(s.jobs.length)return 'В работе · '+s.jobs[0].title
  if(s.cash<=reserve(s))return 'Оставляем деньги в резерве'
  if(!s.pasture&&a.care&&D.cow(s,a.care)?.lastMilk!==s.day)return 'Вы ухаживаете за коровой по имени '+D.cow(s,a.care).name
  const target=s.orders.find(o=>o.accepted)
  if(target){
   const n=need(s,target)
   if(!n)return s.staff[2]?'Проверьте сроки и деньги на рейс':'Ждем отправки в магазин'
   if(D.capacity(s)-s.today.made<n)return 'Не хватает мощности линии'
   if(D.raw(s)-a.milk<n*products[target.p].raw)return 'Для заказа нужно еще '+(n*products[target.p].raw-max(0,D.raw(s)-a.milk))+' л'
   if(!s.staff[1])return 'Ждем решения о розливе'
   if(D.plan(s,target.p,n,true).quality<D.standard(target))return 'Магазину нужно сырье лучше'
   return 'Проверьте резерв кассы и место на складе'
  }
  if(s.staff[3]&&!s.staff[2]&&a.goal!=='signed')return 'Для новых обещаний нужен водитель. Вы можете отправить заказ сами.'
  if(s.orders.some(o=>o.festival||o.trial))return 'Фестиваль и пробы остаются за вами. Обычные заказы проверим отдельно.'
  return a.goal==='signed'?'Ждем принятых заказов':'Нет выгодных заявок по текущим запасам и лимитам'
 }
 function workingCapital(s,project=''){
  const a=project?D.buildInfo(s,project):null
  const initial=feedBudget(s),hay=D.harvestInfo(s)
  const cut=initial.missing>0&&!hay.why&&hay.qty>0&&hay.today
  const q=cut?feedBudget({...s,feed:s.feed+hay.qty}):initial
  const fodder=(cut?hay.cost:0)+(q.afterClose?0:q.cost)
  const unfunded=q.afterClose?q.missing:q.shortage
  const after=project==='works'?{...s,buildings:{...s.buildings,works:min(3,s.buildings.works+1)}}:s
  const queue=s.orders.filter(o=>!s.orders.some(t=>t.accepted)||o.accepted).map(o=>{
   const n=need(s,o),line=n?D.recipe(after,o.p,n).fee:0
   const freight=D.freight(s,o,D.bestMode(s,o),s.today.drive[o.id]?.route||'short').freight
   return {o,n,line,freight,cost:line+freight}
  }).sort((x,y)=>x.cost-y.cost)
  const first=queue[0],remaining=s.cash-(a?.cost||0)
  const cost=fodder+(first?.cost||0),buffer=first?.o&&D.payment(first.o)?fixed(after):0
  return {first,fodder,unfunded,cost:cost+buffer,buffer,remaining,gap:max(0,cost+buffer-remaining)}
 }
 function dayEnd(s){
  if(!Number.isFinite(D.nextAt(s))||s.today.minutes>=839)return s
  const copy=JSON.parse(JSON.stringify(s))
  D.advance(copy,839)
  return copy
 }
 // Today's receipts and payments include opening transactions. The capped log
 // only supplies labels. If it was truncated, the balance still reconciles.
 function cashFlow(end,a=D.forecast(end,false)){
  const t=end.today,opening=end.cash-t.in+t.out
  const paid=end.log.filter(x=>x.day===end.day&&x.amount<0)
  const cost=kind=>sum(paid,x=>x.kind===kind?-x.amount:0)
  const assets=cost('asset'),stock=cost('stock'),debt=cost('debt'),travel=t.freight
  const other=t.out-assets-stock-debt-travel
  return {opening,assets,stock,debt,travel,other,received:t.in,paid:t.out,
   change:a.cash-opening,charges:a.costs,accrued:a.rev+a.bonus,expenses:a.cogs+a.freight+a.extra+a.waste}
 }
 function calendar(s,end=dayEnd(s)){
  const f=D.forecast(end,false),payments=end.due.map(d=>({...d}))
  for(const j of end.jobs)if(j.order||j.type==='sale')payments.push({name:j.name,value:j.value,day:Math.floor(j.end/840)+1+(j.lag||0),minute:j.lag?0:j.end%840})
  const dates=[1,2,3].map(d=>({day:s.day+d,receipts:sum(payments,x=>x.day===s.day+d?x.value:0)}))
  // Settle on the same full copy, including the cooperative advance, staff,
  // standing orders, awards, and deliveries exactly at opening.
  const next=JSON.parse(JSON.stringify(s))
  const closed=D.closeDay(next)
  const later=payments.filter(d=>d.day===s.day+1&&d.minute>0).sort((a,b)=>a.minute-b.minute)
  return {f:closed?{...closed,expire:f.expire}:f,dates,payments,later,expected:next.cash,firstFee:D.recipe(next,0,1).fee,debt:next.loan,
   advance:closed?next.today.helpReceived||0:0,atClose:end.cash,prepaid:s.cash-end.cash}
 }
 // Only signed work belongs in this diary. A carried order counts once,
 // on its last day. We never draw tomorrow's random event or supplier delay.
 function diary(s,offer=null){
  const days=new Map()
  const add=(day,o)=>{
   if(day<s.day||day>s.day+7)return
   if(!days.has(day))days.set(day,[])
   days.get(day).push({p:o.p,q:o.q,store:o.store,grade:D.standard(o)})
  }
  for(const o of s.orders)if(o.accepted)add(o.until,o)
  for(const a of [s.contract,D.currentShelf(s)?.won?s.shelf:null,offer]){
   if(!a)continue
   const dates=a.dates||[a.start,a.start+1,a.end]
   for(const d of dates)if(d>s.day||a===offer)add(d,a)
  }
  const forward=D.capacity({...s,story:null,today:{made:0}})
  const stock=s.lots.filter(l=>l.p>=0).map(l=>({...l}))
  for(const j of s.jobs)if(j.lot){
   const enters=j.end+(j.type==='make'?10:0)
   stock.push({...j.lot,day:Math.floor(enters/840)+1,end:j.lot.end??(Math.floor(j.end/840)+j.lot.life)})
  }
  stock.sort((a,b)=>a.end-b.end)
  return Array.from(days.keys()).sort((a,b)=>a-b).map(day=>{
   const list=days.get(day).sort((a,b)=>b.grade-a.grade)
   for(const a of list){
    a.left=a.q
    for(const l of stock){
     if(l.p!==a.p||l.quality<a.grade||l.end<day||l.day>day)continue
     const take=min(l.qty,a.left)
     a.left-=take;l.qty-=take
     if(!a.left)break
    }
   }
   const line=day===s.day?D.capacity(s)-s.today.made:forward
   const raw=sum(list,a=>a.left*products[a.p].raw),make=sum(list,a=>a.left)
   const herd=s.pasture&&(!s.pasture.back||day<s.pasture.back)?0:sum(s.cows,c=>D.breeds[c.breed].yieldL+(c.nextMeal?.day===day?c.nextMeal.liters:0))
   return {day,line,list,make,raw,herd,qty:sum(list,a=>a.q),extra:max(0,make-line)}
  })
 }
 // Prepare before closing. The previous day's milk can expire tonight.
 // Count confirmed inbound orders, show the risk of late delivery separately.
 function prepareTomorrow(s,end=dayEnd(s)){
  const a=diary(end).find(x=>x.day===s.day+1)
  if(!a)return null
  const fresh=sum(end.lots,l=>l.p===-1&&l.end>=a.day?l.qty:0)
  const incoming=sum(end.inbound,j=>j.day<=a.day&&j.kind==='raw'?j.qty:0)+
   sum(end.jobs,j=>j.kind==='raw'&&j.end<a.day*840?j.qty:0)
  const deficit=max(0,a.raw-a.herd-fresh-incoming)
  let ahead=null,supplier=null
  if(a.extra||deficit){
   const dying=sum(end.lots,l=>l.p===-1&&l.end===s.day?l.qty:0)
   for(const item of a.list){
    if(!a.extra&&!dying)break
    if(!item.left)continue
    const count=max(a.extra,ceil(min(dying,deficit)/products[item.p].raw))
    for(let n=min(count,item.left);n>=1;n--){
     const normal=D.plan(s,item.p,n)
     const select=normal.quality<item.grade||normal.life<2
     const quote=select?D.plan(s,item.p,n,true):normal
     if(quote.why||quote.quality<item.grade||quote.life<2)continue
     if(!ahead||n>ahead.n)ahead={p:item.p,n,select,fee:quote.fee}
     break
    }
   }
   const step=D.materials.raw.step
   const limit=min(ceil(deficit/step),D.supply(s,1,'raw').max)
   for(let n=limit;n>0;n--){
    const quote=D.buyInfo(s,1,'raw',n)
    if(!quote.why){supplier={...quote,n};break}
   }
  }
  return {...a,deficit,fresh,incoming,ahead,supplier}
 }
 return {feedBudget,canDelegate,diary,prepareTomorrow,shiftGoals,shift,goodShift,configure,wages,fixed,reserve,spendable,choices,waiting,need,auto,nurse,picks,shiftReason,workingCapital,dayEnd,cashFlow,calendar}
}
if(typeof module!=='undefined')module.exports=DairyStrategy
