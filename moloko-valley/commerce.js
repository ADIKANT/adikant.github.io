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
  return btn('vendor:'+b.id,'<span class="flex"><b>'+b.name+'</b>'+small((b.lead?dayText(q.day):'Через 15 мин')+(kind==='feed'?', '+hayName(b.quality).toLowerCase():kind==='raw'?', качество '+b.quality:'')+(left?'. Осталось '+left+' '+m.unit:'. Распродано'))+'</span><b>'+rub(q.unit)+'</b>','rate '+(v.id===b.id?'selected':''))
 }).join('')
 return sheet('Поставщики','cargo',markets('buy')+
  '<div class="supplyKinds">'+Object.entries(supplierLabels).map(([k,title])=>btn('buy:'+k,img(D.materials[k].pic,'')+small(title),'pick '+(k===kind?'chosen':''))).join('')+'</div>'+
  row('<b>'+m.name+' за '+m.unit+'</b>',small('Есть '+stock+', в пути '+D.reserved(s,kind)))+
  options+small(v.about+' '+(v.risk?'Вероятность задержки на день '+num(v.risk*100)+'%.':'Срок гарантирован.'))+
  card(row('<b>Партия по '+m.step+' '+m.unit+'</b>',picker(n,allocation.max,'шт.')),
   count('Привезут',a.qty+' '+m.unit),count('Скидка',num(a.discount*100)+'%'),a.rush?count('Доплата за срочность',plusPct(a.rush)):'',count('Итого',rub(a.cost)),whyNote(a.why))+
  (kind==='feed'?small((s.feed?'В запасе '+hayName(s.feedGrade??92).toLowerCase()+'. ':'')+(a.why?'':forageExplanation(a.qty,a.quality,!v.lead&&s.today.minutes+15<840,15))):'')+
  details('Как сэкономить',small('Объем на продажу обновляется по утрам. У постоянных клиентов бывает до двух дополнительных партий.'),kind==='raw'&&s.day>=6?small('У соседей после первых 40 л доплата 8% на оставшиеся литры. В жару и сильный снег еще 5% на весь срочный заказ. Заказать с доставкой на завтра дешевле.'):'',small('За каждые три дня с покупками у одного поставщика получаете скидку 2% со следующего утра. От пяти партий за раз еще −4%. Общая скидка до 14%.'),
    m.credit?small('Каждый комплект уменьшает плату цеху за ящик на '+rub(m.credit)+'.'):'')+
  (s.inbound.length||s.jobs.length?link('logistics','Ближайшие поставки'):''),
  mainBtn('purchaseSupply',kidAction('ride','Заказать за '+rub(a.cost)),!!a.why),cashCaption())
}
function formatOrder(o){
 const a=D.delivery(s,o),b=stores(o.store),c=D.cover(s,o)
 const where=c.missing?'Нужно '+c.missing+' ящ.':c.at?'В работе до '+eta(c.at):a.why||'Можно везти'
 return line('p'+o.p,b.name+', '+plural(o.q),(o.festival?'Показ до '+formatTime(D.festivals[o.festival].by)+'. ':s.focusOrder===o.id?'Мой заказ. ':o.trial?'На пробу. ':o.shelf?'Витрина. ':o.personal?'Личное приглашение. ':o.special?'Цель сезона. ':'')+pr(o.p).name+', '+dayText(o.until)+(o.accepted?', Обязательный':'')+', '+where,
 'order:'+o.id,flag(rub(a.value),o.accepted?'yellow':a.why?'subtle':''))
}
function closedShelves(p=null){
 if(!D.active(s))return ''
 const paused=[]
 for(const shop of D.shops){
  if(shop.rep>s.rep)continue
  for(const i of p===null?s.recipes:[p]){
   const x=D.replenishment(s,shop.id,i)
   if(x.room||s.orders.some(o=>o.p===i&&o.store===shop.id&&!o.accepted))continue
   paused.push(line('p'+i,shop.name+', '+pr(i).name,'На полке еще '+plural(x.left)+'. '+(x.shared?'Часть мест заняла ферма "'+D.rivals[x.foe].name+'". ':'' )+'Завтра проверим спрос снова.','spot:'+i,flag('На рынок','yellow')))
  }
 }
 if(!paused.length)return ''
 return details('Пока не закупают, '+paused.length,small('У магазина хватает запасов. Действующие договоры сохраняются. Можно продать ящики на рынке.'),...paused)
}
function breakfastCard(state=s){
 const a=D.breakfastOffer(state)
 if(!a)return ''
 const p=pr(a.p).name,shop='Кафе отеля "Берег"',pic='p'+a.p
 const batch=p+', '+plural(a.q)
 if(state.day<a.date)return line(pic,shop,a.retry?'Завтра хватит и одного ящика. Успеете к завтраку?':'Завтра хотим поставить на витрину ваш продукт. '+batch+'. Ждем до 12:00.')
 if(a.done){
  if(a.early)return line(pic,shop,state.day===a.date?'Успели к завтраку! '+p+' теперь на витрине.':'Гости попросили добавки. На витрине оставили карточку вашей фермы. '+p+'.')
  return line(pic,shop,'Спасибо! К завтраку не успели, подали ваш продукт к полднику.')
 }
 if(state.day>a.date)return ''
 if(a.id&&!a.order)return line(pic,shop,batch+'. Ждем машину.')
 const wholesale=state.today.spot.includes(a.p)&&!a.retry
 if(!a.order&&!a.canOpen)return wholesale?line(pic,shop,'Сегодня партия ушла на опт. Завтра нам хватит одного ящика.'):state.today.minutes<240?line(pic,shop,'Для заявки освободите место в списке заказов до 12:00.'):''
 return line(pic,shop,batch+'. '+(state.today.minutes<240?'До 12:00 успеем поставить на витрину.':'Завтрак закончился. До вечера примем по обычной цене.')+(a.order?'':' За просмотр и пропуск платить не нужно.'),
  a.order?'order:'+a.id:'hotelOffer',flag(a.order?'К заказу':'Открыть заказ'))
}
function orders(){
 const orders=s.orders.slice().sort((a,b)=>Number(b.accepted)-Number(a.accepted)||a.until-b.until)
 const inTransit=s.jobs.filter(j=>j.type==='order'||j.type==='sale')
 const urgent=orders.filter(o=>o.accepted)
 const available=orders.filter(o=>!o.accepted)
 const promise=urgent[0]
 const active=promise?s.focusOrder&&urgent.find(o=>o.id===s.focusOrder&&o.until===promise.until)||promise:null
 const head=urgent.length?'<section class="commitments"><h3>Обязательные, '+urgent.length+'</h3>'+urgent.map(formatOrder).join('')+'</section>':''
 return sheet('Заказы магазинов','list',(s.total.ship?outlets('orders'):'')+
  (isFirst()&&s.guide?strip('shop')+tip('В магазине "У дома" ждут ящик молока. Для первого рейса можно взять машину кооператива.'):
  !orders.length?note('Все заказы разобрали. Покупатели на рынке тоже будут рады вашей продукции.'):'')+
  head+breakfastCard()+inviteDoor()+tourDoor()+(s.league?displayDoor():'')+
  (promise&&available.length?'<h3>Свободные заказы</h3>':'')+available.map(formatOrder).join('')+closedShelves()+
  (s.total.deals>=3?customerDoor():'')+
  (inTransit.length?line('truck','В пути '+inTransit.length,'Ближайшая доставка в '+eta(inTransit[0].end),'logistics',flag('Рейсы')):'')+
  (s.today.done.length?details('Доставлено сегодня, '+s.today.done.length,...s.today.done.map(o=>line('p'+o.p,stores(o.store).name,plural(o.q),receiptAction(o.id),priceText(o.net)))):'')+
  (s.total.ship?details('Магазины и условия',...D.shops.map(b=>line('',b.name,b.about+' '+(b.standard?'Качество от '+b.standard+'. ':'')+(b.lag?'Оплата через '+days(b.lag)+'.':'Платит сразу.'),'',flag(s.rep>=b.rep?'Открыто':b.rep+' реп.')))):''),
  isFirst()?orders.length?mainBtn('order:'+orders[0].id,'Открыть заказ'):mainBtn('watch','Наблюдать'):
    btn('logistics','Рейсы')+(active?btn('market','Рынок')+mainBtn('order:'+active.id,kidAction('shop','К заказу')):mainBtn('market','На рынок')),s.total.ship?'Репутация '+s.rep+' / 100':'Первая поставка')
}
const transport={pool:'Сборный',hire:'Наемный',own:'Свой'}
function roadPic(k,bad){
 const dirt=k==='short',fast=k==='fast'
 return '<svg class="road-pic" viewBox="0 0 104 48" aria-hidden="true">'+
  '<rect width="104" height="48" fill="'+(bad?'#b5c9d2':'#b8e4f6')+'"/><path fill="#88b15f" d="M0 23Q19 5 46 18Q74 3 104 18V48H0Z"/><path fill="#bad86c" d="M0 27Q20 15 67 28T104 24V48H0Z"/>'+
  (dirt?'<path fill="none" stroke="'+(bad?'#9d7750':'#dca96b')+'" stroke-width="17" d="M14 54Q18 38 53 35T60 15"/><path fill="none" stroke="'+(bad?'#bb9067':'#ffe3ab')+'" stroke-width="10" d="M14 54Q18 38 53 35T60 15"/><path stroke="#76553a" stroke-linecap="round" stroke-width="3" d="M35 40h2m9-5h1m-17 8h1m31-17h2"/>'+
   (bad?'<g fill="#7ea8c4" stroke="#d2edec"><ellipse cx="22" cy="44" rx="12" ry="2.8"/><ellipse cx="52" cy="35" rx="9" ry="2.6"/></g>':'<circle cx="23" cy="10" r="6" fill="#ffd053"/>'):
   '<path fill="#eeefdb" d="M42 16H58L94 48H8Z"/><path fill="#65717c" d="M44 16H56L88 48H13Z"/><path stroke="white" stroke-width="2.5" stroke-dasharray="7 4" d="M50 49V17"/>'+
   (fast?'<path fill="#ffaa00" stroke="#fff6df" stroke-width="2" d="M74 4H90L81 14H92L69 36L74 21H65Z"/>':'<circle fill="#438dbd" cx="83" cy="17" r="13"/><path fill="none" stroke="#fff" stroke-linecap="round" stroke-width="2.4" d="M83 7V27M74 12L92 22M74 22L92 12M80 9L83 12L86 9M80 25L83 22L86 25"/>'))+
  '<path stroke="#705437" stroke-width="3" d="M7 23V36M98 27V40"/><path fill="#357e43" d="M1 31L8 9L15 31ZM92 34L98 16L104 34Z"/></svg>'
}
function tripCard(o,a,expanded){
 if(o.trial)return tip('Добрая лавка сама заберет ящик. Через 21 минуту получим оплату и отзыв в Книгу вкусов. Качество '+a.quality+' из 100.'+(a.quality<92?' Для золотой отметки нужно качество от 92.':' Нас ждет золотая отметка!'))+whyNote(a.why)
 const load=s.today.load[o.id],drive=s.today.drive[o.id],bad=D.roadImpact(s)>1.005
 const best=a.best,isBest=best.mode===a.mode&&best.route===a.route,canAdvise=!best.why
 const show=o.festival&&best.end<D.showDeadline(s,o),breakfast=D.breakfastOrder(s,o)&&best.end<D.showDeadline(s,o)
 const byShow=show?'к показу':breakfast?'к завтраку':'к закрытию'
 const options=a.modes.map(m=>{
  const z=D.shipInfo(s,o,m,a.route)
  const detail=m==='pool'?'Едем с соседями. До 3 ящиков в два ближних магазина.':
   m==='hire'?'Отдельная машина едет сразу. Для дальних магазинов и больших заказов.':
   'Из нашего гаража. '+tripCapacity(Math.max(0,D.trips(s)-s.today.used),D.seats(s))
  return btn('mode:'+m,'<span><b>'+transport[m]+'</b>'+small(detail)+'</span><span><b>'+rub(z.freight)+'</b>'+small(z.minutes+' мин')+'</span>','trip-option '+(m===a.mode?'selected':''))
 }).join('')
 const full={...s,today:{...s.today,drive:{}}}
 const discount=drive?.route===a.route?D.freight(full,o,a.mode,a.route).freight-a.freight:0
 const routes=Object.entries(D.paths).map(([k,[name]])=>({k,name,z:D.shipInfo(s,o,a.mode,k)}))
 const same=routes.every(({z})=>z.quality===routes[0].z.quality)
 const shared=same?count('Качество на всех дорогах',a.quality+' из 100'):''
 const cooled=same&&routes.every(({z})=>z.protectedTrip)
 const roads=routes.map(({k,name,z})=>{
  const fare='<small class="road-fare">'+rub(z.freight)+'</small>'+small(z.minutes+' мин')
  const note=discount&&k!==a.route?'Без скидки':k==='short'?(bad?'Непогода':'Грунтовка'):k==='safe'?'Охлаждение':'Платная'
  return btn('route:'+k,roadPic(k,bad)+'<b>'+name+'</b>'+fare+(!same?small('Качество '+z.quality):'')+small(note),
    'trip-road '+(k===a.route?'selected':''),false,'',k===a.route)
 }).join('')
 const routeName=q=>transport[q.mode]+', '+D.paths[q.route][0]
 const info=a.mode==='pool'?'Соберем груз с соседями, так дешевле.':a.mode==='own'?'Едем на своей машине. Израсходуем один рейс.':'Машина повезет только ваш заказ.'
 const byNoon=D.breakfastOrder(s,o)||s.club?.active==='early'&&!s.today.ordered?.['0_raw']&&!D.clubPlan(s).today
 const noon=(s.day-1)*840+240
 const by=o.festival?D.showDeadline(s,o):byNoon&&D.now(s)<noon?noon:o.until*840
 const savesTime=load===undefined&&a.loadPerk.faster>0&&a.end>=by&&a.loadPerk.end<by&&!a.loadPerk.why
 const protects=!drive&&a.drivePerk.gain>0
 const important=savesTime||protects||!!a.why&&(!a.loadPerk.why||!a.drivePerk.why)
 // After the first activity, keep the second in sight on the return trip.
 const practiced=D.adult(s)&&load===undefined&&!drive&&(s.total.ship>=2||s.minis?.load!==undefined&&s.minis?.drive!==undefined)
 const brief=savesTime?'Быстрая погрузка даст '+a.loadPerk.faster+' мин. Приедем в '+eta(a.loadPerk.end)+' вместо '+eta(a.end)+' и успеем '+(o.festival?'на показ.':by===noon?'до полудня.':'до закрытия.'):
  protects?'Плавная езда сохранит качество. В магазине будет '+a.drivePerk.quality+' вместо '+a.quality+'.':
  a.mode==='pool'&&o.q===1?'В фургоне четыре груза, наш ящик один. Можно сразу отправить машину.':'Водитель готов выехать. За погрузку и вождение можно получить скидку.'
 const option=(kind,t,pic,benefit)=>btn('mini:'+kind+':'+o.id,img(pic)+'<span><b>'+t+'</b>'+small(benefit)+'</span>','trip-game')
 const training='<div class="trip-extras">'+small(brief)+
  '<div class="trip-games">'+(load===undefined?option('load','Погрузка','cargo','До '+rub(a.loadPerk.saving)+' и '+a.loadPerk.faster+' мин'):flag('Погрузка '+load+'%'))+
  (!drive?option('drive','За руль','truck','До '+rub(a.drivePerk.saving)+' за рейс'):flag('Вождение '+drive.score+'%'))+'</div></div>'
 return '<div class="trip-ticket">'+row('<b>'+routeName(a)+'</b>',flag(eta(a.end)))+
   small(info+' '+(bad&&a.route==='short'?'В непогоду грунтовка замедляет путь.':a.route==='safe'?'Продукт будет в холоде.':a.route==='fast'?'Платная дорога экономит время.':'По сухой грунтовке едем без наценки.'))+
   count('Рейс, '+a.minutes+' мин',rub(a.freight))+(same?'<div class="grade-closed">'+shared+'</div>':count('Качество в магазине',a.quality+' из 100'))+
   count('Прибыль после рейса',priceText(a.net))+
   (a.lag?small('Сейчас заплатим за рейс '+rub(a.freight)+'. Магазин перечислит '+rub(a.value)+' в день '+(a.arrival+a.lag)+'.'):small('Деньги придут по прибытии.'))+
  '</div>'+whyNote(a.why)+
  (a.loss?note('Из-за жары качество снизится на '+a.loss+'. На шоссе груз останется в холоде.','warn'):'')+
  '<details class="trip-plan"'+(expanded||a.why||bad||!isBest?' open':'')+'><summary>Сравнить машины и дороги</summary>'+
  options+(same?'<div class="grade-open">'+shared+(cooled?small('В кузове работает холодильник.'):'')+'</div>':'')+
  '<div class="trip-roads">'+roads+'</div>'+
  (canAdvise?(isBest?small('Это самый дешевый вариант, который успевает '+byShow+'.'):btn('bestTrip',(show?'На показ за ':breakfast?'К завтраку за ':'В срок за ')+rub(best.freight)+', '+routeName(best))):'')+
  '</details>'+
  (D.junior(s)&&s.day>=2&&load===undefined&&!a.why?
   pathSideDoor(12,'order','Особый рейс, тренировка','Развези учебные ящики. На этом заказе сэкономим '+rub(a.loadPerk.saving)+' и '+a.loadPerk.faster+' мин. Отправку подтверди отдельно.'):'')+
  (load===undefined||!drive?practiced&&!important?details('Погрузка и вождение со скидкой',training):training:'')+
  (discount?small('При смене дороги потеряете скидку '+rub(discount)+'. Она вернется, если снова выбрать этот путь.'):
   drive?.score?small('Скидка за вождение '+(drive.route===a.route?'учтена':'на дороге "'+D.paths[drive.route][0]+'"')+'.'):'')+
  details('Из чего получилась прибыль',count('Заказ',rub(a.value)),count('Продукты','−'+rub(a.cost)),count('Рейс','−'+rub(a.freight)),
  small('Погрузка экономит до 6% цены и до 10% времени. За рулем можно сберечь еще до 11% цены выбранного пути.'+(s.day>=7?' За 85 очков в жару сохраним один пункт качества.':'')))
}
function orderPage({orderId,mode,route,expanded}){
 const o=orderFor(orderId)
 if(!o)return orders()
 const a=D.delivery(s,o,mode,route),b={...stores(o.store),standard:D.standard(o)},c=D.cover(s,o)
 const need=a.short>0,missing=c.missing,soon=need&&!missing,canMake=D.plan(s,o.p,missing||1).max
 const watch=soon&&c.job?.start<=D.now(s)?(c.job.type==='make'?'seeLine:':'seeRide:')+c.job.id:'logistics'
 if(simpleVisit()&&!need&&!a.why&&!expanded&&!s.today.drive[o.id]&&!o.trial&&!a.lag)return firstTripPage(o,a,b)
 const window=D.promiseWindow(s,o)
 if(window.late||window.blocked&&need&&missing){
  const consequence=o.accepted?'Заказ уже принят. В конце дня удержат '+rub(D.penalty(o))+' и 6 пунктов репутации.':'Заказ свободный. Штрафа нет.'
  return sheet(b.name,'truck',line('p'+o.p,article(o.p),plural(o.q)+' по '+rub(o.unit),'',flag(rub(a.value)))+
   note(window.reason||window.why,'warn')+small(consequence)+(need?'':small('Готовый товар можно предложить другому покупателю.')),
   btn('orders','Все заказы')+mainBtn('market','На рынок'),'Приемка до 21:59 включительно')
 }
 const choices=need?'':tripCard(o,a,expanded)
 return sheet(b.name,'truck',line('p'+o.p,article(o.p),plural(o.q)+' по '+rub(o.unit)+', '+b.km+' км','',flag(rub(a.value)))+
  row('<b>'+dayText(o.until)+' до 22:00</b>',flag(o.accepted?'Обязательный':'Свободный',o.accepted?'yellow':'subtle'))+
  (D.breakfastOrder(s,o)?small(s.today.minutes<240?'До 12:00 заказ попадет на витрину. Позже его примут по той же цене до 22:00.':'Завтрак закончился. До 22:00 кафе примет товар по обычной цене.'):'')+
  (o.festival?festivalTrip(o,a):'')+
  (o.trial?line('journal','Книга вкусов',o.standard?'Вторая проба, качество от 92':'Без штрафа. Золото за качество от 92.','tasting:'+o.p,flag('К отзывам')):'')+
  (o.shelf?flag('Витрина, качество от '+D.standard(o),'yellow'):'')+
  (need?orderCover(o,c,a):choices)+
  pinOrder(o)+
  (need&&!isFirst()?routeDoor(o):'')+
  (s.total.deals>=3?customerSlip(o):'')+
  (o.accepted?(window.blocked?note(window.reason,'warn'):window.upgrade?note('Для этого заказа нужно успеть расширить цех.','warn'):window.why?note(window.why,'warn'):'')+
    small('За срыв поставки удержат '+rub(D.penalty(o))+' и 6 пунктов репутации.'):
   D.canHold(s,o)&&!window.blocked&&!isFirst()?details(o.until===s.day+1?'Оставить заказ на завтра':'Сохранить заказ до дня '+o.until,
    small('Завтра магазин предложит новые заказы. Этот можно выполнить сегодня без штрафа или закрепить за собой.'),
    small('Если не успеете, потеряете '+rub(D.penalty(o))+' и 6 пунктов репутации.'),
    btn('accept:'+o.id,o.until===s.day+1?'Закрепить заказ до завтра':'Закрепить заказ до дня '+o.until)):''),
  need?mainBtn(soon?watch:'cookFor:'+o.id,soon?'К партии':canMake>=missing?'Произвести '+plural(missing):canMake?'Доступно '+plural(canMake):'Как выполнить заказ'):
   mainBtn('ship:'+o.id,kidAction('ride',o.trial?'Передать на пробу':'Отправить за '+rub(a.freight)),!!a.why),b.standard?'Качество от '+b.standard:'')
}
function deliveryStatus(v){
 const driving=v.jobs.filter(j=>['order','sale'].includes(j.type)).length
 const due=v.orders.filter(o=>o.accepted&&o.until<=v.day).length
 const later=v.orders.filter(o=>o.accepted&&o.until>v.day).length
 const running=driving?'В пути к покупателям '+plural(driving,'заказ','заказа','заказов')+'.':'Сейчас нет машин в пути к покупателям.'
 const remaining=due?' На сегодня '+plural(due,'обязательный заказ','обязательных заказа','обязательных заказов')+' без отправки.':
   driving?' Все обязательные заказы на сегодня отправлены.':' На сегодня обязательных заказов не осталось.'
 return running+remaining+(later?' На следующие дни еще '+plural(later,'заказ','заказа','заказов')+'.':'')
}
function logistics(){
 const jobs=activeJobs()
 const body=jobs.map(j=>{
  const pct=D.clamp(100*(D.now(s)-j.start)/(j.end-j.start),0,100)
  const pending=j.start>D.now(s)
  const description=pending?'В очереди с '+eta(j.start):!j.type?'Бригада на участке':j.type==='make'?'Цех работает':j.mode?transport[j.mode]||'Самовывоз':'В пути'
  return card(line(j.pic||'truck',safe(j.title),description,'',flag(eta(j.end))),track(pct),
   !pending?j.type&&j.type!=='make'?row(link('watch:'+j.id,'На карте'),btn('seeRide:'+j.id,'Ехать вместе')):link((j.type==='make'?'seeLine:':'watch:')+j.id,!j.type?'Смотреть стройку':'К линии розлива'):'')
 }).join('')
 return sheet('Поставки','truck',roadView()+tourDoor(true)+
  note(deliveryStatus(s))+body+
  (s.inbound.length?'<h3>Ждем от поставщиков</h3>'+s.inbound.map(a=>line(D.materials[a.kind].pic,D.sellers[a.i].name,D.materials[a.kind].name+', '+a.qty+' '+D.materials[a.kind].unit,'',flag(dayText(a.day)))).join(''):'')+
  line('van',s.buildings.garage?'Автопарк, '+s.buildings.garage+' маш.':'Построить гараж',s.buildings.garage?tripCapacity(Math.max(0,D.trips(s)-s.today.used),D.seats(s)):'Перевозите товары самостоятельно','garage')+
  line('journal','Журнал','Все события дня','journal'),
  btn('orders','Заказы')+(jobs.length?mainBtn('fast','До прибытия'):mainBtn('close','На карту')))
}
function garage(){
 if(!s.buildings.garage)return buildPage({key:'garage'})
 return sheet('Автопарк','van',outdoorStrip('road')+metrics(['Машины',s.buildings.garage],['За рейс',plural(D.seats(s))],['Рейсы',s.today.used+' / '+D.trips(s)])+
  tourDoor(true)+jobLink()+line('truck','Все поставки','Что откуда едет и когда прибудет','logistics')+
  line('journal',s.staff[2]?'Водитель Кирилл':'Нанять водителя',s.staff[2]?D.shift(s).pause?'Помощники на паузе.':'Посмотреть задания и условия смены.':'Кирилл развезет принятые заказы','staff')+
  upgradeLink('garage','Улучшить гараж'),mainBtn('orders','Выбрать заказ'))
}
function moveTitle(m){
 const [x,k,n]=m.params
 switch(m.action){
 case 'helpMilk':return 'Общая дойка'
 case 'milk':return x?'Дойка. '+cowName(D.cow(s,x)):'Подоить стадо'
 case 'harvest':return 'Заготовить сено'
 case 'produce':return pr(x).name+', '+plural(k)+(n?', отборное':'')
 case 'buy':return 'Купить '+n*D.materials[k].step+' '+D.materials[k].unit+' '+(k==='raw'?'молока':'корма')
 case 'fair':return 'На ярмарку, '+plural(k)
 case 'spot':return 'На опт, наценка '+plusPct(k/100)
 case 'departTour':return 'Один рейс, '+x.length+' магазина, '+D.paths[k][0]
 case 'ship':return transport[k]+' рейс, '+D.paths[n][0]
 case 'fast':return 'Дождаться, '+eta(m.end)
 }
}
function dispatchLabel(m){
 const o=m.action==='ship'?orderFor(m.params[0]):null
 return o?eta(m.start)+' '+stores(o.store).name+', '+moveTitle(m):moveTitle(m)
}
function planDirections(moves){
 const steps=moves.filter(m=>m.action!=='fast')
 if(steps.filter(m=>m.action==='ship').length>1)return steps.map(m=>small(dispatchLabel(m))).join('')
 return small(steps.map(moveTitle).join(' → ')||'Поручено команде')
}
function keepMark(plan,buy,only=0){
 const c=plan?.club
 if(!c)return ''
 const other=buy&&!only&&!c.today?routePlan(false):null
 const price=other?plan.profit-other.profit:0
 const swap=other?.club?.today?btn('keepMark','Сохранить отметку'+(price?' ('+signed(-price)+' прибыли)':''),'quiet'):''
 return note('<b>'+c.name+'.</b> '+(c.today?'День идет в зачет, если сохранить условия до вечера.':
  'Сегодня без отметки. '+(c.key==='early'&&c.milk?'План купит '+c.milk+' л молока срочно.':c.reason)),c.today?'':'warn')+swap
}
function compareShift(plan,buy){
 const goal=plan.goal,b=D.shift(s)
 if(!s.league||!D.adult(s)||!s.staff.some(Boolean)||goal===b.goal)return ''
 if(b.pause)return line('list','Команда на паузе','В расчете нет действий сотрудников.','team',flag('Проверить'))
 const show=!!view.compareShift
 const brief=goal==='cup'?'По плану в кубок пойдет '+plural(plan.points)+'. ':''
 const offer='Сравнить смену "'+D.shiftGoals[goal]+'"'
 if(!show)return card(small(brief+'Сейчас у команды приоритет "'+D.shiftGoals[b.goal]+'".'),btn('compareShift',offer))
 const rowFor=(label,v)=>'<span>'+label+'</span><b>'+rub(v.profit)+'</b><b>'+v.points+'</b>'
 const variant=withBuy=>forecastFor('shift-'+goal+'-'+withBuy,()=>Routes.shiftPreview(s,goal,withBuy))
 const alt=variant(buy)
 const same=alt.profit===plan.profit&&alt.points===plan.points&&alt.cash===plan.cash&&alt.orders.map(t=>t.o.id).join()===plan.orders.map(t=>t.o.id).join()
 return card(row('<b>Прибыль дня и ящики</b>',link('compareShift','Скрыть')),
  '<div class="shift-table"><small>Смена</small><small>Прибыль</small><small>Кубок</small>'+
   rowFor('Сейчас',plan)+rowFor(D.shiftGoals[goal],alt)+
   (!buy?rowFor('С закупками',variant(true)):'')+'</div>',
  small(same?'Смена приоритета даст тот же результат. Проверьте свободное молоко и резервы.':
   'Прибыль изменится на '+signed(alt.profit-plan.profit)+'. Пока ничего не изменили.'),
  group(same?'':btn('applyShift:'+goal,'Сменить приоритет'),!buy?btn('applyShift:'+goal+':1','Сменить и учесть закупки'):''),
  small('Выбор изменит поручения команды. Деньги потратим только при выполнении.'))
}
function planner({allowBuy=false}){
 const plan=routePlan(allowBuy),list=plan.orders
 const other=s.orders.filter(o=>!list.some(x=>x.o.id===o.id||x.other.some(d=>d.id===o.id)))
 const accepted=plan.goal==='signed'?s.orders.filter(o=>o.accepted):[]
 const count=accepted.length||s.orders.length
 const covered=count-(accepted.length?other.filter(o=>o.accepted).length:other.length)
 const empty=!s.orders.length?'Все заявки разобрали. Следующие придут утром.':!allowBuy?'Проверьте вариант с закупками или продайте небольшую партию на рынке.':'Сейчас выполнить заявки с прибылью не получится. Можно изменить план или подождать.'
 const pending=s.jobs.length&&s.staff.some(Boolean)
 return sheet('План поставок','map',outlets('planner')+
  weeklyChoice(true)+tabs([['allow:0','Свои запасы'],['allow:1','С закупками']],'allow:'+Number(allowBuy))+
  compareShift(plan,allowBuy)+keepMark(plan,allowBuy)+
  (allowBuy&&!plan.buy&&list.length?small('По этой цели лучше обойтись своими запасами. Для закупки нужен более выгодный заказ.'):'')+
  (list.length?card(row('<b>Прогноз дня</b>',priceText(plan.profit)),planShowText(plan.show),small('По плану прибыль изменится на '+signed(plan.delta)+', касса на '+signed(plan.cash)+'.'+(plan.milk?' Соберем '+plan.milk+' л.':'')),plan.due.length?small('За эти заказы позже поступит '+paymentDates(plan.due)+'.'):'',plan.tomorrow?small('Завтра за все поставки, включая прежние, поступит '+rub(plan.tomorrow)+'.'):'',small('К '+eta(plan.until)+' останется '+plan.raw+' л и '+plural(plan.stock)+'. Штрафы '+rub(plan.fines)+'.'+(s.league&&plan.place?' Место в кубке '+plan.place+'.':'')),small((accepted.length?'Выполним обещания ':'По плану доставим заказов ')+covered+' из '+count)+track(100*covered/Math.max(1,count))):
   tip(pending?'Сейчас у команды есть работа. '+empty:empty))+
  list.map(({o,info,moves,other},i)=>card(line('p'+o.p,(i+1)+'. '+stores(o.store).name,plural(o.q)+', '+pr(o.p).name,'order:'+o.id,priceText(info.net)),planDirections(moves),otherRoutes(other))).join('')+
  (plan.open.length?whyNote('Невыполненные обещания, '+plan.open.map(o=>stores(o.store).name).join(', ')):'')+
  (other.length?details('За пределами плана, '+other.length,...other.map(o=>{
   const a=previewDelivery(o.id,allowBuy)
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
 const labels=points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="3.6" fill="#fffefa" stroke="#258058" stroke-width="2.5"><title>День ${pairs[i][0]}, ${rub(pairs[i][1])}</title></circle>`)
 return `<div class="priceChart" role="img" aria-label="Цены по дням от ${rub(lo)} до ${rub(hi)}"><svg viewBox="0 0 360 90" preserveAspectRatio="none"><defs><linearGradient id="fade" x2="0" y2="1"><stop stop-color="#74c88b" stop-opacity=".52"/><stop offset="1" stop-color="#abde89" stop-opacity=".02"/></linearGradient></defs><path d="M8 88 L${points.join(' ')} L352 88Z" fill="url(#fade)"/><polyline fill="none" stroke="#258058" stroke-width="3.25" stroke-linejoin="round" points="${points.join(' ')}"/>${labels.join('')}</svg>${row(small('День '+pairs[0][0]+', '+rub(vals[0])),small('Сегодня, '+rub(q)))}</div>`
}
function rivalNews(p=null){
 const a=s.previewBrand
 if(!a||p!==null&&p!==a.p||s.day>a.day+1)return ''
 const now=s.day>=a.day,item=pr(a.p).name,owner=D.rivals[a.foe].name
 if(now)return line('p'+a.p,owner+' / '+item,'В день '+a.day+' на рынке появилось еще '+plural(a.qty)+'. '+
  (a.delta?'Из-за этого ящик стоил на '+rub(a.delta)+' дешевле.':'Цена уже у нижней границы.'),p===null?'market:'+a.p:'')
 const first=s.recipes.includes(a.p)
 return card(line('p'+a.p,owner+' / запуск в день '+a.day,item+'. '+(first?'Вы открыли рецепт раньше. Успеете продать партию до выхода соседей?':'Можно выйти на рынок раньше или выбрать другую полку.'),first?'factory:'+a.p:'lab:'+a.p,flag(first?'В цех':'Изучить')),
  link('contract','Оставить деньги на договор'))
}
function market({p=0}){
 const t=pr(p),m=s.market[p],a=D.outlook(s,p),quote=D.quote(s,p),prev=s.history[0]?.quotes[p],d=D.demand(s,p)
 const index=d>1.08?'Высокий':d<.93?'Низкий':'Обычный'
 const impact=a.impact?'Оптовые продажи снизят индекс на '+num(a.impact*100)+'%.':''
 const rivals=s.rivals.map(r=>{
  const b=D.rivals[r.id]
  const story=s.story?.id===24+r.id?['Распродажа молока','Линия на ремонте','Усиленная заявка на торгах','Акция на фруктовые продукты'][r.id]:''
  return card(person(4+r.id,b.name,b.about,D.active(s)?flag(rub(Math.round(r.rates[p]*quote))):''),story?flag(story,'yellow'):'',D.active(s)?metrics(['В продаже',plural(r.stock[p])],['Качество',r.quality],['Надежность',r.reliability]):'')
 }).join('')
 const free=D.stock(s,p,0,D.keepFor(s,p))
 const headline=line('p'+p,article(p),'<span class="market-now">'+flag(rub(quote)+' за ящик')+'<span>Свободно '+plural(free)+'</span></span>','','','market-heading')
 const offer=card(row('<b>Спрос '+index.toLowerCase()+'</b>',prev?priceText(quote-prev):small('Первая цена')),
  count('Завтра около',rub(a.mid)),small('Ориентир от '+num(a.low)+' до '+num(a.high)+'&nbsp;₽. '+impact),
  count('Покупатели ждут',plural(D.compete(s,p).buyers)),priceChart(p))
 return sheet('Рынок долины','market',headline+markets('market')+
  '<div class="market-grid"><div class="market-price">'+offer+'</div><div class="market-products"><h3>Продукты</h3>'+shelf(learnOrder,p,'market',true)+'</div></div>'+
  rivalNews(p)+pursuitNotice(p)+metrics(['На полках',m.shelf+' ящ.'],['Клиенты',plusPct(Math.round((m.loyal-1)*100)/100)])+
  closedShelves(p)+(p===0?rawDoor():'')+
  (D.active(s)?line('trophy','Доля рынка','Вчера и за неделю, все поставщики','competition:'+p,s.trading?.length?flag('Вчера, '+D.marketResults(s,p,1).shares[0]+'%'):''):'')+cupLink()+
  (s.total.deals>=3?customerDoor():'')+
  details('Откуда берется цена',small('"Клиенты" показывает, как постоянные покупатели меняют обычный спрос. Сейчас '+(Math.abs(m.loyal-1)<.005?'он почти обычный':m.loyal>1?'он выше на '+Math.round((m.loyal-1)*100)+'%':'он ниже на '+Math.round((1-m.loyal)*100)+'%')+'. Регулярные поставки помогают вернуть интерес.'),
   small('Дефицит и лояльность покупателей поддерживают спрос. Если у магазинов остается товар, цена стремится вниз. Учитываем сезон, температуру, события и запасы других ферм. Точную цену на завтра узнаем утром.'),
  count('Отгрузили за вчера',plural(m.lastSold)),count('Продажи соседей',plural(m.rivalSales)))+
  (D.active(s)?'<h3>Конкуренты</h3>':note('С 7-го дня после трех поставок в торги вступят другие хозяйства.'))+
  (D.active(s)?rivals:details('Познакомиться с соседями',rivals)),
  btn('orders','Заявки')+mainBtn(s.recipes.includes(p)?'spot:'+p:'lab:'+p,s.recipes.includes(p)?'На торги':'Изучить рецепт'))
}
function shopTrade(p,a){
 if(!D.adult(s)||!a.n||a.why)return ''
 const next={...s,today:{...s.today,openVolume:s.today.openVolume.slice()}}
 next.today.openVolume[p]+=a.n
 const before=D.outlook(s,p),after=D.outlook(next,p),drop=before.mid-after.mid
 const outlook=small((drop?'При таком объеме прогноз на завтра ниже на '+rub(drop)+' за ящик.':'Объем этой продажи уже не меняет прогноз.')+
  ' Завтра ожидаем от '+rub(after.low)+' до '+rub(after.high)+'.')
 const offers=s.orders.filter(o=>o.p===p&&!o.trial&&o.q<=a.n).sort((x,y)=>Number(y.accepted)-Number(x.accepted)||x.until-y.until)
 const first=offers.find(o=>!D.delivery(s,o).why)
 if(!first)return outlook
 // Compare like volumes where two actual buyers can share one truck.
 let tour
 for(const other of offers){
  if(other.store===first.store||other.q+first.q!==a.n)continue
  tour=D.bestTour(s,[first.id,other.id])
  if(tour)break
 }
 const q=tour||D.delivery(s,first)
 const stops=tour?tour.stops:[{...q,o:first}]
 const paid=D.sum(stops,x=>x.arrival+x.lag===s.day?x.value:0)
 const gain=Math.min(100-s.rep,D.sum(stops,x=>x.o.store>1?4:2))
 const nextShop=D.shops.filter(b=>b.rep>s.rep).sort((a,b)=>a.rep-b.rep)[0]
 const access=nextShop?(nextShop.rep<=s.rep+gain?' Откроется '+nextShop.name+'.':' До покупателя '+nextShop.name+' останется '+(nextShop.rep-s.rep-gain)+' реп.'):''
 const action=tour?'shopTour:'+tour.ids.join(':'):'order:'+first.id
 return outlook+card('<b>'+stops.map(x=>stores(x.o.store).name).join(' и ')+', '+plural(tour?tour.qty:first.q)+'</b>',
  count('В кассу сегодня',signed(paid-q.freight)),count('Прибыль',signed(q.net)),
  small((gain?'Репутация +'+gain+'.':'Репутация уже 100.')+access),link(action,tour?'Сравнить с развозкой':'Сравнить с заказом'))
}
function spotEstimate(p,markup){
 const a=D.spotInfo(s,p,markup,view.release)
 return metrics(['За ящик',rub(a.unit)],['Возьмут',plural(a.n)],['Прибыль',signed(a.net)])+
  (a.left?small('Если больше не продавать, вечером спишем '+plural(a.left)+' на '+rub(a.waste)+'.'):'')+
  (a.n?small('Качество отгрузки '+a.quality+' из 100. Сначала отдаем ящики с ближайшим сроком.'):'')+
  (a.available&&!s.today.spot.includes(p)?small('Спрос при этой цене '+plural(a.demandQty)+'.'+(!a.why?' Оплата в '+eta(a.end)+'.':'')):'')+shopTrade(p,a)+whyNote(a.why)
}
function spot({p=0,markup=0}){
 const a=D.spotInfo(s,p,markup,view.release)
 if(a.tooLate)return sheet('Оптовый рынок','market',markets('spot')+recipeList(p,'spot')+
  line('p'+p,article(p),'Срок годности до конца дня')+
  note('Машина приедет в '+eta(a.end)+'. К этому времени срок годности истечет.','warn')+
  count('Спишем вечером',plural(a.left)+' на '+rub(a.waste))+
  promiseReserve(p,view.release)+small('Проверьте другие товары или запланируйте свежую партию.'),
  btn('warehouse','На склад')+mainBtn('factory:'+p,'В цех'))
 return sheet('Оптовый рынок','market',markets('spot')+recipeList(p,'spot')+
  line('p'+p,article(p),'На складе '+plural(D.stock(s,p)),'',flag(rub(D.quote(s,p))))+
  promiseReserve(p,view.release)+card(spotChart(p,markup),row('<label for="markup">Ваша наценка</label>','<b id="markupText">'+plusPct(markup/100)+'</b>'),
  `<input type="range" min="-25" max="25" step="1" value="${markup}" id="markup" aria-label="Наценка">`,
  row(small('−25%'),small('0%')+small('+25%')),
  '<div id="estimate">'+spotEstimate(p,markup)+'</div>')+
  small('Оптовики заберут одну партию каждого продукта в день. Остатки можно отвезти в магазин.')+
  link('market:'+p,'Посмотреть прогноз'),
  D.stock(s,p)?(D.junior(s)&&s.guide&&(a.why&&!D.spotInfo(s,p,-25,view.release).why)?btn('spotBid',icon('down')+' Найти цену'):'')+mainBtn('sellSpot',kidAction('coin','Продать за '+rub(a.value)),!!a.why):mainBtn('factory:'+p,'В цех'))
}
function fair({p=0,n=1}){
 const a=D.fairInfo(s,p,n,view.release)
 return sheet('Ярмарка','market',markets('fair')+outdoorStrip('fair')+recipeList(p,'fair')+
  line('p'+p,article(p),'Качество от 95, есть '+plural(a.stockQty),'',flag(rub(a.unit)))+
  (a.arrival>s.day&&D.stock(s,p,95)>a.stockQty+a.held?small('Берем ящики, которые будут годны и завтра. Остальные не успеют на ярмарку.'):'')+
  promiseReserve(p,view.release,true)+card(row('<b>На продажу</b>',picker(n,Math.max(1,Math.min(a.max,a.stockQty)))),count('Готовы купить',plural(a.max)),count('За место',rub(a.fee)),!a.why?count('Прибыль',priceText(a.net)):whyNote(a.why))+
  small('Свою лавку можно открыть один раз в день. Вечером на площади больше покупателей, но в дождь люди расходятся.'),
  btn('factory:'+p,'В цех')+mainBtn('stall','Продать за '+rub(a.value),!!a.why))
}
function contractPage({p=0}){
 const a=s.contract||D.tender(s,p),b=stores(a.store)
 return sheet('Договор на три дня','journal',outlets('contract')+
  (!s.contract?recipeList(p,'contract'):'')+
  (s.league&&!s.contract?row(small('В кубок пойдет, '+pr(s.league.p).name),p===s.league.p?flag('Продукт недели','yellow'):link('contract:'+s.league.p,'Выбрать')):'')+
  hero('p'+a.p,b.name,article(a.p),'Ежедневно '+plural(a.q)+' по '+rub(a.unit))+
  card(count('Срок','Дни '+a.start+'–'+a.end),count('Итого за три дня',rub(a.unit*a.q*3)),count('При пропуске',rub(D.penalty(a))+' за день'),small(b.about+' '+(b.standard?'Качество от '+b.standard+'. ':'')+(b.lag?'Оплата через '+days(b.lag)+'.':'Расчет при доставке.')))+
  (s.total.ship>=3?capacityDiary(s.contract?null:a):'')+
  (s.contract?note('Цена зафиксирована. В каждый из трех дней заявка появится в обязательных заказах.'):tip('Зарезервируйте выпуск для магазина. Договор гарантирует цену и объем, даже если завтра спрос упадет. За доставку платите вы.'))+
  (s.total.ship<3?whyNote('Договоры откроются после трех поставок.'):''),
  s.contract?mainBtn('orders','К заказам'):mainBtn('sign','Подписать договор',s.total.ship<3))
}
function bidPlanCard(z){
 const warning=z.previous.length?'Есть риск по прежним заказам. Сначала проверьте сроки и запасы.':
   z.reserve?'До оплаты заказа не хватает '+rub(z.reserve)+'. Попробуйте предложить меньшую партию.':''
 const advice=z.withBuy<z.qty?(z.withBuy?'Уменьшите заявку '+upToBoxes(z.withBuy)+' или перенесите торги.':'Отложите торги до пополнения запасов.'):
  z.extra?'Купите молоко без риска задержки на '+rub(z.extra)+'. Без покупки получится '+plural(z.possible)+'.':
  z.ready<z.qty?'Поставьте выпуск в очередь с учетом других заказов. Проверьте качество и время рейса.':'Проверьте качество и отправьте готовые ящики.'
 return details('Как выполнить заказ на '+plural(z.qty),
  count('Обязательные заказы',z.promised),count('Свободно молока',z.free+' из '+z.raw+' л'),
  count('Уже на складе',plural(z.ready)),count('В работе для заявки',plural(z.waiting)),
  count('Еще выпустить',plural(z.make)),count('Качество от',z.grade),
  z.ready>z.tomorrow?whyNote('До завтра на складе сохранится только '+plural(z.tomorrow)+'.'):'',
  z.unconfirmed?small('Поставка '+z.unconfirmed+' л может опоздать. В прогнозе ее нет.'):'',
  z.deposit?count('На прежние заказы',rub(z.deposit)):'',
  z.overnight?count('Расходы за ночь',rub(z.overnight)):'',
  z.processing?count('К оплате за розлив',rub(z.processing)):'',
  count('По шоссе сейчас',z.minutes+' мин, '+rub(z.freight)),
  z.lag?small('Если магазин получит партию завтра, деньги поступят утром дня '+z.payDay+'. До этого рейс и розлив нужно оплатить из кассы.'):small('Магазин платит при получении.'),
  warning?whyNote(warning):'',small(advice),btn('orders','Проверить прежние заказы','quiet'))
}
function bidReason(b){
 return (b.open?'Заявка отклонена. ':'Выиграла ферма "'+D.rivals[b.rival].name+'". ')+safe(b.reason||'Завтра магазин снова сравнит предложения.')
}
function negotiate({p=0,select=false}){
 const result=s.today.bid,a=D.bidInfo(s,p),b=stores(result?.store??a.store)
 if(result)return sheet('Переговоры','market',outlets('negotiate')+
  hero('journal',b.name,result.won?'Заказ принят':!result.qty?'Без сделки':result.open?'Заявка отклонена':'Заказ у соседей',
   result.won?plural(result.qty)+' по '+rub(result.unit)+'. Срок до завтрашнего вечера.':!result.qty?'Новые торги завтра.':bidReason(result)),mainBtn('orders','К заказам'))
 const ok=s.total.ship>=2,q=D.bidQuote(s,p,a.q,select,a),f=q.forecast
 const feasible=ok?D.largestBid(s,p,select,a,f):0,blocked=feasible<a.q
 const text='До завтрашнего вечера. За срыв удержат '+rub(q.fine)+' и 6 очков репутации.'
 const story='С учетом надоя и оплаченных поставок. Уже обещанные партии и сырье оставим другим магазинам.'
 const cost=(q.ready?'На складе '+plural(q.ready)+' за '+rub(q.stock)+'. ':'')+(q.queued?'Еще в работе '+plural(q.queued)+' за '+rub(q.waitingCost)+'. ':'')+
  (q.missing?'Нужно выпустить '+plural(q.missing)+' за '+rub(q.make)+'. ':'')+
  (q.raw?'Для розлива сейчас не хватает '+q.raw+' л. Их доля в затратах около '+rub(q.estimate)+'. Поставщик продает по '+D.materials.raw.step+' л. '+q.litres+' л обойдутся в '+rub(q.purchase)+'. ':'')+(q.why||'')
 return sheet('Переговоры','market',outlets('negotiate')+
  line('p'+p,b.name,article(p)+'. Важнее всего '+D.criteria[b.priority]+'.','',flag(rub(a.price)+' / ящ.'))+
  card(count('Успеем без докупки',f.possible+' из '+a.q+' ящ.'),f.extra?count('С закупкой на '+rub(f.extra),plural(f.withBuy)):'',
   f.why?whyNote(f.why+'.'+(!ok?'':feasible?' На торгах предложите '+plural(feasible)+'.':' Пока ни одна партия не проходит. Проверьте запасы и кассу.')):small(story),
   q.risk?whyNote(safe(D.reserveText(q))):'',
   note(text))+
  (ok?bidPlanCard(D.bidPlan(s,p,a.q,select,a)):'')+
  (!ok?whyNote('Торг откроется после двух поставок.'):small('Одна заявка в день. Магазин сравнит итоговые условия. За участие в торге преимущества нет. При победе заказ станет обязательным.'))+
  card(details('Если выпускать сейчас',count('До расходов на рейс',signed(a.price*a.q-q.total)),small(cost)),
   q.missing?tabs([['ordinary','Обычный выпуск'],['premium','Отборный']],select?'premium':'ordinary'):'',
   small('Здесь только расчет. Закупку и розлив вы запускаете сами.'))+
  details('Как магазин сравнит заявки',
   count('Похожих поставок за 28 дней',f.similar),count('В этот магазин за все время',plural(f.known)),
   count('Свободно на линии сегодня',plural(f.free)),count('Свободно завтра',plural(f.tomorrow)),
   small('Учитываем последние 40 поставок. Похожая партия составляет не меньше 80% заявки. Важны также цена, качество, репутация и запас конкурентов.'))+
  recipeList(p,'negotiate'),
  btn('easy:trade','Подать заявку на '+plural(a.q),'quiet',!ok||blocked)+(ok&&!feasible?(f.deposit?mainBtn('planner','К прежним заказам'):mainBtn('warehouse','К запасам')):mainBtn('mini:trade',blocked&&feasible?'Обсудить '+plural(feasible):'Торговаться',!ok)))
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
   <div class="share-track"><i style="background:${f.color};width:${percent}%"></i></div>${small((i?'':'Ваша ферма, ')+plural(n))}</div></div>`
 }).join('')
 const volumes=series.map(r=>{
  const q=r.sales.reduce((y,row,k)=>all||k===p?y.map((v,j)=>v+row[j]):y,[0,0,0,0,0])
  return {day:r.day,q,total:D.sum(q,n=>n)}
 })
 const chart=volumes.map(({day,q,total})=>{
  const bars=q.map((n,i)=>`<i style="background:${farms[i].color};height:${100*n/Math.max(1,total)}%"></i>`).join('')
  return `<div class="share-day" aria-label="День ${day}. Вы продали ${plural(q[0])} из ${total}"><small>${total?D.sharesFor(q)[0]+'%':'Нет'}</small><div>${bars}</div><small>${day}</small></div>`
 }).join('')
 const scope=all?'Весь ассортимент':article(p)
 const text=!result.volume?'Продаж за этот период еще нет.':result.leader===0?'Ваша ферма среди лидеров. Следите за запасами в магазинах, чтобы лишние поставки не сбили цену.':
  'Больше всего продали "'+farms[result.leader].name+'". '+(result.leader===1?'Попробуйте выиграть объем на оптовом рынке, снизив наценку.':result.leader===2?'Отбирайте качественное сырье и выходите на ярмарку вечером.':result.leader===3?'Подпишите договор, чтобы закрепить спрос на три дня.':'Узнайте в лаборатории, какой фруктовый десерт можно выпустить.')
 return sheet('Доля рынка','trophy',
  tabs([['salesAll:0','Продукт'],['salesAll:1','Весь рынок']],'salesAll:'+Number(all))+
  (!all?shelf(learnOrder,p,'competition',true):'')+
  row('<b>'+scope+'</b>',flag(plural(result.volume)))+
  tabs([['salesDays:1','Вчера'],['salesDays:7','Неделя']],'salesDays:'+span)+
  (result.days?(series.length>1?card(row('<b>Ваша доля по дням</b>',flag(result.shares[0]+'%')),'<div class="share-history">'+chart+'</div>'):'')+
  card(leaderboard)+tip(text)+
  small('Считаем проданные ящики за '+days(result.days)+'. У каждой фермы свой цвет. Сумма долей округлена до 100%.'):
  tip('Первый отчет появится утром после торгов с соседями. Конкуренты выходят на рынок с седьмого дня после трех поставок.')),
  btn('market:'+p,'К ценам')+mainBtn(s.recipes.includes(p)?'spot:'+p:'lab:'+p,s.recipes.includes(p)?'На торги':'К рецепту'))
}
