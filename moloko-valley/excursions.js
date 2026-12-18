// The excursion has no real-time deadline. A child can listen, go back or
// repeat. Only a deliberate answer in DairyTrails can finish a card.
let pathTimer=0,echoFrame=0,pathLock=false,echoSerial=0
const playingPath=()=>view.id==='excursion'&&s?.pathsBook?.run
// A shareable entrance for families who want to try the picture games.
// No real slot (or even the regular demo vault) is opened on this route.
const samplerAge=demo?new URLSearchParams(location.search).get('adventures'):null
const inSampler=()=>currentSlot===-1&&!!s&&(samplerAge==='3'||samplerAge==='7')
function tryAdventures(){
 if(!['3','7'].includes(samplerAge))return false
 const play=samplerAge==='3'?'little':'junior'
 s=D.create(randSeed(),{play,sound:true,guide:true,narrate:true})
 document.body.classList.toggle('reduce',reduced())
 home.hidden=true
 cancelAnimationFrame(breeze)
 show('fieldBook')
 return true
}
function pathHeader(title,key,tag){
 return '<div class="head">'+btn('pathsExit',icon('back'),'plain',false,'Назад')+
  '<div class="flex"><h1 id="title">'+title+'</h1>'+small(tag)+'</div>'+
  btn('speak:'+key,icon('sound'),'voice-control',false,'Послушать Аню')+
  (view.id==='excursion'?btn('pathsAlbum',img('journal',''),'plain paths-tiny-book',false,'Все приключения'):
   btn('pathsExit',icon('close'),'plain',false,'Закрыть'))+'</div>'
}
function reunionDoor(){
 const i=D.reunion(s)
 if(i===null)return ''
 const skilled=D.pathAlbum(s).skill[i]>=2
 return pathSideDoor(i,'free',D.pathNames[i],skilled?'Попробуй задание посложнее':'Помоги другу еще раз')
}
function pathLetter(s,detail=false){
 if(!D.young(s)||!detail&&s.day<2)return ''
 const done=s.pathsBook?.lastDay===s.day,i=D.pathToday(s)
 const talk=done?'Играть еще':'Письмо дня'
 return btn(done?'pathsAlbum':'pathOpen:'+i+':morning',
  pathPortrait(i)+'<span><b>'+D.pathNames[i]+'</b>'+small(done?'Открытка в альбоме':pathFriends[i]+' · '+talk)+'</span>'+
   (done?img('journal','paper'):pathToy('mail')),'today-letter'+(done?' done':''))+(detail?'':reunionDoor())
}
function pathSideDoor(i,origin,title,detail){
 return btn('pathOpen:'+i+':'+origin,pathPortrait(i)+'<span><b>'+title+'</b>'+small(detail)+'</span>'+icon('play'),'today-letter side-letter')
}
function pathAlbumDoor(){
 if(!D.young(s))return ''
 const n=D.pathAlbum(s).visits.filter(Boolean).length
 return btn('pathsAlbum',img('journal','paper')+'<span>Встречи с друзьями</span><b>'+n+' / '+D.pathNames.length+'</b>','paths-door')
}
function pathChoiceName(i){
 return ['Провести корову','Помочь с цветами','Сыграть мелодию','Накормить стадо','Разобрать урожай','Продолжить узор',
  'Собраться на улицу','Запомнить предметы','Составить рецепт','Узнать тень','Сравнить корзинки','Заготовить сено','Развезти ящики'][i]
}
function albumInvitation(){
 const g=D.albumGoal(s)
 if(g.next===undefined)return small('Все 13 открыток за сезон у тебя! Всего собрано '+g.total+' из 52. Следующие открытки появятся в новом сезоне.')
 const tag=g.circle?'Круг друзей № '+g.round+'. Навести всех друзей еще раз. Встречи '+g.count+' из 13.':
   D.seasons[g.season]+'. Собрано '+g.count+' из 13. За эту игру получишь новую открытку.'
 return btn('pathSuggested',pathPortrait(g.next)+'<span><b>'+D.pathNames[g.next]+'</b>'+small(tag)+'</span>'+icon('play'),'today-letter side-letter')
}
function pathBookPage(){
 if(view.band)return songRoom()
 if(view.cardIndex!==undefined)return archivedPath()
 if(view.gallery)return postcards()
 const a=D.pathAlbum(s),n=a.visits.filter(Boolean).length
 let deck=D.pathNames.map((title,i)=>{
  const seen=a.visits[i],season=D.seasonFor(s.day)
  const current=!!(a.seasons[i]&(1<<season))
  return btn('pathOpen:'+i+':free',pathPortrait(i)+'<span>'+title+'</span>'+
   (seen?'<b class="friend-check">'+icon('check')+'</b>':'')+
   (current?'<i class="card-corner"></i>':''),'path-friend'+(seen?' known':''),false,pathChoiceName(i))
 })
 const courier=deck.pop()
 const say=n===0?'pathFree':'pathAlbum'
 const preview=inSampler()
 return pathHeader('Приключения'+(preview?' '+samplerAge+'+':''),say,preview?'Проба без сохранения':'Знакомые друзья. '+n+' из '+D.pathNames.length)+
 '<div class="content path-collection">'+(preview||!n?'':albumInvitation())+
 '<div class="paths-driving">'+courier+'<div class="paths-intro"><h2>Дороги долины</h2><p>Загрузи ящики и найди лавки по вывескам.</p>'+
 '<div class="way-stars">'+['Сад','Мост','Город'].map((k,i)=>'<span class="'+(a.roads[i]?'seen':'')+'">'+(a.roads[i]?icon('check'):'')+k+'</span>').join('')+'</div></div></div>'+
 '<div class="path-grid">'+deck.join('')+'</div>'+songDoor()+
 small(preview?'Можно попробовать любую игру. Здесь открытки и музыка останутся до обновления страницы. На своей ферме можно сохранить все приключения.':'Можно играть в любом порядке. Открытки остаются у тебя, даже если нужна подсказка.')+'</div>'+
 '<div class="bar path-nav">'+(n?btn('pathsCards',img('journal','')+'Открытки','quiet path-hint'):'')+mainBtn('pathsExit',sticker('stroke')+(preview?' На ферму':' К игре'))+'</div>'
}
function storyIntro(p,r){
 if(r.origin==='order')return 'pathPractice'
 if(!r.visit)return ''
 if(p.id===9&&p.weather.night>.3)return 'pathNoLight'
 if(p.id===10)return 'pathPond'
 if(p.id===5&&p.weather.season===2)return 'pathRibbons'
 if(p.id===0)return p.weather.night>.4?'pathMoon':p.weather.season===3?'pathTea':
  p.weather.rain?'pathGoOut':p.weather.temp>=25?'pathSunRay':''
 if(p.id===1&&p.weather.season===0)return 'pathBlossom'
 if(p.id===3&&!D.junior(s)&&p.weather.season===2)return 'pathLeaf'
 if(p.id===4&&p.intro==='pathSortFarm')return 'pathYardShop'
 if(p.id===11&&p.weather.rain)return 'pathHayCloud'
 if(p.id===8)return p.chain.includes('clock')?'pathCreamStory':'pathLine'
 if(p.id===12)return r.visit%2===0?'pathShopsStory':''
 return ({2:'pathRadio',4:'pathMarket',5:'pathParty',7:'pathParcel',9:'pathNight'})[p.id]||''
}
function pathVoice(p,r){
 const q=p.steps[r.i]
 if(r.stage==='intro')return storyIntro(p,r)||p.intro
 if(r.stage==='roads')return p.choose
 if(r.stage==='look')return q.type==='memory'?(r.help?'pathPeek':'pathLook'):r.help?(r.i?'pathTone':'pathEchoBack'):r.visit?'pathListen':'pathHearNow'
 if(r.stage==='drive')return q.stop?(q.type==='roadside'?'pathStopGame':'pathRoll'):['pathLane','pathFerry','pathTown'][r.route]
 if(r.stage==='done')return view.outside?p.outside:p.reward
 // When the old rule is a plausible distractor, explain what to
 // compare. An explicit hint still uses the task's main instruction.
 if(r.miss&&view.retry){
  if(q.type==='sort')return ({milkFarm:'pathSortCheese',tree:'pathGoTree',carrot:'pathSortVeg',apple:'pathSortFruit'})[q.sample]
  if(q.type==='flowers'){
   const [color,shape]=view.retry.split('-')
   if(q.byShape&&q.sample.startsWith(color+'-'))return 'pathShapeError'
   if(!q.byShape&&q.sample.endsWith('-'+shape))return 'pathColorError'
  }
 }
 if(q.type==='compare'&&q.opts.length>2&&(r.help||r.miss))return q.large?'pathCompareHigh':'pathCompareLow'
 if(q.type==='compare'&&r.help&&q.opts.length===2)return q.large?'pathCountTrick':'pathFewTrick'
 if(q.type==='roadside'&&(r.visit||r.miss)&&!r.help){
  const move={drops:'pathRainSwipe',snow:'pathSnowSwipe',hay:'pathHaySwipe'}[q.event]
  if(move)return move
 }
 if(r.miss||r.help)return q.hint||q.voice
 if(q.type==='walk'&&r.visit&&q.key==='wash')return 'pathFollowCow'
 if(q.type==='walk'&&p.weather.temp>=25&&q.key==='tree')return 'pathCowPolite'
 if(q.type==='roadside'&&r.visit%2&&q.event==='ducks')return 'pathWaitFlock'
 if(q.type==='roadside'&&r.visit%2&&q.event==='gate')return 'pathWhereGate'
 if(q.type==='roadside'&&r.visit%2&&q.event==='snow')return 'pathSnowTap'
 if(q.type==='deliver'&&q.stop&&r.visit%2)return 'pathFindMarket'
 if(q.type==='steps'&&q.key==='fridge'&&!p.chain.includes('clock')&&!r.rank&&D.junior(s))return 'pathMilkFat'
 return q.voice
}
function spokenTrail(key,target,force){
 if(view.band)return GameAudio.speak(key,'',target,()=>afterStory(()=>{if(view.band)GameAudio.speak('pathRecord','',target)}),force)
 const r=playingPath()
 if(!r)return
 const page=view,p=D.pathPlan(s,r),stage=r.stage
 if(stage==='play'&&r.id===2&&r.i>0&&!r.miss&&!r.help&&force)return
 const script=[key]
 if(stage==='intro'){
  if(key!==p.intro)script.push(p.intro)
  if(!r.visit)script.push(r.id%2?'pathPlayOne':'pathGear')
 }
 if(stage==='drive'&&!p.steps[r.i].stop)script.push(r.visit%3===0?'pathDriveMe':'pathNextHop')
 if(stage==='done'&&!view.outside){
  if(r.origin==='order')script.push('pathDriverReady')
  script.push(r.id===2?'pathListenHands':r.visit&&!['order','dock'].includes(r.origin)?(r.visit%2?'pathNext':'pathCardFarm'):r.visit?'pathToFarm':'pathMerry')
 }
 if(stage==='play'&&p.steps[r.i].type==='deliver'&&p.steps[r.i-1]?.after&&!r.miss&&!r.help){
  script.unshift(p.steps[r.i-1].after)
 }
 if(stage==='play'&&!r.i&&!r.miss&&!r.help&&r.id===3&&!D.junior(s)&&!r.visit)script.push('pathCountSpeak')
 if(stage==='play'&&!r.i&&!r.miss&&!r.help&&r.id===12&&!r.visit&&!p.reverse)script.push('pathMoveMe')
 if(stage==='play'&&p.steps[r.i].type==='deliver'&&!p.steps[r.i].arrived&&!p.steps[r.i].stop&&!r.miss&&!r.help)script.unshift('pathStreet')
 if(stage==='look'&&r.id===2)stopEcho()
 if(!force&&GameAudio.reading()&&panel.querySelector('.voice-control.speaking')){
  GameAudio.stopVoice()
  return
 }
 let n=0
 const next=()=>{
  if(view!==page||r!==playingPath()||r.stage!==stage||!root.open||document.hidden)return
  if(n===script.length){
   if(stage==='look'&&r.id===2)playEcho()
   // Offer help once on a new task. A hint never answers by itself.
   if(stage==='play'&&!r.i&&!r.visit&&!r.miss&&!r.help&&D.pointsOut(s)&&D.narrates(s)&&force){
    afterStory(()=>{
     if(playingPath()!==r||r.stage!==stage||r.i||r.help||r.miss||pathLock||view.band)return
     const hint=panel.querySelector('.path-hint')
     if(!hint)return
     hint.classList.add('invite-help')
     GameAudio.speak('pathHint','',target)
    },7600)
   }
   return
  }
  const say=script[n++]
  GameAudio.speak(say,'',target,()=>{if(n<script.length)afterStory(next,325);else next()},true,next)
 }
 next()
}
function pathHeadTag(p,r){
 return r.stage==='done'?'Открытка · '+D.seasons[p.weather.season]:
  r.stage==='intro'?'Письмо · '+pathFriends[r.id]:
  r.stage==='roads'?'Выбери дорогу':['deliver','roadside'].includes(p.steps[r.i].type)?
  'Лавка '+(p.steps[r.i].stop+1)+' из '+p.stops.length:'Шаг '+(r.i+1)+' из '+p.steps.length
}
function practicedTrip(r){
 if(r.origin!=='order'||r.stage!=='done'||!orderFor(r.ref))return null
 const o=orderFor(r.ref),q=D.delivery(s,o)
 const load={...s.today.load}
 delete load[r.ref]
 const old=D.freight({...s,today:{...s.today,load}},o,q.mode,q.route)
 return {o,q,saved:old.freight-q.freight}
}
function sendPracticed(r){
 const job=practicedTrip(r)
 if(!job||job.q.why)return
 const {q,o}=job
 if(!D.pathExit(s))return
 historyStack=historyStack.filter(v=>v.orderId!==o.id)
 if(success(D.ship(s,o.id,q.mode,q.route),'Машина прибудет в '+eta(q.end),'truck')){
  Valley.watchJob(s.jobs.find(j=>j.order?.id===o.id)?.id)
  sound('drive')
 }
}
function excursion(){
 if(view.band)return songRoom()
 const r=s.pathsBook.run,p=D.pathPlan(s,r),q=p.steps[r.i],key=pathVoice(p,r),type=q?.type||'end'
 const touch=({intro:'pathBegin',look:r.id===2?'pathHear':'pathReady',drive:'pathArrive',done:'pathOutside'})[r.stage]
 const help=r.stage==='play'
 const more=r.stage==='done'
 const caption=more?view.outside?'Попробуем вместе':r.visit?'Снова вместе!':'Твоя открытка':p.title
 const stepText=pathHeadTag(p,r)
 const body=pathInside(p,r)
 const card='path-picture frame-'+r.stage+' scene-'+type+(p.reverse&&type==='cargo'?' reverse-load':'')
 const photo=touch?btn(touch,body,card,false,({intro:'Начать',look:r.id===2?'Послушать мелодию':'Спрятать',drive:'К магазинам',done:'Еще одна идея для дома'})[r.stage]):
  '<div class="'+card+'">'+body+'</div>'
 const showAgain=more&&r.origin!=='dock'&&r.origin!=='order'
 const over=more?(r.origin==='dock'?'К наклейкам':r.origin==='order'?'К заказу':'Дальше'):'Пропустить'
 const trip=practicedTrip(r)
 const back=trip&&!trip.q.why?mainBtn('sendPracticed','Отправить заказ за '+rub(trip.q.freight)):
  more?mainBtn('pathsExit',(r.origin==='free'?icon('back'):pathToy('star'))+over):btn('pathsExit',(s.booklet?sticker('stroke'):sticker('shed'))+over,'quiet path-out')
 let extra=''
 if(help)extra=btn('pathHint',pathToy('opt')+'Подсказка','quiet path-hint')
 if(more)extra=showAgain?btn('pathReplay',pathPortrait(r.id)+'Еще раз','quiet path-hint'):btn('pathOutside',img('guide','')+'Для дома','quiet path-hint')
 if(trip)extra=btn('pathsExit','К заказу','quiet path-out')
 const intro=r.stage==='intro'
 const transcript=AnyaLines[key]||''
 const alongside=trip?stores(trip.o.store).name+'. До 22:00, '+dayText(trip.o.until).toLowerCase()+'. Экономия '+rub(trip.saved)+'. '+(trip.q.why||'Приедем к '+eta(trip.q.end)+'.'):
  more&&r.id===12&&r.origin==='free'?'Это тренировка. Заказы на ферме остались на месте.':more&&view.outside?'Игра без экрана':intro&&r.origin==='order'?'Тренировка · скидка за погрузку':''
 return pathHeader(caption,key,stepText)+
  '<div class="content path-scene mode-'+r.stage+' game-'+type+'">'+
   '<div class="path-theatre">'+photo+
   (intro||more||r.stage==='roads'?'':'<div class="path-track" aria-hidden="true">'+p.steps.map((x,i)=>'<i class="'+(i<r.i?'was':i===r.i?'is':'')+'"></i>').join('')+'</div>')+'</div>'+
   '<div class="path-instructions"><div class="tale-text">'+btn('speak:'+key,img('guide',''),'book-friend',false,'Повторить')+
   '<div>'+(alongside?small(alongside):'')+'<p role="status">'+transcript+'</p></div></div>'+
   (more&&r.id===2?songDoor():pathChoices(p,r))+'</div>'+
  '</div><div class="bar path-nav">'+(more?extra+back:back+extra)+'</div>'
}
function showPath(id,origin){
 if(!s||!D.young(s)||!Number.isInteger(id))return
 const ref=origin==='order'?view.orderId:origin==='walk'?(view.walkRef||view.cowId||s.cows.find(c=>c.lastMilk===s.day)?.id):null
 if(!D.pathStart(s,id,origin,ref))return
 persist()
 sound('page')
 show('excursion',{},view.id==='excursion'||!!s.booklet&&view.id==='book')
}
// Restore the useful way back when the app closed in the middle of a task.
// Don’t persist transient overlays or a full navigation stack in a save.
function resumePath(){
 const {origin,ref}=s.pathsBook.run
 show('excursion')
 if(origin==='free')historyStack=s.booklet?[{id:'fieldBook'}]:[{id:'map'},{id:'fieldBook'}]
 if(origin==='order')historyStack=[{id:'order',orderId:ref}]
 if(origin==='walk')historyStack=[{id:'outing',cowId:ref}]
 if(origin==='morning')historyStack=[{id:'morning'}]
}
function leavePath(album=false){
 if(!D.young(s))return
 if(view.band&&!album){delete view.band;return pathRender()}
 if(view.id==='fieldBook'&&!album){
  if(view.cardIndex!==undefined){delete view.cardIndex;delete view.reverse;return pathRender()}
  if(view.gallery){delete view.gallery;return pathRender()}
  if(inSampler())return location.replace(location.pathname)
 }
 delete view.band
 const r=playingPath()
 if(r){
  if(!D.pathExit(s))return
  persist()
 }
 if(album){
  if(historyStack.at(-1)?.id==='fieldBook')return back()
  if(view.id!=='fieldBook')show('fieldBook',{},!!r||!!s.booklet)
  return
 }
 if(s.booklet){
  if(view.id==='excursion'&&historyStack.at(-1)?.id==='fieldBook')return back()
  historyStack=[]
  return show('book',{},true)
 }
 if(historyStack.length)return back()
 if(r?.origin==='order'&&orderFor(r.ref))return show('order',{orderId:r.ref},true)
 closePanel(true);markMap()
}
function pathRender(){
 previousCue=''
 GameAudio.stopVoice()
 render(true)
}
function pathAction(id,a,b){
 if(!D.young(s)||pathLock)return
 if(id==='pathsAlbum')return leavePath(true)
 if(id==='pathsExit')return leavePath()
 if(id==='pathSuggested'){
  const next=D.albumGoal(s).next
  return next!==undefined&&showPath(next,'free')
 }
 if(id==='pathOpen')return showPath(+a,b)
 if(['pathsCards','pathsSeason','pathsShow','pathsTurn'].includes(id))return shelfAction(id,+a)
 if(id==='pathMusic'&&['fieldBook','excursion'].includes(view.id)){
  view.band=true
  return pathRender()
 }
 if(view.band)return songAction(id,a)
 const r=playingPath()
 if(!r||!root.open)return
 if(id==='sendPracticed')return sendPracticed(r)
 if(id==='pathCount'&&r.id===3&&r.stage==='play'&&!D.junior(s)){
  const cow=panel.querySelectorAll('.count-touch')[Number(a)]
  if(!cow||cow.classList.contains('chosen'))return
  const n=panel.querySelectorAll('.count-touch.chosen').length+1
  cow.classList.add('chosen')
  cow.insertAdjacentHTML('beforeend','<b>'+n+'</b>'+pathToy('apple'))
  const portrait=cow.querySelector('canvas')
  if(portrait)portrait.dataset.state='happy'
  stopCompanion();GameAudio.stopVoice()
  sound('count',n)
  const k=['','pathAppleOne','pathAppleTwo','pathAppleThree'][n]
  if(D.narrates(s)&&audioOn){
   if(n===D.pathPlan(s).steps[r.i].n)GameAudio.speak(k,'','speak:'+k,()=>{
    afterStory(()=>{
     if(playingPath()===r&&r.stage==='play'&&panel.querySelectorAll('.count-touch.chosen').length===n)GameAudio.speak('pathAnswerCount')
    })
   },true)
   else autoRead(k)
  }
  return
 }
 if(id==='pathOutside'&&r.stage==='done'){
  view.outside=!view.outside
  return pathRender()
 }
 if(id==='pathReplay'&&r.stage==='done'&&!['order','dock'].includes(r.origin)){
  if(r.origin==='walk')view.walkRef=r.ref
  D.pathExit(s)
  return showPath(r.id,r.origin)
 }
 if(id==='pathHear'&&r.stage==='look'&&r.id===2){
  stopCompanion();GameAudio.stopVoice();playEcho();return
 }
 const which={pathEvening:'dusk',pathBegin:'begin',pathReady:'ready',pathArrive:'arrive',pathRoad:'route',pathPick:'answer',pathHint:'hint'}[id]
 if(!which||id==='pathPick'&&Number(a)!==r.i)return
 const q=D.pathPlan(s,r).steps[r.i],outcome=D.pathStep(s,which,which==='route'?Number(a):b)
 if(!outcome)return
 persist()
 view.retry=outcome==='retry'?b:null
 if(outcome==='retry'){sound('try');return pathRender()}
 if(which==='answer'){
  GameAudio.stopVoice();stopCompanion()
  if(q.type==='echo')pathNote(q.key,235)
  else if(q.type==='roadside')sound(({gate:'wood',drops:'wash',bell:'bell',hay:'brush',ducks:'pollen',night:'click',snow:'brush',bridge:'wood'})[q.event])
  else sound(({walk:'moo',flowers:'pollen',memory:'pop',weather:'bell',cargo:'crate',deliver:'shop',steps:'chime',sort:'chew',pattern:'turn'})[q.type]||'pop',s.cows[0]?.id||1)
  if(outcome==='won'&&q.type!=='echo')sound('postcard')
  return pathCelebrate(b,q,outcome==='won')
 }
 if(which==='hint')sound('turn')
 if(which==='arrive')sound('beep')
 if(which==='begin'||which==='route')sound('page')
 pathRender()
}

function stopEcho(){
 echoSerial++
 clearTimeout(echoFrame)
 panel.querySelector?.('.path-song')?.classList.remove('path-song')
}
// The same pitch drives all three presentations: hearing a phrase,
// trying it, and playing a recording. A higher note rises further.
function pathNote(key,duration=575){
 const pitch=typeof key==='number'?key:Object.keys(pathMarks).indexOf(key)
 sound('note'+pitch)
 const bird=panel.querySelector('.path-picture .path-host[data-animal="2"]')
 if(!bird?.animate||reduced()||!pathTones[pitch])return
 const note=document.createElement('span')
 const [ink,,stroke]=pathColors[pathTones[pitch]]
 note.className='bird-tone'
 note.setAttribute('aria-hidden','true')
 note.innerHTML='<svg viewBox="0 0 32 36"><path d="M13 21V4Q13 1 16 2L29 6V15L19 12V25C19 35 3 37 2 29Q1 21 13 21Z" fill="'+ink+'" stroke="'+stroke+'" stroke-width="2.2" stroke-linejoin="round"/><path d="M6 27Q7 25 10 25" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>'
 bird.parentElement.append(note)
 const rise=88+pitch*37
 const flight=note.animate([
  {opacity:.6,transform:'translate(0,0) scale(.35)'},
  {opacity:1,transform:'translate(-10%,-'+rise*.55+'%) rotate(-8deg)',offset:.35},
  {opacity:.95,transform:'translate(32%,-'+rise*.82+'%) rotate(9deg)',offset:.75},
  {opacity:0,transform:'translate(48%,-'+rise+'%) scale(.75)'}
 ],{duration,easing:'ease-out'})
 flight.onfinish=flight.oncancel=()=>note.remove()
}
function playEcho(){
 const r=playingPath()
 if(!r||r.id!==2||r.stage!=='look')return
 stopEcho()
 const visit=echoSerial,seq=D.pathPlan(s,r).seq
 const tiles=panel.querySelectorAll('.echo-row .path-toy')
 let i=0
 const ring=()=>{
  if(visit!==echoSerial||playingPath()!==r||document.hidden||!root.open)return
  if(i)tiles[i-1]?.classList.remove('path-song')
  if(i>=tiles.length)return
  tiles[i].classList.add('path-song')
  pathNote(seq[i++])
  echoFrame=setTimeout(ring,730)
 }
 ring()
}
function pathCelebrate(key,q,won){
 const reducedMotion=reduced()
 const pick=panel.querySelector('.path-pick[data-act$=":'+key+'"]'),frame=panel.querySelector('.path-picture')
 const hit=panel.querySelector('.cargo-cell.current,.sort-basket,.path-thought,.path-gap,.shadow-lamp,.road-problem>*:first-child')||frame
 if(!pick?.animate||!hit?.getBoundingClientRect||reducedMotion)return pathRender()
 const a=pick.getBoundingClientRect(),b=hit.getBoundingClientRect()
 const src=pick.querySelector('.path-crate,.path-toy')
 if(!src)return pathRender()
 const mod=panel.getBoundingClientRect()
 const token=src.cloneNode(true)
 token.classList.add('path-moving')
 token.style.cssText='left:'+(a.x-mod.x+a.width/2-32)+'px;top:'+(a.y-mod.y+a.height/2-32)+'px'
 panel.append(token)
 const x=b.x+b.width/2-a.x-a.width/2,y=b.y+b.height/2-a.y-a.height/2
 const echo=q.type==='echo'
 const ms=echo?240:q.type==='roadside'?1100:q.type==='flowers'?670:won||q.type==='walk'?540:360
 pathLock=true
 pick.classList.add('path-success')
 token.animate([
  {opacity:1,transform:'translate(0,0) scale(.8)'},
  {opacity:1,transform:'translate('+x*.5+'px,'+(y*.55-25)+'px) rotate(-9deg) scale(1.16)'},
  {opacity:.16,transform:'translate('+x+'px,'+y+'px) scale(.65)'}
 ],{duration:ms,fill:'forwards',easing:'ease-out'})
 if(q.type==='flowers'){
  // The bee brings pollen from the previous flower and picks up more.
  const bee=frame.querySelector('.path-host')
  bee.classList.add('sip')
  frame.classList.add('gather-pollen')
  if(bee.classList.contains('dusted'))frame.classList.add('carry-pollen')
 }
 if(q.type==='roadside')frame.classList.add('path-fixed')
 if(q.type==='walk')Encounter.nuzzle(s.cows[0].id)
 const card=view
 pathTimer=setTimeout(()=>{
  token.remove()
  pathLock=false
  if(view===card&&root.open)pathRender()
 },ms)
}
function stopPathScenes(){
 clearTimeout(pathTimer);pathLock=false;stopEcho()
}
function pathGestures(){
 // Direct taps and keyboard clicks use the button. A drag into the drawing
 // is an alternative input, never a second answer on touchend.
 const frame=panel.querySelector('.path-picture')
 if(!frame||!panel.querySelectorAll)return
 for(const b of panel.querySelectorAll('.path-pick')){
  let hand=null,block=false
  const reset=()=>{
   if(hand?.drag)hand.drag.remove()
   hand=null
  }
  b.addEventListener('pointerdown',e=>{
   if(pathLock||!e.isPrimary||e.button!==0)return
   reset();block=false
   hand={x:e.clientX,y:e.clientY,id:e.pointerId}
   b.setPointerCapture?.(e.pointerId)
  })
  b.addEventListener('pointermove',e=>{
   if(!hand||e.pointerId!==hand.id)return
   const x=e.clientX-hand.x,y=e.clientY-hand.y
   if(!hand.drag&&Math.hypot(x,y)<9)return
   if(!hand.drag){
    hand.drag=b.querySelector('.path-crate,.path-toy').cloneNode(true)
    hand.drag.classList.add('path-moving');block=true
    panel.append(hand.drag)
   }
   const p=panel.getBoundingClientRect()
   hand.drag.style.cssText='left:'+(e.clientX-p.left-32)+'px;top:'+(e.clientY-p.top-36)+'px'
  })
  b.addEventListener('pointerup',e=>{
   if(!hand||hand.id!==e.pointerId)return
   const {clientX:x,clientY:y}=e,r=frame.getBoundingClientRect()
   const drop=hand.drag&&x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom
   reset()
   if(drop){e.preventDefault();act(b.dataset.act)}
  })
  b.addEventListener('pointercancel',()=>{block=true;reset()})
  b.addEventListener('lostpointercapture',reset)
  b.addEventListener('click',e=>{if(block&&e.detail){e.stopPropagation();e.preventDefault()}block=false})
 }
}
function startPathScenes(){
 if(view.band)return slideNotes()
 const r=playingPath()
 if(!r)return
 const p=D.pathPlan(s,r),q=p.steps[r.i],el=$('#pathTrip'),reduce=reduced()
 if(r.stage==='play'){
  pathGestures()
  if(q.type==='roadside')clearRoadByHand(r,q)
 }
 if(r.stage==='look'&&r.id===2&&(!D.narrates(s)||!audioOn||s.mix?.voice===0))playEcho()
 if(!el||!q&&!(r.stage==='done'&&r.id===0))return
 const w=D.sky(s)
 const basic={weather:w,asset:asset('journey'),origin:'',destination:'',variant:r.visit%4,reduce,progress:0}
 if(r.id===0){
  const c=r.origin==='walk'?D.cow(s,r.ref):s.cows[0]
  TripArt.mount(el,{...basic,cow:c,goal:p.path[r.i-1],place:0,finished:r.i>0,walkFrom:Math.max(0,r.i-1)/p.path.length,walkTo:r.i/p.path.length})
 }else if(q.type==='deliver'||q.type==='roadside'){
  const n=p.stops.length,move=r.stage==='drive',from=q.stop/n,until=(q.stop+1)/n
  const seconds=[4.5,3.8,3.2][r.route]+(w.rain||w.snow?1.1:0)
  const wheel=move?rideControl(el):null
  const steer=TripArt.mount(el,{...basic,route:p.route,kind:'order',progress:until,preview:move,from,until,seconds,onDrive:wheel?.update,
   halt:!move,stopAhead:q.type==='roadside',lightsOut:!move&&q.event==='night',
   label:['Через сад','По мосту','Через город'][r.route]+' · лавка '+(q.stop+1)})
  if(wheel&&steer)wheel.connect(steer)
  if(move&&!reduce){
   sound('drive')
   GameAudio.motor({from:540*from,to:540*until,duration:seconds})
  }
 }
}
function songDoor(){
 return btn('pathMusic',pathToy('bell')+'Сочинить мелодию'+icon('play'),'music-door')
}
function songRoom(){
 const labels=Object.keys(pathMarks),notes=D.pathAlbum(s).song||[]
 const k=notes.length?'pathFingerSong':'pathBand',keys=labels.map((key,i)=>btn('pathNote:'+key,pathToy(key),'path-pick note-key',false,pathLabel(key)+' звук')).join('')
 return pathHeader('Моя мелодия',k,'Помним 8 звуков')+
  '<div class="content path-scene song-room"><div class="path-theatre">'+
  '<div class="path-picture">'+pathBackdrop({weather:D.sky(s)},null,1)+pathPortrait(2,'path-host')+
  '<div class="song-strip">'+scoreNotes(notes)+'</div></div></div>'+
  '<div class="path-instructions"><div class="tale-text">'+btn('speak:'+k,img('guide',''),'book-friend',false,'Повторить')+'<p>'+AnyaLines[k]+'</p></div>'+
  '<div class="path-answers" style="--options:4">'+keys+'</div></div></div>'+
  '<div class="bar path-nav">'+btn('pathNote:undo',icon('back')+'Отменить','quiet undo-note',!notes.length,'Убрать последний звук')+
  btn('playTune',icon('play')+'Слушать','primary play-notes',!notes.length)+'</div>'
}
function scoreNotes(seq){
 const keys=Object.keys(pathMarks)
 return Array.from({length:8},(_,i)=>i<seq.length?pathToy(keys[seq[i]]):'<i></i>').join('')
}
function songAction(id,a){
 stopEcho();stopCompanion();GameAudio.stopVoice()
 const clear=()=>panel.querySelectorAll('.note-key').forEach(b=>b.classList.remove('struck'))
 clear()
 if(id==='pathNote'){
  if(!D.tune(s,a))return
  const undo=a==='undo'
  if(undo)sound('turn')
  else pathNote(a)
  const notes=s.pathsBook.song
  panel.querySelector('.song-strip').innerHTML=scoreNotes(notes)
  panel.querySelector('.undo-note').disabled=panel.querySelector('.play-notes').disabled=!notes.length
  const el=panel.querySelector('.note-key[data-act="pathNote:'+a+'"]')
  if(el){void el.offsetWidth;el.classList.add('struck')}
  persist()
  return
 }
 if(id!=='playTune')return
 let i=0
 const seq=D.pathAlbum(s).song||[],serial=echoSerial
 const all=panel.querySelectorAll('.song-strip .path-toy'),keys=panel.querySelectorAll('.note-key')
 const ring=()=>{
  if(!view.band||serial!==echoSerial||document.hidden||!root.open)return
  clear()
  if(i)all[i-1]?.classList.remove('path-song')
  if(i>=seq.length)return
  const k=seq[i]
  keys[k]?.classList.add('struck')
  all[i++]?.classList.add('path-song')
  pathNote(k)
  echoFrame=setTimeout(ring,595)
 }
 ring()
}

// Revisit a seasonal print without starting a task or touching any counter.
function shelfAction(id,n){
 if(view.id!=='fieldBook'||!D.young(s))return
 const a=D.pathAlbum(s)
 const has=i=>i>=0&&i<4&&a.seasons.some(v=>v&1<<i)
 if(id==='pathsCards'){
  if(!a.visits.some(Boolean))return
  const now=D.seasonFor(s.day)
  view.gallery=true;view.period=has(now)?now:[0,1,2,3].find(has)
  delete view.cardIndex
 }else if(view.gallery){
  if(id==='pathsSeason'&&has(n))view.period=n
  if(id==='pathsShow'&&a.seasons[n]&1<<view.period){view.cardIndex=n;view.reverse=false}
  if(id==='pathsTurn'&&view.cardIndex!==undefined)view.reverse=!view.reverse
 }
 sound('page')
 pathRender()
}
function albumPrint(i,season,small=false){
 const kept=D.pastCard(s,i,season)||D.pathStamp(D.pathPlan(s,D.makePath(s,i)),{day:s.day,route:i===12?D.pathAlbum(s).roads.findIndex(Boolean):-1})
 const weather={season,rain:kept.sky===1,snow:kept.sky===2,night:kept.sky===3?1:0}
 const post=pathPost({id:i,weather,sign:kept.sign},{route:kept.road,print:true})
 return '<span class="path-picture photo-print frame-done'+(small?' small-view':'')+'">'+post+'</span>'
}
function postcards(){
 const book=D.pathAlbum(s),season=view.period
 const ids=book.seasons.map((v,i)=>v&1<<season?i:-1).filter(i=>i>=0)
 const tabs=D.seasons.map((name,i)=>{
  const n=book.seasons.filter(v=>v&1<<i).length
  return btn('pathsSeason:'+i,pathToy(['ruby-heart','star','leaf','snow'][i])+'<b>'+name+'</b>','post-season'+(i===season?' chosen':''),!n,name+' · '+n+' открыток')
 }).join('')
 return pathHeader('Мои открытки','pathBuddyShelf',D.seasons[season]+'. '+ids.length+' из 13. За все сезоны '+D.cardCounts(s,season).total+' из 52')+
  '<div class="content post-wall"><div class="post-periods">'+tabs+'</div>'+
  '<div class="post-grid">'+ids.map(i=>btn('pathsShow:'+i,albumPrint(i,season,true)+'<b>'+D.pathNames[i]+'</b>','post-thumb')).join('')+'</div></div>'+
  '<div class="bar path-nav">'+mainBtn('pathsExit',icon('back')+' К приключениям')+'</div>'
}
function archivedPath(){
 const i=view.cardIndex,period=view.period,record=D.makePath(s,i)
 const p=D.pathPlan(s,record)
 const kept=D.pastCard(s,i,period)
 const outside=i===8&&kept?kept.sign==='yogurt'?'pathWorkMilk':'pathOutFood':p.outside
 const key=view.reverse?outside:'pathTurnCard'
 const tag=D.seasons[period]+' · '+(kept?'День '+kept.day:pathFriends[i])
 return pathHeader(D.pathNames[i],key,tag)+
  '<div class="content path-scene archived-print"><div class="path-theatre">'+
  btn('pathsTurn',view.reverse?'<span class="print-back">'+pathPortrait(i)+'<b>'+AnyaLines[key]+'</b></span>':albumPrint(i,period),
    'post-reverse',false,'Перевернуть открытку')+'</div>'+
   '<div class="path-instructions"><div class="tale-text">'+btn('speak:'+key,img('guide',''),'book-friend',false,'Послушать еще раз')+
    '<p>'+(view.reverse?'Идея для игры без экрана':AnyaLines[key])+'</p></div></div></div>'+
   '<div class="bar path-nav">'+btn('pathsExit',icon('back')+'Открытки','quiet')+mainBtn('pathOpen:'+i+':free',icon('play')+' Играть')+'</div>'
}
