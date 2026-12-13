// A guided entrance and the optional voice companion. The map remains freely explorable.
const plays={
 little:{age:'3+',name:'Вместе с малышом',icon:'cow',copy:'Игра в картинках без спешки. До 3 лет — вместе со взрослым.'},
 junior:{age:'7+',name:'Юный фермер',icon:'shed',copy:'Аня покажет каждый шаг. Часы на паузе, расходы меньше.'},
 classic:{age:'12+',name:'Хозяин долины',icon:'truck',copy:'Развивайте ферму, торгуйте и открывайте рецепты.'},
 expert:{age:'Взрослым',name:'Эксперт',icon:'lab',copy:'Выбирайте тариф для цеха и создавайте рецепты на заказ.'}
}
const tales=[
 ['firstMorning','Знакомство на лугу','cow','Аня гладит корову у утреннего пастбища'],
 ['firstDairy','Из ведра в бутылку','plant','В цехе свежее молоко разливают по бутылкам'],
 ['firstTrip','Первый заказ','truck','Аня передает ящик с молоком хозяину магазина']
]
const newVisit=()=>['styles','intro','tinyPick','setup','firstCow'].includes(view.id)
function openingVoice(){
 if(view.id==='parents')return 'tinyMenu'
 if(view.id==='settings'&&D.junior(s))return 'weekBreak'
 if(view.id==='discoveries'){
  if(view.index===null)return D.discoveries(s).every(Boolean)?'weekDone':'weekPath'
  return discoveryTopics[view.index]?.[2]
 }
 if(view.id==='morning'&&D.junior(s)&&s.day===2&&s.total.ship&&s.cows.length===1)return 'youngGate'
 if(view.id==='styles')return 'choosePlay'
 if(view.id==='intro')return tales[view.slide][0]
 if(view.id==='tinyPick')return 'tinyPick'
 if(view.id==='setup'&&draft?.play==='junior')return 'newLand'
 if(view.id==='firstCow'&&draft?.play==='junior')return 'newFriend'
}
// Keep each atlas in one shared CSS variable. In particular, the offline
// file must never copy a long data URI into every toy and every animation.
const previews=new Map()
function previewArt(id){
 if(previews.has(id))return
 const key='--story-'+id
 const use=url=>document.body.style.setProperty(key,'url("'+url+'")')
 if(window.embedded||!window.Image){use(asset(id));previews.set(id,true);return}
 const quick=new Image(),painted=new Image()
 previews.set(id,painted)
 // A small image is enough with data saver on. If that request fails, try
 // the original once. Repainting a book page must not restart a failed fetch.
 let fullReady=false,requested=false,failures=0
 const reveal=url=>{
  use(url)
  if(id==='stickers')document.body.classList.remove('missing-toys')
 }
 const failed=()=>{
  if(++failures!==2)return
  if(id==='stickers')document.body.classList.add('missing-toys')
  window.addEventListener?.('online',()=>{previews.delete(id);previewArt(id)},{once:true})
 }
 const upgrade=()=>{if(!requested){requested=true;painted.src=asset(id)}}
 quick.fetchPriority='high'
 quick.decoding='async'
 quick.onload=()=>{if(!fullReady)reveal(quick.src)}
 quick.onerror=()=>{failed();upgrade()}
 painted.decoding='async'
 painted.fetchPriority='low'
 painted.onload=()=>{fullReady=true;reveal(painted.src)}
 painted.onerror=failed
 quick.src=asset(id+'-quick')
 if(!window.navigator?.connection?.saveData)upgrade()
}
function prefetchScene(id){
 if(previews.has(id)||window.embedded||!window.Image||window.navigator?.connection?.saveData)return
 const img=new Image()
 previews.set(id,img);img.decoding='async';img.fetchPriority='low'
 img.onerror=()=>previews.delete(id)
 img.src=asset(id)
}
function styles(){
 previewArt('opening')
 return sheet('Как будем играть?','guide',
  '<div class="mode-hello">'+img('guide','')+'<p>'+AnyaLines.choosePlay+'</p></div>'+
  '<div class="mode-list">'+D.styles.map(k=>{
   const a=plays[k]
   return btn('pickMode:'+k,img(a.icon,'')+'<span><b>'+a.name+'</b>'+small(a.copy)+'</span><strong>'+a.age+'</strong>','mode-pick '+k)
  }).join('')+'</div>'+
  '<div class="mode-about">'+icon('sound')+'<span>В 3+ и 7+ голос включен сразу. Для остальных есть динамик.</span></div>')
}
function intro({slide:i,listen,replay}){
 previewArt('opening')
 if(i===2&&!replay)prefetchScene('barn')
 const [key,title,pic,alt]=tales[i],more=i<2
 const action=replay?'back':'introDone'
 const text=replay?'Вернуться':draft.play==='little'?'Выбрать коровку':'На ферму'
 const nav=tales.map(([name,label,image],n)=>btn('slide:'+n,img(image,'')+'<span>'+['Ферма','Цех','Магазин'][n]+'</span>',(n===i?'here ':n<i?'done ':'')+'tale-stop',false,label)).join('')
 return sheet(title,pic,
  '<div class="tale-frame tale-'+i+'" role="img" aria-label="'+alt+'"><div class="tale-art"></div>'+
    '<i></i><i></i><i></i><i></i><i></i></div>'+
  '<div class="tale-text">'+img('guide','')+'<p aria-live="polite">'+AnyaLines[key]+'</p></div>'+
  '<div class="tale-road">'+nav+'</div>'+
  btn('introVoice',icon(listen&&audioOn?'sound':'muted')+(listen&&audioOn?'Читать вслух · вкл.':'Читать вслух · выкл.'),'reading-toggle'),
  (more?btn(action,replay?'Вернуться':'Пропустить')+mainBtn('slide:'+(i+1),['В цех','В магазин'][i]+icon('next')):mainBtn(action,text+icon('play'))),'Путь молока · '+(i+1)+' из 3')
}
function introAction(id,a){
 if(id==='replayIntro')return show('intro',{slide:0,replay:true,listen:audioOn})
 if(id==='pickMode'){
  if(view.id!=='styles'||!draft||!D.styles.includes(a))return
  draft.play=a;draft.narrate=D.young(draft)
  sound('page')
  prefetchScene('barn-small')
  if(a==='little')previewArt('stickers')
  else if(!window.navigator?.connection?.saveData)Terrain.warm(null)
  return show('intro',{slide:0,listen:draft.narrate&&audioOn})
 }
 if(view.id!=='intro')return
 if(id==='slide'){
  if(![0,1,2].includes(+a))return
  sound('page')
  return show('intro',{...view,slide:+a},true)
 }
 if(id==='introVoice'){
  view.listen=!view.listen||!audioOn
  if(view.listen&&!audioOn){
   audioOn=true
   if(!s){coverOverride=true;cover()}
   else if(view.replay){s.sound=true;persist()}
   GameAudio.unlock()
  }
  if(!view.replay)draft.narrate=view.listen
  return render(true)
 }
 if(id==='introDone'&&!view.replay&&draft){
  return show(draft.play==='little'?'tinyPick':'setup')
 }
}
function styleSettings(){
 const m=plays[D.style(s)]
 return card(row('<b>'+m.name+'</b>',flag(m.age)),small(m.copy),
  toggleRow('narrate','Читать вслух',D.narrates(s)),toggleRow('spotlight','Подсвечивать шаги',D.pointsOut(s)),
  (D.junior(s)?small('До конца седьмого дня кооператив платит половину за содержание фермы. Вы сами решаете, когда идет время.'):''),
  btn('replayIntro',icon('play')+' Путь молока · вступление'))
}
function tinyPick(){
 prefetchScene('barn')
 return sheet('Выбери коровку','cow',
  '<div class="tiny-choices">'+[0,1,2].map(i=>btn('tinyCow:'+i,'<span aria-hidden="true" class="pick-paint" style="'+MiniScenes.backdrop(['pasture','field','barn'][i])+'"></span>'+pictureCow(makePortrait(i,i))+'<b>'+D.breeds[i].name+'</b>','tiny-choice')).join('')+'</div>'+
   '<div class="tale-text">'+img('guide','')+'<p>'+AnyaLines.tinyPick+'</p></div>','','Вместе с малышом')
}

// Guided attention is decorative. No overlay intercepts touches, no clock is started here.
let cueFrame=0,spokenMap='',previousCue='',firstPrompt=false
function resetCues(){
 cancelAnimationFrame(cueFrame)
 spokenMap=previousCue=''
 $('#task').classList.remove('take-step')
}
function autoRead(key,target){
 if(!audioOn||document.hidden||!Object.hasOwn(AnyaLines,key)||!((s?.mix?.voice??90)>0))return
 GameAudio.speak(key,'',target)
}
function shortWeek(){return D.junior(s)&&s.guide&&s.day>1&&s.day<=7}
function mapCue(g){
 if(shortWeek()){
  const [act,key]=g.action.split(':')
  if(act==='build')return key==='lab'?'weekStudy':key==='works'?'weekPlant':'upgrade'
  if(act==='cow')return D.cow(s,+key)?.lastFeed===s.day?'newMilk':'newFeed'
  return ({fast:'weekGo',shop:'weekFriends',farm:s.cows.length>1?'weekHerd':'farm',field:'weekHarvest',end:'weekGoodnight',
   factory:'weekBoxes',batch:'weekBoxes',cookFor:'weekBoxes',spot:'weekSpot',buyPlan:'weekPlan',planner:'weekPlan',lab:'weekRecipe'})[act]
 }
 if(!g.training)return
 if(g.action==='fast'){
  const j=activeJobs()[0]
  if(!j)return
  if(!j.type&&j.id==='barn')return 'newBarn'
  return {milk:'newVan',make:'newLine',boxes:'newBoxRide',order:'newDrive'}[j.type]
 }
 return ['','newFeed','newMilk','newPour','newRoad','','newWin'][g.i]
}
function markMap(step){
 if(root.open||!s||s.booklet)return
 const g=step||guideStep(),point=s.guide&&D.pointsOut(s)&&(g.training||shortWeek())
 previewStep(g)
 $('#task').classList.toggle('take-step',!!point&&!journey)
 previousCue=''
 if(!s.guide||!D.narrates(s)||journey)return
 const key=mapCue(g)||(!g.training&&(s.day<=3||shortWeek())?voiceKey(...g.action.split(':')):'')
 if(!key||!Object.hasOwn(AnyaLines,key))return
 const id=s.day+'-'+g.action+'-'+key
 if(id===spokenMap)return
 cancelAnimationFrame(cueFrame)
 cueFrame=requestAnimationFrame(()=>{
  if(root.open||!s||s.booklet||journey||!D.narrates(s)||!s.guide)return
  spokenMap=id;autoRead(key,'speakTask')
 })
}
function pageCue(){
 if(!s||s.booklet||!s.guide||!D.narrates(s)&&!D.pointsOut(s))return
 const bar='.bar .primary:not(:disabled)'
 const cue=(voice,where=bar)=>({voice,where})
 if(view.id==='morning')return cue('')
 if(shortWeek()){
  switch(view.id){
   case 'shop':return cue('weekReserve','[data-act^="selectCow:"]')
   case 'farm':return cue(s.cows.length>1?'weekHerd':'farm','[data-act^="cow:"]')
   case 'field':return s.today.cut?cue('field'):cue('weekHarvest')
   case 'orders':return cue('orders','[data-act^="order:"]')
   case 'order':return cue('',bar)
   case 'factory':return cue(D.plan(s,view.p??0,view.n??1).why?'':'weekBoxes',bar)
   case 'planner':return cue('weekPlan')
   case 'spot':return cue('weekSpot','')
   case 'lab':return cue(s.research?'':'weekRecipe',s.research?bar:'[data-act^="workshop:"]')
   case 'result':return cue('newFast')
   case 'end':return cue('weekGoodnight',D.missingOrders(s).length?'':bar)
   case 'cow':break
   default:return
  }
 }else if(s.day!==1)return
 switch(view.id){
  case 'farm':return cue('farm','[data-act^="cow:"]')
  case 'cow':{
   const c=D.cow(s,view.cowId)
   if(!c||c.lastMilk===s.day)return
   if(c.lastCare!==s.day&&c.lastFeed!==s.day)return cue('newPat','.pet')
   if(c.lastFeed!==s.day)return cue('newBreakfast','[data-act^="mini:feed:"]:not(:disabled)')
   return cue('newMilk','[data-act^="mini:milk:"]:not(:disabled)')
  }
  case 'factory':if(!D.plan(s,view.p??0,view.n??1).why)return cue('newBottle','[data-act="produce"]');return
  case 'order':{
   const o=orderFor(view.orderId)
   if(o&&!view.expanded&&!D.delivery(s,o,view.mode,view.route).why)return cue('newShip','[data-act^="ship:"]:not(:disabled)')
   return
  }
  case 'end':if(s.total.ship)return cue('newNight');if(earlyExit())return cue('youngOrder');return
  case 'result':if(currentResult?.kind==='milk'&&currentResult.ending?.gold===6)return cue('handsGold');return cue('newFast')
 }
}
function markSheet(keep){
 cancelAnimationFrame(cueFrame)
 $('#task').classList.remove('take-step')
 const id=view.id,isOpening=newVisit(),cue=pageCue()
 const showingIntro=id==='intro'
 const help=isOpening?(showingIntro&&view.replay?false:D.pointsOut(draft)):D.pointsOut(s)
 const target=cue?.where??(isOpening?({intro:'.bar .primary',setup:'.bar .primary',firstCow:'.bar .primary'})[id]:'')
 if(help&&target)panel.querySelector(target)?.classList.add('take-step')
 const b=panel.querySelector('.head .voice-control')
 const key=b?.dataset.act?.split(':')[1]||openingVoice()
 if(!key||!audioOn)return
 const auto=id==='styles'?(!firstPrompt&&newest()<0):showingIntro?view.listen:
  isOpening?draft?.narrate:D.narrates(s)&&!!s&&
   !['profile','about','slots','settings','manual','restore','textFarm','river','cherry'].includes(id)
 if(id==='styles')firstPrompt=true
 const token=id+'/'+key
 if(id==='mini'&&activity){
  if(activity.cues?.has(key))return
  ;(activity.cues??=new Set()).add(key)
 }
 // Repainting after a slider or a quantity change must not repeat speech.
 if(!auto||keep&&token===previousCue&&id!=='intro')return
 previousCue=token
 autoRead(key)
}

// Early cards use the same live quote as the full panels and the commit.
function simpleVisit(){
 return D.junior(s)&&isFirst()&&s.guide&&!view.full
}
function earlyExit(){
 return simpleVisit()&&s.today.minutes<700&&s.orders.length&&!s.jobs.some(j=>j.type==='order')
}
function pictureSum(first,a,last,b){
 return '<div class="picture-sum"><div>'+sticker(first)+'<strong>'+a+'</strong></div>'+icon('next')+'<div>'+sticker(last)+'<strong>'+b+'</strong></div></div>'
}
function firstFill(a){
 return sheet('Нальем молоко','plant',
  lineHost()+pictureSum('bucket',a.litres+' л молока','pack','1 ящик')+
  tip('В магазине ждут один ящик. В нем 20 бутылок по литру. Соседи помогут нам с розливом.')+
  row('<b>Работа цеха</b>',flag(rub(a.fee)))+row('Останется молока','<b>'+a.after+' л</b>')+
  link('fullDetails','Показать все расчеты'),
  mainBtn('produce','Наполнить ящик · '+rub(a.fee)),'Кооператив')
}
function firstTripPage(o,a,b){
 return sheet('Везем молоко','truck',
  pictureSum('ride',plural(o.q),'shop',b.name)+
  tip('Водитель уже выбрал дорогу. Нажми «Отправить» или помоги ему с погрузкой, чтобы поездка обошлась дешевле.')+
  row('<b>Магазин заплатит</b>',flag(rub(a.value)))+
  row('Заплатим за рейс','<b>'+rub(a.freight)+'</b>')+
  (!s.today.load[o.id]?btn('mini:load:'+o.id,icon('play')+' Помочь с погрузкой'):'')+
  link('fullDetails','Выбрать дорогу или сесть за руль'),
  mainBtn('ship:'+o.id,'Отправить · '+rub(a.freight)),D.paths[a.route][0]+' · приедем к '+eta(a.end))
}
function firstEvening(a){
 if(earlyExit())return sheet('Успеем до вечера!','sun',
  tip('Магазин пока ждет молоко. Вернемся на карту? Я покажу, что делать дальше.')+
  pictureSum('pack','1 ящик','shop','Магазин')+link('fullDetails','Все же перейти к итогам'),mainBtn('close','На карту'))
 return sheet('Первая доставка!','trophy',
  morningArt(D.climate(s))+
  tip('Молоко в магазине! Завтра поглядим, кто еще хочет у нас покупать.')+
  discoveryDoor()+metrics(['Доставили',plural(s.today.sent)],['За день',signed(a.profit)],['В кассе',rub(a.cash)])+
  small('До конца седьмого дня соседи оплачивают половину содержания фермы. Сегодня с нас '+rub(a.overhead)+'.')+
  link('fullDetails','Как получилась эта сумма?'),
  btn('close','К карте')+mainBtn('tomorrow','Начать день 2'))
}

// A short view of the job behind the next highlighted step. A paused
// beginner can watch the ride or the bottles, and still choose when to
// finish. The preview has no clock, wallet or access to commit functions.
let smallJob=null
function forgetPreview(){
 if(!smallJob)return
 smallJob.host.remove()
 smallJob=null
}
function previewStep(g){
 const j=g.training&&g.action==='fast'&&D.junior(s)&&!s.speed&&!journey&&activeJobs()[0]
 if(!canDrawScenes()||!j?.type||j.start>D.now(s)||!['milk','make','boxes','order'].includes(j.type)){
  if(smallJob){TripArt.destroy();LineArt.destroy();forgetPreview()}
  return
 }
 if(smallJob?.id===j.id&&smallJob.host.isConnected)return
 if(smallJob){TripArt.destroy();LineArt.destroy();forgetPreview()}
 const host=document.createElement('button')
 const line=j.type==='make'
 host.type='button';host.className='junior-window'
 host.dataset.act='peekNext:'+j.id
 host.setAttribute('aria-label',g.title+'. Перейти к следующему шагу')
 $('#enroute').append(host)
 smallJob={id:j.id,host,line}
 if(line)LineArt.mount(host,{...lineParams(j,j.lot.p),progress:.54,preview:true,active:false})
 else TripArt.mount(host,{...travelParams(j),progress:reduced()?.48:0,preview:true,seconds:5})
 GameAudio.environment()
}

// An optional companion beyond the first delivery. Tapping a picture opens
// the matching screen only. Spending, sales and end-of-day remain explicit.
const discoveryTopics=[
 ['pack','Первый заказ','youngOrder','orders','К заказам'],
 ['stroke','Вместе веселее','weekFriends','shop','На ярмарку'],
 ['hay','Душистое сено','weekHarvest','field','На луг'],
 ['ride','Три доставки','weekTrip','orders','К заказам'],
 ['plant','Своя линия','weekPlant','build:works','К стройке'],
 ['lab','Лаборатория','weekStudy','build:lab','К стройке'],
 ['strawberry','Новый рецепт','weekRecipe','lab:5','К опытам']
]
function discoveryDoor(full=false){
 if(!D.junior(s)||!full&&(!s.guide||s.day>7))return ''
 const stamps=D.discoveries(s),n=stamps.filter(Boolean).length
 const index=stamps.indexOf(0)
 return line('journal','Мои открытия',index<0?'Все наклейки собраны!':'Следующая наклейка · '+discoveryTopics[index][1],
  'discoveries',flag(n+' из '+stamps.length,n?'yellow':''))
}
function discoveryPage({index}){
 const stamps=D.discoveries(s),count=stamps.filter(Boolean).length,all=count===stamps.length
 const chosen=Number.isInteger(index)&&!!discoveryTopics[index]
 const i=chosen?index:stamps.indexOf(0)
 const row=discoveryTopics.map(([id,title],n)=>btn('stamp:'+n,sticker(id)+
   (stamps[n]?'<i>'+icon('check')+'</i>':'')+'<small>'+title+'</small>',
  'stamp-tile'+(stamps[n]?' earned':'')+(n===i?' looking':''),false,title+(stamps[n]?' · готово':''))).join('')
 let info=all&&!chosen?tip(AnyaLines.weekDone):''
 let next=btn('tasting','Книга вкусов','primary')
 if(i>=0){
  const [id,title,key,action,cta]=discoveryTopics[i]
  const done=stamps[i]
  const memory=['Молоко прошло весь путь от фермы до магазина.','Теперь в коровнике есть подружки.','Собранный корм пригодится на завтрак.',
    'Три рейса позади. С третьего дня можно строить свой цех.','Своя линия экономит деньги на каждом ящике.',
    'Заходи на опыты с Аней.','Теперь в магазине можно попробовать новый вкус.']
  info=tip(done?memory[i]:AnyaLines[key])
  if(done)info+=flag('Наклейка получена · день '+done)
  else if(i===3)info+=note('Уже доставили · '+s.total.ship+' из 3')
  else if(i===4||i===5){
   const kind=i===4?'works':'lab',a=D.buildInfo(s,kind)
   info+=a.why?note(a.why):small('Стройка стоит '+rub(a.cost)+'. Проверьте запас денег на корм и рейс.')
  }
  if(!all){
   next=done?mainBtn('stamp:'+stamps.indexOf(0),'К следующей'):
    i===6&&!s.buildings.lab?mainBtn('build:lab','К стройке'):
    (i===4||i===5)&&s.building?mainBtn('logistics','Как идет стройка'):
    mainBtn(action,cta)
  }
 }
 return sheet('Мои открытия','journal',
  '<div class="weekly-tiles">'+row+'</div>'+info+small('Собирайте в любом порядке. Срока нет. Альбом всегда можно открыть через логотип фермы.'),
  btn('back','Назад')+next,'Наклейки · '+count+' из '+stamps.length)
}
