// A short guided first day, then small contextual prompts. Free play remains available.
function activeJobs(){
 const list=s.jobs.map(j=>({...j,pic:j.type==='make'?'plant':j.type==='milk'?'milk':j.type==='feed'?'hay':'truck'}))
 const a=s.building
 if(a)list.push({...a,pic:'tools',title:D.buildings[a.id].name+' · стройка'})
 return list.sort((a,b)=>a.end-b.end)
}
function guideStep(){
 const c=D.unmilked(s)[0],first=s.day===1&&s.guide,j=activeJobs()[0],busy=j&&j.end<s.day*840
 const step=(title,action,site='',i=0)=>({title,action,site,i,training:first})
 const arrive=()=>step(j.type==='order'?'Везём заказ':j.type==='milk'?'Ждём молоко':j.type==='make'?'Идёт розлив':j.type==='boxes'?'На склад':j.type?'Ждём груз':'Строим коровник','fast',j.type==='order'?'orders':j.type==='make'?'factory':j.type==='boxes'?'warehouse':'farm',j.type==='order'?5:j.type==='milk'?2:j.type==='make'||j.type==='boxes'?3:0)
 if(s.story?.chosen===null)return step(D.events[s.story.id].name,'event')
 if(s.research?.ready<=s.day)return step('Внедрить рецепт','lab','lab')
 if(busy&&(first||!s.buildings.barn))return arrive()
 if(first&&s.total.ship&&!s.migrated)return step('Первый успех!','end','',6)
 if(!s.buildings.barn)return step('Поставить коровник','build:barn','farm')
 const pair=!first&&!busy&&D.suggestedTour(s)
 if(pair&&!s.orders.some(o=>o.accepted&&!pair.ids.includes(o.id)))return step('Развезти за один рейс','tour','orders',4)
 const priority=bestReady()
 if(priority)return step(first?'Доставить заказ':'Везти · '+stores(priority.o.store).name,'orderRoute:'+priority.o.id+':'+priority.info.route,'orders',4)
 if(j&&busy)return arrive()
 const shelf=!first&&s.orders.find(o=>o.shelf)
 if(shelf&&Routes.attempt(s,shelf.id,true).item)return step('Привоз на витрину','reviewPlan:1:'+shelf.id,'orders',4)
 if(s.guide&&s.day===2&&s.total.ship>=1&&s.cows.length===1&&s.cash>=2820&&!s.tips.includes('shop'))return step('Вторая бурёнка','shop','farm')
 if(!first&&s.guide&&!s.buildings.works&&!D.buildInfo(s,'works').why&&!D.workingCapital(s,'works').gap&&s.cash>=D.buildInfo(s,'works').cost+360&&!s.tips.includes('plant'))return step('Своя линия','build:works','factory')
 if(c&&D.feedNeed(s)>s.feed&&!s.today.cut&&!D.harvestInfo(s).why)return step('Заготовить сено','field','field')
 if(c&&!D.milkInfo(s,c.id).why){
  if(s.cows.length===1)return step(c.lastFeed===s.day?'Подоить корову':'Покормить корову','cow:'+c.id,'farm',c.lastFeed===s.day?2:1)
  return step('Утро на ферме','farm','farm',1)
 }
 const batch=batchAdvice()
 if(!first&&batch)return step('Разлить · '+plural(batch),'batch:0:'+batch,'factory',3)
 const cook=s.orders.slice().sort((a,b)=>Number(b.accepted)-Number(a.accepted)||a.until-b.until).find(o=>{
  const n=D.shipInfo(s,o).short
  return n>0&&D.plan(s,o.p).max>=n&&Routes.attempt(s,o.id,false).item
 })
 if(cook)return step(first?'Разлить молоко':'Выпустить партию','cookFor:'+cook.id,'factory',3)
 if(s.league&&!D.currentShelf(s)&&s.day<=s.league.until-2&&!s.tips.includes('shelf:'+s.league.start))return step('Витрина недели','showcase','orders',4)
 if(!first&&!s.tips.includes('plan:'+s.day)&&topUp())return step('План с закупкой','buyPlan','orders',4)
 if(D.missingOrders(s).length&&!s.tips.includes('plan:'+s.day))return step('Проверить сроки','planner','orders',4)
 const left=s.recipes.find(p=>D.stock(s,p)>0&&!D.spotInfo(s,p,-25).why)
 if(left!==undefined)return step('Продать остатки','spot:'+left,'warehouse',4)
 if(c&&s.feed<D.feedNeed(s)&&s.cash>=D.buyInfo(s,0,'feed').cost)return step('Заказать корм','buy:feed','field')
 if(c&&s.cash<420&&!s.today.sent&&!D.boxes(s))return step('Взять аванс','loan')
 if(s.guide&&s.day>2&&s.total.ship>=1&&s.cows.length===1&&s.cash>=2820&&!s.tips.includes('shop'))return step('Вторая бурёнка','shop','farm')
 if(s.guide&&s.total.ship>=5&&!s.buildings.lab&&!D.buildInfo(s,'lab').why&&s.cash>=5400&&!s.tips.includes('lab'))return step('Открыть лабораторию','build:lab','lab')
 if(s.league&&s.today.sent&&s.market[s.league.p].filled===0&&D.plan(s,s.league.p).max)return step('Баллы для кубка','cup','orders',4)
 if(s.day>=4&&s.walk?.day!==s.day&&s.cows.some(x=>x.lastMilk===s.day)&&s.day%3===1)return step('Выйти на прогулку','outing:'+s.cows.find(x=>x.lastMilk===s.day).id,'farm')
 if(D.plan(s,0).max&&(!s.today.sent&&!s.today.made||cook&&!s.today.spot.includes(0)))return step('Запустить розлив','factory:0','factory',3)
 return step('Подвести итоги','end','',6)
}
const lessons=[
 [1,'Первые шаги','Нажимайте на карточку Ани на карте. Она подскажет следующее действие. В окнах время останавливается. Вживую можно наблюдать за розливом и поездками.','farm','cow'],
 [2,'Новые соседи','Два магазина ждут молоко. Вторая корова поможет разлить два ящика. Когда оба будут на складе, попробуйте развезти их одной машиной.','shop','cow'],
 [3,'Пора строить','После трёх поставок открывается завод. Сначала оставьте деньги на корм и перевозку. Одновременно можно строить одно здание.','upgrades','tools'],
 [4,'Цены завтрашнего дня','На оптовом рынке двигайте ползунок. Более низкая цена может принести больше, если вырастет объём продажи.','market','market'],
 [5,'Не только молоко','В лаборатории отложите немного молока на опыты. Попробуйте сделать кефир, затем йогурт или напиток.','lab','lab'],
 [6,'Стабильные заказы','Договор закрепит цену на три дня. Удержите часть запаса и сверяйте план с обещаниями.','contract','journal'],
 [7,'Конкуренты в городе','У покупателей разные приоритеты. Кто-то экономит, кто-то ищет высокое качество. На рынке посмотрите цены четырёх соседей.','market','market'],
 [8,'Команда','Поручайте ежедневные дела сотрудникам. Платить за смену нужно и в дни, когда у них не будет работы.','staff','journal'],
 [10,'Отборное сырьё','На ярмарке принимают только качество 95 и выше. Вечером продажи могут покрыть плату за место даже небольшой партией.','fair','market'],
 [13,'Смена сезона','Каждые 14 дней меняется сезон. Запаситесь сеном и сравните спрос на свежие напитки и густые сливки.','profile','trophy'],
 [15,'Общие стройки','Хозяйство может развивать весь район. Вкладывайте часть прибыли в мост, сад, солнечную станцию и крытую ярмарку.','village','trophy']
]
const seasonCount=()=>D.sum(s.history.slice(0,(s.day-1)%14),r=>r.sent)+s.today.sent
function weatherPage(){
 const c=D.climate(s)
 const outlook=[0,240,540,720].map(m=>{
  const w=D.climate(s,m),ahead=m>s.today.minutes
  return `<div class="weather-row ${w.slot===c.slot?'active':''}">${weatherIcon(w)}<div class="flex"><b>${w.phase} · ${formatTime(m)}</b>${small(w.name+' · '+w.temp+'°C')}</div>${ahead?btn('skip:'+m,'Перейти'):w.slot===c.slot?flag('Сейчас'):''}</div>`
 }).join('')
 return sheet('Время и погода','sun',outlook+
  tabs([['speed:0','Пауза'],['speed:1','Обычно'],['speed:3','Быстро']],'speed:'+s.speed)+
  small('Время идёт на карте до 21:59. На скрытой вкладке и в окнах время стоит. Исключения — просмотр работающей линии и рейса. В первый день часы идут только во время работы и поездок.')+
  (s.story?line('journal',D.events[s.story.id].name,'Событие долины','event'):s.nextStory.day===s.day+1?note('Завтра · '+D.events[s.nextStory.id].name):'')+
  note('Завтра днём · '+D.climate(s,360,s.day+1).name+' · '+D.climate(s,360,s.day+1).temp+'°C'),
  btn('close','На карту')+mainBtn('end','Итоги дня'),D.seasons[c.season]+' · День '+s.day+' · '+formatTime(s.today.minutes))
}
const percentNames={yield:'Удой',harvest:'Урожай',road:'Стоимость и время дороги',raw:'Покупка молока',feed:'Корм',fair:'Посетители ярмарки',demand:'Спрос',drink:'Спрос на напитки',fresh:'Спрос на молоко',rich:'Спрос на сливочные продукты',fruit:'Спрос на десерты',tender:'Цена на торгах',capacity:'Объём линии',processing:'Стоимость розлива'}
const amountNames={mood:'Настроение',trust:'Доверие',health:'Здоровье',rep:'Репутация',life:'Срок хранения в днях',quality:'Качество',extraTrip:'Рейсы'}
function effects(data){
 const items=Object.entries(data).map(([k,z])=>{
  if(percentNames[k])return percentNames[k]+' '+plusPct(z-1)
  if(amountNames[k])return amountNames[k]+' '+(z>0?'+':'')+z
  return {show:'Приз зависит от доверия',extend:'Ещё день на принятые заказы',research:'Опыты быстрее на '+days(z),calf:'Через три дня в стаде появится тёлочка, если хватит места',fee:'Бесплатное место на ярмарке'}[k]
 }).filter(Boolean)
 return (items.join(' · ')||'Без изменений')+(data.days?' · На '+days(data.days):'')
}
function roadView(){
 const c=D.climate(s)
 const sky=c.snow?'snow':c.rain?'rain':c.night>.4?'dark':c.fog?'frost':c.temp>=29?'heat':''
 return sky?'<div class="event-art '+sky+'">'+strip('road')+'<i></i><i></i></div>':strip('road')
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
  s.story.chosen===null?btn('decide:0','Оставить')+mainBtn('decide:1',e.choice+' · '+rub(e.cost),s.cash<e.cost):mainBtn('close','К игре'),e.group+' · '+cashCaption())
}
function breakdown(a){
 return card(count('Выручка',rub(a.rev)),a.bonus?count('Награды',rub(a.bonus)):'',
 count('Себестоимость проданного',rub(-a.cogs)),count('Перевозка и ярмарка',rub(-a.freight)),
 a.waste?count('Списания',rub(-a.waste)):'',a.extra?count('Забота, события и опыты',rub(-a.extra)):'',
 count('Содержание и зарплаты',rub(-a.overhead)),a.interest?count('Проценты',rub(-a.interest)):'',a.fines?count('Штрафы',rub(-a.fines)):'',
 count('Прибыль за день',priceText(a.profit)))
}
function endPage(){
 const end=D.dayEnd(s),summary=D.calendar(s,end),a=summary.f,first=isFirst()&&!s.jobs.some(j=>j.type==='order'&&j.end<s.day*840)
 const unsettled=s.jobs.some(j=>j.end>=s.day*840)
 const unfed=end.cows.filter(c=>c.lastFeed!==end.day)
 const yesterday=s.history[0]?.cash??2400
 return sheet('Вечер на ферме','sun',
  (s.day===1&&a.rev?hero('trophy',s.today.rev?'Магазин получил молоко':'Машина привезёт молоко до закрытия','Первая поставка!',small('Теперь можно расширять хозяйство и выбирать заказы на каждый день.')):'')+
  metrics(['Поступления',rub(a.receipts)],['После закрытия',rub(a.cash)],['Прибыль',signed(a.profit)])+
  medalNews()+
  (s.league?.until===s.day?cupLink():'')+
  (first?whyNote('Магазин ждёт первый заказ. Можно вернуться и привезти молоко сегодня.'):'')+
  (a.fines?protectOrders(end,a.fines):'')+
  (s.story?.chosen===null?line('journal','Не выбрано решение','Оставим всё как есть','event'):'')+
  (unfed.length?hungryHerd(end):'')+
  (a.cash<0||summary.payments.length?moneyStrip(summary):'')+
  (a.expire.length?line('case','Истекает срок · '+a.expire.length,'Откройте склад, чтобы выбрать партию','warehouse'):'')+
  (s.jobs.length||s.building?note('Учли работу до 21:59. '+(unsettled?'Поздние рейсы прибудут завтра.':'Машины в пути доедут сами.')):'')+
  upcoming(end)+shiftDoor()+breakdown(a)+small('Изменение денег с утра '+signed(a.cash-yesterday)+'. Стройки и запасы оплачиваем сразу. Себестоимость партии вычитаем из прибыли при продаже.')+
  line('journal','Сохранения','Перед переходом оставим копию этого дня','slots'),
  btn('close','Вернуться')+mainBtn('tomorrow','Начать день '+(s.day+1)),'День '+s.day+' · Прогноз')
}
function morning(){
 const y=s.history[0],hint=lessons.find(a=>a[0]===s.day),c=D.climate(s)
 return sheet('День '+s.day+' · '+D.seasons[c.season],'sun',
  morningArt(c)+row('<b>'+c.name+' · '+c.temp+'°C</b>',link('weather','Прогноз'))+
  (s.story?.chosen===null?line('journal',D.events[s.story.id].name,'Нужно ваше решение','event',flag('Новость','yellow')):'')+
  (s.research?.ready<=s.day?line('lab','Образец готов','Запустим новую технологию','lab'):'')+
  (hint&&s.guide?tip(hint[2]):'')+
  (s.day===29?revengeDoor():'')+leagueMorningCard()+
  (s.today.bonus?hero('trophy','Сезон завершён','План выполнен',signed(s.today.bonus)):'')+
  metrics(['За вчера',signed(y.profit)],['Новых заявок',s.orders.length],['В кассе',rub(s.cash)])+
  (s.journal.filter(j=>j.day===s.day).length?link('journal','События утра'):''),
  btn('close','К карте')+(s.story?.chosen===null?mainBtn('event','Что случилось?'):mainBtn('guide','Начать день')))
}
function finance(){
 const summary=D.calendar(s),a=summary.f
 return sheet('Финансы','coin',hero('coin','Доступно сейчас',rub(s.cash),small('Прибыль закрытых дней · '+signed(s.total.profit)))+
  row('<b>Прогноз до вечера</b>',priceText(a.profit))+
  moneyStrip(summary,true)+shiftDoor()+breakdown(a)+
  details('Движение денег',...s.log.slice(0,40).map(r=>count(safe(r.name)+' · '+r.day,priceText(r.amount))),!s.log.length?small('Пока операций нет.'):'')+
  details('Последние 30 дней',...s.history.map(y=>count('День '+y.day+' · '+plural(y.sent||0),priceText(y.profit))),!s.history.length?small('Итоги появятся вечером.'):'')+
  line('journal','Заём кооператива',s.loan?'К возврату '+rub(s.loan):'На расширение хозяйства','loan'),
  btn('planner','План поставок')+mainBtn('end','К итогам'))
}
function loan(){
 return sheet('Заём кооператива','coin',metrics(['На счету',rub(s.cash)],['Долг',rub(s.loan)],['Проценты',rub(D.forecast(s).interest)])+
  note('Выдаём по 5 000 ₽ до 30 000 ₽. Каждый вечер начисляем 0,6% от непогашенной суммы в пределах лимита. После зачёта платежей проценты уменьшатся.')+
  small('Если ферма останется без денег и поставок, утром придёт возвратный аванс. Он тоже войдёт в долг.'),
  btn('pay','Погасить · '+rub(Math.max(0,Math.min(s.cash,s.loan))),'quiet',s.cash<=0||!s.loan)+mainBtn('borrow','Взять 5 000 ₽',s.loan>=30000))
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
  card(row('<b>'+D.seasons[c.season]+' · день '+(1+(s.day-1)%14)+' из 14</b>',flag(countSeason+' / '+s.seasonGoal)),track(countSeason*100/s.seasonGoal),
   small('Поставьте '+plural(s.seasonGoal)+' за сезон. Кооператив выплатит 1 200 ₽ и ещё 20 ₽ за каждый проданный ящик.'))+
  revengeDoor()+awardLine()+cupLink()+villageDoor()+row('<h3>Достижения</h3>',flag(Object.keys(s.honors||{}).length+' / '+achievements.length))+achievements.map(([pic,title,hint,limit,fn],i)=>{
   const current=Math.min(limit,fn(s)),day=s.honors?.[i]
   return line(pic,title,day?hint+' · День '+day:hint,'',day||current===limit?flag(icon('check')):small(num(current)+' / '+num(limit)))
  }).join(''),
  btn('journal','Дневник')+mainBtn('slots','Мои хозяйства'))
}
function journal(){
 const items=s.journal.map(j=>line(j.pic,safe(j.text),'День '+j.day+' · '+formatTime(j.time||0))).join('')
 return sheet('Дневник фермы','journal',
  (s.story?line('sun',D.events[s.story.id].name,'Сейчас в долине','event'):'')+
  (s.storyLog.length?details('История событий',...s.storyLog.map(e=>count(D.events[e.id].name+' · '+e.day,e.chosen===null?'В процессе':e.chosen?D.events[e.id].choice:'Без участия'))):'')+
  (items||note('Здесь будем записывать, что случилось на ферме.')),
  btn('manual','Подсказки')+mainBtn('profile','Достижения'))
}
function manual(){
 return sheet('Советы Ани','guide',tip('Нажмите на мою карточку внизу карты, чтобы перейти к следующему делу. Мини-игры дают бонусы. До завершения раунда можно вернуться назад.')+
  lessons.map(([day,h,b,a])=>details(h,small(b),link(a,'Перейти'))).join('')+
  details('Развозка за один рейс',small('Со второго дня соберите два заказа на складе. Зайдите в «Заказы» → «Развозка за один рейс». Нажмите на точку, чтобы убрать или добавить магазин. Стрелки меняют очередь. Сравните километры и остаток денег. В жару шоссе защищает товар. С гаражом третьего уровня можно посетить четыре магазина.'))+
  details('План поставок',small('Проверьте вариант на своих запасах или с закупками. До запуска видны платежи и срок. «Первый шаг» открывает одно действие. «Выполнить план» проводит всю цепочку. Карточка «Стоп», пробел или открытие меню прерывают план. Отправленные машины доедут.'))+
  details('Моя смена',small('Наймите помощника, а затем откройте «План смены». Решите, стоит ли гнаться за прибылью, быстрыми деньгами или кубком. Можно оставить помощникам только принятые заказы. Выберите сумму на вечер, молоко для опытов и бурёнку, за которой будете ухаживать сами.'))+
  details('Прогулка с бурёнкой',small('С четвёртого дня после дойки можно пригласить одну бурёнку на прогулку. Луг добавит литров к завтрашнему удою, в саду молоко станет жирнее, а во дворе улучшится здоровье. Погода и характер влияют на результат.'))+
  details('Кубок и витрина',small('С пятнадцатого дня после трёх поставок начинается кубок. Раз в неделю подайте заявку на витрину. Победитель обязуется выполнить три поставки в указанные дни. За все три получите знак магазина. У постоянных покупателей выгоднее цены, а партнёры раньше платят по новым заявкам.'))+
  details('Карта и время',small('Перетаскивайте карту, используйте колесо или два пальца для приближения. Двойное нажатие приближает участок. Клавиши +, − и 0 меняют масштаб. Пробел переключает скорость. В окнах время стоит, за исключением живых сцен розлива и поездки. Там есть своя пауза.'))+
  details('Сохранение',small('Игра хранится в трёх ячейках этого браузера. При недоступности скачивания перенесите «Текст копии» и вставьте его в «Моих хозяйствах». Скачайте файл из «Моих хозяйств», если меняете устройство, чистите браузер или переходите на другой адрес.'))+
  details('Как посчитана прибыль',small('Учитываем стоимость проданного сырья и упаковки по партиям. Из выручки вычитаем себестоимость, перевозку, списания, содержание, зарплаты, проценты, штрафы и дополнительные расходы. Покупка запаса или здания меняет кассу, прибыль отразится при продаже.'))+
  link('about','Об игре'),mainBtn('close','Понятно'))
}
function toggleRow(k,text,on){
 return btn('toggle:'+k,'<span>'+text+'</span><i class="switch '+(on?'enabled':'')+'" aria-hidden="true"></i>','setting',false,text+(on?', включено':', выключено'))
}
function settings(){
 return sheet('Настройки','tools',
  line('shed',safe(s.name),'День '+s.day+' · Хозяйство '+(currentSlot+1),'profile')+
  (storeWarning?whyNote(safe(storeWarning)):small('Включено автосохранение. Резервная копия обновляется при переходе на следующий день.'))+
  line('journal','Мои хозяйства','Перенос, резервная копия и другие фермы','slots')+
  card(toggleRow('sound','Звук',s.sound),toggleRow('ambient','Звуки природы',s.ambient),toggleRow('motion','Анимация',!reduced()),toggleRow('guide','Советы Ани',s.guide))+
  group(link('manual','Как играть'),link('about','Об игре')),
  btn('home','Главное меню')+mainBtn('close','К игре'))
}
function directory(){
 return sheet('Долина','map',strip('pasture')+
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
  small('Старая запись осталась в браузере. В «Моих хозяйствах» можно скачать перенесённую версию.'),
  btn('slots','Мои хозяйства')+mainBtn('close','На ферму'))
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
  (l===3?tip('Всё готово! Жители долины благодарят вашу ферму.'):
  card(row('<b>'+(a.current?'В работе':'Следующий этап')+'</b>',flag(a.current?'Оплачено':rub(a.cost))),'<b>'+x.benefit(l+1)+'</b>',
   small(x.mission+' · '+a.done+' из '+a.target),track(a.done/a.target*100),
   a.current?note(a.done>=a.target?'Открытие завтра утром.':'Нет ограничения по времени. Учитываем работу, завершённую после начала проекта.'):whyNote(a.why)))+
  (!v&&l<3?small('Взнос оплачивается один раз. После выполнения задания объект откроется на следующее утро. Одновременно ведём один проект. Деньги за участие не возвращаются.'):v&&v.id!==i?link('district:'+v.id,'Текущий проект · '+D.projects[v.id].name):''),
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
 const weather=c.snow?'snow':c.rain?'rain':c.temp>29?'heat':c.fog?'frost':''
 return `<div class="event-art ${weather}"><div class="strip" style="background-image:url('${asset(key)}');background-position:50% 14%"></div><i></i><i></i></div>`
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
 if(!s.league)return sheet('Кубок долины','trophy',note('С 15-го дня после трёх поставок начнётся соревнование хозяйств.'),mainBtn('market','На рынок'))
 const l=s.league,table=D.standings(s,true),contest=pr(l.p),titles=[safe(s.name),...D.rivals.map(a=>a.name)]
 const teams=table.sold.map((n,i)=>({n,i})).sort((a,b)=>b.n-a.n)
 const ranking=teams.map(({i,n})=>{
  const rank=1+teams.filter(a=>a.n>n).length
  return `<div class="row cup-team">${flag(n?rank:'–',rank===1&&n?'yellow':'subtle')}${i?cameo(i+3):img('barn','cameo')}<b class="flex">${titles[i]}</b>${flag(plural(n),i?'subtle':'')}</div>`
 }).join('')
 return sheet('Кубок долины','trophy',
  hero('p'+l.p,'Дни '+l.start+'–'+l.until,article(l.p),small('Кто продаст больше ящиков за неделю?'))+
  standingsPlot()+displayDoor()+
  card(row('<b>Сейчас в лиге</b>',flag(table.rank?table.rank+' место':'Без продаж')),ranking)+
  (s.staff.some(Boolean)?line('journal','Сыграть на кубок','Задайте команде приоритет товара недели','team',flag(D.shiftGoals[D.shift(s).goal])):'')+
  small('Считаем только доставленное. Соседи завершают торги при закрытии дня. При равном счёте делим место. Пропускать неделю можно без штрафа.')+
  '<h3>Ваши награды</h3>'+metrics(...['Золото','Серебро','Бронза'].map((t,i)=>[t,l.cups[i]]))+
  small('За призовые места получите 100, 60 или 35 опыта. У ворот фермы появится флаг лучшей награды.')+
  (l.recent.length?details('Прошлые недели',...l.recent.map((r,i)=>line('p'+r.p,pr(r.p).name,'До дня '+r.until+' · '+plural(r.sold[0]),'weekResult:'+i,flag(r.rank?r.rank+' место':'Без продаж')))):''),
  btn('factory:'+l.p,'В цех')+mainBtn('market:'+l.p,'К ценам'),contest.brand)
}
