// Optional day-ahead energy planning. The agreed processing charge belongs
// to the batch and is never repriced in transit, on screen refresh or at midnight.
function DairyPower(D){
 'use strict'
 const tariffs=['flat','market','roof']
 const expert=s=>D.style(s)==='expert'
 function queueMinute(s){
  // Supplier fixes the tariff at booking if the queue crosses closing time.
  const start=s.jobs.reduce((a,j)=>j.type==='make'?Math.max(a,j.end):a,D.now(s))
  return Math.min(839,start-(s.day-1)*840)
 }
 function tariffQuote(s,key,minutes=queueMinute(s),day=s.day){
  const c=D.climate(s,minutes,day),open=!!s.buildings.works
  const spot=Math.round([12,-23,43,6][c.slot]+(D.roll(s.seed,day,2607,c.slot)-.52)*77+
   (c.temp>=28||c.temp<=-9?16:0)-(c.light/5))
  const solar=key==='roof'
  const change=solar?10-Math.round(c.light*1.25):key==='market'?spot:0
  return {key,change,light:c.light,rent:solar&&(day!==s.day||!s.today.made)?92:0,
   why:(!expert(s)&&!(s.today.made&&s.today.agreement?.grid===key))||!tariffs.includes(key)?'Только в режиме "Эксперт"':solar&&!open?'Сначала постройте свой цех':''}
 }
 function tariffInfo(s,key,p,n,select=false){
  const unit=D.unitCost(s,p,select)
  const minute=queueMinute(s),z=tariffQuote(s,key,minute)
  const stock=D.sum(D.products[p].needs,k=>Math.min(n,s.supplies[k].qty)*D.materials[k].credit)
  const regular=Math.max(35*n,unit*n-stock)
  const fee=z.why?regular:Math.max(35*n,(unit+z.change)*n-stock)+z.rent
  return {...z,fee,regular,minute,delta:fee-regular}
 }
 function setGrid(s,key,later=false){
  if(!expert(s)||!tariffs.includes(key)||!later&&s.today.made)return false
  const q=tariffQuote(s,key)
  if(q.why)return false
  if(later)s.nextGrid=key
  else s.today.grid=key
  return true
 }
 // Project pending work, construction and helpers on a private copy. A real
 // wait uses exactly the same clock and never orders a new batch itself.
 // Deadline assumes a hired refrigerated route (or a fixed collection).
 // Use the weather at departure, including any jobs run by staff while waiting.
 function launchWindow(s,p,n,select=false,id=0){
  const o=id?s.orders.find(o=>o.id===id):s.orders.find(o=>o.p===p&&(o.festival||D.breakfastOrder(s,o)))||
   s.orders.filter(o=>o.accepted&&o.p===p).sort((a,b)=>a.until-b.until||a.id-b.id)[0]
  if(!o)return null
  const c=D.cover(s,o),a=D.plan(s,p,n,select)
  const contributes=p===o.p&&a.quality>=D.standard(o)
  const missing=Math.max(0,c.missing-(contributes?n:0))
  const next=missing?D.plan(s,o.p,missing,true):null
  const readyBy=Math.max(c.at||0,c.missing?a.finish+(next?next.minutes:0):D.now(s))
  const routeAt=at=>{
   const v={...s,day:Math.floor(at/840)+1,today:{...s.today,minutes:at%840}}
   return D.freight(v,o,'hire','safe').minutes
  }
  const last=o.until*840-1
  let leave=last
  for(let i=0;i<5;i++)leave=last-routeAt(leave)
  const duration=c.missing?a.minutes+10+(next?next.minutes:0):0
  const latest=leave-duration,arrival=readyBy+routeAt(readyBy)
  const why=a.why||(!c.missing?'':missing&&(a.line<n+missing||a.room<n+missing||a.after<next.litres)?'На остаток заказа проверьте сырье и места на линии.':'')
  const deadline=D.showDeadline(s,o)
  let show=null
  if(Number.isFinite(deadline)){
   const earliest=D.firstRoad(s,o,readyBy).arrival
   // A perfect load is an optimistic bound. Quote a trip the player can
   // actually send with the current loading, cash, quality and staff decisions.
   const t=JSON.parse(JSON.stringify(s))
   let actual=null
   if(!missing&&readyBy<s.day*840&&(!c.missing||D.produce(t,p,n,select))){
    if(readyBy>D.now(t))D.advance(t,readyBy-D.now(t))
    const quote=D.delivery(t,o).best
    if(!quote.why&&t.orders.some(x=>x.id===o.id))actual=quote.end
   }
   show={deadline,earliest,actual,onTime:actual!==null&&actual<deadline,...(D.breakfastOrder(s,o)?{breakfast:true}:{})}
  }
  return {id:o.id,store:o.store,until:o.until,show,arrival,latest,missing,why,readyBy,slack:last-arrival,trial:!!o.trial,needed:c.missing}
 }
 // A low processing fee helps only if the next delivery remains possible.
 // Use the exact dispatch quote after the last pack and any helper actions.
 function gridCheck(s,p,n,select,w){
  const trip=D.batchTrip(s,p,n,select,w?.id)
  if(!trip)return null
  const joint=!w&&trip.joint?.missing&&!trip.missing
  const early=s.club?.active==='early'&&D.clubPlan(s)
  const by=(s.day-1)*840+240
  const late=!!(early?.possible&&!early.today&&!early.won&&s.day>=early.start&&trip.arrival>=by&&
    !s.jobs.some(j=>j.order&&!j.order.trial&&j.end<by))
  if(!joint&&!trip.missing&&!late)return null
  return {store:trip.store,freight:joint?trip.joint.fee:trip.freight,missing:joint?trip.joint.missing:trip.missing,
   free:trip.free,joint:!!joint,late,arrival:trip.arrival}
 }
 const risky=q=>!!(q.risk||q.changes?.missedClub||q.changes?.missedShow||q.changes?.risk.some(r=>!r.recoverable))
 function gridAhead(s,key,p,n,select,minute,id=0){
  if(!expert(s)||!tariffs.includes(key)||!Number.isInteger(minute)||minute<=s.today.minutes||minute>839||
     s.today.made&&key!==(s.today.grid||'flat')||tariffQuote(s,key).why)return null
  const future=JSON.parse(JSON.stringify(s))
  if(!future.today.made)setGrid(future,key)
  const done=future.today.made
  if(!D.advance(future,minute-future.today.minutes))return null
  const plan=D.plan(future,p,n,select)
  if(!plan.grid)return null
  const window=launchWindow(future,p,n,select,id)
  const risk=!plan.why?gridCheck(future,p,n,select,window):null
  return {changes:D.timeChange(s,future),grid:plan.grid,window,risk,why:plan.why,finish:plan.finish,auto:future.today.made-done,cash:future.cash,pending:s.jobs.length+Number(!!s.building)}
 }
 function gridTimes(s){
  return [s.today.minutes,...[120,180,240,300,360,420,480,540,630,720,780].filter(m=>m>s.today.minutes+7)]
 }
 // Compare the actual fee to be paid at each offered start, including stock
 // and rent. Discard options which change the batch or finish on another day.
 const missesWindow=(s,w)=>w?.show&&!w.show.onTime&&!(w.show.breakfast&&s.today.minutes>=240)
 function cheaperSlot(s,key,p,n,select=false,id=0){
  if(!expert(s)||key==='flat'||!tariffs.includes(key)||s.today.made&&key!==(s.today.grid||'flat'))return null
  const now=tariffInfo(s,key,p,n,select)
  if(now.why||D.plan(s,p,n,select).blocked.some(x=>x.code!=='cash')||now.fee>s.cash)return null
  let best=null
  for(const m of gridTimes(s)){
   if(m<=now.minute)continue
   const q=gridAhead(s,key,p,n,select,m,id)
   if(!q||q.why||q.auto||risky(q)||id&&!q.window||q.window?.why||missesWindow(s,q.window)||q.window?.slack<0||q.finish>=s.day*840||q.grid.fee>=(best?.fee??now.fee))continue
   best={minute:m,fee:q.grid.fee,save:now.fee-q.grid.fee,finish:q.finish,show:q.window?.show}
  }
  return best
 }
 // Compare payable totals, never the change within a single tariff.
 // Once the first job has been booked, the supplier cannot be switched.
 function tariffComparison(s,p,n,select=false,id=0){
  const available=[],later=[],warnings=[]
  if(!expert(s))return {now:null,later:null}
  for(const key of (s.today.made?[s.today.grid||'flat']:tariffs)){
   const v={...s,today:{...s.today,grid:key}}
   if(tariffQuote(v,key).why)continue
   const a=D.plan(v,p,n,select)
   if(!a.grid||a.blocked.some(x=>x.code!=='cash'))continue
   const w=launchWindow(v,p,n,select,id)
   const safe=w=>!(id&&!w||w?.why||w?.slack<0||missesWindow(s,w))
   if(!a.why&&a.finish<s.day*840){
    const risk=gridCheck(v,p,n,select,w)
    const slot={key,minute:a.grid.minute,fee:a.fee,finish:a.finish,show:w?.show}
    if(risk)warnings.push({...slot,now:true,risk})
    else if(safe(w))available.push(slot)
   }
   if(key==='flat')continue
   let best=null
   for(const m of gridTimes(v)){
    if(m<=a.grid.minute)continue
    const q=gridAhead(v,key,p,n,select,m,id)
    if(!q||q.why||q.auto||q.finish>=s.day*840||best&&q.grid.fee>=best.fee)continue
    if(q.risk||q.changes.missedClub||q.changes.missedShow)warnings.push({key,minute:m,fee:q.grid.fee,risk:q.risk||{club:q.changes.missedClub,show:q.changes.missedShow}})
    if(risky(q)||!safe(q.window))continue
    best={key,minute:m,fee:q.grid.fee,finish:q.finish,show:q.window?.show}
   }
   if(best)later.push(best)
  }
  const min=list=>list.sort((a,b)=>a.fee-b.fee||a.minute-b.minute)[0]||null
  return {now:min(available),later:min(later),available,laterChoices:later,warnings}
 }
 function waitGrid(s,key,p,n,select,minute){
  const q=gridAhead(s,key,p,n,select,minute)
  if(!q||q.why)return false
  if(!s.today.made&&!setGrid(s,key))return false
  return D.advance(s,minute-s.today.minutes)
 }
 function dryHayInfo(s){
  const time=82,end=s.today.minutes+time
  const sun=D.climate(s),after=D.climate(s,end)
  const peak=Math.min(sun.light,after.light)
  const why=!s.buildings.field?'Нужно свое поле':sun.season===3?'Зимой сено сушим под крышей':
   end>839?'Сегодня уже не успеть':sun.rain||after.rain?'На поле мокро':peak<36?'Слишком мало солнца':''
  return {why,time,quality:why?94:94+Math.ceil(peak*.06)}
 }
 return {tariffs,expert,tariffInfo,tariffQuote,setGrid,gridTimes,launchWindow,gridAhead,cheaperSlot,tariffComparison,waitGrid,dryHayInfo}
}
if(typeof module!=='undefined')module.exports=DairyPower
