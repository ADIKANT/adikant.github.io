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
 const tinyRecipes=s=>tracks.slice(0,Math.min(4,s.day))
 // A suggestion can never lock a recipe, spend money or change rewards.
 // The third and fourth visits introduce the two new fruit cards. Then a
 // four-day rotation visits each flavour once, without repeating yesterday.
 function littleWish(s){
  if(!s?.booklet||s.day<3)return null
  if(s.day===3)return 10
  if(s.day===4)return 11
  const direction=D.roll(s.seed,628)<.5?1:-1
  const first=d=>tracks[(Math.floor(D.roll(s.seed,629)*3)+direction*((d-5)%4)+4)%4]
  return s.day<17||!s.pathsBook?first(s.day):D.friendCycle(s,tracks,739,17,first(16))
 }
 function littleChoice(s){
  const a=s.booklet
  switch(a.page){
   case 'treat':{
    if(s.day>14&&s.pathsBook)return D.friendCycle(s,['apple','carrot'],743,15)
    return (D.roll(s.seed,570)<.5)===!!(s.day%2)?'apple':'carrot'
   }
   case 'berry':return ({1:'strawberry',10:'peach',11:'cherry'})[a.p]
   case 'milk':case 'fill':return (a.page==='milk'?'drop':'cup')+[0,1,2].find(i=>!(a.touched&1<<i))
   default:return a.page
  }
 }
 function littleDeck(s,values,salt){
  // Rotate the correct answer to a different position from yesterday.
  const key=littleChoice(s),rest=values.filter(v=>v!==key)
  if(D.roll(s.seed,s.day,salt,497)>.5)rest.reverse()
  const pos=d=>(Math.floor(D.roll(s.seed,salt)*values.length)+d)%values.length
  const slot=s.day>14&&s.pathsBook?D.friendCycle(s,values.map((_,i)=>i),salt+490,15,pos(14)):pos(s.day)
  rest.splice(slot,0,key)
  return rest
 }
 // One optional riddle at a time. No simulation clock, money, rewards or
 // random streams are involved. Reopening the same prompt keeps the answer.
 function littlePuzzle(s,round=0,canHear=true){
  const index=(s.day-1)*3+round,listen=!!canHear&&index%2===0
  const pool=listen?['stroke','ride','wash']:['carrot','apple','hay','strawberry','peach','cherry','mill','tractor','bucket','bottle','shed','shop']
  const offset=Math.floor(D.roll(s.seed,579,listen?1:0)*pool.length)
  const correct=pool[(Math.floor(index/2)+offset+(canHear?0:Math.ceil(index/2)))%pool.length]
  const others=pool.filter(k=>k!==correct)
  const choices=[]
  const n=s.day===1&&round===0?2:3
  for(let i=0;i<n-1;i++)choices.push(others.splice(Math.floor(D.roll(s.seed,611,index,i)*others.length),1)[0])
  choices.splice((index+Math.floor(D.roll(s.seed,619)*n))%n,0,correct)
  return {listen,choices,correct}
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
    delete a.road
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
 return {discoveries,collectDiscoveries,styles,style,young,junior,narrates,pointsOut,preparePlay,tinyTracks:tracks,tinyPages:pages,tinyTimes:times,tinyRecipes,littleWish,littleChoice,littleDeck,littleAction,littlePuzzle}
}
if(typeof module!=='undefined')module.exports=DairyModes
