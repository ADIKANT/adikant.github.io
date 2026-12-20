// Shipping spends transport costs and locks the lot at departure. Revenue is settled only on arrival.
const DairyDispatch=E=>{
 const {sum,clamp,shops,products,book,take,stock,mods}=E
 const {round,min,max,floor}=Math
 function roadImpact(s,route='short',weather=E.climate(s)){
  const conditions=(mods(s).road||1)*(1+weather.rain*.29+weather.snow*.25+weather.fog*.17)
  return route==='safe'?1+(conditions-1)*.12:route==='fast'?1+(conditions-1)*.32:conditions
 }
 function freight(s,o,mode='pool',route='short',legKm=null,joint=false){
  if(o.trial)return {freight:0,minutes:21}
  const km=legKm??shops[o.store].km,rate=E.paths[route],own=mode==='own'
  const collective=mode==='pool',later=legKm!==null
  const base=own?(later?18:62)+km*5+o.q*13:collective?(later?0:joint?68:100)+km*6+o.q*32:360+km*11+o.q*34
  const impact=roadImpact(s,route)
  const load=s.today.load?.[o.id]||0,run=s.today.drive?.[o.id],drive=run?.route===route?run.score:0
  const discount=load*.0006+drive*.0011+(E.gift(s,'ride')&&mode==='pool'?.15:0)
  const bridge=1-E.district(s,0)*.06
  const cost=round(base*rate[2]*impact*(1-discount)*bridge)
  const minutes=round(((later?8:12)+km*.94+(collective&&!later?4:0))*rate[3]*impact*(1-load*.001)*bridge)
  return {freight:cost,minutes}
 }
 const onRoad=s=>s.jobs.filter(j=>j.mode==='own'&&j.start<=E.now(s)).length
 function cooling(s,o,mode,route,minutes){
  const protectedTrip=route==='safe'||mode==='own'&&s.buildings.garage===3||!!o.trial
  const heat=max(0,E.climate(s).temp-22),drive=s.today.drive[o.id]
  const skilled=drive?.route===route&&drive.score>=85
  const loss=protectedTrip||s.day<7?0:clamp(floor(heat*max(0,minutes-22)/85)-Number(skilled),0,8)
  return {protectedTrip,loss}
 }
 function bestMode(s,o){
  if(o.trial)return 'pool'
  return s.buildings.garage&&s.today.used<E.trips(s)&&o.q<=E.seats(s)&&onRoad(s)<s.buildings.garage?'own':o.q<=3&&o.store<=1?'pool':'hire'
 }
 // Reserve enough quality for a hot trip when a suitable lot exists.
 // A mixed batch can also qualify on its weighted value. Preserve FEFO
 // whenever its oldest cases will already pass the receiving inspection.
 function loadFor(s,o,keep,arrival,loss,consume=false){
  const grade=E.standard(o)
  if(!loss||!grade)return take(s,o.p,o.q,consume,grade,keep,arrival)
  const first=take(s,o.p,o.q,false,grade,keep,arrival)
  if(first.quality-loss<grade&&stock(s,o.p,grade+loss,keep,arrival)>=o.q)
   return take(s,o.p,o.q,consume,grade+loss,keep,arrival)
  return consume?take(s,o.p,o.q,true,grade,keep,arrival):first
 }
 function shipInfo(s,o,mode,route){
  if(!o||!shops[o.store])return {why:'Заказ закрыт'}
  if(o.trial){mode='pool';route='short'}
  mode=mode||bestMode(s,o);route=route||s.today.drive[o.id]?.route||'short'
  if(!Object.hasOwn(E.paths,route)||!['pool','hire','own'].includes(mode))return {why:'Выберите маршрут'}
  const b=shops[o.store],keep=E.keepFor(s,o.p,o.id),minGrade=E.standard(o)
  const {freight:fee,minutes}=freight(s,o,mode,route),value=o.unit*o.q
  const end=E.now(s)+minutes,arrival=floor(end/840)+1
  const {protectedTrip,loss}=cooling(s,o,mode,route,minutes)
  const lot=loadFor(s,o,keep,arrival,loss)
  const quality=max(0,lot.quality-loss)
  const available=stock(s,o.p,minGrade,keep)
  const expires=lot.missing>0&&available>=o.q
  const held=stock(s,o.p,minGrade)-available
  const why=lot.missing&&!expires?(held?'Часть ящиков уже обещана другим магазинам':stock(s,o.p)>=o.q?'Не подходит качество':'Не хватает ящиков'):
   mode==='pool'&&(o.store>1||o.q>3)?'Сборный рейс берет до 3 ящиков в ближние магазины':
   mode==='own'&&!s.buildings.garage?'Сначала постройте гараж':
   mode==='own'&&o.q>E.seats(s)?'Нет места в машине':
   mode==='own'&&s.today.used>=E.trips(s)?'Рейсы на сегодня закончились':
   mode==='own'&&onRoad(s)>=s.buildings.garage?'Машина в пути':
   arrival>o.until?'До закрытия магазина не успеть':expires?'Срок партии истечет в пути':
   quality<E.standard(o)?'В жару качество упадет ниже нормы. Выберите шоссе с охлаждением':s.cash<fee?'Не хватает на доставку':''
  return {value,freight:fee,minutes,end,arrival,net:value-fee-lot.cost,cost:lot.cost,short:max(0,o.q-available),held,expires,quality,loss,protectedTrip:!!protectedTrip,mode,route,lag:E.payment(o),why}
 }
 // Compare the same payable quotes that ship() will use. If a player picks
 // a specific combination, keep even an infeasible quote so they see why.
 function delivery(s,o,mode,route){
  if(!o||o.trial)return shipInfo(s,o)
  const modes=[...new Set([bestMode(s,o),'hire',...(s.buildings.garage?['own']:[]),...(o.store<2&&o.q<=3?['pool']:[])])]
  const routes=Object.keys(E.paths),trained=s.today.drive[o.id]?.route
  const all=modes.flatMap(m=>routes.map(r=>shipInfo(s,o,m,r)))
  const deadline=E.showDeadline(s,o)
  const sort=(a,b)=>Number(a.end>=deadline)-Number(b.end>=deadline)||a.freight-b.freight||a.loss-b.loss||a.minutes-b.minutes
  const valid=all.filter(q=>!q.why).sort(sort)
  const best=valid[0]||shipInfo(s,o)
  const chosen=mode&&route?shipInfo(s,o,mode,route):
   valid.find(q=>(!mode||q.mode===mode)&&(!route||q.route===route))||shipInfo(s,o,mode,route)
  const bonus=(key,value)=>{
   const preview={...s,today:{...s.today,[key]:{...s.today[key],[o.id]:value}}}
   const q=shipInfo(preview,o,chosen.mode,chosen.route)
   return {saving:chosen.freight-q.freight,faster:chosen.minutes-q.minutes,quality:q.quality,gain:q.quality-chosen.quality,why:q.why,end:q.end}
  }
  return {...chosen,modes,best,trained,loadPerk:bonus('load',100),drivePerk:bonus('drive',{route:chosen.route,score:100})}
 }
 function prepare(s,id,kind,score,route='short'){
  if(!['drive','load'].includes(kind)||!E.validScore(score)||!s.orders.some(o=>o.id===id)||Object.hasOwn(s.today[kind],id)||!Object.hasOwn(E.paths,route))return false
  s.today[kind][id]=kind==='drive'?{score,route}:score
  s.xp+=Math.round(score*.06)
  return true
 }
 function ship(s,id,mode,route){
  const o=s.orders.find(o=>o.id===id)
  const a=shipInfo(s,o,mode,route)
  if(a.why)return false
  const batch=loadFor(s,o,E.keepFor(s,o.p,o.id),a.arrival,a.loss,true)
  batch.quality=a.quality
  if(a.loss)batch.loss=a.loss
  if(a.mode==='own')s.today.used++
  if(o.trial)a.mode='pickup'
  s.orders=s.orders.filter(o=>o.id!==id)
  if(s.focusOrder===id)delete s.focusOrder
  return send(s,'order',shops[o.store].name,o.p,o.q,a,batch,o)
 }
 function send(s,type,name,p,qty,a,batch,order=null){
  if(a.freight){book(s,-a.freight,'Рейс · '+name);s.today.freight+=a.freight}
  E.job(s,type,qty+' ящ. · '+name,a.minutes,{name,p,qty,order,batch,mode:a.mode,route:a.route,freight:a.freight,value:a.value,lag:a.lag})
  return true
 }
 function arrive(s,j){
  const {p,qty,batch,order:o,name,value,lag,freight}=j
  if(lag)s.due.push({id:j.id,value,day:s.day+lag,name})
  else book(s,value,'Оплата · '+name)
  const t=s.today
  t.rev+=value;t.cogs+=batch.cost;t.sent+=qty
  s.total.qty+=qty;s.total.ship++;s.xp+=18+min(12,qty)
  if(!s.total.brands.includes(p))s.total.brands.push(p)
  if(o){
   E.traceDelivery(s,j)
   E.served(s,o,batch)
   if(j.tour)E.tourArrived(s,j)
   const progress=s.club?{departure:j.tour?.id??j.id,arrived:t.minutes,clubDay:s.club.active}:{}
   t.done.push({...o,...progress,mode:j.mode,grade:batch.quality,freight,net:value-freight-batch.cost})
   s.rep=min(100,s.rep+(o.store>1?4:2));s.total.deals++
   if(o.series)s.total.series++
  }
  if(batch.edition)E.tasteSeries(s,p,batch)
  s.market[p].filled+=qty
  E.note(s,name+' · '+(lag?'получим '+value+' ₽ в день '+(s.day+lag):'получено '+value+' ₽'),'coin',o?{receipt:o.id}:null)
 }
 // The first expiry and average quality of this shipment set the ceiling.
 // Visiting a shop never draws another random number.
 function appetite(s,p,keep,arrival=s.day,batch=null){
  const lot=s.lots.filter(a=>a.p===p&&a.end>=arrival&&E.unlocked(a,keep)>0).sort((x,y)=>x.end-y.end||x.id-y.id)[0]
  const quality=batch?.quality??lot?.quality??90,days=lot?lot.end-s.day:3
  const expiring=days===0?12:days===1?4:0
  const deal=E.active(s)?s.rivals.reduce((low,a)=>a.stock[p]>0?min(low,a.rates[p]):low,1):1
  const crowd=clamp((E.demand(s,p)-1)*18,-6,6),competition=(1-deal)*29
  const local=(E.roll(s.seed,s.day,p,951)-.5)*10
  const ceiling=clamp(round(16+(s.rep-50)*.06+(quality-90)*.42+crowd+local-expiring-competition),-8,25)
  const drop=clamp(2.5/E.demand(s,p),1.4,4)
  return {quality,days,ceiling,drop,deal}
 }
 function spotInfo(s,p,markup=0,release=false){
  const end=E.now(s)+15,arrival=floor(end/840)+1
  const keep=release?undefined:E.keepFor(s,p),available=stock(s,p,0,keep,arrival),held=stock(s,p)-stock(s,p,0,keep)
  const unit=round(E.quote(s,p)*(1+markup/100))
  // Demand can rise or fall at a lot boundary. Search largest first, and
  // evaluate each actual FEFO load rather than iterating to a fixed point.
  let n=max(0,min(available,1+floor((25-markup)/1.4))),a,appetiteQuote,demandQty,cost
  do{
   const batch=n?take(s,p,n,false,0,keep,arrival):null
   appetiteQuote=appetite(s,p,keep,arrival,batch)
   a=E.compete(s,p,markup,appetiteQuote.quality)
   demandQty=min(a.demandQty,max(0,1+floor((appetiteQuote.ceiling-markup)/appetiteQuote.drop)))
   if(n<=demandQty||n<=1){
    if(!demandQty)n=0
    cost=n?batch.cost:0
    break
   }
  }while(--n>0)
  const {ceiling}=appetiteQuote,net=n*unit-cost
  const expiring=s.lots.filter(l=>l.p===p&&l.end===s.day)
  const count=sum(expiring,l=>E.unlocked(l,keep)),late=arrival>s.day,left=late?count:max(0,count-n)
  const waste=left?take(s,p,count,false,0,keep).cost-(late?0:cost):0
  const tooLate=!available&&count>0&&late
  const why=s.today.spot.includes(p)?'Торги завершены':!available?tooLate?'Срок партии истечет до приемки':held?'Все ящики отложены для магазинов':'Нет запаса':
   !n?markup>ceiling?'Цена выше бюджета покупателей':'Снизьте цену или дождитесь нового спроса':''
  return {...a,...appetiteQuote,markup,demandQty,available,held,n,unit,cost,value:n*unit,net,end,arrival,count,left,waste,after:net-waste,why,tooLate}
 }
 function priceOptions(s,p,release=false){
  const all=Array.from({length:51},(_,i)=>spotInfo(s,p,i-25,release))
  const valid=all.filter(a=>!a.why)
  const best=valid.slice().sort((a,b)=>b.after-a.after||b.n-a.n)[0]
  const volume=valid.slice().sort((a,b)=>b.n-a.n||b.net-a.net)[0]
  return {all,best,volume}
 }
 function spot(s,p,markup,release=false){
  if(!s.recipes.includes(p)||!Number.isInteger(markup)||markup< -25||markup>25)return false
  const a=spotInfo(s,p,markup,release)
  if(a.why)return false
  const batch=take(s,p,a.n,true,0,release?undefined:E.keepFor(s,p),a.arrival)
  s.today.spot.push(p);s.today.openVolume[p]+=a.n
  return send(s,'sale','Оптовый рынок',p,a.n,{...a,minutes:15,mode:'pickup',route:'short',lag:0,freight:0},batch)
 }
 // A buyer from the test kitchen only accepts the trial blend. Hide
 // ordinary lots from take(), and keep all boxes pledged to other shops.
 function pickupInfo(s,p){
  const e=E.edition(s,p)
  if(!Number.isInteger(p)||!e?.bid||!e.current||e.pickup)return {why:'Предложение закрыто'}
  const keep=new Map(),minutes=[16,22,38][e.aim]
  const end=E.now(s)+minutes,arrival=floor(end/840)+1
  const name=E.briefShops[e.aim]
  for(const row of E.promises(s,p))for(const a of row.parts)keep.set(a.id,(keep.get(a.id)||0)+a.qty)
  let ready=0
  for(const l of s.lots)if(l.p===p){
   if(l.edition!==e.first)keep.set(l.id,l.qty)
   else ready+=l.qty
  }
  const lot=take(s,p,1,false,0,keep,arrival)
  const why=arrival>e.until?'Покупатель не успеет забрать ящик до конца серии':
   !ready?s.jobs.some(j=>j.lot?.p===p&&j.lot.edition===e.first)?'Дождитесь ящиков из цеха':'Нужен ящик своего рецепта':
   !stock(s,p,0,keep)?'Ящики серии отложены для заказов':
   lot.missing?'К приемке срок годности истечет':''
  return {name,minutes,end,arrival,keep,why,lotId:lot.origin[0],value:e.bid,quality:lot.quality,cost:lot.cost,net:e.bid-lot.cost}
 }
 function pickupSeries(s,p){
  const a=pickupInfo(s,p)
  if(a.why)return false
  const batch=take(s,p,1,true,0,a.keep,a.arrival)
  s.editions[p].pickup=s.day
  return send(s,'sale',a.name,p,1,{...a,mode:'pickup',route:'short',lag:0,freight:0},batch)
 }
 function fairInfo(s,p,n=1,release=false){
  const c=E.climate(s),hall=E.district(s,3)
  const reduction=(c.rain?.38:c.snow?.25:0)*(1-hall/3)
  const rate=[.85,1,1.4,.56][c.slot]*(1-reduction)*(mods(s).fair||1)
  const buyers=max(0,floor((2.1+s.rep/42)*E.demand(s,p)*rate)-s.market[p].shelf)
  const arrival=floor((E.now(s)+21)/840)+1
  const keep=release?undefined:E.keepFor(s,p),avail=stock(s,p,95,keep,arrival),today=stock(s,p,95,keep)
  const held=stock(s,p,95)-today,unit=round(E.quote(s,p)*1.32),fee=mods(s).fee??(390-130*hall)
  const value=n*unit,batch=take(s,p,n,false,95,keep,arrival),cost=batch.cost
  return {max:buyers,stockQty:avail,held,arrival,unit,value,cost,fee,net:value-cost-fee,
   why:s.today.fair?'Сегодня уже торговали':avail<n?today>=n?'Партия не успеет на ярмарку до истечения срока':held?'Часть ящиков отложена для магазинов':'Нужно качество от 95':buyers<n?'Мало покупателей':fee>s.cash?'Не хватает на место':''}
 }
 function fair(s,p,n,release=false){
  if(!s.recipes.includes(p)||!Number.isInteger(n)||n<1)return false
  const a=fairInfo(s,p,n,release)
  if(a.why)return false
  const batch=take(s,p,n,true,95,release?undefined:E.keepFor(s,p),a.arrival)
  s.today.fair={p,n};s.today.openVolume[p]+=n;s.total.fairs++
  return send(s,'sale','Ярмарка',p,n,{...a,minutes:21,mode:'stall',route:'short',lag:0,freight:a.fee},batch)
 }
 const missingOrders=s=>s.orders.filter(o=>o.accepted&&o.until<=s.day)
 const penalty=o=>round(o.unit*o.q*.12)
 function closeCompetition(s){
  if(!E.active(s))return
  const items=s.previewBrand?.day<=s.day&&!s.recipes.includes(s.previewBrand.p)?s.recipes.concat(s.previewBrand.p):s.recipes
  for(const p of items){
   const market=s.market[p]
   const comparison=E.compete(s,p,0,89,0,true)
   for(const a of comparison.split){
    const r=s.rivals[a.id]
    r.sold[p]+=a.sold;r.stock[p]-=a.sold
   }
   market.rivalSales=sum(s.rivals,r=>r.sold[p])
  }
  s.trading??=[]
  const sales=products.map(t=>[s.market[t.id].filled,...s.rivals.map(a=>a.sold[t.id])])
  s.trading.unshift({day:s.day,sales})
  if(s.trading.length>7)s.trading.length=7
 }
 return {roadImpact,freight,onRoad,cooling,bestMode,loadFor,shipInfo,delivery,prepare,ship,arrive,appetite,priceOptions,spotInfo,spot,pickupInfo,pickupSeries,fairInfo,fair,missingOrders,penalty,closeCompetition}
}
if(typeof module!=='undefined')module.exports=DairyDispatch
