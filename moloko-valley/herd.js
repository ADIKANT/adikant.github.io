// One cow, one set of daily actions. Milk is committed to a tanker before it becomes stock.
const DairyHerd=E=>{
 const {clamp,roll,sum,book,note,breeds,names,buildings}=E
 const herd=s=>s.cows.length
 const beds=s=>[0,2,5,12][s.buildings.barn]
 const cow=(s,id)=>s.cows.find(c=>c.id===id)
 const cowLevel=c=>1+[12,35,72,125].filter(x=>c.xp>=x).length
 const points=c=>cowLevel(c)-1-sum(c.skills,x=>x)
 const validScore=v=>Number.isInteger(v)&&v>=0&&v<=100
 // The preview, purchase and calf use this same draw. Never reroll on load.
 const snackIds=E.snacks.map((_,i)=>i)
 function newFavorite(s,breed,id=s.nextCow){
  if(!s.cows.length&&id===1&&breed<3){
   // Across the three portraits offer a carrot exactly once and
   // two different alternatives. Stable even when browsing backwards.
   const carrot=Math.floor(roll(s.seed,id,0,1609)*3)
   if(breed===carrot)return 1
   const others=snackIds.filter(k=>k!==1).sort((a,b)=>roll(s.seed,id,a,1611)-roll(s.seed,id,b,1611))
   return others[breed-(breed>carrot?1:0)]
  }
  const counts=snackIds.map(k=>s.cows.filter(c=>c.favorite===k).length)
  if(s.cows.length&&counts[1]===0)return 1
  // Cover the whole herd first. After that let a new breed discover a
  // taste already common in a legacy herd, without piling onto outliers.
  const floor=Math.min(...counts)
  const candidates=snackIds.filter(k=>counts[k]<=floor+Number(floor>0))
  const kin=snackIds.map(k=>s.cows.filter(c=>c.breed===breed&&c.favorite===k).length)
  const minKin=Math.min(...candidates.map(k=>kin[k]))
  const available=candidates.filter(k=>kin[k]===minKin)
  const minHerd=Math.min(...available.map(k=>counts[k]))
  const pool=available.filter(k=>counts[k]===minHerd)
  return pool[Math.floor(roll(s.seed,id,breed,1609)*pool.length)]
 }
 // Relatives on the same farm have distinct habits. The preview is a
 // pure calculation, independent of the order in which breeds were viewed.
 function character(s,breed,id=s.nextCow){
  const kin=s.cows.filter(c=>c.breed===breed)
  const counts=E.personalities.map((_,i)=>kin.filter(c=>c.temper===i).length)
  const rare=counts.map((_,i)=>i).filter(i=>counts[i]===Math.min(...counts))
  const offset=!s.cows.length&&id===1?breed:0
  return {favorite:newFavorite(s,breed,id),temper:rare[(Math.floor(roll(s.seed,id,143)*rare.length)+offset)%rare.length]}
 }
 function setFavorite(s,id,food){
  const c=cow(s,id)
  if(!c||!snackIds.includes(food)||s.pasture||c.favorite===food)return false
  c.favorite=food
  return true
 }
 function makeCow(s,breed,name,coat=0){
  const id=s.nextCow++,b=breeds[breed]
  return {id,breed,coat,basis:0,name:E.clean(name,18)||E.nickname(s,id),trust:45,mood:80,health:100,xp:0,skills:[0,0,0],
   ...character(s,breed,id),litres:0,record:0,bought:s.day,lastMilk:0,lastFeed:0,lastCare:0,lastRest:0,
   meals:0,unfed:0,lastYield:0,quality:0}
 }
 const atMax=(s,key)=>s.buildings[key]>=buildings[key].cost.length
 const barnFull=s=>atMax(s,'barn')&&herd(s)>=beds(s)
 const barnRoom=s=>barnFull(s)?'Все '+beds(s)+' мест заняты. Это самый большой коровник.':'Расширьте коровник'
 function purchaseInfo(s,b){
  const price=breeds[b]?.cost
  return {price,...character(s,b),why:!breeds[b]?'Выберите породу':s.day===1&&!s.total.ship?'Сначала доставьте первый ящик':
   herd(s)>=beds(s)?barnRoom(s):s.cash<price?'Не хватает денег':s.cash-price<360&&!E.boxes(s)&&!s.due.length?'Оставьте 360 ₽ на розлив':''}
 }
 function purchase(s,b,name,coat=0){
  if(!Number.isInteger(b)||!Number.isInteger(coat)||coat<0||coat>3||purchaseInfo(s,b).why)return false
  const c=makeCow(s,b,name,coat)
  c.basis=breeds[b].cost;s.cows.push(c);book(s,-breeds[b].cost,'В стаде, '+c.name,'asset')
  s.xp+=20;s.today.milked=false
  if(s.staff[0]&&!E.shift(s).pause&&s.today.minutes<795)E.auto(s)
  return true
 }
 function skill(s,id,k){
  const c=cow(s,id)
  if(!c||![0,1,2].includes(k)||points(c)<1)return false
  c.skills[k]++;return true
 }
 function pet(s,id){
  const c=cow(s,id)
  if(!c||c.lastCare===s.day)return false
  E.rememberCow(s,id);c.lastCare=s.day;c.trust=Math.min(100,c.trust+(c.temper===0?6:4));c.xp+=2;c.mood=Math.min(100,c.mood+6)
  s.xp+=3;return true
 }
 function rest(s,id){
  const c=cow(s,id)
  if(!c||c.lastRest===s.day||s.cash<95||c.health===100&&c.mood>=95)return false
  book(s,-95,'Уход, '+c.name);s.today.extra+=95;c.lastRest=s.day
  c.health=Math.min(100,c.health+20);c.mood=Math.min(100,c.mood+12)
  return true
 }
 const feedNeed=(s,animals=s.cows)=>s.pasture?0:sum(animals,c=>c.lastFeed===s.day?0:breeds[c.breed].feed)
 const unmilked=s=>s.pasture?[]:s.cows.filter(c=>c.lastMilk!==s.day&&!(s.movingCow?.day<s.day&&c.id===s.movingCow.id))
 // Finish care already in progress, then give quieter cows a turn. Never
 // change the breeding roster or the stored array when sorting the care view.
 function careNext(s){
  const list=unmilked(s).filter(c=>!milkInfo(s,c.id).why)
  const saved=list.find(c=>c.id===E.shift(s).care)
  if(saved)return saved
  if(!E.junior(s))return list[0]
  const started=c=>Number(c.lastFeed===s.day)*2+Number(c.lastCare===s.day)
  return list.sort((a,b)=>started(b)-started(a)||a.trust-b.trust||(a.lastCare||0)-(b.lastCare||0)||a.xp-b.xp||a.id-b.id)[0]
 }
 function feedCow(s,id,score=0,meal=null){
  const c=cow(s,id)
  if(!c||s.pasture||c.lastFeed===s.day||!validScore(score)||c.lastMilk===s.day||!s.buildings.barn)return false
  const n=breeds[c.breed].feed
  if(s.feed<n)return false
  const cost=Math.round(s.feedValue*n/s.feed)
  s.feed-=n;s.feedValue-=cost;c.meals=cost;c.forage=s.feedGrade??92;c.lastFeed=s.day;c.unfed=0
  c.trust=Math.min(100,c.trust+1+Math.floor(score/25))
  c.mood=Math.min(100,c.mood+Math.round(2+score*.12));c.treat=score
  c.xp+=score>=70?3:1;s.xp+=score>=70?5:2
  if(meal&&meal.day===s.day&&E.adult(s))c.breakfastLog=[...(c.breakfastLog||[]),{...meal}].slice(-9)
  s.today.fed++;s.today.farmCost+=cost;return true
 }
 // The visit is a daily choice for one animal. Its bonus stays bound to
 // tomorrow's milking, including when the player delegates it to Nina.
 const showCandidate=s=>s.cows.slice().sort((a,b)=>b.trust-a.trust||b.mood-a.mood||b.health-a.health||a.id-b.id)[0]
 const walkNames=['Клеверный луг','Яблоневый сад','Тихий двор']
 // Only offers we can actually deliver today are eligible. An empty field
 // must never send a player back to a hungry herd with no new action.
 function carePlan(s){
  const rest=unmilked(s),need=feedNeed(s,rest),shortage=Math.max(0,need-s.feed)
  const c=careNext(s),hay=E.harvestInfo(s),truck=s.jobs.find(j=>j.kind==='feed'&&j.end<s.day*840)
  const offer=E.buyInfo(s,0,'feed',1)
  const plan=(kind,action,data={})=>({kind,action,shortage,need,cow:c,...data})
  if(!rest.length)return plan('done',null)
  if(shortage&&c?.lastFeed!==s.day){
   if(truck)return plan('wait','fast',{until:truck.end,qty:truck.qty})
   if(!hay.why&&hay.today)return plan('harvest','field',{hay})
   if(!offer.why&&offer.day===s.day&&s.today.minutes+15<840)return plan('buy','buy:feed',{offer})
  }
  if(c)return plan('cow','cow:'+c.id)
  if(rest.some(a=>a.lastFeed===s.day||breeds[a.breed].feed<=s.feed)){
   const milk=s.jobs.find(j=>j.kind==='raw'&&j.end<s.day*840)
   return milk?plan('waitMilk','fast',{until:milk.end,qty:milk.qty}):plan('tank',E.raw(s)?'factory':'warehouse')
  }
  return s.today.minutes+15>=840?plan('late','end'):plan('funds','finance',{offer})
 }
 // The same five foods turn up in a different order for each group of cows.
 // Current wishes are independent of purchases and of changes in herd order.
 function treatToday(s,c){
  const n=snackIds.length,slot=(c.id-1)%n,first=c.id-slot
  const deck=i=>snackIds.slice().sort((a,b)=>roll(s.seed,471,first,i,a)-roll(s.seed,471,first,i,b))
  const d=s.day+n-2,cycle=Math.floor(d/n),order=deck(cycle)
  // The two untouched tail cards are reconstructible without storing a
  // deck. Even at a boundary (including day 1) no wish repeats within 3 days.
  if(cycle){
   const previous=deck(cycle-1)
   for(let i=0;i<2;i++){
    const avoid=previous.slice(i-2)
    const choice=order.findIndex((v,k)=>k>=i&&!avoid.includes(v))
    ;[order[i],order[choice]]=[order[choice],order[i]]
   }
  }
  const step=1+Math.floor(roll(s.seed,472,first)*(n-1))
  const food=(order[d%n]+slot*step)%n
  const recent=c.breakfastLog?.slice(-3),last=recent?.at(-1)
  if(last?.day===s.day)return last.requested
  if(recent?.slice(-2).some(a=>a.requested===food))return order.find(k=>!recent.some(a=>a.requested===k))
  return food
 }
 function walkEffect(s,c){
  if(!c||c.nextMeal?.day!==s.day)return null
  const without=milkFactors(s,{...c,nextMeal:null}),after=milkFactors(s,c)
  return {id:c.id,place:s.walk?.id===c.id?s.walk.place:null,liters:after.liters-without.liters,
   grade:after.quality-without.quality,quality:after.quality,fat:Math.round((after.fat-without.fat)*10)/10}
 }
 function walkInfo(s,id,place){
  const c=cow(s,id)
  if(!c||!Number.isInteger(place)||!walkNames[place])return {why:'Выберите место'}
  const w=E.climate(s),shelter=w.rain||w.snow||w.night>.4
  const best=shelter?2:w.temp>=25?1:0
  const likes=(c.temper+c.breed)%3===place,bonus=(best===place?1:0)+(likes?1:0)
  const liters=[3,1,0][place]+(place===0?bonus:0)
  const grade=[0,4,1][place]+(place===1?bonus:0)
  const fat=place===1?.3+E.district(s,1)*.1:0
  const health=place===2?10+bonus*3:0,trust=2+bonus+(place===2?3:0)
  const xp=4+bonus*2
  return {place,likes,ideal:best===place,liters,grade,fat:Math.round(fat*10)/10,health,trust,xp,
   why:s.day<4?'Прогулки откроются на четвертый день':s.walk?.day===s.day?'Уже гуляли сегодня':c.lastMilk!==s.day?'Сначала подоите буренку':''}
 }
 function stroll(s,id,place){
  const a=walkInfo(s,id,place)
  if(a.why)return false
  const c=cow(s,id)
  c.trust=clamp(c.trust+a.trust,0,100);c.mood=clamp(c.mood+8,0,100);c.health=clamp(c.health+a.health,0,100)
  c.outings=(c.outings||0)+1;c.xp+=a.xp
  s.walk={id,day:s.day,place,xp:a.xp};s.xp+=a.xp
  c.nextMeal={day:s.day+1,liters:a.liters,grade:a.grade,fat:a.fat}
  const rewards=[a.liters?'к удою +'+a.liters+' л':'',a.grade?'к качеству +'+a.grade:'',a.fat?'к жирности +'+String(a.fat).replace('.',',')+' п. п.':''].filter(Boolean)
  E.rememberCow(s,c.id)
  note(s,c.name+', '+walkNames[place]+'. Завтра '+rewards.join(', ')+(a.fat?'':'.'),'cow',{cow:c.id})
  return true
 }
 function milkFactors(s,c,score=0,gold=0){
  const b=breeds[c.breed],weather=E.climate(s,180),m=E.mods(s)
  const comfort=s.buildings.barn,hot=weather.temp>=28||m.hot,cold=weather.temp<=0
  const resistance=Math.min(1,c.skills[2]*.23+(c.breed===2?.5:c.breed===4&&cold?1:0)+(comfort-1)*.25)
  const hardship=(m.yield&&m.yield<1?1-m.yield:hot?.1:cold?.09:weather.rain&&c.breed!==2?.035:0)
  const trust=(c.trust-45)*.0025,care=(c.mood-80)*.002+(c.health-100)*.003
  const food=c.lastFeed===s.day?(c.treat||0)*.00085+((c.forage??92)-92)*.003:0
  const facility=Math.max(0,comfort-1)*.045+c.skills[0]*.055
  const climate=Math.max(0,(m.yield||1)-1)-hardship*(1-resistance)
  const bonus=score*.0008+gold*.005
  const base=1+trust+care+food+facility+climate
  const coefficient=clamp(base+bonus,.64,1.58),capped=base+bonus>=1.58
  const outing=c.nextMeal?.day===s.day?c.nextMeal:null
  const volume=value=>Math.max(s.day<=3?20:1,Math.round(b.yieldL*value)+(outing?.liters||0))
  // If the sixth centre is lost at the cap or in rounding, give it
  // back once. The same six beats with five centres are the comparison.
  const mastery=gold===6&&score===100&&volume(coefficient)===volume(clamp(base+(score*.0008+5*.005),.64,1.58))?1:0
  const liters=volume(coefficient)+mastery
  const quality=clamp(Math.round(89+trust*30+care*24+food*27+score*.03+(c.lastCare===s.day?4:0)+c.skills[1]*3+comfort+(outing?.grade||0)),60,100)
  return {coefficient,liters,quality,capped,mastery,fat:Math.round((b.fat+(outing?.fat||0))*10)/10,trust,care,food,facility,climate,bonus}
 }
 // A new breakfast can raise the base yield before the milking bonus.
 function afterBreakfast(s,id,score=100){
  const c=cow(s,id)
  if(!c)return null
  const next={...s,today:{...s.today},cows:s.cows.map(x=>x===c?{...x}:x)}
  if(!feedCow(next,id,score))return null
  return milkInfo(next,id)
 }
 function milkInfo(s,id=null,score=0,gold=0){
  const list=unmilked(s).filter(c=>id==null||id===c.id)
  const feed=feedNeed(s,list)
  let cashFeed=s.feedValue,kg=s.feed
  const rows=list.map(c=>{
   let cost=c.meals,preview=c
   if(c.lastFeed!==s.day){
    const amount=breeds[c.breed].feed
    cost=Math.round(cashFeed*amount/Math.max(1,kg));cashFeed-=cost;kg-=amount
    preview={...c,treat:0,forage:s.feedGrade??92,lastFeed:s.day,trust:Math.min(100,c.trust+1),mood:Math.min(100,c.mood+2)}
   }
   return {id:c.id,cost,...milkFactors(s,preview,score,gold)}
  })
  const free=E.tank(s)-E.raw(s)-E.reserved(s,'raw')
  // The minigame may improve a previously valid milking by a few litres.
  // Keep its full quality, trust and XP rewards even when the last bonus litre cannot fit.
  let excess=0
  const base=score>0?milkInfo(s,id):null
  if(base&&!base.why){
   let room=free-base.qty
   for(const [i,r] of rows.entries()){
    const gain=Math.max(0,r.liters-base.rows[i].liters),lost=Math.max(0,gain-room)
    r.liters-=lost;excess+=lost;room-=gain-lost
   }
  }
  const qty=sum(rows,c=>c.liters),cost=sum(rows,c=>c.cost)
  // Use the same base volumes for grading the herd at every calibration.
  // An extra litre from a lower grade cow cannot downgrade a better score.
  const quality=Math.round(rows.reduce((t,r,i)=>t+r.quality*(base?.rows[i].liters??r.liters),0)/Math.max(1,base?.qty??qty))
  const fat=Math.round(sum(rows,c=>c.fat*c.liters)*10/Math.max(1,qty))/10
  const why=s.pasture?'Молоко забирают соседи':!s.buildings.barn?'Коровник еще строится':!rows.length?'Сегодня уже подоили':feed>s.feed?'Не хватает корма':free<qty?'Не хватает места в танке':''
  return {rows,qty,cost,quality,fat,feed,free,excess,why}
 }
 const validRhythm=(list,n)=>Array.isArray(list)&&list.length===n&&list.every(x=>Number.isInteger(x)&&x>0&&x<100)
 function milk(s,id=null,score=0,gold=0,rhythm){
  if(rhythm!==undefined&&(id==null||!validRhythm(rhythm,6)))return false
  if(!validScore(score)||!Number.isInteger(gold)||gold<0||gold>6||gold>0&&(id===null||score<Math.floor(100*gold/6)))return false
  const a=milkInfo(s,id,score,gold)
  if(a.why)return false
  for(const r of a.rows){
   const c=cow(s,r.id)
   if(c.lastFeed!==s.day)feedCow(s,c.id)
   if(rhythm){
    const prior=c.rhythms||(c.lastRhythm?[c.lastRhythm]:[])
    c.rhythms=[...prior,rhythm.slice()].slice(-4)
    s.recentRhythm=rhythm.slice();c.lastRhythm=rhythm.slice()
   }
   c.lastMilk=s.day;c.meals=0;c.litres+=r.liters;c.lastYield=r.liters;c.record=Math.max(c.record,r.liters)
   c.quality=r.quality;c.xp+=2+(c.breed===3?1:0)+(score>=65?2:0)+(gold===6?1:0)
   c.trust=clamp(c.trust+Math.round(score*.025),0,100)
  }
  s.today.litres+=a.qty;s.total.milk+=a.qty;s.today.milked=unmilked(s).length===0
  s.xp+=Math.min(30,10+a.rows.length*4)
  E.job(s,'milk',a.qty+' л на розлив',14,{kind:'raw',qty:a.qty,cost:a.cost,quality:a.quality,fat:a.fat,origin:a.rows.map(r=>r.id),lots:a.rows})
  return true
 }
 // The junior's group button uses the exact same feed, tank and tanker
 // checks as ordinary milking. Individual care still gives the best yield.
 // Quote the same complete breakfast and precise milking as the
 // personal route. Do not feed, change trust or spend XP in previews.
 function personalYield(s,id){
  const c=cow(s,id)
  if(!c)return null
  const v={...s,cows:[{...c}],today:{...s.today}}
  if(c.lastFeed!==s.day)feedCow(v,id,100)
  return milkInfo(v,id,100,6)
 }
 function careMastery(s){
  return s.day>=3&&(s.minis?.milk>=75||s.cows.some(c=>c.breakfast&&c.litres>0)||s.total.milk>=180)
 }
 function herdHelp(s){
  const a=milkInfo(s),one=s.cows.some(c=>c.lastMilk===s.day)
  const score=E.junior(s)&&s.day>=3&&one?74:careMastery(s)&&E.adult(s)?(one?88:76):0
  if(!a.why&&score&&a.rows.length){
   const guided=milkInfo(s,null,score)
   if(!guided.why&&(!E.junior(s)||!guided.excess))return {...guided,helper:score,extraL:guided.qty-a.qty}
  }
  return {...a,helper:0,extraL:0}
 }
 const helpMilk=s=>milk(s,null,herdHelp(s).helper)
 function calibration(s,score=100){
  const team=herdHelp(s)
  if(!E.adult(s)||!careMastery(s)||s.buildings.barn<2||team.why||!validScore(score))return null
  const rate=Math.max(team.helper,Math.round(85+score*.15)),a=milkInfo(s,null,rate)
  const base=milkInfo(s,null,Math.max(team.helper,85))
  const result=a.why?{...team,rate:team.helper}:{...a,rate}
  return {...result,guaranteed:base.qty,baseGrade:base.quality,mastery:Math.round(score/20)}
 }
 function calibrate(s,score,rhythm){
  if(rhythm!==undefined&&!validRhythm(rhythm,3))return false
  const a=calibration(s,score)
  if(!a||!milk(s,null,a.rate))return false
  if(rhythm)s.checkRhythm=rhythm.slice()
  s.xp+=a.mastery
  const prev=s.today.calibration
  s.today.calibration={litres:(prev?.litres||0)+a.qty,bonus:(prev?.bonus||0)+a.qty-a.guaranteed,xp:(prev?.xp||0)+a.mastery}
  return true
 }
 // Neighbours can look after the herd in exchange for its milk. Ownership,
 // individual histories, upkeep and already dispatched tankers stay intact.
 function careStatus(s){
  const recent=s.history.slice(0,7).filter(r=>r.care)
  const missed=s.cows.filter(c=>c.unfed>=2).length
  const hungry=s.pasture?0:s.cows.filter(c=>c.lastFeed!==s.day).length
  const why=!E.adult(s)||s.day<2?'Соседи помогут со второго дня.':
   s.movingCow?'Сначала дождитесь переезда коровы или отмените его.':''
  return {why,missed,hungry,days:recent.length,fed:recent.filter(x=>x.care!=='missed').length,
   grade:Math.round(sum(s.cows,c=>c.health)/Math.max(1,s.cows.length))}
 }
 function arrangeCare(s,action){
  if(action==='start'&&!s.pasture&&!careStatus(s).why){
   s.pasture={since:s.day}
   note(s,'Соседи кормят стадо и забирают удой. Возобновить дойку можно через коровник.','cow')
  }else if(action==='return'&&s.pasture&&!s.pasture.back){
   s.pasture.back=s.day+1
   note(s,'Завтра снова ухаживаем за стадом сами. Проверьте запас корма.','hay')
  }else if(action==='stay'&&s.pasture?.back)delete s.pasture.back
  else return false
  return true
 }
 function herdNight(s){
  for(const c of s.cows){
   const fed=!!s.pasture||c.lastFeed===s.day
   c.unfed=fed?0:c.unfed+1
   if(c.meals){s.today.waste+=c.meals;c.meals=0}
   c.trust=clamp(c.trust-(c.unfed>1?3:0),0,100)
   c.mood=clamp(c.mood+(s.pasture?4:fed?-2:-10)+(s.buildings.barn-1),25,100)
   c.health=clamp(c.health+(fed?3:c.unfed>1?-6:0),50,100)
   c.treat=0
  }
 }
 function buildInfo(s,id){
  if(!Object.hasOwn(buildings,id))return {why:'Нет такого участка'}
  const o=buildings[id],n=s.buildings[id],cost=o.cost[n]||0
  const mins=[52,120,210][n]||0
  const why=n===3?'Максимальный уровень':s.building?'Бригада занята':id==='mill'&&!s.buildings.field?'Сначала купите поле':
   id==='lab'&&!s.buildings.works?'Сначала постройте завод':
   id==='works'&&s.day<3?'С третьего дня после 3 поставок':o.unlock[n]>s.total.ship?'Поставки в магазины, '+s.total.ship+' из '+o.unlock[n]:cost>s.cash?'Не хватает денег':''
  return {cost,mins,n,why,next:o.desc[n],name:o.name}
 }
 function build(s,id){
  const a=buildInfo(s,id)
  if(a.why)return false
  if(a.cost)book(s,-a.cost,a.name,'asset')
  const start=E.now(s)
  s.building={id,from:a.n,to:a.n+1,start,end:start+(id==='barn'&&a.n===0?12:a.mins)}
  return true
 }
 function finishBuild(s){
  const a=s.building
  if(!a||a.end>E.now(s))return
  s.buildings[a.id]=a.to;s.building=null;s.xp+=20
  if(a.to===3&&E.adult(s)&&!s.masterDay)s.masterDay=s.day
  note(s,'Стройка завершена, '+buildings[a.id].name+'. '+buildings[a.id].desc[a.to-1]+'.',buildings[a.id].pic,{building:a.id})
 }
 function harvestInfo(s,score=0){
  const l=s.buildings.field,m=s.buildings.mill,c=E.climate(s)
  const max=[40,60,120,200][l],cost=[370,275,460,680][l]
  const rate=[1,1.08,1.15,.78][c.season]
  const bonus=Math.round([0,30,50,80][m]*score/100)
  const free=2400-s.feed-E.reserved(s,'feed')
  const qty=Math.min(free,Math.round(max*rate*(E.mods(s).harvest||1))+bonus)
  const travel=22,arrival=E.now(s)+travel
  return {qty,bonus,cost,travel,arrival,today:arrival<s.day*840,why:s.today.cut?'Сегодня уже собирали':free<10?'Сеновал заполнен':cost>s.cash?'Не хватает денег':''}
 }
 // Estimate daily feed for this herd at today's prices, without consuming a batch.
 // Allow unused hay to carry forward. One harvest per day, then immediate supplier.
 function forageEffect(s,grade=s.feedGrade??92){
  const cows=unmilked(s).filter(c=>c.lastFeed!==s.day)
  const predict=feedGrade=>milkInfo({...s,feedGrade}).rows.filter(r=>cows.some(c=>c.id===r.id))
  const baseline=predict(92),rows=predict(grade)
  const liters=rows=>sum(rows,r=>r.liters)
  return {grade,cows:cows.length,base:liters(baseline),total:liters(rows),
   delta:liters(rows)-liters(baseline),nominal:(grade-92)*.003,capped:rows.length>0&&rows.every(r=>r.capped)}
 }
 // Compare the same volume of two feeds using the decision the player
 // can actually take. Nina pets the herd and can apply the herd bonus.
 // A single cow's individual "Поручить" does neither.
 function foragePlan(s,qty=0,grade=94,delay=0){
  const mixed=blendedFeed(s,qty,grade),need=feedNeed(s)
  const feed=s.feed+qty,prior=qty>0&&s.feed>=need
  const base={mixed,need,short:Math.max(0,need-feed),prior}
  if(!need||base.short||s.pasture)return base
  const shift=E.shift(s)
  const personal=unmilked(s).filter(c=>c.id!==shift.care)
  const nina=!!s.staff[0]&&!shift.pause&&s.today.minutes+delay<795&&personal.length>0
  const group=s.cows.length>1
  // Another delivery may feed some of the cows before this one arrives.
  if(s.jobs.some(j=>j.end<=E.now(s)+delay&&(j.kind==='feed'||nina)))return {...base,waiting:true}
  const milk=feedGrade=>{
   const t={...s,feed,feedGrade}
   if(!nina){
    const result=group?herdHelp(t):milkInfo(t,s.cows[0].id)
    return result.why?null:result.qty
   }
   const copy=JSON.parse(JSON.stringify(t))
   copy.today.minutes+=delay
   E.nurse(copy)
   return personal.some(c=>cow(copy,c.id).lastMilk!==s.day)?null:copy.today.litres-s.today.litres
  }
  return {...base,nina,group,total:milk(mixed),before:milk(prior?s.feedGrade??92:92)}
 }
 function blendedFeed(s,qty,grade){
  return qty>0?Math.round(((s.feedGrade??92)*s.feed+grade*qty)/(s.feed+qty)*10)/10:s.feedGrade??92
 }
 function forageBudget(s){
  const daily=E.sum(s.cows,c=>E.breeds[c.breed].feed),need=feedNeed(s)
  const arriving=s.jobs.filter(j=>j.kind==='feed'&&j.end<s.day*840)
  const inbound=E.sum(arriving,j=>j.qty),shortage=Math.max(0,need-s.feed-inbound)
  const unit=E.buyInfo(s,0,'feed',1).unit
  const {mill,field}=s.buildings
  function evaluate(f,m,score){
   const temp={...s,feed:0,inbound:[],jobs:[],buildings:{...s.buildings,field:f,mill:m}}
   const {qty,cost,bonus}=harvestInfo(temp,score)
   const bought=Math.max(0,daily-qty)
   const budget=cost*Math.min(1,daily/Math.max(1,qty))+bought*unit+E.overhead(temp)-E.overhead(s)
   return {qty,cost,bonus,bought,budget}
  }
  const compare=(key,before,after)=>{
   const invest=buildInfo(s,key).cost
   const saving=Math.round(before.budget-after.budget)
   return {before,after,invest,saving,payback:invest&&saving>0?Math.ceil(invest/saving):0}
  }
  return {daily,need,unit,inbound,shortage,arrival:arriving.at(-1)?.end,
    field:field<3?compare('field',evaluate(field,mill,0),evaluate(field+1,mill,0)):null,
    mill:mill<3?compare('mill',evaluate(Math.max(1,field),mill,100),evaluate(Math.max(1,field),mill+1,100)):null}
 }
 function harvestBalance(s,score=0){
  const a=harvestInfo(s,score),{need,inbound}=forageBudget(s)
  const before=s.feed+inbound-need
  return {...a,need,inbound,before,left:before+(!a.why&&a.today?a.qty:0)}
 }
 function harvest(s,score=0,dry=false){
  if(!validScore(score)||typeof dry!=='boolean')return false
  const a=harvestInfo(s,score),sun=dry?E.dryHayInfo(s):null
  if(a.why||sun?.why)return false
  book(s,-a.cost,'Заготовка корма','stock');s.today.cut=true;s.today.harvested=a.qty;s.total.supply++;s.xp+=8+Math.round(score/20)
  E.job(s,'feed',a.qty+(dry?' кг, сушка':' кг с поля'),sun?.time??a.travel,{kind:'feed',qty:a.qty,cost:a.cost,quality:sun?.quality??94,origin:'field'})
  return true
 }
 return {atMax,barnFull,barnRoom,arrangeCare,careStatus,carePlan,careNext,careMastery,personalYield,calibration,calibrate,character,setFavorite,treatToday,walkEffect,herdHelp,helpMilk,walkInfo,stroll,showCandidate,walkNames,herd,beds,cow,cowLevel,points,makeCow,purchaseInfo,purchase,skill,pet,rest,feedNeed,unmilked,feedCow,afterBreakfast,milkFactors,milkInfo,milk,herdNight,buildInfo,build,finishBuild,harvestInfo,harvestBalance,forageEffect,foragePlan,blendedFeed,forageBudget,harvest,validScore,validRhythm}
}
if(typeof module!=='undefined')module.exports=DairyHerd
