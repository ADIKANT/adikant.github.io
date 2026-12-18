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
 const wages=s=>sum(D.staff,a=>s.staff[a.id]||s.today.worked?.includes(a.id)?a.wage:0)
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
  const n=need(s,o),b=shops[o.store],t=products[o.p],a=shift(s)
  if(!s.recipes.includes(o.p)||n>D.capacity(s)-s.today.made||n>D.space(s)-D.boxes(s)-D.reserved(s,'boxes'))return null
  const milk=D.milkInfo(s),fromBarn=s.staff[0]&&!milk.why?sum(milk.rows,r=>r.id!==a.care?r.liters:0):0
  if(n&&D.raw(s)+sum(s.jobs,j=>j.kind==='raw'?j.qty:0)+fromBarn-a.milk<n*t.raw)return null
  const base=D.take(s,o.p,o.q,false,D.standard(o),D.keepFor(s,o.p,o.id))
  const low=n&&D.raw(s)>=n*t.raw&&D.plan(s,o.p,n).quality<D.standard(o)
  const plan=n?D.recipe(s,o.p,n,!!low):{fee:0,cost:0}
  if(low&&D.plan(s,o.p,n,true).quality<D.standard(o))return null
  const mode=D.bestMode(s,o),duration=n?D.plan(s,o.p,n).minutes+10:0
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
 function nurse(s){
  if(!s.staff[0]||!s.buildings.barn)return false
  const list=D.unmilked(s).filter(c=>c.id!==shift(s).care)
  if(!list.length)return false
  for(const c of list)D.pet(s,c.id)
  if(list.length===D.unmilked(s).length&&!D.milkInfo(s).why)return D.milk(s)
  // A second cow or a full tank must never stop the whole herd eating.
  let changed=false
  for(const c of list){
   if(D.milk(s,c.id)||D.feedCow(s,c.id))changed=true
  }
  return changed
 }
 function auto(s){
  const a=shift(s)
  if(!s.staff.some(Boolean)||a.pause||s.today.minutes>=795)return
  const worked=s.today.worked??=[]
  for(const x of D.staff)if(s.staff[x.id]&&!worked.includes(x.id))worked.push(x.id)
  if(s.staff[3]){
   const missing=D.feedNeed(s)-s.feed-sum(s.jobs,j=>j.kind==='feed'?j.qty:0)
   if(missing>0){
    let n=min(4,ceil(missing/40))
    for(;n>0;n--){
     const q=D.buyInfo(s,0,'feed',n)
     if(!q.why&&q.cost<=min(s.budget-s.today.autoSpent,spendable(s))&&D.buy(s,0,'feed',n)){s.today.autoSpent+=q.cost;break}
    }
   }
  }
  nurse(s)
  const targets=()=>s.orders.filter(o=>o.accepted).sort((x,y)=>x.until-y.until||Number(!!y.shelf)-Number(!!x.shelf))
  if(s.staff[2])for(const o of targets()){
   const q=choices(s,o)[0]
   if(q&&q.freight<=spendable(s))D.ship(s,o.id,q.mode,q.route)
  }
  let proposals=[]
  if((s.staff[3]||s.staff[1])&&!targets().length){
   proposals=picks(s)
   if(s.staff[3]&&proposals.length)D.accept(s,proposals[0].o.id)
  }
  const todo=targets()
  if(s.staff[2])for(const o of todo){
   const q=choices(s,o)[0]
   if(q&&q.freight<=spendable(s))D.ship(s,o.id,q.mode,q.route)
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
  if(a.care&&D.cow(s,a.care)?.lastMilk!==s.day)return 'Ваша очередь · '+D.cow(s,a.care).name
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
  return a.goal==='signed'?'Ждем принятых заказов':'Нет выгодных заявок по текущим запасам и лимитам'
 }
 function workingCapital(s,project=''){
  const a=project?D.buildInfo(s,project):null
  const today=s.jobs.filter(j=>j.end<s.day*840)
  const feed=D.feedNeed(s)-s.feed-sum(today,j=>j.kind==='feed'?j.qty:0)
  const hay=D.harvestInfo(s),cut=feed>0&&!s.today.cut&&hay.qty>0
  const extra=max(0,feed-(cut?hay.qty:0))
  const fodder=(cut?hay.cost:0)+(extra?D.buyInfo(s,0,'feed',min(4,ceil(extra/40))).cost:0)
  const after=project==='works'?{...s,buildings:{...s.buildings,works:min(3,s.buildings.works+1)}}:s
  const queue=s.orders.filter(o=>!s.orders.some(t=>t.accepted)||o.accepted).map(o=>{
   const n=need(s,o),line=n?D.recipe(after,o.p,n).fee:0
   const freight=D.freight(s,o,D.bestMode(s,o),s.today.drive[o.id]?.route||'short').freight
   return {o,n,line,freight,cost:line+freight}
  }).sort((x,y)=>x.cost-y.cost)
  const first=queue[0],remaining=s.cash-(a?.cost||0)
  const cost=fodder+(first?.cost||0),buffer=first?.o&&D.payment(first.o)?fixed(after):0
  return {first,fodder,cost:cost+buffer,buffer,remaining,gap:max(0,cost+buffer-remaining)}
 }
 function dayEnd(s){
  if(!Number.isFinite(D.nextAt(s))||s.today.minutes>=839)return s
  const copy=JSON.parse(JSON.stringify(s))
  D.advance(copy,839)
  return copy
 }
 function calendar(s,end=dayEnd(s)){
  const f=D.forecast(end,false),payments=end.due.map(d=>({...d}))
  for(const j of end.jobs)if(j.order||j.type==='sale')payments.push({name:j.name,value:j.value,day:Math.floor(j.end/840)+1+j.lag})
  const dates=[1,2,3].map(d=>({day:s.day+d,receipts:sum(payments,x=>x.day===s.day+d?x.value:0)}))
  return {f,dates,payments,expected:f.cash+dates[0].receipts,atClose:end.cash,prepaid:s.cash-end.cash}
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
   const herd=sum(s.cows,c=>D.breeds[c.breed].yieldL+(c.nextMeal?.day===day?c.nextMeal.liters:0))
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
 return {diary,prepareTomorrow,shiftGoals,shift,goodShift,configure,wages,fixed,reserve,spendable,choices,waiting,need,auto,nurse,picks,shiftReason,workingCapital,dayEnd,calendar}
}
if(typeof module!=='undefined')module.exports=DairyStrategy
