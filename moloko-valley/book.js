// A picture book for the youngest visitors. An illustration may be skipped or
// redrawn at any time. Only littleAction accepts a step and grants a sticker.
const pantryCards={
 pear:['pear','Груша'],pumpkin:['pumpkin','Тыква'],hay:[0,'Сено'],apple:[1,'Яблоко'],carrot:[2,'Морковка'],wash:[3,'Капля воды'],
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
 if(id==='pear'||id==='pumpkin')return '<span class="cartoon tiny-snack">'+MiniScenes.foodIcon(id==='pear'?3:4)+'</span>'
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
  hay:['Завтрак','tinyHay',0],treat:['Угощение',({pear:'juniorPear',pumpkin:'juniorPumpkin',apple:'tinyApple',carrot:'tinyCarrot'})[key],0],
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
  btn('stickers',img('journal','')+'<b>'+count+'</b>','album-cover',false,'Наклеек '+count))+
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
  const items=page==='berry'?['strawberry','peach','cherry']:s.day<5?['apple','carrot','hay']:[key,'hay',({pear:'apple',apple:'pumpkin',pumpkin:'carrot',carrot:'pear'})[key]]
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
 const hint=AnyaLines[countCue()||voice]
 return bookHead(title,voice,'День '+s.day+', '+(phase===4?album?'Наклейка':'Доставка':D.seasons[D.sky(s).season]))+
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
 // A count is earned on release, never for a cancelled pointer.
 const collect=page==='milk'||page==='fill',counts=[]
 if(collect){
  for(const key of [...prior,id]){
   if(s.booklet.page===page&&D.littleAction(s,key))counts.push(s.booklet.n||3)
  }
  if(!counts.length)return
 }else if(!D.littleAction(s,id))return bookRetry(id)
 const effect=({stroke:'moo',hay:'chew',treat:'chew',wash:'wash',milk:'milk',berry:'pop',fill:'bottle',pack:'crate',ride:'drive',shop:'shop',star:'chime',recipe:'page'})[page]
 sound(effect,s.cows[0].id)
 if(page==='star'){delete view.gift;delete view.shared;delete view.mistake}
 if(collect)sound('count',counts)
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
  line('cow',safe(s.name),'День '+s.day+', '+plural(D.sum(s.booklet.delivered,n=>n),'доставка','доставки','доставок'))+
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
  if(slide&&e.type==='pointerup')row.move(e.clientX)
  const collected=slide?row.end():[]
  if(!moved)return
  btn.style.transform='';btn.classList.remove('playing');target.classList.remove('receiving')
  if(e.type!=='pointerup')return
  const block=event=>event.stopPropagation()
  btn.addEventListener('click',block,{capture:true,once:true})
  setTimeout(()=>btn.removeEventListener('click',block,true),200)
  if(slide&&collected.length){
   const last=collected.pop()
   bookTouch(page,last,collected)
  }else if(above(e))bookTouch(page,btn.dataset.act.split(':')[2])
 }
 for(const k of ['pointerup','pointercancel','lostpointercapture'])shelf.addEventListener(k,end)
}

// These short visits are optional. They never advance a page or write a reward.
const momentList={
 Moo:['Моя корова','stroke','Поздороваться','moo'],
 Hay:['С луга в кормушку','hay','Посмотреть','chew'],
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
 const topic=({hay:'Moo',treat:'Hay',wash:'Wash',milk:'Pail',pack:!a.p?'Pack':'',star:!a.p?'Van':''})[page]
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
function childTank(){
 const tank=D.raw(s),road=D.sum(s.jobs,j=>j.kind==='raw'?j.qty:0)
 return {tank,road,total:tank+road}
}
function storyStock(){
 const total=D.raw(s),cost=D.products[0].raw
 return {total,cost,after:total-2*cost}
}
function momentVoice(v){
 if(v.done&&v.reply)return v.reply
 return (s.booklet?'moment':'more')+v.topic
}
const storyAnswers={
 Hay:[['hay','Сено'],['straw','Солома']],
 Van:[['fresh','Сохранить свежесть'],['thick','Сделать гуще']]
}
function storyCollars(){
 const id=storyCow().id,first=Math.max(1,id-1)
 const options=[first,first+1,first+2]
 const shift=(s.seed+s.day+id)%3
 return options.slice(shift).concat(options.slice(0,shift))
}
function canFindCow(){
 return !!(D.junior(s)&&s.buildings.barn&&!s.pasture&&storyCow())
}
function storyChoices(topic){
 if(topic==='Moo')return storyCollars().map(id=>btn('tryStory:'+id,collar({id}),'answer-case answer-band',false,'Ошейник номер '+id)).join('')
 const list=storyAnswers[topic].slice()
 if((s.seed+s.day+(topic==='Van'?1:0))%2)list.reverse()
 return list.map(([id,label])=>btn('tryStory:'+id,label,'answer-case')).join('')
}
function tryStory(choice){
 if(view.id!=='milkStory'||view.done)return
 const {topic}=view
 if(!s.booklet&&topic==='Moo'){
  if(!storyCollars().includes(Number(choice)))return
  view.right=Number(choice)===storyCow().id
 }
 const options=!s.booklet&&storyAnswers[topic]
 if(options){
  if(!options.some(([k])=>k===choice))return
  view.right=choice===options[0][0]
 }
 const count=!s.booklet&&topic==='Pack'
 if(count&&!['yes','no'].includes(choice))return
 const enough=count&&storyStock().after>=0
 if(count)view.right=(choice==='yes')===enough
 const replies={Moo:s.booklet?'littleHello':'mooReply',Hay:s.booklet?'moreHayReply':'hayCompare',Wash:'waterReply',Pail:s.booklet?'milkReply':'moreMilkReply',
  Pack:s.booklet?'caseReply':enough?'morePackYes':'morePackNo',Van:'coolReply'}
 if(view.right===false)sound('turn')
 else if(topic==='Moo'&&s.booklet)sound('chime')
 else if(!count||enough)sound(momentList[topic][3],storyCow()?.id)
 else if(view.right)sound('chime')
 view.reply=replies[topic]
 view.done=true
 render()
}
function storyPail(done){
 return `<svg class="story-pail" aria-hidden="true" viewBox="0 0 208 184">
  <defs>
   <linearGradient id="glassBand"><stop stop-color="#70928b"/><stop offset=".24" stop-color="#eef8ed"/><stop offset=".6" stop-color="#bad2ce"/><stop offset=".87" stop-color="#fff"/><stop offset="1" stop-color="#84a8a2"/></linearGradient>
   <clipPath id="pailInside"><path d="M45 59 Q104 76 163 59 L149 149 Q104 164 59 149Z"/></clipPath>
  </defs>
  <ellipse cx="104" cy="160" rx="62" ry="8" fill="#7b631f" opacity=".15"/>
  <path d="M38 74C38 -11 170 -11 170 74" stroke="#667e78" stroke-width="6" fill="none"/>
  <path d="M38 52 Q104 29 170 52 L154 153 Q104 176 54 153Z" fill="url(#glassBand)" stroke="#53766d" stroke-width="3"/>
  <g clip-path="url(#pailInside)">
   <rect x="38" y="48" width="132" height="113" fill="#68abb5"/>
   <g class="story-liquid" transform="translate(0 ${done?82:126})">
    <path d="M40 0H168V104H40Z" fill="#fff7db"/><ellipse cx="104" cy="0" rx="64" ry="10" fill="#fff"/>
    <path d="M70 2q21 6 42 4" stroke="#f8e8bb" stroke-width="3" fill="none"/>
   </g>
   <path d="M61 56L72 153" stroke="white" stroke-width="7" opacity=".36"/>
   <path d="M128 86h18m-13 18h11m-21 18h18m-13 18h10" stroke="#537d76" stroke-width="3" stroke-linecap="round"/>
  </g>
  <ellipse cx="104" cy="54" rx="68" ry="11" fill="#83b6b9" stroke="#57776c" stroke-width="4"/>
  <ellipse cx="104" cy="55" rx="67" ry="10" stroke="#e1f5f0" fill="none" stroke-width="3"/>
  <path class="story-drop" d="M104 18Q86 38 104 41Q122 38 104 18Z" fill="white" stroke="#81a8bd" stroke-width="2"/>
 </svg>`
}
function storyCases(v,total,cost,after){
 const boxes=[0,1].map(i=>{
  const litres=Math.max(0,Math.min(cost,total-i*cost))
  return '<span class="case-amount'+(v.done&&litres<cost?' partial':'')+'">'+sticker('pack')+
   '<b>'+(v.done?litres+' из ':'')+cost+' л</b></span>'
 }).join('')
 const math=after<0?'До двух ящиков не хватает '+(-after)+' л.':after===0?'Все '+total+' л поместятся в два ящика.':
  'На два ящика уйдет '+(2*cost)+' л. Останется '+after+' л.'
 const prompt=v.done?(v.right?'Верно! ':'')+AnyaLines[momentVoice(v)]:AnyaLines.morePack
 const {road}=childTank()
 const content='<div class="short-story story-count"><strong>Сейчас в танке '+total+' л</strong><div class="case-pair">'+boxes+'</div>'+
  '<p role="status">'+prompt+'</p>'+(v.done?'<span>'+math+'</span>':'')+
  (road?small('Еще '+road+' л в пути. После доставки будет '+(total+road)+' л.'):'')+'</div>'
 return sheet(momentList.Pack[0],'guide',content,v.done?storyEnd(v):
  btn('tryStory:yes','Хватит','answer-case')+btn('tryStory:no','Не хватит','answer-case'))
}
function storyEnd(v,extra=''){
 return (v.right===false?btn('againStory','Еще раз'):extra)+momentReturn()
}
function againStory(){
 if(view.id!=='milkStory'||!view.done||view.right!==false)return
 delete view.reply;delete view.done;delete view.right
 render()
}
function momentReturn(){
 return mainBtn('back',historyStack.at(-1)?.id==='milkStories'?'К историям':'К игре')
}
function milkStory(v){
 const {topic,done}=v,[title,pic,action]=momentList[topic],c=storyCow(),junior=!s.booklet
 const line=AnyaLines[momentVoice(v)],{total,cost,after}=storyStock()
 let art=sticker(pic),caption='',foot=''
 if(topic==='Moo'&&c){
  art=pictureCow(c,done&&v.right!==false?'happy':'idle','familiar')
  caption=collar(c)+cowName(c)
  if(done&&canFindCow())foot=btn('storyFind','Найти в загоне')
 }
 if(topic==='Hay')art=done?sticker('hay'):'<span class="story-field" style="'+MiniScenes.backdrop('pasture')+'"></span>'
 if(topic==='Wash')art=done?sticker('wash')+icon('check'):cleanHands()
 if(topic==='Pail')art=storyPail(done)
 if(topic==='Pack'){
  if(junior)return storyCases(v,total,cost,after)
  art=done?tinyFreight(0,'story'):sticker('bottle')
 }
 if(topic==='Van')art='<span class="story-truck">'+sticker('ride')+'<span class="van-door">'+(done?sticker('bottle'):'<i></i>')+'</span></span>'
 const task=junior&&topic==='Moo'?'Узнать корову':action
 const choices=junior&&(topic==='Moo'||storyAnswers[topic])
 const question=choices?'<div class="story-art story-'+topic+'" aria-hidden="true">'+art+'</div>':btn('tryStory',art,'story-art story-'+topic,done,task)
 return sheet(title,'guide','<div class="short-story'+(done&&v.right!==false?' revealed':'')+'">'+question+
  (caption?'<strong>'+caption+'</strong>':'')+'<p role="status">'+(choices&&v.right?'Верно! ':'')+line+'</p></div>',
  done?storyEnd(v,foot):choices?storyChoices(topic):btn('back','Назад')+mainBtn('tryStory',task))
}
