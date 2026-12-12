// A minigame is an optional, cancellable view. Only completion commits the real transaction.
const activityNames={feed:'Завтрак',milk:'Доение',mill:'Мельница',load:'Погрузка',drive:'За рулем',trade:'Переговоры',lab:'Новый вкус'}
const activityPics={feed:'hay',milk:'milk',mill:'mill',load:'cargo',drive:'truck',trade:'market',lab:'lab'}
function beginRound(kind,id,easy=false){
 if(!Object.hasOwn(activityNames,kind))return
 const cow=D.cow(s,id),o=orderFor(id),v=view
 const p=o?.p??v.p??s.research?.p??learnOrder.find(i=>!s.recipes.includes(i))??0
 const tech=!s.recipes.includes(p)?-1:Math.max(0,v.track??0),bid=D.bidInfo(s,p)
 const trip=o?D.delivery(s,o,v.mode,v.route):null
 const buyer=stores(o?.store??bid.store),route=trip?.route||'short',mode=trip?.mode
 const rates=o?Object.fromEntries(Object.keys(D.paths).map(r=>[r,D.freight(s,o,mode,r)])):{}
 const product=article(p),unitCost=D.stock(s,p)?D.take(s,p,1).cost:D.unitCost(s,p)+pr(p).raw*24
 const machine=s.buildings.barn>=2
 const context={machine,teachMilk:s.guide&&!s.lessons.includes(machine?'milkMachine':'milkHand'),seed:s.seed,day:s.day,weather:D.sky(s),cow,reduced:reduced(),sound,
   price:bid.price,minUnit:bid.minUnit,quantity:o?.q??bid.q,cost:unitCost,product,buyer:buyer.name,
   route,routeLocked:false,rates,mode,bridge:D.district(s,0),intro:s.day===1,quickFeed:!!cow?.breakfast}
 activity={kind,id,p,mode,route,tech,context,sample:v.id==='workshop'?v.sample:undefined}
 if(easy)return finishRound(activity,{score:0,unit:bid.price,qty:bid.q,route},true)
 show('mini')
}
function miniPage(){
 const {kind,context}=activity
 const cap=kind==='feed'||kind==='milk'?cowName(context.cow):kind==='trade'||kind==='load'||kind==='drive'?context.buyer:kind==='lab'?context.product:'На поле'
 return sheet(activityNames[kind],activityPics[kind],'<div id="playScene"></div>', '',cap)
}
function playRound(){
 const a=activity
 MiniScenes.mount($('#playScene'),a.kind,a.context,result=>{
  if(activity===a&&root.open&&view.id==='mini')finishRound(a,result)
 })
}
function finishRound(a,r,easy=false){
 if(!a||activity!==a)return
 activity=null
 const {kind,id,p,tech,mode,route}=a
 const c=D.cow(s,id),o=orderFor(id)
 let ok=false,detail='',next='watch',label='На карту',pic=activityPics[kind],where='',float='',title=activityNames[kind],go=null
 let score=D.clamp(Math.round(r.score||0),0,100)
 switch(kind){
 case 'feed':{
  const prev=c.trust,initial=D.milkInfo(s,id).qty
  ok=D.feedCow(s,id,score)
  if(ok&&score>=85)c.breakfast=true
  const current=D.milkFactors(s,c).liters
  detail='Доверие +'+(c.trust-prev)+' · ожидаем '+current+' л'+(current>initial?' вместо '+initial+' л':'')+'.'
  title=cowName(c)+' позавтракала'
  next='cow:'+id;label='К доению'
  if(ok&&easy)return refresh('Завтрак готов. Можно доить.','hay')
  break
 }
 case 'milk':{
  const gold=r.gold??0,basic=D.milkInfo(s,id),a=D.milkInfo(s,id,score,gold)
  const goldLitres=a.qty-D.milkInfo(s,id,score,0).qty
  ok=D.milk(s,id,score,gold);const own=c.lastYield
  if(ok&&!easy&&activity===null){const key=s.buildings.barn>=2?'milkMachine':'milkHand';if(!s.lessons.includes(key))s.lessons.push(key)}
  title='Надоили '+own+' л'
  const extra=own-basic.qty
  const golden=gold?' Золотая зона добавила '+num(gold*.5)+'% к базовому удою. '+(goldLitres?'Из прибавки '+goldLitres+' л за золото.':'После округления и учета места литры те же.'):''
  detail='Качество '+c.quality+'. '+(extra>0?'За точность еще '+extra+' л.':'')+golden+(a.excess?' В танке не хватило места для '+a.excess+' л.':'')+' Молоковоз готов к рейсу.'
  label='К молоковозу';where='farm';float='+'+own+' л'
  break
 }
 case 'mill':{
  const a=D.harvestInfo(s,score),base=D.harvestInfo(s).qty
  ok=D.harvest(s,score);title='Заготовили '+a.qty+' кг'
  detail='Мельница добавила '+(a.qty-base)+' кг. Трактор везет корм в коровник.'
  label='К трактору';where='field';float='+'+a.qty+' кг'
  break
 }
 case 'load':case 'drive':{
  const road=r.route||route,before=D.freight(s,o,mode,road)
  ok=D.prepare(s,id,kind,score,road)
  const after=D.freight(s,o,mode,road)
  title=kind==='load'?'Кузов готов':'Маршрут подготовлен'
  detail='Экономия за '+(kind==='load'?'погрузку':'выбор темпа')+' · '+rub(before.freight-after.freight)+'. '+(kind==='drive'?'Скидка действует на дороге «'+D.paths[road][0]+'».' : (before.minutes>after.minutes?'Сэкономили еще '+(before.minutes-after.minutes)+' мин. ':'')+'Можно отправлять машину.')
  label=kind==='drive'?'Условия':'К маршруту';next='order:'+id
  go={id:'order',orderId:id,mode,route:road}
  break
 }
 case 'lab':
  ok=D.research(s,p,tech,score,a.sample);title='Образец принят'
  detail=article(p)+' · '+(tech<0?'новый рецепт':techTitles[tech])+'. Можно будет внедрить в день '+s.research?.ready+'.'
  next='lab:'+p;label='В лабораторию'
  break
 case 'trade':{
  ok=D.negotiate(s,p,r.unit,r.qty,score)
  const b=s.today.bid
  title=b?.won?'По рукам!':!r.qty?'Без сделки':'Тендер у соседей'
  detail=b?.won?stores(b.store).name+' ждет '+plural(b.qty)+' по '+rub(b.unit)+' до завтрашнего вечера. Заказ принят.':!r.qty?'Условия не подошли. Завтра можно попробовать снова.':'Победили «'+D.rivals[b.rival].name+'». Новый шанс появится завтра.'
  next='orders';label='К заказам';break
 }
 }
 if(!ok){
  if(view.id==='mini')back()
  toast('Проверьте запас и условия действия.','list',true);return
 }
 if(easy&&kind!=='trade')return success(true,kind==='lab'?'Исследование запущено':title,pic,where,float)
 currentResult={kind,score,title,detail,next,label,pic,where,float,go,easy,summary:safe(r.summary||'')}
 if(!easy)s.minis={...s.minis,[kind]:Math.max(score,s.minis?.[kind]||0)}
 persist();hud();sound(kind==='milk'?'milk':'success')
 // Replace the round and its caller. Returning to a completed round cannot replay it.
 if(view.id==='mini')historyStack.pop()
 show('result',{},true)
}
function resultPage(){
 const a=currentResult,trip=a.go&&orderFor(a.go.orderId),q=trip?D.shipInfo(s,trip,a.go.mode,a.go.route):null
 return sheet(a.title,a.pic,
  '<div class="resultBurst">'+img(a.score===100?'trophy':a.pic,'')+'</div>'+
  (a.easy?'':row('<b>Результат</b>',flag(a.score+' из 100'))+track(a.score))+
  (a.summary?small(a.summary):'')+note(a.detail)+
  (q?card(row('<b>'+stores(trip.store).name+'</b>',flag(eta(q.end))),small(transport[q.mode]+' рейс · '+D.paths[q.route][0]+' · '+plural(trip.q)),count('Прибыль с учетом рейса',priceText(q.net)),whyNote(q.why)):''),
  q?btn('resultNext',a.label)+mainBtn('confirmTrip','Отправить · '+rub(q.freight),!!q.why):a.next==='watch'?mainBtn('resultNext',a.label):btn('close','На карту')+mainBtn('resultNext',a.label))
}
function resultNext(){
 const a=currentResult
 currentResult=null
 if(a.go)return show('order',a.go,true)
 closePanel()
 if(a.where&&!reduced())Valley.burst(a.where,a.float,a.pic)
 act(a.next)
}
