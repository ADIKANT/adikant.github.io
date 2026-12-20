// Panels that link the farm clock, individual animals and the living valley.
// Only a live line or a live delivery is allowed to run the clock.
'use strict'
const canDrawScenes=()=>typeof $('#life').getContext('2d')?.setTransform==='function'
const currentLine=()=>s.jobs.find(j=>j.type==='make'&&j.start<=D.now(s)&&j.end>D.now(s))
const lineHost=()=>'<div class="line-wrap"><div id="liveLine"></div></div>'
function lineWindow(p){
 const j=currentLine()
 return lineHost()+(j?line('p'+j.lot.p,(j.lot.p===p?'Смотреть линию. ':'Сейчас на линии другой продукт. ')+pr(j.lot.p).name,plural(j.qty)+' до '+eta(j.end),'seeLine:'+j.id,icon('play')):
   row(small('Образец · '+pr(p).name),small(s.buildings.works?'Линия '+s.buildings.works:'Цех кооператива')))
}
function lineParams(j,p){
 return {weather:D.sky(s),p:j?.lot.p??p,level:s.buildings.works,reduce:reduced(),active:!!j,preview:!j,
  progress:j?D.clamp((D.now(s)-j.start)/(j.end-j.start),0,1):0,qty:j?.qty??view.n??1,quality:j?.lot.quality??90}
}
let dismissMorning=null
function stopScenes(){
 stopPathScenes()
 forgetPreview()
 dismissMorning?.();dismissMorning=null
 MiniScenes.destroy()
 Encounter.destroy()
 YardArt.destroy()
 LineArt.destroy()
 TripArt.destroy()
}
function startScenes(){
 if(!canDrawScenes())return
 if(view.id==='excursion'||view.id==='fieldBook'&&view.band)return startPathScenes()
 if(view.id==='fieldBook')return
 if(view.id==='book')return bookScene()
 if(view.id==='riddle')return
 if(view.id==='result'&&currentResult?.ending&&$('#playEnding')){
  const m=currentResult.ending
  MiniScenes.mount($('#playEnding'),m.kind,m.c,null,m)
 }
 if(view.id==='yard'){
  YardArt.mount($('#paddock'),{focus:locatedCow,src:asset('yard-seasons'),cows:s.cows,level:s.buildings.barn,day:s.day,calf:!!s.calf,reduce:reduced(),sky:t=>D.sky(s,t),pet:strokeYard})
  locatedCow=null
 }
 if(['morning','end','weather'].includes(view.id)){
  const current=view
  dismissMorning=Terrain.postcard($('#farmPostcard'),s,D.sky(s),reduced(),current.id,()=>current.minute)
 }
 if(view.id==='cow'){
  if(D.junior(s)||isFirst())previewArt('stickers')
  const host=$('#encounter'),c=D.cow(s,view.cowId)
  if(host&&c){
   host.replaceChildren()
   Encounter.mount(host,c,{barn:asset(window.embedded?'barn':'barn-small'),
    detail:!window.embedded&&!window.navigator?.connection?.saveData?asset('barn'):null,reduce:reduced(),climate:D.sky(s),
    fed:c.lastFeed===s.day,milked:c.lastMilk===s.day,pet:c.lastCare===s.day,tapPet:D.junior(s),onTap:id=>sound('moo',id),onStroke:id=>sound('moo',id),onPet:id=>careFor(id)})
  }
 }
 if(view.id==='reviewPlan'||view.id==='logistics'){
  const el=$('#travelView')
  if(el&&view.id==='reviewPlan'){
   const b=stores(Number(el.dataset.store))
   TripArt.mount(el,{asset:asset('journey'),weather:D.sky(s),kind:'order',route:el.dataset.route,
    origin:'Склад',destination:b.name,variant:Number(el.dataset.store)%4,progress:reduced()?.44:0,preview:true,reduce:reduced()})
  }else if(el){
   const shipment=s.jobs.find(j=>j.type!=='make'&&j.start<=D.now(s))
   if(shipment)TripArt.mount(el,{...travelParams(shipment),hold:true})
  }
 }
 if(view.id==='ride'){
  const params=travelParams(view.job)
  const memory=!!(view.arrived&&params.progress>=1&&!reduced())
  if(view.job.type==='order'&&D.junior(s))params.destinationArt=asset(window.navigator?.connection?.saveData&&!window.embedded?'stickers-quick':'stickers')
  TripArt.mount($('#travelView'),memory?{...params,preview:true,hold:false,seconds:1.75}:params)
  if(view.job.tour)Roads.locate(params.progress)
 }
 if(view.id==='outing'){
  const v=s.walk?.day===s.day?s.walk:null
  const cow=D.cow(s,v?.id??view.cowId)
  if(cow&&$('#travelView'))TripArt.mount($('#travelView'),{asset:asset('journey'),weather:D.sky(s),cow,finished:!!v,place:v?.place??view.place,variant:0,progress:0,reduce:reduced()})
 }
 if(view.id==='factory'||view.id==='lineView')syncLineScene()
}
function syncLineScene(){
 const host=$('#liveLine'),live=currentLine(),j=view.id==='lineView'?view.job:live?.lot.p===view.p?live:null
 if(!host)return
 const options=lineParams(j,view.p)
 if(host.querySelector('canvas'))LineArt.update(options)
 else LineArt.mount(host,options)
}
const liveView=()=>view.id==='lineView'||view.id==='ride'
const lineClock=()=>liveView()&&view.job&&D.now(s)<view.job.end&&!view.hold&&s.today.minutes<839
function lineView({job,hold}){
 const j=job,p=j.lot.p,a=lineParams(j,p),done=a.progress>=1,late=s.today.minutes===839&&!done,playing=!done&&!late&&!hold
 const next=currentLine(),van=s.jobs.find(t=>t.type==='boxes'&&t.lot.id===j.id)
 return sheet('Линия розлива','plant',lineHost()+
  row('<h2>'+article(p)+'</h2>',flag(plural(j.qty)))+
  '<div id="lineGauge">'+track(100*a.progress)+row('<b id="lineDone">'+Math.round(100*a.progress)+'%</b>','<b id="lineNow">'+formatTime(s.today.minutes)+'</b>')+'</div>'+
  (done?note('Упаковано! Фургон забрал партию и везет ее на склад.'):late?note('Работа продолжится утром.'):small('Розлив до '+eta(j.end)+' · '+'качество '+j.lot.quality))+
  (!done&&!late?row(playing?flag('Время идет · ×'+(s.speed||1)):flag('На паузе'),btn('pauseLine',playing?'Пауза':'Продолжить')):''),
  done?btn('warehouse','Склад')+(next?mainBtn('seeLine:'+next.id,'Следующая партия'):van?mainBtn('seeRide:'+van.id,'К фургону'):mainBtn('close','На карту')):
   late?mainBtn('end','К итогам дня'):btn('close','Карта')+mainBtn('finishLine','До упаковки'),
   s.buildings.works?'Свой завод · Ур. '+s.buildings.works:'Цех кооператива')
}
function lineStep(remainder=false){
 const j=view.job
 if(!j||!liveView())return
 const left=j.end-D.now(s)
 if(left<=0||s.today.minutes>=839)return
 followTime(remainder?left:Math.min(left,s.speed||1),remainder)
 if(!liveView())return
 if(D.now(s)>=j.end||s.today.minutes>=839){
  view.arrived=!!(remainder&&view.hold&&view.id==='ride'&&D.junior(s)&&s.guide&&j.type==='order'&&D.now(s)>=j.end)
  render(true);return
 }
 const a=view.id==='ride'?travelParams(j):lineParams(j,j.lot.p)
 if(view.id==='ride'){TripArt.update(a);if(j.tour)Roads.locate(a.progress)}
 else LineArt.update(a)
 $('#lineGauge .track i').style.width=100*a.progress+'%'
 $('#lineDone').textContent=Math.floor(100*a.progress)+'%'
 $('#lineNow').textContent=formatTime(s.today.minutes)
}

function showInvite(){
 if(s.story?.chosen!==null)return awardLine()
 const c=D.showCandidate(s)
 return card(row('<b>Фаворитка · '+cowName(c)+'</b>',heartBar(c.trust)),
  small('Золотая лента и 1 100 ₽ за доверие от 60. За участие дадут голубую ленту и 320 ₽. Подготовка прибавит всем 3 доверия.'),link('cow:'+c.id,'Проведать до выставки'))
}
function awardLine(){
 const a=s.showAward,c=a&&D.cow(s,a.id)
 return c?line('trophy',cowName(c)+' · '+(a.prize===1100?'золотая лента':'голубая лента'),'Выставка в день '+a.day+' · '+rub(a.prize),'showWinner'):''
}
function showWinner(){
 const a=s.showAward,c=a&&D.cow(s,a.id)
 if(!c)return farm()
 const gold=a.prize===1100
 return sheet(gold?'Золотая лента!':'Голубая лента','trophy',
  strip('fair',pictureCow(c,'happy','champion'))+
  '<h2>'+cowName(c)+(gold?' выиграла выставку!':' понравилась жюри!')+'</h2>'+
  metrics(['Приз',rub(a.prize)],['Опыт буренки',gold?'+12':'+6'],['День',a.day])+
  small('Ленту видно на ошейнике. В следующий раз жюри опять выберет корову с самым высоким доверием.'),
  btn('close','Карта')+mainBtn('cow:'+c.id,'К буренке'))
}
function outingDoor(c=null){
 if(s.day<4||!s.cows.some(v=>v.lastMilk===s.day))return ''
 const taken=s.walk?.day===s.day
 if(c&&(taken?s.walk.id!==c.id:c.lastMilk!==s.day))return ''
 const a=taken?D.cow(s,s.walk.id):c||s.cows.filter(v=>v.lastMilk===s.day).sort((x,y)=>x.trust-y.trust)[0]
 return line(taken?'cow':'sun',taken?'На прогулке · '+cowName(a):'Прогулка с буренкой',
  taken?D.walkNames[s.walk.place]+' · бонус к завтрашней дойке':'Один раз в день после дойки · '+cowName(a),
  'outing:'+a.id,flag(taken?'Итоги':'Гулять','yellow'))
}
function outing({cowId,place=0}){
 const taken=s.walk?.day===s.day
 const options=s.cows.filter(c=>c.lastMilk===s.day)
 const c=D.cow(s,taken?s.walk.id:cowId)||options[0]
 if(!c)return farm()
 if(taken)place=s.walk.place
 const a=D.walkInfo(s,c.id,place)
 if(taken){Object.assign(a,c.nextMeal);a.xp=s.walk.xp??a.xp}
 const selection=options.length<=1?'':'<div class="herd-choice">'+options.map(x=>btn('outingCow:'+x.id,pictureCow(x)+cowName(x),'breed '+(c.id===x.id?'chosen':''))).join('')+'</div>'
 return sheet(taken?'Удачная прогулка':'Куда пойдем?','sun',
  travelHost()+
  row('<h2>'+cowName(c)+'</h2>',heartBar(c.trust))+
  (D.junior(s)?pathSideDoor(0,'walk','Пройдем тропинку','Помоги найти траву, воду и укрытие. Время на ферме подождет.'):'')+
  (taken?flag(D.walkNames[place]+' · прогулок '+c.outings):selection+tabs(D.walkNames.map((v,i)=>['place:'+i,v]),'place:'+place))+
  (taken?note('До завтра! Прогулка уже учтена. Следующую буренку можно взять с собой после утренней дойки.'):
   small((a.ideal?'Сегодня здесь особенно хорошо. ':'')+(a.likes?'Любимое место этой коровы. ':'')+[D.climate(s).season===3?'Подкормим сеном из клевера. Завтра будет больше молока.':'Клевер прибавит молока.','Прогулка по саду добавит бонус к жирности.','Под крышей тепло и сухо.'][place]))+
  metrics(['Доверие',taken?c.trust+' / 100':c.trust===100?'Полное':'+'+Math.min(a.trust,100-c.trust)],['Опыт','+'+a.xp],['Здоровье',taken||c.health===100||!a.health?c.health+'%':'+'+Math.min(a.health,100-c.health)+'%'])+
  card('<b>К завтрашнему молоку</b>',a.liters?count('Количество','+'+a.liters+' л'):'',a.grade?count('Качество','+'+a.grade):'',a.fat?count('Жирность','+'+num(a.fat)+' п. п.'):'')+
  (taken?'':whyNote(a.why)+small('Одна прогулка в день. Доверие и здоровье растут до 100.')),
  taken?mainBtn('farm',kidAction('shed','К стаду')):a.why?mainBtn('cow:'+c.id,'К корове'):mainBtn('stroll',kidAction('star','Идем гулять')),D.climate(s).name+' · '+D.climate(s).temp+'°C')
}

// The forecast uses the very same copy as the nightly settlement, including
// caught-up staff, expenses and payments. A receivable is not cash on hand.
function morningBalance(summary,includeClose=true,includeOpening=true){
 const {f,expected,debt,advance,later}=summary
 const text=(includeClose?'После закрытия '+rub(f.cash)+'. ':'')+
  (includeOpening?'Завтра утром в кассе к 08:00 будет '+rub(expected)+'. ':'')+
  (debt?'Долг '+rub(debt)+'. ':'')+
  (advance?'Учтен возвратный аванс '+rub(advance)+'. Он не входит в выручку. ':'')+
  (later.length?'После 08:00 поступит '+later.map(a=>rub(a.value)+' в '+formatTime(a.minute)).join(', ')+'. ':'')+
  (s.staff.some(Boolean)&&!D.shift(s).pause?'Учтены утренние поручения.':'')
 return text?note(text):''
}
function moneyStrip(summary=D.calendar(s),full=false){
 const {f,dates,payments}=summary
 const offer=D.boxes(s)?'spot':D.creditQuote(s).amount?'loan':'warehouse'
 return card(row('<b>В кассе вечером</b>',flag(rub(f.cash),f.cash<0?'yellow':'')),
  morningBalance(summary,false,full),
  dates.some(day=>day.receipts)?small('Платежи за поставки по дням')+'<div class="money-days">'+dates.map((day,i)=>
   '<div>'+(i?'День '+day.day:'Завтра')+'<b>'+(day.receipts?signed(day.receipts):'нет')+'</b></div>').join('')+'</div>':'',
  full&&payments.length?details('Кто заплатит',...payments.map(d=>count(safe(d.name)+', день '+d.day,rub(d.value)))):'',
  f.cash<0?line('coin','К закрытию не хватает '+rub(-f.cash),offer==='spot'?'Проверьте, что можно продать сегодня.':offer==='loan'?'Проверьте условия займа.':'Проверьте, можно ли сдать молоко.',offer,flag(offer==='spot'?'Продать':offer==='loan'?'Заем':'Склад','yellow')):'')
}
function projectCash(key){
 const q=D.workingCapital(s,key)
 if(!q.first&&!q.fodder&&!q.unfunded)return ''
 return card(row('<b>После стройки</b>',priceText(q.remaining)),
  q.fodder?count('Заготовка корма',rub(q.fodder)):'',
  q.unfunded?whyNote('До вечера не успеем получить еще '+q.unfunded+' кг корма. Проверьте, кто может помочь со стадом.'):'',
  q.first?count(stores(q.first.o.store).name+' · розлив и рейс',rub(q.first.cost)):'',
  q.buffer?count('До оплаты магазина',rub(q.buffer)):'',
  q.gap?whyNote('Может не хватить '+rub(q.gap)+'. Сначала продайте партию или отложите стройку.')+link('planner','Выбрать заказ'):
  small('На ближайший заказ хватит при наличии молока. Закупка сырья отдельно.'))
}
function shiftDoor(){
 const a=D.shift(s)
 if(!s.staff.some(Boolean))return ''
 return line('journal',a.pause?'Команда на паузе':'Смена · '+D.shiftGoals[a.goal],safe(D.shiftReason(s)),'team',flag('План смены'))
}
function team(){
 const a=D.shift(s),cap=D.reserve(s),hired=s.staff.some(Boolean)
 const choose=(kind,list,selected)=>tabs(list.map(([key,text])=>['shift:'+kind+':'+key,text]),'shift:'+kind+':'+selected)
 const holdChoices=[0,7,12,20,40,80].map(x=>[x,x+' л'])
 const goals=Object.entries(D.shiftGoals).filter(([k])=>k!=='cup'||s.league||a.goal==='cup')
 const hints={earn:'Майя выберет самую прибыльную доступную заявку.',cash:'Сначала магазины, которые платят в день доставки.',signed:'Майя не берет новые заказы. Лев работает только по принятым заявкам.',cup:'После обещаний ищем заказы на продукт недели'+(s.league?' · '+pr(s.league.p).name:'')+'.'}
 return sheet('План смены','journal',
  person(3,hired?'Как работаем сегодня?':'Кого позовем на помощь?',safe(D.shiftReason(s)))+
  (!hired?line('cow','Собрать команду','Можно заранее выбрать план. До найма никто не возьмет заказы и зарплаты не будет.','staff',flag('К найму')):'')+
  card(choose('goal',goals,a.goal),small(hints[a.goal]+(!s.staff[3]&&a.goal!=='signed'?' Чтобы заказы принимались сами, нужна управляющая Майя.':'')),small('Сначала выполняем обещания. Настройки останутся и на завтра.'))+
  (s.orders.some(o=>o.festival||o.trial)?line('journal','Решение за вами','Команда не принимает пробы и фестивальные заказы. Выберите их сами.','orders'):'')+
  (s.staff[3]?feedAllowance():'')+
  card(row('<b>Оставить в кассе</b>',flag(rub(cap))),
   choose('buffer',[[-1,'На вечер'],[0,'0 ₽'],[1000,'1 000 ₽'],[5000,'5 000 ₽']],a.buffer),
   small('На вечер закладываем содержание, оплату смены и проценты. Сейчас на все расходы помощникам доступно '+rub(D.spendable(s))+'. Свои покупки вы контролируете сами.'))+
  (s.staff[1]?card('<b>Молоко для вас и лаборатории</b>',choose('milk',holdChoices,a.milk),small('Лев оставит этот объем в танке.')):'')+
  (s.staff[0]?card('<b>За кем ухаживаете вы?</b>','<div class="herd-choice">'+[[0,'Ни за кем'],...s.cows.map(c=>[c.id,cowName(c)])].map(([id,name])=>btn('shift:care:'+id,(id?pictureCow(D.cow(s,id)):img('hay'))+name,'breed '+(id===a.care?'chosen':''))).join('')+'</div>',
   small('Нина оставит кормление и дойку выбранной буренки вам. Вечером напомним, если она проголодается.')):'')+
  line('cow','Состав смены','За сегодня начислим '+rub(D.wages(s)),'staff')+
  (s.today.minutes>=795?note('Работа закончена. Новые поручения вступят в силу утром.'):small('Помощники работают до 21:15. Уже начатые поставки и розлив завершатся даже на паузе.')),
  !hired?btn('close','Готово')+mainBtn('staff','Выбрать помощника'):s.today.minutes>=795?mainBtn('close','Готово'):
   btn('holdShift',a.pause?'Снять паузу':'Пауза смены')+mainBtn(a.pause?'close':'runShift',a.pause?'Готово':'Начать работу'),cashCaption())
}
function roleSettings(key,value){
 const v=key==='goal'?value:Number(value)
 if(D.configure(s,key,v))refresh()
}
function quickFeed(){
 const unfed=s.cows.filter(c=>c.lastFeed!==s.day)
 if(!unfed.length||D.feedNeed(s)>s.feed)return
 for(const c of unfed)D.feedCow(s,c.id)
 refresh('Все накормлены.','hay')
}
function hungryHerd(end){
 const list=end.cows.filter(c=>c.lastFeed!==end.day)
 if(!list.length)return ''
 const kg=D.feedNeed(s)
 return card(row('<b>Нужен ужин · '+list.length+'</b>',flag(kg+' кг','yellow')),
  small(list.map(cowName).join(', ')+'. Если оставить без еды, утром настроение ухудшится.'),
  kg<=s.feed&&s.buildings.barn?group(btn('farm','К стаду'),btn('dinner','Покормить всех')):btn('field','Поискать корм'))
}

// An itinerary is a volatile sequence of normal actions. We persist only
// completed steps, never the queue or a promise to spend after restoring.
let journey=null
function prepareRoute(buy,only=0){
 if(!only)return routePlan(buy).orders
 const a=Routes.attempt(s,only,buy,!!orderFor(only)?.accepted&&s.today.minutes>730)
 return a.item?[a.item]:[]
}
function stepRows(m,index,all){
 const separate=m.action==='ship'&&all?.filter(x=>x.action==='ship').length>1
 if(m.action!=='fast')return count(separate?dispatchLabel(m):moveTitle(m),m.cost?rub(-m.cost):'✓')
 return m.entries.map(e=>count(safe(e.name)+' · '+eta(m.end),priceText(e.amount))).join('')
}
function paymentDates(list){
 const amounts=new Map()
 for(const {day,value} of list)amounts.set(day,(amounts.get(day)||0)+value)
 return [...amounts].sort(([a],[b])=>a-b).map(([day,value])=>num(value)+'\u00a0₽ в день\u00a0'+day).join(', ')
}
function planShowText(a){
 if(!a)return ''
 const when=a.closing?(a.prize?'В 08:00 за показ начислят '+rub(a.prize)+'.':'Утром премии за показ не будет.'):'Премия зависит от итогов сезона.'
 return note('<b>Зачтено показов '+a.count+' из '+a.goal+'</b>. '+when+' Прибыль за сегодня '+signed(a.profit)+'.',a.closing&&!a.prize?'warn':'')
}
function planTicket(items,show=Routes.showResult(s,items)){
 return JSON.stringify([s.cash,show,items.map(t=>[t.moves,t.later,t.cash,t.risks])])
}
function reviewPlan({buy,only=0,instant=false,fromCup=false}){
 const items=prepareRoute(buy,only)
 if(!items.length)return sheet('Путь партии','truck',note('Условия изменились. Уточните сроки и наличие товаров на складе.'),mainBtn('planner','Пересчитать план'))
 const moves=items.flatMap(t=>t.moves),to=items.at(-1).until
 const later=paymentDates(items.flatMap(t=>t.later))
 view.hasDelay=!!later
 const result=Routes.showResult(s,items)
 const future=only&&s.club?.active?Routes.complete(s,moves):null
 const plan=only?future?{club:Routes.clubForecast(s,future)}:null:routePlan(buy)
 view.planTicket=planTicket(items,result)
 const floor=Math.min(...items.map(t=>t.floor))
 const duration=Math.ceil(.4*D.sum(moves,m=>m.action==='fast'?(reduced()?1:s.speed===3?3:6):1))
 const countOrders=items.length+D.sum(items,x=>x.other.length)
 const extra=items.some(t=>t.moves.some(m=>m.action==='buy')),risks=items.flatMap(i=>i.risks)
 const steps=items.map(({o,moves,info,other})=>card(line('p'+o.p,stores(o.store).name,plural(o.q)+' · '+pr(o.p).name+(info.lag?' · оплата в день '+(Math.floor(info.end/840)+1+info.lag):''),'',flag(eta(info.end))),
   ...moves.map(stepRows),otherRoutes(other))).join('')
 return sheet(countOrders>1?'План поставок':'Путь партии','truck',(plan?.club&&!plan.club.today?'':roadView(items[0]))+
  metrics(['Потратим',rub(D.sum(moves,m=>m.cost))],[later?'Сегодня':'Поступит',rub(D.sum(moves,m=>m.paid))],['Останется',rub(items.at(-1).cash)])+
  keepMark(plan,buy,only)+planShowText(result)+riskText(risks)+(later?note('За эти заказы позже поступит '+later+'. В кассе этих денег пока нет.'):'')+
  (plan?.tomorrow?small('Завтра за все поставки поступит '+rub(plan.tomorrow)+'.'):'')+
  row('<b>'+formatTime(s.today.minutes)+' → '+eta(to)+'</b>',flag(extra?'С закупками':'Свои запасы',extra?'yellow':''))+
  (fromCup?small('После рейса вернемся к продажам на кубок. Для них понадобится отдельное подтверждение.'):'')+
  card(row('<b>Как выполнить?</b>',flag(plural(countOrders,'заказ','заказа','заказов'))),
    tabs([['pace:0','На карте'],['pace:1','Сразу к итогу']],'pace:'+Number(instant)),
    small(instant?'Выполним все шаги сразу после подтверждения. Отменить такой план нельзя.':'Поездка займет около '+duration+' с. На карте можно поставить план на паузу и продолжить позже.'))+
  (D.shift(s).care&&moves.some(m=>['milk','helpMilk'].includes(m.action)&&(!m.params[0]||m.params[0]===s.shift.care))?note('План включает дойку вашей буренки. Если хотите сделать это сами, зайдите на ферму до запуска.'):'')+
  (D.shift(s).milk&&moves.some(m=>m.action==='produce')?note('Розлив по вашему поручению может использовать молоко, которое оставил Лев.'):'')+
  steps+(floor<D.reserve(s)?whyNote('Касса снизится до '+rub(floor)+'. '+(s.staff.some(Boolean)?'Поручение игрока может использовать резерв команды.':'К вечеру понадобится '+rub(D.reserve(s))+' на содержание фермы и проценты.')):'')+
  small('План учитывает текущую очередь, поступления и работу помощников до указанного времени.'+(instant?'':' При остановке на карте начатые дела сохранятся.')),
  btn('nextMove:'+Number(buy)+':'+only,'Первый шаг')+mainBtn('runPlan',risks.length?'Выполнить с расходом резерва':instant?'Выполнить сразу':'Выполнить план'),cashCaption())
}
function nextMove(buy,only){
 const item=prepareRoute(buy,only)[0],m=item?.moves[0]
 if(!m)return show('planner',{allowBuy:buy})
 const [x,y,z]=m.params
 switch(m.action){
 case 'buy':return show('buy',{vendor:x,kind:y,n:z})
 case 'produce':return show('factory',{p:x,n:y,select:z})
 case 'departTour':return show('tour',{ids:x.slice(),route:y})
 case 'ship':return show('order',{orderId:x,mode:y,route:z})
 case 'helpMilk':case 'milk':return x?act('cow:'+x):act('farm')
 case 'harvest':return act('field')
 case 'fast':return act('fast')
 }
}
function journeyControls(el){
 const key='plan-'+Number(!!journey.paused)
 if(el.dataset.flight===key)return
 el.dataset.flight=key
 el.innerHTML=btn('togglePlan',journey.paused?'Продолжить':'Пауза','primary')+btn('finishPlan','До итога')+btn('stopPlan','Остановить','quiet')
}
function journeyBadge(){
 const task=$('#task'),m=journey.moves[journey.index]
 if(!m)return
 const label=m.action==='fast'?activeJobs()[0]?.title||moveTitle(m):moveTitle(m)
 const stage=(journey.paused?'Пауза':'План идет')+'. Шаг '+(journey.index+1)+' из '+journey.moves.length
 $('#taskAudio').hidden=true
 task.dataset.act='planPaused'
 task.innerHTML='<span class="portrait">'+img('truck','')+'</span><span class="mission">'+small(stage)+'<strong>'+safe(label)+'</strong>'+track(journey.index*100/journey.moves.length)+'</span>'
 task.setAttribute('aria-label',stage+'. '+label+'. Посмотреть оставшиеся шаги')
 $('#speed').innerHTML=icon(journey.paused?'play':'pause')
 $('#speed').setAttribute('aria-label',journey.paused?'Продолжить план':'Приостановить план')
 updateClock()
}
function pauseJourney(){
 if(!journey||journey.paused)return
 journey.paused=true
 journey.check=journeyState()
 journeyBadge()
}
// Navigation, sound and animation settings cannot affect a quoted plan.
function journeyState(){
 const {mix,sound,ambient,speed,resumeSpeed,guide,reduce,lastCow,log,journal,receipts,...farm}=s
 return JSON.stringify(farm)
}
function remainingMoves(){
 const moves=journey.moves.slice(journey.index)
 // During travel a wait can have already advanced part of the way.
 if(moves[0]?.action==='fast')moves[0]={...moves[0],start:D.now(s)}
 return moves
}
function planPaused({stale=false}){
 if(!journey)return planner({})
 const moves=remainingMoves(),changed=stale||journey.check!==journeyState()
 return sheet('План на паузе','truck',
  note(changed?'Условия изменились. Пересчитайте оставшиеся шаги. Уже начатые рейсы и оплаты сохранятся.':'Можно посмотреть склад или вернуться на карту. Начатые рейсы останутся в очереди. При выходе из фермы план остановится.',changed?'warn':'')+
  '<h3>Осталось шагов '+moves.length+'</h3>'+card(...moves.map(stepRows).filter(Boolean))+
  btn('stopPlan','Остановить план','quiet'),
  btn('close','К карте')+(changed?mainBtn('replan','Пересчитать'):mainBtn('togglePlan','Продолжить')))
}
function resumeJourney(finish=false){
 if(!journey)return
 pauseJourney()
 const result=journey.check===journeyState()?Routes.complete(s,remainingMoves()):null
 if(!result)return show('planPaused',{stale:true},view.id==='planPaused')
 if(root.open)closePanel()
 if(finish){
  const prev=journey
  s=result;clearJourney();Valley.reset();sound('sell');GameAudio.environment();routeReceipt(prev)
 }else{
  journey.paused=false
  journeyBadge()
 }
}
function clearJourney(text){
 journey=null
 persist();hud()
 if(text)toast(text,'truck')
}
function journeyTick(skip=false){
 if(!journey||journey.paused||root.open||document.hidden)return
 const m=journey.moves[journey.index]
 if(!m)return clearJourney('План завершен. Можно проверить кассу.')
 if(m.action==='fast'){
  if(m.end!==D.nextAt(s)||m.end<=D.now(s))return clearJourney('Очередь изменилась. Пересчитайте план.')
  if(!journey.steps){
   journey.steps=skip||reduced()?1:s.speed===3?3:6
   if(!reduced())Valley.watchJob(activeJobs()[0]?.id)
  }
  const left=m.end-D.now(s),ticks=journey.steps--
  followTime(skip?left:Math.ceil(left/ticks))
  if(D.now(s)<m.end)return
 }else{
  if(D.now(s)!==m.start||!D[m.action](s,...m.params))return clearJourney('Условия изменились. Пересчитайте план.')
  persist();hud()
  if(!reduced())Valley.watchJob(s.jobs.at(-1)?.id)
  sound(['ship','departTour','fair','spot'].includes(m.action)?'drive':'success')
  GameAudio.environment()

 }
 journey.index++;journey.steps=0
 if(journey.index>=journey.moves.length){
  const result=journey
  clearJourney()
  Valley.reset()
  routeReceipt(result)
 }else journeyBadge()
}
function startJourney(){
 if(view.id!=='reviewPlan'||journey)return
 const items=prepareRoute(view.buy,view.only),moves=items.flatMap(t=>t.moves)
 if(!moves.length)return show('planner')
 if(planTicket(items)!==view.planTicket){
  update({},false)
  return toast('Условия изменились. Проверьте рейс еще раз.','truck',true)
 }
 dispatchMoves(moves)
}
function routeReceipt({fromCup,before,cup,delivered,deferred}){
 const later=paymentDates(s.due.slice(deferred))
 const total=s.total.ship-delivered
 const title=cup?'На счет кубка · '+plural(cup):'Доставлено · '+plural(total,'заказ','заказа','заказов')
 const detail='Сейчас '+signed(s.cash-before)+'.'+(later?' Получим еще '+later+'.':'')
 if(fromCup)return show('cupPlan',{receipt:{title,detail}})
 toast(title+'. '+detail,cup?'trophy':'truck')
}
function dispatchMoves(moves,cup=0){
 const summary={before:s.cash,cup,fromCup:!!view.fromCup,delivered:s.total.ship,deferred:s.due.length}
 if(view.instant){
  const result=Routes.complete(s,moves)
  if(!result)return toast('План изменился. Откройте его снова.','truck',true)
  closePanel();s=result;persist();hud();sound('sell');GameAudio.environment()
  routeReceipt(summary)
  return
 }
 closePanel();journey={moves,index:0,steps:0,paused:false,buy:!!moves.find(m=>m.action==='buy'),...summary}
 journeyBadge();journeyTick()
}

function otherRoutes(list){
 return list?.length?details('Еще поставки · '+list.length,...list.map(d=>count(stores(d.store).name+' · '+plural(d.q),priceText(d.net)))):''
}
function routeDoor(o){
 const a=Routes.attempt(s,o.id,true)
 return a.item?line('map','Показать путь партии',rub(a.item.out)+' расходов до '+eta(a.item.until)+' · '+(a.item.moves.some(m=>m.action==='buy')?'с закупкой':'свои запасы'),'reviewPlan:1:'+o.id,flag('План')):small(a.why)
}
function bestReady(){
 const ready=s.orders.filter(o=>D.stock(s,o.p)>=o.q).map(o=>({o,info:D.delivery(s,o)}))
  .filter(x=>!x.info.why&&(x.info.net>0||x.o.accepted||x.o.trial))
 return ready.sort((a,b)=>Number(b.o.accepted)-Number(a.o.accepted)||
  (a.o.accepted?a.o.until-b.o.until:0)||b.info.net-a.info.net)[0]
}
function batchAdvice(){
 if(s.day>4||s.orders.length<2||s.orders.some(o=>o.p!==0||stores(o.store).standard))return 0
 const n=D.sum(s.orders,o=>o.q)-D.stock(s,0)-D.waiting(s,0)
 if(n<2||D.plan(s,0,n).why)return 0
 const preview=JSON.parse(JSON.stringify(s))
 if(!D.produce(preview,0,n))return 0
 while(D.nextAt(preview)<preview.day*840&&D.fast(preview)){}
 return D.suggestedTour(preview)||preview.orders.some(o=>D.choices(preview,o).length)?n:0
}
function topUp(urgent=false){
 if(!s.orders.length||s.today.made>=D.capacity(s)||s.today.minutes>=790||D.buyInfo(s,0,'raw').why)return false
 return s.orders.some(o=>{
  if(urgent&&!o.accepted)return false
  const wanted=D.need(s,o)
  if(!wanted||D.raw(s)>=wanted*pr(o.p).raw||wanted>D.capacity(s)-s.today.made)return false
  const result=Routes.attempt(s,o.id,true)
  return result.item&&result.item.info.net>0&&result.item.moves.some(m=>m.action==='buy')
 })
}

const priceX=markup=>5+(markup+25)*7
function spotChart(p,markup){
 if(!D.stock(s,p)||s.today.spot.includes(p))return ''
 const {all,best,volume}=D.priceOptions(s,p,view.release),{quality,ceiling,days,deal}=all[25]
 if(all[25].tooLate)return ''
 if(!best&&all[25].held&&!all[25].available)return small('После поставок можно будет продать остаток.')
 if(!best)return note('Сейчас у оптовиков нет заказов. Можно сравнить предложения магазинов.','warn')+link('orders','К заказам')
 const max=Math.max(...all.map(a=>a.after),1),min=Math.min(...all.map(a=>a.after),0)
 const y=v=>Math.round(5+66*(max-v)/(max-min))
 const high=Math.max(...all.map(a=>a.n),1)
 const bars=all.map(a=>{
  const h=a.n/high*65
  return `<rect x="${priceX(a.markup)-2.7}" y="${72-h}" width="5.4" height="${h}" rx="2.5" fill="#96cce6"/>`
 }).join('')
 const points=all.map(a=>priceX(a.markup)+','+y(a.after)).join(' ')
 const dot=D.expert(s)?'':`<circle cx="${priceX(best.markup)}" cy="${y(best.after)}" r="4" fill="#fff" stroke="#137047" stroke-width="2.5"/>`
 const alt=best.markup===volume.markup?all[25]:volume
 const option=(name,a)=>btn('priceMark:'+a.markup,'<small>'+name+'</small><b>'+plusPct(a.markup/100)+' · '+plural(a.n)+'</b>'+priceText(a.after),'price-option',!!a.why)
 const tips='<div class="suggest-prices">'+option('Выгоднее всего',best)+(alt.markup===best.markup||alt.why?'':option(alt===volume?'Больше ящиков':'Без наценки',alt))+'</div>'
 return '<div class="elastic">'+row('<b>'+(days===0?'После списаний':'Заработок')+'</b>',small('Сколько купят'))+
  `<svg viewBox="0 0 360 78" aria-hidden="true">${bars}<path d="M2 ${y(0)}h356" stroke="#587560" stroke-dasharray="3 3" opacity=".65"/><polyline points="${points}" stroke="#137047" stroke-width="2.6" stroke-linejoin="round" fill="none"/>${dot}<line id="priceMarker" x1="${priceX(markup)}" x2="${priceX(markup)}" y1="0" y2="77" stroke="#d4721f" stroke-width="3"/></svg>`+
  (D.expert(s)?details('Подсказать лучшую цену',tips):tips)+
  small((days===0?'В графике учли вечернее списание остатков. ':'')+'Предел сегодня '+plusPct(ceiling/100)+' · качество '+quality+(days===0?' · срок истекает сегодня':days===1?' · годно до завтра':'')+(deal<1?' · у соседей дешевле на '+num(Math.round((1-deal)*100))+'%':''))+'</div>'
}

// Live freight. The order and tanker are already in the simulation and
// will finish there even if this view is closed halfway through a journey.
function roadStops(j){
 const kind=j.origin==='field'?'tractor':j.type==='feed'&&j.kind!=='feed'?'boxes':j.type==='raw'?'milk':j.type
 const origin=j.tour?.index?stores(j.tour.stores[j.tour.index-1]).name:j.type==='milk'?'Коровник':j.type==='boxes'?s.buildings.works?'Молокозавод':'Кооператив':j.type==='sale'||j.type==='order'?'Склад':j.origin==='field'?'Поле':j.origin||'Поставщик'
 const destination=j.kind==='raw'?s.buildings.works?'Молокозавод':'Кооператив':j.kind==='feed'?'Коровник':j.name||'Склад'
 return {origin,destination,kind}
}
const travelHost=()=>'<div id="travelView"></div>'
function travelParams(j){
 return {weather:D.sky(s),asset:asset('journey'),variant:j.id%4,...roadStops(j),route:j.route,
  progress:D.clamp((D.now(s)-j.start)/(j.end-j.start),0,1),hold:view.hold||D.now(s)>=j.end,reduce:reduced()}
}
function followingStop(j){
 return j.tour&&s.jobs.find(t=>t.tour?.id===j.tour.id&&t.tour.index===j.tour.index+1&&t.start<=D.now(s))
}
function ride({job:j,hold}){
 const {origin,destination,progress}=travelParams(j)
 const done=progress>=1,late=s.today.minutes===839&&!done
 const onward=followingStop(j)
 const guided=D.junior(s)&&s.guide&&j.type==='order'
 const next=onward||activeJobs().find(x=>x.type&&x.start<=D.now(s)&&x.end>D.now(s))
 const money=j.value?count('Сумма заказа',rub(j.value))+small(j.lag?'Оплата в день '+(Math.floor(j.end/840)+1+j.lag)+'.':'Оплата при получении.'):''
 const label=j.type==='sale'||j.mode==='pickup'?'Самовывоз':j.type==='order'?D.paths[j.route][0]:j.type==='milk'?'Молоковоз':j.origin==='field'?'Трактор':j.type==='boxes'?'Развозка':'Закупка'
 const endPage=j.kind==='raw'?'factory':j.kind==='feed'?'farm':j.type==='boxes'?'orders':j.value?'finance':'warehouse'
 const remaining=done?'Доставлено':late?'Продолжим утром':hold?'На паузе':'Время идет · ×'+(s.speed||1)
 return sheet(safe(origin)+' → '+safe(destination),'truck',travelHost()+
  row('<h2>'+safe(j.title)+'</h2>',flag(eta(j.end)))+
  '<div id="lineGauge">'+track(progress*100)+row('<b id="lineDone">'+Math.floor(progress*100)+'%</b>','<b id="lineNow">'+formatTime(s.today.minutes)+'</b>')+'</div>'+
  row(flag(remaining),done||late?'':btn('pauseLine',hold?'Продолжить':'Пауза'))+
  (done&&onward?note('Разгрузились в «'+safe(destination)+'». До магазина «'+safe(onward.name)+'» еще '+(onward.end-onward.start)+' мин. Второй раз за дорогу платить не нужно.'):'')+
  runMap(j,done)+
  (money?card(money,j.batch?count('Качество у получателя',j.batch.quality+(j.batch.loss?' · потеря в пути '+j.batch.loss:'')):''):'')+
  (done?j.order&&receiptAction(j.order.id)?link(receiptAction(j.order.id),'Откуда партия и сколько принесла'):'':link('watch:'+j.id,'Показать на карте')),
  done?onward?btn('close','Карта')+mainBtn('seeRide:'+onward.id,kidAction('ride','Следующая точка · '+safe(onward.name))):
    guided?btn('finance','Итоги рейса')+mainBtn('close',showPicture('shed','На карту')):
    (next?btn((next.type==='make'?'seeLine:':'seeRide:')+next.id,'Дальше'):btn('close','Карта'))+
    mainBtn(endPage,({finance:'К расчетам',orders:'К заказам',farm:'К стаду',factory:'В цех',warehouse:'На склад'})[endPage]):
   late?mainBtn('end','Итоги дня'):btn('close','Карта')+mainBtn('finishLine',guided?showPicture('shop','До прибытия'):'До прибытия'),
   (j.tour?'Точка '+(j.tour.index+1)+' из '+j.tour.stores.length+' · ':'')+label+' · '+(j.end-j.start)+' мин')
}

// Read the same FEFO inventory as the plant. This is a load forecast,
// not a promise that the weather, herd or tomorrow's supplier will cooperate.
function capacityDiary(offer=null){
 const rows=D.diary(s,offer)
 if(!rows.length)return ''
 const biggest=rows.reduce((x,y)=>x.extra>y.extra||x.extra===y.extra&&x.raw-x.herd>=y.raw-y.herd?x:y)
 const tags=rows.map(a=>{
  const share=Math.min(100,100*a.make/Math.max(a.line,1))
  return '<div class="commitment'+(a.extra?' full':'')+'">'+small(a.day===s.day?'Сегодня':'День '+a.day)+
   '<b>'+a.make+' / '+a.line+'</b><i><em style="width:'+share+'%"></em></i>'+small(a.raw+' л')+'</div>'
 }).join('')
 const d=biggest.day,when=d===s.day?'Сегодня':'В день '+d
 const pressure=offer?.why?whyNote(offer.why):biggest.extra?whyNote(when+' сверх мощности линии еще '+plural(biggest.extra)+'. Выпустите часть заранее или возьмите заказ поменьше.'):
  biggest.raw>biggest.herd?small(when+' на розлив нужно '+biggest.raw+' л. Обычный удой стада около '+biggest.herd+' л. Сверьте остатки и закупки.'):
  small('Обязательные заказы помещаются в смену. Оставьте время на дорогу.')
 return card('<b>Загрузка линии по дням</b>',small('К выпуску / свободно, в ящиках. Подходящие запасы уже учли.'),
  '<div class="load-diary">'+tags+'</div>',pressure)
}
function upcoming(end){
 const a=forecastFor('tomorrow',()=>D.prepareTomorrow(s,end))
 if(!a)return ''
 const names=[...new Set(a.list.map(v=>stores(v.store).name))].join(', ')
 if(!a.make)return line('case','Завтра · '+plural(a.qty),names+' · есть на складе или в пути','orders',flag('В запасе'))
 const b=a.ahead,t=a.supplier
 const message=a.extra?'На линии не поместится '+plural(a.extra)+'. Подготовьте часть заранее.':
  a.deficit?'При обычном удое может не хватить '+a.deficit+' л.':'Хватит при обычном удое и поставках по графику.'
 return card(row('<b>Завтра · '+plural(a.qty)+'</b>',flag('К розливу '+a.raw+' л',a.extra||a.deficit?'yellow':'')),
  small(names+'. '+message),
  (a.extra||a.deficit?small('Запас на утро '+a.fresh+' л · в пути '+a.incoming+' л · обычный удой около '+a.herd+' л.'):''),
  b?line('p'+b.p,'Подготовить сейчас · '+plural(b.n),pr(b.p).name+' · розлив '+rub(b.fee),'prepTomorrow',flag('Цех')):'',
  t?line('milk','«Луга» · '+t.qty+' л на завтра',rub(t.cost)+' · риск задержки '+num(D.sellers[t.i].risk*100)+'%','buyTomorrow',flag('Условия')):'',
  a.extra&&!b?link('upgrades','Проверить возможности цеха'):a.deficit&&!t?link('buy:raw','Выбрать поставщика'):'')
}
function tomorrowAction(buy){
 const a=D.prepareTomorrow(s)
 const choice=buy?a?.supplier:a?.ahead
 if(!choice)return show('end',{},true)
 return buy?show('buy',{vendor:choice.i,kind:choice.kind,n:choice.n}):
  show('factory',{p:choice.p,n:choice.n,select:choice.select})
}
function protectOrders(end,fines){
 const items=D.missingOrders(end)
 const lines=items.map(o=>{
  const pass=orderFor(o.id)&&previewDelivery(o.id,true,!!orderFor(o.id).accepted&&s.today.minutes>730)
  const ready=pass?.item
  const help=ready?'Успеем к '+eta(ready.info.end)+'. Проверить план':pass?.why||'Проверьте работу смены'
  return line('p'+o.p,stores(o.store).name+' · '+plural(o.q),help,ready?'reviewPlan:1:'+o.id:orderFor(o.id)?'order:'+o.id:'planner',
    flag('−'+rub(D.penalty(o)),ready?'':'yellow'))
 }).join('')
 return card(row('<b>Под угрозой · '+items.length+'</b>',flag('Штраф '+rub(fines),'yellow')),lines,
  small('Если закрыть день сейчас, потеряете до '+items.length*6+' очков репутации. После каждой отправки пересчитаем оставшиеся заказы.'),
  items.length>1?link('buyPlan','Проверить все вместе'):'')
}
