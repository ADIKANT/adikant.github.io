// A picture book for the youngest visitors. An illustration may be skipped or
// redrawn at any time. Only littleAction accepts a step and grants a sticker.
const pantryCards={
 hay:[0,'Сено'],apple:[1,'Яблоко'],carrot:[2,'Морковка'],wash:[3,'Капля воды'],
 bucket:[4,'Ведерко'],bottle:[5,'Молоко'],pack:[6,'Ящик'],ride:[7,'Грузовик'],shop:[8,'Магазин'],
 strawberry:[9,'Клубника'],peach:[10,'Персик'],cherry:[11,'Вишня'],star:[12,'Солнышко'],
 mill:[13,'Мельница'],shed:[14,'Коровник'],tractor:[15,'Трактор'],
 stroke:['cow','Погладить'],plant:['plant','Молочный завод'],lab:['lab','Лаборатория']
}
const littleCards=[
 ['stroke','littleFriend','moo'],['hay','littleHay','chew'],['bottle','littleMilk','milk'],['ride','littleVan','beep'],
 ['strawberry','littleBerry','pop'],['shed','littleShed','bell'],['pack','littleCase','crate'],['mill','littleMill','turn'],
 ['plant','littlePlant','pour'],['shop','littleMarket','shop'],['lab','littleLab','bubble'],['star','littleSun','chime']
]
function sticker(id,label=''){
 previewArt('stickers')
 if(id==='stroke'&&s?.booklet&&canDrawScenes())return pictureCow(s.cows[0],'idle','cartoon friend-cow')
 const [i]=pantryCards[id]
 if(typeof i==='string')return img(i,'cartoon')
 return '<i class="cartoon" data-toy="'+pantryCards[id][1]+'" '+(label?'role="img" aria-label="'+safe(label)+'"':'aria-hidden="true"')+
  ' style="background-position:'+i%4*100/3+'% '+Math.floor(i/4)*100/3+'%"></i>'
}
function bookCard(s){
 const a=s.booklet,page=a.page,key=D.littleChoice(s)
 const info={
  recipe:['Что готовим?',wishVoice(s),0],stroke:[cowName(s.cows[0]),s.day>2&&s.day%2===0?'pathNewDay':'juniorPet',0],
  hay:['Завтрак','tinyHay',0],treat:['Угощение',key==='apple'?'tinyApple':'tinyCarrot',0],
  wash:['Чистые руки','tinyWash',1],milk:['Кап-кап!',s.day>=5&&s.day%2&&!a.n?'pathSlideMilk':'tinyMilk',1],
  berry:['Новый вкус',({1:'tinyStrawberry',10:'tinyPeach',11:'tinyCherry'})[a.p],2],
  fill:[a.p?'По стаканчикам':'По бутылочкам',s.day>=5&&!(s.day%2)&&!a.n?a.p?'pathSlideYog':'pathSlideBig':a.p?'tinyCup':'tinyBottle',2],
  pack:['Загрузим ящик','tinyTruck',3],ride:['Поехали!',s.day>=3?'pathVanTwo':s.day===2?'pathGoGate':'tinyGo',3],shop:['К магазину!','tinyShop',3],
  star:[s.day===littleCards.length?'Альбом собран!':'Спасибо!',wishVoice(s,true),4]
 }[page]
 return {page,key,title:info[0],voice:info[1],phase:info[2]}
}
function bookHead(title,voice,tag,prev=''){
 const count=Math.min(littleCards.length,D.sum(s.booklet.delivered,n=>n))
 return '<div class="head">'+(prev?btn(prev,icon('back'),'plain',false,'Назад'):
  btn('stickers',img('journal','')+'<b>'+count+'</b>','album-cover',false,'Наклейки · '+count))+
  '<div class="flex"><h1 id="title">'+title+'</h1>'+small(tag)+'<small id="voiceStatus" role="status" hidden></small></div>'+
  btn('speak:'+voice,icon('sound'),'voice-control',false,'Послушать Аню')+
  btn('parents',icon('settings'),'plain',false,'Для взрослых')+'</div>'
}
// On some evenings the shopkeeper asks for a matching cup. This optional
// picture game never changes deliveries, postcards, choices or sticker days.
function giftAction(id,p){
 if(view.id!=='book'||s.booklet?.page!=='star'||s.day%3)return
 const target=s.booklet.p
 if(id==='serveGift')return update({gift:true,mistake:false},false)
 if(!view.gift||!D.tinyTracks.includes(p))return
 if(p===target){sound('chime');return update({gift:false,shared:true},false)}
 sound('try');update({mistake:true},false)
}
function showGifts(a){
 const key=view.mistake?'guessAgain':'shapeGame'
 const other=D.tinyTracks[(D.tinyTracks.indexOf(a.p)+1+s.day/3%3)%4]
 const pair=D.roll(s.seed,s.day,849)<.5?[a.p,other]:[other,a.p]
 return bookHead('Угости хозяйку',key,'В магазине','returnBook')+
  '<div class="content puzzle-page"><div class="clue-stage">'+tinyVessel(a.p,'wanted',true)+'</div>'+
  '<div class="tale-text">'+friendPortrait()+'<p role="status">'+AnyaLines[key]+'</p></div>'+
  '<div class="toy-box">'+pair.map(p=>btn('giftPick:'+p,tinyVessel(p,'give'+p,true),'play-object',false,pr(p).name)).join('')+'</div></div>'+
  '<div class="bar">'+btn('returnBook',sticker('stroke')+'К наклейке')+mainBtn('touch:star:star',sticker('star')+'Дальше')+'</div>'
}
function book(){
 if(s.booklet.page==='star'||s.booklet.page==='recipe')previewArt('opening')
 const a=s.booklet,{page,key,title,voice,phase}=bookCard(s)
 if(page==='star'&&view.gift)return showGifts(a)
 const choose=(id,label,inside='',extra='')=>btn('touch:'+page+':'+id,inside||sticker(id),'play-object '+extra+
  (D.pointsOut(s)&&id===key?' pick-this':''),false,label||pantryCards[id][1])
 const album=littleCards[s.day-1]
 const path=['stroke','bucket',a.p&&page!=='recipe'?fruitFor(a.p):'bottle','ride','star'].map((pic,i)=>'<div class="'+(i===phase?'now':i<phase?'visited':'soon')+'">'+sticker(pic)+'</div>').join('')
 let play='',stage='<div id="bookCloseup"></div>'
 if(page==='recipe'){
  stage=D.littleWish(s)===null?'<div class="tale-frame tale-1"><div class="tale-art"></div></div>':littleRequest(D.littleWish(s))
  play=D.tinyRecipes(s).map(p=>choose(p,pr(p).name,p===0?sticker('bottle'):sticker(({1:'strawberry',10:'peach',11:'cherry'})[p]),'fruit-choice')).join('')
 }else if(page==='treat'||page==='berry'){
  const items=page==='berry'?['strawberry','peach','cherry']:['apple','carrot','hay']
  play=D.littleDeck(s,items,page==='berry'?301:303).map(id=>choose(id)).join('')
 }else if(page==='milk'||page==='fill'){
  const milk=page==='milk'
  play=[0,1,2].map(n=>{
   const id=(milk?'drop':'cup')+n,done=!!(a.touched&1<<n)
   const label=milk?'Капля молока':a.p?'Стаканчик':'Бутылка'
   const content=milk?sticker('wash'):tinyVessel(a.p,n,done)
   return done?'<span class="play-object collected'+(milk?' milk-drop':'')+'">'+content+'<b>'+icon('check')+'</b></span>':choose(id,label+' '+(n+1),content,milk?'milk-drop':'to-fill')
  }).join('')
 }else if(page==='star'){
  stage=(a.p||s.day>=3?onCounter(a.p):'<div class="tale-frame tale-2"><div class="tale-art"></div></div>')+
   (album?btn('stickers:'+(s.day-1),sticker(album[0]),'won-sticker',false,'Посмотреть наклейку'):
    btn('stickers',img('journal','cartoon'),'won-sticker',false,'Открыть альбом'))+
   (!view.shared&&s.day%3===0?btn('serveGift',tinyVessel(a.p,'gift',true)+'Угости','gift-start',false,'Угостить хозяйку'):'')+
   (D.littleWish(s)===a.p||view.shared?'<span class="wish-met" aria-hidden="true">'+icon('heart')+'</span>':'')
  play=choose('star','Играть дальше')
 }else if(page==='wash'){
  stage=cleanHands()
  play=choose(page)
 }else if(page==='pack'){
  play=choose('pack','Положить ящик в грузовик',tinyFreight(a.p))
 }else if(page==='ride'&&s.day>=3){
  play=choose('ride','Развезти ящики вместе')+btn('touch:ride:direct',sticker('shop'),'play-object',false,'Сразу в магазин')
 }else play=choose(page)
 // The large drawing and the object below it refer to the same step.
 // A food choice is deliberate. The scene can only repeat its instruction.
 const direct=['wash','milk','fill','pack','ride','shop'].includes(page)
 if(direct)stage+=btn('sceneKid:'+page,'','scene-hit',false,({wash:'Помыть руки',milk:'Собрать каплю',fill:'Наполнить',pack:'Погрузить ящик',ride:'Поехать',shop:'Доставить'})[page])
 if(['treat','berry','recipe'].includes(page))stage+=btn('helpBook','','scene-hit',false,'Подскажи еще раз')
 const hint=AnyaLines[voice]
 return bookHead(title,voice,'День '+s.day+' · '+(phase===4?album?'Наклейка':'Доставка':D.seasons[D.sky(s).season]))+
  '<div class="content book-page page-'+page+'">'+
   '<div aria-hidden="true" class="book-road">'+path+'</div>'+
   '<div class="book-scene">'+stage+(page==='stroke'&&D.pointsOut(s)?'<span class="stroke-demo" aria-hidden="true">'+icon('heart')+'</span>':'')+'</div>'+
   '<div class="tale-text">'+btn('helpBook',img('guide',''),'book-friend',false,'Аня, подскажи!')+'<p role="status">'+hint+'</p>'+bookStory(page,a)+'</div>'+
   (page==='recipe'?reunionDoor():'')+'<div class="toy-box">'+(page==='star'?puzzleDoor()+(s.day>1?btn('pathsAlbum',pathPortrait(D.pathToday(s))+img('journal','invite-stamp'),'path-to-book',false,'Приключения'):''):'')+play+'</div></div>'
}
function bookScene(){
 const {page}=bookCard(s),host=$('#bookCloseup'),a=s.booklet
 if(['hay','treat','berry','pack','ride','wash','milk','fill','shop'].includes(page))bookGestures(page)
 if(page==='wash')prefetchScene('creamery')
 if(!host)return
 const c=s.cows[0],weather=D.sky(s),reduce=reduced()
 if(page==='treat')prefetchScene('yard-seasons')
 if(page==='fill')prefetchScene('journey')
 if(a.p&&page==='pack')prefetchScene('mini-town')
 if(['stroke','hay','treat','wash'].includes(page)){
  host.className='visit-animal'
  Encounter.mount(host,c,{barn:asset('barn'),reduce,climate:weather,
   fed:page==='wash',pet:page!=='stroke',calm:true,milked:false,onStroke:()=>sound('moo',c.id),
   onPet:()=>bookTouch(page,'stroke'),tapPet:page==='stroke',onTouch:()=>{if(page==='hay')bookTouch(page,'hay')}})
 }else if(page==='milk'){
  const ctx={cow:c,seed:s.seed,day:s.day,weather,sky:t=>D.sky(s,t),yard:asset('yard-seasons'),reduced:reduce,tiny:true}
  MiniScenes.visitMilk(host,ctx,a.n)
 }else if(page==='berry'||page==='fill'){
  host.className='book-line'
  LineArt.mount(host,{...lineParams(null,a.p),progress:a.n/3,qty:1})
 }else{
  host.className='book-journey'
  const trip=page==='shop'
  TripArt.mount(host,{asset:asset('journey'),weather,kind:'order',route:D.pathWays[s.booklet.road]||(weather.rain?'safe':'short'),
   origin:'Цех',destination:'Магазин',destinationArt:asset(window.navigator?.connection?.saveData&&!window.embedded?'stickers-quick':'stickers'),variant:(s.day-1)%4,progress:trip?1:0,preview:trip,hold:!trip,reduce,seconds:4})
 }
}
function bookTouch(page,name,prior=[]){
 if(view.id!=='book'||!s?.booklet||s.booklet.page!==page)return
 const quick=page==='ride'&&s.day>=3&&name==='direct'
 const id=page==='recipe'?+name:quick?'ride':name
 if(!quick&&page==='ride'&&id==='ride'&&s.day>=2)return showPath(12,'dock')
 // A horizontal stroke may collect two or three different items. The
 // simulation still validates the original single-item actions in order.
 if(page==='milk'||page==='fill'){
  for(const key of prior)if(s.booklet.page===page)D.littleAction(s,key)
 }
 if(!D.littleAction(s,id)){
  if(page==='milk'||page==='fill')return
  return bookRetry(id)
 }
 const effect=({stroke:'moo',hay:'chew',treat:'chew',wash:'wash',milk:'milk',berry:'pop',fill:'bottle',pack:'crate',ride:'drive',shop:'shop',star:'chime',recipe:'page'})[page]
 sound(effect,s.cows[0].id)
 if(page==='star'){delete view.gift;delete view.shared;delete view.mistake}
 if(page==='milk'||page==='fill')sound('count',s.booklet.n||3)
 persist()
 if(page==='stroke'&&s.day>=2&&s.pathsBook?.lastDay!==s.day)return showPath(D.pathToday(s),'book')
 const same=page===s.booklet.page
 render(same)
 if(same)countToThree(page,id)
 const effectPic=page==='pack'?'pack':page==='wash'?'wash':page==='hay'||page==='berry'?id:page==='milk'&&!same?'bucket':page==='fill'&&!same?'pack':null
 if(effectPic&&!reduced()&&canDrawScenes()){
  const el=document.createElement('span')
  el.className='book-reply reply-'+page
  el.innerHTML=effectPic==='pack'?tinyFreight(s.booklet.p,'reply'):page==='wash'?soapBubbles():sticker(effectPic);el.setAttribute('aria-hidden','true')
  panel.querySelector('.book-scene').append(el)
  el.addEventListener('animationend',e=>{if(e.target===el)el.remove()})
 }
}
function stickers(){
 const earned=D.sum(s.booklet.delivered,n=>n)
 const index=view.index
 const selected=Number.isInteger(index)&&index>=0&&index<earned?littleCards[index]:null
 const line=selected?selected[1]:'tinyAlbum'
 const cards=littleCards.map(([id,key],i)=>{
  const locked=i>=earned
  return btn('stickers:'+i,locked?icon('lock'):sticker(id),'play-object'+(i===index?' pick-this':''),locked,locked?'Еще не открыто':pantryCards[id][1])
 }).join('')
 return bookHead('Мои наклейки',line,Math.min(earned,12)+' из 12','returnBook')+
  '<div class="content">'+storiesDoor()+pathAlbumDoor()+'<div class="album-grid">'+cards+'</div><div class="tale-text">'+img('guide','')+'<p aria-live="polite">'+AnyaLines[line]+'</p></div></div>'+
  '<div class="bar">'+mainBtn('returnBook',icon('play')+' К игре')+'</div>'
}
function parents(){
 return sheet('Для взрослых','guide',
  line('cow',safe(s.name),'День '+s.day+' · '+plural(D.sum(s.booklet.delivered,n=>n),'доставка','доставки','доставок'))+
  small('Игра не спешит. Гладьте коровку пальцем или нажимайте на картинки. Если ребенок устал, выйдите в меню. Сохраняется даже последняя капля.')+
  pathAlbumDoor()+
  (storeWarning?note(safe(storeWarning),'warn'):'')+
  card(toggleRow('sound','Звук',s.sound),toggleRow('narrate','Читать подсказки автоматически',D.narrates(s)),voicePausedNote(),toggleRow('ambient','Звуки природы',s.ambient),
   toggleRow('spotlight','Подсвечивать ответ',D.pointsOut(s)),toggleRow('motion','Анимация',!reduced()))+
  speakerOptions()+btn('replayIntro','Посмотреть вступление')+storiesDoor()+
  line('journal','Мои хозяйства','Копии, перенос и другие фермы','slots'),
  btn('home','Главное меню')+mainBtn('returnBook','К игре'))
}
function returnToBook(){
 if(!s?.booklet)return
 historyStack=[]
 if(view.id==='book'&&!view.gift)return show('parents',{},true)
 show('book',{},true)
}
function openAlbum(index){
 if(!s?.booklet)return
 if(Number.isInteger(index)&&littleCards[index]&&index<D.sum(s.booklet.delivered,n=>n)){
  const [,voice,fx]=littleCards[index]
  if(view.id==='stickers'&&view.index===index){sound(fx,1);return GameAudio.speak(voice)}
  sound(fx,1)
 }
 show('stickers',{index},true)
 if(Number.isInteger(index)&&!D.narrates(s)&&littleCards[index]&&index<D.sum(s.booklet.delivered,n=>n))autoRead(littleCards[index][1])
}

// A tap and a deliberate drop on the illustration use the same transaction.
// Capture belongs to the button so a drag outside the play area cannot activate a sibling.
function bookGestures(page){
 const shelf=panel.querySelector('.toy-box'),target=panel.querySelector('.book-scene')
 const row=s.day>=5&&(page==='milk'||page==='fill')?playableRow(shelf,page):null
 let drag=null
 shelf.addEventListener('pointerdown',e=>{
  const btn=e.target.closest('button[data-act]')
  if(!btn||drag||e.button!==0||!e.isPrimary)return
  btn.setPointerCapture?.(e.pointerId)
  drag={id:e.pointerId,btn,x:e.clientX,y:e.clientY}
  row?.begin(btn)
 })
 function above(e){
  const r=target.getBoundingClientRect()
  return e.clientX>=r.left-8&&e.clientX<=r.right+8&&e.clientY>=r.top-8&&e.clientY<=r.bottom+8
 }
 shelf.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.moved&&Math.hypot(dx,dy)<12)return
  if(row&&((!drag.moved&&Math.abs(dx)>Math.abs(dy))||drag.slide)){
   drag.slide=drag.moved=true
   row.move(e.clientX)
   return
  }
  drag.moved=true
  drag.btn.style.transform='translate('+dx+'px,'+dy+'px) scale(.83)'
  drag.btn.classList.add('playing')
  target.classList.toggle('receiving',above(e))
 })
 function end(e){
  if(drag?.id!==e.pointerId)return
  const {btn,moved,slide}=drag;drag=null
  const collected=slide?row.end():[]
  if(!moved)return
  btn.style.transform='';btn.classList.remove('playing');target.classList.remove('receiving')
  if(e.type!=='pointerup')return
  const block=event=>event.stopPropagation()
  btn.addEventListener('click',block,{capture:true,once:true})
  setTimeout(()=>btn.removeEventListener('click',block,true),200)
  if(slide&&collected.length>1){
   const last=collected.pop()
   bookTouch(page,last,collected)
  }else if(above(e))bookTouch(page,btn.dataset.act.split(':')[2])
 }
 for(const k of ['pointerup','pointercancel','lostpointercapture'])shelf.addEventListener(k,end)
}

// These short visits are optional. They never advance a page or write a reward.
const momentList={
 Moo:['Узнаешь корову?','stroke','Поздороваться','moo'],
 Hay:['Откуда берется сено?','hay','Посмотреть','chew'],
 Wash:['Чистые руки','wash','Смыть пену','wash'],
 Pail:['Капля за каплей','bucket','Еще капля','milk'],
 Pack:['Из бутылок в ящик','pack','Собрать ящик','crate'],
 Van:['Молоко в дороге','ride','Открыть кузов','shop']
}
const storiesDoor=()=>btn('milkStories',img('journal','')+'Истории о молоке','tale-link')
function storyDoor(topic){
 return D.young(s)?btn('story:'+topic,img('guide','')+momentList[topic][0],'tale-link'):''
}
function bookStory(page,a){
 const topic=({hay:'Moo',treat:'Hay',milk:a.n?'Pail':'Wash',pack:!a.p?'Pack':'',star:!a.p?'Van':''})[page]
 if(!topic)return ''
 return btn('story:'+topic,img('journal',''),'story-peek',false,'Аня расскажет. '+momentList[topic][0])
}
function milkStories(){
 const items=Object.entries(momentList).map(([topic,[label,pic]])=>btn('story:'+topic,sticker(pic)+'<span>'+label+'</span>','story-tile')).join('')
 return sheet('Истории о молоке','journal','<div class="story-gallery">'+items+'</div>',mainBtn('back','Назад'))
}
function storyCow(){
 return D.cow(s,view.friend)||s.cows[0]
}
function storyStock(){
 const total=D.raw(s),cost=D.products[0].raw
 return {total,cost,after:total-cost}
}
function momentVoice(v){
 if(v.done&&v.reply)return v.reply
 return (s.booklet?'moment':'more')+v.topic
}
function tryStory(){
 if(view.id!=='milkStory'||view.done)return
 const {topic}=view
 const replies=s.booklet?{Moo:'littleHello',Hay:'moreHayReply',Wash:'waterReply',Van:'coolReply'}:
  {Moo:'mooReply',Hay:'moreHayReply',Wash:'waterReply',Pail:'milkReply',Pack:storyStock().after>=storyStock().cost?'morePackYes':'morePackNo',Van:'coolReply'}
 sound(momentList[topic][3],storyCow()?.id)
 view.reply=replies[topic]||''
 view.done=true
 render()
}
function milkStory(v){
 const {topic,done}=v,[title,pic,action]=momentList[topic],c=storyCow(),junior=!s.booklet
 const line=AnyaLines[momentVoice(v)],{total,cost,after}=storyStock()
 let art=sticker(pic),caption='',foot=''
 if(topic==='Moo'&&c){
  art=pictureCow(c,done?'happy':'idle','familiar')
  caption=collar(c)+cowName(c)
  if(done&&junior&&!s.pasture)foot=btn('storyFind','Найти в загоне')
 }
 if(topic==='Hay')art=done?sticker('hay'):'<span class="story-field" style="'+MiniScenes.backdrop('field')+'"></span>'
 if(topic==='Wash')art=done?sticker('wash')+icon('check'):cleanHands()
 if(topic==='Pail')art='<span class="pail-level">'+sticker('bucket')+track(done?87:30)+'</span>'
 if(topic==='Pack'){
  art=done&&(s.booklet||after>=0)?tinyFreight(0,'story'):sticker('bottle')
  if(junior)caption=!done?'В танке '+total+' л. Посчитаем остаток.':
   after<0?'В танке '+total+' л. До первого ящика не хватает '+(-after)+' л.':
   'Из '+total+' л на ящик уйдет '+cost+' л. Останется '+after+' л.'
 }
 if(topic==='Van')art='<span class="story-truck">'+sticker('ride')+'<span class="van-door">'+(done?sticker('bottle'):'<i></i>')+'</span></span>'
 const question=btn('tryStory',art,'story-art story-'+topic,done,action)
 const text=done&&!v.reply?({Pail:'Молока стало больше!',Pack:'Ящик готов!'})[topic]||line:line
 const task=junior&&topic==='Pack'?'Проверить':junior&&topic==='Moo'?'Узнать корову':action
 return sheet(title,'guide','<div class="short-story'+(done?' revealed':'')+'">'+question+
  (caption?'<strong>'+caption+'</strong>':'')+'<p role="status">'+text+'</p></div>',
  done?foot+mainBtn('back',historyStack.at(-1)?.id==='milkStories'?'К историям':'К игре'):btn('back','Назад')+mainBtn('tryStory',task))
}
