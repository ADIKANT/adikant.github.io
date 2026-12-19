// One manifest, one paid departure, one ordinary delivery event per shop.
// Street lengths are gameplay kilometres, not measured from illustration pixels.
const DairyFleet=D=>{
 const depot=6,gate=7
 const streets=[[depot,gate,5],[gate,0,3],[gate,2,43],[0,1,13],[1,4,6],[4,3,49],[2,5,5],[5,3,23]]
 const network=Array.from({length:8},(_,i)=>Array.from({length:8},(_,j)=>({km:i===j?0:Infinity,via:i===j?[i]:[]})))
 for(const [a,b,km] of streets){
  network[a][b]={km,via:[a,b]}
  network[b][a]={km,via:[b,a]}
 }
 for(let k=0;k<8;k++)for(let i=0;i<8;i++)for(let j=0;j<8;j++){
  const a=network[i][k],b=network[k][j]
  if(network[i][j].km>a.km+b.km)network[i][j]={km:a.km+b.km,via:a.via.concat(b.via.slice(1))}
 }
 const roadLeg=(from,to)=>network[from][to]
 const drops=s=>Math.max(2,s.buildings.garage+1)
 const runOrders=s=>s.orders.filter(o=>!o.trial&&(s.buildings.garage||o.store<2))
 const readyToLoad=(s,o)=>D.stock(s,o.p,D.standard(o),D.keepFor(s,o.p,o.id))>=o.q
 // Load the most demanding stop first, then assign the rest by expiry.
 // Keep both the itinerary and the job ids in the driver's chosen order.
 function manifest(s,stops,ids,consume=false){
  const inventory=consume?s:{lots:s.lots.map(l=>({...l}))}
  const list=stops.map(d=>({...d,standard:D.standard(d.o),keep:D.keepFor(s,d.o.p,ids)}))
  const grade=d=>d.standard?d.standard+d.loss:0
  const priority=list.slice().sort((a,b)=>grade(b)-grade(a)||b.arrival-a.arrival)
  for(const d of priority){
   const {o,keep,arrival,loss,standard}=d
   const available=D.stock(inventory,o.p,standard,keep)
   const batch=D.loadFor(inventory,o,keep,arrival,loss,true)
   const quality=Math.max(0,batch.quality-loss)
   const expires=available>=o.q&&batch.missing>0
   const problem=batch.missing&&!expires?(keep?'Часть товара уже обещана. Не хватает ящиков · ':'Не хватает ящиков нужного качества · ')+batch.missing:
    arrival>o.until?'Не успеем до закрытия':expires?'Истечет срок':
    quality<standard?'Качество упадет до '+quality+' из '+standard+'. Выберите шоссе или поменяйте порядок':''
   Object.assign(d,{batch,quality,missing:batch.missing,problem})
  }
  return list
 }
 function tourInfo(s,ids,route='short'){
  if(!Array.isArray(ids)||!Object.hasOwn(D.paths,route)||ids.length>drops(s)||new Set(ids).size!==ids.length)return {why:'Проверьте остановки'}
  const orders=ids.map(id=>s.orders.find(o=>o.id===id))
  if(orders.some(o=>!o||o.trial))return {why:'Заказ недоступен для развозки'}
  if(new Set(orders.map(o=>o.store)).size!==orders.length)return {why:'Для каждой точки выберите один заказ'}
  const qty=D.sum(orders,o=>o.q),local=qty<=3&&orders.every(o=>o.store<2)
  const free=s.buildings.garage&&D.onRoad(s)<s.buildings.garage&&s.today.used<D.trips(s)
  const mode=local&&!free?'pool':'own',seats=mode==='pool'?3:D.seats(s)
  let why=s.day<2||!s.total.ship?'Сначала выполните первый заказ':
    mode==='own'&&!s.buildings.garage?'Без гаража можно везти до трех ящиков в два ближних магазина':
    qty>seats?'Освободите места в машине · '+(qty-seats):
    mode==='own'&&!free?s.today.used>=D.trips(s)?'Рейсы на сегодня закончились':'Все машины в пути':''
  const start=D.now(s),points=[]
  let minutes=0,km=0,freight=0,separate=0,net=0,revenue=0,from=depot
  for(const o of orders){
   const leg=roadLeg(from,o.store)
   const direct=D.freight(s,o,mode,route)
   const cost=D.freight(s,o,mode,route,from===depot?null:leg.km,true)
   const begin=start+minutes
   minutes+=cost.minutes;km+=leg.km;freight+=cost.freight;separate+=direct.freight
   const end=start+minutes,arrival=Math.floor(end/840)+1,value=o.unit*o.q
   const {loss}=D.cooling(s,o,mode,route,minutes)
   const show=D.showDeadline(s,o)
   points.push({o,from,show,missed:end>=show,km:leg.km,start:begin,end,arrival,loss,freight:cost.freight,value,lag:D.payment(o)})
   from=o.store;revenue+=value
  }
  const stops=manifest(s,points,ids).map(({batch,keep,standard,...d})=>{
   if(!why&&d.problem)why=D.shops[d.o.store].name+' · '+d.problem
   net+=d.value-d.freight-batch.cost
   return d
  })
  if(!why)why=orders.length<2?'Выберите минимум два магазина':s.cash<freight?'На дорогу не хватает '+(freight-s.cash)+' ₽. В кассе '+s.cash+' ₽.':''
  return {ids,route,mode,seats,qty,stops,misses:stops.filter(d=>d.missed).length,km,minutes,freight,separate,saved:separate-freight,net,revenue,start,end:start+minutes,why}
 }
 function bestTour(s,ids,route='short'){
  if(!Array.isArray(ids)||ids.length>drops(s)||ids.length<2)return null
  let best=null
  const check=(list,left)=>{
   if(left.length){for(const id of left)check([...list,id],left.filter(n=>n!==id));return}
   const a=tourInfo(s,list,route)
   if(a.why)return
   if(!best||a.misses<best.misses||a.misses===best.misses&&(a.freight<best.freight||a.freight===best.freight&&a.minutes<best.minutes))best=a
  }
  check([],ids)
  return best
 }
 // The recommendation is deliberately small: pick a feasible pair, leaving
 // additional destinations and the order of stops to the player.
 function suggestedTour(s){
  if(s.day<2||!s.total.ship||s.orders.length<2||!D.boxes(s))return null
  const pool=runOrders(s).filter(o=>readyToLoad(s,o)).sort((a,b)=>Number(b.accepted)-Number(a.accepted)||a.until-b.until).slice(0,10)
  let best=null
  for(let i=0;i<pool.length;i++)for(let j=i+1;j<pool.length;j++){
   const a=pool[i],b=pool[j]
   if(a.store===b.store)continue
   for(const route of ['short','safe','fast']){
    const t=bestTour(s,[a.id,b.id],route)
    if(!t||t.misses||t.saved<=0||t.net<0)continue
    const priority=Number(a.accepted)+Number(b.accepted)
    if(!best||priority>best.priority||priority===best.priority&&t.net>best.net)best={...t,priority}
   }
  }
  return best
 }
 // Use one parcel per shop. Temperature icons are puzzle labels, not
 // real storage specifications. A movable divider fits the actual load.
 function loadingTask(s,ids,route){
  const a=tourInfo(s,ids,route)
  if(a.why||ids.some(id=>s.today.load[id]!==undefined))return null
  const groups=a.stops.map(({o},i)=>({id:o.id,stop:i+1,buyer:D.shops[o.store].name,
   product:D.products[o.p].name,qty:o.q,temp:['rich','fresh'].includes(D.products[o.p].family)?2:5}))
  return {ids:ids.slice(),route,groups,freight:a.freight,minutes:a.minutes}
 }
 function prepareTour(s,ids,route,score){
  if(!D.validScore(score)||!loadingTask(s,ids,route))return false
  for(const id of ids)D.prepare(s,id,'load',score,route)
  return true
 }
 function departTour(s,ids,route='short'){
  const a=tourInfo(s,ids,route)
  if(a.why)return false
  const start=a.start,end=a.end,id=s.seq,stores=a.stops.map(d=>d.o.store)
  if(a.mode==='own')s.today.used++
  D.book(s,-a.freight,'Развозка · '+stores.map(i=>D.shops[i].name).join(' → '))
  s.today.freight+=a.freight
  const loading=manifest(s,a.stops,ids,true)
  for(const [index,d] of loading.entries()){
   const {o,freight,value,lag,batch}=d,p=o.p,qty=o.q,name=D.shops[o.store].name
   batch.quality=d.quality
   if(d.loss)batch.loss=d.loss
   const tour={id,start,end,stores,index,km:a.km,saved:a.saved}
   D.job(s,'order',qty+' ящ. · '+name,d.end-d.start,{name,p,qty,order:o,batch,mode:a.mode,route,freight,value,lag,tour},d.start)
  }
  s.orders=s.orders.filter(o=>!ids.includes(o.id))
  if(ids.includes(s.focusOrder))delete s.focusOrder
  return true
 }
 function tourArrived(s,j){
  const t=j.tour
  if(!t||t.index!==t.stores.length-1)return
  const record=s.tours??={count:0,saved:0,max:0}
  record.count++;record.saved+=t.saved;record.max=Math.max(record.max,t.stores.length)
  record.last={stores:t.stores,day:s.day,km:t.km,saved:t.saved,id:t.id}
  s.xp+=10*t.stores.length
  D.note(s,'Развозка завершена · '+t.km+' км. '+(t.saved>0?'Сэкономили '+t.saved+' ₽ на рейсах.':'Все магазины получили заказы.'),'van')
 }
 return {loadingTask,prepareTour,depot,roadLeg,drops,runOrders,readyToLoad,tourInfo,bestTour,suggestedTour,departTour,tourArrived}
}
if(typeof module!=='undefined')module.exports=DairyFleet
