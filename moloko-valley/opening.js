// A guided entrance and the optional voice companion. The map remains freely explorable.
const plays={
 little:{age:'3+',name:'Вместе с малышом',icon:'cow',copy:'Игра в картинках без спешки. До 3 лет — вместе со взрослым.'},
 junior:{age:'7+',name:'Юный фермер',icon:'shed',copy:'Аня покажет каждый шаг. Часы на паузе, расходы меньше.'},
 classic:{age:'12+',name:'Хозяин долины',icon:'truck',copy:'Развивайте ферму, торгуйте и открывайте рецепты.'},
 expert:{age:'Взрослым',name:'Эксперт',icon:'lab',copy:'Сравните тарифы и время розлива. Подберите рецепт для кафе. Сложность занятий меняется отдельно.'}
}
const tales=[
 ['firstMorning','Знакомство на лугу','cow','Аня гладит корову у утреннего пастбища'],
 ['firstDairy','Из ведра в бутылку','plant','В цехе свежее молоко разливают по бутылкам'],
 ['firstTrip','Первый заказ','truck','Аня передает ящик с молоком хозяину магазина']
]
const newVisit=()=>['styles','intro','tinyPick','setup','firstCow'].includes(view.id)
const dailyEnvelope=s=>s.day>=2&&s.pathsBook?.lastDay!==s.day&&s.pathsBook?.opened!==s.day
function openingVoice(){
 if(view.id==='milkStory')return momentVoice(view)
 if(view.id==='riddle')return puzzleVoice(view)
 if(view.id==='book'&&view.gift)return view.mistake?'guessAgain':'shapeGame'
 if(view.id==='parents')return 'tinyMenu'
 if(view.id==='settings'&&D.junior(s))return 'weekBreak'
 if(view.id==='discoveries'){
  if(view.index===null)return D.discoveries(s).every(Boolean)?'weekDone':'weekPath'
  return discoveryTopics[view.index]?.[2]
 }
 if(view.id==='morning'&&D.junior(s)&&s.guide)return s.story?.chosen===null?'juniorStory':dailyEnvelope(s)?(s.day%2?'pathGreet':'pathInvitation'):guideStep().action==='shop'?'juniorWelcome':'juniorNight'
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
 if(previews.has(id)){previews.get(id)?.upgradeIfVisible?.();return}
 const key='--story-'+id
 const use=url=>document.body.style.setProperty(key,'url("'+url+'")')
 if(id==='stickers'){
  // One shared URL, including in the embedded build. Keep the sheet if
  // the standalone bale has not loaded yet or a request fails.
  const src=asset('hay')
  const ready=()=>document.body.style.setProperty('--story-grass','url("'+src+'") center / contain no-repeat')
  if(window.embedded||!window.Image)ready()
  else{const grass=new Image();grass.onload=ready;grass.src=src}
 }
 if(window.embedded||!window.Image){use(asset(id));previews.set(id,true);return}
 const quick=new Image(),painted=new Image()
 previews.set(id,painted)
 // A small image is enough with data saver on. If that request fails, try
 // the original once. Repainting a book page must not restart a failed fetch.
 let fullReady=false,requested=false,failures=0
 const reveal=url=>{
  use(url)
  if(id==='stickers')document.body.classList.remove('missing-toys')
  if(id==='path-friends')document.body.classList.remove('missing-pals')
 }
 const failed=()=>{
  if(++failures!==2)return
  if(id==='stickers')document.body.classList.add('missing-toys')
  if(id==='path-friends')document.body.classList.add('missing-pals')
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
 if(!window.navigator?.connection?.saveData){
  // Skipping the introduction must not hold up the map behind two HD
  // atlases. Start with the quick picture and upgrade while it is in use.
  const selector=id==='opening'?'.tale-art':id==='stickers'?'.cartoon,.mini-fruit':null
  let pending=false
  painted.upgradeIfVisible=()=>{
   if(requested||pending)return
   if(!selector||!window.setTimeout)return upgrade()
   pending=true
   window.setTimeout(()=>{
    pending=false
    if(!document.hidden&&document.querySelector(selector))upgrade()
   },1150)
  }
  painted.upgradeIfVisible()
 }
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
  '<div class="mode-hello">'+friendPortrait()+'<p>Коровка ждет угощение. А у красного домика можно построить ферму!</p></div>'+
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
  '<button type="button" class="tale-frame tale-'+i+'" data-act="'+(more?'slide:'+(i+1):action)+'" aria-label="'+alt+'. '+(more?'Дальше':text)+'"><span class="tale-art"></span>'+
    '<i></i><i></i><i></i><i></i><i></i></button>'+
  '<div class="tale-text">'+friendPortrait()+'<p aria-live="polite">'+AnyaLines[key]+'</p></div>'+
  '<div class="tale-road">'+nav+'</div>'+
  btn('introVoice',icon(listen&&audioOn?'sound':'muted')+(!audioOn?'Включить звук и чтение':listen?'Остановить чтение':'Читать вступление'),'reading-toggle'),
  (more?btn(action,replay?'Вернуться':'Пропустить')+mainBtn('slide:'+(i+1),showPicture(i?'ride':'plant',['В цех','В магазин'][i])):mainBtn(action,showPicture(draft?.play==='little'?'stroke':'shed',text))),'Путь молока · '+(i+1)+' из 3')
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
  if(a==='little'||a==='junior'){
   stopCompanion();GameAudio.stopVoice()
   return show(a==='little'?'tinyPick':'firstCow')
  }
  return show('intro',{slide:0,listen:false,follow:false})
 }
 if(view.id!=='intro')return
 if(id==='slide'){
  if(![0,1,2].includes(+a))return
  sound('page')
  return show('intro',{...view,slide:+a},true)
 }
 if(id==='introVoice'){
  GameAudio.stopVoice()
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
 const description=D.expert(s)?'Вы выбираете тариф и время розлива. На кухне можно сравнить две пробы.':m.name+'. '+m.copy
 return card(row('<b>Режим хозяйства</b>',flag(playName(s))),
  D.adult(s)?(s.challenge?pinnedSettings()+Object.entries(activityNamesShort).filter(([k])=>!s.challenge[k]).map(([k,name])=>small(name+'. '+levelLabel(s,k)+'. По режиму фермы.')).join(''):small(activitySummary(s)))+group(btn('changeMode','Сменить режим'),btn('difficulty','Сложность занятий')):'',
  small(description),
  toggleRow('narrate','Читать подсказки автоматически',D.narrates(s)),voicePausedNote(),toggleRow('spotlight','Подсвечивать шаги',D.pointsOut(s)),
  (D.junior(s)?small('До конца седьмого дня кооператив платит половину за содержание фермы. Вы сами решаете, когда идет время.'):''),
  btn('replayIntro',icon('play')+' Путь молока')+(D.junior(s)?storiesDoor():''))
}
function tinyPick(){
 prefetchScene('barn')
 return sheet('Выбери коровку','cow',
  '<div class="tiny-choices">'+[0,1,2].map(i=>btn('tinyCow:'+i,'<span aria-hidden="true" class="pick-paint" style="'+MiniScenes.backdrop(['pasture','field','barn'][i])+'"></span>'+pictureCow(makePortrait(i,i))+'<b>'+D.breeds[i].name+'</b>','tiny-choice')).join('')+'</div>'+
   '<div class="tale-text">'+friendPortrait()+'<p>'+AnyaLines.tinyPick+'</p></div>','','Вместе с малышом')
}

// Guided attention is decorative. No overlay intercepts touches, no clock is started here.
let mapPrompt=null,spokenMap='',previousCue=''
function cancelMapPrompt(){
 if(mapPrompt)clearTimeout(mapPrompt.timer)
 mapPrompt=null
}
function resetCues(){
 cancelMapPrompt()
 spokenMap=previousCue=''
 $('#task').classList.remove('take-step','silent-cue')
 $('#taskAudio').title='Послушать Аню'
 clearTimeout(noticeTimer)
 $('#notice').replaceChildren()
 $('#flash').replaceChildren()
}
function autoRead(key,target){
 if(!audioOn||document.hidden||!Object.hasOwn(AnyaLines,key)||!((s?.mix?.voice??90)>0))return
 readForKids(key,target,true)
}
function juniorDays(){return D.junior(s)&&s.guide&&s.day>1}
function mapCue(g){
 if(juniorDays()){
  const [act,key]=g.action.split(':')
  if(act==='build')return 'juniorMapBuild'
  if(act==='lab')return 'juniorMapLab'
  if(act==='spot'||act==='surplus')return 'juniorMarketPath'
  if(act==='outing')return 'juniorMapWalk'
  if(act==='cow')return D.cow(s,+key)?.lastFeed===s.day?'juniorMapMilk':'newFeed'
  if(['orderRoute','order','tour'].includes(act))return 'juniorRoadDay'
  if(['factory','batch','cookFor'].includes(act))return 'juniorKitchen'
  return ({fast:'weekGo',shop:'juniorMapCow',farm:'juniorMapHerd',field:'juniorMapGrass',end:'juniorMapFinish',
   buyPlan:'juniorNextTask',planner:'juniorNextTask'})[act]||'juniorNextTask'
 }
 if(!g.training)return
 if(g.action==='fast'){
  const j=activeJobs()[0]
  if(!j)return
  if(!j.type&&j.id==='barn')return 'newBarn'
  return {milk:'newVan',make:'newLine',boxes:'newBoxRide',order:'newDrive'}[j.type]
 }
 return ['','newFeed',D.junior(s)?'juniorMapMilk':'newMilk','newPour','newRoad','','newWin'][g.i]
}
function markMap(step){
 if(root.open||!s||s.booklet)return
 if(GameAudio.reading())GameAudio.syncVoice('speakTask')
 const g=step||guideStep(),point=s.guide&&D.pointsOut(s)&&(g.training||juniorDays())
 previewStep(g)
 $('#task').classList.toggle('take-step',!!point&&!journey)
 previousCue=''
 if(!s.guide||!D.narrates(s)||journey||!audioOn||document.hidden)return cancelMapPrompt()
 const key=mapCue(g)||(!g.training&&(s.day<=3||juniorDays())?voiceKey(...g.action.split(':')):'')
 if(!key||!Object.hasOwn(AnyaLines,key))return cancelMapPrompt()
 const id=s.day+'-'+g.action+'-'+key
 if(id===mapPrompt?.id)return
 cancelMapPrompt()
 if(id===spokenMap)return
 // Consecutive "next job" taps should not start a syllable for each stop.
 // Redrawing the same badge must neither restart nor defer the timer.
 const owner=s,day=s.day
 mapPrompt={id,timer:setTimeout(()=>{
  if(mapPrompt?.id!==id)return
  mapPrompt=null
  if(root.open||s!==owner||s.day!==day||s.booklet||journey||!D.narrates(s)||!s.guide||!audioOn||document.hidden||
   guideStep().action!==g.action||GameAudio.reading())return
  spokenMap=id;autoRead(key,'speakTask')
 },470)}
}
function pageCue(){
 if(view.id==='excursion'||view.id==='fieldBook')return
 if(!s||s.booklet||!s.guide||!D.narrates(s)&&!D.pointsOut(s))return
 const bar='.bar .primary:not(:disabled)'
 const cue=(voice,where=bar)=>({voice,where})
 if(view.id==='morning')return D.junior(s)&&dailyEnvelope(s)&&s.story?.chosen!==null?cue('','.today-letter'):cue('')
 if(D.junior(s)){
  if(optionalTrip()){
   const help={showcase:'chooseShelf',village:'chooseVillage',cup:'chooseCup',cupPlan:'chooseCup',tasting:'tryRecipes'}
   return cue(help[view.id]||'chanceHome','.guide-exit')
  }
  if(view.id==='orders'&&s.orders.some(o=>o.accepted))return cue('storeChoice')
  if(view.id==='orders'&&s.orders.length)return cue('offerShop','[data-act^="order:"]')
  if(view.id==='workshop')return workshopCue(view,cue)
  if(view.id==='lab')return cue(view.labTip||'juniorLabs')
  if(view.id==='shop'&&!view.full){
   const a=D.purchaseInfo(s,view.breed)
   const choose=D.breeds.findIndex((_,i)=>!D.purchaseInfo(s,i).why)
   if(D.barnFull(s))return cue('juniorBack','[data-act="farm"]')
   if(a.why&&choose<0)return s.cows.length>=D.beds(s)?cue('juniorShed','[data-act="build:barn"]'):cue('weekReserve','[data-act="close"]')
   if(a.why)return cue(a.price>s.cash?'juniorBusy':'weekReserve','[data-act="selectCow:'+choose+'"]')
   return cue('juniorMarket')
  }
  if(view.id==='farm'){
   if(D.herdHelp(s).helper)return cue('pathSpeed','[data-act="herdMilk"]:not(:disabled)')
   const care=D.carePlan(s),cow=care.cow
   if(care.kind!=='cow'&&care.kind!=='done')return careCue(care,cue)
   if(cow&&s.cows.length>1&&s.day>3&&cow.lastCare>0&&s.day-cow.lastCare>3&&cow.lastFeed!==s.day)return cue('pathFair','[data-act="cow:'+cow.id+'"]')
   if(cow&&s.cows.length>1&&s.day>3&&s.day%2&&cow.lastFeed!==s.day)return cue('pathSecond','[data-act="cow:'+cow.id+'"]')
   if(cow)return cue(s.cows.length>1&&!D.milkInfo(s).why?'juniorHerd':'juniorSelect','[data-act="cow:'+cow.id+'"]')
   return cue(milkReady()?'juniorToVan':D.raw(s)?'juniorPlantVisit':'newFast')
  }
  if(view.id==='event'&&s.story?.chosen===null)return cue('event'+s.story.id,'[data-act="decide:0"]')
  if(view.id==='eveChoice')return cue('juniorStorySkip')
  if(view.id==='outing')return s.walk?.day===s.day?cue('juniorBack'):cue('juniorOuting')
  if(view.id==='finance')return cue('juniorBill')
  if(view.id==='buy'){
   const kind=view.kind||'feed',vendor=D.sellers.find(v=>v.id===view.vendor&&v.kinds.includes(kind))||D.sellers.find(v=>v.kinds.includes(kind))
   if(vendor&&!D.buyInfo(s,vendor.id,kind,view.n||1).why)return cue('juniorSupply')
  }
  if(view.id==='spot'&&D.stock(s,view.p??0)){
   const p=view.p??0,mark=view.markup??0
   if(!D.spotInfo(s,p,mark,view.release).why)return cue('juniorTrade')
   if(!D.spotInfo(s,p,-25,view.release).why)return cue('juniorPrice','[data-act="spotBid"]')
  }
  if(view.id==='tour'&&view.ids?.length&&!D.tourInfo(s,view.ids,view.route).why)return cue(view.confirm?'juniorTravel':'juniorCheck')
  if(view.id==='ride'&&view.job?.type==='order'){
   const j=view.job,done=D.now(s)>=j.end
   if(done)return cue(followingStop(j)?'juniorNextStop':'juniorReturn')
   if(s.today.minutes<839)return cue(view.hold?'juniorArrive':'juniorStore')
  }
  if(view.id==='factory'){
   const a=D.plan(s,view.p??0,view.n??1,!!view.select)
   if(a.why&&view.coopTip)return cue(view.coopTip)
   if(!a.why)return cue(view.p||a.max>1&&!s.buildings.works?'juniorMany':'juniorCrate','[data-act="produce"]')
  }
  if(view.id==='order'&&!simpleVisit()){
   const o=orderFor(view.orderId)
   if(o&&!D.delivery(s,o,view.mode,view.route).why)return cue(s.day>1&&!o.trial&&s.today.load[o.id]===undefined?'pathStartTrip':'juniorNext','[data-act^="ship:"]:not(:disabled)')
  }
  if(view.id==='build'&&view.key&&!D.buildInfo(s,view.key).why)return cue('juniorBuild','[data-act^="buildNow:"]:not(:disabled)')
  if(view.id==='surplus'&&!D.rawQuote(s).why)return cue('juniorExtra','[data-act^="sellMilk:"]')
  if(view.id==='result'){
   const kind=currentResult?.kind
   if(kind==='feed')return cue('juniorFed')
   if(kind==='milk')return cue(currentResult.next==='farm'?'pathSpeed':currentResult.companion?'juniorMilked':'juniorMilkWait')
   if(kind==='load'||kind==='drive')return cue('juniorRide')
  }
  if(view.id==='field'&&D.carePlan(s).shortage&&(s.today.cut||D.harvestInfo(s).why))return careCue(D.carePlan(s),cue)
  if(view.id==='field'&&!s.today.cut&&!D.harvestInfo(s).why)return cue('juniorGrass')
  if(view.id==='end'&&!D.missingOrders(s).length&&s.day>1&&s.story?.chosen!==null)return cue('juniorRest')
 }
 if(juniorDays()){
  switch(view.id){
   case 'shop':return cue('weekReserve','[data-act^="selectCow:"]')
   case 'field':return s.today.cut?cue('field'):cue('weekHarvest')
   case 'orders':return cue('orders','[data-act^="order:"]')
   case 'order':return cue('',bar)
   case 'factory':return cue(D.plan(s,view.p??0,view.n??1).why?'':'weekBoxes',bar)
   case 'planner':return cue('juniorPlan')
   case 'reviewPlan':return cue('juniorConfirm','[data-act="runPlan"]')
   case 'spot':return cue('weekSpot','')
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
   if(c.lastFeed!==s.day&&s.feed<D.breeds[c.breed].feed||c.lastFeed===s.day&&D.milkInfo(s,c.id).why)return careCue(D.carePlan(s),cue)
   if(c.lastCare!==s.day&&c.lastFeed!==s.day)return cue(D.junior(s)?'juniorPet':'newPat','.pet')
   if(c.lastFeed!==s.day)return cue('newBreakfast','[data-act^="mini:feed:"]:not(:disabled)')
   return cue('newMilk','[data-act^="mini:milk:"]:not(:disabled)')
  }
  case 'factory':if(!D.plan(s,view.p??0,view.n??1).why)return cue('newBottle','[data-act="produce"]');return
  case 'order':{
   const o=orderFor(view.orderId)
   if(o&&!view.expanded&&!D.delivery(s,o,view.mode,view.route).why)return cue(Object.hasOwn(s.today.load,o.id)?'juniorRide':'newShip','[data-act^="ship:"]:not(:disabled)')
   return
  }
  case 'end':if(s.total.ship)return cue('newNight');if(earlyExit())return cue('youngOrder');return
  case 'result':if(currentResult?.kind==='milk'&&currentResult.ending?.gold===6&&currentResult.goldLitres>0)return cue('handsGold');return cue('newFast')
 }
}
function markSheet(keep){
 cancelMapPrompt()
 $('#task').classList.remove('take-step')
 const id=view.id,isOpening=newVisit(),cue=pageCue()
 const showingIntro=id==='intro'
 const help=isOpening?(showingIntro&&view.replay?false:D.pointsOut(draft)):D.pointsOut(s)
 const target=cue?.where??(isOpening?({intro:'.bar .primary',setup:'.bar .primary',firstCow:'.bar .primary'})[id]:'')
 if(help&&target){
  const button=panel.querySelector(target)
  button?.classList.add('take-step')
  // On small phones the lesson must stay in view with its picture cards.
  if(button&&(id==='workshop'||id==='farm'||id==='orders')&&button.closest?.('.content')){
   const body=panel.querySelector('.content')
   const a=button.getBoundingClientRect(),b=body.getBoundingClientRect()
   if(a.bottom>b.bottom-6||a.top<b.top+6)body.scrollTop+=a.top-b.top-Math.max(7,(body.clientHeight-a.height)/2)
  }
 }
 const b=panel.querySelector('.head .voice-control')
 const key=b?.dataset.act?.split(':')[1]||openingVoice()
 if(view.fromStory){
  delete view.fromStory
  const voice='speak:'+key
  if(view.heardCue===voice+'/'+voiceRevision(voice))return
 }
 if(!key||!audioOn)return
 // On the mode picker, the parent can ask for both descriptions.
 // The first automatic greeting belongs to the child's actual choice.
 const auto=id==='styles'?false:showingIntro?view.listen:
  isOpening?draft?.narrate:D.narrates(s)&&!!s&&
   !['profile','about','slots','settings','manual','restore','textFarm','river','cherry'].includes(id)
 const token=id+'/'+key+(id==='workshop'?'/'+view.part:'')
 if(id==='mini'&&activity){
  if(activity.cues?.has(key))return
  ;(activity.cues??=new Set()).add(key)
 }
 // Repainting after a slider or a quantity change must not repeat speech.
 if(!auto||keep&&token===previousCue&&id!=='intro')return
 previousCue=token
 if(id==='riddle'&&view.listen&&!view.done){playPuzzle(true);return}
 // Let a fast player pass through a transient card without the beginning
 // of a new sentence. The speaker itself always works immediately.
 if(s&&D.young(s)&&['book','result','factory','order','cow','farm','parents','milkStory'].includes(id)){
  return afterStory(()=>autoRead(key),id==='book'||id==='milkStory'?270:490)
 }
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
  storyDoor('Pack')+link('fullDetails','Показать все расчеты'),
  mainBtn('produce',showPicture('pack','Наполнить ящик · '+rub(a.fee))),'Кооператив')
}
function firstTripPage(o,a,b){
 return sheet('Везем молоко','truck',
  pictureSum('ride',plural(o.q),'shop',b.name)+
  tip(Object.hasOwn(s.today.load,o.id)?'Все готово! Нажми "Отправить", чтобы машина поехала.':'Водитель может погрузить ящики сам. Хочешь помочь? За аккуратную погрузку получишь скидку.')+
  row('<b>Магазин заплатит</b>',flag(rub(a.value)))+
  row('Дорога',D.paths[a.route][0])+
  link('fullDetails','Выбрать дорогу или сесть за руль'),
  (!Object.hasOwn(s.today.load,o.id)?btn('mini:load:'+o.id,showPicture('pack','Погрузить')):'')+
  mainBtn('ship:'+o.id,showPicture('ride','Отправить')),'<span class="first-fare">Рейс '+rub(a.freight)+'</span>. Приедем к '+eta(a.end))
}
function firstEvening(a){
 if(earlyExit())return sheet('Успеем до вечера!','sun',
  tip('Магазин пока ждет молоко. Вернемся на карту? Я покажу, что делать дальше.')+
  pictureSum('pack','1 ящик','shop','Магазин')+link('fullDetails','Все же перейти к итогам'),mainBtn('close','На карту'))
 previewArt('opening')
 return sheet('Первая доставка!','trophy',
  '<div class="tale-frame tale-2 first-stamp" role="img" aria-label="Аня вручает первый ящик магазину"><div class="tale-art"></div><i></i><i></i><i></i><i></i>'+
  '<span>'+img('trophy','')+'</span></div>'+
  tip('Молоко в магазине! Завтра узнаем, кому оно еще нужно.')+storyDoor('Van')+
  discoveryDoor()+metrics(['Доставили',plural(s.today.sent)],['За день',signed(a.profit)],['В кассе',rub(a.cash)])+
  small('До конца седьмого дня соседи оплачивают половину содержания фермы. Сегодня с нас '+rub(a.overhead)+'.')+
  link('fullDetails','Как получилась эта сумма?'),
  btn('close','К карте')+mainBtn('tomorrow',showPicture('star','Начать день 2')))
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
 if(!D.junior(s)||!full&&!s.guide)return ''
 const stamps=D.discoveries(s),n=stamps.filter(Boolean).length
 const index=stamps.indexOf(0)
 if(!full&&index<0)return ''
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
  '<div class="weekly-tiles">'+row+'</div>'+info+storiesDoor()+small('Собирайте в любом порядке. Срока нет. Альбом всегда можно открыть через логотип фермы.'),
  btn('back','Назад')+next,'Наклейки · '+count+' из '+stamps.length)
}
