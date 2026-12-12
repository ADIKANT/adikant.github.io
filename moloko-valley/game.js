'use strict'
const D=Dairy,$=q=>document.querySelector(q),root=$('#modal'),panel=$('#panel')
const demo=window.location?.search==='?demo=1'
const key=demo?'valley.demo.1':'valley.mobile.3'
function storage(){return demo?window.sessionStorage:localStorage}
const num=n=>new Intl.NumberFormat('ru-RU').format(n).replace(/\s/g,'\u00a0').replace(/^(\d)(\d{3})(?!\d)/,'$1\u00a0$2')
const rub=n=>num(n)+' ₽'
const signed=n=>(n>0?'+':'')+rub(n)
const safe=str=>String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const plural=(n,one='ящик',few='ящика',many='ящиков')=>num(n)+' '+(n%10===1&&n%100!==11?one:n%10>1&&n%10<5&&(n%100<12||n%100>14)?few:many)
function asset(id){return window.embedded?.[id]||'assets/'+id+'.webp'}
const img=(n,cls='thumb')=>'<img class="'+cls+'" src="'+asset(n)+'" alt="" draggable="false">'
const paths={
 settings:'<path d="m10 2-.64 2.42-1.78 1.02-2.4-.62-2.1 3.62 1.73 1.76v3.61l-1.73 1.76 2.1 3.62 2.4-.62 1.78 1.02L10 22h4l.65-2.41 1.77-1.02 2.4.62 2.1-3.62-1.73-1.76V10.2l1.73-1.76-2.1-3.62-2.4.62-1.77-1.02L14 2Z"/><circle cx="12" cy="12" r="3.4"/>',
 plus:'<path d="M5 12H19M12 5V19"/>',minus:'<path d="M5 12H19"/>',
 center:'<circle cx="12" cy="12" r="7.45"/><circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
 next:'<path fill="currentColor" stroke-width="1.6" d="M2 5q0-1.4 1.2-.5l8.5 6.7q.8.8 0 1.6l-8.5 6.7q-1.2.9-1.2-.5ZM12.5 5q0-1.4 1.2-.5l8.5 6.7q.8.8 0 1.6l-8.5 6.7q-1.2.9-1.2-.5Z"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',check:'<path d="m4 13 5 5L20 6"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>',
 rain:'<path d="M6 16a5 5 0 1 1 1.4-9.8A6 6 0 0 1 19 9a3.5 3.5 0 0 1-.5 7H6Z" fill="#d7ebec"/><path d="m8 19-1 2m5-2-1 2m5-2-1 2" stroke="#468ec5"/>',
 money:'<path d="M3 20h18M5 16V9m7 7V4m7 12v-5"/>',
 back:'<path d="m15 6-6 6 6 6"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7v.4"/>'
}
function icon(name){return '<svg aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">'+paths[name]+'</svg>'}
function btn(action,label,cls='quiet',disabled=false,title=''){
 return '<button type="button" data-act="'+action+'" class="'+cls+'" '+(disabled?'disabled ':'')+(title?'aria-label="'+title+'"':'')+'>'+label+'</button>'
}
const mainBtn=(a,t,d=false)=>btn(a,t,'primary',d)
const link=(a,t)=>btn(a,t,'link')
const track=p=>'<div class="track"><i style="width:'+D.clamp(p,0,100)+'%"></i></div>'
const note=(t,cls='')=>'<p class="note '+cls+'">'+t+'</p>'
const flag=(t,c='')=>'<span class="flag '+c+'">'+t+'</span>'
const small=t=>'<small>'+t+'</small>'
const count=(label,v)=>'<div class="pair"><span>'+label+'</span><b>'+v+'</b></div>'
const metrics=(...items)=>'<div class="metrics">'+items.map(([a,b])=>'<div><small>'+a+'</small><b>'+b+'</b></div>').join('')+'</div>'
function line(pic,name,other,action='',right='',extra=''){
 const t=action?'button':'div'
 return '<'+t+' class="line '+(action?'action ':'')+extra+'" '+(action?'data-act="'+action+'"':'')+'>'+(pic?img(pic):'')+'<div class="flex"><b>'+name+'</b>'+(other?small(other):'')+'</div>'+right+'</'+t+'>'
}
function tabs(options,selected){return '<div class="tabs">'+options.map(([a,l])=>btn(a,l,'tab '+(a===selected?'selected':''))).join('')+'</div>'}
const priceText=n=>'<b class="'+(n<0?'neg':'pos')+'">'+signed(n)+'</b>'
let s,screen='',submenu='',historyStack=[],amount=1,product=0,material='feed',vendor=0,orderId=0,hired=false,margin=0,farmTab='today',locked=false,storing=true,ctxAudio,toastTimer,focusReturn
try{s=JSON.parse(storage().getItem(key));if(s?.v!==1||!s.today||!s.lots||!s.orders)s=null}catch{storing=false}
if(!s)s=D.create()
function persist(){
 try{storage().setItem(key,JSON.stringify(s));storing=true}catch{storing=false}
}
function sound(name='tick'){
 if(!s.sound||!(window.AudioContext||window.webkitAudioContext))return
 try{
 ctxAudio??=new (window.AudioContext||window.webkitAudioContext)()
 if(ctxAudio.state==='suspended')ctxAudio.resume()
 const notes={tick:[510],success:[554,698,831],sell:[660,880,1108,1318],milk:[330,494,659],new:[390,494,588,784],cash:[740,990],moo:[195,146,130]}[name]||[500]
 notes.forEach((hz,i)=>{
  const o=ctxAudio.createOscillator(),g=ctxAudio.createGain(),t=ctxAudio.currentTime+.08*i
  o.type=name==='milk'||name==='moo'?'triangle':'sine'
  o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(name==='tick'?hz*.78:hz*1.01,t+.08)
  g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(name==='tick'?.036:.072,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+(name==='tick'?.075:.32))
  o.connect(g);g.connect(ctxAudio.destination);o.start(t);o.stop(t+.36)
 })
 }catch{}
}
function toast(t,pic=''){
 const box=$('#notice')
 box.innerHTML='<div class="toast">'+(pic?img(pic):'')+'<span>'+t+'</span></div>'
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.replaceChildren(),3100)
}
function levelInfo(){
 const l=D.level(s),base=D.levels[l-1],next=D.levels[l]
 return {l,base,next,val:next?(s.xp-base)/(next-base)*100:100}
}
function guide(){
 const steps=[
 ['Подоите коров','farm','Соберите угощения для большего удоя. Погладьте коров, чтобы повысить качество. Оба шага можно пропустить.'],
 ['Выпустите молоко','factory','Для двух первых заказов выпустите 6 ящиков молока «Простоквашино».'],
 ['Доставьте заказ','orders','Выберите магазин, сравните расходы на рейс и отправьте машину.'],
 ['Пополните корм','market','Сравните сроки и цены поставщиков. Купите корм или заготовьте его на поле.'],
 ['Завершите день','end','Посмотрите, сколько заработала ферма. Завтра цены и заявки изменятся.']
 ]
 const second=s.day===1&&s.total.deals===1&&s.orders.some(o=>!D.shipInfo(s,o).why)
 if(second)steps[2]=['Доставьте второй заказ','orders','Молоко для второго магазина уже на складе. Отправьте машину, чтобы открыть новые продукты.']
 const index=!s.total.milk?0:!s.total.made?1:!s.total.ship||second?2:!s.total.supply?3:!s.history.length?4:5
 if(s.guide&&index<5){
  let [title,action,hint]=steps[index]
  if(index===0&&D.milkInfo(s).why){action='farm';title='Подготовьте дойку'}
  if(index===1&&D.raw(s)<20){action=s.today.milked?'market':'farm';title='Получите молоко'}
  return {index,title,action,hint,steps,training:true}
 }
 let title,action,hint
 if(!s.today.milked){
  if(s.feed<D.feedNeed(s)){title='Закажите корм';action='market';hint='Для дойки нужно '+D.feedNeed(s)+' кг. Можно купить корм у фермера с доставкой сегодня.'}
  else if(D.milkYield(s)>D.tank(s)){title='Расширьте танк';action='upgrade';hint='Улучшите холодильную камеру, чтобы собрать весь удой.'}
  else if(D.raw(s)+D.milkYield(s)>D.tank(s)){title='Освободите танк';action='factory';hint='Переработайте запас молока до дойки.'}
  else{title='Подоите коров';action='farm';hint='Проверьте прогноз удоя. Дойка расходует корм один раз за день.'}
 }else if(s.orders.some(o=>D.stock(s,o.p)>=o.q)){
  title='Отправьте заказ';action='orders';hint='Для магазина уже собрана партия. Сверьте срок, качество и стоимость маршрута.'
 }else if(D.unlocked(s).some(i=>D.plan(s,i,1).max>0)){
  title='Выберите продукт';action='factory';hint='Сначала сравните заявки магазинов с ценами на рынке. Новые продукты могут дать больше прибыли.'
 }else if(s.lots.some(l=>l.p>=0&&!s.today.spot.includes(l.p))){
  title='Продайте остатки';action='spot';hint='Оптовики заберут продукцию сами. Снизьте цену, чтобы продать больший объем.'
 }else{title='Подведите итоги';action='end';hint='Посмотрите прогноз прибыли и проверьте договоры на завтра.'}
 return {title,action,hint,training:false,index,steps}
}
const missions=[
 ['Первая поставка',s=>s.total.deals,1,'Доставьте заказ в любой магазин.'],
 ['Своя линейка',s=>s.total.brands.length,3,'Продайте продукцию трех разных брендов.'],
 ['Большая ферма',s=>D.herd(s),8,'Купите еще трех коров.'],
 ['Надежный партнер',s=>Math.max(s.streak,s.bestStreak||0),5,'Пять дней подряд отгружайте заказы без штрафов.'],
 ['Все бренды',s=>s.total.brands.length,6,'Продайте хотя бы один ящик каждого бренда.'],
 ['Сеть поставок',s=>s.total.qty,180,'Доставьте 180 ящиков магазинам или оптовикам.'],
 ['Сладкоежки',s=>Math.max(s.bestTreats||0,D.feedHits(s)),5,'Угадайте пять наборов угощений за день.'],
 ['Мастер помола',s=>Math.max(s.bestGrind||0,(D.grain(s)-100)/10),3,'Попадите в зеленую зону трижды за день.'],
 ['Фермерская лавка',s=>s.fairDays||0,5,'Поторгуйте на ярмарке пять дней.'],
 ['Постоянный поставщик',s=>s.seriesSent||0,3,'Выполните три поставки по длительным договорам.'],
 ['Успешный сезон',s=>s.total.profit,100000,'Заработайте 100 000 ₽ прибыли по итогам закрытых дней.']
]
const awards=()=>missions.filter(([,fn,target])=>fn(s)>=target).length
function hud(){
 $('#screen').classList.toggle('reduce',s.reduce)
 document.body?.classList.toggle('reduce',s.reduce)
 const {l,val}=levelInfo()
 const stat=(a,pic,label,title)=>btn(a,img(pic,'')+'<span>'+label+'</span>','stat',false,title)
 $('#stats').innerHTML=stat('finance','coin',rub(s.cash),'Финансы, '+rub(s.cash))+stat('warehouse','milk',num(D.raw(s))+' л','Запас молока, '+D.raw(s)+' л')+stat('market','hay',num(s.feed)+' кг','Корм, '+s.feed+' кг')+stat('profile','star','<span class="level" data-num="'+l+'">Уровень '+l+track(val)+'</span>','Уровень '+l+' и достижения')
 updateClock()
 $('#dock').innerHTML=[['map','map','Карта'],['farm','cow','Ферма'],['warehouse','case','Склад'],['orders','truck','Заказы'],['market','market','Рынок'],['upgrade','tools','Улучшения']].map(([a,pic,label])=>btn(a,img(pic,'')+label+(a==='orders'&&s.orders.length?'<i class="badge">'+s.orders.length+'</i>':''),'dock-btn '+(a==='map'?'active':''))).join('')
 const g=guide()
 $('#task').innerHTML='<span class="portrait">'+img('guide','')+'</span><span class="mission"><small>'+(g.training?'Обучение · '+(g.index+1)+' из 5':'Задание дня')+'</small><strong>'+g.title+'</strong>'+(g.training?'<span class="steps">'+g.steps.map((_,i)=>'<i class="'+(i<g.index?'done':i===g.index?'current':'')+'"></i>').join('')+'</span>':'')+'</span>'
 $('#task').setAttribute('aria-label',g.title+'. '+g.hint)
 Valley.render(s,g.action==='factory'||g.action==='farm'||g.action==='orders'?g.action:'')
}
function panelHTML(title,pic,body,caption='',action=''){
 return '<div class="head">'+(historyStack.length?btn('back',icon('back'),'plain',false,'Назад'):'')+(pic?img(pic,'headpic'):'')+'<div class="flex"><h1 id="title">'+title+'</h1>'+(caption?small(caption):'')+'</div>'+btn('close',icon('close'),'plain',false,'Закрыть')+'</div><div class="content">'+body+'</div>'+(action?'<div class="bar">'+action+'</div>':'')
}
let beforeAction=null
function show(id,replace=false){
 if(!root.open){historyStack=[];focusReturn=document.activeElement}
 else if(id!==screen&&!replace)historyStack.push(beforeAction?.screen===screen ? beforeAction : {screen,product,material,amount,vendor,orderId,hired,margin,submenu,farmTab,selectedGrade,marketMode,fairCount})
 screen=id
 render()
 if(!root.open){$('#notice').replaceChildren();root.showModal()}
 panel.querySelector('.content').scrollTop=0
 panel.querySelector('.head [data-act=close]')?.focus({preventScroll:true})
}
function back(){
 const prev=historyStack.pop()
 if(!prev)return closeModal()
 ;({screen,product,material,amount,vendor,orderId,hired,margin,submenu,farmTab,selectedGrade,marketMode,fairCount}=prev)
 render()
}
function closeModal(){
 if(locked)return
 if(root.open)root.close()
 if(screen==='morning'||historyStack.some(entry=>entry.screen==='morning')){
  for(const q of s.today.received||[])Valley.drive(q.kind,q.qty+(q.kind==='feed'?' кг':' л'))
 }
 if(activityFrame&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(activityFrame)
 activityFrame=0
 screen='';historyStack=[];focusReturn?.focus?.({preventScroll:true})
}
function render(keep=false){
 const el=panel.querySelector('.content'),y=keep&&el?el.scrollTop:0
 panel.innerHTML=pages[screen]()
 panel.querySelector('.content').scrollTop=y
 startActivity()
}
function success(fn,msg,pic,where,fx='success',floating=''){
 const prev=D.level(s),finished=awards()
 if(!fn()){render(true);return false}
 persist();hud();locked=false;closeModal();sound(fx)
 const now=D.level(s),newItem=D.products.filter(p=>p.level>prev&&p.level<=now).map(t=>t.brand)
 const extra=now>prev?'Уровень '+now+(newItem.length?' · '+newItem.join(', '):''):awards()>finished?'Новое достижение!':''
 toast(msg+(extra?'<br>'+extra:''),pic)
 if(where)Valley.burst(where,floating||'+',pic)
 const g=guide()
 if(g.training&&where==='warehouse'&&g.action==='farm')setTimeout(()=>{if(!root.open&&guide().action==='farm')Valley.center('farm')},950)
 return true
}
function picker(max,unit='ящ.',min=1){
 return '<div class="amount">'+btn('dec',icon('minus'),'square',amount<=min,'Уменьшить количество')+'<b>'+amount+' '+unit+'</b>'+btn('inc',icon('plus'),'square',amount>=max,'Увеличить количество')+btn('max:'+max,'Макс.','link',max<=0||max===amount)+'</div>'
}
function tutorial(action){
 const g=guide()
 return g.training&&g.action===action?'<div class="tip">'+img('guide')+'<span>'+g.hint+'</span></div>':''
}
let selectedCow=0
function herdPage(){
 const i=selectedCow, herd=D.herd(s), done=s.today.cared||[]
 const stroked=done.includes(i)
 const art=i>=5&&i%2===0?'cow2':'cow1'
 const title=s.today.milked?'До завтра!':stroked?'Корове нравится!':'Уход перед дойкой'
 const stamp=stroked?'<span class="love" aria-hidden="true"><svg viewBox="0 0 32 31"><path fill="#ef614a" d="M16 29 3 16C-5 6 7-5 16 5 25-5 37 6 29 16Z"/></svg></span>':''
 let body='<div class="hero animal-hero">'+img(art,'showcase')+stamp+'<div><small>'+title+'</small><h2>'+D.names[i]+'</h2><p>В день съедает 20 кг корма.</p></div></div>'
 body+=metrics(['Уход',done.length+' из '+herd],['Качество молока',D.farmQuality(s)+' / 100'],['Опыт',s.xp])
 body+='<div class="animals">'+D.names.slice(0,herd).map((name,k)=>btn('cow:'+k,(done.includes(k)?icon('check'):'')+name,'tab '+(k===i?'selected':''))).join('')+'</div>'
 body+=note('Погладьте корову до дойки, чтобы получить 3 очка опыта. Уход за всем стадом повышает качество молока с 92 до 100. Этот шаг можно пропустить.')
 let action=mainBtn('farm','В коровник')
 const next=D.names.slice(0,herd).findIndex((n,k)=>!done.includes(k))
 if(!s.today.milked&&next>=0)action=btn('farm','К дойке')+(stroked?mainBtn('cow:'+next,'Следующая корова'):mainBtn('pet','Погладить'))
 return panelHTML('Мое стадо','cow',body,safe(s.name),action)
}
function farm(){
 const a=D.milkInfo(s)
 const info=metrics(['Коровы',D.herd(s)],['Корм',num(s.feed)+' кг'],['Удой',a.qty+' л'])
 let body='<div class="hero barnhero">'+img('cow1','showcase')+'<div><small>'+safe(s.name)+'</small><h2>'+(s.today.milked?'Коровы отдыхают':a.why?'Подготовка к дойке':'Стадо готово к дойке')+'</h2><span>'+(s.today.milked?'Следующая дойка завтра.':'На дойку уходит 20 кг корма на корову.')+'</span></div></div>'+info
 if(!s.today.milked){
  const fed=s.today.snacks?.length||0
  body+='<div class="chores">'+btn('feedGame',img('hay')+'<div><b>Кормление</b>'+small(fed+' из '+D.herd(s)+' · +'+D.extraYield(s)+' л')+'</div>','chore')+
   btn('cow:0',img('cow')+'<div><b>Уход</b>'+small('Качество '+D.farmQuality(s))+'</div>','chore')+'</div>'
 }
 body+=tutorial('farm')
 if(!s.today.milked){
  body+='<div class="card">'+count('Корм на дойку',a.feed+' кг')+count('Стоимость корма',s.feed<a.feed?'Не хватает':rub(a.cost))+count('После дойки в танке',D.raw(s)+a.qty+' / '+D.tank(s)+' л')+'<div id="milkbar">'+track(0)+'</div></div>'
 }else body+=note('Сегодня надоили '+s.today.litres+' л. На заводе можно сразу выбрать продукт и размер партии.')
 body+='<div class="row wrap">'+link('cow:0','Мое стадо')+link('field','Поле')+link('mill','Мельница')+link('upgrade','Улучшения')+'</div>'
 let action=!a.why?mainBtn('milk','Подоить коров · '+a.qty+' л'):a.why.includes('корма')?mainBtn('market','Купить корм'):mainBtn('factory','На молокозавод')
 if(a.why&&!s.today.milked)body+=note(a.why,'warn')
 if(!s.today.milked&&D.milkYield(s)>D.tank(s))action=mainBtn('upgrade','Расширить танк')
 return panelHTML('Ферма','cow',body,'День '+s.day,action)
}
function field(){
 const a=D.harvestInfo(s),qty=s.today.harvested||a.qty
 const info='<div class="hero fieldhero">'+img('hay','showcase')+'<div><h2>Заготовка корма</h2>Машина привезет корм на ферму за 45 игровых минут. Топливо и работа стоят 750 ₽.</div></div>'
 const extra=line('tools','Мельница',s.today.cut?'Заготовка уже выполнена':'До 30 кг корма за точный помол','mill',flag('Играть'))
 return panelHTML('Пшеничное поле','hay',info+metrics(['В запасе',s.feed+' кг'],['Урожай',qty+' кг'],['Рынок',num(D.price(s))+' ₽/кг'])+(!s.today.cut?extra:'')+note('Одну партию можно собрать каждый день. Остальное покупайте у поставщиков.')+link('market','Сравнить поставщиков'),'Свое поле',mainBtn('cut',a.why||'Заготовить за 750 ₽',!!a.why))
}
function factory(){
 let p=product,t=D.products[p],plan=D.plan(s,p,amount,selectedGrade),available=D.unlocked(s),isLocked=t.level>D.level(s)
 const demand=D.sum(s.orders,o=>o.p===p?o.q:0)
 let body=tutorial('factory')+metrics(['Сырое молоко',D.raw(s)+' л'],['Свободно на линии',D.capacity(s)-s.today.made+' ящ.'],['На складе',D.stock(s,p)+' ящ.'])
 body+='<div class="shelf">'+D.products.map((k,i)=>btn('pick:'+i,img('p'+i,'')+(available.includes(i)?'':'<span>'+icon('lock')+k.level+'</span>'),'product '+(p===i?'selected ':'')+(available.includes(i)?'':'closed'),false,k.brand)).join('')+'</div>'
 body+='<div class="row"><div class="flex"><h2>'+t.brand+'</h2>'+small(t.name+' · '+t.pack)+'</div>'+flag('Заявки · '+demand+' ящ.')+'</div>'
 if(isLocked)body+=note('Откроется на уровне '+t.level+'. Сдавайте заказы, чтобы получить опыт.')+line('star','Ваш уровень '+D.level(s),s.xp+' / '+D.levels[t.level-1]+' очков','profile')
 else{
  body+=tabs([['grade:0','Обычная'],['grade:1','Отборная']],selectedGrade?'grade:1':'grade:0')
  body+=small(selectedGrade?'На 8 пунктов выше качество, на день дольше хранение. Доплата 145 ₽ за ящик.':'Отборная партия хранится дольше. Для ярмарки нужно качество от 95.')
  body+='<div class="row"><b>Размер партии</b>'+picker(plan.max)+'</div>'
  body+='<div class="card">'+count('Нужно молока',plan.litres+' л')+count('Ингредиенты и упаковка',rub(plan.fee))+count('Срок хранения',plural(t.life+s.up.cold+(selectedGrade?1:0),'день','дня','дней'))+(!plan.why?count('Себестоимость за ящик',rub(Math.round(plan.cost/amount)))+count('Качество',plan.quality+' / 100'):'')+'</div>'
  if(plan.why)body+=note(plan.why,'warn')
  else body+=small('На оптовом рынке сейчас дают около '+rub(D.quote(s,p))+' за ящик.')
 }
 let bar=mainBtn('produce','Выпустить за '+rub(plan.fee))
 if(isLocked)bar=mainBtn('profile','Уровни и награды')
 else if(plan.why){
  if(plan.max>0)bar=mainBtn('max:'+plan.max,'Выбрать '+plural(plan.max))
  else if(plan.why.includes('занята'))bar=mainBtn('end','Итоги дня')
  else if(plan.why.includes('Склад'))bar=mainBtn('warehouse','Открыть склад')
  else if(plan.why.includes('денег'))bar=mainBtn('finance','Открыть финансы')
  else bar=s.today.milked?mainBtn('raw','Купить молоко'):mainBtn('farm','На ферму')
 }
 return panelHTML('Молокозавод','plant',body,'Выпуск продукции',btn('orders','Заказы')+bar)
}
function warehouse(){
 const lots=[...s.lots].sort((a,b)=>a.end-b.end)
 let body=metrics(['Танк',D.raw(s)+' / '+D.tank(s)+' л'],['Холодильник',D.boxes(s)+' / '+D.space(s)+' ящ.'],['Корм',s.feed+' кг'])
 body+='<h3>Партии по сроку хранения</h3>'
 if(!lots.length)body+=note('В танке и холодильнике пока пусто. После дойки сырое молоко поступит сюда.')
 for(const l of lots){
  const isRaw=l.p===-1
  body+='<div class="card lot">'+line(isRaw?'milk':'p'+l.p,isRaw?'Сырое молоко':D.products[l.p].brand,(isRaw?l.qty+' л':plural(l.qty))+' · качество '+l.quality,'',flag(l.end===s.day?'До вечера':'До дня '+l.end,l.end===s.day?'gold':''))+count('Себестоимость партии',rub(l.cost))+'</div>'
 }
 if(lots.length)body+=small('Сначала уходят партии с ближайшим сроком. Остатки спишутся в конце последнего дня.')
 body+=line('hay','Корма',s.feed+' кг · '+rub(s.feedValue),'market',flag('Купить'))
 if(s.inbound.length)body+=incoming()
 return panelHTML('Склад','case',body,'Запасы и сроки',btn('spot','Продать оптом')+mainBtn(D.boxes(s)?'orders':D.raw(s)?'factory':'farm',D.boxes(s)?'К заказам':D.raw(s)?'На завод':'На ферму'))
}
if(typeof setupRoutes==='function')setupRoutes(()=>s)
function orders(){
 let body=tutorial('orders')+metrics(['Рейсы сегодня',(D.trips(s)-s.today.used)+' из '+D.trips(s)],['В машине',D.seats(s)+' мест'],['Репутация',s.rep+' / 100'])
 body+='<div class="row wrap">'+link('logistics','Движение грузов')+link('deals','Договор на 3 дня')+'</div>'
 if(s.orders.length && typeof routeCard==='function')body+=routeCard()
 for(const o of s.orders){
  const buyer=D.shops[o.store],a=D.shipInfo(s,o)
  const when=o.until===s.day?'сегодня':'до дня '+o.until
  body+=btn('detail:'+o.id,'<div class="row">'+img('p'+o.p)+'<div class="flex"><b>'+buyer.name+'</b>'+small(D.products[o.p].brand+' · '+plural(o.q))+'</div><strong>'+rub(o.unit*o.q)+'</strong></div><div class="row">'+flag(o.series?'Серия · '+when:o.accepted?'Договор · '+when:when,o.accepted?'gold':'neutral')+flag(a.short?'В наличии '+(o.q-a.short)+' из '+o.q:'Можно отправить',a.short?'gold':'')+'</div>','card action order')
 }
 if(!s.orders.length)body+=note('Все сегодняшние заявки выполнены. Остатки можно продать оптом или сохранить на завтра.')
 if(s.today.done.length){
  body+='<h3>Доставлено сегодня</h3>'+s.today.done.map(o=>line('truck',D.shops[o.store].name,D.products[o.p].brand+' · '+plural(o.q),'',priceText(o.net))).join('')
  body+=small('Для каждого заказа указана прибыль после вычета себестоимости и доставки.')
 }
 body+=note('Свободные заявки исчезнут вечером. Закрепите цену, чтобы сохранить заказ до указанного срока. За просрочку магазин удержит 12% суммы, репутация снизится на 8 пунктов.')
 return panelHTML('Заказы магазинов','truck',body,'День '+s.day,btn('spot','Оптовый рынок')+mainBtn(s.orders.length?'factory':'end',s.orders.length?'На завод':'Итоги дня'))
}
function delivery(){
 const o=s.orders.find(o=>o.id===orderId)
 if(!o)return orders()
 const b=D.shops[o.store],a=D.shipInfo(s,o,hired),t=D.products[o.p],own=D.shipInfo(s,o,false),outs=D.shipInfo(s,o,true)
 let body=line('p'+o.p,t.brand,plural(o.q)+' по '+rub(o.unit),'',flag(o.until===s.day?'Сегодня':'До дня '+o.until))
 body+='<div class="tabs">'+[['own','Своя машина',own],['hire','Перевозчик',outs]].map(([id,title,q])=>btn(id,title+small(rub(q.freight)),'tab column '+((id==='hire')===hired?'selected':''))).join('')+'</div>'
 body+=small(hired?'Машина подрядчика. Число рейсов и объем партии не ограничены.':'Осталось рейсов '+(D.trips(s)-s.today.used)+'. За один рейс можно увезти '+plural(D.seats(s))+'.')
 if(b.standard)body+=note('Магазин берет продукцию с качеством от '+b.standard+' пунктов. Оплатит в день '+(s.day+a.lag)+'.')
 body+='<div class="card">'+count('Сумма заказа',rub(a.value))+count('Себестоимость партии',a.short?'Нет партии':rub(a.cost))+count('Доставка, '+b.km+' км',rub(a.freight))+count('Прибыль с заказа',a.short?'После выпуска':priceText(a.net))+'</div>'
 if(a.why)body+=note(a.why+(a.short?' · Нужно выпустить еще '+plural(a.short):''),'warn')
 if(!a.why&&a.net<0)body+=note('На этом рейсе ферма потеряет '+rub(-a.net)+'.','warn')
 if(!o.accepted)body+=note('Можно отправить заказ сразу или закрепить цену договором. Штраф за срыв договора составит '+rub(D.penalty(o))+'.')
 else body+=flag('Договор подписан')
 let bar=mainBtn('ship','Отправить заказ')
 if(a.short)bar=mainBtn('produceFor:'+o.id,'На завод')
 else if(a.why)bar=mainBtn(a.why.includes('хватает')?'finance':'hire',a.why.includes('хватает')?'Финансы':'Нанять машину')
 return panelHTML(b.name,'truck',body,'Доставка в магазин',(!o.accepted?btn('accept','Закрепить цену'):'')+bar)
}
function incoming(){
 return '<h3>В пути</h3>'+s.inbound.map(a=>line(a.kind==='feed'?'hay':'milk',D.sellers[a.i].name,a.qty+(a.kind==='feed'?' кг корма':' л молока')+' · оплачено '+rub(a.cost),'',flag('День '+a.day,a.late?'gold':''))).join('')
}
function marketTabs(){
 return tabs([['market','Корма'],['raw','Молоко'],['spot','Опт'],['trade','Биржа']],screen)
}
function market(){
 const feed=screen==='market',type=feed?'feed':'raw',u=feed?'кг':'л'
 let body=marketTabs()+tutorial('market')+metrics([feed?'В сеновале':'В танке',(feed?s.feed:D.raw(s))+' '+u],['Партия',(feed?100:40)+' '+u],['Баланс',rub(s.cash)])
 body+=line('market','Биржа и ярмарка','Прогноз цен и договоры на три дня','trade',flag('Открыть'))
 body+='<h3>Поставщики</h3>'
 body+=D.sellers.map((b,i)=>{
  const a=D.buyInfo(s,i,type,1)
  return btn('supplier:'+i,'<div class="row"><div class="flex"><b>'+b.name+'</b>'+small((b.lead?'День '+(b.lead+s.day):'Сегодня')+' · '+num(a.unit)+' ₽/'+u)+'</div><strong>'+rub(a.cost)+'</strong></div><div class="row">'+small((feed?'Партия 100 кг':'Качество '+b.quality)+' · до '+b.max+' партий')+flag(b.risk?'Риск задержки 20%':'Точно в срок',b.risk?'gold':'')+'</div>','card action order')
 }).join('')
 if(feed)body+=line('hay','Свое поле',s.today.cut?'Партия уже собрана':D.harvestInfo(s).qty+' кг сегодня · 750 ₽','field',flag('Поле'))
 if(s.inbound.length)body+=incoming()
 return panelHTML('Рынок','market',body,'Закупки и продажи')
}
function supplier(){
 const b=D.sellers[vendor],a=D.buyInfo(s,vendor,material,amount),feed=material==='feed',u=feed?'кг':'л'
 const body=line(feed?'hay':'milk',feed?'Корм для стада':'Сырое молоко','1 партия · '+(feed?'100 кг':'40 л'))+'<div class="row"><b>Число партий</b>'+picker(b.max,'шт.')+'</div><div class="card">'+count('Объем',num(a.qty)+' '+u)+count('Цена за '+u,rub(a.unit))+count('Доставка',b.lead?'День '+a.day:'Сразу')+(!feed?count('Качество',a.quality+' / 100'):'')+count('К оплате',rub(a.cost))+'</div>'+note(b.risk?'В одном случае из пяти машина задержится на день. Цена не изменится.':'Доставка включена в стоимость. Оплата при заказе.')+(a.why?note(a.why,'warn'):'')
 return panelHTML(b.name,feed?'hay':'milk',body,'На счете '+rub(s.cash),a.why&&a.why.includes('денег')?mainBtn('finance','Финансы'):mainBtn('buy','Заказать за '+rub(a.cost),!!a.why))
}
function spot(){
 const a=D.spotInfo(s,product,margin),p=D.products[product],n=D.stock(s,product)
 let body=marketTabs()+'<h3>Цены за ящик</h3><div class="rates">'
 body+=D.unlocked(s).map(i=>{
  const delta=s.prev.length?Math.round(100*(D.quote(s,i)/s.prev[i]-1)):0
  return btn('rate:'+i,img('p'+i,'mini')+'<div class="flex"><b>'+D.products[i].brand+'</b>'+small(D.stock(s,i)+' ящ.')+'</div><div class="right"><b>'+rub(D.quote(s,i))+'</b>'+small(delta?'<span class="'+(delta<0?'neg':'pos')+'">'+(delta>0?'+':'')+delta+'%</span>':'Без изменений')+'</div>','rate '+(i===product?'selected':''))
 }).join('')+'</div>'
 body+='<div class="row"><h3>'+p.brand+'</h3>'+flag('На складе '+n+' ящ.')+'</div>'
 body+=link('compare','Сравнить с ярмаркой и ценой завтра')
 if(typeof trendView==='function')body+=trendView(s,product)
 if(!n)body+=note('Сначала выпустите партию на заводе. На рынке покупатель сам заберет товар.')
 else if(s.today.spot.includes(product))body+=note('Сегодня вы уже торговали этим продуктом. Завтра можно снова выбрать цену.')
 else body+='<div class="card"><div class="row"><label for="markup">Цена за ящик</label><b id="offer">'+rub(a.unit)+'</b></div><input type="range" id="markup" min="-25" max="25" value="'+margin+'" step="1"><div class="row">'+small('−25%')+'<b id="deltap">'+(margin>0?'+':'')+margin+'%</b>'+small('+25%')+'</div><div id="estimate">'+estimate(a)+'</div></div>'+small('Чем дороже товар, тем меньше покупателей. Оптовик сам забирает партию. Для каждого бренда доступны одни торги в день.')
 return panelHTML('Рынок','market',body,'Свободное ценообразование',!n?mainBtn('makeSpot','На завод'):mainBtn('sell',a.why?'Продажа недоступна':'Продать за '+rub(a.value),!!a.why))
}
function estimate(a){return count('Спрос',plural(a.demandQty))+count('К продаже',plural(a.n))+count('Прибыль',priceText(a.net))}
function upgrades(){
 return panelHTML('Улучшения','tools',metrics(['Доступно',rub(s.cash)],['Уровень',D.level(s)])+D.upgrades.map((u,i)=>{
  const lock=u.level>D.level(s),done=u.max===s.up[u.id]
  const label=lock?'Уровень '+u.level:done?'Максимум':rub(D.costUp(s,i))
  return '<div class="card">'+line(u.pic,u.name,u.id==='herd'?plural(D.herd(s),'корова','коровы','коров'):'Улучшено '+s.up[u.id]+' из '+u.max,'',btn('up:'+i,label,'quiet',done||lock))+small(u.desc)+'</div>'
 }).join(''),'Развитие фермы')
}
function improvement(){
 const u=D.upgrades[product],cost=D.costUp(s,product)
 const extra=[42,90,55,70,0,0][product]
 return panelHTML(u.name,u.pic,'<div class="hero">'+img(u.pic,'showcase')+'<div><h2>'+rub(cost)+'</h2>'+u.desc+'</div></div>'+count('На счете',rub(s.cash))+count('После покупки',rub(s.cash-cost))+(extra?count('Содержание в день','+'+rub(extra)):'')+(s.cash<cost?note('На покупку не хватает '+rub(cost-s.cash)+'.','warn'):''),'Подтверждение покупки',s.cash>=cost?mainBtn('invest','Купить за '+rub(cost)):mainBtn('finance','Открыть финансы'))
}
function result(r){
 return '<div class="card">'+count('Выручка',rub(r.rev))+count('Себестоимость продаж',rub(r.cogs))+count('Доставка',rub(r.freight))+count('Содержание',rub(r.overhead))+(r.waste?count('Списания',rub(r.waste)):'')+(r.fees?count('Штрафы',rub(r.fees)):'')+(r.interest?count('Проценты',rub(r.interest)):'')+count('Прибыль',priceText(r.profit))+'</div>'
}
function end(){
 const a=D.forecast(s),t=s.today,deadline=D.missingOrders(s).length
 let body=tutorial('end')+metrics(['Удой',t.litres+' л'],['Выпуск',t.made+' ящ.'],['Продажи',t.sent+' ящ.'])
 if(!t.milked)body+=note('Сегодня вы еще не доили коров. Неиспользованный удой пропадет. '+link('farm','На ферму'),'warn')
 if(deadline)body+=note('Сегодня нужно выполнить договоров '+deadline+'. Штраф составит '+rub(a.fines)+'. '+link('orders','К заказам'),'warn')
 if(a.expire.length)body+=note('Вечером спишутся '+a.expire.map(l=>l.p<0?l.qty+' л молока':D.products[l.p].brand+' ('+l.qty+' ящ.)').join(', ')+'. '+link('warehouse','На склад'),'warn')
 if(!deadline&&s.orders.some(o=>!D.shipInfo(s,o).why))body+=note('На складе есть товар для заявок магазинов. '+link('orders','К заказам'))
 body+=result({...t,...a,fees:a.fines})+count('Деньги к вечеру',rub(s.cash-a.costs))
 if(s.contract&&s.contract.end>s.day)body+=line('p'+s.contract.p,'Завтра по договору · '+D.shops[s.contract.store].name,plural(s.contract.q)+' по '+rub(s.contract.unit),'deals',flag('Серия'))
 body+=line('sun','Завтра · '+D.events[s.next].name,D.events[s.next].info)
 return panelHTML('Итоги дня '+s.day,'list',body,'Прогноз до закрытия дня',btn('close','Продолжить день')+mainBtn('finish','Начать день '+(s.day+1)))
}
function morning(){
 const r=s.history[0]
 let body='<div class="hero">'+(D.event(s).rain?'<div class="showcase rain-hero">'+icon('rain')+'</div>':img('sun','showcase'))+'<div><h2>'+D.event(s).name+'</h2>'+D.event(s).info+'</div></div>'
 body+=r.notes.map(n=>note(n)).join('')
 const series=s.orders.find(o=>o.series)
 if(series)body+=line('p'+series.p,'Поставка по договору',D.shops[series.store].name+' · '+plural(series.q)+' сегодня','detail:'+series.id,flag('Заказ','gold'))
 if(s.day===2)body+=note('Сравните заявки магазинов с оптовыми ценами на рынке. Там можно назначить свою цену и продать остатки без затрат на рейс.')
 if(s.day===3)body+=note('У городских сетей есть требования к качеству и отсрочка платежа. Проверяйте, хватит ли денег до оплаты.')
 body+=metrics(['Баланс',rub(s.cash)],['Вчерашняя прибыль',signed(r.profit)],['Заказы',s.orders.length])
 if(s.feed<D.feedNeed(s))body+=note('Нужно еще '+(D.feedNeed(s)-s.feed)+' кг корма. '+link('market','К поставщикам'),'warn')
 if(s.day%30===1)body+='<div class="tip">'+img('cup')+'<div><h3>Сезон завершен</h3>Прибыль за 30 дней составила '+rub(D.sum(s.history,v=>v.profit))+'. Получено наград '+awards()+' из '+missions.length+'. Можно продолжать развивать ферму.</div></div>'
 return panelHTML('День '+s.day,'sun',body,safe(s.name),mainBtn('close','К работе'))
}
function finance(){
 const a=D.forecast(s),t=s.today
 let body=metrics(['На счете',rub(s.cash)],['К получению',rub(D.sum(s.due,b=>b.value))],['Долг',rub(s.loan)])
 body+=tabs([['fin:today','Сегодня'],['fin:log','Операции'],['fin:history','История']], 'fin:'+submenu)
 if(submenu==='today'){
  body+=result({...t,...a,fees:a.fines})+small('Прогноз на вечер. Прибыль учитывает стоимость проданных ящиков, даже если сырье купили раньше. Покупка оборудования меняет баланс сразу.')
  body+=count('Изменение баланса за день',priceText(t.in-t.out))
  if(s.due.length)body+='<h3>Ожидаемые платежи</h3>'+s.due.map(d=>count(d.name+' · день '+d.day,rub(d.value))).join('')
 }else if(submenu==='log')body+=s.log.length?s.log.slice(0,80).map(e=>count('День '+e.day+' · '+e.name,priceText(e.amount))).join(''):note('Здесь появятся платежи после первой операции.')
 else body+=s.history.length?(typeof trendView==='function'?trendView(s):'')+s.history.map(r=>'<details><summary>День '+r.day+' · '+signed(r.profit)+'</summary>'+result(r)+count('Остаток на счете',rub(r.cash))+'</details>').join(''):note('История появится после первого дня.')
 body+=note('Оборотный заем стоит 1% в игровой день. Лимит 30 000 ₽. Проценты начисляются при закрытии дня.')
 return panelHTML('Финансы','coin',body,'Доходы и расходы',btn('repay','Погасить','quiet',!s.loan||s.cash<=0)+btn('borrow',s.loan>=30000?'Лимит исчерпан':'Заем '+rub(Math.min(10000,30000-s.loan)),'quiet',s.loan>=30000))
}
function loan(){
 const pay=submenu==='pay',val=pay?Math.min(s.cash,s.loan):Math.min(10000,30000-s.loan)
 return panelHTML(pay?'Погашение':'Оборотный заем','coin',count('Сумма',rub(val))+count('Остаток долга',rub(s.loan+(pay?-val:val)))+count('Проценты в день',rub(Math.round((s.loan+(pay?-val:val))*.01)))+note('Проценты списываются с игрового счета каждый вечер.'),'Игровые деньги',mainBtn('confirmLoan',pay?'Погасить '+rub(val):'Взять '+rub(val)))
}
function profile(){
 const {l,next,val}=levelInfo(),earned=awards()
 const nextProducts=D.products.filter(t=>t.level===l+1).map(t=>t.brand)
 const namebox='<label class="namebox"><span>Название фермы</span><input type="text" maxlength="28" id="farmname" value="'+safe(s.name)+'" autocomplete="off"></label>'
 let body=namebox+metrics(['Уровень',l],['Репутация',s.rep+' / 100'],['Награды',earned+' / '+missions.length])+track(val)+small(next?s.xp+' из '+next+' очков'+(nextProducts.length?'. Откроются '+nextProducts.join(', ')+'.':''):'Максимальный уровень.')
 body+='<h3>Сезон '+Math.ceil(s.day/30)+' · день '+((s.day-1)%30+1)+' из 30</h3>'+note('За каждую дойку вы получаете 20 очков опыта, за ящик продукции 4, за поставку 30. После 30 дней ферма продолжит работу.')
 body+=missions.map(([name,fn,goal,desc])=>line(fn(s)>=goal?'cup':'star',name,desc,'',flag(fn(s)>=goal?icon('check'):num(fn(s))+' / '+num(goal),fn(s)>=goal?'':'neutral'))).join('')
 return panelHTML('Моя ферма','cow',body,'Молочная долина',mainBtn('rename','Сохранить'))
}
function manual(){
 const g=guide()
 let body='<div class="tip">'+img('guide')+'<div><b>Я Аня, управляющая фермой.</b> '+g.hint+'</div></div>'
 body+=g.steps.map(([t,a,h],i)=>line(['cow','plant','truck','hay','sun'][i],t,h,a,i<g.index?flag(icon('check')):'')).join('')
 body+='<details><summary>Кормление и мельница</summary><p>Откройте ферму и до дойки выберите «Кормление». Нажимайте на угощения слева направо как в облачке. За верный набор получите до 3 л молока. Уход за коровами повышает качество. На мельнице поймайте бегунок в зеленой зоне. За три попадания получите 30 кг сверх обычного урожая.</p></details><details><summary>Как выйти на ярмарку</summary><p>Нужно качество от 95. Погладьте коров до дойки или на заводе выберите отборную партию. Откройте «Рынок» и «Биржа». Сравните прибыль на ярмарке с оптом. Закрепить цену на три дня можно в разделе «Договор».</p></details><details><summary>Время и погода</summary><p>Нажмите на часы и выберите время для перехода вперед. В окнах время стоит, каждое действие прибавляет свои минуты. После 21:59 можно спокойно закончить сделки. Новый день начинается по вашей команде.</p></details>'
 body+='<details><summary>Как выбирать заказы</summary><p>Откройте «План поставок» в заказах. Включите закупки у соседней фермы, чтобы сравнить варианты. Сумма у магазина показывает выручку за вычетом себестоимости и доставки. Для подтвержденной заявки цена сохраняется до указанного дня. Остальные заявки меняются утром.</p></details><details><summary>Спрос и цена</summary><p>На оптовом рынке ползунок меняет цену. Сравнивайте прибыль при разном спросе. Каждый ящик на ярмарке или в опте снижает завтрашний индекс этого бренда на 1,8%, до 19% за день. На него также влияют рыночные колебания и события.</p></details><details><summary>Сети и качество</summary><p>Каждая поставка повышает репутацию. При 60 и 75 пунктах откроются новые сети. Собственное молоко дает от 92 до 100 пунктов качества в зависимости от ухода за стадом. Сырье от разных хозяйств смешивается пропорционально объему. Лаборатория повышает качество при выпуске.</p></details><details><summary>Карта и управление</summary><p>Нажмите на здание или его подпись. Сдвигайте карту мышью или пальцем. Масштаб меняется колесом, двумя пальцами или кнопками на карте. Нажмите на монеты для отчета, на звезду для достижений, на солнце для прогноза. Esc закрывает окно.</p></details>'
 return panelHTML('Как играть','list',body,'От дойки до магазина',mainBtn('guide',g.title))
}
// The JSON transfer contains game state only. Preview it before replacing a farm.
let pendingFarm=null
function saveFarmText(state){
 return JSON.stringify({game:'moloko-valley',version:1,state})
}
function readFarmText(text){
 if(typeof text!=='string'||text.length>2000000)throw Error('size')
 const data=JSON.parse(text)
 if(data?.game!=='moloko-valley'||data.version!==1||data.state?.v!==1)throw Error('version')
 const next=data.state, initial=D.create(0)
 const ensure=ok=>{if(!ok)throw Error('format')}
 function structure(x,depth=0) {
  ensure(depth<12)
  if(typeof x==='number')ensure(Number.isFinite(x)&&Math.abs(x)<=Number.MAX_SAFE_INTEGER)
  else if(typeof x==='string')ensure(!/[<>"&\u0000-\u001f]/.test(x)&&x.length<=300)
  else if(x&&typeof x==='object'){
   for(const [k,v] of Object.entries(x)){
    ensure(!['__proto__','constructor','prototype'].includes(k))
    structure(v,depth+1)
   }
  }else ensure(typeof x==='boolean'||x===null)
 }
 ensure(typeof next.name==='string'&&next.name.trim().length>0&&next.name.length<=28)
 structure({...next,name:''})
 function shape(x,reference) {
  if(Array.isArray(reference))return ensure(Array.isArray(x))
  if(reference&&typeof reference==='object'){
   ensure(x&&typeof x==='object'&&!Array.isArray(x))
   for(const k of Object.keys(reference))shape(x[k],reference[k])
  }else ensure(typeof x===typeof reference)
 }
 shape(next,initial)
 const between=(v,low,high)=>Number.isSafeInteger(v)&&v>=low&&v<=high
 const pid=v=>between(v,0,D.products.length-1)
 ensure(between(next.day,1,10000000)&&between(next.rep,0,100)&&between(next.feed,0,2400))
 ensure(next.xp>=0&&next.loan>=0&&next.orders.length<=12&&next.history.length<=30&&next.log.length<=400)
 ensure(next.indices.length===6&&next.indices.every(v=>typeof v==='number'&&v>0&&v<3))
 ensure(next.prev.length===0||next.prev.length===6&&next.prev.every(Number.isFinite))
 ensure(between(next.event,0,D.events.length-1)&&between(next.next,0,D.events.length-1))
 for(const u of D.upgrades)ensure(between(next.up[u.id],0,u.max))
 for(const l of next.lots)ensure(between(l.p,-1,5)&&between(l.qty,1,D.tank(next))&&between(l.quality,0,100)&&between(l.cost,0,1e9)&&between(l.end,next.day,next.day+20))
 for(const o of [...next.orders,...next.today.done]){
  ensure(pid(o.p)&&between(o.store,0,D.shops.length-1)&&between(o.q,1,30)&&between(o.unit,1,1e6)&&Number.isSafeInteger(o.id)&&Number.isSafeInteger(o.until)&&typeof o.accepted==='boolean')
 }
 for(const [list,limit] of [[next.today.snacks,D.herd(next)],[next.today.mill,3]])if(list!==undefined)ensure(Array.isArray(list)&&list.length<=limit&&list.every(x=>typeof x==='boolean'))
 if(next.today.fair!==undefined)ensure(pid(next.today.fair.p)&&between(next.today.fair.n,1,100))
 if(next.today.volume!==undefined)ensure(next.today.volume&&typeof next.today.volume==='object'&&Object.entries(next.today.volume).every(([k,n])=>pid(Number(k))&&between(n,1,100)))
 if(next.today.received!==undefined)ensure(Array.isArray(next.today.received)&&next.today.received.every(a=>['feed','raw'].includes(a.kind)&&between(a.qty,1,2400)))
 if(next.today.harvested!==undefined)ensure(between(next.today.harvested,100,130))
 if(next.speed!==undefined)ensure([0,1,3].includes(next.speed))
 for(const k of ['bestTreats','bestGrind','seriesSent','fairDays'])if(next[k]!==undefined)ensure(between(next[k],0,10000000))
 if(next.contract!==undefined){
  const r=next.contract
  ensure(pid(r.p)&&between(r.store,1,3)&&between(r.q,2,4)&&between(r.unit,1,1e6)&&between(r.start,next.day-2,next.day+1)&&r.end===r.start+2)
 }
 if(next.today.cared)ensure(Array.isArray(next.today.cared)&&next.today.cared.length<=D.herd(next)&&next.today.cared.every(i=>between(i,0,D.herd(next)-1))&&new Set(next.today.cared).size===next.today.cared.length)
 ensure(next.today.spot.every(pid)&&next.total.brands.every(pid))
 ensure(new Set(next.orders.map(o=>o.id)).size===next.orders.length)
 ensure(D.raw(next)<=D.tank(next)&&D.boxes(next)<=D.space(next))
 for(const a of next.inbound)ensure(['feed','raw'].includes(a.kind)&&between(a.i,0,2)&&between(a.qty,1,2400)&&Number.isSafeInteger(a.cost)&&Number.isSafeInteger(a.day)&&Number.isSafeInteger(a.quality))
 for(const d of next.due)ensure(Number.isSafeInteger(d.value)&&Number.isSafeInteger(d.day)&&typeof d.name==='string')
 for(const item of next.log)ensure(Number.isSafeInteger(item.amount)&&typeof item.name==='string'&&Number.isSafeInteger(item.day))
 for(const r of next.history){
  ensure(Number.isSafeInteger(r.day)&&Array.isArray(r.notes)&&Number.isSafeInteger(r.profit))
  for(const k of ['cash','rev','freight','overhead','cogs','waste','fees','interest'])ensure(Number.isSafeInteger(r[k]))
  if(r.quotes)ensure(Array.isArray(r.quotes)&&r.quotes.length===6&&r.quotes.every(Number.isFinite))
 }
 ensure(Number.isSafeInteger(D.forecast(next).profit))
 return next
}
function downloadFarm(){
 const url=URL.createObjectURL(new Blob([saveFarmText(s)],{type:'application/json'}))
 const a=document.createElement('a')
 a.href=url
 a.download='Moloko_day_'+s.day+'.json'
 panel.append(a)
 a.click()
 a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function restorePage(){
 return panelHTML('Загрузить ферму','map',line('cow',safe(pendingFarm.name),'День '+pendingFarm.day+' · '+rub(pendingFarm.cash))+
 note('Эта ферма заменит текущее сохранение «'+safe(s.name)+'». Вы можете скачать копию перед заменой.','warn')+
 link('exportFarm','Скачать текущую ферму'),'Проверка сохранения',btn('back','Отмена')+mainBtn('applyFarm','Загрузить'))
}
document.addEventListener('change',async event=>{
 const el=event.target
 if(el.id!=='importFarm')return
 const file=el.files?.[0]
 if(!file)return
 el.value=''
 try{
  if(file.size>2000000)throw Error('size')
  const farm=readFarmText(await file.text())
  if(!root.open||screen!=='settings'||!el.isConnected)return
  pendingFarm=farm
  show('restore')
 }catch{
  const msg=$('#importError')
  if(msg)msg.textContent='Не удалось прочитать сохранение. Выберите JSON, который скачали в игре.'
 }
})
function settings(){
 const toggle=(act,title,value)=>btn(act,title+'<i class="switch '+(value?'enabled':'')+'" role="switch" aria-checked="'+value+'" aria-label="'+title+'"></i>','setting')
 let body=line('cow',safe(s.name),'Изменить название и посмотреть награды','profile')+toggle('sound','Звуковые эффекты',s.sound)+toggle('anim','Анимация',!Valley.reduce())+toggle('help','Обучение',s.guide)
 body+=line('list','Как играть','Этапы, правила и управление','manual')+line('coin','Финансы','Выручка, расходы и история операций','finance')
 body+=note(demo?'Пробная ферма сохраняется только в этой вкладке.':storing?'Игра сохраняется после каждого действия в этом браузере.':'Сохранение недоступно. Прогресс хранится до закрытия страницы.',storing?'':'warn')
 body+='<div class="transfer">'+btn('exportFarm','Скачать сохранение')+btn('importFarm','Загрузить из файла')+'<input hidden type="file" id="importFarm" accept=".json,application/json"></div><span id="importError" role="status"></span>'
 body+=small('Молочная долина · неофициальная игра. Бренды взяты из <a href="https://logikamoloka.ru/brands" target="_blank" rel="noopener">каталога компании</a>. Упаковки стилизованы. Цены, объемы, рецептуры и компании-партнеры вымышлены.')
 return panelHTML('Настройки','',body,'Молочная долина',btn('reset','Новая ферма','quiet red')+mainBtn('close','В игру'))
}
function resetPage(){
 return panelHTML('Создать ферму','cow',note('Текущий прогресс заменится новой игрой. Вернуть прежнюю ферму после этого не получится.','warn')+'<label class="namebox"><span>Название новой фермы</span><input type="text" id="farmname" maxlength="28" value="Молочная долина"></label>'+metrics(['Старт',rub(25000)],['Коровы','5'],['Корм','300 кг']),'Новая игра',btn('back','Отмена')+mainBtn('restart','Создать ферму'))
}
function mapMenu(){
 return panelHTML('Карта долины','map',[['cow','Ферма','Коровы и удой','farm'],['plant','Молокозавод','Выпуск продукции','factory'],['case','Склад','Партии и сроки','warehouse'],['market','Магазин','Заказы и рейсы','orders'],['hay','Поле и мельница','Заготовка и помол корма','field'],['milk','Кормление','Любимые угощения коров','feedGame'],['truck','Движение грузов','Маршруты и ожидаемые поставки','logistics'],['coin','Биржа','Ярмарка, договоры и прогноз цен','trade'],['sun','Время и погода','Переход к вечеру и настройка часов','weather']].map(v=>line(...v)).join(''),safe(s.name),mainBtn('returnMap','Показать всю карту'))
}
const pages={mill:millPage,feedGame:feeding,logistics:geography,trade:exchange,cows:herdPage,restore:restorePage,farm,field,factory,warehouse,orders,delivery,market,raw:market,supplier,spot,upgrade:upgrades,improvement,end,morning,finance,loan,profile,weather:forecastPage,manual,settings,reset:resetPage,map:mapMenu}
function selectProduct(i,grade=false){
 selectedGrade=grade
 product=i
 const wanted=Math.max(0,D.sum(s.orders,o=>o.p===i?o.q:0)-D.stock(s,i))
 const limit=D.plan(s,i,1,selectedGrade).max
 amount=Math.max(1,Math.min(limit,wanted||limit||1))
}
function refresh(){persist();hud();render(true)}
function guideAction(){
 const g=guide()
 if(g.action==='farm'&&!s.total.milk)sound('moo')
 act(g.action)
}
function act(id){
 beforeAction={screen,product,material,amount,vendor,orderId,hired,margin,submenu,farmTab,selectedGrade,marketMode,fairCount}
 const [a,param]=id.split(':'),i=Number(param)
 if(locked)return
 switch(a){
 case 'close':{
  closeModal()
  break
 }
 case 'view':$('#screen').classList.toggle('scenic');break
 case 'speed':{
  if(s.today.minutes>=D.maxMinutes){show('end');break}
  s.speed=({0:1,1:3,3:0})[s.speed??1]
  updateClock();persist();toast(s.speed?'Скорость времени · '+s.speed+'×':'Время на паузе');break
 }
 case 'pace':s.speed=i;updateClock();persist();render(true);break
 case 'jump':{
  if(D.advance(s,i-s.today.minutes)){
   persist();hud();closeModal();toast(D.climate(s).phase+' · '+clockText(s.today.minutes))
  }break
 }
 case 'mill':case 'feedGame':case 'snack':case 'give':case 'clearHand':case 'slowWheel':case 'grind':doActivity(a,i);break
 case 'grade':{
  selectedGrade=i===1
  const limit=D.plan(s,product,1,selectedGrade).max
  amount=Math.max(1,Math.min(limit,amount));render(true);break
 }
 case 'deals':case 'compare':case 'trade':{
  if(a!=='compare')product=(s.contract&&a==='deals'?s.contract.p:s.lots.find(l=>l.p>=0&&l.quality>=95)?.p)??0
  marketMode=a==='deals'?'deal':a==='compare'?'forecast':'fair'
  fairCount=1
  show('trade',['market','raw','spot','trade'].includes(screen));break
 }
 case 'exchangePick':product=i;fairCount=1;render(true);break
 case 'mode':marketMode=param;fairCount=1;render(true);break
 case 'fairLess':case 'fairMore':{
  const info=D.fairInfo(s,product)
  fairCount=Math.max(1,Math.min(info.max,info.stockQty,fairCount+(a==='fairMore'?1:-1)))
  render(true);break
 }
 case 'prepareFair':selectProduct(product,true);show('factory');break
 case 'useBid':margin=i;show('spot',true);break
 case 'fairSell':{
  const q=D.fairInfo(s,product,fairCount)
  if(success(()=>D.fair(s,product,fairCount),'Ярмарка · прибыль '+signed(q.net),'coin','warehouse','sell',signed(q.value-q.fee)))Valley.drive('sale',fairCount+' ящ. · ярмарка')
  break
 }
 case 'sign':if(D.sign(s,product)){sound('success');refresh()}break
 case 'back':back();break
 case 'plus':Valley.adjust(1.22);break
 case 'minus':Valley.adjust(1/1.22);break
 case 'center':Valley.reset();break
 case 'map':show('map');break
 case 'returnMap':closeModal();Valley.reset();break
 case 'guide':guideAction();break
 case 'cow':if(i>=0&&i<D.herd(s)){selectedCow=i;show('cows')}break
 case 'pet':if(D.care(s,selectedCow)){sound('moo');refresh()}break
 case 'farm':case 'warehouse':case 'orders':Valley.center(a);show(a);break
 case 'factory':{
  const plan=s.orders.find(o=>D.stock(s,o.p)<o.q&&D.plan(s,o.p,1).max>0)
  selectProduct(plan?.p??0);Valley.center('factory');show(a);break
 }
 case 'produceFor':{
  const o=s.orders.find(q=>q.id===i)
  selectProduct(o.p)
  amount=Math.max(1,Math.min(D.plan(s,o.p,1).max||1,D.shipInfo(s,o).short))
  show('factory');break
 }
 case 'pick':selectProduct(i);render(true);break
 case 'milk':{
  if(D.milkInfo(s).why)return
  locked=true
  const bar=$('#milkbar'),b=$('[data-act=milk]')
  b.disabled=true;b.textContent='Дойка…';bar.classList.add('visible')
  panel.querySelector('.hero').classList.add('milking')
  sound('milk')
  requestAnimationFrame(()=>requestAnimationFrame(()=>{bar.querySelector('i').style.width='100%'}))
  const qty=D.milkYield(s)
  setTimeout(()=>{
   locked=false
   if(success(()=>D.milk(s),'Молоковоз · '+qty+' л на завод','milk','farm','success','+'+qty+' л'))Valley.drive('milk',qty+' л молока')
  },Valley.reduce()?60:1250)
  break
 }
 case 'produce':{
  const p=product,n=amount
  if(D.plan(s,p,n,selectedGrade).why)return
  locked=true
  const b=panel.querySelector('[data-act=produce]');b.disabled=true;b.innerHTML='<span class="spinner"></span> Розлив…'
  setTimeout(()=>{locked=false;if(success(()=>D.produce(s,p,n,selectedGrade),D.products[p].brand+' · '+plural(n)+' на складе','p'+p,'factory','success','+'+n+' ящ.'))Valley.drive('boxes',n+' ящ. · склад')},Valley.reduce()?60:850)
  break
 }
 case 'inc':case 'dec':case 'max':{
  const max=screen==='supplier'?D.sellers[vendor].max:D.plan(s,product,1,selectedGrade).max
  amount=Math.max(1,Math.min(max,a==='max'?max:amount+(a==='inc'?1:-1)))
  render(true);break
 }
 case 'detail':{
  orderId=i;const o=s.orders.find(z=>z.id===i)
  hired=o.q>D.seats(s)||s.today.used>=D.trips(s)
  show('delivery');break
 }
 case 'own':case 'hire':hired=a==='hire';render(true);break
 case 'accept':if(D.accept(s,orderId)){sound('success');refresh()}break
 case 'ship':{
  const o=s.orders.find(v=>v.id===orderId),q=D.shipInfo(s,o,hired)
  const text=q.lag?'Оплата в день '+(s.day+q.lag)+' · '+rub(q.value):'На счет после оплаты рейса '+signed(q.value-q.freight)
  if(success(()=>D.ship(s,orderId,hired),text,'coin',null,'sell')){
   Valley.drive('order',o.q+' ящ. · '+D.shops[o.store].name)
  }break
 }
 case 'market':case 'raw':case 'spot':{
  if(a==='spot'){product=s.lots.find(l=>l.p>=0&&!s.today.spot.includes(l.p))?.p??0;margin=0}
  show(a,['market','raw','spot','trade'].includes(screen));break
 }
 case 'rate':product=i;margin=0;render(true);break
 case 'makeSpot':selectProduct(product);show('factory');break
 case 'sell':{
  const q=D.spotInfo(s,product,margin)
  if(success(()=>D.spot(s,product,margin),'Оптовая продажа · '+signed(q.value),'coin','warehouse','sell',signed(q.value)))Valley.drive('sale',q.n+' ящ. · опт')
  break
 }
 case 'supplier':material=screen==='market'?'feed':'raw';vendor=i;amount=1;show('supplier');break
 case 'buy':{
  const q=D.buyInfo(s,vendor,material,amount),pic=material==='feed'?'hay':'milk',suf=material==='feed'?' кг':' л'
  if(success(()=>D.buy(s,vendor,material,amount),q.qty+suf+(q.day===s.day?' на складе':' · доставка в день '+q.day),pic,null,'cash')&&q.day===s.day)Valley.drive(material,q.qty+suf+(material==='feed'?' корма':' молока'))
  break
 }
 case 'cut':{
  const qty=D.harvestInfo(s).qty
  if(success(()=>D.harvest(s),'Заготовлено '+qty+' кг корма','hay','farm','success','+'+qty+' кг'))Valley.drive('feed',qty+' кг корма')
  break
 }
 case 'up':product=i;show('improvement');break
 case 'invest':{
  const u=D.upgrades[product],place=['farm','factory','warehouse','warehouse','factory','farm'][product]
  const msg=u.id==='herd'?D.names[D.herd(s)]+' теперь в стаде':u.name+' · улучшено'
  if(success(()=>D.upgrade(s,product),msg,u.pic,place,'new','+1'))Valley.center(place)
  break
 }
 case 'finish':{
  D.closeDay(s);s.bestStreak=Math.max(s.streak,s.bestStreak||0)
  persist();hud();sound('new');closeModal();Valley.reset();show('morning');break
 }
 case 'finance':submenu='today';show(a);break
 case 'fin':submenu=param;render();break
 case 'borrow':case 'repay':submenu=a==='borrow'?'take':'pay';show('loan');break
 case 'confirmLoan':success(()=>D.credit(s,submenu==='pay'),submenu==='pay'?'Заем погашен на доступную сумму':'На счете еще '+rub(Math.min(10000,30000-s.loan)),'coin',null,'cash');break
 case 'exportFarm':downloadFarm();break
 case 'importFarm':$('#importFarm').click();break
 case 'applyFarm':{
  if(!pendingFarm||screen!=='restore')return
  s=pendingFarm;pendingFarm=null;selectedGrade=false
  $('#freight').replaceChildren();persist();hud();closeModal();Valley.reset();sound('new')
  toast('Ферма «'+safe(s.name)+'» · день '+s.day,'cow');break
 }
 case 'sound':s.sound=!s.sound;refresh();sound('success');break
 case 'anim':s.reduce=!Valley.reduce();s.animationChoice=true;refresh();break
 case 'help':s.guide=!s.guide;refresh();break
 case 'rename':s.name=$('#farmname').value.trim()||s.name;persist();hud();closeModal();toast('Ферма «'+safe(s.name)+'»','cow');break
 case 'restart':{
  const value=$('#farmname').value.trim()
  const {sound:on,reduce,animationChoice}=s
  s=D.create();selectedGrade=false;s.name=value||s.name;s.sound=on;s.reduce=reduce;if(animationChoice)s.animationChoice=true
  $('#freight').replaceChildren();persist();hud();closeModal();Valley.reset();sound('new');break
 }
 default:if(pages[a])show(a)
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]')
 if(b&&!b.disabled&&!locked){sound();act(b.dataset.act)}
})
document.addEventListener('keydown',e=>{
 if(root.open){
  if(e.key==='Enter'&&e.target.id==='farmname'&&screen==='profile')act('rename')
  return
 }
 if(e.key==='Escape')$('#screen').classList.remove('scenic')
 if(e.key==='+'||e.key==='=')Valley.adjust(1.22)
 if(e.key==='-')Valley.adjust(1/1.22)
 if(e.key==='0')Valley.reset()
})
root.addEventListener('cancel',e=>{e.preventDefault();closeModal()})
root.addEventListener('click',e=>{if(e.target===root)closeModal()})
root.addEventListener('input',e=>{
 if(e.target.id!=='markup')return
 margin=Number(e.target.value)
 const a=D.spotInfo(s,product,margin)
 $('#offer').textContent=rub(a.unit);$('#deltap').textContent=(margin>0?'+':'')+margin+'%'
 $('#estimate').innerHTML=estimate(a)
 const b=panel.querySelector('[data-act=sell]')
 b.disabled=!!a.why;b.textContent=a.why?'Продажа недоступна':'Продать за '+rub(a.value)
})
$('#gear').innerHTML=icon('settings')
for(const i of ['plus','minus','center'])$('[data-act='+i+']').innerHTML=icon(i)
$('.endturn').innerHTML='Завершить день '+icon('next')
hud();Valley.reset();persist();beginClock()
if(!storing)toast('Браузер не сохраняет прогресс')

