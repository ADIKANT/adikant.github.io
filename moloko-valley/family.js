// Family-facing screens. Inventory, payments and reservations always come from Dairy.
const ingredient=(i,label='')=>'<i class="food-portrait" style="background-image:url('+asset('pantry')+');background-position:'+(i%4)*100/3+'% '+Math.floor(i/4)*50+'%" '+(label?'role="img" aria-label="'+safe(label)+'"':'aria-hidden="true"')+'></i>'
const randSeed=()=>globalThis.crypto?.getRandomValues?.(new Uint32Array(1))[0]??Date.now()
const nicknameInput=name=>'<div class="pet-name">'+fieldInput('nickname','Кличка коровы',name,18)+btn('renameRandom',icon('shuffle'),'square',false,'Предложить другую кличку')+'</div>'
const breedStories=[
 'Порода родом из Нидерландов и северной Германии. Ее ценят за большой объем молока. В игре это удачный выбор для розлива.',
 'Родина породы — остров Джерси. Эти небольшие коровы знамениты жирным молоком. Из него удобно делать сливки и сметану.',
 'Порода из шотландского графства Эйр. Хорошо использует пастбища. В долине меньше теряет в удое в непогоду.',
 'Порода из долины реки Симме в Швейцарии. Симменталов разводят ради молока и мяса. Здесь они быстрее осваивают навыки.',
 'Порода появилась на Русском Севере, в районе Холмогор. В игре эти коровы легче переносят морозы.',
 'Выведена в Ярославской области. У коров этой породы часто белая голова с темными кругами вокруг глаз. В игре они экономно расходуют корм.'
]
function speakerOptions(){
 return details('Громкость и голос Ани',
  small('Динамик включает запись Ани. Нажмите еще раз, чтобы остановить голос. Системное чтение запускается отдельно и только на один раз.'),
  ...Object.entries({music:'Музыка',nature:'Природа',fx:'Действия',voice:'Голос Ани'}).map(([k,title])=>{
   const val=s.mix?.[k]??GameAudio.presets[k]
   return '<label class="volume-row"><span>'+title+'</span><input type="range" min="0" max="100" data-volume="'+k+'" value="'+val+'"><output>'+val+'%</output></label>'
  }),btn('speak:welcome',icon('sound')+' Послушать Аню','quiet demo-voice'),'<div class="device-choice" data-preview>'+deviceButton(true)+'</div>')
}
function speakMission(){
 cancelMapPrompt()
 const g=guideStep(),cmd=g.action.split(':')[0],spoken=mapCue(g)
 if(spoken)return GameAudio.speak(spoken,'','speakTask')
 let key=voiceKey(cmd,g.action.split(':')[1])
 if(cmd==='cow')key=D.cow(s,+g.action.split(':')[1])?.lastFeed===s.day?s.buildings.barn>=2?'machine':'milk':'feed'
 if(!Object.hasOwn(AnyaLines,key))key=({plant:'factory',factory:'factory',orders:'orders',farm:'farm',warehouse:'warehouse',field:'field',lab:'lab'})[g.site]||'morning'
 if(cmd==='fast')key='watch'
 GameAudio.speak(key,'','speakTask')
}
function compareCows(b,coat){
 const fields=[['Удой','yieldL',27,' л'],['Жир','fat',5.4,'%'],['Корм','feed',22,' кг']]
 return '<div class="compare-breeds"><div class="breed-grid breed-keys"><span>Порода</span>'+fields.map(([k])=>'<span>'+k+'</span>').join('')+'<span>Цена</span></div>'+
 D.breeds.map((r,i)=>btn('selectCow:'+i,'<span>'+pictureCow(makePortrait(i,coat))+'<b>'+r.name+'</b></span>'+
  fields.map(([,key,max,u])=>'<span>'+num(r[key])+u+'<i style="--v:'+Math.round(r[key]/max*100)+'%"></i></span>').join('')+
  '<strong>'+rub(r.cost)+'</strong>','breed-grid'+(b===i?' picked':''),false,r.name+', '+r.yieldL+' л, жирность '+num(r.fat)+'%, корм '+r.feed+' кг, '+rub(r.cost))).join('')+'</div>'+
  small('Показатели за один день в игре. Выберите строку, чтобы познакомиться с породой.')+
  '<div class="choice-portrait">'+pictureCow(makePortrait(b,coat),'happy')+'<div><b>'+D.breeds[b].name+'</b>'+small(D.breeds[b].about+' '+breedAdvice(b))+small('Больше всего любит '+treatCase(D.purchaseInfo(s,b).favorite)+'.')+btn('coat','Сменить окрас','link')+'</div></div>'+
  details('Откуда эта порода?',breedStories[b],small('Удой зависит от ухода, здоровья, питания и погоды. Цифры в таблице относятся к игре.'))
}
function yardDoor(){
 const litter=D.litter(s),left=litter.filter(a=>!a.found).length
 return line('shed','В загоне '+plural(D.beds(s),'место','места','мест'),left?'После ветра остался мусор. Поможем стаду?':'Погладить коров, заглянуть во двор','yard',flag(left?'Убрать · '+left:'Осмотреть',left?'yellow':''))
}
function cleanItem(a){
 const shape=[
 '<path d="M7 42L33 24L43 9M22 32L19 16M32 24L46 24" stroke="#88431d" stroke-width="6" stroke-linecap="round"/><path d="M9 42L33 24L43 9M22 32L19 16M32 24L46 24" stroke="#cb8140" stroke-width="2"/><path fill="#6fa42d" stroke="#376323" stroke-width="2" d="M19 19Q6 20 6 6Q19 5 19 19M25 27Q21 11 34 9Q36 23 25 27"/>',
 '<path fill="#fff9eb" stroke="#91583a" stroke-width="2" d="M5 20L15 9L26 14L35 7L44 17L41 32L33 45L16 41L7 31Z"/><path stroke="#c5ac91" stroke-width="2" fill="#cec5af" d="M6 20L24 27L15 10M26 14L24 26L43 18M41 32L24 27L33 43M24 28L10 31L16 41"/>',
 '<path fill="#d7a257" stroke="#734423" stroke-width="2.6" d="M14 6L25 10L37 6L33 15Q51 31 43 42Q23 48 8 41Q4 33 18 14Z"/><path d="M16 16L36 15M11 30L18 33M41 36L34 39" stroke="#74492c" stroke-width="3"/><path d="M29 21L24 40M28 28L22 21M27 31L36 23M25 35L18 28" stroke="#fff4bd" stroke-width="3" stroke-linecap="round"/>'
 ][a.i]
 const slot=(a.i+Math.floor(D.roll(s.seed,s.day,853)*3))%3
 const x=12+slot*33+10*D.roll(s.seed,s.day,a.i,379),y=43+12*D.roll(s.seed,s.day,a.i,395)
 if(a.found)return '<span class="yard-taken" aria-hidden="true" style="left:'+x+'%;top:'+y+'%">'+icon('check')+'</span>'
 return '<button type="button" class="pick-waste" data-act="tidy:'+a.i+'" style="left:'+x+'%;top:'+y+'%;animation-delay:-'+slot+'s" aria-label="Убрать · '+a.name+'"><svg aria-hidden="true" viewBox="0 0 52 52">'+shape+'</svg></button>'
}
// Focus belongs to this visit. It never changes the order in the save.
let locatedCow=null
function collar(c){
 const colors=['#dc5435','#12886e','#3774c2','#d74271','#8561c9','#ecaa27']
 const i=Math.abs(c.id)%colors.length
 return '<i class="collar" aria-label="Ошейник № '+c.id+'" style="--band:'+colors[i]+'">'+c.id+'</i>'
}
function careList(){
 if(s.pasture)return s.cows.slice()
 const next=D.careNext(s)
 const priority=c=>c.lastMilk===s.day?4:c===next&&(c.lastFeed===s.day||c.lastCare===s.day)?0:c.unfed||c.health<80?1:c.lastFeed===s.day?2:3
 return s.cows.slice().sort((a,b)=>priority(a)-priority(b)||a.health-b.health||a.trust-b.trust)
}
function yard(){
 if(!s.buildings.barn)return buildPage({key:'barn'})
 const l=s.buildings.barn,next=D.buildInfo(s,'barn'),items=D.litter(s),left=items.filter(a=>!a.found)
 const names=['','Лужайка у сарая','Двор с поилкой','Пастбище с навесом']
 const animals=s.cows.map(c=>btn('cow:'+c.id,'','yard-animal',false,'К корове '+cowName(c)+', номер '+c.id)+
  '<span class="yard-tag" aria-hidden="true">'+collar(c)+cowName(c)+'</span>').join('')
 const weather=D.climate(s),n=s.cows.filter(c=>c.lastCare===s.day).length
 return sheet('Наш загон','shed','<div class="yard-scene"><div id="paddock"><canvas aria-hidden="true"></canvas>'+animals+'</div>'+
  (items.length?'<div class="yard-edge season-'+weather.season+'" style="--shade:'+Math.min(.65,weather.night*.52+weather.rain*.23)+'">'+items.map(cleanItem).join('')+'</div>':'')+'</div>'+
  row('<b>'+(names[l]||'Двор у фермы')+'</b>',flag(s.cows.length+' из '+D.beds(s)))+
  '<div class="yard-hint">'+icon('heart')+'<div>'+small('Проведите пальцем по спинке или нажмите на корову, чтобы подойти поближе.')+'<b id="yardCare" aria-live="polite">Сегодня погладили '+n+' из '+s.cows.length+'</b></div></div>'+
  (left.length?card(row('<b>Наведем порядок</b>',flag((3-left.length)+' / 3')),small('Нажмите на находки в траве. За чистый двор все стадо получит +5 к настроению.'),group(...left.map(a=>btn('tidy:'+a.i,a.name)))):items.length?note('Спасибо! Во дворе чисто. Коровы довольны.'):'')+
  (l<3?line('tools','Следующее улучшение',names[l+1]+'. Мест для коров — '+[0,2,5,12][l+1]+'. Больше комфорта и защита от непогоды.','build:barn',flag(rub(next.cost))):''),
  btn('farm','К стаду')+(l<3?mainBtn('build:barn','Расширить загон'):mainBtn('shop','К породам')),
  D.seasons[weather.season]+' · '+weather.name+' · '+weather.temp+'°C')
}
function careFor(id,play=false){
 const c=D.cow(s,id),before=c?.trust
 if(!D.pet(s,id))return
 if(play)sound('moo',id)
 refresh(c.name+' · '+(c.trust>before?'доверие +'+(c.trust-before):'полное доверие!'),'cow')
}
function strokeYard(id){
 if(view.id!=='yard')return
 const c=D.cow(s,id),before=c.trust
 sound('moo',id)
 const cared=D.pet(s,id)
 if(cared){persist();hud()}
 const n=s.cows.filter(c=>c.lastCare===s.day).length
 const reply=!cared?'сегодня уже гладили':c.trust>before?'доверие +'+(c.trust-before):'полное доверие'
 $('#yardCare').textContent=c.name+', '+reply+'. Погладили '+n+' из '+s.cows.length+'.'
}
function rawDoor(){
 if(s.day<2||!s.total.ship)return ''
 const a=D.rawQuote(s)
 return line('milk','Сыроварня по соседству',a.why||'Заберут до '+a.cap+' л. Расчет сразу, везти не нужно.','surplus',flag(a.why?'Условия':'Продать',a.why?'subtle':''))
}
function surplus({n=0,release=false}){
 const cap=D.rawQuote(s,1,release).cap,qty=Math.max(1,Math.min(n||cap,cap)),a=D.rawQuote(s,qty,release)
 const control='<div class="amount">'+btn('rawQty:'+(qty-1),icon('minus'),'square',qty<=1,'На литр меньше')+'<b>'+qty+' л</b>'+btn('rawQty:'+(qty+1),icon('plus'),'square',qty>=cap,'На литр больше')+btn('rawQty:'+cap,'Все','link')+'</div>'
 return sheet('Соседняя сыроварня','milk',hero('milk','Молоко без розлива',rub(a.unit)+' за литр',small('Самовывоз. Деньги поступят сразу. Готовая продукция обычно приносит больше.'))+
  metrics(['В танке',a.total+' л'],['Для заказов',Math.min(a.hold,a.total)+' л'],['Можно продать',a.cap+' л'])+
  (a.hold?note(release?'Включили молоко для заказов. Перед продажей проверим остаток.':'Заказам нужно '+a.hold+' л с учетом готовых ящиков и партий в цехе.')+link('freeStock',release?'Сохранить резерв':'Включить резерв в продажу'):'')+
  (a.why?whyNote(a.why):card(control,'<input id="rawVolume" aria-label="Сколько литров продать" type="range" min="1" max="'+cap+'" value="'+qty+'">',count('После сделки останется',(a.total-qty)+' л'),count('Вы получите',rub(a.value)),count('После вычета затрат',priceText(a.value-a.cost))))+
  small('Сыроварня сегодня берет до '+a.daily+' л. Уже продали '+a.sold+' л. Завтра цена и объем могут измениться.'),
  btn('factory','В цех')+mainBtn(a.why?'warehouse':'sellMilk:'+qty,a.why?'На склад':kidAction('bottle','Продать '+qty+' л · '+rub(a.value))))
}
function visitSummary(v){
 const person=D.locals[v.who],c=D.cow(s,v.id)
 const offers={
  cow:['Новое пастбище','Предлагаю '+rub(v.price)+' за корову по кличке '+(c?cowName(c):'Зорька')+'. Она будет жить у нас. При желании заберете ее обратно.','cow'],
  trade:['Сено в обмен на молоко','Хочу приготовить творог. Давайте обменяем 8 л молока на 32 кг сена? Подвезу через 18 минут.','hay'],
  hay:['Сено с дальнего луга','Привезу вам 40 кг сена за 220 ₽. Буду у ворот через 18 минут.','hay'],
  ride:['Попутная машина','Еду в город. Сегодня все сборные рейсы обойдутся на 15% дешевле обычной цены.','truck'],
  raw:['Большая варка сыра','Сегодня возьмем еще до 55 л сверх обычного объема. Сыроварня предложит лучшую цену. Сколько продать, решаете вы.','milk']
 }
 const [title,text,pic]=offers[v.type]
 const last=v.lastDeal
 const recall=last&&({trade:'Помните, как мы меняли сено на молоко?',hay:'В прошлый раз мы договорились о сене.',ride:'В прошлый раз мы договаривались о попутной машине.',raw:'Помните нашу договоренность с сыроварней?'})[last.type]
 return {title,text:recall?recall+' '+text:text,pic,person}
}
function visitDoor(){
 const v=s.visit
 if(v&&!v.taken){
  const a=visitSummary(v)
  return line(a.pic,a.person.name+' · '+a.title,'Только сегодня. Можно отказаться без штрафа.','neighborsPage',flag('В гости','yellow'))
 }
 return (s.away?.length||s.movingCow||v)?line('barn','Соседние дворы',s.movingCow?'Переезд после закрытия дня':s.away?.length?'Можно вернуть корову домой':'Предложение принято','neighborsPage',flag('Открыть')):''
}
function neighborsPage({confirm=false,cowId}){
 const v=s.visit,a=v&&visitSummary(v),who=s.away?.find(x=>x.cow.id===cowId)
 if(who)return sheet('Вернуть домой','cow',card(pictureCow({...who.cow,id:-1},'happy'),'<h2>'+cowName(who.cow)+'</h2>',small('Доверие '+who.cow.trust+' · уровень '+D.cowLevel(who.cow)+'. Навыки и характер сохранились.'),whyNote(D.returnWhy(s,cowId))),btn('back','Отмена')+mainBtn('buyBack:'+cowId,'Вернуть · '+rub(who.back),!!D.returnWhy(s,cowId)))
 const move=D.moveOffer(s)
 const main=v&&!v.taken?card(row('<b>'+a.person.name+' · '+a.person.farm+'</b>',flag('До вечера','yellow')),line(a.pic,a.title,a.text),
  move?note('Переезд состоится после смены, когда молоковоз заберет молоко. Для возвращения нужны свободное место и '+rub(move.back)+'.'):'',
  move&&confirm?whyNote('С завтрашнего дня вы будете получать меньше молока. Точно согласны?'):'',
  v.type==='trade'&&D.rawHold(s)>D.raw(s)-8?whyNote('После обмена может не хватить молока для заказов.'):'',
  whyNote(D.offerStatus(s)),mainBtn(move&&!confirm?'askMove':'visitYes',move&&!confirm?'Обсудить переезд':move?'Подтвердить переезд':'Согласиться',!!D.offerStatus(s))):''
 return sheet('Соседи','barn',outdoorStrip('fair')+main+(v?.taken?note(s.movingCow?'Договорились о переезде. До конца дня можно передумать.':'Сделка заключена. Спасибо за помощь!'):'')+
  (s.movingCow?btn('cancelMove','Отменить переезд'):'')+(s.away||[]).map(x=>line('cow',cowName(x.cow),D.locals[x.who].farm+' · вернуть за '+rub(x.back),'bringHome:'+x.cow.id,flag('Заглянуть'))).join('')+rawDoor(),mainBtn('close','На карту'))
}
function investmentSummary(q){
 if(!q.payback)return 'С нынешним стадом пока можно сэкономить на стройке.'
 return 'Экономия около '+rub(q.saving)+' в день. Вложения вернутся примерно за '+days(q.payback)+'.'
}
function investmentLesson(key){
 const plan=D.forageBudget(s),q=plan[key],mill=key==='mill'
 if(!q)return ''
 const {before:a,after:b}=q
 return card('<b>Для вашего стада</b>',
  small('На день нужно '+plan.daily+' кг. '+(mill?'При точном помоле':'За обычный покос')+' получим '+b.qty+' кг вместо '+a.qty+' кг. '+
  (b.bought?'Если в запасе пусто, останется докупить '+b.bought+' кг.':'Одного сбора хватит на день.')),
  small(investmentSummary(q)),
  details('Как посчитали?',small('Берем сегодняшний урожай. Излишек оставляем на следующие дни. Если корма мало, считаем недостающие килограммы по цене соседей — '+rub(plan.unit)+' за кг. Они продают по 40 кг. Сезон, цены и размер стада изменят срок.'+(mill?' Учитываем еще 10 ₽ в день на содержание. Для максимальной прибавки нужен точный помол.':''))))
}
function forageExplanation(){
 const a=D.forageEffect(s)
 const rule='За каждый балл выше 92 к множителю базового удоя добавляется 0,003. За каждый балл ниже 92 вычитается столько же. При качестве 100 прибавка равна 0,024.'
 if(!s.feed||!a.cows)return rule+(a.cows?'':' Сегодня все уже поели или отдали молоко.')
 const actual=a.capped&&a.grade>92&&!a.delta?'Удой уже на пределе.':!a.delta?'После округления литров столько же.':
  'При качестве '+num(a.grade)+' получится '+a.total+' л, при 92 было бы '+a.base+' л.'
 return rule+' Прогноз обычной дойки для тех, кто еще не ел. '+actual
}
function feedLesson(){
 const {daily,need,inbound,arrival,shortage,field,mill}=D.forageBudget(s)
 const grade=s.feedGrade??92,full=Math.floor(Math.max(0,s.feed+inbound-need)/daily)
 const rough=!s.feed?'Как выбрать сено':grade>=95?'Отборное сено':grade>=90?'Хорошее сено':'Обычное сено'
 const wait=need>s.feed&&inbound
 const title=shortage?'Сегодня не хватает '+shortage+' кг':wait?'Корм уже едет':full?'После завтрака хватит еще на '+days(full):'Завтра понадобится корм'
 const cut=D.harvestInfo(s)
 const can=!cut.why&&cut.today
 const tip=shortage?(can?(cut.qty>=shortage?'Сегодня достаточно одного покоса.':'После обычного покоса останется докупить '+(shortage-cut.qty)+' кг.'):'Проверьте поставку на сегодня. Привоз завтра не поможет с ужином.'):
  wait?'Дождитесь разгрузки перед кормлением.':full?'Пока покупать корм не нужно.':'Можно заготовить сено заранее.'
 return card('<b>'+title+'</b>',small('Стадо съедает '+daily+' кг в день. '+(inbound?'К '+eta(arrival)+' привезут '+inbound+' кг. ':'')+tip),
  wait?link('fast','К ближайшему событию'):'',
  details(rough+' · как это влияет на молоко?',small('Качество смеси зависит от веса каждой порции. После обычного покоса у сена 94 балла.'+(s.feed?' В запасе '+num(grade)+' из 100.':'')+' '+forageExplanation())))+
  (field?line('hay',s.buildings.field?'Улучшить поле':'Зачем свое поле?',field.before.qty+' кг за '+rub(field.before.cost)+' сейчас. После покупки — '+field.after.qty+' кг за '+rub(field.after.cost)+' за сбор. '+investmentSummary(field),'build:field',flag(rub(field.invest))):'')+
  (!s.buildings.field?small('Свой участок открывает мельницу. За точный помол можно собрать больше корма.'):'')+
  (mill&&s.buildings.field?line('mill',s.buildings.mill?'Улучшить мельницу':'Зачем мельница?','При точном помоле получим еще '+(mill.after.qty-mill.before.qty)+' кг к одному сбору. '+investmentSummary(mill),'build:mill',flag(rub(mill.invest))):'')
}

// Re-evaluate the selected product, quantity and bottling option every
// time. "In production", "on the way" and "no slots today" are distinct.
function productionCoach({p=0,n=1,select=false,forOrder}){
 const a=D.plan(s,p,n,select),t=pr(p),unit='На ящик нужно '+t.raw+' л. '
 if(a.reason==='recipe')return 'Сначала откройте этот рецепт в лаборатории. До оплаты можно бесплатно смешать пробу.'
 const offer=!forOrder&&s.editions?.[p]&&D.pickupInfo(s,p)
 if(offer&&!offer.why)return 'Есть готовый ящик по письму. «'+offer.name+'» заплатит '+rub(offer.value)+'. Нажмите «Самовывоз» внизу.'
 if(a.queue){
  const making=s.jobs.some(j=>j.type==='make'&&j.lot?.p===p)
  const next=!a.line?'Новые места появятся утром.':a.max?'Можно добавить еще '+plural(a.max)+'.':'Повторять заказ не нужно.'
  return (making?'В работе':'По дороге на склад')+' · '+plural(a.queue)+'. На складе к '+eta(a.readyAt)+'. '+next
 }
 if(!a.line)return 'Дневной лимит исчерпан. Новая партия будет доступна утром. А сейчас проверьте заказы.'
 if(a.max&&n>a.max)return 'Сейчас можно выпустить '+plural(a.max)+'. Выберите меньшую партию.'
 if(a.reason==='space')return 'На складе нет свободных мест. Отправьте готовые ящики магазинам или расширьте холодильник.'
 if(a.reason==='cash')return 'Для розлива не хватает '+rub(a.fee-s.cash)+'. Проверьте, что можно продать со склада.'
 if(a.reason==='raw'){
  const need=-a.after
  const trucks=s.jobs.filter(j=>j.kind==='raw')
  if(trucks.length){
   let left=need,etaTime
   for(const j of trucks){left-=j.qty;etaTime=j.end;if(left<=0)break}
   return 'Не хватает '+need+' л. '+(left>0?'К '+eta(etaTime)+' привезут '+(need-left)+' л. Понадобится еще '+left+' л.':'Молоко уже в пути. К '+eta(etaTime)+' хватит на партию. Нажмите перемотку на карте.')
  }
  const cows=D.unmilked(s),choice=cows.some(c=>!D.milkInfo(s,c.id).why)
  const next=choice?'Можно подоить корову на ферме.':cows.length?'Проверьте корм и место в танке.':'Стадо отдыхает. Молоко можно купить у соседей.'
  return 'Для партии нужно '+a.litres+' л. Не хватает '+need+' л. '+next
 }
 if(a.blend)return 'Выбран свой рецепт. На партию уйдет '+a.litres+' л. Ящики поступят на склад к '+eta(a.finish)+'.'
 if(a.busyUntil>D.now(s))return 'Сейчас разливают другой продукт. Можно встать в очередь. Начнем в '+eta(a.busyUntil)+'.'
 if(!p&&!s.buildings.works&&n===1&&a.max>=2&&!forOrder)return unit+'Молока и места хватит сразу на '+plural(a.max)+'. Выберите количество перед розливом.'
 return unit+'Сейчас можно выпустить '+plural(a.max)+'. Выбранная партия будет на складе к '+eta(a.finish)+'.'
}

// Show a small explanation once per topic. Closing it only changes this farm's tutorial state.
function saleHint(p,mark){
 const {all,best,volume}=D.priceOptions(s,p,view.release),a=all[(mark??0)+25]
 if(a?.tooLate)return 'Если срок истекает сегодня, последний выезд на оптовый рынок в '+formatTime(839-(a.end-D.now(s)))+'.'
 if(!best||!a)return 'Сравните доступный остаток с заказами магазинов.'
 if(a.n<volume.n&&volume.markup<a.markup)return 'Если снизить цену, можно продать еще '+plural(volume.n-a.n)+'. Сравните прибыль.'
 if(best.markup>a.markup&&best.n===a.n)return all.some(b=>b.markup>best.markup&&b.n<a.n)?
  'Эту партию купят и дороже. Где начнет падать спрос?':'Покупателей хватит и при более высокой цене.'
 if(best.markup===a.markup)return 'Сравните оплату на оптовом рынке с выгодой от доставки в магазин.'
 return 'Больше проданных ящиков не всегда дают больше прибыли. Сравните два предложения.'
}
function coachCard(id){
 if(!s?.guide||s.day<2||s.tips.includes('help:'+id)||id==='market'||id==='factory'&&(view.forOrder||D.edition(s,view.p)?.enabled))return ''
 if(id==='tour'&&view.confirm&&view.ids?.some(i=>orderFor(i)?.festival))return ''
 const hints={
  orders:s.day<4?'Свободный заказ можно пропустить. Если пообещали поставку, проверьте срок. За опоздание есть штраф.':'Сначала выполните обещания. Несколько близких заказов можно объединить в один рейс.',
  warehouse:'Сначала отгружаем партии с коротким сроком. Сегодня последний день? Ищите покупателя до закрытия дня.',
  factory:id==='factory'?productionCoach(view):'',
  tour:view.confirm?'Посмотрите, что останется после оплаты рейса. Если все подходит, отправляйте машину.':view.ids?.length>1?'Магазины уже в маршруте. Можно поменять очередность или сразу проверить рейс.':'Добавьте магазины. Порядок остановок влияет на расходы и время в дороге.',
  market:'Когда у магазина полная полка, он не заказывает товар. Проверьте оптовую цену или дождитесь утра.',
  spot:id==='spot'?'<span class="sale-hint">'+saleHint(view.p??0,view.markup)+'</span>':'',
  buy:'Недорогой товар может приехать только завтра. Сравните дату поставки со сроком заказа.',
  lab:!s.buildings.lab?'В лаборатории откроются новые продукты. А пока можно бесплатно пройти опыт с Аней.':
   s.research?s.day>=s.research.ready?'Опыт завершен. Внедрите технологию, чтобы применить ее в цехе.':'Лаборатория занята до дня '+s.research.ready+'. Пока можно сравнивать бесплатные образцы.':
   'В пробной кухне можно сравнить два образца по письму магазина. Молоко и деньги потратим только после подтверждения.',
  planner:'Сначала посмотрите план без покупок. Если чего-то не хватает, разрешите закупки и сравните итог.',
  staff:D.staff.some(a=>s.staff[a.id])?'Проверьте, кто вышел на смену. За начатую смену платим, даже если закончить ее раньше.':'Начните с одного помощника. Платим за смену, даже если все сделали сами.',
  build:view.key==='barn'?'Расширение дает больше мест и помогает коровам легче переносить непогоду.':'Новая постройка может увеличить стоимость содержания. Оставьте деньги на утро.'
 }
 const message=hints[id]
 if(!message)return ''
 return '<aside class="coach">'+friendPortrait()+'<span>'+message+'</span>'+btn('gotIt:'+id,icon('check'),'coach-dismiss',false,'Понятно, больше не показывать этот совет')+'</aside>'
}
