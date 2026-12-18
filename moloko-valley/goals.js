// Season targets are fixed before the closing shift, so a sale on the
// last day never hurts next season. No streak requires daily attendance.
function DairyGoals(D){
 'use strict'
 const {max,min,ceil,round}=Math
 const seasonStart=day=>day-(day-1)%14
 const premiumCases=t=>D.sum(t.done,o=>o.grade>=96?o.q:0)
 const stretch={growth:1800,grade:1800}
 const courses={north:{name:D.shops[3].name,goal:3},local:{name:'Свежая витрина',goal:4}}
 function targetAfter(s,lastDay){
  // Median of up to two seasons, excluding the final shift of each.
  // A single record day or a holiday cannot set the next target.
  const daily=s.history.filter(r=>r.day<lastDay&&r.day>lastDay-28&&r.day%14&&Number.isSafeInteger(r.sent))
    .map(r=>r.sent).sort((a,b)=>a-b)
  const n=daily.length
  const median=n?(daily[(n-1)>>1]+daily[n>>1])/2:1
  return max(12,round(median*12))
 }
 function seasonPlan(s,next=false){
  const start=seasonStart(s.day)+(next?14:0),goal=next?targetAfter(s,start-1):s.seasonGoal
  const span=next?[]:s.history.filter(r=>r.day>=start&&r.day<s.day)
  const sent=next?0:s.today.sent+D.sum(span,r=>r.sent||0)
  const fineCases=next?0:premiumCases(s.today)+D.sum(span,r=>r.fineCases||0)
  const choice=(next?s.nextBonus:s.bonusGoal)||''
  // The base allows two quiet days. Growth asks for more than fourteen
  // median days. A quality goal only counts boxes accepted at the shops.
  const growth=goal+max(3,ceil(goal*18/100)),grade=max(4,ceil(goal*110/100))
  const base=sent>=goal?1200+20*sent:0
  const extra=base&&choice&&(choice==='growth'?sent>=growth:fineCases>=grade)?stretch[choice]:0
  return {start,goal,sent,fineCases,choice,growth,grade,base,extra}
 }
 function chooseBonus(s,key,next=false){
  if(!D.adult(s)||key!==''&&!Object.hasOwn(stretch,key))return false
  if(next?s.day%14!==0:s.day-seasonStart(s.day)>2)return false
  const field=next?'nextBonus':'bonusGoal'
  if(key)s[field]=key
  else delete s[field]
  return true
 }
 const unlocked=s=>D.adult(s)&&(Object.values(s.buildings).includes(3)||s.recipes.length===D.products.length||s.tech.some(row=>row.includes(3)))
 const courseStart=s=>seasonStart(s.day)+(s.day-seasonStart(s.day)>8?14:0)
 function chooseCourse(s,key){
  if(!unlocked(s)||s.direction||!Object.hasOwn(courses,key)||key==='north'&&s.rep<75)return false
  const start=courseStart(s)
  s.direction={key,start,until:start+13,marks:[],failed:false,joined:s.day}
  if(start<=s.day)addCourseOrder(s)
  return true
 }
 const ownGoal=s=>s.direction&&s.direction.start<=s.day&&s.direction.until>=s.day
 const onCourse=s=>ownGoal(s)&&!s.direction.failed&&s.direction.marks.length<courses[s.direction.key].goal
 function addCourseOrder(s){
  if(!onCourse(s)||s.orders.length>=46||s.orders.some(o=>o.special))return
  const a=s.direction,north=a.key==='north'
  if(north&&(a.marks.includes(s.day)||s.orders.some(o=>o.store===3&&o.q>=3)))return
  const available=north?[3]:D.shops.filter(b=>!a.marks.includes(b.id)&&b.rep<=s.rep&&
   (b.id!==5||s.recipes.some(p=>[1,7,10,3].includes(p)))).map(b=>b.id)
  if(!available.length)return
  const shop=available[Math.floor(D.roll(s.seed,s.day,4519)*available.length)]
  const pool=s.recipes.filter(p=>shop===4?[0,4].includes(p):shop===5?[1,7,10,3].includes(p):true)
   .filter(p=>!s.orders.some(o=>o.p===p&&o.store===shop))
  if(!pool.length)return
  const p=pool[Math.floor(D.roll(s.seed,s.day,shop,4520)*pool.length)]
  s.orders.push(D.offer(s,p,north?3:2,shop,{special:true,standard:north?90:94,until:s.day}))
 }
 function courseService(s,o,batch){
  if(o.personal){
   s.souvenir={day:s.day,p:o.p,store:o.store,q:o.q,grade:batch.quality,count:1+(s.souvenir?.count||0)}
   D.note(s,D.shops[o.store].name+'. Покупатель благодарит за поставку. Качество '+batch.quality+'.','trophy')
  }
  if(!onCourse(s))return
  const a=s.direction,north=a.key==='north',mark=north?s.day:o.store
  if(a.marks.includes(mark)||(north?o.store!==3||o.q<3||batch.quality<90:o.q>2||batch.quality<94))return
  a.marks.push(mark)
  D.note(s,courses[a.key].name+'. В зачете '+a.marks.length+' из '+courses[a.key].goal+'.','trophy')
 }
 function finishSeason(s){
  // Called before rotating the day and before truncating the history.
  const result=seasonPlan(s),a=s.direction
  result.next=targetAfter(s,s.day)
  if(a&&a.until===s.day){
   result.key=a.key;result.count=a.marks.length
   result.won=!a.failed&&a.marks.length===courses[a.key].goal
   delete s.direction
  }
  return result
 }
 function awardSeason(s,result){
  s.seasonResult=result;s.seasonGoal=result.next
  if(s.nextBonus)s.bonusGoal=s.nextBonus
  else delete s.bonusGoal
  delete s.nextBonus
  if(result.base)D.prize(s,result.base,'Успешный сезон')
  if(result.extra)D.prize(s,result.extra,result.choice==='growth'?'Рост поставок':'Отличное качество')
  if(result.won){
   const record=s.distinctions??={}
   record[result.key]=(record[result.key]||0)+1
   D.prize(s,2400,courses[result.key].name)
   inviteMaster(s,result.key==='north'?3:null)
  }
 }
 function inviteMaster(s,store=null){
  if(!D.adult(s)||D.level(s)<D.levels.length||s.invitation?.until>=s.day||s.orders.some(o=>o.personal))return
  const last=(s.service||[]).find(r=>store===null||r.store===store)
  const i=store??last?.store??0,p=last?.p??0
  const q=min(3,D.capacity(s))
  s.invitation={day:s.day,until:s.day+6,store:i,p,q,unit:round(D.quote(s,p)*D.shops[i].rate*1.18)}
  D.note(s,D.shops[i].name+'. Личное приглашение на заказ без очереди до дня '+s.invitation.until+'.','trophy')
 }
 function claimInvite(s){
  const v=s.invitation
  if(!v||v.until<s.day||s.orders.length>=47)return false
  const o=D.offer(s,v.p,v.q,v.store,{personal:true,standard:94,until:s.day+1})
  o.unit=v.unit
  s.orders.unshift(o);s.focusOrder=o.id
  delete s.invitation
  return true
 }
 function weekStats(start,s){
  const a={start:start.day,until:start.day+6,p:start.p}
  return {qty:s.total.qty-start.qty,profit:s.total.profit-start.profit,rank:D.standings({...s,league:a}).rank}
 }
 const weekBase=s=>({day:s.day,p:s.league?.p??0,qty:s.total.qty,profit:s.total.profit})
 function rematch(s,score){
  const copy=JSON.parse(JSON.stringify(s))
  copy.rematch={...weekBase(s),target:{...score}}
  copy.name=D.clean('Повтор. '+s.name)
  return copy
 }
 function finishRematch(s){
  const a=s.rematch
  if(a&&!a.result&&a.day+7===s.day){
   a.result=weekStats(a,s)
   D.note(s,'Повтор недели завершен. Сравните продажи, прибыль и место в профиле.','trophy')
  }
 }
 return {seasonStart,premiumCases,targetAfter,seasonPlan,stretch,chooseBonus,courses,courseUnlocked:unlocked,
  courseStart,chooseCourse,addCourseOrder,courseService,finishSeason,awardSeason,inviteMaster,claimInvite,
  weekStats,weekBase,rematch,finishRematch}
}
if(typeof module!=='undefined')module.exports=DairyGoals
