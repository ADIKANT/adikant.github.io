// A no-cost interactive notebook. Only explicit orders and a confirmed research
// project can change a farm. Recipes are educational sketches, not factory formulas.
'use strict'
const foodLibrary=(()=>{
 const brands='https://logikamoloka.ru/brands',home='https://prostokvashino.ru/'
 const fruit='https://actibio-club.ru/',dairy='https://logikamoloka.ru/milk/danissimo/'
 const notes=[
  [0,'Что проверим перед розливом?',[0,7,5],'При пастеризации молоко нагревают, а потом быстро охлаждают. Проверка сырья, чистая тара и хранение в холоде важны на всем пути.',
   ['Проверить молоко','Нагреть и охладить','Разлить по бутылкам'],home],
  [11,'Что добавит вкус клубники?',[2,7,3],'В йогурт добавляют закваску. При сквашивании молоко густеет. Для фруктового вкуса соединяют основу и наполнитель.',
   ['Подготовить молоко','Сквасить основу','Вмешать клубнику в готовую основу'],fruit],
  [9,'Какая упаковка поместится в карман?',[9,4,1],'Кисломолочный напиток Actimuno разливают в маленькие бутылочки. Для сквашивания в молоко добавляют закваску.',
   ['Подготовить молоко','Добавить закваску','Разлить готовый напиток'],'https://logikamoloka.ru/press-centr/news/vstrechayte-actimuno-novoe-imya-v-ukreplenii-immuniteta'],
  [4,'Какая основа нужна для творожного десерта?',[4,8,9],'У творожного десерта нежная основа. В двухслойном варианте добавку можно попробовать отдельно или перемешать с основой.',
   ['Получить творог','Сделать нежную основу','Добавить второй слой'],dairy],
  [6,'Что отделит сепаратор от молока?',[6,3,4],'У молока есть более жирная часть. Сепаратор быстро вращается и помогает отделить ее. Так получают сливки разной жирности.',
   ['Проверить молоко','Отделить сливки','Проверить их жирность'],brands],
  [9,'Из чего сделаем кефир?',[0,8,1],'Кефирная закваска отличается от йогуртовой. В ней вместе работают молочнокислые бактерии и дрожжи. Вкус получается с кислинкой.',
   ['Подготовить молоко','Внести кефирную закваску','Охладить готовый кефир'],'https://logikamoloka.ru/milk/biobalance/'],
  [6,'Что будем сквашивать для сметаны?',[6,8,9],'Чтобы получить сметану, сквашивают сливки. Получается продукт гуще сливок. Консистенцию удобно сравнивать на ложке.',
   ['Отделить сливки','Добавить закваску','Охладить сметану'],home],
  [4,'Что отделяют от сгустка?',[8,3,6],'При сквашивании молока образуется мягкий сгусток. Чтобы получить творог, отделяют сыворотку, жидкую часть молока. Ее тоже можно использовать.',
   ['Сквасить молоко','Отделить сыворотку','Упаковать творог'],home+'product/tvorog-rassypchatyy-5--480-g/'],
  [9,'Из чего сначала сделаем топленое молоко?',[0,8,6],'Сначала молоко долго нагревают. Оно становится кремовым и приобретает вкус топленого молока. В остывшую основу добавляют закваску.',
   ['Получить топленое молоко','Остудить основу','Добавить закваску'],home+'product/ryazhenka-3-2-930-ml/'],
  [8,'Что осталось от приготовления творога?',[8,4,5],'В напитке "Актуаль" соединяются молочная сыворотка и сок. Так можно найти применение сыворотке после выпуска творога.',
   ['Собрать сыворотку','Соединить с соком','Проверить вкус напитка'],'https://logikamoloka.ru/milk/actual/'],
  [3,'Какой фрукт нужен для этого йогурта?',[3,7,2],'Для разных вкусов йогурта можно взять одну молочную основу. На пробе проверяют, как сладость фрукта сочетается с кислинкой йогурта.',
   ['Подготовить молоко','Сквасить молочную основу','Смешать основу с персиковым пюре'],fruit],
  [7,'Какую ягоду будем сочетать с творогом?',[7,2,3],'Для вишневого десерта сначала готовят нежную основу. Добавка может быть отдельным слоем. На дегустации сравнивают оба вкуса вместе.',
   ['Подготовить творог','Сделать кремовую основу','Выложить вишню отдельным слоем'],dairy],
  [5,'Из чего получится начинка сырка?',[4,8,9],'Творожную массу формуют, затем покрывают глазурью. Охлаждение помогает ей застыть. Это бесплатный опыт по мотивам рецепта, на продажу сырки пока не отправляем.',
   ['Размять творог','Сформовать сырок','Покрыть глазурью'],home+'amp/recipes/vanilnye-glazirovannye-syrki/']
 ]
 const labels=['Молоко','Йогурт','Клубника','Персик','Творог','Сырок','Сливки','Вишня','Сыворотка','Бутылочка']
 return {notes,labels}
})()
function labInvitation(p){
 const pending=s.orders.find(o=>o.p===p&&o.trial)
 const review=s.reviews?.[p],feedback=review&&review.quality>=92
 return line('lab','Как это делают?','Пять шагов с Аней. Сравнение образцов бесплатно.','workshop:'+p,flag('Открыть'))+
  kitchenDoor(p)+
  (p===7?'<div class="dessert-door">'+ingredient(5)+btn('curd','Из творога в сырок, попробовать','link')+'</div>':'')+
  (s.debuts?.includes(p)?small('Лавка дождется следующего подходящего дня. Утром проверьте место на линии и на складе.'):'')+
  (pending?line('truck','Новинка для "Доброй лавки"','Доставьте 1 ящик до вечера, чтобы получить отзыв.','order:'+pending.id,flag('На пробу','yellow')):'')+
  (review?card(row('<b>Отзыв из лавки</b>',flag('День '+review.day)),
    small(feedback?'"Покупателям понравилось! Хотим такое же качество в следующий раз".':'"Уже неплохо! Если привезете партию с оценкой от 92, о новинке узнает больше покупателей".'),
    count('Качество',review.quality+' из 100'),count('Интерес после пробы','+'+review.boost+' п.')):'')
}
// Alternatives for the same operation, independent of the two labels in
// the chain. A question can be reopened without drawing different options.
const alternatives={
 labMilk:['Подготовить только сливки','Подготовить сыворотку','Нужна молочная основа. Сливки и сыворотка дали бы другой продукт.'],
 labHeat:['Охладить без нагрева','Только подогреть перед розливом','В карточке пастеризации есть и нагрев, и последующее охлаждение.'],
 labPack:['Оставить в открытом чане','Перелить в цистерну для сырья','Готовая партия отправляется в магазин в своей упаковке.'],
 labCulture:['Добавить фруктовую смесь','Снять сливки с основы','Для сквашивания нужна закваска. Наполнитель меняет вкус уже готовой основы.'],
 labBerry:['Сквасить клубнику вместо молока','Смешать клубнику с закваской отдельно','В этом рецепте сначала сквашивают молоко. Наполнитель добавляют в готовую основу.'],
 labGlass:['Разложить по формочкам','Взбить до плотного крема','Важна текучесть. Напиток разливают по бутылочкам.'],
 labCurd:['Взять густую сметану','Взять готовый йогурт','Для этой основы нужны творожные зерна.'],
 labSpoon:['Оставить сухие зерна','Взбить в жидкий напиток','Начинка должна остаться нежной и густой.'],
 labLayer:['Вмешать все добавки в основу','Взбить основу с сиропом','В двухслойном десерте добавку можно попробовать отдельно.'],
 labCream:['Собрать обезжиренную часть','Отделить сыворотку от сгустка','Сепаратор выделяет более жирную часть молока.'],
 labCheck:['Измерить сахаристость','Сверить цвет упаковки','У сливок важна жирность. У напитка проверяют сочетание основы и сока.'],
 labCool:['Подогреть повторно','Оставить на горячей линии','По карточке на этом шаге нужно снизить температуру.'],
 labWhey:['Собрать молочный жир','Оставить только сливки','После образования сгустка остается жидкость. Это сыворотка.'],
 labWarm:['Развести сухую смесь','Подготовить холодные сливки','Для топленой основы нужен длительный нагрев молока.'],
 labDrink:['Добавить кефирную закваску','Взбить со сливками','В рецепте сывороточного напитка вкус задает сок.'],
 labPeach:['Заквасить персиковое пюре отдельно','Снять сливки и добавить в них персик','Молочная основа уже готова. Персиковое пюре придаст ей вкус.'],
 labCherry:['Взбить вишню вместе с творогом','Растворить вишневый сироп в креме','В этой пробе нужны два слоя, чтобы можно было попробовать начинку отдельно.']
}
function lessonState(v){
 return v.lesson?{...s,practice:v.lesson.original}:s
}
const repeatLesson=v=>!v.curd&&D.adult(s)&&D.attempts(lessonState(v),v.p)>0
function sampleProblem(v){
 if(v.drill)return v.drill.task
 if(v.lesson)return v.lesson.question
 if(v.issued)return v.issued
 const q=D.prototypes(s,v.p,v.track)
 if(v.part===3&&!v.curd)v.issued=q
 return q
}
function stageChoices(v,sequence,gap){
 if(gap<0)return sequence
 const other=alternatives[labActions[v.p][gap]].slice(0,2)
 other.splice(gap,0,sequence[gap])
 return other
}
const lessonMethods={first:'С первого раза',guided:'С подсказкой',retry:'После ошибки',review:'После разбора',skipped:'Сразу к образцам'}
function lessonRecord(r){
 const outcome=r.method==='first'?'С первого раза вы выбрали подходящий образец.':
  r.method==='review'?(r.corrected?'После разбора вы выбрали подходящий образец.':'После разбора можно изменить выбор.'):
  lessonMethods[r.method]+'. '+(r.right?'Сразу выбрали подходящий образец.':r.corrected?'Проба исправлена после разбора.':'Первый ответ можно пересмотреть бесплатно.')
 return outcome+' Лучшая оценка '+r.score+' из 100.'+(r.mastered?' ★ Новый пример решен самостоятельно.':'')
}
function lessonHistory(p){
 const rows=(s.practice?.log||[]).filter(r=>r.p===p).reverse()
 return rows.length?details('Мои попытки ('+rows.length+')',...rows.map(r=>small('День '+r.day+'. '+lessonRecord(r)))):''
}
function workshopStart(p,curd=false){
 const track=s.recipes.includes(p)?view.track??0:-1
 show('workshop',{p,curd,track,part:0,found:false,done:0,hint:'',sample:-1})
}
function foodDeck(items,phase){
 const salt=view.curd?12:view.p
 const order=phase===1?D.stepOrder(lessonState(view),salt):D.answerOrder(lessonState(view),salt)
 return order.map(i=>({x:items[i],i}))
}
function materialLesson(p){
 const q=D.recipe(s,p,1),included=[],specific=[]
 for(const {kind,qty,saved} of q.ingredients){
  const arriving=D.reserved(s,kind),name=D.materials[kind].name
  if(!qty&&!arriving){included.push(name.toLowerCase());continue}
  specific.push(small('<b>'+name+'.</b> '+(qty?'Возьмем со склада. Цех вычтет '+rub(saved)+' из платы.':
   'Поставка оплачена, в пути '+arriving+'. Если начать сейчас, цех купит сам.')))
 }
 return card(row('<b>Розлив одного ящика</b>',flag(rub(q.fee))),
  included.length?small('<b>Входит в цену</b><br>'+included.join(', ')+'.'):'',
  ...specific,small('Молоко считаем отдельно. Для урока ничего покупать не нужно.'))
}
function materialChoice(p,select=false){
 return small('В цену розлива все включено. Свои материалы снижают цену, если они уже на складе.')+
  pr(p).needs.map(kind=>{
   const m=D.materials[kind],q=s.supplies[kind].qty,way=D.reserved(s,kind)
   // Compare the same quantity at today's actual rate, including the minimum fee.
   const fee=qty=>D.recipe({...s,supplies:{...s.supplies,[kind]:{qty,cost:0}}},p,m.step,select).fee
   const discount=fee(0)-fee(m.step)
   const opts=D.sellers.filter(b=>b.kinds.includes(kind)).map(b=>{
    const v=D.buyInfo(s,b.id,kind,1),saved=discount-v.cost
    const when=b.lead?'День '+v.day+(b.risk?', возможна задержка':''):'Через 15 минут'
    const extra=saved>0?'Сэкономите до '+rub(saved):saved<0?'Дороже на '+rub(-saved):'Та же стоимость'
    return btn('plantVendor:'+b.id+':'+kind,'<span><b>'+b.name+'</b>'+small(when)+small(v.why||extra)+'</span><b>'+rub(v.cost)+'</b>','trip-option material-offer')
   }).join('')
   return '<section class="material-block">'+row('<b>'+m.name+'</b>',small('На складе '+q+', в пути '+way))+
    small(plural(m.step,'комплект','комплекта','комплектов')+' на '+plural(m.step)+'. За эти ящики цех возьмет на '+rub(discount)+' меньше.')+opts+'</section>'
  }).join('')
}
// The first hint names one useful property. The full answer and
// associated narration require a second miss or an explicit request.
const pictureHints=[
 'Ищем сырье до нагрева, пока в него ничего не добавили.',
 'У этой ягоды семечки снаружи.',
 'Нужна маленькая емкость с крышкой.',
 'В основе десерта видны белые зернышки.',
 'Ищем жирную жидкую часть молока.',
 'Закваску добавят в жидкое сырье с фермы.',
 'Основа жирнее молока, и ее можно взбить.',
 'Сгусток останется в сите. Что через него стечет?',
 'На плите изменится цвет белого напитка.',
 'Творог остается в сите, а в миске под ним собирается желтоватая жидкость.',
 'Нужен оранжевый плод с большой косточкой.',
 'У этой ягоды одна косточка и длинный хвостик.',
 'Начинка белая, ее делают из мягких зернышек.'
]
function caseQuestion(scenario,fallback){
 const x=scenario?.comparison
 if(!x)return '<h3>'+(scenario?.prompt||fallback)+'</h3>'
 return '<table class="tasting-table"><caption>'+x.caption+'</caption><thead><tr>'+
  ['Проба','Клубника','Сахар'].map(v=>'<th scope="col">'+v+'</th>').join('')+'</tr></thead><tbody>'+
  x.rows.map(([name,berry,sugar])=>'<tr><th scope="row">'+name+'</th><td>'+berry+' г</td><td>'+sugar+' г</td></tr>').join('')+
  '</tbody></table><h3>'+x.ask+'</h3>'
}
function studyReview(v){
 const id=v.curd?12:v.p,notes=foodLibrary.notes[id],scenario=useCase(v)?D.situation(lessonState(v),v.p):null
 if(v.part===0)return (scenario?.choices[0]||foodLibrary.labels[notes[2][0]])+'. '+(scenario?.explain||notes[3])
 const step=repeatLesson(v)?missingStage(v):v.done
 if(repeatLesson(v))return notes[4][step]+'. '+alternatives[labActions[id][step]][2]
 return notes[4][step]+'. '+(step===2?'Продукт готов.':step===0?'С этого начинается работа.':'Затем нужно '+notes[4][2].toLowerCase()+'.')
}
function chainHint(id,i){
 const k=labActions[id][i]
 const clues={labMilk:'С чего начинается молочная основа?',labHeat:'После проверки сырья нужно изменить температуру.',
  labWarm:'Кремовый цвет появится после долгого нагрева.',labPack:'Как сохранить готовый продукт в дороге?',
  labCulture:'Что помогает молоку загустеть?',labBerry:'Чем придать готовой основе ягодный вкус?',
  labPeach:'Чем придать основе фруктовый вкус?',labCherry:'Как сделать второй слой ягодным?',
  labCream:'Какая часть молока жирнее?',labCool:'В горячую основу пока рано добавлять закваску.',
  labCheck:'Как узнать, что все получилось?',labCurd:'В основе десерта видны белые зернышки.',
  labWhey:'Что останется в миске под ситом?',labSpoon:'Как сделать начинку мягкой?',labLayer:'Основа готова. Что положим сверху?',
  labDrink:'Что придаст напитку фруктовый вкус?',labShape:'Каким будет сырок под шоколадом?',
  labChocolate:'Что застынет на поверхности?',labGlass:'Как взять готовый напиток с собой?'}
 if(k==='labCool'&&i===2)return 'Чтобы убрать готовый продукт в холодильник, нужно снизить его температуру.'
 return clues[k]
}
function clueControl(full=false){
 const child=D.junior(s)
 return btn('labClue',(child?pathToy('opt'):'')+(full?'Показать следующий шаг':child?'Подсказка':'Разобрать задачу'),child?'quiet path-hint':'link')
}
function shortCase(q){
 const r=q.rule
 if(!r||!['life','quality'].includes(r.measure))return safe(q.brief)
 const grade=r.measure==='quality'
 return plural(r.count)+' по '+rub(r.price)+'. '+(grade?'В пути потеряем '+r.loss+(r.loss===1?' балл.':' балла.')+' Минимум при приемке '+r.minimum+'.':
  'В пути '+days(r.loss)+'. При приемке нужно еще хотя бы '+days(r.minimum)+'.')+
  (r.storage?' Хранение обычной партии стоит '+rub(r.storage)+'.':'')+' Магазин добавит '+rub(r.premium)+' за всю отборную партию. Что выгоднее?'
}
function compareSamples(q,picked){
 const [a,b]=q.samples
 const grade=q.rule?.measure==='quality'||!q.rule&&a.quality!==b.quality
 const life=q.rule?.measure==='life'||!q.rule&&a.life!==b.life
 const cells=q.order.map((i,j)=>{
  const z=q.samples[i],name=(j?'Б. ':'А. ')+(i?'Отборный':'Обычный')
  const props=[rub(z.cost),grade?'Качество '+z.quality:'',life?'Срок '+days(z.life):''].filter(Boolean)
  return btn('tasteTest:'+i,'<b>'+name+'</b>'+props.map(x=>'<span>'+x+'</span>').join(''),'sample-compact '+(picked===i?'chosen':''),false,[name,...props,picked===i?'выбран':''].join(' '),picked===i)
 }).join('')
 return '<div class="sample-question"><strong>'+shortCase(q)+'</strong><small>Себестоимость за ящик'+(a.quality===b.quality?'. Качество одинаковое':'')+'</small><div>'+cells+'</div></div>'
}
function mixingReport(v,result,score){
 if(v.lastRating===undefined)return ''
 const x=v.blendReview||{}
 const saved=x.fits&&x.minimum?x.cost-x.minimum:0
 const timing=result.duration===1?'Займет один день. Быстрее уже нельзя.':result.saved?'На исследование уйдет '+days(result.duration)+'. Сэкономили день.':'От 75 баллов закончим на день раньше.'
 const goal=saved>0?'Попробовать за '+rub(x.minimum):x.fits?'Повторить смесь':'Исправить смесь'
 return card('<b>'+(saved>0?'Вкус подошел. Можно было сэкономить '+rub(saved)+'.':x.fits?'Вкус подошел.':'Проверьте вкус смеси.')+'</b>',
  small('За эту смесь '+v.lastRating+' из 100. В зачет '+score+'. '+timing),
  btn('retryTaste',goal+' бесплатно'),
  details('Как считали баллы',small(safe(v.lastMix||'')),
   small('Берем лучший результат сравнения и смешивания. Повтор не снижает оценку.')))
}
function workshop(v){
 const {p,part,track:k,found,done,hint,curd,sample}=v,t=pr(p),id=curd?12:p
 const [pic,question,choices,story,sequence,linkTo]=foodLibrary.notes[id]
 const proto=sampleProblem(v),a=D.project(s,p,k)
 const guided=D.junior(s)
 const steps=curd?3:5,labels=[useCase(v)?'Задача':'Знакомство','Как это делают',curd?'Готово!':'Что входит в цену','Два образца','Итог опыта']
 const progress='<div class="recipe-flow">'+Array.from({length:steps},(_,i)=>'<i class="'+(i<=part?'done':'')+'"></i>').join('')+'</div>'
 const heroFood='<div class="dish">'+ingredient(pic)+'<div><b>'+(curd?'Сырок с глазурью':t.name)+'</b>'+small(curd?'Мастерская Ани':t.brand)+'</div></div>'
 const backOne=part>0?btn('labPart:'+(part-1),'Назад'):btn('back','В лабораторию')
 const next=(text,block=false)=>backOne+mainBtn('labPart:'+(part+1),guided?text+icon('next'):text,block)
 const response=hint?'<div class="recipe-hint" aria-live="polite">'+small(hint)+'</div>':''
 let body='',buttons=''
 const scenario=useCase(v)?D.situation(lessonState(v),p):null
 const known=repeatLesson(v)
 const skip=known&&part<2?btn('labSkip','Сразу к новой задаче'):''
 if(part===0){
  const answers=foodDeck(scenario?.choices||choices,0)
  body=heroFood+(!scenario&&found&&!guided?tip(story):'')+caseQuestion(scenario,question)+
   (scenario?.comparison?'<div class="case-pairs">'+answers.map(({x,i})=>btn('labPick:'+i,x,'case-choice '+(found&&i===0?'right':''),found)).join('')+'</div>':
    scenario?answers.map(({x,i},pos)=>btn('labPick:'+i,'<span aria-hidden="true">'+(pos+1)+'</span>'+x,'case-choice '+(found&&i===0?'right':''),found)).join(''):
    '<div class="food-options">'+answers.map(({x,i})=>btn('labPick:'+i,ingredient(x)+'<b>'+foodLibrary.labels[x]+'</b>','food-card '+(found&&i===0?'right':''),found)).join('')+'</div>')+
   response+(!found&&!v.revealed?clueControl():'')+skip+
   (guided&&found?tip(story):'')+(scenario?details('Как это делают',small(story)):'')+
   details('Откуда эти сведения','<a href="'+linkTo+'" target="_blank" rel="noopener noreferrer">О продукте на сайте бренда ↗</a>'+
    '<a href="https://logikamoloka.ru/science" target="_blank" rel="noopener noreferrer">Как появляются новые продукты ↗</a>')+
   small('После перезагрузки этот опыт начнется с первого шага. Покупки и оплаченные исследования сохранятся.')
  buttons=next('Дальше',!found)
 }else if(part===1){
  const gap=known?missingStage(v):-1
  body=guided?pictureRecipe(id,done,sequence,response)+(done<3&&!v.revealed?clueControl(true):''):heroFood+
   '<h2>'+(known&&id===11&&gap===2?'Как сохранить два слоя?':known?'Восстановите пропущенный шаг':'Какой шаг следующий?')+'</h2>'+
   small(known?'Выберите действие для пропуска.':D.junior(s)?'Выбери действия по порядку, от сырья до готового продукта.':'Выберите действия по порядку, от сырья до готового продукта.')+
   '<div class="lab-chain">'+sequence.map((name,i)=>{
    const filled=known?i!==gap||done===3:i<done
    return '<span class="'+(filled?'filled':'')+'"><b>'+(i+1)+'</b>'+(filled?name:'…')+'</span>'
   }).join('')+'</div>'+
   (done<3?foodDeck(stageChoices(v,sequence,gap),1).map(({x,i})=>!known&&i<done?'':btn('labStep:'+i,x,'quiet')).join('')+(v.revealed?'':clueControl(true))+skip:'')+response+
   (done===3?tip(curd?'Под глазурью осталась творожная начинка.':'Готово. Можно сравнить образцы без закупки.'):'')
  buttons=next(guided?'Дальше':curd?'Попробовали!':'Дальше',done!==3)
 }else if(curd){
  body='<div class="lab-success">'+ingredient(4)+icon('next')+ingredient(5)+'</div><h2>Одна основа, разные продукты</h2>'+small('Творог послужил начинкой для сырка. Из оставшейся сыворотки в долине делают напиток. За опыт ничего не списано.')
  buttons=guided?btn('lab:9','К напитку')+mainBtn('close',kidAction('shed','К карте')):backOne+mainBtn('lab:9','К напитку')
 }else if(part===2){
  body=heroFood+materialLesson(p)
  buttons=next(guided?'Дальше':'Сравнить образцы')
 }else if(part===3){
  const samples=proto.order.map((i,index)=>{
   const z=proto.samples[i]
   return btn('tasteTest:'+i,ingredient(pic)+'<strong>'+['А','Б'][index]+'. '+(i?'Отборный':'Обычный')+'</strong>'+
    (guided?labCompare(proto,z):small('Себестоимость')+'<b>'+rub(z.cost)+'</b>'+small('Качество')+'<b>'+z.quality+' / 100</b>'+small('Срок')+'<b>'+days(z.life)+'</b>'),
    'food-card sample '+(sample===i?'sample-marked':''),false,'Образец '+['А','Б'][index]+', '+rub(z.cost)+', качество '+z.quality+', срок '+days(z.life)+(sample===i?', выбран':''))
  }).join('')
  if(v.drill){
   const checked=v.drill.checked
   const record=s.practice?.log?.find(r=>r.p===p&&r.visit===v.lesson?.visit)
   const badge=record?.mastered?' ★ Новый пример решен самостоятельно.':record?.drills===v.drill.n?' Для отметки мастерства решите новый пример без разбора.':''
   const display=checked?note((sample===proto.expected?'Верно. ':'Проверьте расчет. ')+proto.reason+' Подходит ' +sampleLetter(proto,proto.expected)+'.'+badge,sample===proto.expected?'':'warn'):small(proto.terms)
   return sheet('Еще один расчет','lab',(guided?tip(proto.brief)+'<div class="food-options samples">'+samples+'</div>':compareSamples(proto,sample))+display,
    btn('back','К результату')+(checked?mainBtn('labDrill','Новая задача'):mainBtn('drillCheck','Проверить',sample<0)),'Та же задача с другими условиями')
  }
  body=guided?tip(proto.brief)+'<div class="food-options samples">'+samples+'</div>'+
   (sample>=0?note('Выбран '+sampleLetter(proto,sample)+'. Проверь, что просила лавка.'):'')+
   details('Сравнить все свойства',...proto.order.map(i=>{
    const z=proto.samples[i];return count(sampleLetter(proto,i),rub(z.cost)+', '+z.quality+' из 100, '+days(z.life))
   })):compareSamples(proto,sample)+details('Полный расчет',
    ...proto.order.map(i=>count(sampleLetter(proto,i),rub(proto.samples[i].cost)+', качество '+proto.samples[i].quality+', '+days(proto.samples[i].life))),
    small(proto.terms||'Сравниваем стоимость за один ящик.'),proto.approximate?small('Для недостающего молока взяли цену соседей.'):'')
  buttons=next(guided?'Проверить':'Проверить выбор',sample===-1)
 }else{
  const right=sample===proto.expected||proto.expected===-1
  const score=studyScore(v,proto),result=D.studyResult(s,p,k,score)
  const target=sampleLetter(proto,proto.expected)
  const log=s.practice?.log?.find(r=>r.p===p&&r.visit===v.lesson?.visit)
  body=(v.lastRating===undefined?heroFood:mixingReport(v,result,score))+
   note((right?log?.corrected?'Теперь верно. ':'Верно. ':'Выбран '+sampleLetter(proto,sample)+'. Лучший ответ '+target+'. ')+proto.reason,right?'':'warn')+
   (log&&D.adult(s)?disclosure(v.trainingOpen,'Мастерство и тренировка',small(lessonRecord(log)),
    log.method!=='first'&&!log.mastered?small('Для отметки мастерства решите новый пример самостоятельно. Срок и цена исследования не изменятся.'):'',
    btn('labDrill','Еще раз с другими числами')+btn('labAgain','Новая задача по продукту')):'')+
   (a.capped?note('Вы уже изучили все три уровня. Опыт можно повторить бесплатно.'):'<h3>Исследование на ферме</h3>'+studyTerms(result,score)+
   (a.why?note(a.why+'. Можно закончить задание бесплатно.','warn'):'')+
   (a.why?'':btn('labFree','Завершить без оплаты'))+
   small('Разработку и розлив оплачиваем отдельно.'))
  if(!D.edition(s,p)?.current&&!s.research)body+=line('lab','Составить свой рецепт','Можно выбрать отдельную серию для покупателя.','kitchen:'+p,flag('На кухню'))
  if(!a.why)body+=btn('mini:lab',v.lastRating===undefined?'Смешать вкус бесплатно':'Попробовать другой вкус бесплатно')+small('Сохраним лучшую оценку. Оплата только после подтверждения.')
  buttons=(right?backOne:mainBtn('labPart:3','Исправить бесплатно'))+(a.why?mainBtn('labFree','В лабораторию'):btn('fundLab','Исследование за '+rub(a.fee),right?'primary':'quiet'))
 }
 return sheet(labels[part],'lab',progress+body,buttons,'Шаг '+(part+1)+' из '+steps)
}
const sampleLetter=(q,i)=>q.order.indexOf(i)===1?'Б':'А'
const studyScore=(v,q)=>Math.max(v.sample===(v.lesson?.question||q).expected||q.expected===-1?100:65,v.best||0,v.lesson?.best||0)
const useCase=v=>!v.curd&&D.adult(s)&&D.difficulty(s,'questions')!=='easy'
function missingStage(v){
 const i=Math.max(0,D.attempts(lessonState(v),v.p)-1)
 const first=Math.floor(D.roll(s.seed,v.p,1687)*3)
 const step=D.roll(s.seed,v.p,1688)<.5?1:2
 return (first+step*i)%3
}
function studyTerms(q,score){
 const later=q.saved?'Экономия '+days(q.saved)+'.':q.days===1?'':'При оценке от 75 работа займет на день меньше.'
 return metrics(['Молоко',q.litres+' л'],['Работа',days(q.duration)],['Плата',rub(q.fee)])+
  small((q.why?'':'Если начать сейчас, будет готово в день '+q.ready+'. ')+later+(q.track<0?' Стартовый интерес к новинке +'+q.interest+'%.'+(score<70?' От 70 баллов прибавка составит 15%.':''):' Улучшение рецепта. '+techEffect(q.p,q.track)))+
  (q.why?'':small('После оплаты останется '+q.after+' л молока и '+rub(q.left)+'.'))
}
function labReceipt(v){
 const q=D.studyResult(s,v.p,v.track,v.score)
 return sheet('Запустить исследование?','lab',hero('p'+v.p,'Оценка '+v.score+' из 100',article(v.p),(v.lastMix?safe(v.lastMix)+' ':'')+'Деньги и молоко пока на ферме.')+
  studyTerms(q,v.score)+whyNote(q.why),
  btn('back','Отмена')+mainBtn('approveStudy','Запустить за '+rub(q.fee),!!q.why))
}
function confirmStudy(v,approved=false){
 const {p,track,score,sample,taste}=v
 if(!approved&&checkReserve('research',[p,track,score,sample],()=>confirmStudy(v,true)))return
 if(D.research(s,p,track,score,sample,!!v.lesson)){
  if(taste!==undefined&&!v.tasteSaved)D.finishTasting(s,taste,v.blend)
  s.minis={...s.minis,lab:Math.max(score,s.minis?.lab||0)}
  persist();hud();sound('success')
  while(['workshop','lab'].includes(historyStack.at(-1)?.id))historyStack.pop()
  show('lab',{p},true);toast('Исследование начато. Результат в день '+s.research.ready+'.','lab')
 }else render(true)
}
function workshopAction(id,i,b){
 if(view.id!=='workshop')return
 const v=view
 const scenario=useCase(v)?D.situation(lessonState(v),v.p):null,known=repeatLesson(v)
 const q=sampleProblem(v)
 if(id==='labDrill'&&D.adult(s)&&v.lesson&&(v.part===4||v.drill?.checked)){
  const r=s.practice?.log?.find(r=>r.p===v.p&&r.visit===v.lesson.visit)
  const n=Math.min(9999999,Math.max(v.drill?.n||0,r?.drills||0)+1)
  const task=D.sameRule(s,v.p,v.track,v.lesson.question,n)
  if(!v.drill)historyStack.push({...v,trainingOpen:true})
  return show('workshop',{...v,part:3,sample:-1,drill:{n,task,checked:false}},true)
 }
 if(v.drill){
  if(id==='tasteTest'&&[0,1].includes(i))return update({sample:i,drill:{...v.drill,checked:false}})
  if(id==='drillCheck'&&v.sample>=0){
   if(D.markPractice(s,v))vault.save(currentSlot,s)
   return update({drill:{...v.drill,checked:true}})
  }
  return
 }
 if(id==='labSkip'&&known&&v.part<2)return update({part:3,found:true,done:3,hint:'',skipped:true},false)
 if(id==='labClue'&&v.part<2){
  if(v.part===1&&v.done>=3)return
  return update({hint:studyReview(v),revealed:true,assisted:true})
 }
 if(id==='labPart'){
  if(i>v.part&&((v.part===0&&!v.found)||(v.part===1&&v.done<3)||(v.part===3&&v.sample===-1)))return
  if(i===4&&v.part===3&&!v.curd&&v.sample>=0&&D.reviewLesson(s,v,q,studyScore(v,q)))vault.save(currentSlot,s)
  if(i>=0&&i<=(v.curd?2:4)&&Math.abs(i-v.part)===1)update({part:i,hint:'',mistakes:0,revealed:false},false)
 }else if(id==='labPick'&&v.part===0){
  if(!v.found){
   const hit=i===0,mistakes=(v.mistakes||0)+Number(!hit)
   const reveal=mistakes>=2||!!v.revealed
   update({found:hit,mistakes,revealed:reveal,assisted:v.assisted||reveal,retried:v.retried||!hit,hint:hit?'Верно. '+(scenario?.explain||'Можно перейти к следующему шагу.'):
    reveal?studyReview(v):scenario?.hint||pictureHints[v.curd?12:v.p]})
   sound(hit?'success':'tap')
  }
 }else if(id==='labStep'&&v.part===1){
  const expected=known?missingStage(v):v.done,hit=i===expected,mistakes=hit?0:(v.mistakes||0)+1
  const reveal=!hit&&(mistakes>1||!!v.revealed)
  update({done:hit?known?3:v.done+1:v.done,mistakes,revealed:reveal,assisted:v.assisted||reveal,retried:v.retried||!hit,hint:hit?'':reveal?studyReview(v):chainHint(v.curd?12:v.p,expected)})
  sound(hit?'success':'tap')
 }else if(id==='tasteTest'&&v.part===3&&[0,1].includes(i))update({sample:i})
 else if(v.part===4&&!v.curd&&[0,1].includes(v.sample)){
  if(id==='labAgain'&&D.adult(s)&&v.lesson)return workshopStart(v.p)
  if(id==='labFree'){
   if(historyStack.at(-1)?.id==='lab')historyStack.pop()
   return show('lab',{p:v.p},true)
  }
  if(id==='retryTaste'&&v.blendReview)return beginRound('lab',undefined,false,v.tasteContext)
  if(id==='fundLab'){
   const {id:screen,...lesson}=v
   return show('labReceipt',{...lesson,score:studyScore(v,q)})
  }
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
 return line('journal','Книга вкусов',tried?'Отзывы, '+tried+' из '+D.products.length:'Отправьте ящик на отзыв в лавку.','tasting'+selected,flag(gold?'★ '+gold:'Открыть','yellow'))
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
 const compare=grade&&(grade.quality<92||grade.short)?D.compareBatch(s,p,1):null
 const improve=compare&&compare.standard.after>=0?' Новый ящик. Обычный получит '+compare.standard.quality+' из 100, отборный за доплату '+rub(compare.extra)+' получит '+compare.special.quality+'.':''
 return sheet('Книга вкусов','journal',
  row('<b>Отзывы, '+tried+' из '+D.products.length+'</b>',flag('★ '+gold+' из '+D.products.length,'yellow'))+
  reminder+'<div class="taste-pages">'+group+'</div>'+
  card(line('p'+p,t.name,t.brand,'',flag(review?review.quality+' / 100':label,excellent?'yellow':''),'taste-selected'),
   review?'<h2>'+label+'</h2>'+small('"'+shopNotes[p]+'"'):'',active,why?small(why):q.tip?small(q.tip):'',
   grade?small(goal)+(stock?small(stock+improve):''):'',!q.why?note('"Добрая лавка" готова купить ящик за '+rub(q.unit)+'. Заберут сами. За пропуск штрафа нет. Можно позвать один раз за день.'):'')+
  details('Как собрать коллекцию',small('Нажмите на любую упаковку. Сперва откройте рецепт в лаборатории. Первый отзыв запишем после доставки. Если оценка ниже 92, через три дня можно показать улучшенную партию.'),
   small('За золото на всех двенадцати карточках в профиле появится награда "Золотая ложка".'))+
  (gold===D.products.length?line('trophy','Золотая ложка','У всех рецептов высшая отметка!','profile'):''),
  btn('workshop:'+p,'Как делают?')+mainBtn(action,next),
  gold===D.products.length?'Коллекция собрана!':'Выберите продукт для пробы')
}
