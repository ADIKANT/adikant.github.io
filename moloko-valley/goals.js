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
 // Optional festival programmes after the complete recipe book. They do
 // not change any automatic target, market roll or existing contract.
 const festivals={
  growth:{name:'Большая партия',goal:7,fee:40000,prize:61000,q:5,grade:90,by:540,products:[2,9,5,8,1,10,0],stores:[1,0]},
  grade:{name:'Утренняя дегустация',goal:6,fee:32000,prize:52000,q:2,grade:98,by:240,products:[1,10,11,3,7,5],stores:[1,5]},
  local:{name:'Свое меню',goal:8,fee:24000,prize:40000,q:1,grade:94,by:720,products:[0,1,3,4,5,6,7,8,9,10,11,2],stores:[0,1]},
  north:{name:'Северный маршрут',goal:8,fee:50000,prize:78000,q:4,grade:96,by:360,products:[3,7,6,11,4,0,8,5],stores:[3]}
 }
 const hasFestival=s=>D.adult(s)&&s.recipes.length===D.products.length
 function festivalQuote(s,key){
  if(!Object.hasOwn(festivals,key))return null
  const rule=festivals[key],start=seasonStart(s.day)+(s.day-seasonStart(s.day)>2?14:0)
  const why=!hasFestival(s)?'Сначала откройте все рецепты':s.festival?'У вас уже есть программа':
   D.capacity(s)<rule.q?'Расширьте линию до '+rule.q+' мест':
   rule.stores.some(i=>s.rep<D.shops[i].rep)?'Нужна репутация от '+max(...rule.stores.map(i=>D.shops[i].rep)):
   s.cash<rule.fee?'Не хватает '+(rule.fee-s.cash)+' ₽ на взнос':''
  return {...rule,start,until:start+13,after:s.cash-rule.fee,why}
 }
 function festivalMenu(s,a){
  const r=festivals[a.key]
  const z={seed:s.seed,day:0}
  return Array.from({length:r.goal},(_,i)=>D.friendCycle({...z,day:i},r.products,60071+a.start,0))
 }
 function festivalRequest(s){
  const a=s.festival
  if(!a||s.day<a.start||s.day>a.until||a.day===s.day)return null
  const r=festivals[a.key]
  if(a.marks.length>=r.goal||s.today.minutes>=r.by||s.orders.length>=46)return null
  // Repetition is determined by successful deliveries, not rerolls.
  const p=festivalMenu(s,a)[a.marks.length],store=r.stores[a.marks.length%r.stores.length]
  return {p,store,q:r.q,standard:r.grade,unit:round(D.quote(s,p)*D.shops[store].rate*1.12),by:r.by}
 }
 // The shop accepts paid deliveries through closing time. A festival
 // counts only earlier arrivals. A van already in transit still counts
 // towards the attainable number of show days, even on the final day.
 const showDeadline=(s,o)=>o?.festival?(s.day-1)*840+festivals[o.festival].by:Infinity
 function festivalWindow(s){
  const a=s.festival
  if(!a||s.day<a.start||a.marks.length>=festivals[a.key].goal)return null
  const by=festivals[a.key].by,end=(s.day-1)*840+by
  const order=s.orders.find(o=>o.festival===a.key)
  const job=s.jobs.find(j=>j.order?.festival===a.key)
  const request=festivalRequest(s)
  const target=order||(request&&{...request,id:s.seq,until:s.day})
  const first=target?D.now(s)+D.orderWindow(s,target).first:job?.end
  const earned=a.marks.at(-1)===s.day
  const delivered=s.today.done.some(o=>o.festival===a.key)
  const possible=!earned&&first<end
  return {by,end,order,job,request,first,earned,delivered,possible,
   left:a.until-s.day+Number(possible)}
 }
 function enterFestival(s,key){
  const r=festivalQuote(s,key)
  if(!r||r.why)return false
  D.book(s,-r.fee,'Фестиваль. '+r.name);s.today.extra+=r.fee
  s.festival={key,start:r.start,until:r.until,marks:[]}
  return true
 }
 function festivalOrder(s){
  const request=festivalRequest(s)
  if(!request)return false
  const a=s.festival,{p,q,store,standard,unit}=request
  const o=D.offer(s,p,q,store,{until:s.day,festival:a.key,standard,unit})
  o.unit=unit;o.standard=standard
  s.orders.push(o);s.focusOrder=o.id;a.day=s.day
  return true
 }
 function festivalService(s,o,batch){
  const a=s.festival
  if(!a||!o.festival||o.festival!==a.key||a.day!==s.day||s.day<a.start||s.day>a.until)return
  const r=festivals[a.key],n=a.marks.length
  if(n>=r.goal||a.marks.includes(s.day)||o.p!==festivalMenu(s,a)[n]||
    o.store!==r.stores[n%r.stores.length]||o.q!==r.q||batch.quality<r.grade)return
  if(s.today.minutes>=r.by){
   D.note(s,'Магазин принял груз после фестивального показа. Оплата за заказ сохранится.','truck')
   return
  }
  a.marks.push(s.day)
  D.note(s,r.name+'. Поставка на фестиваль '+a.marks.length+' из '+r.goal+'.','trophy')
 }
 function festivalFinish(s,result){
  const f=s.festival
  if(!f||s.day!==f.until)return
  const rule=festivals[f.key],count=f.marks.length
  result.festival={key:f.key,count,prize:count===rule.goal?rule.prize:0}
  delete s.festival
 }

 function finishSeason(s){
  // Called before rotating the day and before truncating the history.
  const result=seasonPlan(s),a=s.direction
  result.next=targetAfter(s,s.day)
  festivalFinish(s,result)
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
  if(result.festival?.prize){
   const {key,prize}=result.festival,record=s.festivalCups??={}
   record[key]=(record[key]||0)+1
   D.prize(s,prize,'Кубок фестиваля. '+festivals[key].name)
  }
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
 // Three optional season goals. The farm keeps one notebook until the end
 // of the season. A pause or a mode switch never resets a completed day.
 const regularBonus=12
 const clubRules={
  early:{name:'К открытию',goal:4,store:1,q:2,grade:92,
   rule:'В четыре разных дня доставьте заказ в магазин до 12:00. В эти дни обойдитесь без срочной покупки молока у соседей.'},
  pair:{name:'Один фургон',goal:3,store:2,q:4,grade:96,
   rule:'В три разных дня развезите заказы в два магазина одним рейсом. Средняя оценка каждого заказа должна быть не ниже 96. Других поставок магазинам в этот день быть не должно.'},
  care:{name:'Заботливый двор',goal:5,store:0,q:1,grade:94,
   rule:'В пять разных дней накормите всех коров дома и погладьте хотя бы одну. Можно позвать Нину. К вечеру здоровье каждой коровы должно быть не ниже 85.'}
 }
 const hasClub=s=>D.adult(s)&&(!!s.club||!!s.regulars||D.expert(s)||s.buildings.works>=2||unlocked(s)||s.cows.some(c=>c.unfed>0))
 function clubPlan(s,key=s.club?.active){
  if(!Object.hasOwn(clubRules,key))return null
  const r=clubRules[key],f=s.club,marks=f?.marks[key]||[]
  const done=s.today.done.filter(o=>!o.trial),last=seasonStart(s.day)+13
  const start=f?.start??(last-s.day+1<r.goal?last+1:last-13)
  const active=f?.active===key,ready=active&&s.day>=start,won=marks.length>=r.goal
  let reason=''
  if(won)reason='Цель выполнена. Открыт постоянный покупатель.'
  else if(s.day<start)reason='Старт в день '+start+'.'
  else if(key==='care'){
   if(s.pasture)reason='За стадом сейчас ухаживают соседи.'
   else if(s.cows.some(c=>c.lastFeed!==s.day))reason='Покормите всех коров.'
   else if(!s.cows.some(c=>c.lastCare===s.day))reason='Погладьте одну корову.'
   else if(s.cows.some(c=>c.health<85))reason='Кому-то из стада нужен отдых.'
  }else if(key==='early'){
   if(s.today.ordered?.['0_raw'])reason='Сегодня купили молоко срочно. Попробуйте завтра.'
   else if(!done.some(o=>o.clubDay===key&&o.arrived<240))reason=s.today.minutes>=240?'Сегодня не успели. Следующая попытка завтра до полудня.':'Нужна поставка до 12:00.'
  }else{
   const trips=new Set(done.map(o=>o.departure??-o.id))
   if(trips.size>1)reason='Сегодня было несколько рейсов. Попробуйте завтра.'
   else if(done.some(o=>o.grade<96))reason='В сегодняшней поставке оценка ниже 96.'
   else if(new Set(done.filter(o=>o.clubDay===key).map(o=>o.store)).size<2)reason='Нужны две остановки в одной развозке.'
  }
  const today=ready&&!won&&!reason
  const lock=!hasClub(s)?'Улучшите цех до второго уровня или выберите режим "Эксперт".':
   key==='pair'&&!s.buildings.garage?'Сначала постройте гараж.':
   !won&&f&&f.until-s.day+1<r.goal-marks.length?'До конца сезона не хватит дней. Заработанные отметки останутся до подведения итогов.':''
  return {...r,key,start,until:start+13,marks:marks.slice(),active,won,today,reason,lock}
 }
 function chooseClub(s,key){
  if(!hasClub(s))return false
  if(key==='off'){
   if(!s.club?.active)return false
   s.club.active=''
   return true
  }
  const a=clubPlan(s,key)
  if(!a||a.lock||a.won||a.active)return false
  s.club??={start:a.start,until:a.until,marks:{early:[],pair:[],care:[]}}
  s.club.active=key
  return true
 }
 function clubNight(s){
  const f=s.club
  if(!f||f.start>s.day)return
  const a=clubPlan(s)
  if(a?.today&&!f.marks[a.key].includes(s.day)){
   const n=f.marks[a.key].push(s.day)
   const success=n===a.goal
   if(success){
    const book=s.regulars??={}
    book[a.key]=(book[a.key]||0)+1
   }
   D.note(s,a.name+'. Зачтено '+n+' из '+a.goal+'. '+(success?'Теперь вы выбираете продукт для заказа. Покупатель '+D.shops[a.store].name+'.':'День зачтен.'),'trophy')
  }
  if(s.day===f.until)delete s.club
 }
 // One non-binding call per buyer each week. The player selects a product.
 // Ordinary stock allocation, deadlines, payment and transport still apply.
 function regularOffer(s,key,p){
  if(!Object.hasOwn(clubRules,key)||!s.regulars?.[key]||!Number.isInteger(p)||!s.recipes.includes(p))return null
  const {store,q,grade}=clubRules[key],week=s.day-(s.day-1)%7
  const why=s.calls?.[key]===week?'Следующий заказ в день '+(week+7)+'.':
   s.orders.length>=46?'Сначала отправьте один из заказов.':''
  const unit=round(D.quote(s,p)*D.shops[store].rate*(1+regularBonus/100))
  return {p,q,store,unit,week,grade,until:s.day+1,why}
 }
 function callRegular(s,key,p){
  const a=regularOffer(s,key,p)
  if(!a||a.why)return false
  const o=D.offer(s,p,a.q,a.store,{personal:true,regular:key,standard:a.grade,until:a.until,unit:a.unit})
  s.orders.unshift(o);s.focusOrder=o.id
  ;(s.calls??={})[key]=a.week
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
 return {regularBonus,clubRules,hasClub,clubPlan,chooseClub,clubNight,regularOffer,callRegular,festivals,festivalMenu,showDeadline,festivalWindow,hasFestival,festivalQuote,enterFestival,festivalRequest,festivalOrder,festivalService,seasonStart,premiumCases,targetAfter,seasonPlan,stretch,chooseBonus,courses,courseUnlocked:unlocked,
  courseStart,chooseCourse,addCourseOrder,courseService,finishSeason,awardSeason,inviteMaster,claimInvite,
  weekStats,weekBase,rematch,finishRematch}
}
if(typeof module!=='undefined')module.exports=DairyGoals
