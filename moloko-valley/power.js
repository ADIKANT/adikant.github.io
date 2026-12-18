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
   why:(!expert(s)&&!(s.today.made&&s.today.agreement?.grid===key))||!tariffs.includes(key)?'Только в режиме «Эксперт»':solar&&!open?'Сначала постройте свой цех':''}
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
  const o=s.orders.filter(o=>o.accepted||o.id===id)
   .sort((a,b)=>a.until-b.until||Number(b.id===id)-Number(a.id===id)||a.id-b.id)[0]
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
  return {id:o.id,store:o.store,until:o.until,arrival,latest,missing,why,readyBy,slack:last-arrival,trial:!!o.trial,needed:c.missing}
 }
 function gridAhead(s,key,p,n,select,minute,id=0){
  if(!expert(s)||!tariffs.includes(key)||!Number.isInteger(minute)||minute<=s.today.minutes||minute>839||
     s.today.made&&key!==(s.today.grid||'flat')||tariffQuote(s,key).why)return null
  const future=JSON.parse(JSON.stringify(s))
  if(!future.today.made)setGrid(future,key)
  const done=future.today.made
  if(!D.advance(future,minute-future.today.minutes))return null
  const plan=D.plan(future,p,n,select)
  if(!plan.grid)return null
  return {changes:D.timeChange(s,future),grid:plan.grid,window:launchWindow(future,p,n,select,id),why:plan.why,finish:plan.finish,auto:future.today.made-done,cash:future.cash,pending:s.jobs.length+Number(!!s.building)}
 }
 function gridTimes(s){
  return [s.today.minutes,...[120,180,240,300,360,420,480,540,630,720,780].filter(m=>m>s.today.minutes+7)]
 }
 // Compare the actual fee to be paid at each offered start, including stock
 // and rent. Discard options which change the batch or finish on another day.
 function cheaperSlot(s,key,p,n,select=false){
  if(!expert(s)||key==='flat'||!tariffs.includes(key)||s.today.made&&key!==(s.today.grid||'flat'))return null
  const now=tariffInfo(s,key,p,n,select)
  if(now.why||D.plan(s,p,n,select).blocked.some(x=>x.code!=='cash')||now.fee>s.cash)return null
  let best=null
  for(const m of gridTimes(s)){
   if(m<=now.minute)continue
   const q=gridAhead(s,key,p,n,select,m)
   if(!q||q.why||q.auto||q.window?.slack<0||q.finish>=s.day*840||q.grid.fee>=(best?.fee??now.fee))continue
   best={minute:m,fee:q.grid.fee,save:now.fee-q.grid.fee,finish:q.finish}
  }
  return best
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
 return {tariffs,expert,tariffInfo,tariffQuote,setGrid,gridTimes,launchWindow,gridAhead,cheaperSlot,waitGrid,dryHayInfo}
}
if(typeof module!=='undefined')module.exports=DairyPower
