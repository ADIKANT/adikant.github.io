// Advice draws from the same quotes as the farm. It never buys or builds on its own.
'use strict'

// A short list of real improvements, recalculated from this farm. Only
// voluntary suggestions use the daily cooldown. The player can always
// revisit every chapter, including suggestions dismissed earlier.
function development(){
 const b=s.buildings,cows=s.cows.length,feed=D.forageBudget(s)
 const morning=D.fixed(s)+Math.max(500,Math.round(feed.unit*feed.daily))+700
 const list=[]
 function build(id,level,day,title,body){
  const a=D.buildInfo(s,id),desired=b[id]>=level
  if(!desired&&a.n+1<level)return
  const why=s.building?.id===id?'Бригада закончит к '+eta(s.building.end):
   a.why&&a.why!=='Не хватает денег'?a.why:s.day<day?'Вернемся к этому с '+day+' дня':''
  list.push({key:id+level,done:desired,title,body,pic:D.buildings[id].pic,action:'build:'+id,
    site:atSite[id],cost:a.cost,why,reserve:morning,day})
 }
 function grow(n,day,title,body){
  const cost=D.breeds[0].cost
  list.push({key:'cow'+n,done:cows>=n,title,body,pic:'cow',action:'shop',site:'farm',cost,
   why:cows>=D.beds(s)?'Сначала расширьте коровник':s.day<day?'С '+day+' дня':'',reserve:n===2?1010:morning+600,day,from:true})
 }
 const extra=feed.field?feed.field.after.qty-feed.field.before.qty:0
 grow(2,2,'Вторая буренка','На два ящика молока нужно 40 л. Вдвоем коровы обычно дают больше. Можно выбрать любую породу.')
 build('works',1,3,'Своя линия','До шести ящиков в день и экономия 120 ₽ с каждого ящика на аренде.')
 build('field',1,4,'Свой луг','За один сбор на своем поле можно заготовить больше сена. Стаду сейчас нужно '+feed.daily+' кг в день.')
 build('lab',1,5,'Открыть лабораторию','Для первой пробы подойдет кефир. После исследования лавка примет ящик на пробу.')
 build('barn',2,6,'Теплый коровник','Появятся места для пяти коров и доильный аппарат. Можно будет позвать Нину на помощь.')
 build('cold',1,7,'Запас холода','В танке будет место для 240 л, а срок новых готовых партий увеличится на день.')
 grow(3,8,'Третья корова','Еще одна корова поможет собирать молоко для экспериментов. Сравните жирность и расход корма.')
 build('garage',1,9,'Свой фургон','На нем можно возить по пять ящиков за раз в любой магазин. Два рейса в день.')
 if(b.field>=1&&(b.mill||feed.mill?.saving>0))build('mill',1,10,'Жернова для зерна','За точный помол получим до 30 кг корма сверху. Успейте сыграть до обычного покоса.')
 build('lab',2,11,'Новые опыты','Можно изучать напитки, сливки и десерты. Перед опытом откройте их основные рецепты.')
 if((b.field>1||feed.field?.saving>0)&&cows>=3)build('field',2,12,'Большой луг',b.field>1?'Места для заготовки сена стало больше.':'Сегодня он дал бы еще '+extra+' кг за сбор. Сравните расходы с закупкой корма.')
 grow(4,13,'Разные породы','Высокая жирность молока поможет сделать отличную сметану, сливки и творог.')
 build('works',2,14,'Вторая смена','До 14 ящиков в день. Управляющая Майя сможет принимать заказы и следить за запасом корма.')
 build('garage',2,17,'Две машины','Вторая машина позволяет возить крупные заказы и охватить три магазина за один рейс.')
 build('lab',3,19,'Вишневый десерт','Последний уровень лаборатории открывает разработку десерта с вишней и улучшение технологий до третьей ступени.')
 build('cold',2,20,'Большой холодильник','Место для 420 л молока и 36 ящиков. Это поможет принимать крупные партии.')
 grow(5,21,'Пять буренок','Больше молока для своей линии. Перед покупкой проверьте запас корма.')
 build('barn',3,22,'Просторный двор','Можно поселить до 12 коров. Под навесом легче переносить жаркие дни.')
 if(cows>=5&&(b.field===3||feed.field?.saving>0))build('field',3,24,'Механизация поля','Собирайте запас впрок, чтобы не зависеть от срочных закупок в непогоду.')
 build('garage',3,26,'Прохлада в пути','Три рефрижератора защищают качество даже на грунтовке в жару.')
 if(cows>=5||b.works===3||s.history.slice(0,6).some(h=>h.sent>=10))build('works',3,28,'Большой завод','Дневной лимит вырастет до 28 ящиков. Сравните выгоду с ежедневными расходами.')
 for(const q of list){
  q.gap=Math.max(0,q.cost+q.reserve-s.cash)
  q.ready=!q.done&&!q.why&&!q.gap
 }
 return list
}
// Only offer the multi-order route once there is enough work to combine.
function routeTip(){
 if(!s.guide||s.day<8||s.total.ship<8||s.today.sent||s.orders.length<2||s.today.minutes>565||
    s.tips.includes('plan:'+s.day)||D.unmilked(s).length||s.replay&&s.replay.week===s.league?.start)return
 const milk=D.raw(s),space=Math.min(D.space(s)-D.boxes(s),D.capacity(s)-s.today.made)
 const options=s.orders.filter(o=>s.recipes.includes(o.p)).map(o=>{
  const n=D.need(s,o),cost=D.products[o.p].raw*n
  return {n,cost}
 }).sort((a,b)=>a.cost-b.cost)
 if(options.length<2)return
 if(options[0].n+options[1].n>space||options[0].cost+options[1].cost>milk)return
 return optionalStep('План для магазинов','planner','orders','plan')
}
function growthTip(){
 if(!s.guide||s.day<4||s.building||!s.today.sent||s.today.minutes>=660||s.replay?.week===s.league?.start&&s.replay||s.tips.includes('grow:'+s.day))return
 if(D.missingOrders(s).length||D.feedNeed(s)>s.feed)return
 return development().find(x=>x.ready&&!s.tips.some(t=>t.startsWith('offer-'+x.key+':')&&s.day-Number(t.split(':')[1])<4))
}
function nextChapter(){
 if(s.day<2)return ''
 const steps=development(),q=steps.find(x=>x.ready)||steps.find(x=>!x.done)
 return line(q?.pic||'trophy','Планы фермы',q?q.title+' · '+(q.ready?'можно начать':q.why||'осталось накопить '+rub(q.gap)):'Вы освоили все основные постройки','roadmap',flag('Цели'))
}
function roadmap(){
 const list=development()
 const done=list.filter(q=>q.done),rest=list.filter(q=>!q.done)
 const target=rest.find(q=>q.ready)
 const rowItem=q=>line(q.pic,q.title,q.why||q.body,q.action,flag(q.from?'Породы':rub(q.cost),q.ready?'':'subtle'))
 return sheet('Планы фермы','journal',
  (target?hero(target.pic,'Аня советует',target.title,small(target.body))+
   card(count('Сейчас в кассе',rub(s.cash)),count(target.from?'Голштинская корова':'Постройка',rub(target.cost)),count('После покупки',rub(s.cash-target.cost)),
   small('Я бы оставила около '+rub(target.reserve)+' на корм, содержание фермы и следующие заказы. Решение за вами.')):
   rest.length?tip('Пока можно заняться заказами. Деньги за них помогут расширить хозяйство.'):hero('trophy','Мастера долины','Основные цели достигнуты!',small('Пора побороться за кубок или помочь соседям с общей стройкой.')))+
  (rest.length?'<h3>Следующие цели</h3>'+rest.filter(q=>q!==target).slice(0,4).map(rowItem).join(''):'')+
  (done.length?details('Уже получилось · '+done.length,...done.map(q=>line(q.pic,q.title,'Готово','',icon('check')))):'')+
  (s.day>=15?villageDoor():'')+tastingDoor()+line('lab','Рецепты и технологии','Открыто '+s.recipes.length+' из '+D.products.length,'lab'),
  btn('upgrades','Стройка')+mainBtn(target?.action||(!rest.length&&s.league?'cup':'orders'),target?(target.from?'К породам':'Посмотреть цену'):!rest.length&&s.league?'К кубку':'К заказам'),
  'Выбирайте, что интересно вам')
}
function markOffer(key){
 const id=key+':'
 s.tips=[...s.tips.filter(t=>!String(t).startsWith(id)),id+s.day]
}
function dismissSuggestion(g){
 if(g.topic)markOffer(g.topic)
 if(!g.growth){
  const first={'build:works':'works1','build:lab':'lab1',shop:'cow2'}[g.action]
  if(first)markOffer('offer-'+first)
 }
 if(g.growth){
  markOffer('grow')
  markOffer('offer-'+g.growth)
 }
}
function optionalStep(title,action,site,topic){
 return {title,action,site,i:0,training:false,topic}
}

// Follow one chosen order across milking, the line, storage and dispatch.
// A bookmark is voluntary. It does not accept a contract or incur a fine.
function followed(){
 return s.focusOrder?s.orders.find(o=>o.id===s.focusOrder):null
}
function orderTask(o){
 const c=D.cover(s,o),title=stores(o.store).name,a=D.delivery(s,o)
 const go=(text,action,site='orders')=>({title:text,action,site,i:4,training:false,focus:title})
 if(!a.why)return go('Отправить · '+plural(o.q),'orderRoute:'+o.id+':'+a.route)
 if(!a.short)return go('Проверить дорогу','order:'+o.id)
 if(!c.missing)return c.at>=s.day*840?go('Ждем до утра','end'):go('Ждем ящики · '+eta(c.at),'fast','factory')
 const q=D.plan(s,o.p,c.missing),grade=D.standard(o)
 const best=q.quality<grade?D.plan(s,o.p,c.missing,true):q
 if(!best.why&&best.quality>=grade)return go('Выпустить · '+plural(c.missing),'cookFor:'+o.id,'factory')
 if(best.reason==='raw'){
  if(milkReady()&&D.nextAt(s)<s.day*840)return go('Молоко в пути','fast','farm')
  const cow=D.unmilked(s)[0]
  if(cow){
   if(D.feedNeed(s)>s.feed&&!D.harvestInfo(s).why)return go('Собрать корм','field','field')
   if(!D.milkInfo(s,cow.id).why)return go('Собрать молоко',s.cows.length>1?'farm':'cow:'+cow.id,'farm')
  }
  if(best.max)return go('Первая партия','cookFor:'+o.id,'factory')
 }
 return go('Проверить заказ','order:'+o.id)
}
function pinOrder(o){
 if(!o||isFirst())return ''
 const on=s.focusOrder===o.id
 const hint=o.accepted?'Заказ принят. Снять подсказку можно, обязательство останется.':
  on?'На карте виден следующий шаг. Обязательств нет.':'Аня покажет путь от молока до магазина. Следить можно без обязательств.'
 return '<div class="pin-order">'+btn('followOrder:'+o.id,icon(on?'check':'center')+(on?'Снять подсказку':'Следить за заказом'),'quiet')+small(hint)+'</div>'
}
function promiseReserve(p,release=false,fair=false){
 const held=D.stock(s,p,fair?95:0)-D.stock(s,p,fair?95:0,D.keepFor(s,p))
 if(!held)return ''
 const claims=D.promises(s,p).filter(q=>q.ready)
 const names=[...new Set(claims.map(r=>stores(r.o.store).name))].join(', ')
 return '<aside class="keep-stock'+(release?' warning':'')+'">'+row('<b>'+(release?'В продаже и резерв':'Отложено · '+plural(held))+'</b>',link('orders','К заказам'))+
  small((release?'Если продать обещанные ящики, их придется выпустить снова. Возможен штраф. ':'Эти ящики оставим для поставок. ')+names+'.')+
  (release?'<div data-reserve-warning>'+riskText(D.previewUse(s,fair?'fair':'spot',fair?[p,view.n||1,true]:[p,view.markup||0,true])?.risks||[])+'</div>':'')+
  btn('freeStock',release?'Снова отложить':'Включить резерв в продажу','quiet')+'</aside>'
}
function promisedDoor(){
 const promises=D.promises(s)
 if(!promises.length)return ''
 const placed=D.sum(promises,r=>r.ready),working=D.sum(promises,r=>r.queued),left=D.sum(promises,r=>r.left)
 const caption=(placed?'На складе '+placed+'. ':'')+(working?'В работе '+working+'. ':'')+(left?'Осталось сделать '+plural(left)+' из '+D.rawHold(s)+' л молока.':'Все обещанные ящики учтены.')
 return line('truck','Для магазинов · '+plural(placed+working+left),caption,'orders',flag('Проверить'))
}
function orderCover(o,c,a){
 const ready=Math.min(c.ready,o.q),wait=Math.min(o.q-ready,c.waiting),need=Math.max(0,c.litres-D.raw(s))
 const parts=Array.from({length:Math.min(o.q,20)},(_,i)=>'<i class="'+(i<ready?'ready':i<ready+wait?'working':'')+'"></i>').join('')
 const plan=c.missing&&D.plan(s,o.p,c.missing)
 const grade=plan&&!plan.why&&plan.quality<D.standard(o)
 const richer=grade?D.plan(s,o.p,c.missing,true):null
 const job=c.job,live=job&&job.start<=D.now(s)
 const watching=live?(job.type==='make'?'seeLine:':'seeRide:')+job.id:'logistics'
 const choice=c.missing===0?'Ящики уже в работе':
  need?'Еще '+need+' л молока':'Осталось выпустить '+plural(c.missing)
 const when=wait?'К '+eta(c.at)+' привезут '+plural(wait)+'. ':''
 const title=c.missing?'Нужно '+c.litres+' л. В танке '+D.raw(s)+' л.':'Повторный розлив не нужен.'
 return card(row('<b>'+choice+'</b>',flag('Готово '+ready+' из '+o.q)),o.q<=20?'<span class="case-track" aria-hidden="true">'+parts+'</span>':track(ready/o.q*100),
  small(when+title),c.held?small('Еще '+plural(c.held)+' на складе уже отложены для других магазинов.'):'',
  a.why==='Не подходит качество'?whyNote('На складе есть товар, но этому магазину нужно качество от '+D.standard(o)+'.'):'',
  wait?link(watching,job?.type==='make'?'К линии розлива':'Где партия?'):'',
  grade?(richer.quality<D.standard(o)?whyNote('Даже отборный продукт получит '+richer.quality+' из нужных '+D.standard(o)+'. Понадобится лучшее сырье.'):small('Выберем отборный розлив для качества от '+D.standard(o)+'.')):'',
  plan&&plan.why&&plan.reason!=='raw'?whyNote(plan.why):'')
}
function ticketForOrder(id,p,n,a,select=false){
 const o=orderFor(id)||followed()
 if(!o||o.p!==p||isFirst())return ''
 const c=D.cover(s,o),left=Math.max(0,c.missing-n)
 const missing=Math.max(0,a.litres-D.raw(s)),next=missing&&D.afterSupply(s,p,n,select)
 const supply=s.jobs.filter(j=>j.kind==='raw')
 const available=next&&!next.why?next:!a.why?a:null
 const message=!available?'Для заказа нужно выпустить '+plural(c.missing)+'.':available.quality<D.standard(o)?'Покупатель ждет качество от '+D.standard(o)+'.':
  left?'После этой партии нужно будет еще '+plural(left)+'.':c.missing<n?'Сверх заказа получится '+plural(n-c.missing)+'.':'Партии хватит для заказа.'
 const target=o.trial&&available?small(available.quality>=92?'Качества хватит для золотой отметки.':'До золотой отметки еще '+(92-available.quality)+' п. качества.'):''
 const when=c.at?'В работе до '+eta(c.at)+'. ':''
 const need=missing&&!next?'Не хватает '+missing+' л. ':''
 const delivery=missing&&supply.length?'В пути '+D.sum(supply,j=>j.qty)+' л. ':''
 const supplyText=next?next.lack?'После поставки в '+eta(next.at)+' потребуется еще '+next.lack+' л. ':
   'Молока хватит к '+eta(next.at)+'. ':supply.length&&missing?'Ближайшая машина в '+eta(supply[0].end)+'. ':''
 const later=s.inbound.filter(a=>a.kind==='raw').sort((a,b)=>a.day-b.day)[0]
 const booked=missing&&later?'Оплачено '+later.qty+' л, поставка на '+later.day+'-й день. '+(later.day>o.until?'Это позже срока заказа. ':!later.late&&D.sellers[later.i].risk?'Возможна задержка. ':''):''
 const ready=available?(next?'Если начать сразу после поставки, ящики будут на складе к ':'На складе к ')+eta(available.finish)+'. ':''
 const breakfast=D.breakfastOrder(s,o)
 const label=breakfast&&s.today.minutes<240?' к завтраку до 12:00':' до 22:00'
 const tip=breakfast&&s.today.minutes<240?'Позже кафе примет товар до 22:00 без витрины. ':''
 return line('truck',stores(o.store).name+', '+plural(o.q)+label,tip+when+need+delivery+supplyText+booked+ready+message,'order:'+o.id,flag(dayText(o.until)))+target
}

// A weekly goal uses existing production, wholesale and fair controls. The
// reminder is a preference for this week, with no order and no commitment.
function playingCup(){
 return !!s.league&&s.tips.includes('raceweek:'+s.league.start)
}
function cupTip(){
 const l=s.league
 if(!s.guide||!l||s.day<22||s.replay?.week===l.start||s.tips.includes('cup:'+s.day)||s.jobs.length||s.building||
    s.orders.some(o=>o.accepted)||s.today.minutes>680||s.today.spot.includes(l.p)||D.unmilked(s).length)return
 if(!playingCup()&&![2,5].includes(s.day-l.start))return
 if(!D.stock(s,l.p)&&(D.raw(s)<Math.max(D.shift(s).milk,D.rawHold(s))+pr(l.p).raw||!D.plan(s,l.p).max))return
 return optionalStep('Кубок · '+pr(l.p).name,'cupPlan','orders','cup')
}
function cupChase(){
 const board=D.standings(s,true),leader=Math.max(...board.sold.slice(1))
 const rival=D.rivals[board.sold.indexOf(leader,1)-1]
 const ours=board.sold[0]
 const gap=ours>leader?'Впереди на '+plural(ours-leader):ours===leader?'Равный счет':'До обгона '+plural(board.need)
 return card(row('<b>Сейчас · '+gap+'</b>',flag('До дня '+s.league.until,'yellow')),
  '<div class="chase">'+[[ours,img('barn','cameo'),'Моя ферма'],[leader,cameo(rival.id+4),rival.name]].map(([n,art,t])=>
  '<div>'+art+'<div><b>'+t+'</b>'+track(100*n/Math.max(1,ours,leader))+'</div><b>'+n+'</b></div>').join('')+'</div>',
  small('На счет идут доставленные ящики. Соседи закончат продажи вечером.'))
}
function cupDoor(){
 const l=s.league
 if(!l||s.replay?.week===l.start)return ''
 return line('market','Куда отвезти товар недели?',pr(l.p).name+' · сравните опт и ярмарку, пока идут торги.','cupPlan',flag('Сравнить'))
}
function cupPlan({pick=0,instant=false,receipt}){
 const l=s.league
 if(!l)return cup()
 const p=l.p,offer=Routes.cupIdeas(s),choices=offer.options
 const label=a=>a.key==='fair'?'Ярмарка':a.key==='spot'?'Опт':'Ярмарка и опт'
 const title='Продажи на кубок',pic='p'+p
 const remind=playingCup()
 const reminder=btn('watchCup',icon(remind?'check':'star')+(remind?'Напоминать до финала · да':'Напоминать до финала'),'quiet cup-watch'+(remind?' selected':''))
 const header=(receipt?'<div class="delivery-receipt" role="status">'+img('truck')+'<span><b>'+safe(receipt.title)+'</b>'+small(safe(receipt.detail))+'</span></div>':'')+line(pic,article(p),plural(D.stock(s,p))+' на складе · '+D.raw(s)+' л в танке','market:'+p,flag('Цены'))
 const a=choices[pick]||choices[0]
 view.cupTicket=JSON.stringify(a||null)
 if(offer.delivery){
  const {o,until,out,moves}=offer.delivery
  const discl=moves.some(m=>m.action==='buy')?'С закупками':'Свои запасы'
  return sheet(title,pic,header+
   card(row('<b>Сначала в магазин</b>',flag('На сегодня · '+offer.count,'yellow')),
    line('p'+o.p,stores(o.store).name+' · '+plural(o.q),pr(o.p).name,'order:'+o.id,flag(eta(until))),
    count(discl+' · расходы',rub(out)),
    small('Проверим один обязательный заказ. После рейса вернемся к кубку и пересчитаем остатки.'))+
   pursuitNotice(p)+cupChase()+reminder,
   btn('planner','Все заявки')+mainBtn('reviewPlan:1:'+o.id,'Проверить рейс'))
 }
 if(!a)return sheet(title,pic,header+note(offer.why)+pursuitNotice(p)+cupChase()+reminder,btn('cup','В лигу')+mainBtn(offer.action,offer.label))
 const max=Math.max(...choices.map(x=>x.sold))
 const cards=choices.map((q,i)=>{
  const name=label(q),lead=choices.length>1?(i===0?'Больше прибыли':q.sold===max&&choices[0].sold<max?'Больше очков':q.litres<choices[0].litres?'Меньше молока':''):''
  const body='<span><b>'+name+'</b>'+small((lead?lead+' · ':'')+(q.n?q.litres+' л':'со склада'))+'</span><span><b>'+plural(q.sold)+'</b>'+small('+'+rub(q.net))+'</span>'
  return btn('cupRoute:'+i,body,'chase-option'+(a===q?' chosen':''),false,(a===q?'Выбрано. ':'')+name+', '+plural(q.sold)+', прибыль '+rub(q.net))
 }).join('')
 const q=a.pace[0],leader=Math.max(...a.pace.slice(1)),rank=1+a.pace.filter(x=>x>q).length
 const rival=D.rivals[a.pace.indexOf(leader,1)-1]
 const next=q>leader?'Будем впереди на '+plural(q-leader):q===leader?'Поделим первое место':'До обгона останется '+plural(leader-q+1)
 const weather=D.sky(s)
 return sheet(title,pic,header+row('<b>Сколько продадим?</b>',flag('Ящики и прибыль'))+
  '<div class="chase-list">'+cards+'</div>'+
  card(row('<b>'+label(a)+'</b>',flag(eta(a.until))),
   a.n?small('Выпустим '+plural(a.n)+(a.select?' отборного качества':'')+' из '+a.litres+' л. В танке останется '+(D.raw(s)-a.litres)+' л.'):small('Все уже на складе. Розлив не понадобится.'),
   a.held?small('Из этой партии отложим для магазинов '+plural(a.held)+'. Остальное продадим сегодня.'):'',
   a.fair?count('Ярмарка · '+plural(a.fair),rub(a.fairUnit)+' за ящик'):'',
   a.wholesale?count('Опт · '+plural(a.wholesale),rub(a.unit)+' за ящик'):'',
   count('Потратим на розлив и место',rub(a.price+a.fee)),
   count('Получим от покупателей',rub(a.value)),
   count('В кассе после продажи',rub(a.cash)),
   count('Прогноз к вечеру',rank+' место'),
   small('У нас будет '+plural(q)+', у фермы «'+rival.name+'» — '+leader+'. '+next+', если больше ничего не продавать.'),
   tabs([['pace:0','На карте'],['pace:1','Сразу к итогу']],'pace:'+Number(instant)),
   small(instant?'Розлив и торги пройдут сразу после подтверждения.':'За работой можно следить на карте. Нажмите на грузовик у задания, чтобы остановить план.'))+
  pursuitNotice(p)+cupChase()+reminder+
  details('Откуда взялись цифры?',
    small('На ярмарку пускают с качеством от 95. Вечером на площади больше покупателей.'+((weather.rain||weather.snow)&&D.district(s,3)<3?' Из-за непогоды на улице меньше людей.':'')),
    small('Оптовики сравнивают цены у всех ферм. Подобрали цену, при которой разойдется партия. Наценка может быть ниже, чем у соседей.'),
    small('Для расчета прибыли вычитаем из выручки себестоимость проданных ящиков и плату за место. Деньги за часть сырья вы уже отдали раньше.'),
    small('Ящики и молоко для принятых заказов оставляем. Без новых закупок.'),
    ...a.moves.map(stepRows)),
  btn('cup','В лигу')+mainBtn('sellCup','Продать · '+plural(a.sold)),pr(p).name+' · до дня '+l.until)
}
function runCup(){
 if(view.id!=='cupPlan'||journey)return
 const a=Routes.cupIdeas(s).options[view.pick||0]
 if(!a||JSON.stringify(a)!==view.cupTicket){
  update({pick:0},false);return toast('Условия изменились. Проверьте цены еще раз.','market',true)
 }
 dispatchMoves(a.moves,a.sold)
}

function pursuitNotice(p){
 const push=s.today.pursuit
 if(!push||p!==push.p)return ''
 const a=s.rivals[push.foe],name=D.rivals[push.foe].name
 const stock=a.stock[p]?'Предлагают '+plural(a.stock[p])+' по '+rub(Math.round(a.rates[p]*D.quote(s,p)))+'.':'Сегодня все распродано.'
 return card(person(4+a.id,name,'Борьба за кубок · до дня '+push.until,flag('Акция','yellow')),
  small('После вашего успеха в лиге соседи отвели больше места на линии под товар недели и дали скидку до '+push.discount+'%. '+stock))
}
