// Shipping spends transport costs and locks the lot at departure. Revenue is settled only on arrival.
const DairyDispatch=E=>{
 const {sum,clamp,shops,products,book,take,stock,mods}=E
 const {round,min,max,floor}=Math
 function freight(s,o,mode='pool',route='short'){
  const km=shops[o.store].km,weather=E.climate(s),rate=E.paths[route],own=mode==='own'
  const collective=mode==='pool',base=own?62+km*5+o.q*13:collective?100+km*6+o.q*32:360+km*11+o.q*34
  const conditions=(mods(s).road||1)*(1+weather.rain*.29+weather.snow*.25+weather.fog*.17)
  const impact=route==='safe'?1+(conditions-1)*.12:route==='fast'?1+(conditions-1)*.32:conditions
  const load=s.today.load?.[o.id]||0,drive=s.today.drive?.[o.id]?.score||0
  const discount=(load*.0006+drive*.0011)
  const bridge=1-E.district(s,0)*.06
  const cost=round(base*rate[2]*impact*(1-discount)*bridge)
  const minutes=round((12+km*.94+(collective?4:0))*rate[3]*impact*(1-load*.001)*bridge)
  return {freight:cost,minutes}
 }
 function bestMode(s,o){
  return s.buildings.garage&&s.today.used<E.trips(s)&&o.q<=E.seats(s)&&s.jobs.filter(j=>j.mode==='own').length<s.buildings.garage?'own':o.q<=3&&o.store<=1?'pool':'hire'
 }
 function shipInfo(s,o,mode,route){
  if(!o||!shops[o.store])return {why:'Заказ закрыт'}
  mode=mode||bestMode(s,o);route=route||s.today.drive[o.id]?.route||'short'
  if(!Object.hasOwn(E.paths,route)||!['pool','hire','own'].includes(mode))return {why:'Выберите маршрут'}
  const b=shops[o.store],lot=take(s,o.p,o.q,false,b.standard)
  const {freight:fee,minutes}=freight(s,o,mode,route),value=o.unit*o.q
  const end=E.now(s)+minutes,arrival=floor(end/840)+1
  const why=lot.missing?(stock(s,o.p)>=o.q?'Не подходит качество':'Не хватает ящиков'):
   mode==='pool'&&(o.store>1||o.q>3)?'Сборный рейс берёт до 3 ящиков в ближние магазины':
   mode==='own'&&!s.buildings.garage?'Сначала постройте гараж':
   mode==='own'&&o.q>E.seats(s)?'Нет места в машине':
   mode==='own'&&s.today.used>=E.trips(s)?'Рейсы на сегодня закончились':
   mode==='own'&&s.jobs.filter(j=>j.mode==='own').length>=s.buildings.garage?'Машина в пути':
   arrival>o.until?'До закрытия магазина не успеть':s.cash<fee?'Не хватает на доставку':''
  return {value,freight:fee,minutes,end,arrival,net:value-fee-lot.cost,cost:lot.cost,short:lot.missing,quality:lot.quality,mode,route,lag:b.lag,why}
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
  const batch=take(s,o.p,o.q,true,shops[o.store].standard)
  if(a.mode==='own')s.today.used++
  s.orders=s.orders.filter(o=>o.id!==id)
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
   t.done.push({...o,mode:j.mode,freight,net:value-freight-batch.cost})
   s.rep=min(100,s.rep+(o.store>1?4:2));s.total.deals++
   if(o.series)s.total.series++
  }
  s.market[p].filled+=qty
  E.note(s,name+' · '+(lag?'оплата в день '+(s.day+lag):'получено '+value+' ₽'),'coin')
 }
 function spotInfo(s,p,markup=0){
  const quality=take(s,p,1).quality||90
  const unit=round(E.quote(s,p)*(1+markup/100))
  const a=E.compete(s,p,markup,quality)
  const n=min(stock(s,p),a.demandQty),cost=take(s,p,n).cost
  return {...a,n,unit,cost,value:n*unit,net:n*unit-cost,why:s.today.spot.includes(p)?'Торги завершены':!stock(s,p)?'Нет запаса':!n?'Снизьте цену или дождитесь нового спроса':''}
 }
 function spot(s,p,markup){
  if(!s.recipes.includes(p)||!Number.isInteger(markup)||markup< -25||markup>25)return false
  const a=spotInfo(s,p,markup)
  if(a.why)return false
  const batch=take(s,p,a.n,true)
  s.today.spot.push(p);s.today.openVolume[p]+=a.n
  return send(s,'sale','Оптовый рынок',p,a.n,{...a,minutes:15,mode:'pickup',route:'short',lag:0,freight:0},batch)
 }
 function fairInfo(s,p,n=1){
  const c=E.climate(s),hall=E.district(s,3)
  const reduction=(c.rain?.38:c.snow?.25:0)*(1-hall/3)
  const rate=[.85,1,1.4,.56][c.slot]*(1-reduction)*(mods(s).fair||1)
  const buyers=max(0,floor((2.1+s.rep/42)*E.demand(s,p)*rate)-s.market[p].shelf)
  const avail=stock(s,p,95),unit=round(E.quote(s,p)*1.32),fee=mods(s).fee??(390-130*hall)
  const value=n*unit,cost=take(s,p,n,false,95).cost
  return {max:buyers,stockQty:avail,unit,value,cost,fee,net:value-cost-fee,
   why:s.today.fair?'Сегодня уже торговали':avail<n?'Нужно качество от 95':buyers<n?'Мало покупателей':fee>s.cash?'Не хватает на место':''}
 }
 function fair(s,p,n){
  if(!s.recipes.includes(p)||!Number.isInteger(n)||n<1)return false
  const a=fairInfo(s,p,n)
  if(a.why)return false
  const batch=take(s,p,n,true,95)
  s.today.fair={p,n};s.today.openVolume[p]+=n;s.total.fairs++
  return send(s,'sale','Ярмарка',p,n,{...a,minutes:21,mode:'stall',route:'short',lag:0,freight:a.fee},batch)
 }
 const missingOrders=s=>s.orders.filter(o=>o.accepted&&o.until<=s.day)
 const penalty=o=>round(o.unit*o.q*.12)
 function closeCompetition(s){
  if(!E.active(s))return
  for(const p of s.recipes){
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
 return {freight,bestMode,shipInfo,prepare,ship,arrive,spotInfo,spot,fairInfo,fair,missingOrders,penalty,closeCompetition}
}
if(typeof module!=='undefined')module.exports=DairyDispatch
