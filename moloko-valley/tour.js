// Hand-traced streets on delivery-map.webp. Network distances, payment times
// and the path animation refer to the same ordered list of stops.
'use strict'
const Roads=(()=>{
 const points=[[414,528],[269,240],[844,609],[1391,267],[795,267],[1232,582],[420,758],[698,599]]
 const bends={
  '6-7':[[439,735],[460,704],[510,689],[594,679],[638,661],[658,645],[670,621]],
  '7-0':[[652,581],[630,554],[626,536],[590,523],[547,508],[462,527]],
  '7-2':[[763,605],[800,611]],
  '0-1':[[319,518],[301,467],[269,444],[232,423],[220,391],[229,355],[257,324],[305,293],[325,259],[323,230]],
  '1-4':[[377,209],[451,224],[503,233],[538,226],[589,192],[641,190],[626,219],[647,244],[709,256]],
  '4-3':[[809,202],[932,179],[1017,181],[1038,206],[1042,233],[1090,245],[1137,224],[1178,233],[1244,267],[1290,270]],
  '2-5':[[947,611],[1005,593],[1058,566],[1104,572],[1151,553],[1206,571]],
  '5-3':[[1280,557],[1297,517],[1308,466],[1343,442],[1391,414],[1422,385],[1434,336],[1381,282]]
 }
 function leg(a,b){
  const via=D.roadLeg(a,b).via,list=[points[a]]
  for(let i=1;i<via.length;i++){
   const u=via[i-1],v=via[i]
   const path=bends[u+'-'+v]||bends[v+'-'+u].slice().reverse()
   list.push(...path,points[v])
  }
  return list
 }
 function d(path){
  let line='M'+path[0].join(' ')
  for(let k=1;k<path.length-1;k++){
   const [x,y]=path[k],[u,v]=path[k+1]
   line+=' Q'+x+' '+y+' '+(x+u)/2+' '+(y+v)/2
  }
  return line+' L'+path.at(-1).join(' ')
 }
 function chart(stores,choices=[],tour=null,progress=0){
  const selected=stores.map((n,i)=>leg(i?stores[i-1]:D.depot,n))
  const trail=selected.map((a,i)=>{
   const color=tour&&i<tour.index?'#197245':tour&&i>tour.index?'#967642':'#1479a2',path=d(a)
   return `<path d="${path}" stroke="#fff9de" stroke-width="34"/><path d="${path}" stroke="${color}" stroke-width="21"/><path d="${path}" stroke="#fff" stroke-width="5" stroke-dasharray="13 24"/>`
  }).join('')
  const drawing=selected.length?d(tour?selected[tour.index]:selected.flat()):''
  const vehicle=drawing&&(tour||!reduced())?`<g id="mapVan"><image href="${asset('van')}" transform="scale(-1 1)" x="-84" y="-90" width="168" height="110"/>${tour||reduced()?'':`<animateMotion dur="${stores.length*3}s" repeatCount="indefinite" path="${drawing}"/>`}</g>`:''
  const active=tour?`<path id="vanRoute" d="${drawing}" stroke="none"/>`:''
  const pins=points.slice(0,7).map(([x,y],i)=>{
   const index=stores.indexOf(i),o=choices.find(a=>a.store===i)
   if(i!==D.depot&&index<0&&!o)return ''
   const label=i===D.depot?img('shed',''):index>=0?(tour&&index<tour.index?'✓':index+1):'+'
   const pos=`left:${x/16.72}%;top:${(y-49)/9.41}%`
   const css='waypoint '+(i===D.depot?'depot':index<0?'spare':tour&&index<tour.index?'checked':'')
   if(!o||tour)return `<span class="${css}" style="${pos}">${label}</span>`
   const selected=index>=0?'Убрать остановку '+(index+1):'Добавить остановку'
   return `<button class="${css}" style="${pos}" data-act="tourPin:${i}" aria-label="${selected} · ${storesName(i)}">${label}</button>`
  }).join('')
  return `<div class="town-map" style="background-image:url('${asset('delivery-map')}')"><svg viewBox="0 0 1672 941" aria-hidden="true"><g fill="none" stroke-linejoin="round" stroke-linecap="round">${trail}${active}</g>${vehicle}</svg>${pins}</div>`
 }
 const storesName=i=>D.shops[i].name
 function locate(value){
  const path=$('#vanRoute'),van=$('#mapVan')
  if(!path?.getPointAtLength||!van)return
  const len=path.getTotalLength(),at=len*value
  const a=path.getPointAtLength(at),b=path.getPointAtLength(Math.min(len,at+5))
  van.setAttribute('transform','translate('+a.x+' '+a.y+') scale('+(b.x<a.x?-1:1)+' 1)')
 }
 return {chart,locate,leg}
})()
function tourDoor(always=false){
 if(s.day<2||!s.total.ship)return ''
 const n=D.runOrders(s).length,t=D.suggestedTour(s)
 if(!always&&!t&&n<2)return ''
 return line('van','Развозка за один рейс',t?'Два магазина · экономия до '+rub(t.saved):'Выберите остановки на карте долины','tour',flag(t?'Готово':'Маршрут',t?'yellow':''))
}
function newTour(){
 const t=D.suggestedTour(s)
 return show('tour',{ids:t?.ids||[],route:t?.route||'short'})
}
function tourPick(id,fromMap=false){
 if(view.id!=='tour')return
 const ids=view.ids.slice()
 const selected=fromMap?ids.find(k=>orderFor(k).store===id):ids.find(k=>k===id)
 if(selected)return update({ids:ids.filter(k=>k!==selected)},true)
 const choices=D.runOrders(s).filter(o=>o.store===id)
 const o=fromMap?choices.find(a=>D.readyToLoad(s,a))||choices[0]:orderFor(id)
 if(!o)return
 const replace=ids.findIndex(k=>orderFor(k).store===o.store)
 if(replace!==-1)ids[replace]=o.id
 else if(ids.length<D.drops(s))ids.push(o.id)
 else return toast('Сначала уберите одну остановку.','van')
 return update({ids},true)
}
function tour({ids,route,confirm=false}){
 const a=D.tourInfo(s,ids,route)
 if(!a.stops)return sheet('Развозка','van',note(a.why),mainBtn('orders','Проверить заявки'))
 const shops=D.runOrders(s),best=ids.length>1?D.bestTour(s,ids,route):null
 const saveShow=best&&best.misses<a.misses
 const reordered=best&&(saveShow||best.freight<a.freight||a.why)
 const festivalStop=a.stops.find(x=>x.o.festival)
 const breakfastStop=a.stops.find(x=>D.breakfastOrder(s,x.o))
 const breakfastSaved=breakfastStop?.missed&&best?.stops.some(x=>x.o.id===breakfastStop.o.id&&!x.missed)
 function showNotice({o,show,end,missed}){
  if(D.breakfastOrder(s,o))return note('<b>Завтрак до 12:00. Прибудем в '+eta(end)+'.</b> '+(missed?'Кафе примет товар, но на витрину не поставит.':'Успеем на витрину.'),missed?'warn':'')
  const r=D.festivals[o.festival],f=s.festival
  const atRisk=f&&f.marks.length+f.until-s.day+1===r.goal
  const outcome=missed?'Магазин заплатит, отметки не будет.'+(atRisk?' Потеряем премию '+rub(r.prize)+'.':''):
   'Успеваем на показ.'+(atRisk?' Сохраняем шанс на премию '+rub(r.prize)+'.':'')
  return note('<b>Показ до '+eta(show)+'. Прибудем в '+eta(end)+'.</b> '+outcome,missed?'warn':'')
 }
 const flow=a.stops.map(({o,show,missed,start,end,quality,loss,problem,value,freight,lag,arrival,km},i)=>{
  const name=stores(o.store).name,goods=pr(o.p).name+' · '+plural(o.q)
  const qualityText='Качество '+quality+(loss?' (−'+loss+')':'')
  const timing=(lag?'Оплата в день '+(arrival+lag):'Платят сразу')+' · '+qualityText
  const actions=confirm?flag(eta(end)):group(i?btn('tourUp:'+i,'↑','tour-up',false,'Раньше · '+name):'',btn('tourPick:'+o.id,'×','tour-up',false,'Убрать · '+name))
  const deadline=!confirm&&Number.isFinite(show)?showNotice({o,show,end,missed}):''
  return card(row('<b>'+Number(i+1)+'. '+name+'</b>',actions),row(small(goods),small(km+' км · '+eta(end))),
    problem?whyNote(problem)+link('order:'+o.id,'Открыть заказ'):small(timing),deadline,confirm?count('За товар',rub(value))+count('За дорогу','−'+rub(freight)):'')
 }).join('')
 const map=Roads.chart(a.stops.map(d=>d.o.store),confirm?[]:shops)
 const dashboard=metrics(['Расстояние',a.km+' км'],['Дорога',rub(a.freight)],['В кузове',a.qty+' / '+a.seats])
 const compare=a.saved>0?note('Один рейс дешевле на '+rub(a.saved)+'. По отдельности по той же дороге вышло бы '+rub(a.separate)+'.'):
  a.saved<0?whyNote('По отдельности на '+rub(-a.saved)+' дешевле. Измените порядок остановок.'):''
 const footer=(a.mode==='pool'?'Машина кооператива':'Свой фургон')+' · '+a.minutes+' мин'
 if(confirm)return sheet(festivalStop?.missed?'Опоздаем на показ':breakfastStop?.missed?'Не успеем к завтраку':'Отправить рейс?','truck',
    (festivalStop?showNotice(festivalStop):'')+(breakfastStop?showNotice(breakfastStop):'')+
    (saveShow?btn('tourHint','Переставить остановки'):'')+map+dashboard+compare+flow+
    card(count('Поступит от магазинов',rub(a.revenue)),row('<b>Заработаем</b>',priceText(a.net)),small('За вычетом дороги и себестоимости. Расходы на весь путь спишем при отправке.'))+
    whyNote(a.why),btn('tourEdit','Изменить')+mainBtn('tourGo',kidAction('ride','В путь · '+rub(a.freight)),!!a.why),footer)
 const choices=shops.filter(o=>!ids.includes(o.id)).map(o=>{
  const chosen=ids.some(k=>orderFor(k).store===o.store),ok=D.readyToLoad(s,o)
  return line('p'+o.p,stores(o.store).name,pr(o.p).name+' · '+plural(o.q)+(o.accepted?' · Обещали':''),ok?'tourPick:'+o.id:'order:'+o.id,flag(!ok?'Подготовить':chosen?'Заменить':'+ В рейс',ok?'':'yellow'))
 }).join('')
 const reorder=ids.length===2?row(small('Сначала · '+stores(a.stops[0].o.store).name),link('tourFlip','Поменять местами')):''
 const hint=reordered?line('map',saveShow?(breakfastSaved?'Успеем к завтраку':'Успеем на показ'):a.why?'Есть подходящий порядок':'Можно сэкономить еще '+rub(a.freight-best.freight),saveShow?'Первая остановка '+stores(best.stops[0].o.store).name+'. Дорога обойдется в '+rub(best.freight)+'.':'Проверьте, в какой магазин удобнее заехать первым.','tourHint',flag(saveShow?'Выбрать':'Подсказать','yellow')):
  best&&!a.why&&!a.misses?row('<b>Удачный порядок!</b>',flag('Финиш в '+eta(a.end))):''
 return sheet('Развозка за один рейс','van',
  map+dashboard+tabs(Object.entries(D.paths).map(([k,b])=>['tourRoad:'+k,b[0]]),'tourRoad:'+route)+
  (ids.length>1?reorder+hint+whyNote(a.why)+(!a.why?compare:''):note('Выберите на карте два магазина или добавьте их из списка. Первым едем к точке 1.'))+
  (!a.why&&D.adult(s)&&ids.every(id=>s.today.load[id]===undefined)?
   btn('loadTour','Погрузить по адресам')+small('Можно пропустить. Удачная погрузка снижает цену и время в пути.'):
   ids.length&&ids.every(id=>s.today.load[id]!==undefined)?small('Скидка за погрузку уже учтена.'):'')+
  (flow?row('<b>Остановки · '+ids.length+' / '+D.drops(s)+'</b>',link('tourClear','Очистить'))+flow:'')+
  (choices?'<h3>Еще заказы</h3>'+choices:'')+
  (shops.length<2?note('Нужно хотя бы два магазина. Витрины и договоры помогут собрать больше заказов.'):'')+
  small(s.buildings.garage?'Стрелка ↑ поднимает остановку в очереди. На шоссе груз остается холодным.':'До постройки гаража можно совместить заказы «У дома» и «Доброй лавки». Вместе поместится до трех ящиков.')+
  (s.tours?small('Развозок · '+s.tours.count+' · разница с отдельными рейсами '+signed(s.tours.saved)):''),
  btn('orders','К заказам')+mainBtn('tourReview',kidAction('map','Проверить рейс'),!!a.why),footer)
}
function sendTour(){
 if(view.id!=='tour'||!view.confirm)return
 const id=s.seq
 if(!D.departTour(s,view.ids,view.route))return update({confirm:false},false)
 closePanel();sound('drive');persist();hud()
 const j=s.jobs.find(j=>j.id===id)
 if(j)show('ride',{job:j,hold:s.speed===0})
}
function runMap(j,done){
 if(!j.tour)return ''
 const t=j.tour
 return details('Остановки · '+(t.index+1)+' из '+t.stores.length,
  Roads.chart(t.stores,[],t)+small(t.stores.map(i=>stores(i).name).join(' → ')))+
  (done&&t.index===t.stores.length-1?note('Все заказы на месте! '+t.km+' км · '+(t.saved>0?'сэкономили '+rub(t.saved):'разница '+signed(t.saved))+' · +'+t.stores.length*10+' опыта.'):'')
}
