// Purchases, bids and deliveries use the same read-only quotes that the simulation settles.
const stores=i=>D.shops[i]
const orderFor=id=>s.orders.find(o=>o.id===id)
const getTab=(id,a)=>tabs(a.map(k=>[k[0],k[1]]),id)
const markets=tab=>tabs([['market','Цены'],['spot','Опт'],['fair','Ярмарка'],['buy','Закупки']].map(([id,title])=>{
 const keep=id!=='buy'&&view.p!==undefined&&(id==='market'||s.recipes.includes(view.p))
 return [id+(id!==tab&&keep?':'+view.p:''),title]
}),tab)
const outlets=tab=>getTab(tab,[['orders','Заказы'],['negotiate','Торг'],['contract','Договор'],['planner','План']])
const supplierLabels={feed:'Корм',raw:'Молоко',pack:'Тара',starter:'Закваска',fruit:'Фрукты'}
function supplies({kind='feed',n=1,vendor}){
 const m=D.materials[kind],available=D.sellers.filter(b=>b.kinds.includes(kind))
 const v=available.find(b=>b.id===vendor)||available[0]
 const allocation=D.supply(s,v.id,kind)
 const a=D.buyInfo(s,v.id,kind,n)
 const stock=kind==='feed'?s.feed:kind==='raw'?D.raw(s):s.supplies[kind].qty
 const options=available.map(b=>{
  const q=D.buyInfo(s,b.id,kind,Math.min(n,b.max))
  const left=D.supply(s,b.id,kind).left*m.step
  return btn('vendor:'+b.id,'<span class="flex"><b>'+b.name+'</b>'+small((b.lead?dayText(q.day):'Через 15 мин')+(['raw','feed'].includes(kind)?' · Качество '+b.quality:'')+(left?' · Осталось '+left+' '+m.unit:' · Распродано'))+'</span><b>'+rub(q.unit)+'</b>','rate '+(v.id===b.id?'selected':''))
 }).join('')
 return sheet('Поставщики','cargo',markets('buy')+
  '<div class="supplyKinds">'+Object.entries(supplierLabels).map(([k,title])=>btn('buy:'+k,img(D.materials[k].pic,'')+small(title),'pick '+(k===kind?'chosen':''))).join('')+'</div>'+
  row('<b>'+m.name+' · за '+m.unit+'</b>',small('Есть '+stock+' · В пути '+D.reserved(s,kind)))+
  options+small(v.about+' '+(v.risk?'Риск опоздания на день — '+num(v.risk*100)+'%.':'Срок гарантирован.'))+
  card(row('<b>Партия по '+m.step+' '+m.unit+'</b>',picker(n,allocation.max,'шт.')),
   count('Привезут',a.qty+' '+m.unit),count('Скидка',num(a.discount*100)+'%'),a.rush?count('Доплата за срочность',plusPct(a.rush)):'',count('Итого',rub(a.cost)),whyNote(a.why))+
  (kind==='feed'?small('Среднее качество запаса · '+num(s.feedGrade??92)+'. Каждые 10 пунктов меняют удой на 3%.'):'')+
  details('Как сэкономить',small('Объём на продажу обновляется по утрам. У постоянных клиентов бывает до двух дополнительных партий.'),kind==='raw'&&s.day>=6?small('У соседей после первых 40 л доплата 8% на оставшиеся литры. В жару и сильный снег ещё 5% на весь срочный заказ. Заказать с доставкой на завтра дешевле.'):'',small('За каждые три дня с покупками у одного поставщика получаете скидку 2% со следующего утра. От пяти партий за раз ещё −4%. Общая скидка до 14%.'),
    m.credit?small('Каждый комплект уменьшает плату цеху за ящик на '+rub(m.credit)+'.'):'')+
  (s.inbound.length||s.jobs.length?link('logistics','Ближайшие поставки'):''),
  mainBtn('purchaseSupply','Заказать · '+rub(a.cost),!!a.why),cashCaption())
}
function formatOrder(o){
 const a=D.shipInfo(s,o),b=stores(o.store)
 return line('p'+o.p,b.name+' · '+plural(o.q),(o.trial?'На пробу · ':o.shelf?'Витрина · ':'')+pr(o.p).name+' · '+dayText(o.until)+(o.accepted?' · Обязательный':'')+(a.why?' · '+(a.short?'Нужно '+a.short+' ящ.':a.why):' · Можно везти'),
 'order:'+o.id,flag(rub(a.value),o.accepted?'yellow':a.why?'subtle':''))
}
function orders(){
 const orders=s.orders.slice().sort((a,b)=>Number(b.accepted)-Number(a.accepted)||a.until-b.until)
 const inTransit=s.jobs.filter(j=>j.type==='order'||j.type==='sale')
 return sheet('Заказы магазинов','list',(s.total.ship?outlets('orders'):'')+
  (isFirst()&&s.guide?strip('shop')+tip('В магазине «У дома» ждут ящик молока. Для первого рейса можно взять машину кооператива.'):
  !orders.length?note('Все заказы разобрали. Покупатели на рынке тоже будут рады вашей продукции.'):'')+
  tourDoor()+(s.league?displayDoor():'')+orders.map(formatOrder).join('')+
  (s.total.deals>=3?customerDoor():'')+
  (inTransit.length?line('truck','В пути · '+inTransit.length,'Ближайшая доставка в '+eta(inTransit[0].end),'logistics',flag('Рейсы')):'')+
  (s.today.done.length?details('Доставлено сегодня · '+s.today.done.length,...s.today.done.map(o=>line('p'+o.p,stores(o.store).name,plural(o.q),null,priceText(o.net)))):'')+
  (s.total.ship?details('Магазины и условия',...D.shops.map(b=>line('',b.name,b.about+' '+(b.standard?'Качество от '+b.standard+'. ':'')+(b.lag?'Оплата через '+days(b.lag)+'.':'Платит сразу.'),'',flag(s.rep>=b.rep?'Открыто':b.rep+' реп.')))):''),
  isFirst()?orders.length?mainBtn('order:'+orders[0].id,'Открыть заказ'):mainBtn('watch','Наблюдать'):
    btn('logistics','Рейсы')+mainBtn('market','На рынок'),s.total.ship?'Репутация '+s.rep+' / 100':'Первая поставка')
}
const transport={pool:'Сборный',hire:'Наёмный',own:'Свой'}
function orderPage({orderId,mode,route}){
 const o=orderFor(orderId)
 if(!o)return orders()
 const a=D.shipInfo(s,o,mode,route),b={...stores(o.store),standard:D.standard(o)},d=D.stock(s,o.p,b.standard),need=a.short>0,soon=boxReady(o.p)
 const flags=Object.keys(transport).filter(m=>m==='hire'||m==='own'&&s.buildings.garage||m==='pool'&&o.store<2&&o.q<=3)
 const road=Object.entries(D.paths).map(([k,[name,desc]])=>{
   const z=D.shipInfo(s,o,a.mode,k)
   return btn('route:'+k,'<b>'+name+'</b>'+small(rub(z.freight))+small(z.minutes+' мин')+(z.loss?small('−'+z.loss+' кач.'):z.protectedTrip&&s.day>=7?small('Охлаждение'):''),'pick '+(k===a.route?'chosen':''))}).join('')
 const load=s.today.load[o.id],drive=s.today.drive[o.id]
 const choices=o.trial?note('Добрая лавка бесплатно заберёт пробный ящик за 21 минуту. Отзывы о новинке поднимут спрос.'):(flags.length>1?tabs(flags.map(k=>['mode:'+k,transport[k]]),'mode:'+a.mode):small(transport[a.mode]+' рейс'))+
  '<div class="tri">'+road+'</div>'+small(D.paths[a.route][1])+
  (a.loss?note('В жару по дороге потеряем '+a.loss+' п. качества. В магазин приедет партия с оценкой '+a.quality+'. На шоссе есть охлаждение.','warn'):'')+
  (load===undefined||!drive?group(load===undefined?btn('mini:load:'+o.id,'Погрузка'):flag('Погрузка '+load+'%'),drive?flag('Вождение '+drive.score+'%'):btn('mini:drive:'+o.id,'За руль')):'')+
  (drive?small('Скидка за вождение '+(drive.route===a.route?'учтена':'доступна на маршруте «'+D.paths[drive.route][0]+'»')+'.'):isFirst()&&s.guide?small('На погрузке и за рулём можно снизить цену рейса. Подтвердите отправку, когда будете готовы.'):'')+
  card(count('Заказ',rub(a.value)),count('Рейс до '+eta(a.end),'−'+rub(a.freight)),count('Прибыль с учётом товара',priceText(a.net)),
   small(a.lag?'Покупатель оплатит на '+(a.arrival+a.lag)+'-й день.':'Деньги поступят по прибытии.'))+whyNote(a.why)
 return sheet(b.name,'truck',line('p'+o.p,article(o.p),plural(o.q)+' по '+rub(o.unit)+' · '+b.km+' км','',flag(rub(a.value)))+
  row('<b>'+dayText(o.until)+' до 22:00</b>',flag(o.accepted?'Обязательный':'Свободный',o.accepted?'yellow':'subtle'))+
  (o.shelf?flag('Витрина · качество от '+D.standard(o),'yellow'):'')+
  (need?card(count('Готово',Math.min(o.q,d)+' из '+o.q),track(d/o.q*100),whyNote(a.why+(b.standard?' · Качество от '+b.standard:'')),
   soon?jobLink():small('Для недостающих ящиков нужно '+pr(o.p).raw*a.short+' л. В танке '+D.raw(s)+' л.')):
   choices)+
  (need&&!isFirst()?routeDoor(o):'')+
  (s.total.deals>=3?customerSlip(o):'')+
  (o.accepted?small('За срыв поставки удержат '+rub(D.penalty(o))+' и 6 пунктов репутации.'):
   !isFirst()?details('Закрепить за собой',small('Можете везти заказ и без обещания. Принятые заказы остаются в списке до срока. За отказ после принятия удержат '+rub(D.penalty(o))+' и 6 пунктов репутации.'),btn('accept:'+o.id,'Принять обязательство')):''),
  need?mainBtn(soon?'watch':'cookFor:'+o.id,soon?'К партии':'Произвести · '+a.short+' ящ.'):
   mainBtn('ship:'+o.id,o.trial?'Передать на пробу':'Отправить · '+rub(a.freight),!!a.why),b.standard?'Качество от '+b.standard:b.about)
}
function logistics(){
 const jobs=activeJobs()
 const body=jobs.map(j=>{
  const pct=D.clamp(100*(D.now(s)-j.start)/(j.end-j.start),0,100)
  const pending=j.start>D.now(s)
  const description=pending?'В очереди · с '+eta(j.start):!j.type?'Бригада на участке':j.type==='make'?'Цех работает':j.mode?transport[j.mode]||'Самовывоз':'В пути'
  return card(line(j.pic||'truck',safe(j.title),description,'',flag(eta(j.end))),track(pct),
   !pending?j.type&&j.type!=='make'?row(link('watch:'+j.id,'На карте'),btn('seeRide:'+j.id,'Ехать вместе')):link((j.type==='make'?'seeLine:':'watch:')+j.id,!j.type?'Смотреть стройку':'К линии розлива'):'')
 }).join('')
 return sheet('Поставки','truck',roadView()+tourDoor(true)+
  (body||note('Всё доставлено. Следующий рейс можно отправить из списка заказов.'))+
  (s.inbound.length?'<h3>Ждём от поставщиков</h3>'+s.inbound.map(a=>line(D.materials[a.kind].pic,D.sellers[a.i].name,D.materials[a.kind].name+' · '+a.qty+' '+D.materials[a.kind].unit,'',flag(dayText(a.day)))).join(''):'')+
  line('van',s.buildings.garage?'Автопарк · '+s.buildings.garage+' маш.':'Построить гараж',s.buildings.garage?'Осталось '+(D.trips(s)-s.today.used)+' рейсов · до '+plural(D.seats(s)):'Перевозите товары самостоятельно','garage')+
  line('journal','Журнал','Все события дня','journal'),
  btn('orders','Заказы')+(jobs.length?mainBtn('fast','До прибытия'):mainBtn('close','На карту')))
}
function garage(){
 if(!s.buildings.garage)return buildPage({key:'garage'})
 return sheet('Автопарк','van',strip('road')+metrics(['Машины',s.buildings.garage],['За рейс',plural(D.seats(s))],['Рейсы',s.today.used+' / '+D.trips(s)])+
  tourDoor(true)+jobLink()+line('truck','Все поставки','Что откуда едет и когда прибудет','logistics')+
  line('journal','Нанять водителя','Кирилл развезёт принятые заказы','staff')+
  link('build:garage','Улучшить гараж'),mainBtn('orders','Выбрать заказ'))
}
function moveTitle(m){
 const [x,k,n]=m.params
 switch(m.action){
 case 'milk':return x?'Подоить · '+cowName(D.cow(s,x)):'Подоить стадо'
 case 'harvest':return 'Заготовить сено'
 case 'produce':return pr(x).name+' · '+plural(k)+(n?' · отборное':'')
 case 'buy':return 'Купить · '+n*D.materials[k].step+' '+D.materials[k].unit+' '+(k==='raw'?'молока':'корма')
 case 'departTour':return 'Один рейс · '+x.length+' магазина · '+D.paths[k][0]
 case 'ship':return transport[k]+' рейс · '+D.paths[n][0]
 case 'fast':return 'Дождаться · '+eta(m.end)
 }
}
function planner({allowBuy=false}){
 const plan=Routes.suggest(s,allowBuy),list=plan.orders
 const other=s.orders.filter(o=>!list.some(x=>x.o.id===o.id||x.other.some(d=>d.id===o.id)))
 const empty=!s.orders.length?'Все заявки разобрали. Следующие придут утром.':!allowBuy?'Проверьте вариант с закупками или продайте небольшую партию на рынке.':'Сейчас выполнить заявки с прибылью не получится. Можно изменить план или подождать.'
 const pending=s.jobs.length&&s.staff.some(Boolean)
 return sheet('План поставок','map',outlets('planner')+
  tabs([['allow:0','Свои запасы'],['allow:1','С закупками']],'allow:'+Number(allowBuy))+
  (list.length?card(row('<b>Прогноз дня</b>',priceText(plan.profit)),small('Изменение прибыли '+signed(plan.delta)+' · денег в кассе '+signed(plan.cash)),track(100*(s.orders.length-plan.open.length)/Math.max(1,s.orders.length))):
   tip(pending?'Сейчас у команды есть работа. '+empty:empty))+
  list.map(({o,info,moves,other},i)=>card(line('p'+o.p,(i+1)+'. '+stores(o.store).name,plural(o.q)+' · '+pr(o.p).name,'order:'+o.id,priceText(info.net)),small(moves.filter(m=>m.action!=='fast').map(moveTitle).join(' → ')||'Поручено команде'),otherRoutes(other))).join('')+
  (plan.open.length?whyNote('Невыполненные обещания · '+plan.open.map(o=>stores(o.store).name).join(', ')):'')+
  (other.length?details('За пределами плана · '+other.length,...other.map(o=>{
   const a=Routes.attempt(s,o.id,allowBuy)
   return line('p'+o.p,stores(o.store).name,a.why||'Другой вариант выгоднее или срочнее','order:'+o.id)
  })):'')+
  (list.length?small('Учитываем сегодняшнюю очередь и работу команды. Перед запуском покажем расходы и время.'):pending?link('fast','До ближайшего события'):''),
  list.length?btn('nextMove:'+Number(allowBuy),'Первый шаг')+mainBtn('reviewPlan:'+Number(allowBuy),'Проверить план'):
   !allowBuy&&s.orders.length?mainBtn('allow:1','Проверить закупки'):mainBtn('market','На рынок'))
}

function priceChart(p){
 const q=D.quote(s,p),pairs=s.history.filter(y=>Number.isFinite(y.quotes[p])).slice(0,13).reverse().map(a=>[a.day,a.quotes[p]]).concat([[s.day,q]])
 if(pairs.length<2)return small('Завтра здесь появится график цен.')
 const vals=pairs.map(a=>a[1]),lo=Math.min(...vals),hi=Math.max(...vals),h=Math.max(60,hi-lo)
 const points=pairs.map((a,i)=>[8+i*344/(pairs.length-1),79-65*(a[1]-lo)/h])
 const labels=points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="3.6" fill="#fffefa" stroke="#258058" stroke-width="2.5"><title>День ${pairs[i][0]} · ${rub(pairs[i][1])}</title></circle>`)
 return `<div class="priceChart" role="img" aria-label="Цены по дням от ${rub(lo)} до ${rub(hi)}"><svg viewBox="0 0 360 90" preserveAspectRatio="none"><defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="#74c88b" stop-opacity=".52"/><stop offset="1" stop-color="#abde89" stop-opacity=".02"/></linearGradient></defs><path d="M8 88 L${points.join(' ')} L352 88Z" fill="url(#fade)"/><polyline fill="none" stroke="#258058" stroke-width="3.25" stroke-linejoin="round" points="${points.join(' ')}"/>${labels.join('')}</svg>${row(small('День '+pairs[0][0]+' · '+rub(vals[0])),small('Сегодня · '+rub(q)))}</div>`
}
function market({p=0}){
 const t=pr(p),m=s.market[p],a=D.outlook(s,p),quote=D.quote(s,p),prev=s.history[0]?.quotes[p],d=D.demand(s,p)
 const index=d>1.08?'Высокий':d<.93?'Низкий':'Обычный'
 const impact=a.impact?'Оптовые продажи снизят индекс на '+num(a.impact*100)+'%.':''
 const rivals=s.rivals.map(r=>{
  const b=D.rivals[r.id]
  const story=s.story?.id===24+r.id?['Распродажа молока','Линия на ремонте','Усиленная заявка на торгах','Акция на фруктовые продукты'][r.id]:''
  return card(person(4+r.id,b.name,b.about,D.active(s)?flag(rub(Math.round(r.rates[p]*quote))):''),story?flag(story,'yellow'):'',D.active(s)?metrics(['В продаже',plural(r.stock[p])],['Качество',r.quality],['Надёжность',r.reliability]):'')
 }).join('')
 return sheet('Рынок долины','market',markets('market')+
  shelf(learnOrder,p,'market',true)+line('p'+p,article(p),'Цена за ящик · '+t.pack,'',flag(rub(quote)))+
  card(row('<b>Спрос · '+index+'</b>',prev?priceText(quote-prev):small('Первая цена')),priceChart(p),
    count('Завтра около',rub(a.mid)),small('Ориентир от '+rub(a.low)+' до '+rub(a.high)+'. '+impact))+
  metrics(['Ждут',plural(D.compete(s,p).buyers)],['На полках',m.shelf+' ящ.'],['Верность',Math.round(m.loyal*100)+'%'])+
  (D.active(s)?line('trophy','Доля рынка','Вчера и за неделю · все поставщики','competition:'+p,s.trading?.length?flag('Вчера · '+D.marketResults(s,p,1).shares[0]+'%'):''):'')+cupLink()+
  (s.total.deals>=3?customerDoor():'')+
  details('Откуда берётся цена',small('Дефицит и лояльность покупателей поддерживают спрос. Если у магазинов остаётся товар, цена стремится вниз. Учитываем сезон, температуру, события и запасы других ферм. Точную цену на завтра узнаем утром.'),
  count('Отгрузили за вчера',plural(m.lastSold)),count('Продажи соседей',plural(m.rivalSales)))+
  (D.active(s)?'<h3>Конкуренты</h3>':note('С 7-го дня после трёх поставок в торги вступят другие хозяйства.'))+
  (D.active(s)?rivals:details('Познакомиться с соседями',rivals)),
  btn('orders','Заявки')+mainBtn(s.recipes.includes(p)?'spot:'+p:'lab:'+p,s.recipes.includes(p)?'На торги':'Изучить рецепт'))
}
function spotEstimate(p,markup){
 const a=D.spotInfo(s,p,markup)
 return metrics(['За ящик',rub(a.unit)],['Возьмут',plural(a.n)],['Прибыль',signed(a.net)])+
  (a.left?small('Если больше не продавать, вечером спишем '+plural(a.left)+' на '+rub(a.waste)+'.'):'')+
  small('Спрос при этой цене · '+plural(a.demandQty)+'. Оплата в '+eta(a.end)+'.'+(a.n?' Давление на завтрашнюю цену −'+num(Math.min(19,a.n*1.8))+'%.':''))+whyNote(a.why)
}
function spot({p=0,markup=0}){
 const a=D.spotInfo(s,p,markup)
 return sheet('Оптовый рынок','market',markets('spot')+recipeList(p,'spot')+
  line('p'+p,article(p),'На складе '+plural(D.stock(s,p)),'',flag(rub(D.quote(s,p))))+
  card(spotChart(p,markup),row('<label for="markup">Ваша наценка</label>','<b id="markupText">'+plusPct(markup/100)+'</b>'),
  `<input type="range" min="-25" max="25" step="1" value="${markup}" id="markup" aria-label="Наценка">`,
  row(small('−25%'),small('0%')+small('+25%')),
  '<div id="estimate">'+spotEstimate(p,markup)+'</div>')+
  small('Оптовики заберут один лот каждого продукта в день. Можно снизить цену, чтобы освободить склад или догнать соперника.')+
  link('market:'+p,'Посмотреть прогноз'),
  D.stock(s,p)?mainBtn('sellSpot','Продать · '+rub(a.value),!!a.why):mainBtn('factory:'+p,'В цех'))
}
function fair({p=0,n=1}){
 const a=D.fairInfo(s,p,n)
 return sheet('Ярмарка','market',markets('fair')+strip('fair')+recipeList(p,'fair')+
  line('p'+p,article(p),'Качество от 95 · есть '+plural(a.stockQty),'',flag(rub(a.unit)))+
  card(row('<b>На продажу</b>',picker(n,Math.max(1,Math.min(a.max,a.stockQty)))),count('Готовы купить',plural(a.max)),count('За место',rub(a.fee)),!a.why?count('Прибыль',priceText(a.net)):whyNote(a.why))+
  small('Свою лавку можно открыть один раз в день. Вечером на площади больше покупателей, но в дождь люди расходятся.'),
  btn('factory:'+p,'В цех')+mainBtn('stall','Продать · '+rub(a.value),!!a.why))
}
function contractPage({p=0}){
 const a=s.contract||D.tender(s,p),b=stores(a.store)
 return sheet('Договор на три дня','journal',outlets('contract')+
  (!s.contract?recipeList(p,'contract'):'')+
  (s.league&&!s.contract?row(small('В кубок пойдёт · '+pr(s.league.p).name),p===s.league.p?flag('Продукт недели','yellow'):link('contract:'+s.league.p,'Выбрать')):'')+
  hero('p'+a.p,b.name,article(a.p),'Ежедневно '+plural(a.q)+' по '+rub(a.unit))+
  card(count('Срок','Дни '+a.start+'–'+a.end),count('Итого за три дня',rub(a.unit*a.q*3)),count('При пропуске',rub(D.penalty(a))+' за день'),small(b.about+' '+(b.standard?'Качество от '+b.standard+'. ':'')+(b.lag?'Оплата через '+days(b.lag)+'.':'Расчёт при доставке.')))+
  (s.total.ship>=3?capacityDiary(s.contract?null:a):'')+
  (s.contract?note('Цена зафиксирована. В каждый из трёх дней заявка появится в обязательных заказах.'):tip('Зарезервируйте выпуск для магазина. Договор гарантирует цену и объём, даже если завтра спрос упадёт. За доставку платите вы.'))+
  (s.total.ship<3?whyNote('Договоры откроются после трёх поставок.'):''),
  s.contract?mainBtn('orders','К заказам'):mainBtn('sign','Подписать · '+pr(p).name,s.total.ship<3))
}
function negotiate({p=0}){
 const result=s.today.bid,a=D.bidInfo(s,p),b=stores(result?.store??a.store)
 const ok=s.total.ship>=2
 return sheet('Переговоры','market',outlets('negotiate')+
  (result?hero('journal',b.name,result.won?'Сделка заключена':!result.qty?'Без сделки':'Заказ у соседей',result.won?plural(result.qty)+' по '+rub(result.unit):!result.qty?'Новые торги завтра.':'Победили «'+D.rivals[result.rival].name+'».'):
   recipeList(p,'negotiate')+strip('shop')+line('p'+p,b.name,article(p),'',flag('До '+plural(a.q)))+
   card(count('Предложение за ящик',rub(a.price)),small(b.about+' Если договоритесь, отгрузите до конца завтрашнего дня. За срыв удержат 12% стоимости заказа и 6 репутации.'))+
   (!ok?whyNote('Торг откроется после двух поставок.'):tip('Сделайте встречное предложение или возьмите весь объём по исходной цене. Торгуемся один раз в день. При победе заказ сразу становится обязательным.'))),
  result?mainBtn('orders','К заказам'):btn('easy:trade','Взять по цене','quiet',!ok)+mainBtn('mini:trade','Торговаться',!ok))
}

function competition({p=0,span=7,all=false}){
 const result=D.marketResults(s,all?null:p,span)
 const series=(s.trading||[]).slice(0,span).reverse()
 const farms=[{name:safe(s.name),color:'#168455'},...D.rivals]
 const badges=result.totals.map((n,i)=>({i,n,percent:result.shares[i]})).sort((a,b)=>b.n-a.n)
 const leaderboard=badges.map(({i,n,percent})=>{
  const f=farms[i]
  const portrait=i?cameo(3+i):img('barn','cameo')
  return `<div class="share-line${i?'':' yours'}">${portrait}<div class="flex"><div class="row"><b>${f.name}</b><b>${percent}%</b></div>
   <div class="share-track"><i style="background:${f.color};width:${percent}%"></i></div>${small((i?'':'Ваша ферма · ')+plural(n))}</div></div>`
 }).join('')
 const volumes=series.map(r=>{
  const q=r.sales.reduce((y,row,k)=>all||k===p?y.map((v,j)=>v+row[j]):y,[0,0,0,0,0])
  return {day:r.day,q,total:D.sum(q,n=>n)}
 })
 const chart=volumes.map(({day,q,total})=>{
  const bars=q.map((n,i)=>`<i style="background:${farms[i].color};height:${100*n/Math.max(1,total)}%"></i>`).join('')
  return `<div class="share-day" aria-label="День ${day}. Вы продали ${plural(q[0])} из ${total}"><small>${total?D.sharesFor(q)[0]+'%':'—'}</small><div>${bars}</div><small>${day}</small></div>`
 }).join('')
 const scope=all?'Весь ассортимент':article(p)
 const text=!result.volume?'Продаж за этот период ещё нет.':result.leader===0?'Ваша ферма среди лидеров. Следите за запасами в магазинах, чтобы лишние поставки не сбили цену.':
  'Больше всего продали «'+farms[result.leader].name+'». '+(result.leader===1?'Попробуйте выиграть объём на оптовом рынке, снизив наценку.':result.leader===2?'Отбирайте качественное сырьё и выходите на ярмарку вечером.':result.leader===3?'Подпишите договор, чтобы закрепить спрос на три дня.':'Узнайте в лаборатории, какой фруктовый десерт можно выпустить.')
 return sheet('Доля рынка','trophy',
  tabs([['salesAll:0','Продукт'],['salesAll:1','Весь рынок']],'salesAll:'+Number(all))+
  (!all?shelf(learnOrder,p,'competition',true):'')+
  row('<b>'+scope+'</b>',flag(plural(result.volume)))+
  tabs([['salesDays:1','Вчера'],['salesDays:7','Неделя']],'salesDays:'+span)+
  (result.days?(series.length>1?card(row('<b>Ваша доля по дням</b>',flag(result.shares[0]+'%')),'<div class="share-history">'+chart+'</div>'):'')+
  card(leaderboard)+tip(text)+
  small('Считаем проданные ящики за '+days(result.days)+'. У каждой фермы свой цвет. Сумма долей округлена до 100%.'):
  tip('Первый отчёт появится утром после торгов с соседями. Конкуренты выходят на рынок с седьмого дня после трёх поставок.')),
  btn('market:'+p,'К ценам')+mainBtn(s.recipes.includes(p)?'spot:'+p:'lab:'+p,s.recipes.includes(p)?'На торги':'К рецепту'))
}
