// Short, self-paced excursions. They have their own deterministic deck. A
// shuffled choice is never a transaction and never consumes a market roll.
function DairyTrails(D){
 'use strict'
 const pathNames=['На лугу','Цветочная почта','Луговой оркестр','Яблоки для стада','Ярмарка','Гирлянда','На прогулку','Что пропало?','Молочная кухня','Театр теней','Корзинки ягод','Сенокос','Особый рейс']
 const pathWays=['short','safe','fast']
 const numbers=n=>Array.from({length:n},(_,i)=>i)
 const range=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max
 function shuffle(arr,seed,...salt){
  const deck=arr.slice()
  for(let i=deck.length-1;i>0;i--){
   const j=Math.floor(D.roll(seed,...salt,i)* (i+1))
   const a=deck[i];deck[i]=deck[j];deck[j]=a
  }
  return deck
 }
 // First outing together, then an equal turn for every friend. At a
 // boundary, moving only the first two cards leaves the last card stable.
 function pathToday(s,day=s.day){
  const n=D.junior(s)?13:12
  const order=k=>k===0?[0,...shuffle(numbers(n-1).map(x=>x+1),s.seed,711,0)]:
   shuffle(numbers(n),s.seed,711,k)
  const idx=Math.max(0,day-2),block=Math.floor(idx/n),deck=order(block)
  if(block&&order(block-1)[n-1]===deck[0])[deck[0],deck[1]]=[deck[1],deck[0]]
  return deck[idx%n]
 }
 const emptyBook=()=>({visits:numbers(13).fill(0),seasons:numbers(13).fill(0),
  skill:numbers(13).fill(0),roads:[0,0,0],lastDay:0})
 const pathAlbum=s=>s.pathsBook||emptyBook()
 const nextLevel=(a,i)=>a.skill[i]>1?1:0
 // Optional reunion beside today's letter. Never displace an unvisited friend.
 function reunion(s){
  if(!D.young(s)||s.day<7)return null
  const a=pathAlbum(s)
  const options=numbers(12).filter(i=>i!==pathToday(s)&&a.visits[i])
   .sort((i,j)=>Number(a.skill[j]===1)-Number(a.skill[i]===1)||a.visits[i]-a.visits[j]||i-j)
  if(!options.length)return null
  // Invite the same friend again until there is a chance to try the new task.
  return options.find(i=>a.visits[i]===2&&a.skill[i]===2)??options[0]
 }
 function cardCounts(s,period=D.seasonFor(s.day)){
  const a=pathAlbum(s),seasons=numbers(4).map(i=>a.seasons.filter(mask=>mask&(1<<i)).length)
  return {seasons,total:D.sum(seasons,n=>n),current:seasons[period],friends:a.visits.filter(Boolean).length}
 }
 // Prefer a friend whose postcard can be earned right now. A full
 // collection unlocks optional rounds, independent of the four seasons.
 function albumGoal(s){
  const a=pathAlbum(s),season=D.seasonFor(s.day),total=cardCounts(s).total
  const circle=total===52,mask=a.circle||0
  const left=numbers(13).filter(i=>circle?!(mask&1<<i):!(a.seasons[i]&1<<season))
  const next=left.includes(pathToday(s))?pathToday(s):left.sort((i,j)=>a.visits[i]-a.visits[j]||i-j)[0]
  return {next,circle,season,count:13-left.length,total,round:1+(a.circles||0)}
 }
 const cards=['apple','cherry','peach','carrot','strawberry','pear','cucumber','pumpkin','bottle','bucket','mill','tractor','ride','shop','shed','hay']
 const destinations=['apple','cherry','star','heart','wash','tree','bottle','strawberry']
 const colors=['ruby','gold','blue'],flowers=['sun','heart','leaf'],notes=['do','mi','sol','la']
 const produce=['apple','pear','peach','cherry'],veg=['carrot','cucumber','pumpkin'],dairy=['bottle','cheese','yogurt']
 // The first picture for each friend and season keeps local details
 // of that day. Replaying a challenge never replaces a child's keepsake.
 const stamps=['grass','wash','tree','shed','apple','cherry','peach','bottle','star','heart','strawberry','shop',
  ...colors.flatMap(c=>flowers.map(f=>c+'-'+f)),...notes,'pear','carrot','cucumber','pumpkin','cheese','yogurt','umbrella','mittens','boots','hat','mail','leaf','hay']
 function pathStamp(p,r){
  const i=p.id,first=p.steps[0].key,weather=p.weather
  const sign=[p.path?.at(-1),first,p.seq?.[0],'apple',first,'star',first,'mail',
   p.chain?.includes('clock')?'yogurt':'bottle','leaf','strawberry','hay',p.stops?.[0]][i]
  return {day:r.day,sky:weather.snow?2:weather.rain?1:weather.night>.35?3:0,road:r.route,sign}
 }
 const pastCard=(s,i,season)=>s.pathsBook?.prints?.[i*4+season]
 // Route events are puzzles, never a delay or a surcharge on an order.
 const roadside={
  ducks:['pauseHand','pathFlock','pathWaitGreen','pathDucks'],
  bridge:['pauseHand','pathBridge','pathBridgeHint','pathClear'],
  drops:['wiper','pathWiper','pathWipeHint','pathDry'],
  night:['lights','pathLight','pathLightHint','pathLightOn'],
  snow:['shovel','pathPlow','pathPlowHint','pathPlowed'],
  gate:['doorKey','pathLock','pathLockHint','pathKeyTurn'],
  hay:['rake','pathTruckHay','pathTruckRake','pathClear'],
  bell:['bell','pathTownShop','pathTownHelp','pathBellEnd']
 }
 const tools=[...new Set(Object.values(roadside).map(info=>info[0]))]
 // Change requests and treat positions after the first mornings, keeping
 // each option equally common over its deck. The day is a farm day.
 function friendCycle(s,choices,tag,start,prior){
  const n=choices.length,index=s.day-start,k=Math.floor(index/n)
  const deal=i=>shuffle(choices,s.seed,tag,i)
  const deck=deal(k)
  if(n>2&&(k?deal(k-1).at(-1):prior)===deck[0])[deck[0],deck[1]]=[deck[1],deck[0]]
  return deck[index%n]
 }
 const requests=[
  ['pathWalk','pathMeadow','pathOutWalk'],['pathBee','pathNectar','pathOutSort'],
  ['pathSound','pathTune','pathOutSound'],['pathCount','pathMatch','pathOutMath'],
  ['pathSort','pathSorted','pathOutFood'],['pathPattern','pathFlags','pathOutPattern'],
  ['pathRain','pathWarm','pathOutWeather'],['pathMemo','pathFound','pathOutMemo'],
  ['pathLine','pathCoolDone','pathOutFood'],['pathShadow','pathSilhouette','pathOutShadow'],
  ['pathBaskets','pathCompare','pathOutMath'],['pathFields','pathSaveHay','pathOutWalk'],
  ['pathDoors','pathArrived','pathOutMap']
 ]
 function makePath(s,id,origin='free'){
  const a=pathAlbum(s)
  const gaps=nextLevel(a,id)&&[8,11].includes(id)?{gaps:true}:{}
  return {...gaps,id,origin,day:s.day,minute:s.today.minutes,rank:nextLevel(a,id),visit:a.visits[id],i:0,stage:'intro',
   route:-1,miss:0,help:false,guided:false,slips:0,asked:false}
 }
 // The little seed, deal number and salts define every picture, including
 // distractors. Mistakes, hints, and resuming the farm do not reshuffle.
 function pathPlan(s,r=s.pathsBook?.run){
  if(!r||!range(r.id,12))return
  const {id,visit,rank}=r,older=D.junior(s),level=+older+rank
  const z=[s.seed,731+id,r.day,visit,+older,rank]
  const pick=(a,k)=>shuffle(a,...z,k)
  const one=(a,k)=>pick(a,k)[0]
  const rnd=(n,k)=>Math.floor(D.roll(...z,k)*n)
  const steps=[]
  const weather=D.climate(s,r.dusk?645:r.minute,r.day)
  const width=level?3:2
  const plan={id,steps,weather,title:pathNames[id],intro:requests[id][0],reward:requests[id][1],outside:requests[id][2]}
  const ask=(type,voice,key,others,attrs={})=>{
   const index=steps.length
   const opts=pick([...new Set(others.filter(x=>x!==key))],index+61).slice(0,(attrs.size||width)-1)
   const last=steps[index-1]
   let pos=rnd(opts.length+1,index+110)
   if(last&&opts.length>1&&last.opts.indexOf(last.key)===pos)pos=(pos+1+rnd(opts.length,index+149))%(opts.length+1)
   opts.splice(pos,0,key)
   steps.push({type,voice,key,opts,...attrs})
  }
  if(id===0){
   const wet=weather.rain||weather.snow||weather.season===3||weather.night>.4
   const warm=weather.temp>=25&&!wet
   const stop=wet?'shed':warm?'tree':'grass'
   const all=['wash','grass','tree','shed']
   const path=pick(['wash',stop],32)
   if(level)path.splice(1,0,one(all.filter(k=>!path.includes(k)&&(k!=='grass'||weather.season!==3)),31))
   if(wet||warm){plan.intro='pathShade';path.splice(path.indexOf(stop),1);path.push(stop)}
   else if(!level)plan.reward='pathClover'
   if(wet)plan.reward='pathRoof'
   if(warm)plan.reward='pathDrink'
   if(!wet&&!warm&&level)plan.reward='pathGrazing'
   plan.path=path
   const voices={wash:'pathWater',grass:'pathGrass',tree:'pathTree',shed:'pathBarn'}
   if(warm)plan.intro='pathWalkStory'
   for(const key of path)ask('walk',voices[key],key,all,{hint:'pathWalkHelp'})
  }
  if(id===1){
   const wanted=pick(colors,31),marks=pick(flowers,32)
   if(visit&&!older)plan.intro='pathFlowerPrint'
   const voices={ruby:'pathRed',gold:'pathGold',blue:'pathBlue'}
   for(let i=0;i<2+level;i++){
    const byShape=older&&i%2===1
    const a=i%3,b=(i+1)%3
    // When the rule switches, the old rule leads to a different flower.
    const value=j=>wanted[j]+'-'+marks[j]
    const sample=level===0?value(a):wanted[a]+'-'+marks[b]
    ask('flowers',byShape?(visit&&rank?'pathBloomMark':'pathShape'):older?(i?'pathBloomEdge':'pathColor'):voices[wanted[a]],value(byShape?b:a),
     [value(a),value(b),value((b+1)%3)],{sample,byShape,hint:byShape?'pathBeeShape':'pathBeeColor'})
   }
   if(older)plan.reward='pathChange'
   else if(rank)plan.reward='pathFriendsTree'
  }
  if(id===2){
   const set=pick(notes,30).slice(0,older?3+rank:2+rank)
   const seq=[one(set,31)]
   for(let i=1;i<2+level;i++)seq.push(one(set.filter(n=>n!==seq[i-1]),32+i))
   plan.seq=seq
   for(const key of seq)ask('echo','pathRing',key,[],{opts:set,hint:'pathHearAgain'})
  }
  if(id===3){
   const totals=pick(older?[3,4,5,6,7]:[1,2,3],37)
   if(older){plan.intro=visit?'pathSimpleDish':'pathSum';plan.reward='pathTotal';plan.outside='pathPlatesOut'}else if(visit)plan.intro='pathOneCow'
   for(const n of totals.slice(0,older?3:2)){
    const a=1+rnd(n-1,76+n)
    ask('count',older?(visit?'pathRealApple':'pathSumTry'):visit?steps.length?'pathSame':'pathPairs':'pathPair','n'+n,
     (older?[n-1,n+1,n-2,n+2]:[1,2,3]).filter(k=>k>0&&k<=8).map(k=>'n'+k),
     {n,a,addition:older,hint:older?'pathMoreDrops':['','pathOne','pathTwo','pathThree'][n]})
   }
  }
  if(id===4){
   const milk=older?visit%2===0:visit%2===1&&(rank||visit>=3)
   const groups=milk?[produce,dairy]:[produce,veg]
   if(milk){plan.intro='pathSortFarm';plan.reward='pathShelf'}
   else if(visit%2)plan.reward='pathThanksSort'
   const first=rnd(2,32)
   for(let i=0;i<2+level;i++){
    const group=(i+first)%2,items=groups[group]
    const voice=milk?(group?'pathDairy':'pathOrchard'):(group?'pathVeg':'pathFruit')
    const sample=milk?(group?'milkFarm':'tree'):(group?'carrot':'apple')
    const choices=milk?items:items.slice(1)
    ask('sort',voice,pick(choices,45+group)[i>>1],groups[1-group],{sample})
   }
  }
  if(id===5){
   const list=pick(['apple','strawberry','wash','star','pear','peach','bottle','hay'],30)
   const base=level===0?[0,1]:level===1?one([[0,1,2],[0,0,1],[0,1,1]],34):one([[0,1,2],[0,1,0,2],[0,0,1,2],[0,1,2,1]],35)
   const rep=base.map(i=>list[i])
   const from=1+rnd(base.length-1,38)
   for(let i=0;i<2+rank;i++){
    const head=[...rep,...rep,...rep].slice(0,rep.length+from+i)
    ask('pattern','pathRepeat',rep[(from+i)%rep.length],list.slice(0,3),{head,size:base.length===2?2:3,unit:rep.length,hint:'pathChunk'})
   }
  }
  if(id===6){
   if(visit)plan.intro=visit%2?'pathRainFirst':'pathWardrobe'
   const things={umbrella:'pathUmbrella',boots:'pathBoots',mittens:'pathMittens',hat:'pathHat'}
   const actual=weather.snow||weather.temp<1?'mittens':weather.rain?one(['boots','umbrella'],41):'hat'
   const stages=pick(Object.keys(things).filter(k=>k!==actual),39)
   stages.unshift(actual)
   for(const k of stages.slice(0,2+level))ask('weather',things[k],k,Object.keys(things))
  }
  if(id===7){
   const n=2+level
   for(let i=0;i<(older?2:1);i++){
    const set=pick(cards,30+i).slice(0,n),missing=one(set,40+i)
    ask('memory','pathGone',missing,set,{set,hint:'pathRemember'})
   }
  }
  if(id===8||id===11){
   const yogurt=id===8&&(older?visit%2===0:visit%2===1)
   const chain=id===11?['tractor','star','shed']:yogurt?
    ['bottle','cultures','clock','strawberry','fridge']:['bucket','chill','warm','bottle','fridge']
   const cues=id===11?['pathMow','pathSun','pathHay']:yogurt?
    ['pathChainYog','pathStarter','pathTimeCulture','pathYog','pathKeepYog']:
    [older?'pathChainMilk':'pathBucket','pathThenCold','pathWarmMilk','pathThenBottle','pathTable']
   if(yogurt){plan.intro='pathYogurt';plan.reward='pathRecipe';plan.outside='pathWorkMilk'}
   if(!yogurt&&id===8){
    plan.intro='pathColdStory'
    if(!older)cues[1]='pathChill'
    if(visit&&!older){plan.reward='pathFresh';cues[3]='pathPour'}
   }
   if(id===11)plan.outside='pathWorkField'
   plan.chain=chain
   // Preserve old suspended sequences verbatim. For an experienced
   // player, reconstruct a missing picture without scrambling the job.
   if(r.gaps){
    const index=friendCycle({seed:s.seed,day:visit},numbers(chain.length),871+id,0)
    for(let j=0;j<1+Number(older);j++){
     const gap=(index+j*2)%chain.length
     ask('steps','pathGone',chain[gap],chain,{gap,hint:cues[gap],size:width})
    }
   }else for(let i=0;i<chain.length;i++){
    ask('steps',older&&rank?(i?'pathFindNext':'pathFirst'):cues[i],chain[i],chain,
     {hint:cues[i],past:chain.slice(0,i),size:width})
   }
  }
  if(id===9){
   const set=pick(['bucket','apple','bottle','pear','truck','cherry','umbrella','hat','carrot','star','cheese','bell','leaf'],30)
   for(const k of set.slice(0,2+level))ask('shadow','pathOutline',k,set,{hint:'pathLineUp',size:level===2?4:width})
  }
  if(id===10){
   const more=!!rnd(2,30)
   for(let i=0;i<2+level;i++){
    const a=1+rnd(older?5:2,41+i),b=a+1+rnd(older?3:2,51+i)
    const large=more!==!!(i%2),c=a===1?b+1:a-1
    ask('compare',large?'pathMany':'pathFew','b'+(large?b:level===2&&c<a?c:a),['b'+a,'b'+b,...(level===2&&c<a?['b'+c]:[])],
     {large,size:level===2&&c<a?3:2,hint:i?'pathRows':large?'pathGreater':'pathLess'})
   }
  }
  if(id===12){
   const load=older?3:!visit?1:rank||visit%3!==0?2:1
   const pool=pick(destinations,32)
   const product=r.origin==='dock'?s.booklet?.p:r.origin==='order'?s.orders.find(o=>o.id===r.ref)?.p:null
   const sign=({0:'bottle',1:'strawberry',10:'peach',11:'cherry'})[product]
   if(sign){
    const at=pool.indexOf(sign)
    if(at>=0)pool.splice(at,1)
    pool.unshift(sign)
   }
   plan.stops=pool.slice(0,load)
   plan.choose=weather.snow?'pathSnowDrive':weather.rain?'pathRainDrive':'pathDrive'
   plan.route=pathWays[r.route]
   plan.reverse=older&&!!(rank||visit%3===1)
   if(older)plan.intro=plan.reverse?'pathAtDoor':'pathStack'
   else if(visit&&load>1)plan.intro='pathThirdWay'
   if(older)plan.reward=plan.reverse?'pathOrderOk':'pathTripDone'
   for(let i=0;i<load;i++){
    const key=plan.stops[load-1-i],rest=plan.stops.slice(0,load-1-i)
    const tell=['pathLast','pathMiddle','pathNearest'],show=['pathTipLast','pathTipMiddle','pathTipNear']
    // Keep every other remaining parcel visible before adding decoys.
    ask('cargo',plan.reverse?tell[i]:'pathTag',key,[...rest,...pool.slice(load,load+width-1-rest.length)],
     {slot:i,hint:plan.reverse?show[i]:'pathLabel'})
   }
   const lane=Math.max(0,r.route),stops=pick(numbers(load),58)
   const local=[['gate','hay','ducks'],['bridge','ducks','bell'],['bell','gate','ducks']][lane]
   const climate=r.dusk?'night':weather.snow?'snow':weather.rain?'drops':weather.night>.33||weather.fog?'night':null
   const events=pick(local,56+lane*3)
   if(climate)events.unshift(climate)
   const count=older&&(rank||climate)?2:1
   for(const [stop,key] of plan.stops.entries()){
    const encounter=stops.indexOf(stop)
    const event=encounter<count?events[encounter]:null
    if(event){
     const [answer,voice,hint,after]=roadside[event]
     ask('roadside',voice,answer,tools,{event,stop,hint,after})
    }
    ask('deliver','pathShop',key,pool,{stop,hint:'pathStreet',arrived:!!event})
   }
  }
  return plan
 }

 function pathStart(s,id,origin='free',ref){
  if(!D.young(s)||!range(id,12)||!['morning','free','book','dock','walk','order'].includes(origin))return false
  if(origin==='book'&&s.booklet?.page!=='hay'||origin==='dock'&&(s.booklet?.page!=='ride'||id!==12)||
     (origin==='morning'||origin==='walk'||origin==='order')&&!D.junior(s))return false
  if(origin==='order'&&id!==12||origin==='walk'&&id!==0)return false
  if(origin==='order'){
   const o=s.orders.find(o=>o.id===ref&&!o.trial)
   if(!o||s.today.load[ref]!==undefined||D.delivery(s,o).best.why)return false
  }
  if(origin==='walk'&&!D.cow(s,ref))return false
  const a=s.pathsBook??=emptyBook()
  if(a.run)return false
  a.run=makePath(s,id,origin)
  if(origin==='morning')a.opened=s.day
  if(origin==='order'||origin==='walk')a.run.ref=ref
  return true
 }
 function nextPhase(plan,r){
  const q=plan.steps[r.i]
  return q.type==='memory'||q.type==='echo'&&r.i===0?'look':
   q.type==='roadside'||q.type==='deliver'&&!q.arrived?'drive':'play'
 }
 // Exit is always available. Only the little delivery that started from the
 // book can turn the corresponding page, exactly once, including on skip.
 function pathExit(s){
  const run=s?.pathsBook?.run
  if(!run)return false
  delete s.pathsBook.run
  if(run.origin==='dock'&&s.booklet?.page==='ride'){
   if(run.route>=0)s.booklet.road=run.route
   D.littleAction(s,'ride')
   if(run.stage==='done')D.littleAction(s,'shop')
  }
  return true
 }
 function pathStep(s,action,arg){
  const a=s?.pathsBook,r=a?.run
  if(!r||!D.young(s)||r.day!==s.day||r.stage==='done')return false
  const p=pathPlan(s,r),q=p.steps[r.i]
  if(action==='begin'&&r.stage==='intro'){
   r.stage=r.id===12?'roads':nextPhase(p,r)
   return true
  }
  if(action==='dusk'&&r.stage==='roads'&&r.id===12&&r.origin!=='order'&&p.weather.season===3){
   r.dusk=!r.dusk
   return true
  }
  if(action==='route'&&r.stage==='roads'&&range(arg,2)){
   r.route=arg;r.stage='play'
   return true
  }
  if(action==='ready'&&r.stage==='look'){
   r.stage='play';return true
  }
  if(action==='arrive'&&r.stage==='drive'){
   r.stage='play';return true
  }
  if(r.stage!=='play')return false
  if(action==='hint'){
   r.asked=r.guided=r.help=true
   if(q.type==='memory'||q.type==='echo')r.stage='look'
   return true
  }
  if(action!=='answer'||!q.opts.includes(arg))return false
  if(arg!==q.key){
   r.miss=Math.min(2,r.miss+1)
   r.slips=Math.min(2,(r.slips??Number(r.guided))+1)
   r.guided=true
   if(D.pointsOut(s)&&r.miss>=2)r.help=true
   return 'retry'
  }
  r.i++;r.miss=0;r.help=false
  if(r.i<p.steps.length){
   r.stage=nextPhase(p,r);return true
  }
  // No resource, timer, animal or money is tied to a practice response.
  // A skill can change the next problem, never the postcard or its value.
  r.stage='done'
  const id=r.id
  a.visits[id]=Math.min(99999999,a.visits[id]+1)
  if(a.seasons.every(mask=>mask===15)){
   a.circle=(a.circle||0)|1<<id
   if(a.circle===8191){
    a.circles=Math.min(99999999,1+(a.circles||0))
    a.circle=0
   }
  }
  a.seasons[id]|=1<<p.weather.season
  a.prints??=numbers(52).fill(null)
  a.prints[id*4+p.weather.season]??=pathStamp(p,r)
  // Older suspended runs only have the guided boolean. Keep their
  // existing rule, and distinguish a single self-correction from help.
  const change=r.asked||r.slips>=2||r.guided&&r.slips===undefined?-1:r.slips===1?0:1
  a.skill[id]=Math.max(0,Math.min(3,a.skill[id]+change))
  // Only a live order opened from its order sheet can use the loading
  // practice. D.prepare owns the once-only discount. Never ship on a quiz.
  if(r.origin==='order')D.prepare(s,r.ref,'load',100,p.route)
  if(r.route>=0)a.roads[r.route]=Math.min(99999999,a.roads[r.route]+1)
  if(id===pathToday(s))a.lastDay=s.day
  return 'won'
 }
 // A tune stores at most eight note numbers, never microphone audio.
 function tune(s,key){
  if(!D.young(s)||!(key==='undo'||key==='clear'||notes.includes(key)))return false
  const a=s.pathsBook??=emptyBook(),seq=a.song??=[]
  if(key==='undo')seq.pop()
  else if(key==='clear')seq.length=0
  else{
   seq.push(notes.indexOf(key))
   if(seq.length>8)seq.shift()
  }
  return true
 }
 function pathValid(s){
  const a=s.pathsBook
  if(a===undefined)return true
  const arr=(xs,n,limit)=>Array.isArray(xs)&&xs.length===n&&numbers(n).every(i=>range(xs[i],limit))
  if(!D.young(s)||!a||Array.isArray(a)||!arr(a.visits,13,99999999)||!arr(a.seasons,13,15)||!arr(a.skill,13,3)||!arr(a.roads,3,99999999)||!range(a.lastDay,s.day))return false
  if(a.circle!==undefined&&(!range(a.circle,8190)||a.seasons.some(mask=>mask!==15)))return false
  if(a.circles!==undefined&&(!range(a.circles,99999999)||a.circle===undefined))return false
  if(a.prints!==undefined){
   if(!Array.isArray(a.prints)||a.prints.length!==52)return false
   for(const [j,v] of a.prints.entries()){
    if(v===null)continue
    const i=Math.floor(j/4),season=j%4
    if(!(a.seasons[i]&(1<<season))||!v||Array.isArray(v)||!range(v.day,s.day)||v.day<1||
       D.seasonFor(v.day)!==season||!range(v.sky,3)||!stamps.includes(v.sign)||
       (i===12?!range(v.road,2)||!a.roads[v.road]:v.road!==-1))return false
   }
  }
  if(a.song!==undefined&&(!Array.isArray(a.song)||a.song.length>8||!arr(a.song,a.song.length,3)))return false
  if(a.opened!==undefined&&(!D.junior(s)||!range(a.opened,s.day)))return false
  if(a.seasons.some((v,i)=>!!v!==!!a.visits[i]||a.skill[i]>a.visits[i]))return false
  const r=a.run
  if(r===undefined)return true
  if(!r||Array.isArray(r)||!range(r.id,12)||!range(r.i,9)||!range(r.miss,2)||!range(r.minute,839)||!range(r.visit,99999999)||
    !range(r.rank,1)||!(r.route===-1||range(r.route,2))||r.day!==s.day||typeof r.help!=='boolean'||
    typeof r.guided!=='boolean'||!['intro','roads','look','drive','play','done'].includes(r.stage))return false
  if(r.gaps!==undefined&&(r.gaps!==true||!r.rank||![8,11].includes(r.id)))return false
  if(r.slips!==undefined&&(!range(r.slips,2)||r.slips<r.miss)||r.asked!==undefined&&typeof r.asked!=='boolean')return false
  if(r.dusk!==undefined&&(typeof r.dusk!=='boolean'||r.id!==12||r.origin==='order'||D.seasonFor(s.day)!==3))return false
  if(s.booklet?!['book','dock','free'].includes(r.origin):!['morning','free','walk','order'].includes(r.origin))return false
  if(r.origin==='dock'&&(r.id!==12||s.booklet.page!=='ride')||r.origin==='book'&&s.booklet.page!=='hay'||
    r.origin==='order'&&r.id!==12||r.origin==='walk'&&r.id!==0)return false
  if(r.origin==='order'&&(!s.orders.some(o=>o.id===r.ref&&!o.trial)||!range(r.ref,s.seq))||
    r.origin==='walk'&&!D.cow(s,r.ref))return false
  if(r.stage==='roads'&&r.id!==12||(r.route>=0)!==(r.id===12&&!['intro','roads'].includes(r.stage)))return false
  const p=pathPlan(s,r),q=p.steps[r.i]
  if(!range(r.i,p.steps.length)||(!q)!==(r.stage==='done'))return false
  if(r.stage==='look'&&!['echo','memory'].includes(q.type)||r.stage==='drive'&&
    (q.type!=='roadside'&&q.type!=='deliver'||q.arrived))return false
  if(r.stage!=='done'&&r.rank!==nextLevel(a,r.id)||r.minute!==s.today.minutes)return false
  if(!r.guided&&(r.miss||r.help)||r.stage==='done'&&(r.miss||r.help))return false
  if(r.origin==='order'&&r.stage!=='done'&&s.today.load[r.ref]!==undefined)return false
  if(['intro','roads'].includes(r.stage)&&r.i)return false
  return a.visits[r.id]===Math.min(99999999,r.visit+Number(r.stage==='done'))
 }
 return {albumGoal,tune,friendCycle,reunion,cardCounts,pathStamp,pastCard,pathNames,pathWays,pathToday,pathAlbum,pathPlan,pathStart,pathStep,pathExit,pathValid,makePath}
}
if(typeof module!=='undefined')module.exports=DairyTrails
