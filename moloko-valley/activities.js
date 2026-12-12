// UI for optional activities. Only confirmed actions reach Dairy.
let hand=[],feedback='',selectedGrade=false,marketMode='fair',fairCount=1,activityFrame=0,activityStart=0
let indicator=.5,slowWheel=false
const feedSymbol=[
 '<path d="M5 24 17 17 48 22 37 31 5 28Z" fill="#ffe390"/><path d="M4 25 37 30 36 49 4 44Z" fill="#ecaa36"/><path d="M37 30 48 22 48 42 36 49Z" fill="#c87923"/><path d="M5 30 36 35M7 39 35 44M5 34 35 39" stroke="#ffd972" stroke-width="2"/><path d="M11 45V26L22 18M29 48V29L41 21" fill="none" stroke="#926330" stroke-width="3"/>',
 '<path d="M32 23Q22 10 29 4Q34 4 34 14Q38 2 45 6Q47 10 39 15Q55 9 51 18Q49 22 35 24" fill="#4b9538"/><path d="M5 48Q12 21 23 15Q35 9 39 26Q37 35 5 48" fill="#ed7225"/><path d="M5 48Q13 16 27 15Q33 14 34 19Q26 25 5 48" fill="#ffa52b"/><path d="M17 23 23 27M10 36 16 39M30 28 34 32" stroke="#c4581a" stroke-width="2.8"/>',
 '<path d="M26 19Q24 8 30 3" stroke="#82442d" stroke-width="4" fill="none"/><path d="M27 14Q33 3 45 7Q40 17 27 14" fill="#52a840"/><path d="M26 17C-5 3 1 55 22 48Q26 46 29 48C48 54 55 6 26 17" fill="#cd3524"/><path d="M26 17C2 6 3 40 20 41Q39 42 44 23Q42 11 26 17" fill="#fa523c"/><ellipse cx="15" cy="23" rx="4" ry="6" fill="#ffe5ba" transform="rotate(28 15 23)"/>'
]
const food=i=>'<svg class="bite" viewBox="0 0 54 54" aria-label="'+D.snackNames[i]+'">'+feedSymbol[i]+'</svg>'
function feeding(){
 const t=s.today,list=t.snacks||[],i=list.length,n=D.herd(s),done=i>=n||t.milked
 const hits=D.feedHits(s),bonus=hits*3
 let body='<div class="play-scene snack"><canvas id="snackScene" aria-hidden="true"></canvas><div class="play-caption"><small>'+(done?'Сегодня':'Корова '+(i+1)+' из '+n)+'</small><h2>'+(done?'Угощения':D.names[i])+'</h2></div>'+
 (done?'':'<div class="wish">'+D.recipe(s,i).map(food).join('')+'</div>')+'</div>'
 body+='<div class="progress-dots">'+Array.from({length:n},(_,j)=>'<i class="'+(j>=i?'':list[j]?'good':'miss')+'"></i>').join('')+'</div>'
 if(!done){
  const want=D.recipe(s,i)
  body+='<div class="row"><b>Соберите по порядку</b><div class="hand">'+want.map((_,j)=>'<i>'+(hand[j]===undefined?j+1:food(hand[j]))+'</i>').join('')+'</div></div>'
  body+='<div class="pantry">'+D.snackNames.map((q,j)=>btn('snack:'+j,food(j)+q,'ingredient',hand.length>=want.length,q)).join('')+'</div>'
 }
 body+='<div class="mini-result" role="status">'+(feedback||(!done?'Подберите угощение как в облачке над коровой.':'Сегодня кормление завершено.'))+'</div>'
 body+=metrics(['Угадано',hits+' из '+n],['Бонус к удою','+'+bonus+' л'],['Опыт','+'+(i+hits*3)])
 if(!done)body+=small('Каждый верный набор дает до 3 л дополнительно и 4 опыта. За попытку дается 1 опыт. Корм спишется один раз при дойке. Если в танке тесно, часть бонуса пропадет.')
 return panelHTML('Кормление','hay',body,'День '+s.day,done?mainBtn('farm','В коровник'):btn('clearHand','Убрать','quiet',!hand.length)+mainBtn('give','Угостить',hand.length!==D.recipe(s,i).length))
}
function millPage(){
 const turns=s.today.mill||[],over=turns.length>=3||s.today.cut,a=D.harvestInfo(s)
 const simple=slowWheel||Valley.reduce()
 let body='<div class="play-scene wind"><canvas id="windScene" aria-hidden="true"></canvas><div class="play-caption"><small>Пшеничное поле</small><h2>Помол</h2></div></div>'
 if(!over){
  body+='<div class="row"><b>Попадите в зеленую зону</b>'+flag((turns.length+1)+' из 3')+'</div>'+
  '<div class="gauge"><i style="left:'+(D.millTarget(s)-.105)*100+'%"></i><b id="needle"></b></div>'+
  (simple?'<label class="row">Положение <input id="wheelRange" aria-label="Положение указателя" type="range" min="0" max="100" value="50"></label>':small('Нажмите «Помол» или пробел, когда бегунок окажется в зеленой зоне. Скорость зависит от ветра.'))+
  (Valley.reduce()?'':link('slowWheel',simple?'Вернуть движущийся бегунок':'Настроить вручную'))
 }
 body+='<div class="mini-result" role="status">'+(feedback||'Три попытки. За каждое попадание получите еще 10 кг корма без доплаты.')+'</div>'
 body+=metrics(['Попадания',turns.filter(Boolean).length+' из 3'],['Бонус','+'+(D.grain(s)-100)+' кг'],['Урожай',(s.today.harvested||a.qty)+' кг'])
 if(a.why)body+=note(a.why)
 else body+=small('Заготовка стоит 750 ₽. На сеновале поместится '+(2400-s.feed-D.sum(s.inbound,b=>b.kind==='feed'?b.qty:0))+' кг с учетом поставок.')
 const harvest=s.today.cut?mainBtn('farm','На ферму'):mainBtn('cut','Собрать '+a.qty+' кг',!!a.why)
 return panelHTML('Мельница','hay',body,'Заготовка корма',over?harvest:btn('field','К полю')+mainBtn('grind','Помол'))
}
function playBackdrop(g,mill,t){
 const sky=g.createLinearGradient(0,0,0,174)
 sky.addColorStop(0,'#92d9fc');sky.addColorStop(.56,'#fff4cf');sky.addColorStop(1,'#e4eea1')
 g.fillStyle=sky;g.fillRect(0,0,460,174)
 function oval(x,y,w,h,c){
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,2*Math.PI);g.fill()
 }
 oval(388,39,26,26,'#fff5ae')
 for(const x of [89,316,481]){
  const u=(x+t*4)%600-55
  oval(u,45,43,9,'#ffffffbf');oval(u-6,38,20,12,'#ffffffbf')
 }
 oval(97,166,254,85,'#89bf60');oval(369,187,244,102,'#639f54')
 oval(208,222,395,118,mill?'#e2a634':'#bcd950')
 for(let i=0;i<86;i++){
  const x=(i*79)%460,y=115+i*31%57
  g.strokeStyle=mill?'#f9d362':'#91bb36';g.lineWidth=1.6
  g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.sin(t*2+x)*3,y-8);g.stroke()
  if(i%3===0)oval(x,y-8,1.8,mill?4:1.8,i%2?'#fffae0':'#ffdc5b')
 }
 for(let j=0;j<2;j++){
  g.fillStyle='#996b38';g.fillRect(0,100+j*12,460,6)
  g.fillStyle='#fff0bf';g.fillRect(0,100+j*12,460,4)
 }
 for(let i=0;i<10;i++){g.fillStyle='#ffefcb';g.fillRect(6+i*52,92,8,34)}
 if(mill){
  g.fillStyle='#f7ebcf'
  g.beginPath();g.moveTo(236,65);g.lineTo(277,65);g.lineTo(295,152);g.lineTo(219,152);g.fill()
  oval(256,62,24,20,'#25785d');g.fillStyle='#904332';g.fillRect(247,124,18,28)
  PastureArt.mill(g,256,70,65,t*D.climate(s).wind+1.05)
 }else{
  const answered=s.today.snacks?.length||0
  const id=Math.min(answered,D.herd(s)-1)
  PastureArt.cow(g,id,222,154,1.38,t,1,0,hand.length?.85:0,0,answered>=D.herd(s)&&s.today.snacks?.at(-1))
 }
}
function startActivity(){
 if(activityFrame&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(activityFrame)
 activityFrame=0
 if(!['feedGame','mill'].includes(screen))return
 const mill=screen==='mill',canvas=$(mill?'#windScene':'#snackScene')
 if(!canvas?.getContext||!canvas.getContext('2d').setTransform)return
 const g=canvas.getContext('2d')
 canvas.width=1150;canvas.height=435
 const needle=$('#needle'),still=Valley.reduce()
 activityStart=performance.now();indicator=.5
 let last=-100
 function frame(ms){
  if(!canvas.isConnected||!['mill','feedGame'].includes(screen))return
  const t=(ms-activityStart)*.001
  if(last<0||ms-last>33){
   g.setTransform(2.5,0,0,2.5,0,0)
   playBackdrop(g,mill,still?0:t);last=ms
  }
  if(needle){
   if(!still&&!slowWheel){
    const rate=.6+.27*D.climate(s).wind
    indicator=1-Math.abs((t*rate)%2-1)
   }
   needle.style.left=100*indicator+'%'
  }
  if(!still)activityFrame=requestAnimationFrame(frame)
 }
 frame(activityStart)
}
function doActivity(a,i){
 switch(a){
 case 'feedGame':hand=[];feedback='';show(a);break
 case 'snack':if(hand.length<D.recipe(s,s.today.snacks?.length||0).length){hand.push(i);render(true)}break
 case 'clearHand':hand=[];render(true);break
 case 'give':{
  if(!D.treat(s,hand))break
  const won=s.today.snacks.at(-1)
  feedback=D.names[s.today.snacks.length-1]+(won?' · очень вкусно! +3 л и 4 опыта':' · порядок другой. +1 опыт')
  hand=[];sound(won?'success':'moo');refresh()
  break
 }
 case 'mill':feedback='';show(a);break
 case 'slowWheel':slowWheel=!slowWheel;render(true);break
 case 'grind':
  if(D.grind(s,indicator)){
   feedback=s.today.mill.at(-1)?'Точно в цель! +10 кг и 5 опыта':'Мимо. +1 опыт'
   sound(s.today.mill.at(-1)?'success':'tick');refresh()
   panel.querySelector('[data-act=grind]')?.focus({preventScroll:true})
  }
  break
 }
}
document.addEventListener('input',e=>{
 if(e.target.id==='wheelRange'){
  indicator=Number(e.target.value)/100
  $('#needle').style.left=indicator*100+'%'
 }
})
document.addEventListener('keydown',e=>{
 if(screen==='mill'&&e.code==='Space'&&!e.repeat&&e.target.tagName!=='INPUT'&&(!e.target.dataset?.act||['close','grind'].includes(e.target.dataset?.act))){
  e.preventDefault();if(!s.today.cut&&(s.today.mill?.length||0)<3)act('grind')
 }
})

// Market comparison: a public wholesale price, a limited retail stall and a term commitment.
function exchange(){
 const p=product,item=D.products[p],market=D.quote(s,p),a=D.outlook(s,p)
 const offer=s.contract||D.tender(s,p),buyer=D.shops[offer.store]
 const fair=D.fairInfo(s,p,fairCount),max=Math.min(fair.max,fair.stockQty)
 const c=D.climate(s)
 let body=marketTabs()+'<div class="shelf">'+D.unlocked(s).map(i=>btn('exchangePick:'+i,img('p'+i,'')+'<small>'+D.stock(s,i)+' шт.</small>','product exchange-item '+(p===i?'selected':''),false,D.products[i].brand)).join('')+'</div>'
 body+='<div class="row"><h2>'+item.brand+'</h2>'+flag('Опт · '+rub(market))+'</div>'
 body+='<div class="trading"><div>'+small('Опт завтра за ящик')+'<b>'+num(a.low)+'…'+rub(a.high)+'</b></div><div>'+small('Влияние ваших продаж')+'<b>'+(a.impact?'−'+num(Math.round(a.impact*1000)/10)+'%':'Нет')+'</b></div></div>'
 body+=tabs([['mode:fair','Ярмарка'],['mode:deal','Договор'],['mode:forecast','Прогноз']],'mode:'+marketMode)
 let bar=''
 if(marketMode==='fair'){
  const times=['08:00','12:00','17:00','20:00'],series=D.fairWindow(s,p)
  body+='<div class="card"><div class="row"><b>Спрос по времени</b>'+flag(c.name+' · '+c.temp+' °C')+'</div><div class="windows">'+series.map((v,i)=>'<div class="'+(c.slot===i?'now':'')+'"><b>'+v+' ящ.</b><i style="height:'+Math.round(36*v/Math.max(...series))+'px"></i>'+small(times[i])+'</div>').join('')+'</div></div>'
  body+=small('Ярмарка дает на 32% больше опта. Нужны ящики с качеством от 95. В дождь покупателей меньше, вечером спрос выше. Один выход в день на всю ферму.')
  if(!fair.why||max>0&&!s.today.fair){
   body+='<div class="row"><b>К продаже</b><div class="amount">'+btn('fairLess',icon('minus'),'square',fairCount<=1,'На ящик меньше')+'<b>'+fairCount+' ящ.</b>'+btn('fairMore',icon('plus'),'square',fairCount>=max,'На ящик больше')+'</div></div>'
   body+='<div class="card">'+count('Выручка по '+rub(fair.unit),rub(fair.value))+count('Себестоимость',rub(fair.cost))+count('Место на ярмарке',rub(fair.fee))+count('Прибыль',priceText(fair.net))+'</div>'
  }
  if(fair.why)body+=note(fair.why,'warn')
  bar=s.today.fair?mainBtn('spot','Продать оптом'):!max?mainBtn('prepareFair','Изготовить на заводе'):mainBtn('fairSell','Продать '+fairCount+' ящ. за '+rub(fair.value)+'<small>Прибыль '+signed(fair.net)+'</small>',!!fair.why)
 }else if(marketMode==='deal'){
  const taken=!!s.contract
  body+='<div class="card">'+line('p'+offer.p,buyer.name,D.products[offer.p].brand+' · дни '+offer.start+'–'+offer.end,'',flag(taken?'Подписан':'Оферта',taken?'':'gold'))+
    count('Каждый день',plural(offer.q))+count('Цена за ящик',rub(offer.unit))+count('Выручка за три дня',rub(offer.q*offer.unit*3))+count('Штраф за каждый пропуск',rub(D.penalty(offer)))+count('Оплата',buyer.lag?'Через '+plural(buyer.lag,'день','дня','дней'):'При доставке')+'</div>'
  body+=note((taken?'Поставки появятся в заказах каждое утро. ':'С завтрашнего дня магазин будет ждать заказ три дня подряд. ')+'Цена фиксируется с надбавкой 7% к тарифу сети. Рейсы оплачиваются отдельно. За каждый срыв теряете 8 пунктов репутации.'+(buyer.standard?' Качество от '+buyer.standard+'.':''))
  bar=taken?mainBtn('orders','В заказы'):mainBtn('sign','Подписать на 3 дня')
 }else{
  const best=Array.from({length:51},(_,k)=>({m:k-25,...D.spotInfo(s,p,k-25)})).filter(x=>!x.why).sort((x,y)=>y.net-x.net)[0]
  body+=line('sun','Завтра · '+D.events[s.next].name,D.events[s.next].info)
  body+='<div class="card">'+count('Индекс спроса сегодня',num(Math.round(D.demand(s,p)*100))+'%')+count('Середина диапазона завтра',rub(a.mid))+count('Цена договора сегодня',rub(D.tender(s,p).unit))+'</div>'
  body+=small('Диапазон учитывает событие завтра и колебания цен при текущей репутации. Каждый ящик, проданный оптом или на ярмарке, снижает завтрашний индекс бренда на 1,8%, максимум на 19%. Поставки по заявкам его не снижают.')
  if(best)body+=note('Лучшая прибыль оптом при текущем запасе составит '+rub(best.net)+'. При цене '+rub(best.unit)+' можно продать '+plural(best.n)+'.')
  body+=trendView(s,p)
  bar=best?mainBtn('useBid:'+best.m,'Выставить цену в опте'):mainBtn('makeSpot','На завод')
 }
 return panelHTML('Биржа','market',body,'Цены и каналы продаж',bar)
}
function geography(){
 const trips=s.today.done.map(o=>line('truck',D.shops[o.store].name,plural(o.q)+' · '+(o.hire?'Перевозчик':'Своя машина')+' · '+rub(o.freight),'',priceText(o.net))).join('')
 const routeTrace=['milk','boxes','order','feed'].map((key,j)=>{
  const route=Landscape.routes[key]
  const active=[s.today.milked,s.today.made,s.today.done.length,s.today.harvested||s.today.purchases][j]
  return '<polyline points="'+route.points.map(p=>Math.round(p.x)+','+Math.round(p.y)).join(' ')+'" fill="none" stroke="'+(active?'#ffffab':'#fff')+'" opacity="'+(active?1:.7)+'" stroke-linecap="round" stroke-width="10" stroke-dasharray="14 17"/>'
 }).join('')
 let body='<div class="trip-map"><svg viewBox="0 0 1585 992">'+routeTrace+'</svg></div>'
 body+=metrics(['Свои рейсы',s.today.used+' / '+D.trips(s)],['Вместимость',D.seats(s)+' ящ.'],['Доставка',rub(s.today.freight)])
 body+=line('milk','Ферма → завод',s.today.litres+' л сегодня','farm')+line('case','Завод → склад',plural(s.today.made),'factory')+line('truck','Склад → покупатели',plural(s.today.sent)+' с учетом опта и ярмарки','orders')
 if(s.inbound.length)body+=incoming()
 if(trips)body+='<h3>Рейсы в магазины</h3>'+trips
 body+=small('Перевозки внутри фермы включены в содержание. Лимит рейсов действует на поставки своей машиной в магазины. Машина без груза возвращается к складу.')
 return panelHTML('Движение грузов','truck',body,'День '+s.day,btn('warehouse','Склад')+mainBtn('orders','План поставок'))
}
function clockText(m){
 const value=Math.min(D.maxMinutes,m)+480
 return String(Math.floor(value/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0')
}
function climateIcon(c){
 if(c.rain)return icon('rain')
 if(c.night>.56)return '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M20 3A15 15 0 1 0 33 24Q12 26 20 3" fill="#415283"/><path d="M27 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f4b02f"/></svg>'
 if(c.clouds)return '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="22" cy="13" r="10" fill="#ffbf3e"/><path d="M9 30a7 7 0 1 1 0-14A9 9 0 0 1 26 18a6 6 0 1 1 0 12Z" fill="#c5e1ef" stroke="#6293b4" stroke-width="1.6"/></svg>'
 return img('sun','')
}
function updateClock(){
 const c=D.climate(s),speed=s.speed??1
 const display=clockText(s.today.minutes)+' · '+c.temp+'°',id=s.day+'-'+c.slot+'-'+c.name+'-'+(c.night>.56)
 if($('#clock').dataset.view===id)$('#clock').querySelector('small').textContent=display
 else{
  $('#clock').innerHTML=climateIcon(c)+'<span><b>День '+s.day+'</b><small>'+display+'</small></span>'
  $('#clock').dataset.view=id
 }
 $('#clock').setAttribute('aria-label','День '+s.day+', '+clockText(s.today.minutes)+', '+c.name+', прогноз погоды')
 const halted=s.today.minutes>=D.maxMinutes
 if($('#speed').dataset.view===String(halted?'end':speed))return
 $('#speed').dataset.view=String(halted?'end':speed)
 $('#speed').innerHTML=halted?icon('next'):speed?'<svg viewBox="0 0 20 20" fill="currentColor"><path d="M4 2 17 10 4 18Z"/></svg>'+speed+'×':'<svg viewBox="0 0 20 20" fill="currentColor"><path d="M4 2H8V18H4ZM12 2H16V18H12Z"/></svg>'
 $('#speed').setAttribute('aria-label',halted?'К итогам дня':speed?'Скорость времени '+speed+'×. Изменить':'Время на паузе. Продолжить')
}
function forecastPage(){
 const c=D.climate(s)
 let body='<div class="sky-report phase-'+c.slot+'">'+climateIcon(c)+'<div><small>'+c.phase+' · '+clockText(s.today.minutes)+'</small><h2>'+c.name+' · '+c.temp+' °C</h2></div></div>'
 body+='<div class="times">'+[0,240,540,720].map(m=>{
  const q=D.climate(s,m)
  return btn('jump:'+m,small(clockText(m))+climateIcon(q)+'<b>'+q.temp+'°</b>','timeslot '+(c.slot===q.slot?'chosen':''),s.today.minutes>=m)
 }).join('')+'</div>'
 body+=small('Выберите время вперед для перехода к другой части дня. На карте минута проходит за четверть секунды. В окнах часы стоят. Действия занимают игровое время даже на паузе.')
 body+=tabs([['pace:0','Пауза'],['pace:1','1×'],['pace:3','3×']],'pace:'+(s.speed??1))
 body+=line('sun',s.event===0?'Обычные тарифы':D.event(s).name,D.event(s).info)+line('list','Завтра · '+D.events[s.next].name,D.events[s.next].info)
 body+=note('Ветер меняет скорость мельницы. В дождь на ярмарку приходит меньше покупателей. К 17:00 спрос обычно растет. В 21:59 часы остановятся до подведения итогов.')
 return panelHTML('Прогноз','sun',body,'День '+s.day,btn('trade','Биржа')+mainBtn('close','На карту'))
}
function advanceClock(){
 if(document.hidden||root.open||locked||!(s.speed??1))return
 const before=D.climate(s)
 if(!D.advance(s,s.speed??1))return
 if(s.today.minutes%30===0||s.today.minutes===D.maxMinutes)persist()
 updateClock()
 if(Valley.reduce()&&(s.today.minutes%5===0||D.climate(s).slot!==before.slot))Valley.paint(performance.now())
}
function beginClock(){
 if(typeof window.setInterval==='function'){
  window.setInterval(advanceClock,250)
  window.addEventListener('pagehide',persist)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)persist()})
 }
}
