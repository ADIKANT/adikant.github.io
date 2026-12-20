// A v1 save remains intact. Migration takes place on a copy, including imports.
const ValleySaves=(D=>{
'use strict'
const ensure=ok=>{if(!ok)throw Error('Файл поврежден или относится к другой версии игры.')}
const num=(n,min=0,max=1e12)=>Number.isSafeInteger(n)&&n>=min&&n<=max
const range=(n,min=0,max=1e9)=>Number.isFinite(n)&&n>=min&&n<=max
const arr=(a,n=2000)=>Array.isArray(a)&&a.length<=n
const unique=a=>new Set(a).size===a.length
const str=(x,n=160)=>typeof x==='string'&&x.length<=n
function walk(o,d=0){
 ensure(d<15)
 if(o&&typeof o==='object'){
  for(const [k,v] of Object.entries(o)){
   ensure(!['__proto__','constructor','prototype'].includes(k)&&!/[^a-zA-Z0-9_-]/.test(k));walk(v,d+1)
  }
 }else if(typeof o==='number')ensure(range(o,-Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER))
 else if(typeof o==='string')ensure(str(o,400)&&!/[<>"&\u0000-\u001f]/.test(o))
 else ensure(typeof o==='boolean'||o===null)
}
function migrate(v){
 ensure(v?.v===1&&num(v.day,1,1e7)&&str(v.name,28)&&num(v.up?.herd,0,7)&&arr(v.orders,16)&&arr(v.lots)&&arr(v.history,30)&&arr(v.due)&&arr(v.inbound)&&arr(v.log,400))
 ensure(v.today&&v.total&&v.indices?.length===6&&num(v.event,0,11))
 for(const [k,n] of Object.entries({works:4,lab:2,barn:3,cold:3,auto:3}))ensure(num(v.up[k],0,n))
 ensure(num(v.seed,0,4294967295)&&num(v.cash,-1e12)&&num(v.feed,0,2400)&&num(v.rep,0,100)&&num(v.today.minutes)&&arr(v.today.done,50)&&arr(v.total.brands,6))
 const s=D.create(v.seed)
 for(const k of ['day','loan','cash','name','feed','feedValue','feedIdx','rawIdx','xp','rep','sound','reduce','animationChoice','guide','speed','streak','bestStreak','contract','badges'])if(v[k]!==undefined)s[k]=v[k]
 s.name=D.clean(v.name)||'Моя ферма'
 s.contract=v.contract??null
 const a=v.up
 s.legacy={tank:300+120*a.cold,capacity:8+4*a.works,space:18+12*a.cold,seats:6+a.auto*3,trips:2+a.auto,life:a.cold,up:a}
 s.buildings={barn:a.herd||a.barn>=2?3:2,field:2,mill:1,works:Math.min(3,a.works+1),lab:a.lab,cold:Math.min(3,1+a.cold),garage:Math.min(3,a.auto+1)}
 s.cows=[];s.nextCow=1
 for(let i=0;i<5+a.herd;i++){
  const c=D.makeCow(s,[0,3,0,2,4][i%5],D.names[i],i%4)
  if(v.today.milked){c.lastMilk=c.lastFeed=s.day;c.lastYield=Math.round(v.today.litres/(5+a.herd))}
  if(v.today.cared?.includes(i)){c.lastCare=s.day;c.trust+=4}
  if(v.today.snacks?.[i]){c.treat=100;c.trust+=4}
  c.litres=Math.round(v.total.milk/(5+a.herd));c.record=c.lastYield
  s.cows.push(c)
 }
 const oldLevels=[1,2,3,4,5,2]
 s.recipes=oldLevels.map((_,i)=>i).filter(p=>oldLevels[p]<=D.level(s)||v.total.brands.includes(p)||v.lots.some(l=>l.p===p)||v.orders.some(o=>o.p===p))
 s.total={...s.total,...v.total,fairs:v.fairDays||0,series:v.seriesSent||0}
 s.today={...s.today,...v.today,minutes:Math.min(839,v.today.minutes),fed:v.today.milked?s.cows.length:0}
 if(v.today.volume)for(const [p,n] of Object.entries(v.today.volume))s.today.openVolume[p]=n
 if(v.today.fair)s.today.openVolume[v.today.fair.p]+=v.today.fair.n
 s.seq=Math.max(200,...v.orders.map(o=>o.id),...v.today.done.map(o=>o.id))+1
 s.lots=v.lots.map(l=>({...l,id:s.seq++,day:Math.min(s.day,l.end),fat:4,sources:['Архив хозяйства']}))
 s.orders=v.orders;s.log=v.log.slice(0,240)
 s.inbound=v.inbound.map(l=>({...l,id:s.seq++}));s.due=v.due.map(l=>({...l,id:s.seq++}))
 s.history=v.history.map(r=>({...r,extra:0,bonus:0,fines:r.fees||0,quotes:r.quotes||[],event:-1}))
 s.indices=[...v.indices,...s.indices.slice(6)]
 s.story=v.event?{id:[0,0,18,4,3,1,24,33,3,13,19,4][v.event],chosen:0,day:s.day,ends:s.day}:null
 s.nextStory=D.schedule(s,s.day+4)
 s.base=D.assetValue(s)-s.total.profit-s.today.rev+s.today.cogs+s.today.freight+s.today.waste
 s.migrated=true
 D.note(s,'Хозяйство перенесено. Стадо, заказы и открытые продукты сохранены.','journal')
 return s
}
// Front-load migration on a detached copy. Version 3 additions are optional until used.
function validate(s){
 if(s?.v===1)return validate(migrate(JSON.parse(JSON.stringify(s))))
 if(s?.v===2){
  walk(s)
  s=JSON.parse(JSON.stringify(s));s.v=3
 }
 // Prior builds could truncate the final emoji in names. Repair
 // just that incomplete character on a copy, keeping the original file.
 const broken=t=>typeof t==='string'&&/[\ud800-\udfff]/u.test(t)
 const herd=v=>[...(Array.isArray(v.cows)?v.cows:[]),...(Array.isArray(v.away)?v.away.map(a=>a?.cow):[])]
 if(s?.v===3&&(broken(s.name)||herd(s).some(c=>broken(c?.name)))){
  s=JSON.parse(JSON.stringify(s))
  if(broken(s.name))s.name=D.clean(s.name)||'Молочная долина'
  for(const c of herd(s))if(broken(c?.name))c.name=D.clean(c.name,18)||'Буренка'
 }
 ensure(s?.v===3&&num(s.day,1,1e7)&&str(s.name,112)&&D.nameLimit(s.name,28)===s.name&&s.name.trim()&&num(s.seq,1)&&num(s.nextCow,1)&&num(s.seed,0,4294967295))
 walk(s)
 const size=D.products.length,pid=p=>num(p,0,size-1)
 const exact=(a,n)=>arr(a,n)&&a.length===n
 ensure(num(s.cash,-1e12)&&num(s.feed,0,2400)&&num(s.feedValue)&&num(s.loan)&&num(s.invested)&&num(s.xp)&&num(s.rep,0,100))
 ensure(num(s.today.minutes,0,839)&&[0,1,3].includes(s.speed)&&range(s.feedIdx,.3,2)&&range(s.rawIdx,.3,2))
 ensure(num(s.budget,0,20000)&&num(s.seasonGoal,1)&&num(s.base,-1e12)&&num(s.streak)&&num(s.bestStreak))
 if(s.recentRhythm!==undefined)ensure(D.validRhythm(s.recentRhythm,6))
 if(s.today.calibration!==undefined){
  const a=s.today.calibration
  ensure(a&&num(a.litres,0,s.today.litres)&&num(a.bonus,0,a.litres)&&num(a.xp,0,5*s.nextCow))
 }
 if(s.checkRhythm!==undefined)ensure(D.validRhythm(s.checkRhythm,3))
 if(s.helpDebt!==undefined||s.priorDebt!==undefined){
  ensure(num(s.helpDebt,0,s.loan)&&num(s.priorDebt,0,s.loan-s.helpDebt)&&D.debtProfile(s).principal<=30000)
 }
 if(s.today?.helpReceived!==undefined)ensure(num(s.today.helpReceived,1))
 ensure(D.pathValid(s))
 if(s.masterDay!==undefined)ensure(num(s.masterDay,1,s.day))
 const storeId=i=>num(i,0,D.shops.length-1)
 const cowIds=ids=>arr(ids,24)&&unique(ids)&&ids.every(n=>num(n,1,s.nextCow-1))
 const validParts=(parts,q)=>parts===undefined||arr(parts,60)&&parts.every(l=>l&&num(l.id,1,s.seq-1)&&num(l.q,1,60)&&num(l.day,1,s.day)&&num(l.grade,0,100))&&D.sum(parts,l=>l.q)===q
 if(s.resumeSpeed!==undefined)ensure([1,3].includes(s.resumeSpeed))
 if(s.familiar!==undefined)ensure(s.familiar&&num(s.familiar.id,1,s.nextCow-1)&&num(s.familiar.day,1,s.day))
 if(s.receipts!==undefined){
  ensure(arr(s.receipts,24))
  for(const r of s.receipts){
   ensure(r&&num(r.id,1,s.seq-1)&&num(r.day,1,s.day)&&storeId(r.store)&&pid(r.p)&&num(r.qty,1,60))
   ensure(num(r.value)&&num(r.cost)&&num(r.freight)&&num(r.lag,0,5)&&num(r.grade,0,100)&&num(r.loss,0,8))
   ensure(arr(r.lots,60)&&r.lots.every(id=>num(id,1,s.seq-1))&&arr(r.names,24)&&r.names.every(n=>str(n))&&cowIds(r.cows)&&validParts(r.parts,r.qty))
  }
  ensure(unique(s.receipts.map(r=>r.id)))
 }
 const score=v=>v&&num(v.rank,0,5)&&num(v.profit,-1e12)&&num(v.qty)
 for(const key of ['bonusGoal','nextBonus'])if(s[key]!==undefined)ensure(Object.hasOwn(D.stretch,s[key]))
 if(s.pasture!==undefined)ensure(D.adult(s)&&s.pasture&&num(s.pasture.since,2,s.day)&&!s.movingCow&&
  (s.pasture.back===undefined||s.pasture.back===s.day+1))
 if(s.club!==undefined){
  const c=s.club,keys=Object.keys(D.clubRules)
  ensure(D.adult(s)&&c&&num(c.start,1,s.day+14)&&D.seasonStart(c.start)===c.start&&c.until===c.start+13&&c.until>=s.day&&
   (c.active===''||keys.includes(c.active))&&(c.next===undefined||keys.includes(c.next))&&c.marks&&Object.keys(c.marks).length===keys.length)
  const all=[]
  for(const k of keys){
   const rows=c.marks[k]
   ensure(arr(rows,D.clubRules[k].goal)&&rows.every((d,i)=>num(d,c.start,s.day-1)&&(!i||d>rows[i-1])))
   if(rows.length===D.clubRules[k].goal)ensure(!!s.regulars?.[k])
   all.push(...rows)
  }
  ensure(unique(all))
 }
 if(s.regulars!==undefined)ensure(D.adult(s)&&s.regulars&&!Array.isArray(s.regulars)&&Object.entries(s.regulars).every(([k,n])=>Object.hasOwn(D.clubRules,k)&&num(n,1)))
 if(s.calls!==undefined)ensure(s.calls&&!Array.isArray(s.calls)&&Object.entries(s.calls).every(([k,d])=>Object.hasOwn(D.clubRules,k)&&s.regulars?.[k]&&num(d,1,s.day)&&d%7===1))
 if(s.seasonResult!==undefined){
  const a=s.seasonResult
  ensure(a&&num(a.start,1,s.day)&&num(a.sent)&&num(a.goal,1)&&num(a.next,1)&&num(a.base)&&num(a.extra)&&num(a.grade)&&num(a.fineCases)&&num(a.growth))
  ensure(a.choice===''||Object.hasOwn(D.stretch,a.choice))
  if(a.key!==undefined)ensure(Object.hasOwn(D.courses,a.key)&&num(a.count,0,D.courses[a.key].goal)&&typeof a.won==='boolean')
 }
 if(s.festival!==undefined){
  const f=s.festival
  ensure(f&&D.hasFestival(s)&&Object.hasOwn(D.festivals,f.key)&&num(f.start,1,s.day+14)&&D.seasonStart(f.start)===f.start&&num(f.until,s.day)&&f.until===f.start+13)
  ensure(arr(f.marks,D.festivals[f.key].goal)&&unique(f.marks)&&f.marks.every((m,i)=>num(m,f.start,s.day)&&(!i||m>f.marks[i-1])))
  if(f.day!==undefined)ensure(num(f.day,f.start,s.day))
  if(f.marks.length)ensure(f.day>=f.marks.at(-1))
 }
 if(s.seasonResult?.festival!==undefined){
  const f=s.seasonResult.festival
  ensure(f&&Object.hasOwn(D.festivals,f.key)&&num(f.count,0,D.festivals[f.key].goal)&&f.prize===(f.count===D.festivals[f.key].goal?D.festivals[f.key].prize:0))
 }
 if(s.festivalCups!==undefined)ensure(s.festivalCups&&!Array.isArray(s.festivalCups)&&Object.entries(s.festivalCups).every(([key,n])=>Object.hasOwn(D.festivals,key)&&num(n,1)))
 if(s.direction!==undefined){
  const a=s.direction
  ensure(a&&Object.hasOwn(D.courses,a.key)&&num(a.joined,1,s.day)&&num(a.start,1,s.day+14)&&a.until===a.start+13&&a.until>=s.day)
  ensure(typeof a.failed==='boolean'&&arr(a.marks,D.courses[a.key].goal)&&unique(a.marks)&&a.marks.every(i=>a.key==='north'?num(i,a.start,s.day):storeId(i)))
 }
 if(s.distinctions!==undefined)ensure(s.distinctions&&Object.entries(s.distinctions).every(([key,n])=>Object.hasOwn(D.courses,key)&&num(n,1)))
 if(s.breakfastLetter!==undefined){
  const a=s.breakfastLetter
  ensure(a&&D.adult(s)&&num(a.date,1,s.day+1)&&[1,10,7,3].includes(a.p)&&s.recipes.includes(a.p)&&
   (a.retry===undefined||a.retry===true)&&a.q===(a.retry?1:2)&&
   (a.id===undefined||num(a.id,1,s.seq-1)&&a.date<=s.day)&&
   (a.arrived===undefined||!!a.id&&num(a.arrived,0,839)))
 }
 if(s.breakfastDisplay!==undefined){
  const a=s.breakfastDisplay
  ensure(a&&num(a.day,1,s.day)&&[1,10,7,3].includes(a.p)&&s.recipes.includes(a.p))
 }
 if(s.invitation!==undefined){
  const a=s.invitation
  ensure(a&&num(a.day,1,s.day)&&num(a.until,s.day,s.day+6)&&storeId(a.store)&&pid(a.p)&&num(a.q,1,3)&&num(a.unit,1,1e6))
 }
 if(s.souvenir!==undefined){
  const a=s.souvenir
  ensure(a&&num(a.day,1,s.day)&&storeId(a.store)&&pid(a.p)&&num(a.q,1,60)&&num(a.grade,0,100)&&num(a.count,1))
 }
 if(s.rematch!==undefined){
  const a=s.rematch
  ensure(a&&num(a.day,8,s.day)&&pid(a.p)&&num(a.qty)&&num(a.profit,-1e12)&&score(a.target))
  ensure(a.day+7<=s.day?score(a.result):a.result===undefined)
 }
 if(s.play!==undefined)ensure(D.styles.includes(s.play))
 if(s.startGoal!==undefined)ensure(D.adult(s)&&['cream','delivery'].includes(s.startGoal))
 if(s.planning!==undefined)ensure(s.planning&&num(s.planning.week,1,s.day)&&['cash','cup','signed','earn'].includes(s.planning.goal))
 if(s.today.newRequests!==undefined)ensure(num(s.today.newRequests,0,100))
 if(s.practice!==undefined){
  const a=s.practice
  if(a?.recent!==undefined)ensure(arr(a.recent,3)&&unique(a.recent)&&a.recent.every(v=>D.exercises.includes(v)))
  if(a?.blend!==undefined)ensure(['precise','range'].includes(a.blend))
  if(a?.log!==undefined)ensure(arr(a.log,24)&&a.log.every(r=>r&&pid(r.p)&&num(r.day,1,s.day)&&num(r.visit,1,9999999)&&
   D.problemIds.includes(r.aim)&&['first','retry','guided','review','skipped'].includes(r.method)&&
   (r.drills===undefined||num(r.drills,1,9999999))&&(r.mastered===undefined||r.mastered===true&&!!r.drills)&&
   typeof r.right==='boolean'&&typeof r.corrected==='boolean'&&num(r.score,0,100)))
  if(a?.step!==undefined)ensure(num(a.step,0,4))
  if(a?.places!==undefined)ensure(arr(a.places,2)&&a.places.every(v=>num(v,0,2)))
  if(a?.keys!==undefined)ensure(arr(a.keys,3)&&a.keys.every(v=>num(v,0,3)))
  ensure(a&&exact(a.visits,size)&&a.visits.every(v=>num(v,0,9999999))&&arr(a.topics,2)&&a.topics.every(t=>D.problemIds.includes(t))&&arr(a.tastes,4)&&a.tastes.every(v=>num(v,0,14)))
 }
 if(s.challenge!==undefined)ensure(D.adult(s)&&s.challenge&&typeof s.challenge==='object'&&!Array.isArray(s.challenge)&&
  Object.entries(s.challenge).every(([key,value])=>['milk','questions'].includes(key)&&D.challengeLevels.includes(value)))
 if(s.today.agreement!==undefined){
  const a=s.today.agreement,valid=k=>D.tariffs.includes(k)&&(k!=='roof'||s.buildings.works>0)
  ensure(D.style(s)==='classic'&&a&&valid(a.grid)&&num(a.delta,-1000000,1000000)&&(a.next===undefined||valid(a.next)))
 }
 if(s.discovery!==undefined)ensure(D.junior(s)&&exact(s.discovery,7)&&s.discovery.every(x=>num(x,0,s.day)))
 for(const key of ['narrate','spotlight'])if(s[key]!==undefined)ensure(typeof s[key]==='boolean')
 for(const grid of [s.today.grid,s.nextGrid])if(grid!==undefined)
  ensure(D.expert(s)&&D.tariffs.includes(grid)&&(grid!=='roof'||s.buildings.works>0))
 if(s.today.energyDelta!==undefined)ensure(D.expert(s)&&num(s.today.energyDelta,-1000000,1000000))
 if(D.style(s)==='little'){
  const a=s.booklet
  ensure(a&&typeof a==='object'&&!Array.isArray(a)&&D.tinyPages.includes(a.page)&&D.tinyRecipes(s).includes(a.p))
  ensure(num(a.n,0,['milk','fill'].includes(a.page)?2:0)&&s.today.minutes===D.tinyTimes[D.tinyPages.indexOf(a.page)])
  if(a.lastPuzzle!==undefined)ensure(D.riddleKeys.includes(a.lastPuzzle))
  if(a.puzzles!==undefined)ensure(a.page==='star'&&num(a.puzzles,0,99999999))
  if(a.ears!==undefined)ensure(a.puzzles>0&&num(a.ears,1,Math.ceil(a.puzzles/2)))
  if(a.prior!==undefined)ensure(a.puzzles>0&&D.riddleKeys.includes(a.prior))
  if(a.road!==undefined)ensure(num(a.road,0,2))
  ensure(a.n===0?a.touched===undefined:num(a.touched,1,6)&&[1,2,4].filter(v=>v&a.touched).length===a.n)
  ensure(a.page!=='berry'||a.p!==0)
  ensure(a.page!=='recipe'||s.day>=2)
  ensure(exact(a.delivered,4)&&a.delivered.every((v,i)=>num(v,0,Math.max(0,s.day-i))))
  ensure(D.sum(a.delivered,v=>v)===s.day-(a.page==='star'?0:1))
  ensure(a.page!=='star'||a.delivered[D.tinyTracks.indexOf(a.p)]>0)
  ensure(s.cows.length===1&&s.speed===0&&!s.jobs.length&&!s.orders.length&&!s.building)
 }else ensure(s.booklet===undefined)
 ensure(typeof s.guide==='boolean'&&typeof s.sound==='boolean'&&typeof s.ambient==='boolean')
 ensure(Object.values(s.streams).every(n=>num(n)))
 if(s.mix!==undefined)ensure(s.mix&&!Array.isArray(s.mix)&&typeof s.mix==='object'&&Object.entries(s.mix).every(([k,v])=>['music','nature','fx','voice'].includes(k)&&num(v,0,100)))
 if(s.minis!==undefined)ensure(s.minis&&typeof s.minis==='object'&&!Array.isArray(s.minis)&&Object.entries(s.minis).every(([key,v])=>['milk','feed','mill','lab','trade','load','drive'].includes(key)&&num(v,0,100)))
 if(s.legacy)for(const [key,max] of Object.entries({tank:720,capacity:28,seats:15,trips:6,space:60,life:3}))ensure(num(s.legacy[key],0,max))
 if(s.feedGrade!==undefined)ensure(range(s.feedGrade,60,100))
 if(s.village){
  ensure(exact(s.village.levels,4)&&s.village.levels.every(x=>num(x,0,3)))
  const a=s.village.active
  if(a)ensure(num(a.id,0,3)&&s.village.levels[a.id]<3&&num(a.done,0,D.projectInfo(s,a.id).target)&&num(a.last,0,s.day)&&num(a.day,1,s.day))
 }
 if(s.calf)ensure(num(s.calf.due,1,s.day+3))
 const required=(o,template)=>{
  if(Array.isArray(template))ensure(arr(o))
  else if(template&&typeof template==='object'){
   ensure(o&&typeof o==='object'&&!Array.isArray(o))
   for(const k of Object.keys(template))required(o[k],template[k])
  }else if(template!==null)ensure(typeof o===typeof template)
 }
 required(s,D.create(1))
 ensure(Object.keys(s.supplies).sort().join(',')==='fruit,pack,starter')
 ensure(s.tips.every(k=>str(k))&&s.lessons.every(k=>str(k)||num(k)))
 for(const [k,n] of Object.entries(s.total))if(k!=='brands')ensure(num(n,k==='profit'?-1e12:0))
 for(const [id,v] of Object.entries(s.today.load))ensure(num(Number(id),1,s.seq-1)&&num(v,0,100))
 for(const [id,v] of Object.entries(s.today.drive))ensure(num(Number(id),1,s.seq-1)&&num(v.score,0,100)&&Object.hasOwn(D.paths,v.route))
 if(s.today.fair)ensure(pid(s.today.fair.p)&&num(s.today.fair.n,1,200))
 if(s.lastBuyer!==undefined)ensure(num(s.lastBuyer,0,D.shops.length-1))
 if(s.today.bid?.reason!==undefined)ensure(str(s.today.bid.reason,250)&&typeof s.today.bid.open==='boolean')
 if(s.today.bid){const b=s.today.bid;ensure(pid(b.p)&&num(b.qty,0,100)&&num(b.unit)&&num(b.store,0,D.shops.length-1)&&num(b.rival,0,D.rivals.length-1)&&typeof b.won==='boolean'&&num(b.score,0,100))}
 for(const k of ['minutes','used','made','fed','litres','in','out','rev','cogs','freight','extra','waste','bonus','sent'])ensure(num(s.today[k]))
 ensure(exact(s.staff,4)&&s.staff.every(x=>typeof x==='boolean')&&exact(s.loyalty,D.sellers.length)&&s.loyalty.every(x=>num(x)))
 for(const id of Object.keys(D.buildings))ensure(num(s.buildings[id],0,3))
 if(s.building)ensure(Object.hasOwn(D.buildings,s.building.id)&&s.building.from===s.buildings[s.building.id]&&s.building.to===s.building.from+1&&s.building.to<=3&&num(s.building.start)&&num(s.building.end,D.now(s)+1,D.now(s)+240))
 ensure(s.buildings.barn>0||s.building?.id==='barn')
 ensure(s.cows.length>0&&s.cows.length<=(D.beds(s)||1)&&unique(s.cows.map(c=>c.id)))
 const activeAndAway=[...s.cows]
 if(s.away!==undefined){
  ensure(arr(s.away,12))
  for(const a of s.away){
   ensure(num(a.who,0,D.locals.length-1)&&num(a.back,150,8000)&&num(a.day,1,s.day)&&a.cow.meals===0)
   activeAndAway.push(a.cow)
  }
 }
 ensure(unique(activeAndAway.map(c=>c.id)))
 if(s.visit!==undefined){
  const a=s.visit
  ensure(a.day===s.day&&D.visitTypes.includes(a.type)&&typeof a.taken==='boolean'&&num(a.who,0,D.locals.length-1))
  if(a.type==='cow')ensure(D.cow(s,a.id)&&num(a.price,1,7850))
 }
 if(s.movingCow){
  const a=s.movingCow
  ensure(a.day===undefined||num(a.day,1,s.day))
  ensure(D.cow(s,a.id)&&s.cows.length>1&&num(a.price,1,7850)&&num(a.who,0,D.locals.length-1)&&a.back===a.price+150)
 }
 const met=a=>a&&num(a.day,1,s.day)&&D.visitTypes.includes(a.type)
 if(s.lastGuest!==undefined)ensure(num(s.lastGuest,0,D.locals.length-1))
 if(s.met!==undefined)ensure(s.met&&Object.entries(s.met).every(([k,v])=>num(+k,0,D.locals.length-1)&&met(v)))
 if(s.visit?.lastDeal!==undefined)ensure(met(s.visit.lastDeal))
 if(s.lastVisit!==undefined)ensure(D.visitTypes.includes(s.lastVisit))
 if(s.nextVisit!==undefined)ensure(num(s.nextVisit,4,s.day+5))
 if(s.today.rawSold!==undefined)ensure(num(s.today.rawSold,0,105))
 if(s.today.tidy!==undefined)ensure(arr(s.today.tidy,3)&&unique(s.today.tidy)&&s.today.tidy.every(i=>num(i,0,2)))
 for(const c of activeAndAway){
  if(c.basis!==undefined)ensure(num(c.basis,0,8000))
  ensure(num(c.id,1,s.nextCow-1)&&num(c.breed,0,5)&&num(c.coat,0,3)&&str(c.name,112)&&D.nameLimit(c.name,18)===c.name&&c.name.trim()&&num(c.temper,0,3)&&num(c.favorite,0,D.snacks.length-1))
  ensure(c.forage===undefined||range(c.forage,60,100))
  ensure(c.ribbon===undefined||num(c.ribbon,1,2))
  ensure(c.breakfast===undefined||typeof c.breakfast==='boolean')
  if(c.rhythms!==undefined)ensure(arr(c.rhythms,4)&&c.rhythms.every(row=>D.validRhythm(row,6)))
  if(c.lastRhythm!==undefined)ensure(D.validRhythm(c.lastRhythm,6))
  if(c.breakfastLog!==undefined)ensure(arr(c.breakfastLog,9)&&c.breakfastLog.every((a,i,log)=>
   a&&num(a.day,1,s.day)&&(!i||a.day>log[i-1].day)&&['heart','wish','missing','pair'].includes(a.task)&&
   num(a.answer,0,D.snacks.length-1)&&num(a.requested,0,D.snacks.length-1)&&
   str(a.gesture,4)&&/^[012]{4}$/.test(a.gesture)&&str(a.tray,3)&&/^[0-4]{3}$/.test(a.tray)&&new Set(a.tray).size===3&&
   str(a.order,4)&&( // Older three-food histories didn't require a matching gesture.
    (/^[012]{3}$/.test(a.tray)&&a.requested<=2&&a.answer<=2&&/^[012]{4}$/.test(a.order))||
    (a.order===Array.from(a.gesture,t=>a.tray[Number(t)]).join('')&&a.tray.includes(String(a.answer))))))
  ensure(c.outings===undefined||num(c.outings,0,s.day))
  if(c.nextMeal!==undefined){
   const v=c.nextMeal
   ensure(v&&num(v.day,1,s.day+1)&&num(v.liters,0,5)&&num(v.grade,0,6)&&range(v.fat,0,.6))
  }
  ensure(c.treat===undefined||num(c.treat,0,100))
  ensure(exact(c.skills,3)&&c.skills.every(v=>num(v,0,4))&&D.points(c)>=0)
  for(const k of ['trust','mood','health'])ensure(num(c[k],0,100))
  for(const k of ['lastFeed','lastMilk','lastCare','lastRest'])ensure(num(c[k],0,s.day))
  for(const k of ['xp','litres','meals','unfed','record','lastYield','quality'])ensure(num(c[k]))
 }
 if(s.shift!==undefined)ensure(D.goodShift(s,s.shift))
 if(s.today.ordered!==undefined){
  const map=s.today.ordered
  ensure(map&&typeof map==='object'&&!Array.isArray(map))
  for(const [key,n] of Object.entries(map)){
   const [i,kind]=key.split('_')
   ensure(D.sellers[+i]?.kinds.includes(kind)&&key===Number(i)+'_'+kind&&num(n,1,48))
  }
 }
 if(s.today.startsTomorrow!==undefined)ensure(s.today.minutes>=795&&arr(s.today.startsTomorrow,4)&&unique(s.today.startsTomorrow)&&
  s.today.startsTomorrow.every(i=>num(i,0,3)&&s.staff[i]&&!s.today.worked?.includes(i)))
 if(s.today.worked!==undefined)ensure(arr(s.today.worked,4)&&s.today.worked.every(i=>num(i,0,3))&&unique(s.today.worked))
 if(s.walk!==undefined)ensure(s.walk&&num(s.walk.day,1,s.day)&&D.cow(s,s.walk.id)&&num(s.walk.place,0,2)&&(s.walk.xp===undefined||[4,6,8].includes(s.walk.xp)))
 if(s.showAward!==undefined)ensure(s.showAward&&num(s.showAward.day,1,s.day)&&D.cow(s,s.showAward.id)?.ribbon&&[320,1100].includes(s.showAward.prize))
 ensure(s.recipes.includes(0)&&s.recipes.every(pid)&&unique(s.recipes)&&s.total.brands.every(pid)&&s.today.spot.every(pid))
 for(const list of [s.indices,s.taste,s.tech,s.market,s.today.openVolume])ensure(exact(list,size))
 ensure(s.today.openVolume.every(x=>num(x,0,2400)))
 ensure(s.indices.every(x=>range(x,.3,2))&&s.taste.every(x=>range(x,.3,2))&&s.tech.every(t=>exact(t,3)&&t.every(x=>num(x,0,3))))
 for(const m of s.market)ensure(num(m.buyers,1,1e5)&&num(m.shelf,0,100)&&num(m.filled,0,10000)&&num(m.rivalSales)&&num(m.lastSold)&&range(m.loyal,.4,2))
 if(s.honors!==undefined){
  ensure(s.honors&&typeof s.honors==='object'&&!Array.isArray(s.honors))
  for(const [i,day] of Object.entries(s.honors))ensure(num(Number(i),0,D.achievements.length-1)&&num(day,1,s.day))
 }
 if(s.replay!==undefined){
  const a=s.replay
  ensure(a&&a.week===22&&s.day>=22&&s.league)
  if(s.day>28)ensure(num(a.rank,0,5)&&num(a.count,0,70000)&&typeof a.seal==='boolean')
 }
 if(s.clients!==undefined){
  ensure(exact(s.clients,D.shops.length))
  for(const b of s.clients){
   ensure(b&&num(b.trust,0,100)&&num(b.delivered)&&num(b.lost)&&num(b.last,0,s.day)&&num(b.grade,0,100)&&num(b.seals,0,s.day))
   ensure(exact(b.stock,size)&&b.stock.every(v=>num(v,0,60)))
  }
 }
 if(s.shelf!==undefined){
  const w=s.shelf
  ensure(w&&s.league&&num(w.week,15,s.league.start)&&num(w.store,0,D.shops.length-1)&&pid(w.p)&&s.recipes.includes(w.p))
  ensure(typeof w.won==='boolean'&&typeof w.sealed==='boolean'&&num(w.foe,0,3)&&num(w.tier,0,2)&&num(w.pitch,0,2))
  ensure(w.q===D.shelfLevels[w.tier].q&&w.standard===Math.max(D.shelfLevels[w.tier].grade,D.shops[w.store].standard)&&num(w.fee)&&num(w.unit,1,1e6))
  ensure(num(w.lag,0,2)&&num(w.score,0,200)&&num(w.theirs,0,200)&&w.won===(w.score>=w.theirs))
  ensure(exact(w.dates,3)&&num(w.dates[0],w.week,w.week+4)&&w.dates[2]===w.week+6&&w.dates[1]===Math.floor((w.dates[0]+w.dates[2])/2))
  for(const list of [w.sent,w.done,w.lost])ensure(arr(list,3)&&unique(list)&&list.every(d=>w.dates.includes(d)&&d<=s.day))
  ensure(w.sealed===(w.done.length===3)&&unique(w.done.concat(w.lost))&&w.done.concat(w.lost).every(d=>w.sent.includes(d)))
  ensure(!w.won?!w.sent.length:w.sent.length===w.dates.filter(d=>d<=s.day).length)
 }
 if(s.league){
  const l=s.league
  ensure(pid(l.p)&&s.recipes.includes(l.p)&&num(l.start,15,s.day)&&l.until===l.start+6&&s.day<=l.until)
  ensure(exact(l.cups,3)&&l.cups.every(n=>num(n))&&arr(l.recent,8))
  for(const [i,r] of l.recent.entries()){
   ensure(pid(r.p)&&r.until===l.start-1-i*7&&num(r.rank,0,5)&&exact(r.sold,5)&&r.sold.every(q=>num(q,0,70000)))
   ensure(r.rank===(r.sold[0]?1+r.sold.filter(x=>x>r.sold[0]).length:0))
  }
 }
 if(s.trading!==undefined){
  ensure(arr(s.trading,7))
  for(const [i,r] of s.trading.entries()){
   ensure(r.day===s.day-i-1&&exact(r.sales,size))
   for(const a of r.sales)ensure(exact(a,5)&&a.every(q=>num(q,0,10000)))
  }
 }
 const dates=a=>a&&Object.entries(a).every(([p,u])=>pid(+p)&&num(u,1,s.day))
 if(s.launched!==undefined)ensure(dates(s.launched))
 for(const c of s.clients||[])if(c.bought!==undefined)ensure(dates(c.bought))
 if(s.service!==undefined)ensure(arr(s.service,40)&&s.service.every(a=>a&&num(a.day,1,s.day)&&num(a.store,0,D.shops.length-1)&&pid(a.p)&&num(a.q,1,60)&&num(a.quality,0,100)))
 if(s.recentRequests!==undefined)ensure(arr(s.recentRequests,2)&&s.recentRequests.every(a=>arr(a,6)&&a.every(x=>num(x,0,D.shops.length*size-1))))
 if(s.previewBrand!==undefined){
  const a=s.previewBrand
  ensure(a&&pid(a.p)&&num(a.foe,0,3)&&num(a.day,8,s.day+6)&&(a.day>s.day? a.delta===undefined&&a.qty===undefined : num(a.delta)&&num(a.qty,1,160)))
 }
 if(s.today.pursuit!==undefined){
  const a=s.today.pursuit
  ensure(a&&s.league&&num(a.foe,0,3)&&a.p===s.league.p&&num(a.until,s.day,s.league.until)&&
   num(a.discount,1,10)&&num(a.cost,1,1000)&&range(a.weight,1,2))
 }
 ensure(exact(s.rivals,4))
 for(const [i,a] of s.rivals.entries()){
  if(a.delivery!==undefined)ensure(a.delivery&&pid(a.delivery.p)&&num(a.delivery.q,1,60)&&num(a.delivery.ready,0,60))
  ensure(i===a.id&&num(a.size,1,100)&&num(a.quality,0,100)&&num(a.reliability,0,100)&&num(a.wallet,-1e12))
  ensure(num(a.won)&&exact(a.rates,size)&&a.rates.every(v=>range(v,.2,3)))
  for(const x of [a.stock,a.sold])ensure(exact(x,size)&&x.every(v=>num(v,0,10000)))
 }
 const lot=l=>ensure((l.cowIds===undefined||cowIds(l.cowIds))&&(l.edition===undefined||l.p>=0&&num(l.edition,1,s.day))&&
  (l.blendCode===undefined||l.edition&&D.validBlend(l.blendCode))&&num(l.p,-1,size-1)&&num(l.qty,1,2400)&&num(l.cost)&&num(l.quality,0,100)&&range(l.fat,0,12)&&arr(l.sources,24)&&l.sources.every(x=>str(x)))
 const order=o=>{
  ensure(num(o.id,1,s.seq-1)&&pid(o.p)&&num(o.q,1,60)&&num(o.store,0,D.shops.length-1)&&num(o.unit,1,1e6)&&typeof o.accepted==='boolean'&&num(o.until,1))
  for(const k of ['personal','special'])if(o[k]!==undefined)ensure(o[k]===true)
  ensure(o.lag===undefined||num(o.lag,0,2))
  ensure(o.standard===undefined||num(o.standard,0,100))
  ensure(o.grade===undefined||num(o.grade,0,100))
  if(o.regular!==undefined){
   const r=D.clubRules[o.regular]
   ensure(Object.hasOwn(D.clubRules,o.regular)&&o.personal&&s.regulars?.[o.regular]&&o.q===r.q&&o.store===r.store&&o.standard===r.grade)
  }
  if(o.clubDay!==undefined)ensure((o.clubDay===''||Object.hasOwn(D.clubRules,o.clubDay))&&num(o.arrived,0,s.today.minutes)&&num(o.departure,1,s.seq-1))
  for(const field of ['full','pressure','move'])ensure(o[field]===undefined||num(o[field],-100,100))
  if(o.festival!==undefined)ensure(Object.hasOwn(D.festivals,o.festival)&&!o.accepted&&o.q===D.festivals[o.festival].q&&o.standard===D.festivals[o.festival].grade)
  if(o.shelf!==undefined)ensure(num(o.shelf,15,s.day)&&o.accepted&&num(o.stop,o.shelf,o.shelf+6)&&o.standard!==undefined)
  if(o.trial!==undefined)ensure(o.trial===true&&o.q===1&&o.store===1&&o.lag===0&&!o.shelf&&!o.accepted)
 }
 for(const l of s.lots){lot(l);ensure(num(l.day,1,s.day)&&num(l.end,s.day,s.day+48)&&num(l.id,1,s.seq-1))}
 for(const o of [...s.orders,...s.today.done])order(o)
 if(s.focusOrder!==undefined)ensure(num(s.focusOrder,1,s.seq-1)&&s.orders.some(o=>o.id===s.focusOrder))
 ensure(arr(s.orders,48)&&arr(s.jobs,480)&&arr(s.inbound,400)&&unique([...s.orders,...s.jobs,...s.lots,...s.inbound,...s.jobs.filter(j=>j.type==='boxes').map(j=>j.lot)].map(a=>a.id)))
 for(const b of s.inbound)ensure(num(b.id,1,s.seq-1)&&num(b.i,0,D.sellers.length-1)&&D.sellers[b.i].kinds.includes(b.kind)&&num(b.qty,1,2400)&&num(b.cost)&&num(b.day,s.day)&&num(b.quality,0,100))
 for(const x of s.due)ensure(num(x.value)&&num(x.day,s.day)&&str(x.name,160-'Поступление, '.length))
 if(s.contract){const a=s.contract;ensure(pid(a.p)&&num(a.store,0,D.shops.length-1)&&num(a.q,1,30)&&num(a.unit,1)&&num(a.start)&&a.end===a.start+2)}
 if(s.tastingDay!==undefined)ensure(num(s.tastingDay,5,s.day))
 if(s.debuts!==undefined)ensure(arr(s.debuts,size)&&unique(s.debuts)&&s.debuts.every(p=>pid(p)&&s.recipes.includes(p)&&!s.orders.some(o=>o.p===p&&o.trial)))
 if(s.reviews!==undefined){
  ensure(s.reviews&&typeof s.reviews==='object'&&!Array.isArray(s.reviews))
  for(const [i,r] of Object.entries(s.reviews))ensure(pid(Number(i))&&String(Number(i))===i&&s.recipes.includes(Number(i))&&num(r.day,1,s.day)&&num(r.quality,0,100)&&num(r.boost,0,9))
 }
 for(const key of ['bench','editions']){
  if(s[key]===undefined)continue
  const index=s[key]
  ensure(index&&typeof index==='object'&&!Array.isArray(index))
  for(const [i,x] of Object.entries(index)){
   const p=Number(i)
   ensure(pid(p)&&String(p)===i&&x&&!s.booklet)
   if(key==='bench'){
    ensure(num(x.day,1,s.day)&&arr(x.codes,2)&&x.codes.length&&unique(x.codes)&&x.codes.every(D.validBlend))
   }else{
    ensure(s.recipes.includes(p)&&num(x.first,1,s.day)&&num(x.request,1,x.first)&&D.validBlend(x.code))
    ensure(typeof x.enabled==='boolean'&&num(x.made,0,2000))
    if(x.bid!==undefined)ensure(num(x.bid,1,1e6))
    if(x.pickup!==undefined)ensure(x.bid&&x.made&&num(x.pickup,x.first,Math.min(s.day,x.first+3)))
    if(x.review!==undefined)ensure(x.review&&x.made&&num(x.review.day,x.first,s.day)&&num(x.review.quality,0,100)&&num(x.review.boost,0,8))
   }
  }
 }
 if(s.research?.pilot!==undefined){
  const a=s.research
  if(a.pilot?.bid!==undefined)ensure(num(a.pilot.bid,1,1e6))
  ensure(a.pilot&&a.track===-1&&a.pilot.request===a.start&&num(a.start,1,s.day)&&D.validBlend(a.pilot.code))
 }
 if(s.research?.sample!==undefined)ensure([0,1].includes(s.research.sample))
 if(s.research)ensure(pid(s.research.p)&&num(s.research.track,-1,2)&&num(s.research.ready,1)&&num(s.research.score,0,100))
 for(const e of [s.nextStory,...s.storyLog,...(s.story?[s.story]:[])])ensure(num(e.id,0,D.events.length-1)&&num(e.day,1))
 ensure(s.nextStory.day>s.day&&s.nextStory.day<=s.day+6)
 if(s.story)ensure([0,1,null].includes(s.story.chosen)&&num(s.story.ends,s.day,s.day+4)&&s.story.day<=s.day)
 for(const [key,a] of Object.entries(s.supplies))ensure(num(a.qty,0,240)&&num(a.cost)&&a.qty+D.reserved(s,key)<=240)
 const checkTour=t=>{
  ensure(t&&num(t.id,1,s.seq-1)&&arr(t.stores,4)&&t.stores.length>=2&&unique(t.stores))
  ensure(t.stores.every(i=>num(i,0,D.shops.length-1))&&num(t.saved,-10000,10000))
  let km=0,from=D.depot
  for(const i of t.stores){km+=D.roadLeg(from,i).km;from=i}
  ensure(t.km===km)
 }
 if(s.tours!==undefined){
  const r=s.tours
  ensure(r&&num(r.count,1,s.total.ship)&&num(r.saved,-1e12)&&num(r.max,2,4))
  checkTour(r.last);ensure(num(r.last.day,2,s.day)&&r.last.stores.length<=r.max)
 }
 // A delivery can outlive its source order. Its receipt must never collide
 // with an outstanding request, another van or a previous receipt.
 const unserved=[...s.orders,...s.jobs.filter(j=>j.type==='order').map(j=>j.order)].map(o=>o.id)
 ensure(unique([...unserved,...(s.receipts||[]).map(r=>r.id)]))
 const convoys=new Map()
 for(const j of s.jobs){
  ensure(num(j.id,1,s.seq-1)&&str(j.title)&&num(j.start)&&num(j.end,D.now(s)+1,D.now(s)+2000)&&j.end>j.start&&Object.hasOwn(D.paths,j.route)&&num(j.qty,1,2400))
  if(j.tour!==undefined){
   const t=j.tour
   checkTour(t)
   ensure(j.type==='order'&&['pool','own'].includes(j.mode)&&num(t.index,0,t.stores.length-1)&&t.id+t.index===j.id)
   ensure(j.order?.store===t.stores[t.index]&&num(t.start,0,j.start)&&num(t.end,j.end,D.now(s)+2000))
   ensure(!j.order.trial&&t.stores.length<=D.drops(s))
   const prev=convoys.get(t.id)
   if(prev){
    ensure(prev.end===j.start&&prev.tour.index===t.index-1&&prev.route===j.route&&prev.mode===j.mode)
    ensure(prev.tour.start===t.start&&prev.tour.end===t.end&&prev.tour.saved===t.saved&&prev.tour.stores.join()===t.stores.join())
   }else ensure(j.start<=D.now(s))
   convoys.set(t.id,j)
  }
  if(['make','boxes'].includes(j.type)){
   lot(j.lot);ensure(pid(j.lot.p)&&j.lot.qty===j.qty&&j.kind==='boxes'&&num(j.lot.life,1,40))
   // A batch on its way to the warehouse already carries a lot number and dates.
   // An unfinished run gets them from pack() when production ends.
   if(j.type==='boxes')ensure(num(j.lot.id,1,s.seq-1)&&num(j.lot.day,1,s.day)&&num(j.lot.end,j.lot.day,s.day+48))
  }else if(['order','sale'].includes(j.type)){
   if(j.type==='order'){order(j.order);ensure(j.order.q===j.qty&&j.p===j.order.p&&j.value===j.order.q*j.order.unit)}
   else ensure(j.order==null)
   ensure(['own','hire','pool','stall','pickup'].includes(j.mode)&&num(j.batch.quality,0,100)&&j.batch.missing===0)
   ensure((j.batch.cowIds===undefined||cowIds(j.batch.cowIds))&&validParts(j.batch.parts,j.qty))
   ensure(j.batch.edition===undefined||num(j.batch.edition,1,s.day))
   if(j.batch.seriesQty!==undefined||j.batch.seriesGrade!==undefined)
    ensure(j.batch.edition&&num(j.batch.seriesQty,1,j.qty)&&num(j.batch.seriesGrade,0,100))
   ensure(j.batch.loss===undefined||num(j.batch.loss,0,8))
   ensure(str(j.name,160-'Поступление, '.length)&&pid(j.p)&&num(j.value)&&num(j.freight)&&num(j.lag,0,5)&&num(j.batch.cost))
  }else{
   ensure(['feed','raw','milk'].includes(j.type)&&Object.hasOwn(D.materials,j.kind)&&num(j.cost)&&num(j.quality,0,100))
   if(j.kind==='raw')ensure(range(j.fat,0,12))
   if(j.type==='milk')ensure(j.kind==='raw'&&arr(j.lots,12)&&j.lots.length&&unique(j.lots.map(r=>r.id))&&D.sum(j.lots,r=>r.liters)===j.qty&&j.lots.every(r=>D.cow(s,r.id)&&num(r.liters,1,75)))
   else ensure(j.lots==null&&str(j.origin)&&(j.kind!=='raw')===(j.type==='feed'))
  }
 }
 for(const j of convoys.values())ensure(j.tour.index===j.tour.stores.length-1&&j.end===j.tour.end)
 ensure(s.jobs.every((j,i)=>!i||j.end>=s.jobs[i-1].end))
 ensure(D.raw(s)+D.reserved(s,'raw')<=D.tank(s)&&D.boxes(s)+D.reserved(s,'boxes')<=D.space(s)&&s.feed+D.reserved(s,'feed')<=2400)
 ensure(arr(s.log,240)&&arr(s.history,30)&&arr(s.journal,70))
 for(const a of s.log)ensure(num(a.amount,-1e12)&&str(a.name)&&num(a.day,1))
 for(const r of s.history)if(r.power!==undefined)ensure(r.power&&D.tariffs.includes(r.power.grid)&&num(r.power.delta,-1000000,1000000))
 for(const r of s.history)ensure((r.care===undefined||['home','missed','shared'].includes(r.care))&&(r.fineCases===undefined||num(r.fineCases))&&(r.rainEnd===undefined||range(r.rainEnd,0,1))&&num(r.day,1)&&num(r.profit,-1e12)&&arr(r.quotes,size)&&r.quotes.every(x=>num(x)))
 for(const a of s.journal){
  ensure(str(a.text,300)&&str(a.pic)&&/^[\w-]+$/.test(a.pic)&&num(a.day,1))
  if(a.target!==undefined){
   const r=a.target
   ensure(r&&Object.keys(r).length===1&&(num(r.cow,1,s.nextCow-1)||num(r.receipt,1,s.seq-1)||num(r.project,0,D.projects.length-1)||str(r.building)&&Object.hasOwn(D.buildings,r.building)))
  }
 }
 const t=s.today
 ensure(Number.isSafeInteger(D.forecast(s,false).profit))
 ensure(D.assetValue(s)-s.base===s.total.profit+t.rev+t.bonus-t.cogs-t.freight-t.waste-t.extra)
 return s
}
function pack(state){return JSON.stringify({game:'moloko-valley',version:state.v,state})}
function read(text){
 ensure(str(text,2000000))
 const file=JSON.parse(text)
 ensure(file?.game==='moloko-valley'&&[1,2,3].includes(file.version)&&file.version===file.state?.v)
 return validate(file.state)
}
// Keep two detached start states in slot metadata, never inside a game.
 // The rolling one becomes a replay only after its seventh real evening.
 function weekHistory(old,state){
  if(!D.adult(state)||state.day<8)return
  const prior=old?.weeks||{}
  const start=state.league?.start??(state.day-(state.day-1)%7)
  // A snapshot from the middle of the first day would include opening
  // transactions twice in profit, but omit them from the number of cases.
  if(start!==state.day||state.today.minutes!==0||prior.open?.day===state.day)return old?.weeks
  // Imported 08:00 states can already contain production or partial milking.
  // Changing a preference or resaving that day must not make them eligible.
  if((!old||old.state?.day===state.day)&&(state.today.done?.length||state.today.sent||state.today.made||state.today.milked||state.today.litres))return old?.weeks
  const weeks={open:state}
  if(prior.open?.day===state.day-7&&prior.open.today.minutes===0&&prior.open.seed===state.seed){
   weeks.last={state:prior.open,score:D.weekStats(D.weekBase(prior.open),state)}
  }else if(prior.last)weeks.last=prior.last
  return weeks
 }
 function checkWeeks(a,state){
  for(const start of [a.open,a.last?.state].filter(Boolean)){
   ensure(start.today?.minutes===0&&start.day<=state.day&&start.seed===state.seed&&start.day>=8&&D.adult(start))
   validate(start)
  }
  if(a.last){
   const {state:old,score:v}=a.last
   ensure(old.day+7<=state.day&&num(v.qty)&&num(v.profit,-1e12)&&num(v.rank,0,5))
  }
  return a
 }
 return {validate,migrate,pack,read,weekHistory,checkWeeks}
})(typeof module==='undefined'?Dairy:require('./sim.js'))
if(typeof module!=='undefined')module.exports=ValleySaves
