// The tasting counter, from the daily brief to the receipt. All prices and
// scores on these screens come from the kitchen and the live production plan.
const flavors=[
 ['Жирность','Вкус молока','Сливки делают вкус молока насыщеннее. Легкий и сливочный варианты различаются жирностью.'],
 ['Густота','Клубника','Пюре меняет и вкус, и цвет. Клубника не должна заглушать вкус йогурта.'],
 ['Густота','Кислинка','Закваска меняет вкус молока. Кислинку и густоту можно менять отдельно.'],
 ['Густота','Сливки','Десерт может быть воздушным или плотным. Сливки делают его нежнее.'],
 ['Жирность','Пышность','Сливки отделяют от молока. При взбивании в них появляются пузырьки воздуха.'],
 ['Густота','Кислинка','Закваска придает кефиру кисломолочный вкус. Здесь три степени кислинки.'],
 ['Жирность','Кислинка','Сметану делают из сливок с закваской. Насыщенность и кислинку оценим отдельно.'],
 ['Плотность','Размер зерна','Чем больше сыворотки отделили от сгустка, тем плотнее может стать творог.'],
 ['Густота','Вкус топленого молока','У ряженки кремовый цвет. Его дает молоко, которое долго нагревали до сквашивания.'],
 ['Мякоть','Сок','Вместо обычной молочной основы здесь сыворотка. Доля сока влияет на вкус.'],
 ['Густота','Персик','Пюре окрашивает йогурт. Оттенок можно сравнить с образцом из письма.'],
 ['Густота','Вишня','Вишня и творожная основа лежат слоями. Сколько ягодного слоя просят покупатели?']
]
const blendLabels=['Легкая','Средняя','Высокая']
const wrapLabels=['Простая','Яркая','Защитная']
const letters=[
 [D.briefShops[0],'Покупателям важна цена. Сохраним вкус и уложимся в бюджет.','sampleBudget'],
 [D.briefShops[1],'Вкус как на картинке и красивая упаковка для витрины.','sampleTaste'],
 [D.briefShops[2],'До нас далеко. Нужен запас свежести на один день.','sampleLife']
]
const testVials=['А','Б']
function shapeLabels(p,i){
 if(i===2)return wrapLabels
 if(!i)return p===9?['Мало','Средне','Много']:blendLabels
 return p===7?['Мелкое','Среднее','Крупное']:[0,8].includes(p)?['Мягкий','Средний','Яркий']:
  [1,3,9,10,11].includes(p)?['Немного','Средне','Много']:['Слабая','Средняя','Сильная']
}
function glass(p,code,id){
 const [x,y,z]=D.blendParts(code)
 const tint=({1:['#ffd5d5','#ffa2aa','#d84a60'],9:['#fff3a3','#ffc333','#ef9319'],10:['#ffe0b2','#ffbb69','#f79037'],11:['#ee95ab','#d43b62','#8f1849']})[p]
 const cream=p===8?['#ffe4bb','#f2be83','#d99669'][y]:['#fffef7','#fff6db','#ffe9b4'][x]
 const color=tint?.[y]||cream,base=tint&&p!==11?color:cream
 const h=59-12*y,top=25-x*3
 const lid=['#d9c39b','#4aa961','#4aaed9'][z]
 const bits=Array.from({length:4+4*y},(_,i)=>{
  const cx=29+D.roll(p,i,151)*40,cy=27+D.roll(p,i,114)*36
  return '<circle cx="'+cx.toFixed(2)+'" cy="'+cy.toFixed(2)+'" r="'+(p===7?2+y:1+((i+1)%3)*.55)+'" fill="'+(tint&&p!==11?'#c23741':'#e1af65')+'" opacity=".35"/>'
 }).join('')
 return `<svg viewBox="0 0 100 90" class="sample-cup" aria-hidden="true">
  <defs>
   <clipPath id="rim${id}"><path d="M18 18 Q18 13 50 13T82 18L74 69C73 77 27 77 26 69Z"/></clipPath>
   <linearGradient id="tile${id}"><stop stop-color="#548595" stop-opacity=".3"/><stop offset=".17" stop-color="white" stop-opacity=".25"/><stop offset=".6" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="#6d6265" stop-opacity=".35"/></linearGradient>
   <linearGradient id="metal${id}" x1="0" x2=".17" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="${lid}"/></linearGradient>
  </defs>
  <ellipse cx="51" cy="75" rx="34" ry="6" fill="#51402d" opacity=".13"/>
  <g clip-path="url(#rim${id})">
   <rect width="100" height="80" fill="#faffff" opacity=".7"/>
   <g class="dollop">
    <path d="M15 ${top+3}Q27 ${top-5} 49 ${top}T85 ${top}V80H15Z" fill="${base}"/>
    ${bits}
    ${tint?'<path d="M20 '+h+'Q30 '+(h+5)+' 46 '+h+'T83 '+h+'V80H20Z" fill="'+color+'"/><path d="M16 '+h+'Q30 '+(h+5)+' 46 '+h+'T83 '+h+'" fill="none" stroke="#fff" stroke-width="3" opacity=".5"/>':''}
   </g>
   <rect width="100" height="80" fill="url(#tile${id})"/><path d="M26 28L30 57" stroke="white" stroke-width="4" stroke-linecap="round" opacity=".7"/>
  </g>
  <path d="M18 18L26 69C27 77 73 77 74 69L82 18" stroke="#627b72" stroke-opacity=".65" stroke-width="1.6" fill="none"/>
  <path d="M15 12Q50 -2 85 12V17Q50 30 15 17Z" fill="url(#metal${id})" stroke="${lid}" stroke-width="1.5"/>
  <path d="M15 15Q49 26 85 15" stroke="${lid}" stroke-width="4" fill="none"/>
  ${z===1?'<path d="M50 56C24 41 45 30 50 40C55 30 76 41 50 56" fill="#df4668" stroke="white" stroke-width="2"/>':z===2?'<path d="M38 38L50 34L62 38Q62 52 50 58Q38 52 38 38" fill="#2585ac" stroke="white" stroke-width="2"/><path d="M45 45l4 4 7-8" fill="none" stroke="white" stroke-width="3" stroke-linecap="round"/>':''}
 </svg>`
}
function kitchenDoor(p){
 const e=D.edition(s,p),n=D.recipeNotes(s,p).length
 if(s.research?.pilot&&s.research.p===p)return note('Аня записала рецепт. Первая серия будет доступна после внедрения.')
 if(e?.current)return seriesCard(p)
 const info=e?.review?'Отзыв за прошлую серию · '+e.review.quality+' из 100. ':''
 return line('lab','Пробная кухня',info+(n?'Сохранено образцов · '+n+'. Сравним?':'Соберите свой вкус для магазина. Пробы бесплатны.'),'kitchen:'+p,flag(n?'К пробам':'Письмо','yellow'))
}
function seriesDescription(p,code,request=s.day,litres=0){
 const q=D.blendPlan(s,p,code,request,litres)
 const quality=q.missing?'Для оценки качества нужно больше молока.':'Качество '+q.quality+' из 100'+(q.qualityGain?' (+'+q.qualityGain+')':'')+'.'
 const price=q.fee===q.regular?'Цена за ящик не изменится.':'По обычному рецепту '+rub(q.regular)+'.'
 return quality+' Срок хранения '+days(q.life)+'. Розлив одного ящика по текущей цене '+rub(q.fee)+'. '+price
}
// The glass and package belong to the lot, even after the next brief arrives.
function blendLabel(p,code,id,caption){
 const parts=D.blendParts(code)
 const labels=parts.map((n,i)=>mixName(p,i)+' · '+mixTarget(p,parts,i).toLowerCase())
 return '<div class="blend-name">'+glass(p,code,id)+'<div><b>'+caption+'</b>'+small(labels.join('<br>'))+'</div></div>'
}
function lotRecipe(l){
 if(!l.edition)return ''
 const e=D.edition(s,l.p),same=e?.first===l.edition
 const code=l.blendCode??(same?e.code:null)
 if(!D.validBlend(code))return ''
 const msg=same?(e.review?'Оценка этой серии · '+e.review.quality+' из 100. Интерес +'+e.review.boost+' п.':
  'После первой доставки этой серии магазин пришлет отзыв.'):'Партия сохранила вкус и упаковку прошлой серии.'
 const offer=D.pickupInfo(s,l.p)
 return card(blendLabel(l.p,code,'lot','Свой рецепт · день '+l.edition),small(msg),
  !offer.why&&offer.lotId===l.id?link('sampleOffer:'+l.p,'Самовывоз · '+rub(offer.value)):'',link('lab:'+l.p,'В лабораторию'))
}
function seriesTrail(p,e){
 const made=s.jobs.find(j=>j.lot?.edition===e.first&&j.lot.p===p)
 const drive=s.jobs.find(j=>j.p===p&&j.batch?.edition===e.first)
 const lots=s.lots.filter(l=>l.p===p&&l.edition===e.first).sort((a,b)=>a.end-b.end||a.id-b.id)
 const n=D.sum(lots,l=>l.qty)
 const where=drive?link('watch:'+drive.id,'В пути · следить за машиной'):
  lots[0]?link('lot:'+lots[0].id,'На складе · '+plural(n)+' · открыть партию'):made?link('watch:'+made.id,'К конвейеру'):''
 const status=e.review?'Покупатели оценили на '+e.review.quality+' из 100. Интерес +'+e.review.boost+' п.':
   drive?'Первая оценка появится после доставки.':n?'На обычные заказы сначала уйдут ящики с ближайшим сроком.':
   made?'Ждем готовые ящики.':e.enabled?'Выпустите ящик и доставьте покупателям, чтобы получить отзыв.':'Включите свой рецепт для следующей партии.'
 return small('В серии · '+plural(e.made)+'. '+status)+where
}
function pickupDoor(p,e){
 if(!e.bid)return ''
 if(e.pickup)return small('Самовывоз для «'+D.briefShops[e.aim]+'» оформлен · день '+e.pickup+'.')
 const a=D.pickupInfo(s,p)
 const text='«'+a.name+'» · 1 ящик за '+rub(a.value)
 return a.why?small(text+'. '+a.why+'.'):btn('sampleOffer:'+p,'Самовывоз · '+text,'cream-btn')
}
function pickupPage({p}){
 const e=D.edition(s,p),a=D.pickupInfo(s,p)
 if(a.why)return sheet('Самовывоз','truck',note(a.why),mainBtn('back','Назад'))
 const tip=e.review?'Оценка серии уже получена.':'После первой доставки в карточке рецепта появится отзыв.'
 return sheet('Ответ на письмо','truck',
  '<div class="bench-letter">'+blendLabel(p,e.code,'pickup','«'+a.name+'»')+
   '<p>Заберем один ящик за <b class="offer-sum">'+rub(a.value)+'</b>. Приедем сами. Оплата в <span class="offer-sum">'+eta(a.end)+'</span>.</p></div>'+
  line('p'+p,article(p),'Партия № '+a.lotId+' · качество '+a.quality)+
  metrics(['Выручка',rub(a.value)],['Затраты',rub(a.cost)],['С ящика',signed(a.net)])+
  small('Цена на рынке сегодня около <span class="offer-sum">'+rub(D.quote(s,p))+'</span>. Расходы на разработку уже оплачены отдельно. '+tip)+
  (s.orders.some(o=>o.p===p&&o.trial)?note('Для дегустации в «Доброй лавке» нужен отдельный ящик. Здесь заберут только свободный.'):'')+
  small('Предложение действует по день '+e.until+'. Можно отказаться без штрафа.'),
  btn('back','Назад')+mainBtn('sampleSend:'+p,'Отдать 1 ящик'),pr(p).name)
}
function seriesCard(p,showOffer=true){
 const e=D.edition(s,p)
 if(!e?.current)return ''
 const label=e.enabled?'Активен':'На паузе'
 return card(row('<b>Свой рецепт · по день '+e.until+'</b>',flag(label)),
  small(seriesDescription(p,e.code,e.request)),
  seriesTrail(p,e),showOffer?pickupDoor(p,e):'',
  details('Состав серии',blendLabel(p,e.code,'blend','Образец из лаборатории')),
  btn('toggleSeries:'+p,e.enabled?'Вернуть обычный рецепт':'Включить свой рецепт','link'))
}

const blendQuote=(p,code)=>D.blendPlan(s,p,code)
const mixName=(p,i)=>i===2?'Упаковка':flavors[p][i]
const mixTarget=(p,parts,i)=>shapeLabels(p,i)[parts[i]]
function blendTip(p,b){
 const i=b.diff.findIndex(v=>v!==0)
 if(i===-1)return 'Все совпало! Можно сохранить образец и выбрать его для выпуска.'
 if(i===2)return 'Ориентир на крышке. Нужна упаковка "'+wrapLabels[b.aim]+'".'
 const text=D.expert(s)?(b.diff[i]>0?'чуть меньше':'чуть больше'):'нужно "'+mixTarget(p,D.blendParts(b.target),i)+'"'
 return mixName(p,i)+', '+text+'.'
}
function blendMeter(p,parts){
 return [0,1].map(i=>'<div class="blend-attr"><span>'+mixName(p,i)+'</span><i role="img" aria-label="'+mixTarget(p,parts,i)+'">'+
   [0,1,2].map(n=>'<em class="'+(n<=parts[i]?'painted':'')+'"></em>').join('')+'</i></div>').join('')+
  '<div class="wrap-chip">'+wrapLabels[parts[2]]+'</div>'
}
function labGlass(p,code,id,title){
 return '<div class="mix-item"><b>'+title+'</b>'+glass(p,code,id)+blendMeter(p,D.blendParts(code))+'</div>'
}
function mixingCue(p,b,repeated){
 if(repeated)return D.junior(s)?'Измени хотя бы один шаг, чтобы пробы отличались.':'Измените хотя бы один шаг, чтобы образцы отличались.'
 return b.exact?'Все совпало!':blendTip(p,b)
}
function mixPanel(p,code,index){
 const b=D.blendStats(s,p,code),codes=D.recipeNotes(s,p)
 const picture='<div class="mix-tray">'+labGlass(p,b.target,'left','Заказ')+labGlass(p,code,'right','Проба '+testVials[index])+'</div>'
 const choose=[0,1,2].map(i=>{
  const opts=shapeLabels(p,i).map((text,v)=>{
   const c=b.parts[i]===v
   const mark=c?' selected':D.junior(s)&&v===D.blendParts(b.target)[i]?' wanted':''
   return '<button type="button" data-act="mixPart:'+i+':'+v+'" aria-pressed="'+c+'" class="mix-choice'+mark+'">'+text+'</button>'
  }).join('')
  return '<div class="blend-input"><b>'+mixName(p,i)+'</b><div role="group" aria-label="'+mixName(p,i)+'">'+opts+'</div></div>'
 }).join('')
 const repeated=codes.includes(code)
 const caption=mixingCue(p,b,repeated)
 const bill=blendQuote(p,code)
 const cost='Розлив · '+rub(bill.fee)+' за ящик · '+days(bill.life)
 return {body:picture+'<div class="blend-status'+(b.exact&&!repeated?' ideal':'')+'" aria-live="polite">'+caption+'</div>'+
  '<div class="blend-controls">'+choose+'</div>'+small(cost),
  bar:btn(codes.length?'benchStep:compare':'benchStep:letter',codes.length?'К пробам':'К письму')+
   mainBtn('sampleSave',(index<codes.length?'Заменить ':'Сохранить ')+testVials[index],repeated)}
}
function comparePanel(p,codes){
 const columns=codes.map((code,i)=>{
  const b=D.blendStats(s,p,code),q=blendQuote(p,code)
  const go=b.acceptable
  return '<div class="vial">'+labGlass(p,code,'sample'+i,'Проба '+testVials[i])+
   flag(b.exact?'Точно!':b.acceptable?'Подходит':'Доработать',b.acceptable?'':'yellow')+
   '<b>'+rub(q.fee)+' · '+days(q.life)+'</b>'+
   small(b.exact?'Совпадает с письмом':blendTip(p,b))+
   (go?mainBtn('sampleReview:'+i,'Выбрать '+testVials[i]):'')+btn('sampleEdit:'+i,'Изменить','link')+'</div>'
 }).join('')
 const exact=codes.length===1&&D.blendStats(s,p,codes[0]).exact
 const next=codes.length===1&&!exact?'<div class="vial empty-sample">'+img('lab')+'<b>Проба Б</b>'+small(D.junior(s)?'Измени один шаг. Что поменяется?':'Измените одно свойство и сравните образцы.')+btn('sampleEdit:1','Смешать Б')+'</div>':''
 return {body:'<div class="sample-pair">'+columns+next+'</div>'+
  small('Сравниваем плату за розлив одного ящика и срок хранения. Утром придет новое письмо, а эти пробы освободят место следующей паре.')+
  (exact?small('Образец совпал с письмом. Вторую пробу можно пропустить.')+link('sampleEdit:1','Сравнить с другой упаковкой'):D.expert(s)&&codes.length===1?note('Магазин просит точное совпадение. Измените первую пробу или смешайте вторую.'):''),
  bar:btn('benchStep:letter','К письму')+(D.kitchenPair(s,p,true)?btn('benchStep:guided','Задание магазина'):btn('back','Назад'))}
}

function letterHint(pair,explain){
 const [x,y]=pair.offers,key=pair.criterion
 const value=o=>({life:days(o.life),cost:rub(o.fee),quality:o.quality+' из 100',taste:o.taste+' из 100'})[key]
 const what={life:'Срок хранения',cost:'Плата за розлив',quality:'Качество',taste:'Совпадение с письмом'}[key]
 const compare=what+'. У серии А '+value(x)+', у серии Б '+value(y)+'.'
 const why={life:'Нужен больший запас времени.',cost:'Из двух сумм выбираем меньшую.',quality:'Сравниваем баллы качества.',taste:'Сравниваем близость к рецепту покупателя.'}[key]
 return compare+' '+why+(explain?' Подходит серия '+testVials[pair.best]+'.':'')
}
const letterReasons={cost:'Дешевле разлить',life:'Дольше хранится',quality:'Выше качество',taste:'Ближе к образцу'}
const activePair=(p,v=view)=>v.free?null:D.kitchenPair(s,p,!!v.guidedPair)
function compareLetter(p,pair,index,feedback){
 const columns=pair.offers.map((q,i)=>'<div class="vial">'+labGlass(p,q.code,'sample'+i,'Серия '+testVials[i])+
  '<b>'+rub(q.fee)+'</b>'+small(days(q.life))+small('Качество '+(q.missing?'пока неизвестно':q.quality+' / 100'))+small('Совпадение '+q.taste+' / 100')+
  btn('letterPick:'+i,index===i?'Выбрана '+testVials[i]:'Выбрать '+testVials[i],index===i?'letter-pick':'')+'</div>').join('')
 const picked=pair.offers[index]
 return {body:note('<b>'+D.briefShops[pair.aim]+'</b>. '+pair.brief)+
  small('Расчет на один ящик. Качество зависит от молока, совпадение показывает близость к образцу.')+
  '<div class="sample-pair">'+columns+'</div>'+
  (picked?'<h3>Почему серия '+testVials[index]+'?</h3>'+group(...Object.entries(letterReasons).map(([reason,text])=>btn('letterWhy:'+reason,text))):'')+
  (feedback?note(feedback,'warn'):'')+link('letterHint','Разобрать выбор'),
  bar:btn('benchStep:letter','К письму')+btn('back','Закрыть без оплаты')}
}
function reviewPanel(p,code,index,argument){
 const a=D.seriesOffer(s,p,code,true,argument)
 const status=(a.open?'Можно выпускать уже сегодня.':'В день '+(s.day+a.time)+' можно внедрить рецепт.')+
  ' Серия действует четыре дня. После первой продажи покупатели пришлют отзыв.'
 const body='<div class="blend-name">'+glass(p,code,'final')+'<div><b>'+(argument?'Серия ':'Проба ')+testVials[index]+(a.exact?' точно по заказу':' подходит для заказа')+'</b>'+small(seriesDescription(p,code,s.day,a.litres))+'</div></div>'+
  (argument?note(letterHint(activePair(p),true)):'')+note(status)+small('«'+D.briefShops[a.aim]+'» заберет один ящик за <span class="offer-sum">'+rub(a.bid)+'</span>. Самовывоз по желанию.')+metrics(['На пробу',a.litres+' л'],['Оплата',rub(a.fee)],['Останется',rub(s.cash-a.fee)])+
  small('Сейчас оплатите только разработку и отдадите молоко на пробу. Количество ящиков выберете в цехе. Там же увидите цену розлива с учетом скидок и минимальной платы.')+
  (a.why?note(a.why,'warn')+(D.raw(s)-D.rawHold(s)<a.litres?link('buy:raw','Купить молоко'):'')+
    (s.buildings.lab<Math.max(1,pr(p).lab)?link('build:lab','К строительству'):''):'')
 return {body,bar:btn('benchStep:compare','К пробам')+(a.why?btn('lab:'+p,'В лабораторию'):mainBtn('sampleFund','За рецепт · '+rub(a.fee)))}
}
function kitchenPage({p,code,index,stage,argument,feedback}){
 const j=D.shopBrief(s,p),letter=letters[j.aim],pair=activePair(p),codes=pair?.codes||D.recipeNotes(s,p)
 let panel
 if(pair&&stage==='compare')panel=compareLetter(p,pair,index,feedback)
 else if(stage==='mix'&&!pair)panel=mixPanel(p,code,index)
 else if(stage==='compare'&&codes.length)panel=comparePanel(p,codes)
 else if(stage==='review'&&codes[index]!==undefined)panel=reviewPanel(p,codes[index],index,argument)
 else if(pair){
  panel={body:hero('lab','Письмо от покупателя',letter[0],pair.brief)+
   note('Технолог предложил две серии. Выберите одну и объясните решение.')+
   small('Проверка бесплатна. Магазин заберет один ящик за '+rub(D.briefPrice(s,p))+'. Решение о запуске останется за вами.'),
   bar:btn('benchStep:free','Смешать свою пробу')+mainBtn('benchStep:compare','Сравнить серии')}
 }else{
  const q=blendQuote(p,j.target)
  const goal=['Розлив до '+rub(q.fee)+' за ящик','Яркая крышка с сердцем','Хранение от '+days(q.life)][j.aim]
  panel={body:'<div class="bench-letter"><div class="blend-name">'+glass(p,j.target,'shop')+
    '<div><b>'+letter[0]+'</b>'+small('Письмо до конца дня')+'</div></div><p>'+letter[1]+'</p><strong>'+goal+'</strong>'+small('Купим один ящик за <span class="offer-sum">'+rub(D.briefPrice(s,p))+'</span>. Заберем сами.')+'</div>'+
    tip(flavors[p][2])+small('Смешайте пробу по картинке. '+(D.expert(s)?'Для заказа достаточно одной точной пробы. ':'Вторую пробу можно сделать для сравнения. ')+
    'Деньги и молоко понадобятся только при запуске.')+
    details('Памятка технолога',small('В игре простая упаковка снижает расходы, яркая дает +2 к качеству, защитная добавляет день хранения. За точное совпадение еще +2 к качеству. Параметры и сроки условные.'),
     link('workshop:'+p,'Как делают этот продукт')),
    bar:btn('back','Назад')+(codes.length?mainBtn('benchStep:compare','К пробам'):mainBtn('sampleEdit:0','Смешать пробу'))}
 }
 return sheet('Пробная кухня','lab',panel.body,panel.bar,pr(p).name)
}
// Recorded mixing lessons remain available for small children. An
// adult's quantities and reasons follow the active offer, even after an
// incorrect argument. Never read out a different buyer or a free action
// in place of confirmation of payment.
function kitchenPrompt({p,code,index,stage,feedback,argument}){
 const pair=activePair(p),codes=pair?.codes||D.recipeNotes(s,p)
 if(stage==='review'&&codes[index]!==undefined){
  const a=D.seriesOffer(s,p,codes[index],true,argument)
  if(a.why)return a.why
  return (argument?'Серия ':'Проба ')+testVials[index]+'. За рецепт '+rub(a.fee)+', молока '+a.litres+' л. Розлив оплачивается отдельно.'
 }
 if(pair){
  if(feedback&&stage==='compare')return feedback
  const task=stage==='compare'&&pair.offers[index]?'Почему серия '+testVials[index]+'?':'Выберите серию и объясните выбор.'
  return pair.brief+' '+task
 }
 if(stage==='mix')return mixingCue(p,D.blendStats(s,p,code),codes.includes(code))
 if(stage==='compare'&&codes.length){
  if(D.expert(s)&&codes.length===1&&!D.blendStats(s,p,codes[0]).exact)return 'Измените пробу. Магазин просит точное совпадение.'
  if(!codes.some(c=>D.blendStats(s,p,c).acceptable))return 'Сравните свой образец с пожеланием покупателя. Измените один шаг.'
  return 'Выберите подходящую пробу. До оплаты можно вернуться к письму.'
 }
 return letters[D.shopBrief(s,p).aim][1]+' Смешайте пробу по картинке.'
}
function kitchenVoice(){
 const {p,code,stage,index}=view,codes=D.recipeNotes(s,p)
 if(stage==='mix'){
  const z=D.blendStats(s,p,code)
  return codes.includes(code)?'labTry':z.exact?'labGood':view.edited?'labTry':'sampleColor'
 }
 if(stage==='compare'){
  const accepted=codes.some(c=>D.blendStats(s,p,c).acceptable)
  if(!accepted&&codes.length===1&&D.expert(s))return 'experiments'
  if(!accepted)return codes.length===2?'sampleAgain':'labMore'
  return codes.length===2?'labTaste':'sampleGood'
 }
 if(stage==='review')return s.recipes.includes(p)?'pilotCost':'labGood'
 return letters[D.shopBrief(s,p).aim][2]
}
function kitchenAction(id,a,b,approved=false){
 const k=Number(a)
 if(id==='kitchen'){
  if(!Number.isInteger(k)||!pr(k)||s.booklet)return
  return show('kitchen',{p:k,stage:D.recipeNotes(s,k).length?'compare':'letter'})
 }
 if(id==='sampleOffer'){
  if(!['factory','lab','lot'].includes(view.id)||D.pickupInfo(s,k).why)return
  return show('sampleOffer',{p:k})
 }
 if(id==='sampleSend'){
  if(view.id!=='sampleOffer'||view.p!==k)return
  const a=D.pickupInfo(s,k)
  if(!a.why&&success(D.pickupSeries(s,k),'Оплата в '+eta(a.end)+' · '+rub(a.value),'truck')){
   Valley.watchJob(s.jobs.find(j=>j.type==='sale'&&j.p===k&&j.batch?.edition===s.editions[k].first&&j.name===a.name)?.id)
   sound('drive')
  }
  return
 }
 if(id==='toggleSeries'){
  if(!['factory','lab'].includes(view.id)||view.p!==k)return
  if(D.chooseSeries(s,k,!D.edition(s,k)?.enabled)){persist();hud();sound('pop');render(true)}
  return
 }
 if(view.id!=='kitchen')return
 const {p,index,code,stage,argument}=view,pair=activePair(p),codes=pair?.codes||D.recipeNotes(s,p)
 if(id==='benchStep'&&a==='guided'&&D.kitchenPair(s,p,true))return update({stage:'letter',free:false,guidedPair:true,index:-1,argument:null,feedback:''},false)
 if(id==='benchStep'&&a==='free'&&pair){
  const target=D.shopBrief(s,p).target,code=D.recipeNotes(s,p)[0]??(target===13?3:13)
  return update({free:true,guidedPair:false,stage:'mix',index:0,code,argument:null,feedback:'',edited:false},false)
 }
 if(pair&&stage==='compare'&&id==='letterHint')return update({feedback:letterHint(pair,true)})
 if(pair&&stage==='compare'&&id==='letterPick'&&[0,1].includes(k))return update({index:k,feedback:''})
 if(pair&&stage==='compare'&&id==='letterWhy'&&[0,1].includes(index)){
  if(index===pair.best&&a===pair.criterion)return update({stage:'review',argument:a,feedback:''},false)
  const errors=(view.letterErrors||0)+1
  return update({letterErrors:errors,feedback:letterHint(pair,errors>1)})
 }
 if(pair&&['sampleEdit','mixPart','sampleSave','sampleReview'].includes(id))return
 if(id==='benchStep'&&(['letter','compare'].includes(a)))return update({stage:a},false)
 if(id==='sampleEdit'&&[0,1].includes(k)&&k<=codes.length){
  const target=D.shopBrief(s,p).target
  const experiment=k===1&&codes[0]===target?D.mixPart(target,2,D.blendParts(target)[2]===2?0:2):null
  const initial=codes[k]??experiment??codes[0]??(target===13?3:13)
  return update({index:k,code:initial,stage:'mix',edited:false},false)
 }
 if(id==='mixPart'&&stage==='mix'){
  const next=D.mixPart(code,k,+b)
  if(next===code)return
  sound(k===2?'bottle':'bubble')
  return update({code:next,edited:true})
 }
 if(id==='sampleSave'&&stage==='mix'&&D.saveSample(s,p,code,index)){
  persist();sound('chime')
  return update({stage:'compare'},false)
 }
 if(id==='sampleReview'&&stage==='compare'&&D.validBlend(codes[k]))return update({stage:'review',index:k},false)
 if(id==='sampleFund'&&stage==='review'&&!approved&&checkReserve('fundBlend',[p,codes[index],true,argument],()=>kitchenAction(id,a,b,true)))return
 if(id==='sampleFund'&&stage==='review'&&D.fundBlend(s,p,codes[index],true,argument)){
  persist();hud();sound('new')
  const started=s.recipes.includes(p)
  while(['workshop','lab','factory'].includes(historyStack.at(-1)?.id))historyStack.pop()
  show(started?'factory':'lab',{p,n:1},true)
  if(!started)toast('Опыт начат. Результат в день '+s.research.ready,'lab')
 }
}
