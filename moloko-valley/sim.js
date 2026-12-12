// Domain composition. No DOM, animation frame or wall clock drives a transaction.
const Dairy=(()=>{
'use strict'
const server=typeof module!=='undefined'&&module.exports
const data=server?require('./content.js'):MilkBook
const mixins=server?['calendar','herd','works','market','dispatch','village','awards'].map(name=>require('./'+name+'.js')):
 [DairyCalendar,DairyHerd,DairyWorks,DairyMarket,DairyDispatch,DairyVillage,DairyAwards]
const {products,buildings,staff,levels}=data
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const sum=(a,f)=>a.reduce((r,x)=>r+f(x),0)
const now=s=>(s.day-1)*840+s.today.minutes
const maxMinutes=839
const level=s=>levels.filter(x=>x<=s.xp).length
function clean(name,len=28){return typeof name==='string'?name.replace(/[<>&"\u0000-\u001f]/g,'').trim().slice(0,len):''}
function roll(seed,...args){
 let h=seed>>>0
 for(const n of args){
  h=Math.imul(h^(n>>>0),0x7feb352d);h=Math.imul(h^(h>>>16),0x846ca68b);h^=h>>>16
 }
 return (h>>>0)/4294967296
}
function rand(s,channel){return roll(s.seed,{market:13,rivals:71,inbound:115,story:15,orders:46}[channel],++s.streams[channel])}
function book(s,amount,name,kind='trade'){
 if(!Number.isSafeInteger(amount))throw Error('Invalid ledger amount')
 s.cash+=amount
 if(kind==='asset')s.invested-=amount
 s.log.unshift({day:s.day,amount,name,kind});if(s.log.length>240)s.log.pop()
 if(amount>0)s.today.in+=amount
 else s.today.out-=amount
}
function note(s,text,pic='list'){
 s.journal.unshift({id:s.seq++,text,pic,day:s.day,time:s.today.minutes})
 if(s.journal.length>70)s.journal.pop()
}
function prize(s,n,name){s.today.bonus+=n;book(s,n,name);note(s,name+' · '+n+' ₽','trophy')}
function job(s,type,title,minutes,extras={},start=now(s)){
 s.jobs.push({id:s.seq++,type,title,start,end:start+minutes,route:'short',...extras})
 s.jobs.sort((a,b)=>a.end-b.end||a.id-b.id)
}
const D={...data,clamp,sum,now,maxMinutes,clean,level,roll,rand,book,note,prize,job}
for(const init of mixins)Object.assign(D,init(D))
function today(){
 return {minutes:0,in:0,out:0,rev:0,cogs:0,freight:0,bonus:0,extra:0,litres:0,fed:0,used:0,sent:0,made:0,
  discard:0,waste:0,farmCost:0,purchases:0,cut:false,milked:false,done:[],drive:{},load:{},bid:null,spot:[],
  fair:null,openVolume:products.map(()=>0),autoSpent:0}
}
function create(seed=Date.now(),options={}){
 const s={v:2,day:1,seed:seed>>>0,streams:{market:0,story:0,rivals:0,orders:0,inbound:0},seq:1,nextCow:1,
  name:clean(options.name)||'Молочная долина',guide:true,sound:true,ambient:true,reduce:false,animationChoice:false,speed:1,
  cash:2400,loan:0,invested:0,feed:80,feedValue:1040,feedIdx:1,rawIdx:1,supplies:{pack:{qty:0,cost:0},fruit:{qty:0,cost:0},starter:{qty:0,cost:0}},
  cows:[],buildings:{barn:1,field:0,mill:0,works:0,garage:0,lab:0,cold:0},building:null,staff:staff.map(()=>false),budget:1500,
  xp:0,rep:50,streak:0,bestStreak:0,indices:products.map(()=>1),taste:products.map(()=>1),tech:products.map(()=>[0,0,0]),loyalty:data.sellers.map(()=>0),
  jobs:[],orders:[],lots:[],inbound:[],due:[],log:[],history:[],journal:[],storyLog:[],story:null,nextStory:null,
  market:products.map(()=>({shelf:0,loyal:1,buyers:9,filled:0,lastSold:0,rivalSales:0})),rivals:D.initRivals(),recipes:[0],research:null,contract:null,
  today:today(),total:{ship:0,qty:0,milk:0,made:0,deals:0,supply:0,brands:[],profit:0,waste:0,fairs:0,series:0,research:0},badges:[],lessons:[],tips:[],seasonGoal:20}
 s.cows.push(D.makeCow(s,[0,1,2].includes(options.breed)?options.breed:0,options.cow,[0,1,2,3].includes(options.coat)?options.coat:0))
 if(options.build){s.buildings.barn=0;D.build(s,'barn')}
 s.orders=D.orders(s);s.nextStory=D.schedule(s,4+Math.floor(rand(s,'story')*3))
 s.base=assetValue(s);return s
}
function assetValue(s){
 const moving=sum(s.jobs,j=>j.lot?.cost??j.batch?.cost??j.cost??0)
 return s.cash+s.invested+s.feedValue+sum(s.cows,c=>c.meals)+sum(Object.values(s.supplies),a=>a.cost)+moving+
  sum(s.lots,l=>l.cost)+sum(s.inbound,l=>l.cost)+sum(s.due,d=>d.value)-s.loan
}
function overhead(s){
 const b=s.buildings
 return 78+42*s.cows.length+48*b.works+32*b.cold+34*b.garage+24*b.lab+10*b.mill+sum(staff,x=>s.staff[x.id]?x.wage:0)
}
function credit(s,pay=false){
 if(pay){
  const v=Math.min(s.loan,s.cash)
  if(v<=0)return false
  s.loan-=v;book(s,-v,'Погашение займа','debt')
 }else{
  if(s.loan>=30000)return false
  const v=Math.min(5000,30000-s.loan)
  s.loan+=v;book(s,v,'Заём кооператива','debt')
 }
 return true
}
function employ(s,i){
 const a=staff[i]
 if(!Number.isInteger(i)||!a||s.buildings[a.building]<a.level||s.total.ship<5)return false
 s.staff[i]=!s.staff[i];return true
}
function auto(s){
 if(!s.staff.some(Boolean)||s.today.minutes>=795)return
 if(s.staff[3]){
  const missing=D.feedNeed(s)-s.feed-D.reserved(s,'feed')
  if(missing>0){
   const n=Math.min(4,Math.ceil(missing/40)),a=D.buyInfo(s,0,'feed',n)
   if(!a.why&&a.cost<=s.budget-s.today.autoSpent&&D.buy(s,0,'feed',n))s.today.autoSpent+=a.cost
  }
  if(!s.orders.some(o=>o.accepted)){
   const possible=s.orders.filter(o=>o.q<=D.capacity(s)&&D.stock(s,o.p)+Math.floor((D.raw(s)+D.reserved(s,'raw')+D.milkInfo(s).qty)/products[o.p].raw)>=o.q)
    .map(o=>({o,net:o.q*(o.unit-D.unitCost(s,o.p)-products[o.p].raw*28)-D.freight(s,o,D.bestMode(s,o)).freight})).sort((a,b)=>b.net-a.net)
   if(possible[0]?.net>0)D.accept(s,possible[0].o.id)
  }
 }
 if(s.staff[0]&&D.unmilked(s).length&&s.buildings.barn){
  for(const c of D.unmilked(s))D.pet(s,c.id)
  if(!D.milkInfo(s).why)D.milk(s)
  else if(s.feed>=D.feedNeed(s))for(const c of D.unmilked(s))D.milk(s,c.id)
 }
 const targets=s.orders.slice().sort((a,b)=>Number(b.accepted)-Number(a.accepted)||a.until-b.until)
 if(s.staff[2])for(const o of targets)if(o.accepted)D.ship(s,o.id)
 if(s.staff[1]){
  for(const o of s.orders.slice().sort((a,b)=>Number(b.accepted)-Number(a.accepted))){
   const coming=sum(s.jobs,j=>j.lot?.p===o.p?j.qty:0)
   const need=o.q-D.stock(s,o.p,data.shops[o.store].standard)-coming
   if(need<1)continue
   const select=data.shops[o.store].standard>D.plan(s,o.p,1).quality
   const n=Math.min(need,D.plan(s,o.p,1,select).max)
   if(n>0&&D.plan(s,o.p,n,select).quality>=data.shops[o.store].standard&&D.produce(s,o.p,n,select))break
  }
 }
}
function nextAt(s){
 return Math.min(s.jobs[0]?.end??Infinity,s.building?.end??Infinity)
}
function process(s,j){
 if(j.type==='make')D.pack(s,j)
 else if(j.type==='boxes'){s.lots.push(j.lot);note(s,j.qty+' ящ. на складе · '+products[j.lot.p].name,'p'+j.lot.p)}
 else if(j.type==='order'||j.type==='sale')D.arrive(s,j)
 else D.receive(s,j)
 D.milestone(s,j)
}
function advance(s,minutes){
 if(!Number.isSafeInteger(minutes)||minutes<=0||s.today.minutes>=maxMinutes)return false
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
 book(s,n,'Аванс кооператива','debt');s.loan+=n
 note(s,'В долине помогают новичкам. Аванс '+n+' ₽ уже на счёте. Погасите его из выручки.','coin')
}
function forecast(s,complete=true){
 if(complete&&(s.jobs.length||s.building)&&s.today.minutes<maxMinutes){
  const copy=JSON.parse(JSON.stringify(s))
  advance(copy,maxMinutes)
  return forecast(copy,false)
 }
 const t=s.today,expire=s.lots.filter(l=>l.end<=s.day),fines=sum(D.missingOrders(s),D.penalty)
 const interest=Math.round(Math.min(s.loan,30000)*.006),fixed=overhead(s)
 const waste=t.waste+sum(expire,l=>l.cost)+sum(s.cows,c=>c.meals)
 const costs=fixed+interest+fines
 const profit=t.rev+t.bonus-t.cogs-t.freight-t.extra-waste-costs
 return {receipts:t.in,rev:t.rev,bonus:t.bonus,cogs:t.cogs,freight:t.freight,extra:t.extra,expire,waste,costs,fines,interest,profit,overhead:fixed,cash:s.cash-costs}
}
function closeDay(s){
 advance(s,maxMinutes)
 if(s.story?.chosen===null)D.decide(s,0)
 const a=forecast(s,false),t=s.today
 if(a.fines){book(s,-a.fines,'Штраф за поставку');s.rep=clamp(s.rep-D.missingOrders(s).length*6,0,100)}
 if(a.interest)book(s,-a.interest,'Проценты')
 book(s,-a.overhead,'Содержание и зарплаты')
 D.collectHonors(s)
 D.herdNight(s);D.closeCompetition(s)
 s.lots=s.lots.filter(l=>l.end>s.day);s.total.profit+=a.profit;s.total.waste+=a.waste
 s.streak=t.done.length&&!a.fines?s.streak+1:0;s.bestStreak=Math.max(s.streak,s.bestStreak)
 const record={...a,expire:a.expire.length,day:s.day,quotes:products.map((_,i)=>D.quote(s,i)),event:s.story?.id??-1,
  sent:t.sent,litres:t.litres,made:t.made,cash:s.cash}
 s.history.unshift(record);s.history.length=Math.min(30,s.history.length)
 s.day++;s.today=today()
 D.morningStory(s);D.nextMarket(s,t)
 for(const d of s.due.filter(d=>d.day<=s.day)){
  book(s,d.value,'Поступление · '+d.name);note(s,d.name+' оплатил поставку · '+d.value+' ₽','coin')
 }
 s.due=s.due.filter(d=>d.day>s.day)
 D.suppliesMorning(s);D.villageMorning(s);D.leagueMorning(s)
 s.orders=s.orders.filter(o=>o.accepted&&o.until>=s.day).concat(D.orders(s))
 while(s.jobs.length&&s.jobs[0].end<=now(s))process(s,s.jobs.shift())
 D.finishBuild(s)
 if((s.day-1)%14===0){
  const volume=sum(s.history.slice(0,14),r=>r.sent)
  if(volume>=s.seasonGoal&&s.seasonGoal>0)prize(s,1200+20*volume,'Успешный сезон')
  s.seasonGoal=Math.max(28,Math.round(volume*1.16))
 }
 debtRescue(s);auto(s);D.collectHonors(s)
 return record
}
Object.assign(D,{create,assetValue,overhead,credit,employ,auto,advance,fast,nextAt,forecast,closeDay})
return D
})()
if(typeof module!=='undefined')module.exports=Dairy
