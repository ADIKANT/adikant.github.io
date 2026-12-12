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
  small('Голос звучит только по кнопке с динамиком. Нажмите еще раз, чтобы остановить.'),
  ...Object.entries({music:'Музыка',nature:'Природа',fx:'Действия',voice:'Голос Ани'}).map(([k,title])=>{
   const val=s.mix?.[k]??GameAudio.presets[k]
   return '<label class="volume-row"><span>'+title+'</span><input type="range" min="0" max="100" data-volume="'+k+'" value="'+val+'"><output>'+val+'%</output></label>'
  }),btn('speak:welcome',icon('sound')+' Послушать Аню','quiet demo-voice'))
}
function speakMission(){
 const g=guideStep(),cmd=g.action.split(':')[0]
 let key=voiceKey(cmd)
 if(cmd==='cow')key=D.cow(s,+g.action.split(':')[1])?.lastFeed===s.day?s.buildings.barn>=2?'machine':'milk':'feed'
 if(!Object.hasOwn(AnyaLines,key))key=({plant:'factory',factory:'factory',orders:'orders',farm:'farm',warehouse:'warehouse',field:'field',lab:'lab'})[g.site]||'morning'
 if(cmd==='fast')key='watch'
 GameAudio.speak(key,GameAudio.localVoice()&&g.title?g.title+'. '+AnyaLines[key]:'')
}
function compareCows(b,coat){
 const fields=[['Удой','yieldL',27,' л'],['Жир','fat',5.4,'%'],['Корм','feed',22,' кг']]
 return '<div class="compare-breeds"><div class="breed-grid breed-keys"><span>Порода</span>'+fields.map(([k])=>'<span>'+k+'</span>').join('')+'<span>Цена</span></div>'+
 D.breeds.map((r,i)=>btn('selectCow:'+i,'<span>'+pictureCow(makePortrait(i,coat))+'<b>'+r.name+'</b></span>'+
  fields.map(([,key,max,u])=>'<span>'+num(r[key])+u+'<i style="--v:'+Math.round(r[key]/max*100)+'%"></i></span>').join('')+
  '<strong>'+rub(r.cost)+'</strong>','breed-grid'+(b===i?' picked':''),false,r.name+', '+r.yieldL+' л, жирность '+num(r.fat)+'%, корм '+r.feed+' кг, '+rub(r.cost))).join('')+'</div>'+
  small('Показатели за один день в игре. Выберите строку, чтобы познакомиться с породой.')+
  '<div class="choice-portrait">'+pictureCow(makePortrait(b,coat),'happy')+'<div><b>'+D.breeds[b].name+'</b>'+small(D.breeds[b].about)+btn('coat','Сменить окрас','link')+'</div></div>'+
  details('Откуда эта порода?',breedStories[b],small('Удой зависит от ухода, здоровья, питания и погоды. Цифры в таблице относятся к игре.'))
}
function yardDoor(){
 const litter=D.litter(s),left=litter.filter(a=>!a.found).length
 return line('shed','Загон · '+D.beds(s)+' мест',left?'После ветра остался мусор. Поможем стаду?':'Где гуляют коровы и как расширить загон','yard',flag(left?'Убрать · '+left:'Осмотреть',left?'yellow':''))
}
function yard(){
 const l=s.buildings.barn,next=D.buildInfo(s,'barn'),items=D.litter(s),left=items.filter(a=>!a.found)
 const names=['','Лужайка у сарая','Двор с поилкой','Просторное пастбище с навесом']
 const animals=s.cows.slice(0,6).map((c,i)=>'<div style="left:'+(4+(i%3)*31)+'%;bottom:'+(3+(i<3&&s.cows.length>3?26:0))+'%">'+pictureCow(c,'walk')+'</div>').join('')
 return sheet('Наш загон','shed','<div class="yard-panel level-'+l+'" style="background-image:url('+asset('land-'+['spring','meadow','autumn','winter'][D.climate(s).season])+')">'+
  (l>2?img('land-shelter','canopy'):'')+animals+(l>1?'<i class="trough"></i>':'')+'<i class="boards"></i>'+
  items.map((a,i)=>a.found?'':btn('tidy:'+i,['🌿','📄','🛍️'][i],'pick-waste spot-'+i,false,'Убрать · '+a.name)).join('')+'</div>'+
  row('<b>'+names[l]+'</b>',flag(s.cows.length+' из '+D.beds(s)))+
  (left.length?card(row('<b>Наведем порядок</b>',flag((3-left.length)+' / 3')),small('Нажмите на предметы во дворе. После уборки все стадо получит +5 к настроению. Можно вернуться позже.'),group(...left.map(a=>btn('tidy:'+a.i,a.name)))):note(items.length?'Спасибо! Во дворе чисто. Коровы довольны.':'Сегодня здесь чисто. Можно просто заглянуть к коровам.'))+
  (l<3?line('tools','Следующее улучшение',names[l+1]+'. Мест для коров — '+[0,2,5,12][l+1]+'. Больше комфорта и защита от непогоды.','build:barn',flag(rub(next.cost))):''),
  btn('farm','К стаду')+(l<3?mainBtn('build:barn','Расширить загон'):mainBtn('shop','К породам')))
}
function rawDoor(){
 if(s.day<2||!s.total.ship)return ''
 const a=D.rawQuote(s)
 return line('milk','Сыроварня по соседству',a.why||'Заберут до '+a.cap+' л. Расчет сразу, везти не нужно.','surplus',flag('Продать'))
}
function surplus({n=0}){
 const cap=D.rawQuote(s).cap,qty=Math.max(1,Math.min(n||cap,cap)),a=D.rawQuote(s,qty)
 const control='<div class="amount">'+btn('rawQty:'+(qty-1),icon('minus'),'square',qty<=1,'На литр меньше')+'<b>'+qty+' л</b>'+btn('rawQty:'+(qty+1),icon('plus'),'square',qty>=cap,'На литр больше')+btn('rawQty:'+cap,'Все','link')+'</div>'
 return sheet('Соседняя сыроварня','milk',hero('milk','Молоко без розлива',rub(a.unit)+' за литр',small('Самовывоз. Деньги поступят сразу. Готовая продукция обычно приносит больше.'))+
  metrics(['В танке',a.total+' л'],['Для заказов',Math.min(a.hold,a.total)+' л'],['Можно продать',a.cap+' л'])+
  (a.hold?note('Сначала оставим '+a.hold+' л для принятых заказов. Уже готовые ящики и партии в цехе учтены.'):'')+
  (a.why?whyNote(a.why):card(control,'<input id="rawVolume" aria-label="Сколько литров продать" type="range" min="1" max="'+cap+'" value="'+qty+'">',count('После сделки останется',(a.total-qty)+' л'),count('Вы получите',rub(a.value)),count('После вычета затрат',priceText(a.value-a.cost))))+
  small('Сыроварня сегодня берет до '+a.daily+' л. Уже продали '+a.sold+' л. Завтра цена и объем могут измениться.'),
  btn('factory','В цех')+mainBtn(a.why?'warehouse':'sellMilk:'+qty,a.why?'На склад':'Продать '+qty+' л · '+rub(a.value)))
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
 return {title,text,pic,person}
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
 return sheet('Соседи','barn',strip('fair')+main+(v?.taken?note(s.movingCow?'Договорились о переезде. До конца дня можно передумать.':'Сделка заключена. Спасибо за помощь!'):'')+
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
function feedLesson(){
 const {daily,need,inbound,arrival,shortage,field,mill}=D.forageBudget(s)
 const grade=s.feedGrade??92,full=Math.floor(Math.max(0,s.feed+inbound-need)/daily)
 const rough=!s.feed?'Как выбрать сено':grade>=95?'Отборное сено':grade>=90?'Хорошее сено':'Обычное сено'
 const wait=need>s.feed&&inbound
 const title=shortage?'Сегодня не хватает '+shortage+' кг':wait?'Корм уже едет':full?'После завтрака хватит еще на '+days(full):'Завтра понадобится корм'
 const cut=D.harvestInfo(s)
 const can=!cut.why&&D.now(s)+22<s.day*840
 const tip=shortage?(can?(cut.qty>=shortage?'Сегодня достаточно одного покоса.':'После обычного покоса останется докупить '+(shortage-cut.qty)+' кг.'):'Проверьте поставку на сегодня. Привоз завтра не поможет с ужином.'):
  wait?'Дождитесь разгрузки перед кормлением.':full?'Пока покупать корм не нужно.':'Можно заготовить сено заранее.'
 return card('<b>'+title+'</b>',small('Стадо съедает '+daily+' кг в день. '+(inbound?'К '+eta(arrival)+' привезут '+inbound+' кг. ':'')+tip),
  wait?link('fast','К ближайшему событию'):'',
  details(rough+' · как это влияет на молоко?',small('Качество смеси зависит от веса каждой порции. У сена с поля 94 балла.'+(s.feed?' В запасе '+num(grade)+' из 100.':'')+' Каждые 10 баллов сверх 92 добавляют 3% к базовому удою. У плохого сена эффект обратный.')))+
  (field?line('hay',s.buildings.field?'Улучшить поле':'Зачем свое поле?',field.before.qty+' кг за '+rub(field.before.cost)+' сейчас. После покупки — '+field.after.qty+' кг за '+rub(field.after.cost)+' за сбор. '+investmentSummary(field),'build:field',flag(rub(field.invest))):'')+
  (!s.buildings.field?small('Свой участок открывает мельницу. За точный помол можно собрать больше корма.'):'')+
  (mill&&s.buildings.field?line('mill',s.buildings.mill?'Улучшить мельницу':'Зачем мельница?','При точном помоле получим еще '+(mill.after.qty-mill.before.qty)+' кг к одному сбору. '+investmentSummary(mill),'build:mill',flag(rub(mill.invest))):'')
}

// Show a small explanation once per topic. Closing it only changes this farm's tutorial state.
function coachCard(id){
 if(!s?.guide||s.day<2||s.tips.includes('help:'+id))return ''
 const hints={
  orders:s.day<4?'Свободный заказ можно пропустить. Если пообещали поставку, проверьте срок. За опоздание есть штраф.':'Сначала выполните обещания. Несколько близких заказов можно объединить в один рейс.',
  warehouse:'Сначала отгружаем партии с коротким сроком. Сегодня последний день? Ищите покупателя до закрытия дня.',
  factory:s.buildings.works?'Ящики в очереди уже заняли место на линии. Нажмите на работающую линию, чтобы увидеть время готовности.':'В один ящик идет 20 л молока. Выберите количество до розлива. Суточный лимит обновится утром.',
  tour:'Добавьте магазины. Если изменить порядок остановок, могут измениться расходы и время в дороге.',
  market:'Когда у магазина полная полка, он не заказывает товар. Проверьте оптовую цену или дождитесь утра.',
  spot:'Попробуйте снизить цену на пару делений. Сравните, сколько ящиков купят и сколько денег останется.',
  buy:'Недорогой товар может приехать только завтра. Сравните дату поставки со сроком заказа.',
  lab:'В «Опыте с Аней» можно собрать рецепт и сравнить две пробы. Молоко и деньги потратим только после подтверждения.',
  planner:'Сначала посмотрите план без покупок. Если чего-то не хватает, разрешите закупки и сравните итог.',
  staff:'Начните с одного помощника. Платим за смену, даже если все сделали сами.',
  build:view.key==='barn'?'Расширение дает больше мест и помогает коровам легче переносить непогоду.':'Новая постройка может увеличить стоимость содержания. Оставьте деньги на утро.'
 }
 const message=hints[id]
 if(!message)return ''
 return '<aside class="coach">'+img('guide','')+'<span>'+message+'</span>'+btn('gotIt:'+id,icon('check'),'coach-dismiss',false,'Понятно, больше не показывать этот совет')+'</aside>'
}
