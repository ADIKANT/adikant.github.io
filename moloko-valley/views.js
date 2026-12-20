// Farm book. Rendering a preview never moves inventory, time or random streams.
const dayText=day=>day<=s.day?'Сегодня':day===s.day+1?'Завтра':'День '+day
const days=n=>plural(n,'день','дня','дней')
const cashLine=()=>small('На счету '+rub(s.cash))
const whyNote=why=>why?note(why,'warn'):''
const isFirst=()=>s.day===1&&!s.total.ship
const grade=n=>n>=95?'Отборное':n>=89?'Высокое':'Обычное'
const quality=q=>grade(q)+' · '+q
const atSite={barn:'farm',field:'field',mill:'mill',works:'factory',cold:'warehouse',garage:'garage',lab:'lab'}
const milkReady=()=>s.jobs.some(j=>j.kind==='raw')
const boxReady=p=>s.jobs.some(j=>j.lot&&(p===undefined||p===j.lot.p))
const cowName=c=>safe(c.name)
function sharedCareDoor(morning=false){
 if(!D.adult(s)||s.day<2)return ''
 const c=D.careStatus(s)
 if(morning&&!c.missed&&!s.pasture)return ''
 const label=s.pasture?s.pasture.back?'С завтрашнего утра ухаживаем сами':'За стадом ухаживают соседи':
  c.missed?'Коровы пропустили несколько кормлений':'Как живет стадо'
 const detail=s.pasture?'Молоко остается соседям. Здоровье стада '+c.grade+' из 100.':
  (c.days?'Дней без пропуска кормлений '+c.fed+' из '+c.days+'. ':'')+'Можно договориться о помощи.'
 return line('cow',label,detail,'sharedCare',flag('Уход',c.missed?'yellow':''))
}
function sharedCare({confirm=false}){
 const c=D.careStatus(s),active=s.pasture
 const meals=D.sum(s.cows,v=>D.breeds[v.breed].feed)
 const agreement=note('Соседи кормят коров на вашем пастбище и забирают удой в обмен на уход. Коровы остаются вашими. Здоровье восстанавливается на 3 балла за ночь, максимум до 100.')
 const status=metrics(['Здоровье',c.grade+' / 100'],['Коровы',s.cows.length],['Корм в день',meals+' кг'])
 const price=small('Доплаты нет. Обычные расходы на содержание остаются. Поставки в пути дойдут, заказы останутся в силе. Для цеха используйте запасы или купите молоко.')
 if(confirm&&!active)return sheet('Поручить стадо соседям?','cow',status+agreement+price+
  whyNote('Сразу после подтверждения доить коров самим уже нельзя. Вернуть уход себе можно со следующего утра.')+
  (s.orders.some(o=>o.accepted)?btn('orders','Проверить обязательства'):'')+whyNote(c.why),
  btn('careDecision:cancel','Отмена')+mainBtn('careDecision:start','Поручить уход',!!c.why))
 const history=c.days?small('Дней без пропуска кормлений за неделю '+c.fed+' из '+c.days+'.'):''
 return sheet('Забота о стаде','cow',status+history+
  (active?card('<b>Соседи взяли стадо под опеку в день '+active.since+'</b>',small(active.back?'Завтра в 08:00 вы снова ухаживаете за стадом.':'Вернуть уход себе можно со следующего утра.'),
    small('Понадобится '+meals+' кг корма. У вас '+s.feed+' кг.'),
    group(btn('buy:raw','Купить молоко'),btn('field','Проверить корм'))):
   card('<b>Уход дома</b>',small(c.hungry?'Осталось покормить '+plural(c.hungry,'корову','коров','коров')+'. На сегодня нужно '+D.feedNeed(s)+' кг, в запасе '+s.feed+' кг.':'Сегодня все сыты.'),
    small('После кормления здоровье каждой коровы за ночь вырастет на 3 балла. Если денег мало, соседи помогут без доплаты.'),btn('farm','К коровам')))+
  agreement+price+whyNote(c.why)+(D.hasClub(s)?clubDoor():''),
  btn('back','Назад')+(active?mainBtn(active.back?'careDecision:stay':'careDecision:return',active.back?'Оставить у соседей':'Ухаживать с утра'):
    mainBtn('careDecision:ask','Обсудить помощь',!!c.why)))
}
function careDecision(a){
 if(view.id!=='sharedCare')return
 if(['ask','cancel'].includes(a))return update({confirm:a==='ask'},false)
 if(a==='start'&&!view.confirm)return
 if(!D.arrangeCare(s,a))return
 view.confirm=false
 refresh(a==='return'?'Завтра ухаживаем сами.':'Соседи присмотрят за стадом.','cow')
}
function farm(){
 if(!s.buildings.barn)return buildPage({key:'barn'})
 const a=D.herdHelp(s)
 const list=careList().map(c=>{
  const fed=c.lastFeed===s.day,done=c.lastMilk===s.day,r=D.breeds[c.breed]
  return btn('cow:'+c.id,pictureCow(c,fed&&!done?'eat':'idle')+'<span class="flex"><b>'+(s.cows.length>1?collar(c):'')+cowName(c)+'</b>'+small(r.name+', ур. '+D.cowLevel(c))+heartBar(c.trust)+'</span>'+
    flag(s.pasture?'У соседей':done?c.lastYield+' л':fed?'Подоить':'Покормить',done?'':'yellow')+(D.points(c)>0?'<i class="point">+</i>':''),'cow-line line action')
 }).join('')
 const next=D.careNext(s)||s.cows[0],care=D.carePlan(s),quick=D.calibration(s)
 return sheet('Коровник','cow',
  metrics(['Стадо',s.cows.length+' из '+D.beds(s)],['Корм',num(s.feed)+' кг'],['Надоили',s.today.litres+' л'])+
  (isFirst()&&s.guide?tip('Загляните к буренке. Погладьте ее и угостите любимым лакомством.'):s.calf?note('Телочка подрастает. С '+s.calf.due+' дня ей понадобится свободное место.'):'')+
  (s.pasture?'':careSummary(care,a,quick)+lastCowLine())+sharedCareDoor()+
  (s.cows.length>2?yardDoor():'')+outingDoor()+list+(s.cows.length<D.beds(s)&&!isFirst()?line('cow','Купить корову','Шесть пород, у каждой свой характер','shop',icon('plus')):'')+
  (a.feed>s.feed?line('hay','Нужен корм','Не хватает '+(a.feed-s.feed)+' кг',care.action,flag(careLabel(care))):'')+
  (a.free<a.qty?line('milk','Освободите танк','Вмещается еще '+a.free+' л','factory',flag('На розлив')):'')+
  (!a.helper&&s.cows.length>1&&!a.why?small('Общее доение включает кормление. За личный уход коровы дадут больше молока. Израсходуем '+a.feed+' кг корма.'):'')+
  (!isFirst()?(s.cows.length>2?'':yardDoor())+visitDoor():'')+
  group(link('field','Поле'),link('buy:feed','Поставщики'),upgradeLink('barn','Расширить')),
  s.pasture?mainBtn(D.raw(s)?'factory':'buy:raw',D.raw(s)?'На завод':'Купить молоко'):care.kind!=='done'&&(a.why||D.junior(s)&&!a.helper)?careButton(care):s.cows.length===1&&!a.why?mainBtn('cow:'+next.id,kidAction('stroke','К корове · '+cowName(next))):
   !a.why?mainBtn('herdMilk',kidAction('bucket',(a.helper&&D.junior(s)?'Вместе с Аней':'Подоить стадо')+' · '+a.qty+' л')):milkReady()?mainBtn('watch',kidAction('ride','К молоковозу')):a.qty?mainBtn(a.feed>s.feed?'field':'factory',a.feed>s.feed?kidAction('tractor','Заготовить корм'):kidAction('plant','На завод')):mainBtn(D.raw(s)?'factory':'guide',D.raw(s)?kidAction('plant','На завод'):kidAction('guide','Дальше')),
   'Ферма «'+safe(s.name)+'»')
}
const plusPct=x=>(x>0?'+':'')+num(Math.round(x*1000)/10)+'%'
function cowPage({cowId}){
 if(!s.buildings.barn)return buildPage({key:'barn'})
 const c=D.cow(s,cowId)
 if(!c)return farm()
 if(s.pasture)return sheet(cowName(c),'cow',pictureCow(c,'happy')+small('Здоровье '+c.health+' из 100. О корове заботятся соседи. Она любит '+treatCase(c.favorite)+'.')+sharedCareDoor(),btn('farm','К стаду')+mainBtn('sharedCare','Об уходе'))
 const b=D.breeds[c.breed],a=D.milkInfo(s,c.id),r=a.rows[0]||D.milkFactors(s,c)
 const fed=c.lastFeed===s.day,done=c.lastMilk===s.day,loved=c.lastCare===s.day
 const level=D.cowLevel(c),points=D.points(c),levelEnd=[0,12,35,72,125][level]
 const next=fed?'milk':'feed',blocked=!fed&&s.feed<b.feed||fed&&a.why
 const best=!fed&&!done&&!blocked?D.afterBreakfast(s,c.id):null
 const tankNote=best&&best.qty>best.free?
  note('После отличного завтрака ожидаем '+best.qty+' л. Свободно '+Math.max(0,best.free)+' л. До дойки освободите еще '+(best.qty-best.free)+' л.','warn')+
  (D.raw(s)?link('factory','К розливу'):milkReady()?link('fast','К молоковозу'):link('warehouse','Проверить танк')):''
 const ask=(pic,label)=>D.junior(s)?showPicture(pic,label):label
 const actions=done?(milkReady()?mainBtn('watch','К молоковозу'):mainBtn('farm','К стаду')):
  blocked?careButton(D.carePlan(s)):
   btn('easy:'+next+':'+c.id,'Поручить')+mainBtn('mini:'+next+':'+c.id,fed?ask('bucket','Подоить'):ask('hay','Покормить · '+b.feed+' кг'))
 return sheet(cowName(c),'',
  `<div class="cow-window" style="background-image:url('${asset(window.embedded?'barn':'barn-small')}')"><div id="encounter">${pictureCow(c,loved?'happy':fed?'eat':'idle')}</div>${btn((loved?'nuzzle:':'pet:')+c.id,icon('heart')+(loved?'Еще раз':'Погладить'),'coat pet',false,loved?'Погладить еще раз':'Погладить')}</div>`+
  small(loved?c.trust>=100?'Корова вам полностью доверяет. Ее можно погладить еще.':'Можно гладить еще. Доверие снова вырастет завтра.':'Проведите пальцем по голове или спине. Корова узнает вас и замычит.')+
  row('<b>'+(s.cows.length>1?collar(c):'')+D.personalities[c.temper]+', ур. '+level+'</b>',heartBar(c.trust))+
  (D.junior(s)&&!done&&(loved||fed)?storyDoor(fed?'Wash':'Moo'):'')+
  (c.ribbon?flag(c.ribbon===2?'Золотая лента выставки':'Участница выставки','yellow'):'')+
  (done?note('Спасибо! Сегодня '+cowName(c)+' дала '+c.lastYield+' л. Следующее доение завтра.'):
   isFirst()&&s.guide?tip(!fed?'Любимое угощение — '+D.snacks[c.favorite].toLowerCase()+'. Выберите «Покормить» и соберите завтрак вместе.':'Утреннее молоко уже пора собирать. Ловите ритм, и молока будет больше.'):'')+
  metrics([done?'Сегодня':'Ожидаем',(done?c.lastYield:r.liters)+' л'],['Удой','×'+num(r.coefficient)],['Доверие',c.trust+' / 100'])+
  tankNote+(blocked&&!done?whyNote(fed?a.why:'Нужно еще '+(b.feed-s.feed)+' кг корма'):'')+
  (done?outingDoor(c):'')+
  walkRecap(c)+
  (!fed&&!done?small('Любит '+treatCase(c.favorite)+'.'+(c.breakfast&&s.day>1&&D.adult(s)?' Сегодня просит '+treatCase(D.treatToday(s,c))+'.':'')):'')+
  (fed&&!done?milkRoom(c,a):'')+
  (D.careMastery(s)&&s.cows.length>1?btn('careChoice:'+c.id,D.shift(s).care===c.id?'Убрать из избранных':'Ухаживать лично каждый день'):'')+
  (points?line('star','Новый навык','Распределите очки · '+points,'skills:'+c.id,flag('Развить')):row('<b>Навыки</b>',link('skills:'+c.id,'Открыть')))+
  (!points&&levelEnd?track(c.xp/levelEnd*100)+small(c.xp+' из '+levelEnd+' опыта до следующего уровня'):'')+
  details('Что влияет на удой?',count('Порода',b.yieldL+' л'),count('Доверие',plusPct(r.trust)),count('Самочувствие',plusPct(r.care)),count('Рацион',plusPct(r.food)),
   count('Условия и навыки',plusPct(r.facility)),count('Погода и события',plusPct(r.climate)),
   small('От ×0,64 до ×1,58. Ритм добавляет до 0,08, золотые попадания до 0,03. Все шесть попаданий в центр дают как минимум литр сверх удоя за тот же ритм без золота, если в танке осталось место. Первые три дня кооператив гарантирует не меньше 20 л.'))+
  card(count('Качество',quality(done?c.quality:r.quality)),count('Жирность',num(r.fat)+'%'),count('Рекорд',c.record+' л'),count('Всего молока',num(c.litres)+' л'),
   metrics(['Здоровье',c.health+'%'],['Настроение',c.mood+'%'],['Корм',b.feed+' кг']),
   c.lastRest!==s.day&&(c.mood<95||c.health<100)?btn('rest:'+c.id,'Уход · 95 ₽','quiet',s.cash<95):'')+
  details('О породе · '+b.name,breedStories[c.breed],link('shop','Сравнить породы'))+
  group(link('renameCow:'+c.id,'Переименовать'),link('focusCow:'+c.id,'Найти на карте'),s.cows.length>1?link('yardFind:'+c.id,'Показать в загоне'):''),actions,b.name+' порода')
}
function skills({cowId}){
 const c=D.cow(s,cowId),points=D.points(c)
 return sheet('Навыки · '+cowName(c),'star',card(row('<b>Уровень '+D.cowLevel(c)+'</b>',flag('Свободно · '+points)),small('Кормление, ласка и дойка приносят опыт. Каждый новый уровень дает одно очко.'))+
  D.skills.map((label,i)=>card(row('<b>'+label+' · '+c.skills[i]+'</b>',btn('point:'+cowId+':'+i,icon('plus'),'square',points<=0,'Развить навык '+label)),small(['На 5,5% больше молока от базового удоя','На 3 пункта больше к качеству сырья','На 23% меньше потери из-за жары, холода и осадков'][i]))).join(''),mainBtn('back','Готово'))
}
function shop({breed,coat,name,full}){
 if(D.junior(s)&&s.guide&&!full)return juniorShop(breed,coat,name)
 const a=D.purchaseInfo(s,breed)
 return sheet('Ярмарка буренок','cow',compareCows(breed,coat)+
  nicknameInput(name)+cashLine()+
  (!a.why&&s.staff[3]?feedAllowance(D.breeds[breed].feed,a.price):'')+
  (s.cows.length>=D.beds(s)&&!D.atMax(s,'barn')?line('shed','Нужны места','Расширьте коровник','build:barn',flag('Строить')):whyNote(a.why)),
  mainBtn('purchase','Купить · '+rub(a.price),!!a.why),'В коровнике '+s.cows.length+' из '+D.beds(s))
}
function renamePage({cowId}){
 const c=D.cow(s,cowId)
 return sheet('Новое имя',c?'cow':'shed',fieldInput('newName',c?'Кличка':'Название хозяйства',c?c.name:s.name,c?18:28),mainBtn('rename','Сохранить'))
}
function upgradeLink(key,label){
 if(D.atMax(s,key))return ''
 return s.building?.id===key?link('watch:'+key,'Смотреть стройку'):link('build:'+key,label)
}
function field(){
 const a=D.harvestInfo(s),b=D.harvestInfo(s,100),care=D.carePlan(s)
 return sheet(s.buildings.field?'Наше поле':'Общий луг','hay',
  outdoorStrip('pasture')+metrics(['Запас',s.feed+' кг'],['Нужно',D.feedNeed(s)+' кг'],['В пути сегодня',D.forageBudget(s).inbound+' кг'])+futureFeedNote()+
  feedLesson()+hayWeather(a)+
  (s.today.cut?note('Собрано '+s.today.harvested+' кг. Трава отрастет к утру.'):
   card(row('<b>Заготовить сено</b>',flag((a.qty===b.qty?a.qty:a.qty+'–'+b.qty)+' кг')),small(a.today?'Трактор привезет корм к '+eta(a.arrival)+'. Сбор доступен раз в день.':'Сено привезут завтра. На сегодня этот сбор не повлияет.'),whyNote(a.why)))+
  line('hay','Купить корм','Поставщик выручит, когда одного сбора мало. Сравните цены и сроки.','buy:feed',flag('Купить'))+
  line('mill',s.buildings.mill?'Запустить мельницу':'Построить мельницу',s.buildings.mill?'До '+(b.qty-a.qty)+' кг к урожаю':'Смешивайте корм на своей мельнице','mill')+
  (s.buildings.field<3?link('build:field',s.buildings.field?'Улучшить поле':'Купить поле'):''),
  (s.today.cut||a.why)&&care.shortage?careButton(care):s.today.cut?mainBtn('farm','К стаду'):btn('buy:feed','Купить')+mainBtn('harvest',D.junior(s)?showPicture('tractor','Собрать · '+rub(a.cost)):'Собрать · '+rub(a.cost),!!a.why))
}
function millPage(){
 if(!s.buildings.mill)return buildPage({key:'mill'})
 const a=D.harvestBalance(s),b=D.harvestBalance(s,100)
 const left=n=>n>=0?'останется '+n+' кг':'не хватит '+(-n)+' кг'
 const forecast=a.why?'':!a.today?'Трактор приедет завтра. Сегодня '+left(a.before)+'.':
  b.left<0?'Даже после лучшего помола понадобится еще '+(-b.left)+' кг.':
  a.left<0?'Чтобы хватило стаду, соберите хотя бы '+(-a.before)+' кг.':
  a.before>=0?'Корма на сегодня уже хватает.':'Даже обычного сбора хватит стаду.'
 return sheet('Мельница','mill',hero('mill','Помол · Ур. '+s.buildings.mill,'До '+b.qty+' кг корма',small('Подстройте крылья и подачу зерна под нужные обороты. Точный помол увеличит запас корма.'))+
  small('Вместится '+(2400-s.feed-D.reserved(s,'feed'))+' кг. '+(a.inbound?'В пути сегодня '+a.inbound+' кг. ':'')+forecast)+
  metrics(['Обычный сбор',a.qty+' кг'],['Бонус','до '+(b.qty-a.qty)+' кг'],['Расходы',rub(a.cost)])+whyNote(a.why)+upgradeLink('mill','Улучшить мельницу'),
  btn('harvest','Обычный сбор','quiet',!!a.why)+mainBtn('mini:mill','Начать помол',!!a.why))
}
function upgrades(){
 const list=Object.values(D.buildings).map(b=>{
  const a=D.buildInfo(s,b.id),busy=s.building?.id===b.id
  return line(b.pic,b.name+(a.n?' · Ур. '+a.n:''),busy?'Стройка до '+eta(s.building.end):a.next||b.desc[2],'build:'+b.id,
    flag(busy?'Строим':a.n===3?'Готово':rub(a.cost),a.why?'subtle':''))
 }).join('')
 return sheet('Строительство','tools',(isFirst()&&s.guide?tip('Начнем с коровника. После первых поставок откроются новые участки.'):'')+
  (s.building?jobLink():'')+nextChapter()+list+line('journal','Команда','Помощники для ежедневных дел','staff')+villageDoor(),mainBtn('close','К карте'),cashCaption())
}
const cashCaption=()=>'В кассе '+rub(s.cash)
function buildPage({key}){
 const o=D.buildings[key],a=D.buildInfo(s,key),now=s.building?.id===key
 const desc=[0,1,2].map(i=>card(row('<b>Уровень '+(i+1)+'</b>',flag(i<a.n?'Готово':i===a.n&&now?'Строим':o.cost[i]?rub(o.cost[i]):'Подарок',i>a.n?'subtle':'')),
  o.desc[i],i>=a.n&&s.total.ship<o.unlock[i]?small('Откроется после '+plural(o.unlock[i],'поставки','поставок','поставок')):'')).join('')
 return sheet(o.name,o.pic,
  hero(o.pic,now?'Стройка идет':a.n?'Уровень '+a.n:'Свободный участок',now?'До '+eta(s.building.end):a.n===3?'Полностью готово':a.n?'Улучшение':'Новая постройка',small(now?'Бригада уже на месте':a.n===3?'Все улучшения открыты':a.mins+' мин игрового времени'))+
  (now?track(100*(D.now(s)-s.building.start)/(s.building.end-s.building.start)):a.n<3?whyNote(a.why):'')+
  (key==='mill'&&!s.buildings.field?line('hay','Как получить мельницу?','Сначала купите участок. Мельница даст дополнительный корм за точный помол.','build:field',flag('Поле')):'')+
  (!now&&a.n<3&&(key==='field'||key==='mill'&&s.buildings.field)?investmentLesson(key):'')+
  (key==='works'&&!a.n?tip('Сейчас соседний цех берет 120 ₽ за каждый ящик сверх обычной цены. Своя линия уберет доплату и удвоит выпуск.'):'')+
  (!now&&a.n<3&&!a.why&&s.day>1?projectCash(key):'')+
  desc+link('upgrades','Все участки'),
  now?mainBtn('watch:'+key,'Смотреть стройку'):btn('centerSite:'+atSite[key],'На карте')+(a.n===3?mainBtn('close','Готово'):mainBtn('buildNow:'+key,kidAction('tools',(a.n?'Улучшить':key==='field'?'Купить поле':'Построить')+' · '+rub(a.cost)),!!a.why)),cashCaption())
}

const learnOrder=[0,5,6,7,1,8,2,4,9,10,3,11]
const article=p=>pr(p).name+' «'+pr(p).brand+'»'
function recipeList(p,a){
 if(s.recipes.length<2)return ''
 const options=shelf(learnOrder.filter(i=>s.recipes.includes(i)),p,a)
 return s.recipes.length>4&&a==='makeChoice'?details('Другой продукт',options):options
}
function classicLine(p){
 const active=s.jobs.find(j=>j.type==='make'&&j.start<=D.now(s)),open=!!active
 const lineProduct=active?.lot?.p??p
 return `<div class="creamery ${open?'running':''}" style="background-image:url('${asset('creamery')}')"><div class="bottles">${Array.from({length:11},()=>img('p'+lineProduct,'')).join('')}</div><i></i><i></i><div class="cream-label">${open?'Розлив до '+eta(active.end):s.buildings.works?'Собственная линия':'Соседний цех'}</div></div>`
}
// A small shared dairy has three daily slots. Show the actual alternatives
// together. A locked size explains its own shortage without a failed purchase.
function coopSizes(p,n,select,a){
 const choices=[1,2,3].map(q=>{
  const b=q===n?a:D.plan(s,p,q,select),on=q===n
  const action=q===n+1?'more':q===n-1?'less':'max:'+q
  const cause={limit:'Лимит дня',space:'Нет места',cash:'Мало денег',recipe:'Нет рецепта',raw:'Еще '+Math.max(0,-b.after)+' л'}[b.reason]
  const title=plural(q)+', '+b.litres+' л, '+(cause||rub(b.fee))
  const pics=D.junior(s)&&s.guide?'<span class="qty-pics" aria-hidden="true">'+sticker('pack').repeat(q)+'</span>':''
  return '<button type="button" data-act="'+action+'" class="coop-size" aria-label="'+title+'" aria-pressed="'+on+'" '+(b.why?'disabled':'')+'>'+
    pics+'<b>'+plural(q)+'</b><span>'+b.litres+' л</span><small>'+(cause||rub(b.fee))+'</small></button>'
 }).join('')
 return '<div class="coop-sizes" role="group" aria-label="Сколько ящиков выпустить">'+choices+'</div>'
}
function futureFeedNote(){
 const next=s.inbound.filter(j=>j.kind==='feed').sort((a,b)=>a.day-b.day)
 const total=D.reserved(s,'feed')-D.forageBudget(s).inbound
 if(!total)return ''
 const first=next[0]?.day
 return small('После закрытия ожидаем еще '+total+' кг.'+(first?' Ближайший заказ на день '+first+'.':''))
}
function recipeHeading(a,p,n){
 if(!a.blend)return ''
 const pick=D.pickupInfo(s,p)
 const risks=!a.why&&s.orders.some(o=>o.accepted)?D.previewUse(s,'produce',[p,n,!!view.select])?.risks||[]:[]
 const r=risks[0]?.after
 const danger=r?(r.gap?'Не хватит '+r.gap+' л.':r.boxes?'Еще нужно '+plural(r.boxes)+'.':'На линии не хватит мест.'):''
 return card('<b>'+(pick.name?pick.name+'. ':'')+pr(p).name+'</b>',
  small(a.why?plural(n)+'. Требуется '+a.litres+' л.':plural(n)+' к '+eta(a.finish)+'. На розлив '+a.litres+' л и '+rub(a.fee)+'.'),
  r?small(stores(r.store).name+'. '+danger):'',link('orders','Другие заказы'))
}
function factory({p=0,n=1,select=false,forOrder,fromStudy}){
 const t=pr(p),prices=D.compareBatch(s,p,n),a=select?prices.special:prices.standard,raw=D.raw(s),need=a.litres>raw
 const stock=D.stock(s,p),pending=a.queue>0,trial=s.orders.find(o=>o.trial&&o.p===p)
 if(simpleVisit()&&p===0&&n===1&&!select&&!a.why&&a.max===1&&!stock&&!pending)return firstFill(a)
 // Keep the letter's action within thumb reach even when the long recipe
 // card is below the fold. Never replace the action for a tracked order.
 const pickup=!forOrder&&stock&&s.editions?.[p]&&!D.pickupInfo(s,p).why
 const reason=({recipe:'lab:'+p,limit:'end',space:'warehouse',raw:milkReady()?'watch':D.unmilked(s).length?'farm':'buy:raw',cash:'finance'})[a.reason]||'warehouse'
 const why=a.blocked.map(x=>whyNote(x.text)).join('')+(need&&milkReady()?jobLink():'')
 const fitting=a.max>0&&n>a.max
 const alternative=stock&&!forOrder?'orders':reason
 const [picture,caption,cue]=({
  orders:['shop','К заказам','juniorToOrder'],farm:['stroke','К коровам','juniorToFarm'],
  'buy:raw':['bottle','Купить молоко','juniorRaw'],warehouse:['pack','На склад','juniorStoreRoom'],
  end:['star','К итогам дня','juniorOut'],finance:['coin','К финансам','juniorBalance'],
  watch:['ride','К молоковозу','juniorToVan']
 })[alternative]||['lab','К исследованиям','juniorMissing']
 if(D.junior(s)&&s.guide)view.coopTip=fitting?'newFast':pending&&a.why?'juniorPlantWait':a.why?cue:''
 const badge=a.max?'Можно сделать '+plural(a.max):a.reason==='limit'?'На сегодня розлив закончен':'Что нужно для розлива'
 const quick=!s.buildings.works&&a.total<=3&&n<=3&&a.line>0&&(!isFirst()||n>1||raw>=2*t.raw)
 const allowance='<div class="production-limit"><b>'+badge+'</b>'+flag('Сегодня '+a.commit+' из '+a.total,'subtle')+'</div>'+
  track(100*a.commit/Math.max(1,a.total))+
  (quick?small('В танке '+raw+' л. Нажмите на нужное количество.')+coopSizes(p,n,select,a)+
   small('Свободных мест на линии — '+a.line+', на складе — '+Math.max(0,a.room)+'.'):
   small('Из '+raw+' л получится '+plural(Math.floor(raw/t.raw))+'. На линии осталось мест — '+a.line+', на складе — '+Math.max(0,a.room)+'.'))+
  (a.commit&&a.line?small('Лимит общий для всех продуктов. Уже запущенные партии тоже занимают места.'):'')
 const info=details('Состав и стоимость',count('Молоко',t.raw+' л на ящик'),count('Фасовка',t.pack),
  ...a.ingredients.map(x=>count(D.materials[x.kind].name,x.qty?'Со склада · '+x.qty:'В цене розлива')),
  (s.buildings.works?'':count('Включена аренда',rub(n*120))),
  count('К оплате сейчас',rub(a.fee)),!need?count('Вместе с сырьем',rub(a.cost)):'',
  small('Своя упаковка уменьшит плату за розлив. Недостающее купит цех.'),
  details('Поставщики для этой партии',materialChoice(p)))
 return sheet(s.buildings.works?'Молокозавод':'Кооператив','plant',
  (forOrder?ticketForOrder(forOrder,p,n,a,select):recipeHeading(a,p,n))+(!a.blend?expertLetter(forOrder,p):'')+
  (p===9?small('Для игры расход сыворотки пересчитан в 12 л молока на ящик.'):'')+gridDoor(a,p,n,select)+lineWindow(p)+recipeList(p,'makeChoice')+seriesCard(p,!pickup)+
  (s.debuts?.includes(p)?note('Лавка заберет первый ящик в следующий подходящий день. Новая заявка появится утром.'):'')+
  (trial?line('truck','Один ящик на пробу','«Добрая лавка» заплатит '+rub(trial.unit)+' за ящик. Самовывоз · 0 ₽.','order:'+trial.id,flag('Сегодня','yellow')):'')+
  (isFirst()&&s.guide&&!a.why?tip('Для магазина «У дома» нужен один ящик. Соседи разольют 20 л по бутылкам и довезут до склада.'):'')+
  line('p'+p,article(p),t.pack+' в ящике',s.buildings.lab?'lab:'+p:'',flag('Есть · '+stock))+
  (forOrder||a.blend?'':ticketForOrder(forOrder,p,n,a,select))+
  (quick?'<div class="card coop-chooser">'+allowance+'</div>':card(allowance))+
  (pending?line('case','Уже в работе · '+plural(a.queue),'На складе к '+eta(a.readyAt)+'. Повторять заказ не нужно.','watch',flag('Следить')):'')+
  (!quick&&(a.max>1||n>1)?picker(n,Math.max(1,a.max)):'')+
  (!isFirst()?tabs([['ordinary','Обычный'],['premium','Отборный +'+rub(prices.extra)]],select?'premium':'ordinary'):'')+
  (need&&forOrder&&!milkReady()?link('buy:raw','Купить молоко для заказа'):'')+
  (a.why?why:card(count(n+' × '+t.raw+' л',a.litres+' л'),count('В танке останется',a.after+' л'),
   row(flag('Качество '+a.quality),small('Годен '+days(a.life)+' · на складе к '+eta(a.finish))),
   a.busyUntil>D.now(s)?small('Встанет в очередь. Розлив начнется в '+eta(a.busyUntil)+'.'):''))+
  (a.reason==='limit'&&!a.line?(stock?link('orders','Отгрузить готовые ящики'):'')+link('end','Посмотреть итоги и сроки'):'')+
  (!isFirst()?premiumLine(p,n,select,fromStudy,prices):'')+
  (D.adult(s)&&s.recipes.length>1&&s.recipes.includes(p)?link('splitPage','Выпустить два продукта из одного запаса'):'')+
  info+group(upgradeLink('works',s.buildings.works?'Расширить':'Свой завод'),link('lab','Рецепты'),link('warehouse','Склад')),
  (a.why?'':batchBudget(p,n,select,forOrder,prices))+(pickup&&a.why&&!fitting&&!pending?btn('orders','К заказам')+mainBtn('sampleOffer:'+p,'Самовывоз'):
  (pickup?btn('sampleOffer:'+p,'Самовывоз'):'')+
  (fitting?mainBtn('max:'+a.max,kidAction('pack','Выбрать · '+plural(a.max))):pending&&a.why?mainBtn('watch',kidAction('pack','К конвейеру')):!a.why?mainBtn('produce',kidAction('pack',(a.busyUntil>D.now(s)?'В очередь · ':'Выпустить ')+plural(n)+' · '+rub(a.fee))):
    mainBtn(alternative,kidAction(picture,caption)))),
  s.buildings.works?'Уровень '+s.buildings.works+' · '+cashCaption():cashCaption())
}
function freshnessAlert(){
 const soon=s.lots.filter(l=>l.end===s.day).sort((a,b)=>b.cost-a.cost)
 if(!soon.length)return ''
 const l=soon[0],raw=l.p===-1,canSell=raw?D.rawQuote(s).cap>0:!!D.priceOptions(s,l.p).volume
 const action=canSell?(raw?'surplus':'spot:'+l.p):raw?'factory':'orders'
 return card(row('<b>Последний день</b>',flag('Риск '+rub(D.sum(soon,x=>x.cost)),'yellow')),
  small((raw?'Молоко':article(l.p))+' уйдет первым. Вечером спишем остаток. '+(raw?'До конца дня можно пустить молоко в цех.':'Сегодня на рынке ценят свежие ящики выше.')),
  link(action,canSell?(raw?'Продать свободное молоко':'Посмотреть цены на рынке'):raw?'Проверить линию':'Сверить с заказами'))
}
function warehouse(){
 const raw=D.raw(s),cnt=D.boxes(s)
 const list=s.lots.slice().sort((a,b)=>a.end-b.end||a.id-b.id).map(l=>line(
  l.p===-1?'milk':'p'+l.p,l.p===-1?'Сырое молоко':article(l.p),
  (l.edition?'Свой рецепт · ':'')+'Качество '+l.quality+' · '+(l.end===s.day?'последний день':'до дня '+l.end),
  'lot:'+l.id,flag(l.p===-1?l.qty+' л':plural(l.qty),l.end===s.day?'yellow':''))).join('')
 return sheet('Склад','case',
  metrics(['Молоко',raw+' / '+D.tank(s)+' л'],['Ящики',cnt+' / '+D.space(s)],['Корм',s.feed+' кг'])+
  freshnessAlert()+promisedDoor()+rawDoor()+jobLink()+(list||strip('warehouse')+note('Пока пусто. Молоковоз доставит сырье сюда, а из цеха приедут готовые ящики.'))+
  details('Сырье и запасы',...Object.entries(s.supplies).map(([k,v])=>line(D.materials[k].pic,D.materials[k].name,v.qty+' компл. на '+rub(v.cost),'buy:'+k,flag('Купить'))),
    count('Зарезервировано в танке',D.reserved(s,'raw')+' л'),count('Ждем из цеха',plural(D.reserved(s,'boxes'))))+
  upgradeLink('cold',s.buildings.cold?'Увеличить холодильник':'Построить холодильник'),
  (cnt?btn('factory','В цех'):raw&&!D.rawQuote(s).why?btn('surplus','Продать молоко'):btn('buy','Закупки'))+
  mainBtn(cnt?'orders':raw?'factory':'farm',cnt?'Отгрузить':raw?'На розлив':'К стаду'))
}
function lotPage({lotId,confirm}){
 const l=s.lots.find(a=>a.id===lotId)
 if(!l)return warehouse()
 const raw=l.p<0
 return sheet('Паспорт партии','journal',hero(raw?'milk':'p'+l.p,'Партия № '+l.id,raw?'Молоко с фермы':article(l.p),raw?l.qty+' л':plural(l.qty))+
  lotRecipe(l)+card(count('Поступила','День '+l.day),count('Годна по','День '+l.end),count('Качество',quality(l.quality)),
   l.fat?count('Жирность сырья',num(l.fat)+'%'):'',count('Себестоимость',rub(l.cost)),count('За '+(raw?'литр':'ящик'),rub(l.cost/l.qty)))+
  (l.end===s.day?note('Сегодня последний день. Вечером спишем остаток на сумму до '+rub(l.cost)+'.','warn'):'')+
  (l.sources?.length?note('Откуда молоко · '+l.sources.map(safe).join(', ')):'')+
  (confirm?whyNote('Потеряем '+rub(l.cost)+'. Восстановить партию после списания нельзя.')+riskText(D.previewUse(s,'discard',[l.id]).risks):small('Сначала отгружаем подходящие партии с самым коротким сроком хранения.')),
  confirm?btn('cancelDiscard','Отмена')+mainBtn('discard:'+lotId,'Списать'):btn('askDiscard','Списать')+mainBtn(raw?'factory':'spot:'+l.p,raw?'В цех':'На рынок'))
}
const techTitles=['Вкус','Технология','Свежесть']
function techEffect(p,k){
 if(s.tech[p][k]>=3)return ['До 9 дополнительных баллов качества, максимум 100.','Базовые затраты на розлив ниже на 22,5%.','Хранится на 3 дня дольше.'][k]
 if(k!==0)return techDetails[k]
 const a=D.plan(s,p,1,false)
 const forecast=a.after<0?'':
  a.quality>=100?' На этом сырье уже 100 из 100. Прибавка пригодится при более низком качестве.':
  ' На этом сырье обычный ящик получит '+Math.min(100,a.quality+3)+' вместо '+a.quality+'.'
 return techDetails[0]+'.'+forecast
}
const techDetails=['До 3 дополнительных баллов качества, максимум 100','Базовые затраты снизятся на 7,5%.','Срок хранения вырастет на день.']
function labPage({p,track:tech}){
 const r=s.research
 p=p??r?.p??learnOrder.find(i=>!s.recipes.includes(i))??0
 const t=pr(p),unlocked=s.recipes.includes(p),k=!unlocked?-1:Math.max(0,tech??0)
 const a=D.project(s,p,k),ready=r&&r.ready<=s.day
 const title=r&&(r.track===-1?'Новый рецепт':techTitles[r.track])+' · '+(r?pr(r.p).name:'')
 const active=r?card(row('<b>'+title+'</b>',flag(ready?'Готово':'День '+r.ready)),
    track((s.day-r.start)/(r.ready-r.start)*100),ready?mainBtn('launch','Внедрить в производство'):small('Разработка займет еще '+days(r.ready-s.day))):''
 const canBuild=!s.buildings.lab||s.buildings.lab<t.lab||unlocked&&s.tech[p][k]>=s.buildings.lab&&s.buildings.lab<3
 const guided=D.junior(s)&&s.guide
 const showBuild=canBuild&&(!guided||!r&&!D.buildInfo(s,'lab').why)
 if(guided)view.labTip=ready?'juniorLaunch':showBuild?'juniorBuildLab':r?'juniorBack':'juniorLabs'
 const unlockedInfo=unlocked?tabs(techTitles.map((v,i)=>['tech:'+i,v]),'tech:'+k)+
   note(techEffect(p,k)+(a.capped?' Максимальный уровень.':' Уровень '+s.tech[p][k]+' из 3')):''
 return sheet('Лаборатория','lab',active+
  (!s.buildings.lab?tip(guided&&!showBuild?'Попробуем бесплатный опыт с Аней! Для выпуска по новому рецепту позже понадобится лаборатория.':'Здесь можно придумать десерт, усовершенствовать вкус и продлить свежесть. Начните со строительства лаборатории.'):'')+
  tastingDoor(p)+lessonHistory(p)+shelf(learnOrder,p,'lab',true)+hero('p'+p,t.brand,t.name,small(t.raw+' л на ящик · '+t.pack))+labInvitation(p)+
  (!unlocked&&t.prev>=0?line('p'+t.prev,'Основа · '+pr(t.prev).name,'Нужна лаборатория ур. '+t.lab,'lab:'+t.prev,flag(s.recipes.includes(t.prev)?'Готово':'Изучить')):'')+
  unlockedInfo+(r||a.capped?'':metrics(['Образец',a.litres+' л'],['Работа',days(a.days)],['Бюджет',rub(a.fee)])+whyNote(a.why)+
   (!a.why?small('После запуска останется '+(D.raw(s)-a.litres)+' л и '+rub(s.cash-a.fee)+'. Готово на '+(s.day+a.days)+'-й день.')+details('Смешать вкус',small('Тренировка бесплатна. До оплаты увидите оценку и срок.'),btn('mini:lab','Смешать вкус')):'')+
   (a.litres>D.raw(s)&&s.buildings.lab>=Math.max(1,t.lab)?milkReady()?link('watch','Молоко в пути'):D.unmilked(s).length&&!s.pasture?group(link('farm','К коровам'),link('buy:raw','Купить молоко')):link('buy:raw','Купить молоко'):''))+
  group(link('build:lab','Здание'),unlocked?link('factory:'+p,'В цех'):link('market:'+p,'Спрос')),
  ready?mainBtn('launch',kidAction('lab','Внедрить')):showBuild?mainBtn('build:lab',kidAction('lab',s.buildings.lab?'Улучшить лабораторию':'Построить')):
  r?mainBtn('close',kidAction('shed','К карте')):a.capped?mainBtn('workshop:'+p,kidAction('lab','Бесплатный опыт')):btn('easy:lab','Запустить за '+rub(a.fee),'quiet',!!a.why)+mainBtn('workshop:'+p,kidAction('lab','Опыт с Аней')),
  'Открыто '+s.recipes.length+' из '+D.products.length+' рецептов')
}
function feedAllowance(extra=0,price=0){
 if(s.pasture)return small('Соседи кормят все стадо, включая новых коров. Вы оставляете им удой.')
 const q=D.feedBudget(price?{...s,cash:s.cash-price}:s,extra)
 const rest=s.feed+q.incoming
 if(!q.missing&&!q.afterShift)return small((extra?'После покупки ':'Сегодня ')+'корма хватит. Нужно '+q.need+' кг, с доставкой есть '+rest+' кг.')
 const permit=!extra&&s.staff[3]&&q.budget>s.budget&&q.cost<=q.available&&q.taken&&!q.afterShift
 return card(row('<b>'+(extra?'После покупки коровы':'Корм на сегодня')+'</b>',flag('Нужно '+q.need+' кг')),
  small('В запасе '+s.feed+' кг, в пути '+q.incoming+' кг. Не хватает '+q.missing+' кг.'),
  q.taken?count(plural(q.taken,'упаковка','упаковки','упаковок')+' по 40 кг',rub(q.cost)):'',
  q.taken?small('Остаток лимита '+rub(q.remaining)+'. С учетом резерва можно потратить '+rub(q.available)+'.'):'',
  q.shortage?whyNote('У соседей не хватит еще '+q.shortage+' кг. Проверьте поле и склад.'):'',
  q.cost>q.available?whyNote('После резерва не хватает '+rub(q.cost-q.available)+'. Проверьте собственный урожай.'):
   q.cost>q.remaining?small('Для этой закупки дневной лимит нужен от '+rub(q.cost+s.today.autoSpent)+'.'):'',
  q.afterClose?whyNote('Заказанный сейчас корм привезут только завтра. Попросите соседей позаботиться о стаде.'):
   q.afterShift?whyNote('Доставка может прийти после смены. Покормите коров вручную до конца дня.'):'',
  permit?btn('feedLimit','Установить лимит '+rub(q.budget)):'',extra?'':link('field','Свое поле'))
}
function staffPage(){
 return sheet('Команда','journal',shiftDoor()+note('Помощники работают с 08:00 до 21:15. При позднем найме начнут завтра. Зарплата за начатую смену списывается вечером, даже если отпустить сотрудника пораньше.')+
 D.staff.map(a=>{
  const ready=s.buildings[a.building]>=a.level&&s.total.ship>=5,on=s.staff[a.id]
  return card(person(a.id,a.name,rub(a.wage)+' в день',ready?btn('staffing:'+a.id,on?s.today.startsTomorrow?.includes(a.id)?'Отменить':'Отдых':s.today.minutes>=795?'На завтра':'Нанять',on?'quiet':'primary'):icon('lock')),small(a.about),
  on&&s.today.startsTomorrow?.includes(a.id)?small('Выйдет завтра. Первая оплата вечером, день '+(s.day+1)+'.'):s.today.worked?.includes(a.id)?small('Заработок за сегодня уже учтен.'):'',
  !ready?link('build:'+a.building,D.buildings[a.building].name+' · Ур. '+a.level+' и 5 поставок'):on&&a.id===3?row(btn('budget:-500','−500'),'<b>'+rub(s.budget)+'</b>'+btn('budget:500','+500'))+small('Лимит закупок корма на день. Сегодня потрачено '+rub(s.today.autoSpent)+'.')+feedAllowance():ready&&a.id===3?feedAllowance():'')
 }).join('')+small('Технолог расходует сырье и оплачивает розлив. Водитель оплачивает рейсы. Эти расходы идут отдельно от лимита закупок.'),mainBtn('close','Готово'),'Сегодня '+rub(D.wages(s))+', завтра '+rub(D.sum(D.staff,a=>s.staff[a.id]?a.wage:0)))
}
