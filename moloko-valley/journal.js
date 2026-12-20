// A short guided first day, then small contextual prompts. Free play remains available.
function activeJobs(){
 const list=s.jobs.map(j=>({...j,pic:j.type==='make'?'plant':j.type==='milk'?'milk':j.type==='feed'?'hay':'truck'}))
 const a=s.building
 if(a)list.push({...a,pic:'tools',title:D.buildings[a.id].name+' · стройка'})
 return list.sort((a,b)=>a.end-b.end)
}
function guideStep(){
 const c=D.careNext(s),first=s.day===1&&s.guide,j=activeJobs()[0],busy=j&&j.end<s.day*840
 const step=(title,action,site='',i=0)=>({title,action,site,i,training:first})
 const arrive=()=>first&&j.type==='make'?step('Розлив до '+eta(j.end),'fast','factory',3):
  first&&j.type==='boxes'?step('На склад к '+eta(j.end),'fast','warehouse',3):
  first&&j.type==='order'?step('В магазин к '+eta(j.end),'fast','orders',5):
  first&&j.type==='milk'?step('Молоко к '+eta(j.end),'fast','farm',2):
  !j.type&&j.id!=='barn'?step('Стройка · '+D.buildings[j.id].name,'fast',atSite[j.id]):step(j.type==='order'?'Везем заказ':j.type==='milk'?'Ждем молоко':j.type==='make'?'Идет розлив':j.type==='boxes'?'На склад':j.type?'Ждем груз':'Строим коровник','fast',j.type==='order'?'orders':j.type==='make'?'factory':j.type==='boxes'?'warehouse':'farm',j.type==='order'?5:j.type==='milk'?2:j.type==='make'||j.type==='boxes'?3:0)
 if(s.story?.chosen===null)return step(D.events[s.story.id].name,'event')
 const due=!first&&D.urgentOrder(s)
 if(due){
  const {o,late,loadFirst}=due
  if(late)return step('Не успеть. Штраф '+rub(D.penalty(o)),'end','orders',4)
  if(loadFirst&&D.cover(s,o).ready>=o.q)return step('Срочно погрузить','order:'+o.id,'orders',4)
  return orderTask(o)
 }
 if(s.research?.ready<=s.day)return step('Внедрить рецепт','lab','lab')
 if(busy&&(first||!s.buildings.barn))return arrive()
 if(first&&s.total.ship&&!s.migrated)return step('Первый успех!','end','',6)
 if(!s.buildings.barn)return step('Поставить коровник','build:barn','farm')
 const selected=!first&&followed()
 if(selected)return orderTask(selected)
 if(!first&&D.adult(s)&&s.league&&!chosenWeek()&&!s.tips.includes('week:'+s.league.start)&&s.guide)
  return {...step('Выбрать цель недели','planner','orders'),askWeek:true}
 const pair=!first&&!busy&&D.suggestedTour(s)
 if(pair&&!s.orders.some(o=>o.accepted&&!pair.ids.includes(o.id)))return step('Развезти за один рейс','tour','orders',4)
 const priority=bestReady()
 if(priority)return step(first?'Доставить заказ':'Везти · '+stores(priority.o.store).name,'orderRoute:'+priority.o.id+':'+priority.info.route,'orders',4)
 if(j&&busy)return arrive()
 const shelf=!first&&s.orders.find(o=>o.shelf)
 if(shelf&&Routes.attempt(s,shelf.id,true).item)return step('Привоз на витрину','reviewPlan:1:'+shelf.id,'orders',4)
 if(!first&&s.guide&&s.startGoal&&s.day<=4&&!s.tips.includes('start:'+s.day)){
  const choice=earlyHint()
  if(choice)return {...step(choice[0],choice[2],s.startGoal==='cream'?'lab':'orders'),early:true}
 }
 if(s.guide&&s.startGoal!=='cream'&&s.day===2&&s.total.ship>=1&&s.cows.length===1&&s.cash>=D.breeds[0].cost+980&&!s.tips.includes('shop'))return step('Вторая буренка','shop','farm')
 if(!first&&s.guide&&!s.buildings.works&&!D.buildInfo(s,'works').why&&!D.workingCapital(s,'works').gap&&s.cash>=D.buildInfo(s,'works').cost+360&&!s.tips.includes('plant'))return step('Своя линия','build:works','factory')
 const care=D.carePlan(s)
 if(care.kind==='harvest')return step('Заготовить сено','field','field')
 if(care.kind==='buy')return step('Купить '+care.offer.qty+' кг за '+rub(care.offer.cost),care.action,'field')
 if(care.kind==='wait')return step('Дождаться корма',care.action,'field')
 if(c&&!D.milkInfo(s,c.id).why){
  if(s.cows.length===1)return step(c.lastFeed===s.day?'Подоить корову':'Покормить корову','cow:'+c.id,'farm',c.lastFeed===s.day?2:1)
  return step('Утро на ферме','farm','farm',1)
 }
 const urgent=D.missingOrders(s).length>0
 const offer=!first&&!urgent&&s.guide&&gridOrder()
 if(offer)return step('Сравнить тарифы. '+plural(D.cover(s,offer).missing),'tryGrid:'+offer.id,'factory')
 if(!first&&!urgent&&s.guide&&s.day>=5&&!s.research&&s.buildings.lab&&!s.tips.includes('study:'+s.day)&&(s.recipes.length===1||s.day%3===0)){
  const reserve=D.overhead(s)+580,loose=D.raw(s)-D.rawHold(s)
  const p=learnOrder.find(i=>{
   if(s.recipes.includes(i))return false
   const a=D.project(s,i)
   return !a.why&&a.litres<=loose&&a.fee+reserve<=s.cash
  })
  if(p!==undefined)return step('Изучить · '+pr(p).name,'lab:'+p,'lab')
 }
 const tastingGoal=!first&&!urgent&&tastingTip()
 if(tastingGoal)return tastingGoal
 const race=!first&&cupTip()
 if(race)return race
 const multi=!first&&routeTip()
 if(multi)return multi
 const batch=batchAdvice()
 if(!first&&batch)return step('Разлить · '+plural(batch),'batch:0:'+batch,'factory',3)
 const cook=s.orders.slice().sort((a,b)=>Number(b.accepted)-Number(a.accepted)||a.until-b.until).find(o=>{
  const n=D.need(s,o)
  return n>0&&D.plan(s,o.p).max>=n&&Routes.attempt(s,o.id,false).item
 })
 if(cook)return step(first?'Разлить молоко':'Выпустить партию','cookFor:'+cook.id,'factory',3)
 const offerPlan=!first&&!s.tips.includes('plan:'+s.day)
 if(urgent&&offerPlan)return topUp(true)?step('Докупить к заказу','buyPlan','orders',4):step('Проверить сроки','planner','orders',4)
 if(!first&&!s.tips.includes('spare:'+s.day)&&s.lots.some(l=>l.p===-1&&l.end<=s.day)&&!D.rawQuote(s).why)return step('Сдать молоко до вечера','surplus','warehouse')
 const left=s.recipes.find(p=>D.stock(s,p)>0&&!D.spotInfo(s,p,-25).why)
 if(left!==undefined)return step('Продать остатки','spot:'+left,'warehouse',4)
 if(c&&s.feed<D.feedNeed(s)&&s.cash>=D.buyInfo(s,0,'feed').cost)return step('Заказать корм','buy:feed','field')
 if(c&&s.cash<420&&!s.today.sent&&!D.boxes(s)&&D.creditQuote(s).amount)return step('Условия займа','loan')
 if(s.guide&&(s.startGoal!=='cream'||s.day>5)&&s.day>2&&s.total.ship>=1&&s.cows.length===1&&s.cash>=2820&&!s.tips.includes('shop'))return step('Вторая буренка','shop','farm')
 if(s.guide&&s.total.ship>=5&&!s.buildings.lab&&!D.buildInfo(s,'lab').why&&s.cash>=5400&&!s.tips.includes('lab'))return step('Открыть лабораторию','build:lab','lab')
 if(!first&&s.cash<D.overhead(s)+360&&!s.tips.includes('reserve:'+s.day))return step('Оставить на завтра','finance')
 const upgrade=growthTip()
 if(upgrade)return {...step(upgrade.title,upgrade.action,upgrade.site),growth:upgrade.key}
 const project=s.guide&&districtSuggestion()
 if(project)return step(project.name,'village:'+project.id)
 if(s.league&&!D.currentShelf(s)&&s.day===s.league.start&&!s.tips.includes('shelf:'+s.league.start)&&s.today.minutes<=560)return step('Витрина недели','showcase','orders',4)
 if(offerPlan&&(s.day<=3||!s.today.sent||s.recipes.length<4&&s.day%3===2)&&s.cash>D.overhead(s)+580&&topUp())return step('План с закупкой','buyPlan','orders',4)
 if(s.guide&&s.league&&!s.tips.includes('cup:'+s.day)&&s.today.sent&&s.market[s.league.p].filled===0&&D.plan(s,s.league.p).max)return optionalStep('Баллы для кубка','cup','orders','cup')
 if(s.guide&&s.day>=4&&!s.tips.includes('outing:'+s.day)&&s.walk?.day!==s.day&&s.day%3===1){
  const friend=s.cows.filter(c=>c.lastMilk===s.day).sort((a,b)=>a.trust-b.trust||a.xp-b.xp)[0]
  if(friend)return optionalStep('Прогулка · '+friend.name,'outing:'+friend.id,'farm','outing')
 }
 if(D.plan(s,0).max&&(!s.today.sent&&!s.today.made||cook&&!s.today.spot.includes(0)))return step('Запустить розлив','factory:0','factory',3)
 return step('Подвести итоги','end','',6)
}
const lessons=[
 [1,'Первые шаги','Нажимайте на карточку Ани на карте. Она подскажет следующее действие. В окнах часы стоят. Когда смотрите розлив или рейс, нажмите "Пауза", чтобы остановить время.','farm','cow'],
 [2,'Новые соседи','Для двух ящиков соберите 40 л. Если молока мало, поможет вторая корова. В кооперативе нажмите «2 ящика» перед розливом. Два близких заказа можно отправить вместе.','shop','cow'],
 [3,'Пора строить','После трех поставок открывается завод. Сначала оставьте деньги на корм и перевозку. Одновременно можно строить одно здание.','upgrades','tools'],
 [4,'Цены завтрашнего дня','На оптовом рынке двигайте ползунок. Более низкая цена может принести больше, если вырастет объем продажи.','market','market'],
 [5,'Не только молоко','В лаборатории отложите немного молока на опыты. Попробуйте сделать кефир, затем йогурт или напиток.','lab','lab'],
 [6,'Стабильные заказы','Договор закрепит цену на три дня. Удержите часть запаса и сверяйте план с обещаниями.','contract','journal'],
 [7,'Конкуренты в городе','У покупателей разные приоритеты. Кто-то экономит, кто-то ищет высокое качество. На рынке посмотрите цены четырех соседей.','market','market'],
 [8,'Команда','Поручайте ежедневные дела сотрудникам. Платить за смену нужно и в дни, когда у них не будет работы.','staff','journal'],
 [10,'Отборное сырье','На ярмарке принимают только качество 95 и выше. Вечером продажи могут покрыть плату за место даже небольшой партией.','fair','market'],
 [13,'Смена сезона','Каждые 14 дней меняется сезон. Запаситесь сеном и сравните спрос на свежие напитки и густые сливки.','profile','trophy'],
 [15,'Общие стройки','Хозяйство может развивать весь район. Вкладывайте часть прибыли в мост, сад, солнечную станцию и крытую ярмарку.','village','trophy']
]
const seasonCount=()=>D.sum(s.history.slice(0,(s.day-1)%14),r=>r.sent)+s.today.sent
function weatherAdvice(){
 const w=D.climate(s),now=s.today.minutes
 const slots=[now,...[240,540,720].filter(m=>m>now)].map(m=>({m,w:D.climate(s,m)}))
 const risk=x=>D.roadImpact(s,'short',x)-1
 const calm=slots.slice(1).find(x=>risk(x.w)<risk(w)-.06)
 const worse=slots.slice(1).find(x=>risk(x.w)>risk(w)+.06)
 if(risk(w)<-.005)return 'Сейчас по грунтовке примерно на '+Math.round(-100*risk(w))+'% быстрее и дешевле обычного. Сравните тарифы перед выездом.'
 if(risk(w)>.005){
  const fee=Math.round(100*risk(w))
  return 'Сейчас по грунтовке рейс примерно на '+fee+'% дольше и дороже. '+(calm?'После '+formatTime(calm.m)+' будет легче ехать.':'Сравните с шоссе, там погода мешает меньше.')
 }
 if(worse)return 'К '+formatTime(worse.m)+' ожидается '+worse.w.name.toLowerCase()+'. По грунтовке выгоднее проехать сейчас.'
 if(w.temp>22&&s.day>=7)return 'В жару долгий путь может снизить качество. На шоссе есть охлаждение.'
 return 'Сегодня грунтовка проходима без погодной наценки. Сумерки начнутся около '+formatTime(Math.round((w.sunset-8)*60))+'.'
}
function weatherPage({until}={}){
 const c=D.climate(s)
 const outlook=[0,240,540,720].map(m=>{
  const w=D.climate(s,m),ahead=m>s.today.minutes,changes=ahead?D.skipPreview(s,m):null
  const action=ahead?((until===m&&(changes.risk.length||changes.missedShow)?'Все равно перейти к ':'Перейти к ')+formatTime(m)):''
  return `<div class="weather-row ${w.slot===c.slot?'active':''}">${weatherIcon(w)}<div class="flex"><b>${w.phase} · ${formatTime(m)}</b>${small(w.name+' · '+w.temp+'°C')}</div>${ahead?btn('skip:'+m,action,'quiet',false,action):w.slot===c.slot?flag('Сейчас'):''}</div>`+
   (changes?'<div class="clock-summary">'+waitSummary(changes)+'</div>':'')
 }).join('')
 const idle=s.day===1&&s.speed&&s.today.minutes<839&&!D.mapClock(s)
 const why=idle?note(s.total.ship?'Первый заказ доставлен. Можно завершить день или начать другое дело. Тогда часы снова пойдут.':'В первый день между делами время стоит. Часы пойдут, когда начнется работа или рейс.'):''
 return sheet('Время и погода','sun',skyPanel(c)+why+tip(weatherAdvice())+outlook+small('Выберите время, к которому перевести часы. Помощники продолжат работу.')+
  tabs([['speed:0','Пауза'],['speed:1','Обычно'],['speed:3','Быстро']],'speed:'+s.speed)+
  small('На карте время идет до 21:59. В первый день часы идут, только пока есть работа или рейс. В окнах и на скрытой вкладке часы стоят. У работающей линии и рейса есть своя пауза.')+
  (s.story?line('journal',D.events[s.story.id].name,'Событие долины','event'):s.nextStory.day===s.day+1?note('Завтра · '+D.events[s.nextStory.id].name):'')+
  note('Завтра днем · '+D.climate(s,360,s.day+1).name+' · '+D.climate(s,360,s.day+1).temp+'°C'),
  btn('close','На карту')+mainBtn('end','Итоги дня'),D.seasons[c.season]+' · День '+s.day+' · '+formatTime(s.today.minutes))
}
const percentNames={yield:'Удой',harvest:'Урожай',road:'Стоимость и время дороги',raw:'Покупка молока',feed:'Корм',fair:'Посетители ярмарки',demand:'Спрос',drink:'Спрос на напитки',fresh:'Спрос на молоко',rich:'Спрос на сливочные продукты',fruit:'Спрос на десерты',tender:'Цена на торгах',capacity:'Объем линии',processing:'Стоимость розлива'}
const amountNames={mood:'Настроение',trust:'Доверие',health:'Здоровье',rep:'Репутация',life:'Срок хранения в днях',quality:'Качество',extraTrip:'Рейсы'}
function effects(data){
 const items=Object.entries(data).map(([k,z])=>{
  if(percentNames[k])return percentNames[k]+' '+plusPct(z-1)
  if(amountNames[k])return amountNames[k]+' '+(z>0?'+':'')+z
  return {show:'Приз зависит от доверия',extend:'Еще день на принятые заказы',research:'Опыты быстрее на '+days(z),calf:'Через три дня в стаде появится телочка, если хватит места',fee:'Бесплатное место на ярмарке'}[k]
 }).filter(Boolean)
 return (items.join(' · ')||'Без изменений')+(data.days?' · На '+days(data.days):'')
}
function roadView(target){
 if(canDrawScenes()&&target){
  return '<div id="travelView" data-route="'+target.info.route+'" data-store="'+target.o.store+'"></div>'
 }
 if(canDrawScenes()&&view.id==='logistics'&&s.jobs.some(j=>j.type!=='make'&&j.start<=D.now(s)))return travelHost()
 return outdoorStrip('road')
}
function outdoorStrip(key){
 const c=D.climate(s)
 const sky=c.snow?'snow':c.rain?'rain':c.night>.4?'dark':c.fog?'frost':c.temp>=29?'heat':''
 return sky?'<div class="event-art '+sky+'">'+strip(key)+'<i></i><i></i></div>':strip(key)
}
function eventArt(e){
 const pic=[2,4,5].includes(e.id)?'road':['field','pasture','road','fair','shop','lab'][Math.floor(e.id/6)]
 const sky=e.basic.snow?'snow':e.basic.rain?'rain':e.basic.hot?'heat':e.id===1?'frost':''
 return sky?'<div class="event-art '+sky+'">'+strip(pic)+'<i></i><i></i></div>':strip(pic)
}
function eventPage(){
 if(!s.story)return weatherPage()
 const e=D.events[s.story.id]
 return sheet(e.name,'journal',eventArt(e)+'<h2>'+e.info+'</h2>'+
  (e.active.show?showInvite():'')+
  (e.basic.road?small('Изменения указаны для короткой дороги. Погоду и тип маршрута учитываем отдельно при отправке машины.'):'')+
  (s.story.chosen===null?card('<b>Оставить как есть</b>',small(effects(e.basic)))+
    card(row('<b>'+e.choice+'</b>',flag(rub(e.cost))),small(effects(e.active)),s.cash<e.cost?whyNote('Не хватает денег'):''):
    note(effects(D.mods(s)))+small('Действует по день '+s.story.ends+'. Решение принято.')),
  s.story.chosen===null?btn('decide:0',kidAction('shed','Оставить'))+mainBtn('decide:1',kidAction('coin',e.choice+' · '+rub(e.cost)),s.cash<e.cost):mainBtn('close','К игре'),e.group+' · '+cashCaption())
}
function breakdown(a,end=D.dayEnd(s)){
 const wages=D.wages(end),costs=a.overhead-wages,rate=D.upkeepInfo(end)
 return details('Куда уходят деньги',
 count('Выручка',rub(a.rev)),a.bonus?count('Награды и прочие доходы',rub(a.bonus)):'',
 a.cogs?count('Проданный товар',rub(-a.cogs)):'',
 a.freight?count('Перевозка и ярмарка',rub(-a.freight))+small('Сравнивайте дороги. На погрузке и за рулем можно сэкономить. Ярмарка берет плату за место.')+link('orders','Проверить заказы'):'',
 a.waste?count('Списания',rub(-a.waste))+link('warehouse','Проверить сроки'):'',a.extra?count('Прочие расходы и опыты',rub(-a.extra)):'',
 count('Содержание фермы',rub(-costs)),small('За двор 78 ₽, за каждую корову 42 ₽.'+(rate.buildings?' За постройки еще '+rub(rate.buildings)+'.':'')+
 (rate.discount?' Вместе '+rub(rate.upkeep)+'. До конца седьмого дня скидка 50%. Платите '+rub(costs)+' в день. Зарплаты идут отдельно.':'')),
 wages?count('Зарплаты',rub(-wages))+small('Работавшие сегодня помощники получают оплату за день. Состав смены можно менять.')+link('staff','Посмотреть смену'):
 end.today.startsTomorrow?.some(i=>end.staff[i])?small('Сегодня платить за смену не нужно. Первая оплата завтра вечером.')+link('staff','Посмотреть смену'):'',
 a.interest?count('Проценты',rub(-a.interest))+link('loan','Посмотреть долг'):'',a.fines?count('Штрафы',rub(-a.fines)):'',
 count('Прибыль за день',priceText(a.profit)))
}
function eveChoice(){
 const e=s.story?.chosen===null&&D.events[s.story.id]
 if(!e)return endPage()
 return sheet('До утра','journal',eventArt(e)+'<h2>'+e.name+'</h2>'+small(e.info)+
  card('<b>Если оставить как есть</b>',small(effects(e.basic)))+
  card('<b>'+e.choice+' · '+rub(e.cost)+'</b>',small(effects(e.active)))+
  small('Можно вернуться к делам. После перехода на следующий день изменить решение уже нельзя.'),
  btn('event','Выбрать решение')+mainBtn('skipDecision',kidAction('star','Оставить и начать день '+(s.day+1))))
}
function cashNotes(b,a,summary){
 const part=(label,v)=>v?count(label,rub(-v)):''
 return details('Почему прибыль и деньги отличаются?',
  count('До утренних платежей',rub(b.opening)),count('Поступило',signed(b.received)),
  part('Коровы и постройки',b.assets),part('Запасы и розлив',b.stock),part('Перевозка и ярмарка',b.travel),
  part('Возврат долга',b.debt),part('Остальные платежи',b.other),part('При закрытии',b.charges),
  count('Изменение кассы',signed(b.change)),count('После закрытия',rub(a.cash)),count('К 08:00 завтра',rub(summary.expected)),
  small('В прибыли учитываем продажи и награды на '+rub(b.accrued)+'. Вычитаем себестоимость, списания и расходы за день на '+rub(b.expenses+b.charges)+'.'),
  small((b.assets?'Коровы и постройки остаются у фермы. ':'')+'Затраты на партию учитываем при продаже или списании. Оплата за поставки может прийти в другой день.'),
  link('finance','Все платежи'))
}
function endPage(){
 const {end,summary}=closingPreview(),a=summary.f,first=isFirst()&&!s.jobs.some(j=>j.type==='order'&&j.end<s.day*840)
 if(earlyExit()||D.junior(s)&&s.guide&&s.day===1&&s.total.ship&&!view.full&&!s.jobs.length&&!a.expire.length&&!a.fines)return firstEvening(a)
 const unsettled=s.jobs.some(j=>j.end>=s.day*840)
 const unfed=end.pasture?[]:end.cows.filter(c=>c.lastFeed!==end.day)
 const flow=D.cashFlow(end,a)
 return sheet('Вечер на ферме','sun',morningArt(D.climate(s))+
  (s.day===1&&a.rev?hero('trophy',s.today.rev?'Магазин получил молоко':'Машина привезет молоко до закрытия','Первая поставка!',small('Теперь можно расширять хозяйство и выбирать заказы на каждый день.')):'')+
  metrics(['Касса за день',signed(flow.change)],['Прибыль дня',signed(a.profit)],['К 08:00 завтра',rub(summary.expected)])+cashNotes(flow,a,summary)+
  (end.today.calibration?small('После проверки аппарата получили '+end.today.calibration.litres+' л.'+
   (end.today.calibration.bonus?' Из них за точность '+end.today.calibration.bonus+' л.':'')+
   (end.today.calibration.xp?' За настройку +'+plural(end.today.calibration.xp,'очко','очка','очков')+' опыта.':' Базовый удой сохранился.')):'')+
  breakfastCard(end)+(end.club?.active?clubDoor(end):'')+
  gridReceipt()+medalNews()+(s.day%14===0&&D.adult(s)?seasonDoor(true):'')+
  (s.league?.until===s.day?cupLink():'')+
  (first?whyNote('Магазин ждет первый заказ. Можно вернуться и привезти молоко сегодня.'):'')+
  (a.fines?protectOrders(end,a.fines):'')+
  (s.story?.chosen===null?line('journal',D.events[s.story.id].name,'До утра нужно выбрать действие или оставить все как есть.','event',flag('Решить','yellow')):'')+
  (unfed.length?hungryHerd(end)+(D.adult(s)&&s.day>1?link('sharedCare','Попросить соседей об уходе'):''):end.pasture?sharedCareDoor():'')+
  (a.cash<0||summary.payments.length||summary.expected!==a.cash||summary.debt?moneyStrip(summary):'')+
  (a.expire.length?line('case','Истекает срок · '+a.expire.length,'Откройте склад, чтобы выбрать партию','warehouse'):'')+
  (s.jobs.length||s.building?note('Учли работу до 21:59. '+(unsettled?'Поздние рейсы прибудут завтра.':'Машины в пути доедут сами.')):'')+
  upcoming(end)+shiftDoor()+breakdown(a,end)+
  line('journal','Сохранения','Перед переходом оставим копию этого дня','slots'),
  btn('close','Вернуться')+mainBtn('tomorrow',s.story?.chosen===null?'Решить перед сном':D.junior(s)?showPicture('star','Начать день '+(s.day+1)):'Начать день '+(s.day+1)),'День '+s.day+' · Прогноз')
}
function morning(){
 const y=s.history[0],hint=lessons.find(a=>a[0]===s.day),c=D.climate(s),suggest=s.guide&&districtSuggestion()
 return sheet('День '+s.day+' · '+D.seasons[c.season],'sun',
  dueFirst()+breakfastCard()+sharedCareDoor(true)+incomeAfterAdvance()+(s.league&&s.league.start===s.day?weeklyChoice():'')+expertLetter()+seasonNews()+rivalNews()+
  pathLetter(s)+morningArt(c)+walkRecap()+(s.debuts?.length?line('lab','Лавка ждет первый ящик',pr(s.debuts[0]).name+'. Проверьте линию, склад и сырье.','tasting:'+s.debuts[0]):'')+discoveryDoor()+visitDoor()+row('<b>'+c.name+' · '+c.temp+'°C</b>',link('weather','Погода по часам'))+small(weatherAdvice())+
  (s.story?.chosen===null?line('journal',D.events[s.story.id].name,'Нужно ваше решение','event',flag('Новость','yellow')):'')+
  (s.research?.ready<=s.day?line('lab','Образец готов','Запустим новую технологию','lab'):'')+
  morningLesson(hint)+
  (s.day===15?districtReminder():suggest?line('trophy','Общая стройка · '+suggest.name,suggest.benefit(D.district(s,suggest.id)+1),'village:'+suggest.id,flag('Посмотреть')):s.day>15&&s.day%3===0?districtReminder():'')+
  (s.guide&&s.day>=4&&!hint&&!s.visit&&!suggest&&!s.story?nextChapter():'')+
  (s.day===29?revengeDoor():'')+(s.league?.start===s.day&&D.adult(s)?details('Кубок и витрина недели',leagueMorningCard()):leagueMorningCard())+
  (!D.adult(s)&&(s.journal.some(j=>j.day===s.day&&j.text?.includes('Успешный сезон'))||s.log.some(l=>l.day===s.day&&l.name==='Успешный сезон'))?hero('trophy','Сезон завершен','План выполнен',signed(s.log.find(l=>l.day===s.day&&l.name==='Успешный сезон')?.amount||s.today.bonus)):'')+
  metrics(['За вчера',signed(y.profit)],['Новых заявок',s.today.newRequests??s.orders.filter(o=>!o.accepted&&!o.trial).length],['В кассе',rub(s.cash)])+
  (s.journal.filter(j=>j.day===s.day).length?link('journal','События утра'):''),
  btn('close','К карте')+(s.story?.chosen===null?mainBtn('event',kidAction('journal','Что случилось?')):mainBtn('guide',D.junior(s)?showPicture('star','Начать день'):'Начать день')))
}
function finance(){
 const {summary,end}=closingPreview(),a=summary.f
 return sheet('Финансы','coin',hero('coin','Доступно сейчас',rub(s.cash),small('Прибыль закрытых дней · '+signed(s.total.profit)))+
  row('<b>Прогноз до вечера</b>',priceText(a.profit))+
  (summary.expected<summary.firstFee?whyNote('К 08:00 на розлив ящика молока нужно '+rub(summary.firstFee)+'. Не хватает '+rub(summary.firstFee-summary.expected)+'.')+link('warehouse','На склад'):'')+
  moneyStrip(summary,true)+shiftDoor()+breakdown(a,end)+
  details('Движение денег',...s.log.slice(0,40).map(r=>count(safe(r.name)+' · '+r.day,priceText(r.amount))),!s.log.length?small('Пока операций нет.'):'')+
  details('Последние 30 дней',...s.history.map(y=>count('День '+y.day+' · '+plural(y.sent||0),priceText(y.profit))),!s.history.length?small('Итоги появятся вечером.'):'')+
  line('journal','Заем кооператива',s.loan?'К возврату '+rub(s.loan):'На расширение хозяйства','loan'),
  btn('planner','План поставок')+mainBtn('end',kidAction('star','К итогам')))
}
function incomeAfterAdvance(){
 const amount=s.today.helpReceived
 if(!amount||!s.helpDebt)return ''
 const sell=!D.rawQuote(s).why,milk=!D.milkInfo(s).why
 const action=!s.total.ship?'orders':sell?'surplus':milk?'farm':D.feedNeed(s)>s.feed&&!D.harvestInfo(s).why?'field':D.boxes(s)?'warehouse':'orders'
 const advice={surplus:'Сдайте свободное молоко кооперативу.',farm:'Подоите стадо. Когда машина привезет молоко, свободный остаток можно сдать со склада.',field:'Заготовьте корм, подоите стадо и сдайте свободное молоко.',warehouse:'Проверьте остатки для оптовой продажи.',orders:s.total.ship?'Проверьте, что осталось поставить магазинам.':'Выберите заказ на один ящик молока. После первой поставки можно сдавать лишнее молоко кооперативу.'}
 return card('<b>Аванс кооператива '+rub(amount)+'</b>',small('Эти деньги нужно вернуть. '+advice[action]),btn(action,({surplus:'Сдать молоко',farm:'К стаду',field:'На поле',warehouse:'На склад',orders:'К заказам'})[action]))
}
function loan(){
 const next=D.creditQuote(s),pay=D.creditQuote(s,true),debt=D.debtProfile(s)
 const {summary}=closingPreview()
 const part=D.creditQuote(s,true,1000)
 return sheet('Заем кооператива','coin',metrics(['На счету',rub(s.cash)],['Долг',rub(s.loan)],['Проценты',rub(D.forecast(s).interest)])+
  count('Заем',rub(debt.principal))+count('Авансы к возврату',rub(debt.advance))+
  (debt.prior?count('Прежний долг',rub(debt.prior))+small('В старом сохранении заем и авансы записаны общей суммой.'):'')+
  count('Сумма для расчета процентов',rub(debt.basis))+
  small('Можно занять до 5 000 ₽ за раз. Общий долг ограничивает новый заем. Аванс может увеличить долг сверх 30 000 ₽. Вечером начисляем 0,6% на первые 30 000 ₽ долга, до 180 ₽ за ночь.')+
  incomeAfterAdvance()+morningBalance(summary)+
  (pay.amount?card(count('Долг после платежа',rub(pay.debt)),count('Проценты после платежа',rub(pay.interest)),
   small('Сначала гасим авансы, затем прежний долг и заем. В кассе останется '+rub(pay.cash)+'.'),
   pay.amount>part.amount?btn('payPart','Внести '+rub(part.amount)+'. Останется '+rub(part.cash),'quiet'):''):'')+
  (next.amount?card('<b>Получите '+rub(next.amount)+'.</b> '+(next.available?'Потом сможете занять еще '+rub(next.available)+'.':'Лимит будет исчерпан.'),
   count('В кассе после займа',rub(next.cash)),count('Долг после займа',rub(next.debt)),count('Проценты к вечеру',rub(next.interest))):note('Лимит исчерпан. Сначала погасите часть долга.','warn')),
  btn('pay',pay.amount?'Погасить '+rub(pay.amount):'Погасить','quiet',!pay.amount)+mainBtn('borrow',next.amount?'Взять '+rub(next.amount):'Лимит исчерпан',!next.amount))
}

const achievements=D.achievements
function experience(){
 const level=D.level(s),base=D.levels[level-1],next=D.levels[level]
 return {level,base,next,progress:next?100*(s.xp-base)/(next-base):100}
}
function profile(){
 const e=experience(),c=D.climate(s),countSeason=seasonCount()
 return sheet(safe(s.name),'shed',
  row('<b>Уровень '+e.level+'</b>',link('renameCow:0','Изменить название'))+track(e.progress)+
  small(e.next?num(s.xp)+' из '+num(e.next)+' опыта':'Мастер долины · '+num(s.xp)+' опыта')+
  metrics(['Коровы',s.cows.length],['Поставки',s.total.ship],['Репутация',s.rep])+
  (D.adult(s)?seasonDoor()+inviteDoor()+weekComparison()+repeatDoor():card(row('<b>'+D.seasons[c.season]+' · день '+(1+(s.day-1)%14)+' из 14</b>',flag(countSeason+' / '+s.seasonGoal)),track(countSeason*100/s.seasonGoal),
   small('Поставьте '+plural(s.seasonGoal)+' за сезон. Кооператив выплатит 1 200 ₽ и еще 20 ₽ за каждый проданный ящик.')))+
  resumeCard()+discoveryDoor(true)+pathAlbumDoor()+revengeDoor()+awardLine()+cupLink()+tastingDoor()+villageDoor()+row('<h3>Достижения</h3>',flag(Object.keys(s.honors||{}).length+' / '+achievements.length))+achievements.map(([pic,title,hint,limit,fn],i)=>{
   const current=Math.min(limit,fn(s)),day=s.honors?.[i]
   return line(pic,title,day?hint+' · День '+day:hint,'',day||current===limit?flag(icon('check')):small(num(current)+' / '+num(limit)))
  }).join(''),
  btn('journal','Дневник')+mainBtn('slots','Мои хозяйства'))
}
function journal(){
 const items=s.journal.map(newsLine).join('')
 return sheet('Дневник фермы','journal',pathAlbumDoor()+nextChapter()+
  (s.story?line('sun',D.events[s.story.id].name,'Сейчас в долине','event'):'')+
  (s.storyLog.length?details('История событий',...s.storyLog.map(e=>count(D.events[e.id].name+' · '+e.day,e.chosen===null?'В процессе':e.chosen?D.events[e.id].choice:'Без участия'))):'')+
  (items||note('Здесь будем записывать, что случилось на ферме.')),
  btn('manual','Подсказки')+mainBtn('profile','Достижения'))
}
function manual(){
 return sheet('Советы Ани','guide',tip('Нажмите на мою карточку внизу карты, чтобы перейти к следующему делу. Мини-игры дают бонусы. До завершения раунда можно вернуться назад.')+
  nextChapter()+lessons.map(([day,h,b,a])=>details(h,small(b),link(a,'Перейти'))).join('')+
  details('Как доить корову',small('Помойте руки и подготовьте вымя. Сжимайте и отпускайте пальцы, не тяните вниз. На зеленой отметке получается хороший ритм. Золотая полоска дает до 3% сверху. Со второго уровня коровника попробуйте доильный аппарат. В игре можно выбрать спокойный темп или поручить работу.'),link('farm','К коровам'))+
  details('Луг, поле и мельница',small('На общем лугу берем немного сена раз в день. Свое поле дает больше сена. На мельнице можно добавить корм за удачную смесь. Если не хватает на сегодня, закажите у поставщика с быстрой доставкой.'),link('field','Сколько нужно стаду'))+
  details('Хватит ли молока на два ящика?',small('На обычное молоко нужно 20 л за ящик. Например, из 59 л можно разлить два и оставить 19 л. Проверьте остаток лимита линии, место на складе и стоимость. Счетчик времени покажет, когда приедут уже заказанные ящики.'),link('factory:0','К розливу'))+
  details('Излишки и срок годности',small('Срок действует до конца указанного дня. Сначала используем то, что испортится раньше. Со второго дня после первой доставки свободное молоко можно сдать соседям. Готовые ящики можно предложить оптовикам.'),link('warehouse','Проверить запасы'))+
  details('Как выбрать машину',small('Сборный везет до трех ящиков в ближние магазины. Наемный возьмет дальний заказ или большой груз. За руль можно сесть ради скидки. «Отправить» сразу запускает рейс по указанной цене.'),link('orders','Выбрать заказ'))+
  details('Как попробовать новый продукт',small('В лаборатории выберите недостающий рецепт и начните «Опыт с Аней». Сравните две пробы, оплатите исследование и вернитесь за результатом. Первую коробку нового продукта можно отдать на пробу и узнать мнение покупателя.'),link('lab','В лабораторию'))+
  details('Развозка за один рейс',small('Со второго дня соберите два заказа на складе. Зайдите в «Заказы» → «Развозка за один рейс». Нажмите на точку, чтобы убрать или добавить магазин. Стрелки меняют очередь. Сравните километры и остаток денег. В жару шоссе защищает товар. С гаражом третьего уровня можно посетить четыре магазина.'))+
  details('План поставок',small('Проверьте вариант на своих запасах или с закупками. До запуска видны платежи и срок. «Первый шаг» открывает одно действие. «Выполнить план» проводит всю цепочку. Карточка «Стоп», пробел или открытие меню прерывают план. Отправленные машины доедут.'))+
  details('Моя смена',small('Наймите помощника, а затем откройте «План смены». Решите, стоит ли гнаться за прибылью, быстрыми деньгами или кубком. Можно оставить помощникам только принятые заказы. Выберите сумму на вечер, молоко для опытов и буренку, за которой будете ухаживать сами.'))+
  details('Прогулка с буренкой',small('С четвертого дня после дойки можно пригласить одну буренку на прогулку. Луг добавит литров к завтрашнему удою, в саду молоко станет жирнее, а во дворе улучшится здоровье. Погода и характер влияют на результат.'))+
  details('Кубок и витрина',small('С пятнадцатого дня после трех поставок начинается кубок. Раз в неделю подайте заявку на витрину. Победитель обязуется выполнить три поставки в указанные дни. За все три получите знак магазина. У постоянных покупателей выгоднее цены, а партнеры раньше платят по новым заявкам.'))+
  details('Карта и время',small('Перетаскивайте карту, используйте колесо или два пальца для приближения. Значок с горами показывает всю долину, глаз прячет кнопки. На компьютере двойной щелчок по свободному месту приближает его. Клавиши +, − и 0 меняют масштаб. Пробел ставит время на паузу и запускает снова. Скорость можно выбрать по нажатию на часы. В окнах время стоит, за исключением живых сцен розлива и поездки. Там есть своя пауза.'))+
  details('Сохранение',small('Игра хранится в трех ячейках этого браузера. При недоступности скачивания перенесите «Текст копии» и вставьте его в «Моих хозяйствах». Скачайте файл из «Моих хозяйств», если меняете устройство, чистите браузер или переходите на другой адрес.'))+
  details('Как посчитана прибыль',small('Учитываем стоимость проданного сырья и упаковки по партиям. Из выручки вычитаем себестоимость, перевозку, списания, содержание, зарплаты, проценты, штрафы и дополнительные расходы. Покупка запаса или здания меняет кассу, прибыль отразится при продаже.'))+
  link('about','Об игре'),mainBtn('close','Понятно'))
}
function toggleRow(k,text,on){
 return btn('toggle:'+k,'<span>'+text+'</span><i class="switch '+(on?'enabled':'')+'" aria-hidden="true"></i>','setting',false,text+(on?', включено':', выключено'))
}
function settings(){
 const status=recoveryTools(currentSlot),urgent=vault.status(currentSlot).reason
 return sheet('Настройки','tools',
  (urgent?status:'')+styleSettings()+
  line('shed',safe(s.name),'День '+s.day+'. Хозяйство '+(currentSlot+1),'profile')+
  (urgent?'':status)+
  (D.expert(s)?expertExample(s,true):clubDoor())+
  line('journal','Мои хозяйства','Перенос, резервная копия и другие фермы','slots')+
  card(toggleRow('sound','Звук',s.sound),toggleRow('ambient','Звуки природы',s.ambient),toggleRow('motion','Анимация',!reduced()),toggleRow('guide','Советы Ани',s.guide))+
  speakerOptions()+group(link('manual','Как играть'),link('about','Об игре')),
  btn('home','Главное меню')+mainBtn('close','К игре'),versionLabel)
}
function directory(){
 return sheet('Долина','map',pathAlbumDoor()+strip('pasture')+nextChapter()+
  line('cow','Коровник','Уход и покупка коров','farm')+line('hay','Поля и мельница','Ежедневная заготовка','field')+
  line('plant',s.buildings.works?'Молокозавод':'Соседний цех','Выбрать продукт и запустить розлив','factory')+
  line('case','Склад','Запасы и сроки хранения','warehouse')+line('lab','Лаборатория','Исследования и новые вкусы','lab')+
  line('truck','Логистика','Маршруты, автопарк и груз в пути','logistics')+
  line('market','Поставщики','Корм, молоко и материалы','buy')+
  line('journal','Дневник','Новости фермы и подсказки','journal')+
  line('coin','Финансы','Расходы, поступления и займы','finance')+
  line('tools','Команда','Ежедневные поручения сотрудникам','staff')+villageDoor(),
  btn('manual','Как играть')+mainBtn('centerMap','Карта целиком'))
}
function legacy(){
 return sheet('С возвращением!','shed',hero('trophy','День '+s.day,safe(s.name),'Ваше хозяйство уже на новой карте.')+
  tip('У каждой коровы теперь есть имя и характер. Мы сохранили размер стада и вместимость зданий. Можете продолжить здесь или создать новую ферму в свободном месте.')+
  small('Старая запись осталась в браузере. В «Моих хозяйствах» можно скачать перенесенную версию.'),
  btn('slots','Мои хозяйства')+mainBtn('close','На ферму'))
}

// A voluntary investment for an established farm. Hand the player a
// concrete before/after example, preserving operating cash and the current quest.
function districtSuggestion(){
 if(s.day<15||s.total.ship<14||s.tips.includes('project:'+s.day)||s.village?.active||s.day%4!==0)return null
 const possible=D.projects.filter(p=>{
  const q=D.projectInfo(s,p.id)
  return !q.why&&s.cash>=q.cost+Math.max(5000,D.overhead(s)*3)
 })
 return possible.sort((a,b)=>D.district(s,a.id)-D.district(s,b.id)||((s.day/4+a.id)%4)-((s.day/4+b.id)%4))[0]
}
function districtExample(i,level,cost){
 const levels=(s.village?.levels||[0,0,0,0]).slice()
 levels[i]=level+1
 const preview={...s,village:{levels}}
 let text=''
 if(i===0){
  const trip={store:1,q:2},rate=x=>D.freight(x,trip,'pool','short')
  const a=rate(s),b=rate(preview)
  text='Для примера возьмем два ящика в магазин «'+stores(1).name+'». Сборная машина напрямую сейчас стоит '+rub(a.freight)+' и едет '+a.minutes+' мин. После открытия моста при той же погоде — '+rub(b.freight)+' и '+b.minutes+' мин.'
 }else if(i===1){
  const p=s.recipes.find(p=>pr(p).needs.includes('fruit'))??1
  text='Фрукты для продукта «'+pr(p).name+'» уменьшают плату цеху. Каждым утром сад сможет пополнять склад еще на два комплекта при наличии места.'
 }else if(i===2){
  const p=s.recipes.at(-1)
  text='Например, «'+pr(p).name+'». Обработка ящика без своих материалов сегодня стоит '+rub(D.unitCost(s,p))+'. После открытия при тех же условиях — '+rub(D.unitCost(preview,p))+'.'
 }else{
  const rate=x=>D.fairInfo(x,0).fee
  text='Плата за место сегодня — '+rub(rate(s))+'. На следующем уровне при тех же условиях — '+rub(rate(preview))+'. В крытом павильоне дождь меньше влияет на продажи.'
 }
 return details('Что изменится на моей ферме?',small(text),count('После взноса в кассе',rub(s.cash-cost)),
  s.cash-cost<D.overhead(s)+360?whyNote('На содержание и первый розлив лучше оставить '+rub(D.overhead(s)+360)+'.'):'')
}
function villageDoor(){
 const a=s.village?.active,all=D.sum(s.village?.levels||[],x=>x)
 return s.day>=12||s.total.ship>=12?line('trophy','Проекты долины',a?D.projects[a.id].name+' · '+a.done+' из '+D.projectInfo(s,a.id).target:'Новые дороги, сад, энергия и ярмарка','village',flag(all+' / 12')):''
}
function village({districtId}){
 const v=s.village?.active
 const i=districtId??v?.id??0,x=D.projects[i],a=D.projectInfo(s,i),l=a.level
 const picture=`<div class="strip community" style="background-image:url('${asset('districts')}');background-position:50% ${(i*101.5+.75)/306*100}%"></div>`
 return sheet('Проекты долины','trophy',
  tabs(D.projects.map(y=>['district:'+y.id,y.tab]),'district:'+i)+picture+
  row('<h2>'+x.name+'</h2>',flag('Этап '+l+' / 3'))+small(x.description)+
  (a.current||l?btn('focusProject:'+i,icon('center')+' Показать на карте','quiet locate'):'')+
  (l?note(x.benefit(l)):'')+
  (l===3?tip('Все готово! Жители долины благодарят вашу ферму.'):
  card(row('<b>'+(a.current?'В работе':'Следующий этап')+'</b>',flag(a.current?'Оплачено':rub(a.cost))),'<b>'+x.benefit(l+1)+'</b>',
   small(x.mission+' · '+a.done+' из '+a.target),track(a.done/a.target*100),
   a.current?note(a.done>=a.target?'Открытие завтра утром.':'Нет ограничения по времени. Учитываем работу, завершенную после начала проекта.'):whyNote(a.why)))+
  (!v&&l<3?districtExample(i,l,a.cost):'')+
  (!v&&l<3?small('Взнос оплачивается один раз. После выполнения задания объект откроется на следующее утро. Одновременно ведем один проект. Деньги за участие не возвращаются.'):v&&v.id!==i?link('district:'+v.id,'Текущий проект · '+D.projects[v.id].name):''),
  a.current?mainBtn(a.done>=a.target?'end':x.action,a.done>=a.target?'К итогам':'К заданию'):
   l===3?mainBtn('close','На карту'):mainBtn('invest:'+i,'Вложить '+rub(a.cost),!!a.why),cashCaption())
}
function riverPage(){
 const v=RiverFarm(),e=D.events[v.story.id]
 return sheet('Испытание «Ливень»','truck',eventArt(e)+
  '<h2>'+safe(v.name)+' · День '+v.day+'</h2>'+
  metrics(['Коровы',v.cows.length],['Рецепты',v.recipes.length],['Заказы',v.orders.length])+
  tip(e.info+' Сохраните репутацию и выполните обязательные заказы. Загляните в «План» во вкладке заказов.')+
  small('Это самостоятельная партия на развитой ферме. Вы сами выберете место для сохранения. Другие хозяйства не изменятся.'),
  btn('back','Назад')+mainBtn('loadRiver','Выбрать место'))
}

function morningArt(c){
 const key=['land-spring','land-meadow','land-autumn','land-winter'][c.season]
 return `<div class="event-art postcard"><canvas id="farmPostcard" width="1110" height="862" role="img" aria-label="Ваша ферма · ${view.id==='end'?'закат':c.name}" style="background-image:url('${asset(key)}')"></canvas></div>`
}
function medalNews(){
 const names=achievements.filter((a,i)=>s.honors?.[i]===s.day).map(a=>a[1])
 if(!names.length)return ''
 return line('star',names.length===1?'Новое достижение!':'Новые достижения · '+names.length,names.slice(0,3).join(' · '),'profile',icon('next'),'award')
}
function cupLink(morning=false){
 const l=s.league
 if(!l)return ''
 const last=morning&&l.recent[0],prize=last&&last.rank>0&&last.rank<=3
 return line(prize?'trophy':'p'+l.p,prize?'Кубок долины · '+last.rank+' место!':'Кубок долины',
  (morning?'Новая неделя · ':'')+pr(l.p).name+' · до дня '+l.until,'cup',flag(prize?'Приз':'В лигу','yellow'),prize?'award':'')
}
function cup(){
 if(!s.league)return sheet('Кубок долины','trophy',note('С 15-го дня после трех поставок начнется соревнование хозяйств.'),mainBtn('market','На рынок'))
 const l=s.league,table=D.standings(s,true),contest=pr(l.p),titles=[safe(s.name),...D.rivals.map(a=>a.name)]
 const teams=table.sold.map((n,i)=>({n,i})).sort((a,b)=>b.n-a.n)
 const ranking=teams.map(({i,n})=>{
  const rank=1+teams.filter(a=>a.n>n).length
  return `<div class="row cup-team">${flag(n?rank:'–',rank===1&&n?'yellow':'subtle')}${i?cameo(i+3):img('barn','cameo')}<b class="flex">${titles[i]}</b>${flag(plural(n),i?'subtle':'')}</div>`
 }).join('')
 return sheet('Кубок долины','trophy',
  hero('p'+l.p,'Дни '+l.start+'–'+l.until,article(l.p),small('Кто продаст больше ящиков за неделю?'))+
  cupDoor()+repeatDoor()+pursuitNotice(l.p)+standingsPlot()+displayDoor()+
  card(row('<b>Сейчас в лиге</b>',flag(table.rank?table.rank+' место':'Без продаж')),ranking)+
  (s.staff.some(Boolean)?line('journal','Сыграть на кубок','Задайте команде приоритет товара недели','team',flag(D.shiftGoals[D.shift(s).goal])):'')+
  small('Считаем только доставленное. Соседи завершают торги при закрытии дня. При равном счете делим место. Пропускать неделю можно без штрафа.')+
  '<h3>Ваши награды</h3>'+metrics(...['Золото','Серебро','Бронза'].map((t,i)=>[t,l.cups[i]]))+
  small('За призовые места получите 100, 60 или 35 опыта. У ворот фермы появится флаг лучшей награды.')+
  (l.recent.length?details('Прошлые недели',...l.recent.map((r,i)=>line('p'+r.p,pr(r.p).name,'До дня '+r.until+' · '+plural(r.sold[0]),'weekResult:'+i,flag(r.rank?r.rank+' место':'Без продаж')))):''),
  btn('factory:'+l.p,'В цех')+mainBtn('market:'+l.p,'К ценам'),contest.brand)
}
