// A no-cost interactive notebook. Only explicit orders and a confirmed research
// project can change a farm. Recipes are educational sketches, not factory formulas.
'use strict'
const foodLibrary=(()=>{
 const brands='https://logikamoloka.ru/brands',home='https://prostokvashino.ru/'
 const fruit='https://actibio-club.ru/',dairy='https://logikamoloka.ru/milk/danissimo/'
 const notes=[
  [0,'Что проверим перед розливом?',[0,7,5],'Пастеризация — это нагрев. Затем молоко быстро охлаждают. Проверка сырья, чистая тара и хранение в холоде важны на всем пути.',
   ['Проверить молоко','Нагреть и охладить','Разлить по бутылкам'],home],
  [11,'Что добавит вкус клубники?',[2,7,3],'В йогурт добавляют закваску. При сквашивании молоко густеет. Для фруктового вкуса соединяют основу и наполнитель.',
   ['Подготовить молоко','Сквасить основу','Добавить клубнику'],fruit],
  [9,'Какая упаковка поместится в карман?',[9,4,1],'Actimuno — кисломолочный напиток в маленькой бутылочке. Для сквашивания в молоко добавляют закваску. В игре для напитка важна текучесть.',
   ['Подготовить молоко','Добавить закваску','Разлить готовый напиток'],'https://logikamoloka.ru/press-centr/news/vstrechayte-actimuno-novoe-imya-v-ukreplenii-immuniteta'],
  [4,'Какая основа нужна для творожного десерта?',[4,8,9],'У творожного десерта нежная основа. В двухслойном варианте добавку можно попробовать отдельно или перемешать с основой.',
   ['Получить творог','Сделать нежную основу','Добавить второй слой'],dairy],
  [6,'Что отделит сепаратор от молока?',[6,3,4],'У молока есть более жирная часть. Сепаратор быстро вращается и помогает отделить ее. Так получают сливки разной жирности.',
   ['Проверить молоко','Отделить сливки','Проверить их жирность'],brands],
  [9,'Из чего сделаем кефир?',[0,8,1],'Кефирная закваска отличается от йогуртовой. В ней вместе работают молочнокислые бактерии и дрожжи. Вкус получается с кислинкой.',
   ['Подготовить молоко','Внести кефирную закваску','Охладить готовый кефир'],'https://logikamoloka.ru/milk/biobalance/'],
  [6,'Что будем сквашивать для сметаны?',[6,8,9],'Чтобы получить сметану, сквашивают сливки. Получается продукт гуще сливок. Консистенцию удобно сравнивать на ложке.',
   ['Отделить сливки','Добавить закваску','Охладить сметану'],home],
  [4,'Что отделяют от сгустка?',[8,3,6],'При сквашивании молока образуется мягкий сгусток. Чтобы получить творог, отделяют жидкую часть — сыворотку. Ее тоже можно использовать.',
   ['Сквасить молоко','Отделить сыворотку','Упаковать творог'],home+'product/tvorog-rassypchatyy-5--480-g/'],
  [9,'Из чего сначала сделаем топленое молоко?',[0,8,6],'Сначала молоко долго нагревают. Оно становится кремовым и приобретает вкус топленого молока. В остывшую основу добавляют закваску.',
   ['Получить топленое молоко','Остудить основу','Добавить закваску'],home+'product/ryazhenka-3-2-930-ml/'],
  [8,'Что осталось от приготовления творога?',[8,4,5],'В напитке «Актуаль» соединяются молочная сыворотка и сок. Так можно найти применение сыворотке после выпуска творога. В игре ее расход пересчитан в литры молока.',
   ['Собрать сыворотку','Соединить с соком','Проверить вкус напитка'],'https://logikamoloka.ru/milk/actual/'],
  [3,'Какой фрукт нужен для этого йогурта?',[3,7,2],'Для разных вкусов йогурта можно взять одну молочную основу. На пробе проверяют, как сладость фрукта сочетается с кислинкой йогурта.',
   ['Подготовить молоко','Сквасить молочную основу','Соединить с персиком'],fruit],
  [7,'Какую ягоду будем сочетать с творогом?',[7,2,3],'Для вишневого десерта сначала готовят нежную основу. Добавка может быть отдельным слоем. На дегустации сравнивают оба вкуса вместе.',
   ['Подготовить творог','Сделать кремовую основу','Выложить вишню'],dairy],
  [5,'Из чего получится начинка сырка?',[4,8,9],'Творожную массу формуют, затем покрывают глазурью. Охлаждение помогает ей застыть. Это бесплатный опыт по мотивам рецепта, на продажу сырки пока не отправляем.',
   ['Размять творог','Сформовать сырок','Покрыть глазурью'],home+'amp/recipes/vanilnye-glazirovannye-syrki/']
 ]
 const labels=['Молоко','Йогурт','Клубника','Персик','Творог','Сырок','Сливки','Вишня','Сыворотка','Бутылочка']
 return {notes,labels}
})()
function labInvitation(p){
 const pending=s.orders.find(o=>o.p===p&&o.trial)
 const review=s.reviews?.[p],feedback=review&&review.quality>=92
 return line('lab','Как это делают?','Опыт с Аней · 1–2 минуты. Первые шаги бесплатны.','workshop:'+p,flag('Открыть'))+
  kitchenDoor(p)+
  (p===7?'<div class="dessert-door">'+ingredient(5)+btn('curd','Из творога в сырок · попробовать','link')+'</div>':'')+
  (pending?line('truck','Новинка для «Доброй лавки»','Доставьте 1 ящик до вечера, чтобы получить отзыв.','order:'+pending.id,flag('На пробу','yellow')):'')+
  (review?card(row('<b>Отзыв из лавки</b>',flag('День '+review.day)),
    small(feedback?'«Покупателям понравилось! Хотим такое же качество в следующий раз».':'«Уже неплохо! Если привезете партию с оценкой от 92, о новинке узнает больше покупателей».'),
    count('Качество',review.quality+' из 100'),count('Интерес после пробы','+'+review.boost+' п.')):'')
}
function workshopStart(p,curd=false){
 const track=s.recipes.includes(p)?view.track??0:-1
 show('workshop',{p,curd,track,part:0,found:false,done:0,hint:'',sample:-1})
}
function foodDeck(items,phase){
 const salt=view.curd?12:view.p
 const sorted=items.map((x,i)=>({x,i,n:D.roll(s.seed,s.day,salt,phase,i,4092)})).sort((a,b)=>a.n-b.n)
 if(phase===1&&sorted.every((x,i)=>x.i===i))sorted.push(sorted.shift())
 return sorted
}
function materialChoice(p){
 const need=pr(p).needs
 return '<h2>Чем укомплектуем линию?</h2>'+small('Цех может сам купить все для выпуска. Свой запас снижает плату цеху. Решите, успеет ли поставка к первому ящику.')+
  need.map(kind=>{
   const m=D.materials[kind],q=s.supplies[kind].qty
   const opts=D.sellers.filter(b=>b.kinds.includes(kind)).map(b=>{
    const v=D.buyInfo(s,b.id,kind,1),saved=m.step*m.credit-v.cost
    return btn('labVendor:'+b.id+':'+kind,'<span><b>'+b.name+'</b>'+small((b.lead?'День '+v.day+(b.risk?' · возможна задержка':''):'Через 15 мин')+' · '+(v.why||'экономия '+rub(saved)))+'</span><b>'+rub(v.cost)+'</b>','trip-option')
   }).join('')
   return details(m.name+' · есть '+q+' · в пути '+D.reserved(s,kind),
    small('Партия на '+plural(m.step)+'. Один комплект уменьшает плату цеху на '+rub(m.credit)+'.'),opts,small('Заказ оформляется отдельно на экране поставщика.'))
  }).join('')+row('<b>Ящик сейчас</b>',flag(rub(D.recipe(s,p,1).cost)))+
  small('Стоимость работы цеха с учетом запасов, без молока. Опытные материалы входят в цену разработки.')
}
function workshop(v){
 const {p,part,track:k,found,done,hint,curd,sample}=v,t=pr(p),id=curd?12:p
 const [pic,question,choices,story,sequence,linkTo]=foodLibrary.notes[id]
 const proto=D.prototypes(s,p,k),a=proto.a
 const guided=D.junior(s)&&s.guide
 const steps=curd?3:5,labels=['Знакомство','Как это делают',curd?'Готово!':'Поставщики','Два образца','Начать опыт']
 const progress='<div class="recipe-flow">'+Array.from({length:steps},(_,i)=>'<i class="'+(i<=part?'done':'')+'"></i>').join('')+'</div>'
 const heroFood='<div class="dish">'+ingredient(pic)+'<div><b>'+(curd?'Сырок с глазурью':t.name)+'</b>'+small(curd?'Мастерская Ани':t.brand)+'</div></div>'
 const backOne=part>0?btn('labPart:'+(part-1),'Назад'):btn('back','В лабораторию')
 const next=(text,block=false)=>backOne+mainBtn('labPart:'+(part+1),guided?text+icon('next'):text,block)
 const response=hint?'<div class="recipe-hint" aria-live="polite">'+small(hint)+'</div>':''
 let body='',buttons=''
 if(part===0){
  body=heroFood+(guided?'':tip(story))+'<h3>'+question+'</h3><div class="food-options">'+foodDeck(choices,0).map(({x,i})=>
   btn('labPick:'+i,ingredient(x)+'<b>'+foodLibrary.labels[x]+'</b>','food-card '+(found&&i===0?'right':''),found)).join('')+'</div>'+response+
   (guided?tip(story):'')+details('Откуда эти сведения',small('Общий принцип из материалов брендов. Вкусы, названия партий, цены и сроки в долине условные. Это игровой пример.')+
    '<a href="'+linkTo+'" target="_blank" rel="noopener noreferrer">О продукте на сайте бренда ↗</a>'+
    '<a href="https://logikamoloka.ru/science" target="_blank" rel="noopener noreferrer">Как появляются новые продукты ↗</a>')
  buttons=next('Дальше',!found)
 }else if(part===1){
  body=guided?pictureRecipe(id,done,sequence,response):heroFood+'<h2>Собери цепочку</h2>'+small('Нажимай по порядку, от сырья до готового продукта.')+
   '<div class="lab-chain">'+sequence.map((name,i)=>'<span class="'+(i<done?'filled':'')+'"><b>'+(i+1)+'</b>'+(i<done?name:'…')+'</span>').join('')+'</div>'+
   foodDeck(sequence,1).map(({x,i})=>i<done?'':btn('labStep:'+i,x,'quiet')).join('')+response+
   (done===3?tip(curd?'Сырок готов! Под глазурью осталась творожная начинка.':'Отлично! Теперь проверим, что нужно цеху для выпуска.'):'')
  buttons=next(guided?'Дальше':curd?'Попробовали!':'К поставщикам',done!==3)
 }else if(curd){
  body='<div class="lab-success">'+ingredient(4)+icon('next')+ingredient(5)+'</div><h2>Одна основа, разные продукты</h2>'+small('Творог послужил начинкой для сырка. А из оставшейся сыворотки в долине можно разработать напиток «Актуаль». За этот опыт ничего не списано.')
  buttons=guided?btn('lab:9','К напитку')+mainBtn('close',kidAction('shed','К карте')):backOne+mainBtn('lab:9','К напитку')
 }else if(part===2){
  body=materialChoice(p)
  buttons=next(guided?'Сравнить':'Сравнить образцы')
 }else if(part===3){
  const brief={cost:'Магазину нужен самый доступный вариант. У какого образца ниже себестоимость?',quality:'Кафе выбирает по качеству. Какой образец получит более высокую оценку?',life:'Магазин далеко. Какой образец дольше сохранит свежесть?'}[proto.aim]
  const samples=proto.samples.map((z,i)=>btn('tasteTest:'+i,ingredient(pic)+'<strong>'+(i?'Б · Отборный':'А · Обычный')+'</strong>'+
   (guided?labCompare(proto,z):small('Себестоимость')+'<b>'+rub(z.cost)+'</b>'+small('Качество')+'<b>'+z.quality+' / 100</b>'+small('Срок')+'<b>'+days(z.life)+'</b>'),
   'food-card sample '+(sample===i?(guided&&proto.expected>=0&&proto.expected!==i?'retry':'right'):''))).join('')
  const advice=small('По текущей цене '+rub(proto.quote)+' на рынке ждут '+plural(proto.quantity)+'. Цены в долине могут измениться к запуску.'+(proto.approximate?' Недостающее молоко оценили по цене соседей.':''))
  body=tip(brief)+'<div class="food-options samples">'+samples+'</div>'
  if(guided){
   const diff=Math.abs(proto.samples[1][proto.aim]-proto.samples[0][proto.aim])
   const delta={life:days(diff),cost:rub(diff),quality:diff+' п.'}
   const msg=proto.expected===-1?'Оба образца подходят.':(sample>=0?(sample===proto.expected?'Верно! ':'Попробуй еще раз. '):'')+'Разница — '+delta[proto.aim]+'.'
   body+=small(msg+' Полоски показывают, где больше и где меньше.')+
    details('Сравнить все свойства',...proto.samples.map((z,i)=>count(i?'Б · Отборный':'А · Обычный',rub(z.cost)+' · '+z.quality+' / 100 · '+days(z.life))),advice)
  }else body+=response+advice
  buttons=next(guided?'Проверить':'Проверить выбор',sample===-1)
 }else{
  const right=sample===proto.expected||proto.expected===-1
  const target={cost:'меньше расходов на ящик',quality:'высокую оценку',life:'долгую свежесть'}[proto.aim]
  body=heroFood+tip((right?'Верно! ':'Стоит сравнить еще раз. ')+'Магазин просил '+target+'. Отборная партия хранится на день дольше, но ее выпуск обычно дороже.')+
   metrics(['Для опыта',a.litres+' л'],['Работа',days(Math.max(1,a.days-Number(right)))],['Плата',rub(a.fee)])+
   small('Выбран '+(sample?'отборный':'обычный')+' образец. '+(right?'Длинный опыт займет на день меньше. ':'Можно вернуться и поменять образец. ')+(k<0?'Когда внедрите рецепт, лавка попросит один ящик на пробу.':techDetails[k]+'.'))+
   (a.why?note(a.why+'. Все шаги до запуска бесплатны.','warn'):'')+
   small('Платим один раз при запуске. Ингредиенты образца входят в цену опыта. Производство ящиков оплачивается отдельно.')
  if(!D.edition(s,p)?.current&&!s.research)body+=line('lab','Соберите свой рецепт',k<0?'Используйте образец для открытия продукта.':'Создайте серию вместо улучшения технологии.','kitchen:'+p,flag('К пробам'))
  if(!a.why)body+=btn('mini:lab','Попробовать еще и дегустацию · '+rub(a.fee),'quiet')+small('Четыре хода. После дегустации опыт запустится автоматически.')
  buttons=backOne+(a.why?mainBtn('back','В лабораторию'):mainBtn('fundLab','Начать опыт · '+rub(a.fee)))
 }
 return sheet(labels[part],'lab',progress+body,buttons,'Шаг '+(part+1)+' из '+steps)
}
function workshopAction(id,i,b){
 if(view.id!=='workshop')return
 const v=view,notes=foodLibrary.notes[v.curd?12:v.p]
 if(id==='labPart'){
  if(i>v.part&&((v.part===0&&!v.found)||(v.part===1&&v.done<3)||(v.part===3&&v.sample===-1)))return
  if(i>=0&&i<=(v.curd?2:4)&&Math.abs(i-v.part)===1)update({part:i,hint:''},false)
 }else if(id==='labPick'&&v.part===0){
  if(!v.found){const hit=i===0
   update({found:hit,hint:hit?'Верно! Попробуем собрать цепочку.':'Попробуй еще раз. Посмотри на картинку и подсказку Ани.'})
   sound(hit?'success':'tap')}
 }else if(id==='labStep'&&v.part===1){
  const hit=i===v.done
  update({done:v.done+Number(hit),hint:hit?'':'Сначала нужно сделать вот что — '+notes[4][v.done].toLowerCase()+'.'})
  sound(hit?'success':'tap')
 }else if(id==='labVendor'&&v.part===2){
  if(pr(v.p).needs.includes(b)&&D.sellers[i]?.kinds.includes(b))show('buy',{kind:b,vendor:i,n:1,experiment:true})
 }else if(id==='tasteTest'&&v.part===3&&[0,1].includes(i)){
  update({sample:i,hint:'Образец '+(i?'Б':'А')+' выбран. Проверь, что просил магазин.'})
 }else if(id==='fundLab'&&v.part===4&&!v.curd&&[0,1].includes(v.sample)){
  const a=D.prototypes(s,v.p,v.track)
  const score=v.sample===a.expected||a.expected===-1?100:65
  if(D.research(s,v.p,v.track,score,v.sample)){
   s.minis={...s.minis,lab:Math.max(score,s.minis?.lab||0)}
   persist();hud();sound('success');historyStack.pop()
   show('lab',{p:v.p},true);toast('Опыт начат. Результат в день '+s.research.ready,'lab')
  }else render(true)
 }
}

// Collectible ratings refer to actual paid deliveries. The album never
// reserves stock, accepts a penalty or alters the saved market on its own.
function tastingProgress(){
 const list=Object.values(s.reviews||{})
 return {tried:list.length,gold:list.filter(a=>a.quality>=92).length}
}
function tastingDoor(p){
 if(!s.buildings.lab&&!s.reviews)return ''
 const {gold,tried}=tastingProgress()
 const selected=s.recipes.includes(p)?':'+p:''
 return line('journal','Книга вкусов',tried?'Отзывы · '+tried+' из '+D.products.length:'Отправьте ящик на пробу в лавку.','tasting'+selected,flag(gold?'★ '+gold:'Открыть','yellow'))
}
function viewSample(){
 if(D.products[view.p])return view.p
 return s.orders.find(o=>o.trial)?.p??learnOrder.find(i=>!D.tastingInfo(s,i).why)??0
}
// One short line per stable product ID. These are notes from the in-game shop.
const shopNotes=[
 'С этим молоком у нас вышла целая гора блинчиков!',
 'Попробовали вслепую. Клубнику угадали все!',
 'Маленькая бутылочка как раз поместилась в рюкзак.',
 'Сначала попробовали оба слоя по отдельности, потом смешали.',
 'Взбили сливки и украсили ими пирог.',
 'Кефир с легкой кислинкой. Приберегли бутылку для оладий.',
 'Положили по ложке сметаны в каждую тарелку борща.',
 'Часть творога пошла в сырники, а часть съели с медом.',
 'По кремовому цвету сразу узнали ряженку!',
 'Подумать только, вчера у нас был творог, а сегодня напиток из сыворотки!',
 'Поспорили, что вкуснее, персик или клубника. Ничья!',
 'На дне стаканчика нас ждала вишня. Вот это сюрприз!'
]
function tastingStep(p,q){
 if(q.pending)return ['order:'+q.pending.id,'К заявке']
 if(q.road)return ['seeRide:'+q.road.id,'К машине']
 if(!q.why)return ['inviteTasting:'+p,'Позвать лавку']
 if(!s.buildings.lab)return ['build:lab','К стройке']
 if(!s.recipes.includes(p))return ['lab:'+p,'К рецепту']
 const waiting=s.orders.find(o=>o.trial)
 if(waiting)return ['order:'+waiting.id,'К заявке']
 const active=s.jobs.find(j=>j.order?.trial)
 if(active)return ['seeRide:'+active.id,'К машине']
 const next=learnOrder.find(i=>!D.tastingInfo(s,i).why)
 if(next!==undefined)return ['tasting:'+next,'Следующая проба']
 if(tastingProgress().gold===D.products.length)return ['profile','К награде']
 const learn=learnOrder.find(i=>!s.recipes.includes(i)&&s.recipes.includes(pr(i).prev))
 return learn!==undefined?['lab:'+learn,'Новый рецепт']:['close','На карту']
}
function collectingTastes(){
 return s.guide&&s.tips.includes('tasteQuest')
}
// No operations or purchases are committed by an album suggestion. Set aside
// the daily overhead and check the whole trip, including the store's pickup.
function tastingTip(){
 if(!s.guide||s.day<5||!s.buildings.lab||s.tastingDay===s.day||s.tips.includes('tasting:'+s.day)||
    s.jobs.length||s.orders.some(o=>o.accepted||o.trial)||s.replay&&s.replay.week===s.league?.start)return
 const collecting=collectingTastes()
 if(!collecting&&(s.recipes.length<6||s.day%5||playingCup()))return
 const dayEnd=s.day*840
 for(const p of learnOrder){
  if(!s.recipes.includes(p)||s.reviews?.[p]?.quality>=92)continue
  const a=D.tastingInfo(s,p)
  if(a.why)continue
  const now=D.shipInfo(s,{id:-1,trial:true,p,q:1,store:1,unit:a.unit,standard:a.standard,until:s.day})
  if(!now.why&&now.quality<92)continue
  if(now.why){
   if(!now.short)continue
   const plan=D.plan(s,p),best=plan.quality<92?D.plan(s,p,1,true):plan
   if(best.why||best.quality<92||best.finish+21>=dayEnd||s.cash<best.fee+D.overhead(s)+580)continue
  }
  return optionalStep(collecting?'За золотой отметкой':'Собрать отзывы','tasting:'+p,'lab','tasting')
 }
}
function tasting(){
 const p=viewSample(),t=pr(p),q=D.tastingInfo(s,p),{review,pending,road}=q
 const {tried,gold}=tastingProgress(),excellent=review?.quality>=92,known=s.recipes.includes(p)
 const label=pending?'Ждут ящик':road?'В пути':excellent?'Золотая отметка':review?'Можно улучшить':known?'Без оценки':'Рецепт закрыт'
 const group=learnOrder.map(i=>{
  const r=s.reviews?.[i],open=s.recipes.includes(i),top=r?.quality>=92
  const mark=r?(top?'★ ':'')+r.quality:open?'На пробу':icon('lock')
  const style=(i===p?' selected':'')+(r?top?' gold':' tasted':open?'':' locked')
  return btn('tasting:'+i,shelfPack(i)+'<b>'+mark+'</b>','stamp'+style,false,article(i)+(r?', оценка '+r.quality:open?', без оценки':', рецепт закрыт'))
 }).join('')
 const track=s.tips.includes('tasteQuest')
 const reminder=gold===D.products.length||!s.buildings.lab?'':btn('watchTasting',icon(track?'check':'star')+(track?'Аня напомнит о пробе':'Собирать золото с Аней'),'quiet cup-watch'+(track?' selected':''))+
  (track?small(s.guide?'Аня напомнит о пробе, когда хватит времени, денег и продуктов. Нажмите еще раз, чтобы выключить.':'Для напоминаний включите советы Ани в настройках.'):'')
 const demand=Math.round((s.taste[p]-1)*100)
 const active=review?small('За пробу в день '+review.day+' интерес к продукту вырос на '+review.boost+' п. Текущий эффект новинки и проб '+(demand>0?'+':'')+demand+'%. Он постепенно угасает.'):''
 const why=road?'К '+eta(road.end)+' покупатели оценят партию.':pending?'Магазин ждет ваш ящик до вечера. Самовывоз за 21 мин.':excellent?'':q.why
 const goal=review?'Улучшите качество до 92 и получите еще до 5 пунктов интереса.':'За оценку от 92 получите золото и до 9 пунктов интереса. За меньшую оценку дадут до 4 пунктов.'
 const [action,next]=tastingStep(p,q)
 const grade=known&&!excellent&&!road&&s.buildings.lab?D.shipInfo(s,pending||{id:-1,trial:true,p,q:1,store:1,unit:q.unit,standard:q.standard,until:s.day}):null
 const stock=!grade?'':!grade.why?'В ящике для пробы качество '+grade.quality+' из 100.':grade.held?'Часть запаса уже обещана другим магазинам.':grade.short?'Заранее проверьте качество при розливе.':''
 const improve=grade&&(grade.quality<92||grade.short)?' Режим «Отборный» дает +7 к качеству нового ящика.':''
 return sheet('Книга вкусов','journal',
  row('<b>Отзывы · '+tried+' из '+D.products.length+'</b>',flag('★ '+gold+' из '+D.products.length,'yellow'))+
  reminder+'<div class="taste-pages">'+group+'</div>'+
  card(line('p'+p,t.name,t.brand,'',flag(review?review.quality+' / 100':label,excellent?'yellow':''),'taste-selected'),
   review?'<h2>'+label+'</h2>'+small('«'+shopNotes[p]+'»'):'',active,why?small(why):'',
   grade?small(goal)+(stock?small(stock+improve):''):'',!q.why?note('«Добрая лавка» готова купить ящик за '+rub(q.unit)+'. Заберут сами. За пропуск штрафа нет. Можно позвать один раз за день.'):'')+
  details('Как собрать коллекцию',small('Нажмите на любую упаковку. Сперва откройте рецепт в лаборатории. Первый отзыв запишем после доставки. Если оценка ниже 92, через три дня можно показать улучшенную партию.'),
   small('За золото на всех двенадцати карточках в профиле появится награда «Золотая ложка».'))+
  (gold===D.products.length?line('trophy','Золотая ложка','У всех рецептов высшая отметка!','profile'):''),
  btn('workshop:'+p,'Как делают?')+mainBtn(action,next),
  gold===D.products.length?'Коллекция собрана!':'Выберите продукт для пробы')
}
