// Play style belongs to a single farm. Nothing here infers or stores the player's age.
function DairyModes(D){
 'use strict'
 const styles=['little','junior','classic','expert']
 const style=s=>s?.play||'classic'
 const tracks=[0,1,10,11]
 const pages=['stroke','hay','treat','wash','milk','berry','fill','pack','ride','shop','star','recipe']
 const times=[0,46,86,112,157,281,346,437,493,578,654,0]
 const junior=s=>style(s)==='junior'
 const young=s=>junior(s)||style(s)==='little'
 const narrates=s=>s?.narrate??young(s)
 const pointsOut=s=>s?.spotlight??young(s)
 function preparePlay(s,mode){
  if(!styles.includes(mode))return
  s.play=mode
  if(young(s))s.speed=0
  if(mode==='little'){
   s.booklet={page:'stroke',n:0,p:0,delivered:[0,0,0,0]}
   // Here the shop is a friend. No commercial orders, bills, spoilage or deadlines.
   s.orders=[];s.guide=false
  }
 }
 // Activity preferences are independent of the farm rules. Legacy farms
 // retain their style if play or any of these optional fields are absent.
 const adult=s=>style(s)==='classic'||style(s)==='expert'
 const challengeLevels=['easy','normal','hard']
 const difficulty=(s,key)=>s?.challenge?.[key]||(young(s)?'easy':style(s)==='expert'?'hard':'normal')
 function setDifficulty(s,key,level){
  if(!adult(s)||!['milk','questions'].includes(key))return false
  if(level==='auto'){
   if(s.challenge)delete s.challenge[key]
   if(!Object.keys(s.challenge||{}).length)delete s.challenge
   return true
  }
  if(!challengeLevels.includes(level))return false
  s.challenge={...s.challenge,[key]:level}
  return true
 }
 // Stage a change on a private copy. No day transition, stream, spending,
 // repricing of an existing job, or reset of a cow's progress.
 function changeStyle(state,mode){
  if(!adult(state)||!['classic','expert'].includes(mode)||style(state)===mode)return null
  const s=JSON.parse(JSON.stringify(state)),t=s.today
  if(mode==='classic'){
   // Remember today's agreement, including a pending choice for tomorrow.
   // Once production has started it stays binding even in classic mode.
   t.agreement={grid:t.grid||'flat',delta:t.energyDelta||0}
   if(s.nextGrid)t.agreement.next=s.nextGrid
   delete t.grid;delete t.energyDelta;delete s.nextGrid
  }else if(t.agreement){
   t.grid=t.agreement.grid;t.energyDelta=t.agreement.delta
   if(t.agreement.next)s.nextGrid=t.agreement.next
   delete t.agreement
  }
  s.play=mode
  return s
 }
 const tinyRecipes=s=>tracks.slice(0,Math.min(4,s.day))
 // A suggestion can never lock a recipe, spend money or change rewards.
 // The third and fourth visits introduce the two new fruit cards. Then a
 // four-day rotation visits each flavour once, without repeating yesterday.
 function littleWish(s){
  if(!s?.booklet||s.day<3)return null
  if(s.day===3)return 10
  if(s.day===4)return 11
  return D.friendCycle(s,tracks,739,5,11)
 }
 function littleChoice(s){
  const a=s.booklet
  switch(a.page){
   case 'treat':{
    if(s.day>=5)return D.friendCycle(s,['apple','carrot','pear','pumpkin'],743,5,D.roll(s.seed,570)<.5?'carrot':'apple')
    return (D.roll(s.seed,570)<.5)===!!(s.day%2)?'apple':'carrot'
   }
   case 'berry':return ({1:'strawberry',10:'peach',11:'cherry'})[a.p]
   case 'milk':case 'fill':return (a.page==='milk'?'drop':'cup')+[0,1,2].find(i=>!(a.touched&1<<i))
   default:return a.page
  }
 }
 function littleDeck(s,values,salt){
  // Rotate the correct answer to a different position from yesterday.
  const key=littleChoice(s)
  // Preserve three slots even if an old apple/carrot deck meets a new wish.
  // After the first four days, the same pair can hide either answer.
  let rest=values.filter(v=>v!==key)
  if(s.booklet.page==='treat'&&s.day>=5){
   const other=['apple','carrot','pear','pumpkin'].filter(v=>v!==key)
   rest=['hay',other[Math.floor(D.roll(s.seed,s.day,salt,498)*other.length)]]
  }
  if(D.roll(s.seed,s.day,salt,497)>.5)rest.reverse()
  const pos=d=>(Math.floor(D.roll(s.seed,salt)*values.length)+d)%values.length
  const slot=s.day>=6?D.friendCycle(s,values.map((_,i)=>i),salt+490,6,pos(5)):pos(s.day)
  rest.splice(slot,0,key)
  return rest
 }
 // One optional riddle at a time. No simulation clock, money, rewards or
 // random streams are involved. Reopening the same prompt keeps the answer.
 const heard=['stroke','ride','wash'],seen=['carrot','apple','hay','strawberry','peach','cherry','mill','tractor','bucket','bottle','shed','shop']
 function littlePuzzle(s,round=0,canHear=true){
  // The last *solved* card survives the day boundary, including when
  // the next play session uses a different sound preference.
  const index=(s.day-1)*29+round,listen=!!canHear&&index%2===0
  const pool=listen?heard:seen
  // Shuffle complete picture and listening decks independently. Pin
  // distinct last cards so the next deck cannot repeat the preceding one.
  // A card can be reconstructed without replaying all previous rounds.
  const nCards=pool.length,a=s.booklet
  // A sound toggle changes the type of the next card. It must never
  // advance the other deck or silently consume a picture.
  const live=round===(a?.puzzles||0),ears=a?.ears||0
  const serial=live?(listen?ears:round-ears):canHear?Math.floor(round/2):round
  const cycle=Math.floor(serial/nCards),pos=serial%nCards,salt=listen?591:592
  const first=D.friendCycle(s,pool,salt,1)
  const tomorrow=D.friendCycle({seed:s.seed,day:s.day+1},pool,salt,1)
  const edge=i=>i?D.friendCycle({seed:s.seed,day:i},pool,salt+53*s.day,1,tomorrow):tomorrow
  const last=edge(cycle),deck=pool.filter(k=>k!==last)
  for(let i=deck.length-1;i>0;i--){
   const j=Math.floor(D.roll(s.seed,s.day,salt,cycle,i)*(i+1))
   ;[deck[i],deck[j]]=[deck[j],deck[i]]
  }
  const start=cycle?Number(deck[0]===edge(cycle-1)):deck.indexOf(first)
  ;[deck[0],deck[start]]=[deck[start],deck[0]]
  deck.push(last)
  // If yesterday ended on today's first card, move it to the SECOND
  // position of the same deck. A one-card substitution would repeat a
  // later answer before the cycle was complete.
  const previous=round?a?.prior:a?.lastPuzzle
  if(!cycle&&deck[0]===previous)[deck[0],deck[1]]=[deck[1],deck[0]]
  const correct=deck[pos]
  const others=pool.filter(k=>k!==correct)
  const choices=[]
  const n=s.day===1&&round===0?2:3
  for(let i=0;i<n-1;i++)choices.push(others.splice(Math.floor(D.roll(s.seed,611,index,i)*others.length),1)[0])
  const position=n===3&&!round?D.friendCycle(s,[0,1,2],619,1):Math.floor(D.roll(s.seed,s.day,round,619)*n)
  choices.splice(position,0,correct)
  return {listen,choices,correct}
 }
 function solveRiddle(s,round,canHear,key){
  if(!s.booklet||s.booklet.page!=='star'||round!==(s.booklet.puzzles||0)||littlePuzzle(s,round,canHear).correct!==key)return false
  const a=s.booklet
  if(!round&&a.lastPuzzle)a.prior=a.lastPuzzle
  if(canHear&&((s.day-1)*29+round)%2===0)a.ears=(a.ears||0)+1
  a.lastPuzzle=key
  a.puzzles=(round+1)%100000000
  if(!a.puzzles){delete a.ears;delete a.prior}
  return true
 }
 function littleAction(s,key){
  if(style(s)!=='little'||!s.booklet)return false
  const c=s.cows[0],a=s.booklet,was=a.page
  const to=page=>{a.page=page;a.n=0;delete a.touched;s.today.minutes=times[pages.indexOf(page)];return true}
  if(was==='recipe'){
   if(!tinyRecipes(s).includes(key))return false
   a.p=key
   return to('stroke')
  }
  if(was==='milk'||was==='fill'){
   const i=[0,1,2].find(i=>key===(was==='milk'?'drop':'cup')+i)
   if(i===undefined||a.touched&1<<i)return false
   a.touched=(a.touched||0)|1<<i
  }else if(key!==littleChoice(s))return false
  switch(was){
   case 'stroke':
    c.lastCare=s.day;c.trust=Math.min(100,c.trust+4)
    return to('hay')
   case 'hay':return to('treat')
   case 'treat':c.mood=100;c.lastFeed=s.day;return to('wash')
   case 'wash':return to('milk')
   case 'milk':
    if(++a.n<3)return true
    c.lastMilk=s.day
    return to(a.p===0?'fill':'berry')
   case 'berry':return to('fill')
   case 'fill':return ++a.n<3||to('pack')
   case 'pack':return to('ride')
   case 'ride':return to('shop')
   case 'shop':
    a.delivered[tracks.indexOf(a.p)]++
    return to('star')
   case 'star':
    if(s.day>=9999999)return false
    delete a.road;delete a.puzzles;delete a.ears;delete a.prior
    if(s.pathsBook)delete s.pathsBook.run
    s.day++;s.nextStory.day=s.day+4
    return to('recipe')
   default:return false
  }
 }
 // Each stamp records the day on which a real action was completed. A
 // neighbour can adopt a cow later without taking a sticker back.
 function discoveries(s){
  const done=[s.total.deals>=1,s.cows.length>=2,s.today.cut,s.total.ship>=3,s.buildings.works>0,s.buildings.lab>0,s.recipes.length>1]
  return done.map((ok,i)=>s.discovery?.[i]||(ok?s.day:0))
 }
 function collectDiscoveries(s){
  if(!junior(s))return
  const marks=discoveries(s)
  if(marks.some(Boolean))s.discovery=marks
 }
 return {adult,difficulty,challengeLevels,setDifficulty,changeStyle,discoveries,collectDiscoveries,styles,style,young,junior,narrates,pointsOut,preparePlay,riddleKeys:[...heard,...seen],tinyTracks:tracks,tinyPages:pages,tinyTimes:times,tinyRecipes,littleWish,littleChoice,littleDeck,littleAction,littlePuzzle,solveRiddle}
}
if(typeof module!=='undefined')module.exports=DairyModes
