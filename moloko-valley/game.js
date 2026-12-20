// Browser controller. Only this layer connects player input and the simulation clock.
'use strict'
const pages={milkStory,milkStories,planPaused,receipt,sharedCare,clubPage,seasonGoals,repeatWeek,reassign,splitPage,labReceipt,difficulty:difficultyPage,changeMode,reloadNotice,excursion,fieldBook:pathBookPage,riddle:riddlePage,sampleOffer:pickupPage,discoveries:discoveryPage,kitchen:kitchenPage,power:powerPage,book,parents,stickers,styles,intro,tinyPick,cupPlan,tasting,roadmap,workshop,eveChoice,yard,surplus,neighborsPage,weekResult,tour,ride,cherry,buyers,showcase,reviewPlan,team,outing,showWinner,textFarm,lineView,about,river:riverPage,village,slots,confirmSlot,restore,setup,firstCow,legacy,shop,farm,cow:cowPage,skills,renameCow:renamePage,
 field,mill:millPage,upgrades,build:buildPage,factory,warehouse,lot:lotPage,lab:labPage,staff:staffPage,buy:supplies,
 orders,order:orderPage,logistics,garage,planner,market,competition,cup,spot,fair,contract:contractPage,negotiate,
 mini:miniPage,result:resultPage,weather:weatherPage,event:eventPage,end:endPage,morning,finance,loan,profile,journal,manual,settings,map:directory}
const clockBadge=$('#clock')
const siteActions=['farm','field','mill','factory','warehouse','orders','garage','lab']
function statusLabel(caption,detail){return caption+(/[.!?…]$/.test(caption)?' ':'. ')+detail}
function updateClock(){
 const c=D.climate(s),m=s.today.minutes
 const running=D.mapClock(s)&&!mapPeek
 const idle=!mapPeek&&s.speed&&!running&&m<839
 const status=journey?journey.paused?'План на паузе':'План идет':mapPeek?'Пауза':m>=839?'Вечер':running?'Время идет'+(s.speed===3?' ×3':''):idle?'Время стоит':'Пауза'
 const reason=idle&&!journey?' В первый день часы идут только во время работы или рейса.':''
 clockBadge.innerHTML=weatherIcon(c)+'<span><b>День '+s.day+' '+formatTime(m)+'</b>'+small(status)+'</span>'
 clockBadge.setAttribute('aria-label','День '+s.day+', '+formatTime(m)+'. '+status+'.'+reason+' '+c.name+', '+c.temp+'°C. Погода и скорость')
 const j=activeJobs()[0],el=$('#enroute')
 if(mapPeek){
  delete el.dataset.flight
  el.innerHTML=btn('newsBack',icon('back')+'<span><b>'+safe(mapPeek.title)+'</b>'+small(mapPeek.view.id==='receipt'?'К поставке':'К записи в дневнике')+'</span>','news-back')
  return
 }
 if(journey)return journeyControls(el)
 if(j){
  const percent=D.clamp(Math.floor((D.now(s)-j.start)*100/(j.end-j.start)),0,100)
  const time=j.end>=s.day*840?'Завтра':eta(j.end)
  if(el.dataset.flight!==j.id+':'+j.start){
   el.dataset.flight=j.id+':'+j.start
   const caption=j.type==='boxes'?j.qty+' ящ. на склад':!j.type?D.buildings[j.id].name:j.title
   el.innerHTML=btn(j.type==='make'?'seeLine:'+j.id:j.type?'seeRide:'+j.id:'logistics',img(j.pic,'')+'<span><b>'+safe(caption)+'</b>'+(j.end>=s.day*840?small(time):'')+track(percent)+'</span>','eta',false,statusLabel(caption,time))+btn('fast',j.end>=s.day*840?'К вечеру':'К '+time,'rush',false,'До следующего события. '+time)
  }
  el.querySelector('.track i').style.width=percent+'%'
 }else{delete el.dataset.flight;el.replaceChildren()}
}
function hud(){
 if(s.booklet){document.body.classList.toggle('reduce',reduced());return}
 const e=experience(),g=guideStep(),a=s.direction
 const count=a?(a.failed?'!':a.marks.length+'/'+D.courses[a.key].goal):e.level
 const label=a?(a.key==='north'?'Север':'Витрина')+' '+count:'Уровень '+e.level
 mapScreen.classList.toggle('reduce',reduced())
 mapScreen.classList.toggle('for-juniors',D.junior(s)&&s.guide)
 mapScreen.classList.toggle('guided-start',D.junior(s)&&s.day===1&&s.guide)
 document.body.classList.toggle('reduce',reduced())
 const item=(a,pic,label,title)=>btn(a,img(pic,'')+'<span>'+label+'</span>','stat',false,title)
 $('#stats').innerHTML=item('finance','coin',rub(s.cash),'Финансы, '+rub(s.cash))+item('warehouse','milk',num(D.raw(s))+' л','Молоко, '+D.raw(s)+' л')+
  item('field','hay',num(s.feed)+' кг','Корм, '+s.feed+' кг')+
  item(a?'seasonGoals':'profile',a?'trophy':'star','<span class="level" data-num="'+count+'">'+label+track(a?a.marks.length*100/D.courses[a.key].goal:e.progress)+'</span>',label+(a?'. Цели сезона':' и достижения'))
 updateClock()
 $('#dock').innerHTML=[['map','map','Карта'],['farm','cow','Ферма'],['factory','plant','Цех'],['orders','truck','Заказы'],['market','market','Рынок'],['upgrades','tools','Стройка']].map(([a,pic,label])=>
  btn(a,img(pic,'')+label+(a==='orders'&&s.orders.length?'<i class="badge">'+s.orders.length+'</i>':''),'dock-btn '+(a==='map'?'active':''))).join('')
 const advice=s.guide||s.story?.chosen===null||!!g.focus||!!(!g.training&&s.orders.some(o=>o.accepted&&o.until===s.day))
 const title=!advice?'День '+s.day:g.training?g.i===6?'Обучение пройдено':(g.i+1)+' из 6. '+['Коровник','Завтрак','Дойка','Розлив','Отправка','Доставка'][g.i]:s.story?.chosen===null?'Новости долины':g.focus||'Совет Ани'
 const actionTitle=advice?g.title:'Дневник фермы'
 if(!audioOn||!advice||$('#task').getAttribute('aria-label')!==statusLabel(actionTitle,title)){
  $('#task').classList.remove('silent-cue');$('#taskAudio').title='Послушать Аню'
  if(!GameAudio.reading())$('#mapVoice').hidden=true
 }
 $('#taskAudio').hidden=!advice
 $('#taskAudio').innerHTML=icon('sound')
 $('#task').dataset.act=advice?'guide':'journal'
 $('#task').innerHTML='<span class="portrait">'+img(advice?'guide':'journal','')+'</span><span class="mission">'+small(title)+'<strong>'+safe(actionTitle)+'</strong>'+
  (g.training?'<span class="steps">'+Array.from({length:6},(_,i)=>'<i class="'+(i<g.i?'done':i===g.i?'current':'')+'"></i>').join('')+'</span>':'')+'</span>'
 $('#task').setAttribute('aria-label',statusLabel(actionTitle,title))
 $('#speed').innerHTML=icon(s.speed?'pause':'play')
 $('#speed').setAttribute('aria-label',s.speed?'Пауза. Скорость ×'+s.speed:'Продолжить. Скорость ×'+(s.resumeSpeed||1))
 if(journey)journeyBadge()
 Valley.render(s,journey?'':advice?g.site:'')
 markMap(g)
}
function followTime(minutes,manual=false){
 if(!s)return
 const d=s.today.minutes,seq=s.seq,moment=D.nextAt(s),last=s.total.ship,completed=s.jobs[0],now=D.now(s)
 const arriving=completed?.type==='milk'&&completed.end<=now+minutes?s.jobs.filter(j=>j.type==='milk'&&j.end<=now+minutes):[]
 const ok=D.advance(s,minutes)
 if(!ok){if(manual)show('end');return}
 const changed=moment<=D.now(s)||s.seq!==seq,slot=D.climate(s).slot!==D.climate(s,d).slot
 if(changed||slot||manual||s.today.minutes===839){
  hud();persist()
  if(slot||changed)GameAudio.environment()
  const entry=s.journal[0]
  if(s.total.ship>last){
   sound('sell')
   const msg=!last?'Первая поставка! Магазин получил заказ.':entry?.text||'Доставлено!'
   if(!journey)toast(msg,'coin')
   if(!reduced()&&completed?.value)Valley.burst('orders',completed.lag?'Доставлено':'+'+rub(completed.value),'coin')
  }else if(!journey&&entry?.id>=seq){
   const milkOnly=arriving.length>1&&s.journal.filter(item=>item.id>=seq).length===arriving.length
   const message=milkOnly?'Получено '+arriving.reduce((sum,j)=>sum+j.qty,0)+' л. В танке '+D.raw(s)+' л.':entry.text
   toast(message,entry.pic);sound('tick')
  }else if(!journey&&completed?.type==='make'&&moment<=now+minutes)sound('tick')
  else if(s.today.minutes===839)toast('Вечер. Можно подвести итоги дня.','sun')
 }else{
  updateClock()
  if(reduced()&&Math.floor(d/5)!==Math.floor(s.today.minutes/5))Valley.paint(performance.now())
  if(Math.floor(d/30)!==Math.floor(s.today.minutes/30))persist()
 }
}
function advanceNext(){
 closePanel()
 const next=D.nextAt(s)
 if(!Number.isFinite(next))return
 if(next>=s.day*840)return show('end')
 followTime(Math.max(1,next-D.now(s)),true)
}
function tick(){
 if(s?.booklet)return
 if(journey)return journeyTick()
 if(s&&root.open&&!document.hidden&&lineClock())return lineStep()
 if(!D.mapClock(s)||root.open||document.hidden||mapPeek||Valley.arriving())return
 followTime(s.speed)
}
function update(changes,keep=true){Object.assign(view,changes);render(keep)}
const defaultProduct=()=>s.recipes.find(p=>D.stock(s,p))??0
function openGamePage(id,param,replace=false){
 const numId=Number(param),opt={}
 switch(id){
 case 'cow':case 'skills':case 'renameCow': opt.cowId=numId;break
 case 'receipt':case 'order':opt.orderId=numId;break
 case 'build':opt.key=param;break
 case 'lot':opt.lotId=numId; break
 case 'shop':Object.assign(opt,{breed:0,coat:0,name:D.nickname(s,s.nextCow),roll:0});break
 case 'tasting':opt.p=param!==undefined?numId:undefined;break
 case 'lab':opt.p=param!==undefined?numId:s.research?.p??learnOrder.find(i=>!s.recipes.includes(i))??0;break
 case 'competition':opt.p=param===undefined?0:numId;break
 case 'contract':
  opt.p=param!==undefined?numId:D.shift(s).goal==='cup'&&s.league?s.league.p:defaultProduct()
  break
 case 'market':case 'negotiate':case 'factory':case 'spot':case 'fair':
  opt.p=param!==undefined?numId:((id==='spot'||id==='fair')&&view.p!==undefined&&s.recipes.includes(view.p)?view.p:id==='factory'?s.orders[0]?.p??0:defaultProduct())
  opt.n=1;opt.markup=0;opt.release=false;break
 case 'buy':
  opt.kind=param||'feed';opt.n=1;opt.vendor=D.sellers.find(b=>b.kinds.includes(opt.kind)).id
  if(opt.kind==='raw'&&view.id==='factory'){
   const need=D.plan(s,view.p,view.n||1,view.select).litres-D.raw(s)-D.reserved(s,'raw')
   opt.n=Math.max(1,Math.min(D.supply(s,opt.vendor,'raw').max,Math.ceil(need/D.materials.raw.step)))
  }
  break
 case 'setup':case 'restore':case 'confirmSlot':opt.slot=numId;break
 }
 if(s&&siteActions.includes(id)&&!root.open)Valley.center(id)
 if(view.id===id&&['tasting','lab','market','competition','spot','fair','negotiate','buy','contract'].includes(id))return update({...opt,track:undefined},id!=='market')
 show(id,opt,replace)
}
function act(action){
 if(changingFarm)return
 let [id,a,b]=action.split(':'),k=Number(a)
 if(id==='newsBack')return finishPeek(true)
 if(mapPeek)finishPeek(false)
 if(id==='focusNews')return peekNews(a,b)
 if(journey){
  if(id==='togglePlan'||id==='speed'&&!root.open)return journey.paused?resumeJourney():pauseJourney()
  if(id==='finishPlan')return resumeJourney(true)
  if(id==='stopPlan'){
   if(view.id==='planPaused')closePanel()
   return clearJourney('План остановлен. Начатые дела сохранены.')
  }
  if(id==='replan'){
   const {buy,fromCup}=journey
   clearJourney();closePanel()
   return show(fromCup?'cupPlan':'planner',{allowBuy:buy})
  }
  if(id==='fast'&&!root.open)return journey.paused?resumeJourney():journeyTick(true)
  if(id==='runPlan'||id==='runCup')return show('planPaused',{stale:true})
  if(!['plus','minus','view','center'].includes(id))pauseJourney()
  if(id==='planPaused')return show('planPaused')
 }
 switch(id){
 case 'pinLevel':case 'checkpoint':case 'challenge':case 'moveMode':case 'returnPoint':case 'branch':case 'branchFile':
 case 'keepBoth':case 'reloadSlot':case 'openLatest':case 'retrySave':return continuityAction(id,a,b)
 case 'pathEvening':case 'sendPracticed':case 'pathsAlbum':case 'pathsExit':case 'pathSuggested':case 'pathOpen':case 'pathOutside':case 'pathReplay':
 case 'pathsCards':case 'pathsSeason':case 'pathsShow':case 'pathsTurn':
 case 'pathMusic':case 'playTune':case 'pathNote':case 'pathCount':
 case 'pathHear':case 'pathBegin':case 'pathReady':case 'pathArrive':case 'pathRoad':case 'pathPick':case 'pathHint':
  return pathAction(id,a,b)
 case 'serveGift':case 'giftPick':return giftAction(id,k)
 case 'riddle':case 'solve':case 'nextPuzzle':case 'hearPuzzle':case 'showClue':case 'finishPuzzle':return puzzleAction(id,a)
 case 'askAnya':return askAnya()
 case 'milkStories':if(D.young(s))return show('milkStories');return
 case 'story':
  if(!D.young(s)||!Object.hasOwn(momentList,a))return
  show('milkStory',{topic:a,friend:view.cowId??currentResult?.companion})
  if(a==='Moo'&&s.booklet)sound('moo',storyCow()?.id)
  return
 case 'tryStory':return tryStory(a)
 case 'againStory':return againStory()
 case 'storyFind':if(view.id==='milkStory'&&view.topic==='Moo'&&view.done&&canFindCow())return act('yardFind:'+storyCow().id);return
 case 'helpBook':if(view.id==='book')return helpBook();return
 case 'sceneKid':if(view.id==='book'&&s.booklet?.page===a)return bookTouch(a,D.littleChoice(s));return
 case 'touch':return bookTouch(a,b)
 case 'stickers':return openAlbum(k)
 case 'parents':if(s?.booklet)return show('parents',{},true);return
 case 'returnBook':return returnToBook()
 case 'pickMode':case 'introDone':case 'introVoice':case 'replayIntro':case 'slide':return introAction(id,a)
 case 'tinyCow':{
  if(view.id!=='tinyPick'||draft?.play!=='little'||![0,1,2].includes(k))return
  const animal=D.nickname({seed:draft.seed,cows:[]},1)
  return startOrConfirm(draft.slot,D.create(draft.seed,{...draft,cow:animal,breed:k,coat:k,name:'Дворик '+animal}))
 }
 case 'gotIt':
  if(view.id===a&&!s.tips.includes('help:'+a)){s.tips.push('help:'+a);persist();render(true)}
  return
 case 'close':closePanel();return
 case 'back':back();return
 case 'about':show('about');return
 case 'cherry':return show('cherry')
 case 'loadCherry':pendingFarm=ValleySaves.validate(CherryFarm());return show('slots',{replaceMode:'import'})
 case 'river':show('river');return
 case 'loadRiver':pendingFarm=ValleySaves.validate(RiverFarm());show('slots',{replaceMode:'import'});return
 case 'speakTask':return speakMission()
 case 'helloCow':return homeFriend()
 case 'speak':return speakAgain(a)
 case 'readDevice':return readDeviceOnce(a)
 case 'showVoiceText':return showVoiceText()
 case 'audio':
  audioOn=!audioOn;coverOverride=audioOn
  if(audioOn)GameAudio.unlock()
  GameAudio.environment();cover();return
 case 'newgame':{
  const i=a===undefined?vault.records.findIndex(t=>!t):k
  if(i<0)return show('slots',{replaceMode:'new'})
  return act((vault.records[i]?'confirmSlot:':'setup:')+i)
 }
 case 'slots':if(s)persist();show('slots');return
 case 'setup':{
  const seed=randSeed()
  draft={name:['Ромашково','Луговая','Тихий берег'][k],seed,roll:0,cow:D.nickname({seed,cows:[]},1),breed:0,coat:0,slot:k}
  return show('styles')
 }
 case 'renameRandom':{
  const shop=view.id==='shop',v=shop?view:draft
  const source=shop?s:{seed:v.seed,cows:[]},previous=$('#nickname').value
  let name=D.nickname(source,shop?s.nextCow:1,++v.roll)
  if(previous===name)name=D.nickname(source,shop?s.nextCow:1,++v.roll)
  v[shop?'name':'cow']=name;render(true);return
 }
 case 'startGoal':
  if(view.id==='setup'&&returnVisit()&&['','cream','delivery'].includes(a)){
   draft.name=D.clean($('#farmname').value)||draft.name
   draft.startGoal=a;draft.breed=a==='cream'?1:0
   return render(true)
  }
  return
 case 'expertBatch':return openExpertBatch()
 case 'tryGrid':return gridExample(k)
 case 'skipGrid':return gridExample(0)
 case 'firstBarn':
  if(view.id!=='setup')return
  draft.name=D.clean($('#farmname').value)||draft.name
  show('firstCow');return
 case 'choose':case 'coat':case 'selectCow':{
  const buying=view.id==='shop',target=buying?view:draft
  target[buying?'name':'cow']=$('#nickname').value
  if(id==='coat')target.coat=(target.coat+1)%4
  else target.breed=k
  if(!buying&&target.play==='junior')target.name=D.clean($('#farmname').value)||target.name
  render(true);return
 }
 case 'startFarm':{
  if(view.id!=='firstCow')return
  if(draft.play==='junior')draft.name=D.clean($('#farmname').value)||draft.name
  draft.cow=D.clean($('#nickname').value,18)||D.nickname({seed:draft.seed,cows:[]},1,draft.roll)
  const seed=draft.seed
  return startOrConfirm(draft.slot,D.create(seed,{...draft,build:true}))
 }
 case 'enter':if(k===currentSlot&&s)return closePanel();return switchSafely(()=>enterFarm(k))
 case 'textFarm':
  if(Number.isInteger(k)&&!portableFarm(k))return
  return show('textFarm',{slot:k})
 case 'copyText':return copyFarmText()
 case 'readText':return readFarmText()
 case 'download':downloadFarm(k);return
 case 'import':$('#importFarm').click();return
 case 'salvage':return downloadFarm(k,'raw')
 case 'oldfile':return downloadFarm(k,'original')
 case 'original':if(vault.originals[k]){pendingFarm=ValleySaves.validate(vault.originals[k]);show('restore',{slot:k})}return
 case 'backup':pendingFarm=vault.records[k]?.backup;if(pendingFarm)show('restore',{slot:k});return
 case 'apply':
  if(!pendingFarm||vault.blocked(k)||view.id!=='restore'||view.slot!==k)return
  return vault.records[k]?replaceFarm(k,pendingFarm,!!view.creating):switchSafely(()=>enterFarm(k,pendingFarm,true,!!view.creating))
 case 'confirmSlot':case 'restore':return openGamePage(id,a)
 }
 if(!s)return
 const p=view.p??0,n=view.n??1
 switch(id){
 case 'home':return switchSafely(leaveFarm)
 case 'cupRoute':if(view.id==='cupPlan')return update({pick:k});return
 case 'watchCup':{
  if(!s.league||view.id!=='cupPlan')return
  const active=playingCup()
  s.tips=s.tips.filter(t=>!t.startsWith('raceweek:'))
  if(!active)s.tips.push('raceweek:'+s.league.start)
  persist();hud();return update({})
 }
 case 'sellCup':return runCup()
 case 'shopSelect':return update({storeId:k})
 case 'shelfSelect':return update({storeId:k})
 case 'shelfTier':return update({tier:k})
 case 'shelfPitch':return update({pitch:k})
 case 'showcase':
  if(s.league){s.tips=[...s.tips.filter(t=>!String(t).startsWith('shelf:')),'shelf:'+s.league.start];persist();hud()}
  return show('showcase',{storeId:D.shelfStores(s)[0],tier:0,pitch:1})
 case 'buyers':return show('buyers',{storeId:Number.isInteger(k)?k:undefined})
 case 'askShelf':return update({confirmShelf:true},false)
 case 'shelfBack':return update({confirmShelf:false},false)
 case 'confirmShelf':{
  if(view.id!=='showcase'||!view.confirmShelf)return
  if(D.bookShelf(s,view.storeId,view.tier,view.pitch)){sound('new');hud();persist();return update({confirmShelf:false},false)}
  return refresh('Проверьте условия заявки.')
 }
 case 'salesDays':return update({span:k})
 case 'salesAll':return update({all:!!k})
 case 'village':
  if(Number.isInteger(k)){
   s.tips=[...s.tips.filter(t=>!t.startsWith('project:')),'project:'+s.day];persist();hud()
  }
  return show('village',{districtId:Number.isInteger(k)?k:undefined})
 case 'district':return update({districtId:k})
 case 'invest':if(D.invest(s,k)){sound('new');refresh('Первый шаг сделан.','trophy')}return
 case 'weekResult':return show('weekResult',{index:k})
 case 'shopTour':{
  if(view.id!=='spot')return
  const trip=D.bestTour(s,[k,Number(b)])
  if(trip)return show('tour',{ids:trip.ids,route:trip.route})
  return
 }
 case 'tour':return newTour()
 case 'tourPin':return tourPick(k,true)
 case 'tourPick':return tourPick(k)
 case 'tourClear':return update({ids:[]},false)
 case 'tourFlip':return update({ids:view.ids.slice().reverse()})
 case 'tourUp':{
  const ids=view.ids.slice()
  if(!ids[k]||k<1)return
  const prior=ids[k-1]
  ids[k-1]=ids[k];ids[k]=prior
  return update({ids})
 }
 case 'tourRoad':return update({route:a})
 case 'tourHint':{
  const best=D.bestTour(s,view.ids,view.route)
  if(best)return update({ids:best.ids},false)
  return
 }
 case 'tourReview':case 'tourEdit':return update({confirm:id==='tourReview'},false)
 case 'loadTour':if(view.id==='tour'&&!view.confirm&&D.adult(s)&&D.loadingTask(s,view.ids,view.route))return beginRound('load',view.ids[0]);return
 case 'tourGo':return sendTour()
 case 'seeRide':{
  const job=s.jobs.find(j=>j.id===k&&j.type!=='make'&&j.start<=D.now(s))
  if(job)return show('ride',{job,hold:s.speed===0})
  return show('logistics')
 }
 case 'seeLine':{
  const job=currentLine()
  if(job?.id===k)return show('lineView',{job,hold:s.speed===0})
  return show('logistics')
 }
 case 'pauseLine':return update({hold:!view.hold})
 case 'finishLine':return lineStep(true)
 case 'watch':closePanel();Valley.watchJob(Number.isInteger(k)?k:a);return
 case 'centerMap':closePanel();Valley.reset();return
 case 'centerSite':closePanel();Valley.center(a,true);return
 case 'outing':return show('outing',{cowId:k,place:0})
 case 'outingCow':return update({cowId:k})
 case 'place':return update({place:k})
 case 'stroll':if(D.stroll(s,view.cowId,view.place)){sound('moo',view.cowId);persist();hud();update({finished:true},false)}return
 case 'focusProject':closePanel();Valley.focusProject(k);return
 case 'yardFind':locatedCow=k;return show('yard')
 case 'focusCow':locatedCow=k;closePanel();Valley.focusCow(k);return
 case 'view':mapScreen.classList.toggle('scenic');return
 case 'whole':Valley.whole();return
 case 'center':Valley.reset();return
 case 'plus':case 'minus':Valley.adjust(id==='plus'?1.32:1/1.32);return
 case 'speed':
  if(!D.speed(s,a===undefined?undefined:k))return
  refresh(s.speed?(D.mapClock(s)?'Скорость ×'+s.speed:s.today.minutes>=839?'Продолжим утром':'Часы пойдут, когда начнется работа.'):'Время на паузе','sun');GameAudio.environment();return
 case 'skip':{
  const next=D.skipPreview(s,k)
  if(!next||view.id!=='weather')return
  if((next.risk.length||next.missedShow)&&view.until!==k)return update({until:k})
  closePanel();followTime(k-s.today.minutes,true);return
 }
 case 'peekNext':if(smallJob?.id===k)return act('guide');return
 case 'fast':advanceNext();return
 case 'guide':{
  const g=guideStep()
  dismissSuggestion(g)
  if(g.early)s.tips.push('start:'+s.day)
  if(g.askWeek)s.tips=[...s.tips.filter(t=>!t.startsWith('week:')),'week:'+s.league.start]
  const visit=g.action.startsWith('lab:')?'study':g.action==='finance'?'reserve':g.action==='surplus'?'spare':''
  if(visit)s.tips=[...s.tips.filter(t=>!t.startsWith(visit+':')),visit+':'+s.day]
  if(g.action==='shop'&&!s.tips.includes('shop'))s.tips.push('shop')
  if(g.action==='build:works'&&!s.tips.includes('plant'))s.tips.push('plant')
  if(g.action==='build:lab'&&!s.tips.includes('lab'))s.tips.push('lab')
  if(g.action==='planner'||g.action==='buyPlan')s.tips=[...s.tips.filter(t=>!String(t).startsWith('plan:')),'plan:'+s.day]
  closePanel();hud();persist()
  if(g.site)Valley.center(g.site)
  return act(g.action)
 }
 case 'discoveries':if(D.junior(s))return show('discoveries',{index:Number.isInteger(k)?k:null});return
 case 'stamp':
  if(view.id==='discoveries'&&discoveryTopics[k]){
   sound('page');return update({index:k})
  }
  return
 case 'fullDetails':return update({full:!view.full},false)
 case 'toggle':
  if(a==='narrate'||a==='spotlight'){
   s[a]=!(a==='narrate'?D.narrates(s):D.pointsOut(s))
   if(a==='narrate'&&!s[a]){stopCompanion();GameAudio.stopVoice()}
  }else if(a==='motion'){s.reduce=!reduced();s.animationChoice=true}
  else if(['guide','ambient','sound'].includes(a))s[a]=!s[a]
  audioOn=s.sound;ambienceOn=s.ambient
  if(audioOn)GameAudio.unlock()
  GameAudio.environment();refresh();return
 case 'rename':{
  const c=D.cow(s,view.cowId),val=D.clean($('#newName').value,c?18:28)
  if(!val)return toast('Укажите имя.','journal')
  ;(c||s).name=val
  persist();hud();return back()
 }
 case 'favorite':
  if(view.id==='cow'&&view.cowId===k&&/^[0-4]$/.test(b)&&D.setFavorite(s,k,Number(b)))refresh()
  return
 case 'pet':return careFor(k,true)
 case 'nuzzle':
  if(view.id==='cow'&&view.cowId===k&&D.cow(s,k)?.lastCare===s.day){
   Encounter.nuzzle(k)
   sound('moo',k)
  }
  return
 case 'rest':if(D.rest(s,k))refresh('Корова отдохнула.','cow');return
 case 'point':if(D.skill(s,k,Number(b)))refresh('Навык улучшен.','star');return
 case 'tidy':if(D.tidy(s,k)){sound('success');refresh(s.today.tidy.length===3?'Во дворе чисто!':'Убрали!','hay')}return
 case 'rawQty':return update({n:k})
 case 'sellMilk':return executeSpend('sellRaw',null,k)
 case 'releaseOnce':return releaseOnce()
 case 'splitPage':return show('splitPage',{p,select:!!view.select,other:s.recipes.find(k=>k!==p)})
 case 'otherProduct':if(k!==p&&s.recipes.includes(k))return update({other:k});return
 case 'makeBoth':if(view.id==='splitPage')return executeSpend('mixedBatch',p,1,!!view.select);return
 case 'askMove':return update({confirm:true})
 case 'cancelMove':if(s.movingCow){delete s.movingCow;if(s.visit?.type==='cow')s.visit.taken=false;view.confirm=false;refresh('Переезд отменен.','cow')}return
 case 'visitYes':
  if(s.visit?.type==='cow'&&!view.confirm)return
  return executeSpend('acceptVisit')
 case 'bringHome':return show('neighborsPage',{cowId:k})
 case 'buyBack':return success(D.buyBack(s,k),'Снова дома!','cow','farm','+1')
 case 'purchase':{
  const name=D.clean($('#nickname').value,18)||D.nickname(s,s.nextCow)
  if(success(D.purchase(s,view.breed,name,view.coat),name+' в стаде!','cow','farm','+1'))Valley.focusCow(s.cows.at(-1).id)
  return
 }
 case 'letterHint':case 'letterPick':case 'letterWhy':case 'sampleOffer':case 'sampleSend':case 'kitchen':case 'mixPart':case 'toggleSeries':case 'benchStep':case 'sampleEdit':case 'sampleReview':case 'sampleSave':case 'sampleFund':
  return kitchenAction(id,a,b)
 case 'workshop':return workshopStart(Number.isInteger(k)?k:p)
 case 'curd':return workshopStart(7,true)
 case 'watchTasting':
  if(view.id!=='tasting'||!s.buildings.lab)return
  if(s.tips.includes('tasteQuest'))s.tips=s.tips.filter(k=>k!=='tasteQuest')
  else s.tips.push('tasteQuest')
  persist();hud();return update({})
 case 'inviteTasting':{
  if(view.id!=='tasting'||viewSample()!==k)return
  if(!D.inviteTasting(s,k))return toast(D.tastingInfo(s,k).why||'Проверьте заявку.','journal',true)
  const o=s.orders[0]
  persist();hud();show('order',{orderId:o.id},true)
  return
 }
 case 'approveStudy':if(view.id==='labReceipt')return confirmStudy(view);return
 case 'labDrill':case 'drillCheck':case 'labAgain':case 'labClue':case 'labSkip':case 'labFree':case 'labPart':case 'labPick':case 'labStep':case 'tasteTest':case 'retryTaste':case 'fundLab':return workshopAction(id,k,b)
 case 'plantVendor':
  if(view.id==='factory'&&pr(view.p??0).needs.includes(b)&&D.sellers[k]?.kinds.includes(b))return show('buy',{kind:b,vendor:k,n:1})
  return
 case 'mini':case 'easy':return beginRound(a,b===undefined?undefined:Number(b),id==='easy')
 case 'confirmTrip':{
  const go=currentResult?.go
  if(view.id!=='result'||!go||!orderFor(go.orderId))return
  currentResult=null
  Object.assign(view,{mode:go.mode,route:go.route})
  return act('ship:'+go.orderId)
 }
 case 'practiceBreakfast':return practiceBreakfast()
 case 'resultNext':return resultNext()
 case 'careChoice':
  if(D.cow(s,k)&&D.configure(s,'care',D.shift(s).care===k?0:k))refresh()
  return
 case 'herdMilk':{
  const q=D.herdHelp(s).qty
  return success(D.helpMilk(s),D.adult(s)?milkProgress():'Молоковоз везет '+q+' л на завод.','milk','farm','+'+q+' л')
 }
 case 'buildNow':
  if(success(D.build(s,a),'Бригада начала работу.','tools')){Valley.center(atSite[a],true);sound('wood')}
  return
 case 'dryHay':{
  const info=D.dryHayInfo(s)
  return success(D.harvest(s,0,true),'Сено сохнет. Привезем через '+info.time+' мин. Качество '+info.quality+' из 100.','hay','field','+'+s.today.harvested+' кг')
 }
 case 'power':case 'tariff':case 'gridTime':case 'gridSelect':case 'gridOffer':case 'waitGrid':case 'saveGrid':return powerAction(id,a)
 case 'harvest':{
  const a=D.harvestInfo(s)
  return success(D.harvest(s),a.today?'Трактор везет сено в коровник.':'Сено с поля привезут завтра.','hay','field','+'+s.today.harvested+' кг')
 }
 case 'less':case 'more':case 'max':return changeQuantity(id==='max'?k:Math.max(1,n+(id==='less'?-1:1)))
 case 'makeChoice':if(s.recipes.includes(k))return update({p:k,n:1,select:false,forOrder:orderFor(view.forOrder)?.p===k?view.forOrder:undefined,fromStudy:undefined},false);return
 case 'premium':case 'ordinary':return update({select:id==='premium'})
 case 'tech':return update({track:k})
 case 'launch':{
  const r=s.research
  if(r&&D.launch(s)){persist();hud();sound('new');show('factory',{p:r.p,n:1,fromStudy:r.sample===undefined?null:r.p,select:r.sample===1},true);toast('Рецепт открыт. Можно выпустить ящик.','p'+r.p)}
  return
 }
 case 'produce':return executeSpend('produce',p,n,!!view.select)
 case 'askDiscard':case 'cancelDiscard':return update({confirm:id==='askDiscard'})
 case 'discard':if(view.id!=='lot'||!view.confirm||view.lotId!==k)return;return success(D.discard(s,k),'Партия списана.','case')
 case 'reviewPlan':return show('reviewPlan',{buy:!!k,only:Number(b)||0,fromCup:view.id==='cupPlan'})
 case 'pace':if(view.id==='reviewPlan'||view.id==='cupPlan')return update({instant:!!k});return
 case 'runPlan':return startJourney()
 case 'nextMove':return nextMove(!!k,Number(b)||0)
 case 'orderRoute':return show('order',{orderId:k,route:b})
 case 'batch':return show('factory',{p:k,n:Number(b)})
 case 'buyPlan':return show('planner',{allowBuy:true})
 case 'careDecision':return careDecision(a)
 case 'dinner':return quickFeed()
 case 'prepTomorrow':case 'buyTomorrow':return tomorrowAction(id==='buyTomorrow')
 case 'nextClub':case 'selectClub':case 'clubCall':case 'callProduct':case 'callRegular':case 'clubBack':return clubAction(id,a)
 case 'festivalEnter':case 'festivalOrder':case 'festivalChoose':case 'pickBonus':case 'claimInvite':case 'chooseCourse':case 'startRematch':case 'saveRematch':return goalsAction(id,a,b)
 case 'weekGoal':
  if(Routes.chooseGoal(s,a)){persist();hud();if(view.id==='planner')return update({});return show('planner')}
  return
 case 'shift':return roleSettings(a,b)
 case 'holdShift':{
  const paused=!D.shift(s).pause
  if(D.configure(s,'pause',paused))refresh(paused?'Смена на паузе.':'Помощники продолжат работу.','journal')
  return
 }
 case 'runShift':D.auto(s);persist();hud();closePanel();toast(D.shiftReason(s),'journal');return
 case 'staffing':
  if(D.employ(s,k)){D.auto(s);refresh(s.staff[k]?s.today.minutes>=795?'Выйдет завтра в 08:00.':'Смена началась.':'Смена закончена.','journal')}return
 case 'feedLimit':{
  if(s.staff[3])s.budget=Math.max(s.budget,D.feedBudget(s).budget)
  refresh('Лимит на корм '+rub(s.budget),'hay');return
 }
 case 'budget':s.budget=D.clamp(s.budget+k,0,20000);refresh();return
 case 'vendor':return update({vendor:k,n:Math.max(1,Math.min(n,D.supply(s,k,view.kind).max))})
 case 'purchaseSupply':{
  const m=D.materials[view.kind],q=D.buyInfo(s,view.vendor,view.kind,n)
  if(historyStack.at(-1)?.id==='factory'&&!q.why&&D.buy(s,view.vendor,view.kind,n)){
   const ticket=historyStack.at(-1)?.forOrder&&view.kind==='raw'
   hud();persist();back()
   if(!ticket)toast(m.name+'. Оплачено '+rub(q.cost)+'. '+(q.day===s.day?'Машина в пути.':'Поставка на '+q.day+'-й день.'),m.pic)
   return
  }
  return success(D.buy(s,view.vendor,view.kind,n),m.name+', '+q.qty+' '+m.unit+(q.day===s.day?' в пути':' привезут в день '+q.day),m.pic)
 }
 case 'mode':case 'route':{
  const a0=D.delivery(s,orderFor(view.orderId),view.mode,view.route)
  return update({mode:a0.mode,route:a0.route,[id]:a,expanded:true})
 }
 case 'bestTrip':return update({mode:undefined,route:undefined,expanded:true})
 case 'freeStock':return update({n:1,release:!view.release})
 case 'followOrder':
  if(!orderFor(k))return
  if(s.focusOrder===k)delete s.focusOrder
  else s.focusOrder=k
  persist();hud();closePanel();toast(s.focusOrder?'Следующий шаг виден внизу карты.':'Отметка снята. Условия заказа не изменились.','truck')
  return
 case 'accept':
  if(view.id==='order'&&view.orderId===k&&D.canHold(s,orderFor(k))&&D.accept(s,k))refresh('Заказ закреплен.','list')
  return
 case 'ship':{
  const o=orderFor(k),info=D.delivery(s,o,view.mode,view.route)
  if(success(D.ship(s,k,info.mode,info.route),'Машина прибудет в '+eta(info.end),'truck')){Valley.watchJob(s.jobs.find(j=>j.order?.id===k)?.id);sound('drive')}
  return
 }
 case 'cookFor':{
  const o=orderFor(k)
  if(!o)return show('orders')
  const short=D.need(s,o)
  if(!short)return D.cover(s,o).at?act('watch:'+D.cover(s,o).job.id):show('order',{orderId:k})
  if(D.raw(s)<pr(o.p).raw&&s.day===1&&D.unmilked(s).length)return act('cow:'+D.unmilked(s)[0].id)
  const n=Math.min(short,D.plan(s,o.p,short).max||short)
  const q=D.plan(s,o.p,n),gold=o.trial&&collectingTastes()&&q.quality<92&&q.quality>=85&&!D.plan(s,o.p,n,true).why
  return show('factory',{p:o.p,n,forOrder:k,select:!!gold||q.quality<D.standard(o)})
 }
 case 'sign':if(D.sign(s,p)){refresh('Договор подписан!','journal');sound('success')}return
 case 'hotelOffer':
  if(D.openBreakfast(s)){
   persist();hud();return show('order',{orderId:s.breakfastLetter.id})
  }
  return update({})
 case 'compareShift':if(view.id==='planner')return update({compareShift:!view.compareShift});return
 case 'applyShift':
  if(view.id==='planner'&&view.compareShift&&Routes.objective(s)===a&&D.configure(s,'goal',a)){
   persist();hud();return update({allowBuy:!!b||view.allowBuy,compareShift:false},false)
  }
  return
 case 'keepMark':
  if(!routePlan(false).club?.today)return
  if(view.id==='reviewPlan')return update({buy:false},false)
  if(view.id==='planner')return update({allowBuy:false},false)
  return
 case 'allow':return update({allowBuy:!!k})
 case 'priceMark':return changePrice(k)
 case 'spotBid':{
  if(view.id!=='spot')return
  for(let m=(view.markup??0)-1;m>=-25;m--)if(!D.spotInfo(s,view.p??0,m,view.release).why)return update({markup:m})
  return
 }
 case 'sellSpot':return success(D.spot(s,p,view.markup||0,view.release),'Оптовики забирают товар.','truck')
 case 'stall':return success(D.fair(s,p,n,view.release),'Ярмарка открыта.','market')
 case 'payPart':if(D.credit(s,true,1000))refresh('Платеж внесен.','coin');return
 case 'borrow':case 'pay':if(D.credit(s,id==='pay'))refresh(id==='pay'?'Платеж внесен.':'Деньги в кассе.','coin');return
 case 'decide':if(D.decide(s,k)){D.note(s,D.events[s.story.id].name+', '+(k?D.events[s.story.id].choice:'Без участия'),'journal')
  if(s.showAward?.day===s.day){persist();hud();sound('success');return show('showWinner',{},true)}
  success(true,'Решение принято.','journal')}return
 case 'skipDecision':case 'tomorrow':
  if(s.story?.chosen===null&&(id!=='skipDecision'||view.id!=='eveChoice'))return show('eveChoice')
  journey=null;persist();D.closeDay(s);persist();closePanel();hud();Valley.reset();sound('new');GameAudio.environment();show('morning');return
 default:
  if(Object.hasOwn(pages,id))openGamePage(id,a)
 }
}

document.addEventListener('click',e=>{
 const button=e.target.closest?.('button[data-act]')
 if(!button||button.disabled||e.defaultPrevented)return
 if(e.detail&&button===quantityHold.ignore){quantityHold.ignore=null;return}
 GameAudio.unlock()
 const key=button.dataset.act.split(':')[0]
 if(!['audio','speak','speakTask','readDevice','showVoiceText','helloCow','touch','sceneKid','helpBook','askAnya','pathPick','pathCount','playTune','pathNote','pathHint','pathHear','pathBegin','pathOpen','pathRoad','pathArrive','riddle','solve','hearPuzzle','nextPuzzle','slide','pickMode','mixPart','stickers','toggleSeries','sampleSave','sampleFund'].includes(key))sound('click')
 act(button.dataset.act==='build'&&button.dataset.building?'build:'+button.dataset.building:button.dataset.act)
})
root.addEventListener('cancel',e=>{e.preventDefault();closePanel()})
root.addEventListener('click',e=>{if(e.target===root)closePanel()})
root.addEventListener('change',e=>{if(e.target.dataset?.volume)persist();if(e.target.id==='rawVolume')update({n:+e.target.value})})
function limitField(e){
 const field=e.target,len=Number(field.dataset?.nameLimit)
 if(e.isComposing||![18,28].includes(len))return
 const value=D.nameLimit(field.value,len)
 if(field.value!==value)field.value=value
}
root.addEventListener('compositionend',limitField)
root.addEventListener('input',e=>{
 limitField(e)
 if(e.target.id==='lookHour')return exploreHour(e.target)
 const control=e.target.dataset?.volume
 if(control&&Object.hasOwn(GameAudio.presets,control)&&s){
  const value=D.clamp(Number(e.target.value),0,100)
  s.mix={...s.mix,[control]:value};e.target.nextElementSibling.textContent=value+'%'
  if(control==='voice')syncVoiceControls()
  GameAudio.environment();return
 }
 if(e.target.id!=='markup')return
 changePrice(Number(e.target.value))
})
function changePrice(markup){
 if(view.id!=='spot'||!Number.isInteger(markup)||Math.abs(markup)>25||!$('#markup'))return
 const p=view.p??0,a=D.spotInfo(s,p,markup,view.release)
 $('#markup').value=markup
 const marker=$('#priceMarker')
 if(marker){marker.setAttribute('x1',priceX(markup));marker.setAttribute('x2',priceX(markup))}
 $('#markup').setAttribute('aria-valuetext',plusPct(markup/100)+', '+plural(a.n)+', '+signed(a.net))
 view.markup=markup
 const coach=$('.coach .sale-hint')
 if(coach)coach.textContent=saleHint(p,markup)
 $('#markupText').textContent=plusPct(markup/100)
 $('#estimate').innerHTML=spotEstimate(p,markup)
 const warning=view.release&&panel.querySelector('[data-reserve-warning]')
 if(warning)warning.innerHTML=riskText(D.previewUse(s,'spot',[p,markup,true])?.risks||[])
 const button=panel.querySelector('[data-act=sellSpot]')
 if(button){
  button.disabled=!!a.why
  button.innerHTML=kidAction('coin','Продать за '+rub(a.value))
  if(D.junior(s)&&s.guide)syncMarketHint(a,button)
 }
}
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
 if(root.open){
  if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type==='text'){
   const button=panel.querySelector('.bar .primary')
   if(button&&!button.disabled){e.preventDefault();button.click()}
  }
  return
 }
 if(!s||s.booklet)return
 if(e.key==='Escape'&&journey&&!root.open)return pauseJourney()
 if(e.key==='Escape')mapScreen.classList.remove('scenic')
 if(e.key==='+'||e.key==='=')act('plus')
 if(e.key==='-')act('minus')
 if(e.key==='0')act('center')
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();act('speed')}
})
function saveBeforeLeaving(){
 if(!s||currentSlot<0)return
 persist()
 vault.shelter(currentSlot)
}
window.addEventListener('pagehide',()=>{stopCompanion();GameAudio.stopVoice();saveBeforeLeaving()})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){stopCompanion();GameAudio.stopVoice();saveBeforeLeaving()}
 GameAudio.environment()
})
mediaMotion.addEventListener?.('change',()=>{if(s)hud();else butterflies()})
$('#gear').innerHTML=icon('settings')
for(const name of ['plus','minus','center'])$('[data-act='+name+']').innerHTML=icon(name)
$('.endturn').innerHTML=icon('night')+' Завершить день'
butterflies()
if(!tryAdventures())vault.open().then(()=>{
 const last=vault.records[newest()]?.state
 if(last){audioOn=last.sound;ambienceOn=last.ambient}
 cover()
},()=>{storeWarning='Хранилище недоступно. Пользуйтесь файлами сохранений.';cover()})
setInterval(tick,400)
