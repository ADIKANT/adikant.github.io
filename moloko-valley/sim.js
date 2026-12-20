// Domain composition. No DOM, animation frame or wall clock drives a transaction.
const Dairy=(()=>{
'use strict'
const server=typeof module!=='undefined'&&module.exports
const data=server?require('./content.js'):MilkBook
const mixins=server?['calendar','herd','works','market','dispatch','fleet','village','awards','neighbors','strategy','homestead','modes','trails','power','kitchen','inquiry','commitments','bids','goals','recap'].map(name=>require('./'+name+'.js')):
 [DairyCalendar,DairyHerd,DairyWorks,DairyMarket,DairyDispatch,DairyFleet,DairyVillage,DairyAwards,DairyNeighbors,DairyStrategy,DairyHome,DairyModes,DairyTrails,DairyPower,DairyKitchen,DairyInquiry,DairyCommitments,DairyBids,DairyGoals,DairyRecap]
const {products,buildings,staff,levels}=data
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const sum=(a,f)=>a.reduce((r,x)=>r+f(x),0)
const now=s=>(s.day-1)*840+s.today.minutes
const maxMinutes=839
const level=s=>levels.filter(x=>x<=s.xp).length
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('ru',{granularity:'grapheme'}):null
function nameLimit(text,len=28){
 if(typeof text!=='string')return ''
 // Reject lone UTF-16 halves while preserving valid pairs. Input events
 // can temporarily contain an incomplete composition, handled by the UI.
 text=text.replace(/[\ud800-\udfff]/gu,'')
 if(text.length<=len)return text
 const clusters=segmenter?segmenter.segment(text):text.match(/(?:\p{Regional_Indicator}{2}|.)(?:\p{Mark}|\p{Emoji_Modifier}|\u200d.)*/gu)||[]
 let result='',n=0
 for(const value of clusters){
  const part=segmenter?value.segment:value
  if(++n>len||result.length+part.length>112)break
  result+=part
 }
 return result
}
function clean(name,len=28){
 return typeof name==='string'?nameLimit(name.replace(/[<>&"\u0000-\u001f]/g,'').trim(),len).trimEnd():''
}
function roll(seed,...args){
 let h=seed>>>0
 for(const n of args){
  h=Math.imul(h^(n>>>0),0x7feb352d);h=Math.imul(h^(h>>>16),0x846ca68b);h^=h>>>16
 }
 return (h>>>0)/4294967296
}
function rand(s,channel){return roll(s.seed,{market:13,rivals:71,inbound:115,story:15,orders:46}[channel],++s.streams[channel])}
// Save v3 excludes raw double quotes. Keep the established spelling of paired
// quotes in generated labels on disk. The UI formats both old and new ledgers.
const recordLabel=label=>label.replace(/"([^"]+)"/g,'\u00ab$1\u00bb')
function book(s,amount,name,kind='trade'){
 if(!Number.isSafeInteger(amount))throw Error('Invalid ledger amount')
 s.cash+=amount
 if(kind==='asset')s.invested-=amount
 s.log.unshift({day:s.day,amount,name:recordLabel(name),kind});if(s.log.length>240)s.log.pop()
 if(amount>0)s.today.in+=amount
 else s.today.out-=amount
}
function note(s,text,pic='list',target){
 s.journal.unshift({id:s.seq++,text:recordLabel(text),pic,day:s.day,time:s.today.minutes,...(target?{target}:{})})
 if(s.journal.length>70)s.journal.pop()
}
function prize(s,n,name,target){s.today.bonus+=n;book(s,n,name);note(s,name+', '+n+' ₽','trophy',target)}
function job(s,type,title,minutes,extras={},start=now(s)){
 const j={id:s.seq++,type,title:recordLabel(title),start,end:start+minutes,route:'short',...extras}
 for(const key of ['name','origin'])if(typeof j[key]==='string')j[key]=recordLabel(j[key])
 s.jobs.push(j)
 s.jobs.sort((a,b)=>a.end-b.end||a.id-b.id)
}
const D={...data,clamp,sum,now,maxMinutes,clean,nameLimit,level,roll,rand,book,note,prize,job}
for(const init of mixins)Object.assign(D,init(D))
function today(){
 return {minutes:0,in:0,out:0,rev:0,cogs:0,freight:0,bonus:0,extra:0,litres:0,fed:0,used:0,sent:0,made:0,
  discard:0,waste:0,farmCost:0,purchases:0,cut:false,milked:false,done:[],drive:{},load:{},bid:null,spot:[],
  fair:null,openVolume:products.map(()=>0),autoSpent:0}
}
function create(seed=Date.now(),options={}){
 const s={v:3,day:1,seed:seed>>>0,streams:{market:0,story:0,rivals:0,orders:0,inbound:0},seq:1,nextCow:1,
  name:clean(options.name)||'Молочная долина',guide:true,sound:true,ambient:true,reduce:false,animationChoice:false,speed:1,
  cash:2400,loan:0,invested:0,feed:80,feedValue:1040,feedIdx:1,rawIdx:1,supplies:{pack:{qty:0,cost:0},fruit:{qty:0,cost:0},starter:{qty:0,cost:0}},
  cows:[],buildings:{barn:1,field:0,mill:0,works:0,garage:0,lab:0,cold:0},building:null,staff:staff.map(()=>false),budget:1500,
  xp:0,rep:50,streak:0,bestStreak:0,indices:products.map(()=>1),taste:products.map(()=>1),tech:products.map(()=>[0,0,0]),loyalty:data.sellers.map(()=>0),
  jobs:[],orders:[],lots:[],inbound:[],due:[],log:[],history:[],journal:[],storyLog:[],story:null,nextStory:null,
  market:products.map(()=>({shelf:0,loyal:1,buyers:9,filled:0,lastSold:0,rivalSales:0})),rivals:D.initRivals(),recipes:[0],research:null,contract:null,
  today:today(),total:{ship:0,qty:0,milk:0,made:0,deals:0,supply:0,brands:[],profit:0,waste:0,fairs:0,series:0,research:0},badges:[],lessons:[],tips:[],seasonGoal:20}
 s.cows.push(D.makeCow(s,[0,1,2].includes(options.breed)?options.breed:0,options.cow,[0,1,2,3].includes(options.coat)?options.coat:0))
 if(options.build&&options.play!=='little'){s.buildings.barn=0;D.build(s,'barn')}
 s.orders=D.orders(s);s.nextStory=D.schedule(s,4+Math.floor(rand(s,'story')*3))
 D.preparePlay(s,options.play)
 if(D.adult(s)&&['cream','delivery'].includes(options.startGoal))s.startGoal=options.startGoal
 if(typeof options.narrate==='boolean')s.narrate=options.narrate
 s.base=assetValue(s);return s
}
function assetValue(s){
 const moving=sum(s.jobs,j=>j.lot?.cost??j.batch?.cost??j.cost??0)
 return s.cash+s.invested+s.feedValue+sum(s.cows,c=>c.meals)+sum(Object.values(s.supplies),a=>a.cost)+moving+
  sum(s.lots,l=>l.cost)+sum(s.inbound,l=>l.cost)+sum(s.due,d=>d.value)-s.loan
}
function upkeepInfo(s){
 const b=s.buildings
 const upkeep=78+42*s.cows.length+48*b.works+32*b.cold+34*b.garage+24*b.lab+10*b.mill
 const discount=D.junior(s)&&s.day<=7?upkeep/2:0
 return {upkeep,discount,net:upkeep-discount,buildings:upkeep-78-42*s.cows.length}
}
function overhead(s){
 return upkeepInfo(s).net+D.wages(s)
}
// The original total remains authoritative. An old undivided balance
// is shown separately, never invented as an advance or a bank loan.
function debtProfile(s){
 const total=s.loan,advance=s.helpDebt||0
 const prior=s.priorDebt??(s.helpDebt===undefined?total:0)
 const principal=total-advance-prior,basis=Math.min(total,30000)
 return {total,advance,prior,principal,basis,interest:Math.round(basis*.006)}
}
function creditQuote(s,pay=false,limit=Infinity){
 const available=Math.max(0,30000-s.loan)
 const amount=pay?Math.max(0,Math.min(s.loan,s.cash,Number.isSafeInteger(limit)&&limit>0||limit===Infinity?limit:0)):Math.min(5000,available)
 const delta=pay?-amount:amount
 const debt=s.loan+delta
 return {amount,delta,debt,cash:s.cash+delta,available:Math.max(0,30000-debt),interest:Math.round(Math.min(debt,30000)*.006)}
}
function credit(s,pay=false,limit){
 const q=creditQuote(s,pay,limit)
 if(!q.amount)return false
 const {advance,prior}=debtProfile(s),paid=pay?q.amount:0
 s.helpDebt=Math.max(0,advance-paid)
 s.priorDebt=Math.max(0,prior-Math.max(0,paid-advance))
 s.loan=q.debt;book(s,q.delta,pay?'Погашение долга':'Заем кооператива','debt')
 return true
}
function employ(s,i){
 const a=staff[i]
 if(!Number.isInteger(i)||!a||s.buildings[a.building]<a.level||s.total.ship<5)return false
 s.staff[i]=!s.staff[i]
 if(s.staff[i]&&s.today.minutes>=795&&!s.today.worked?.includes(i)){
  const list=s.today.startsTomorrow??=[]
  if(!list.includes(i))list.push(i)
 }else if(s.today.startsTomorrow){
  s.today.startsTomorrow=s.today.startsTomorrow.filter(k=>k!==i)
  if(!s.today.startsTomorrow.length)delete s.today.startsTomorrow
 }
 return true
}
const auto=D.auto
function nextAt(s){
 return Math.min(s.jobs[0]?.end??Infinity,s.building?.end??Infinity)
}
function process(s,j){
 if(j.type==='make')D.pack(s,j)
 else if(j.type==='boxes'){
  if(j.lot.end<s.day){
   s.today.waste+=j.lot.cost
   note(s,'Срок истек в пути. Списано '+j.qty+' ящ., '+products[j.lot.p].name,'p'+j.lot.p)
  }else{
   s.lots.push(j.lot);note(s,j.qty+' ящ. на складе, '+products[j.lot.p].name,'p'+j.lot.p)
  }
 }
 else if(j.type==='order'||j.type==='sale')D.arrive(s,j)
 else D.receive(s,j)
 if(j.type==='milk'&&s.movingCow?.day<s.day)D.moveMorning(s)
 D.milestone(s,j)
}
function advance(s,minutes){
 if(s.booklet||!Number.isSafeInteger(minutes)||minutes<=0||s.today.minutes>=maxMinutes)return false
 const target=Math.min(maxMinutes,s.today.minutes+minutes),base=now(s)-s.today.minutes
 while(nextAt(s)<=base+target){
  const t=nextAt(s)
  s.today.minutes=Math.max(s.today.minutes,t-base)
  D.finishBuild(s)
  while(s.jobs.length&&s.jobs[0].end<=now(s))process(s,s.jobs.shift())
  auto(s)
 }
 s.today.minutes=target
 return true
}
function fast(s){
 const wait=nextAt(s)-now(s)
 return Number.isFinite(wait)&&advance(s,Math.max(1,wait))
}
function debtRescue(s){
 if(s.cash>=550||s.due.length||s.jobs.length||s.inbound.length||D.boxes(s)&&s.cash>=0)return
 const n=1450-s.cash
 const {advance,prior}=debtProfile(s)
 s.helpDebt=advance+n;s.priorDebt=prior;s.today.helpReceived=n
 book(s,n,'Аванс кооператива','debt');s.loan+=n
 note(s,'В долине помогают новичкам. Аванс '+n+' ₽ уже на счете. Погасите его из выручки.','coin')
}
function forecast(s,complete=true){
 if(complete&&(s.jobs.length||s.building)&&s.today.minutes<maxMinutes){
  const copy=JSON.parse(JSON.stringify(s))
  advance(copy,maxMinutes)
  return forecast(copy,false)
 }
 const t=s.today,expire=s.lots.filter(l=>l.end<=s.day),fines=sum(D.missingOrders(s),D.penalty)
 const {interest}=debtProfile(s),fixed=overhead(s)
 const waste=t.waste+sum(expire,l=>l.cost)+sum(s.cows,c=>c.meals)
 const costs=fixed+interest+fines
 const profit=t.rev+t.bonus-t.cogs-t.freight-t.extra-waste-costs
 return {receipts:t.in,rev:t.rev,bonus:t.bonus,cogs:t.cogs,freight:t.freight,extra:t.extra,expire,waste,costs,fines,interest,profit,overhead:fixed,cash:s.cash-costs}
}
function closeDay(s){
 if(s.booklet)return false
 advance(s,maxMinutes)
 if(s.story?.chosen===null)D.decide(s,0)
 const a=forecast(s,false),t=s.today
 if(a.fines){book(s,-a.fines,'Штраф за поставку');s.rep=clamp(s.rep-D.missingOrders(s).length*6,0,100)}
 if(a.interest)book(s,-a.interest,'Проценты')
 book(s,-a.overhead,'Содержание и зарплаты')
 D.collectHonors(s)
 if(s.direction?.key==='north'&&s.direction.start<=s.day&&D.missingOrders(s).some(o=>o.store===3))s.direction.failed=true
 const season=s.day%14===0?D.finishSeason(s):null
 const care=s.pasture?'shared':s.cows.every(c=>c.lastFeed===s.day)?'home':'missed'
 D.breakfastNight(s);D.clubNight(s);D.herdNight(s);D.closeCompetition(s);D.clientsNight(s)
 s.lots=s.lots.filter(l=>l.end>s.day);s.total.profit+=a.profit;s.total.waste+=a.waste
 s.streak=t.done.length&&!a.fines?s.streak+1:0;s.bestStreak=Math.max(s.streak,s.bestStreak)
 const record={...a,rainEnd:D.climate(s,839).rain,expire:a.expire.length,day:s.day,quotes:products.map((_,i)=>D.quote(s,i)),event:s.story?.id??-1,
  sent:t.sent,litres:t.litres,made:t.made,cash:s.cash,fineCases:D.premiumCases(t)}
 if(D.adult(s))record.care=care
 if(t.agreement)record.power={grid:t.agreement.grid,delta:t.agreement.delta}
 else if(D.expert(s))record.power={grid:t.grid||'flat',delta:t.energyDelta||0}
 s.history.unshift(record);s.history.length=Math.min(30,s.history.length)
 if(s.pathsBook)delete s.pathsBook.run
 s.day++;s.today=today()
 if(s.pasture?.back===s.day)delete s.pasture
 if(s.nextGrid){s.today.grid=s.nextGrid;delete s.nextGrid}
 D.moveMorning(s);D.morningStory(s);D.nextMarket(s,t);D.nextVisit(s)
 for(const d of s.due.filter(d=>d.day<=s.day)){
  book(s,d.value,'Поступление, '+d.name);note(s,d.name+', получена оплата '+d.value+' ₽','coin')
 }
 s.due=s.due.filter(d=>d.day>s.day)
 D.suppliesMorning(s);D.villageMorning(s);D.leagueMorning(s)
 if(s.invitation&&s.invitation.until<s.day)delete s.invitation
 D.finishRematch(s)
 // Regular buyers keep the quoted date even if the player hasn't signed.
 const carried=s.orders.filter(o=>(o.accepted||o.regular)&&o.until>=s.day)
 s.orders=carried.concat(D.orders(s))
 D.addCourseOrder(s)
 s.today.newRequests=s.orders.filter(o=>!o.accepted&&!o.regular).length
 D.addShelfOrder(s)
 if(s.focusOrder&&!s.orders.some(o=>o.id===s.focusOrder))delete s.focusOrder
 while(s.jobs.length&&s.jobs[0].end<=now(s))process(s,s.jobs.shift())
 D.finishBuild(s)
 if(season){
  D.awardSeason(s,season)
  if(season.base)D.inviteMaster(s)
 }
 debtRescue(s);auto(s);D.queuedTasting(s);D.collectHonors(s)
 return record
}
Object.assign(D,{create,assetValue,upkeepInfo,overhead,debtProfile,creditQuote,credit,employ,auto,advance,fast,nextAt,forecast,closeDay})
return D
})()
if(typeof module!=='undefined')module.exports=Dairy
