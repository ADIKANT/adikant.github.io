/* The simulation uses integer roubles and lots with inclusive expiry dates.
   Every transaction runs without timers, independently of the animation layer. */
const Dairy = (() => {
'use strict'
const products = [
  {brand:'Простоквашино',name:'Молоко',pack:'20 бутылок по 1 л',cost:240,price:1480,life:3,level:1,raw:20},
  {brand:'АктиБио',name:'Йогурт с клубникой',pack:'100 стаканчиков по 150 г',cost:1470,price:3290,life:5,level:2,raw:15},
  {brand:'Actimuno',name:'Кисломолочный напиток',pack:'100 бутылочек по 100 г',cost:1650,price:3370,life:6,level:3,raw:10},
  {brand:'Даниссимо',name:'Творожный десерт',pack:'60 стаканчиков по 100 г',cost:1280,price:3580,life:4,level:4,raw:24},
  {brand:'Петмол',name:'Сливки',pack:'12 упаковок по 500 мл',cost:590,price:3310,life:6,level:5,raw:36},
  {brand:'BioБаланс',name:'Кефир',pack:'20 бутылок по 1 л',cost:390,price:1920,life:4,level:2,raw:20}
]
const shops=[
 {name:'У дома',km:8,rate:1,lag:0,rep:0,standard:0},
 {name:'Добрая лавка',km:21,rate:1.08,lag:0,rep:0,standard:0},
 {name:'Городской маркет',km:48,rate:1.18,lag:1,rep:60,standard:83},
 {name:'Сеть «Север»',km:76,rate:1.26,lag:2,rep:75,standard:90}
]
const sellers=[
 {name:'Соседняя ферма',lead:0,price:1.16,risk:0,quality:90,max:3},
 {name:'Луга',lead:1,price:1,risk:0,quality:96,max:6},
 {name:'Кооператив «Колос»',lead:2,price:.82,risk:.2,quality:79,max:10}
]
const events=[
 {name:'Ясное утро',info:'Удой в норме. Магазины принимают поставки по обычным тарифам.'},
 {name:'Летняя жара',info:'Удой ниже на 20%. На кефир и питьевые продукты спрос выше на 25%.',yield:.8,hot:true},
 {name:'Фестиваль в городе',info:'Магазинам нужно больше йогуртов и десертов. Цены на них выросли на 22%.',fest:true},
 {name:'Ливень',info:'Размыло дорогу к городу. Рейсы обходятся на 35% дороже.',road:1.35,rain:true},
 {name:'Урожайный год',info:'Поставщики снизили цены на корм на 25%.',feed:.75},
 {name:'Срыв сбора зерна',info:'Новые партии корма стоят на 30% дороже. Цены по старым договорам сохраняются.',feed:1.3},
 {name:'Акция конкурента',info:'Местный завод распродает запасы. Спрос на вашу продукцию снизился на 20%.',demand:.8},
 {name:'Ремонт подстанции',info:'Завод работает на генераторе. Доступно 70% обычной мощности.',capacity:.7},
 {name:'Сезон большого молока',info:'Удой вырос на 15%. Сырое молоко у поставщиков подешевело на 12%.',yield:1.15,raw:.88},
 {name:'Топливо подорожало',info:'Расходы на каждый маршрут выросли на 24%.',road:1.24},
 {name:'Открытие кофейни',info:'Спрос на молоко и сливки вырос на 24%.',cafe:true},
 {name:'Теплый дождь',info:'Свежая трава повышает удой на 10%.',yield:1.1,rain:true}
]
const upgrades=[
 {id:'herd',name:'Расширить стадо',pic:'cow',max:7,cost:8200,factor:1.19,desc:'Новая корова дает 24 л молока в день. Еще 20 кг корма на каждую дойку.',level:1},
 {id:'works',name:'Линия розлива',pic:'plant',max:4,cost:10400,factor:1.5,desc:'Завод сможет выпускать еще 4 ящика в день.',level:1},
 {id:'cold',name:'Холодильная камера',pic:'case',max:3,cost:8800,factor:1.55,desc:'Еще 12 мест для ящиков и 120 л в танке. Срок хранения новых продуктов вырастет на день.',level:1},
 {id:'auto',name:'Рефрижератор',pic:'truck',max:3,cost:13900,factor:1.42,desc:'Еще один рейс в день и 3 места в каждой машине.',level:2},
 {id:'lab',name:'Лаборатория',pic:'milk',max:2,cost:10900,factor:1.8,desc:'Качество каждой новой партии вырастет на 5 пунктов, но не выше 100.',level:2},
 {id:'barn',name:'Доильный зал',pic:'tools',max:3,cost:15600,factor:1.46,desc:'Еще 4 л молока от каждой коровы в день.',level:3}
]
const levels=[0,100,270,510,840,1280,1810,2450,3200,4100]
const names=['Зорька','Ириска','Милка','Бусинка','Марта','Белка','Ромашка','Вишня','Кнопа','Майка','Лада','Снежка']
const sum=(xs,fn)=>xs.reduce((a,x)=>a+fn(x),0)
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
const round=Math.round
const level=s=>levels.filter(x=>x<=s.xp).length
const event=s=>events[s.event]
const costUp=(s,i)=>round(upgrades[i].cost*upgrades[i].factor**s.up[upgrades[i].id]/100)*100
const herd=s=>5+s.up.herd
const feedNeed=s=>herd(s)*20
const milkYield=s=>baseYield(s)+extraYield(s)
const tank=s=>300+120*s.up.cold
const capacity=s=>Math.floor((8+s.up.works*4)*(event(s).capacity||1))
const space=s=>18+12*s.up.cold
const trips=s=>2+s.up.auto
const seats=s=>6+s.up.auto*3
const stock=(s,p)=>sum(s.lots,l=>l.p===p?l.qty:0)
const raw=s=>stock(s,-1)
const boxes=s=>sum(s.lots,l=>l.p>=0?l.qty:0)
const overhead=s=>490+herd(s)*42+90*s.up.works+55*s.up.cold+70*s.up.auto
const price=s=>round(13*s.feedIdx*(event(s).feed||1)*10)/10
const rawPrice=s=>round(39*s.rawIdx*(event(s).raw||1)*10)/10
const assetValue=s=>s.cash+s.feedValue+sum(s.lots,l=>l.cost)+sum(s.inbound,l=>l.cost)+sum(s.due,d=>d.value)-s.loan
// A day advances only while the map is in the foreground or a command takes time.
// Forecasts and minigames use deterministic values independent of the economy RNG.
const maxMinutes=839
function advance(s,mins) {
 if(!Number.isSafeInteger(mins)||mins<=0||s.today.minutes>=maxMinutes)return false
 s.today.minutes=Math.min(maxMinutes,s.today.minutes+mins)
 return true
}
function climate(s,mins=s.today.minutes) {
 const m=clamp(mins,0,maxMinutes),hour=8+m/60
 const slot=hour<12?0:hour<17?1:hour<20?2:3
 const e=event(s), phase=['Утро','День','Вечер','Ночь'][slot]
 const showers=(s.day+slot*3)%7===4
 const rain=e.rain?(s.event===3?1:.56):!e.hot&&showers?.36:0
 const clouds=rain?1:!e.hot&&(s.day+slot)%3===0?.72:0
 const wind=(rain?1.65:.8)+.25*Math.sin(s.day+slot*4)
 const name=rain===1?'Ливень':rain?'Дождь':e.hot?'Жара':clouds?'Облачно':'Ясно'
 const temp=round((e.hot?29:rain?16:21)+[0,5,1,-4][slot]+s.day%3-1)
 return {hour,phase,name,temp,wind,rain,clouds,slot,night:clamp((hour-17.75)/2.7,0,1)}
}
const snackNames=['Сено','Морковь','Яблоко']
function recipe(s,i) {
 const n=2+(i+s.day)%2
 return Array.from({length:n},(_,k)=>(s.day*5+i*7+k*(i+s.day+1)+k*k+Math.floor(i/3))%3)
}
const maxScore=(prev,current)=>Math.max(prev||0,current)
const feedHits=s=>(s.today.snacks||[]).filter(Boolean).length
function treat(s,choice){
 const i=s.today.snacks?.length||0
 if(i>=herd(s)||s.today.milked||!Array.isArray(choice))return false
 const want=recipe(s,i)
 if(choice.length!==want.length||!choice.every(a=>Number.isInteger(a)&&a>=0&&a<3))return false
 const ok=want.every((v,k)=>v===choice[k])
 ;(s.today.snacks??=[]).push(ok)
 s.bestTreats=maxScore(s.bestTreats,feedHits(s))
 s.xp+=ok?4:1
 advance(s,3)
 return true
}
const baseYield=s=>round(herd(s)*(24+4*s.up.barn)*(event(s).yield||1))
// A full tank must not lock the player out of a normal milking.
const extraYield=s=>Math.min(feedHits(s)*3,Math.max(0,tank(s)-raw(s)-baseYield(s)))
const grain=s=>100+10*(s.today.mill||[]).filter(Boolean).length
const millTarget=s=>[.31,.69,.5,.38,.61][(s.day+(s.today.mill?.length||0)*3)%5]
function grind(s,pos){
 if(s.today.cut||(s.today.mill?.length||0)>=3||!Number.isFinite(pos)||pos<0||pos>1)return false
 const hit=Math.abs(pos-millTarget(s))<=.105
 ;(s.today.mill??=[]).push(hit)
 advance(s,5)
 s.bestGrind=maxScore(s.bestGrind,(grain(s)-100)/10)
 s.xp+=hit?5:1
 return true
}
function harvestInfo(s){
 const space=2400-s.feed-sum(s.inbound,a=>a.kind==='feed'?a.qty:0)
 const qty=Math.min(space,grain(s))
 return {qty,why:s.today.cut?'Урожай уже собран':s.cash<750?'Не хватает денег':space<100?'Сеновал заполнен':''}
}
// A buyer reserves a fixed quantity for each of the following three days.
function tender(s,p){
 const store=s.rep>=75?3:s.rep>=60?2:1
 const q=2+(s.day+p)%3,unit=round(quote(s,p)*shops[store].rate*1.07/10)*10
 return {p,store,q,unit,start:s.day+1,end:s.day+3}
}
function sign(s,p){
 if(s.contract||!unlocked(s).includes(p)||!Number.isInteger(p))return false
 s.contract=tender(s,p)
 return true
}
function contractOrder(s){
 const a=s.contract
 if(!a||a.start>s.day)return
 if(a.end<s.day){delete s.contract;return}
 s.orders.unshift({id:s.day*10+9,p:a.p,q:a.q,store:a.store,unit:a.unit,until:s.day,accepted:true,series:true})
}
// Unsold stock at the town fair is kept. Customers buy small, top-quality lots.
// The fair is an alternative to wholesale, with a separate daily stall quota.
function fairInfo(s,p,n=1){
 const c=climate(s),sun=c.rain?.65:c.temp>=28&&[0,2,5].includes(p)?1.3:1
 const rush=[.83,1,1.42,.45][c.slot]
 const max=Math.max(1,Math.floor((2.1+s.rep/45)*demand(s,p)*sun*rush))
 const stockQty=sum(s.lots,l=>l.p===p&&l.quality>=95?l.qty:0)
 const unit=round(quote(s,p)*1.32),cost=take(s,p,n,false,95).cost,value=unit*n,fee=530
 const why=s.today.fair?'Место на ярмарке уже использовано':!unlocked(s).includes(p)?'Бренд пока закрыт':n>max?'Спрос ниже партии':n>stockQty?'Нужны ящики с качеством от 95':''
 return {max,stockQty,unit,value,cost,fee,net:value-cost-fee,why}
}
function fair(s,p,n){
 if(!Number.isInteger(n)||n<1||!products[p])return false
 const a=fairInfo(s,p,n)
 if(a.why)return false
 take(s,p,n,true,95)
 sell(s,p,n,a.cost,a.value,a.fee,0,'Ярмарка')
 s.today.fair={p,n}
 s.fairDays=(s.fairDays||0)+1
 advance(s,50);s.xp+=15
 return true
}
function pressure(t,p){
 const qty=(t.volume?.[p]||0)+(t.fair?.p===p?t.fair.n:0)
 return qty?Math.min(.19,qty*.018):t.spot.includes(p)?.06:0
}
function outlook(s,p){
 const tomorrow={...s,day:s.day+1,event:s.next,indices:s.indices.slice()}
 const value=1+.64*(s.indices[p]-1),impact=pressure(s.today,p)
 const priceAt=x=>{
   tomorrow.indices[p]=clamp(value+x,.73,1.34)*(1-impact)
   return quote(tomorrow,p)
 }
 return {low:priceAt(-.085),high:priceAt(.085),mid:priceAt(0),impact}
}
function fairWindow(s,p){
 return [0,240,540,720].map(minutes=>fairInfo({...s,today:{...s.today,minutes}},p).max)
}

function book(s,amount,name,kind='trade'){
 s.cash+=amount
 s.log.unshift({amount,name,kind,day:s.day})
 if(s.log.length>400)s.log.pop()
 if(amount>=0)s.today.in+=amount
 else s.today.out-=amount
}
function rng(s){
 s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0
 return s.seed/4294967296
}
function demand(s,p){
 const e=event(s)
 return s.indices[p]*(e.hot&&[2,5].includes(p)?1.25:e.fest&&[1,3].includes(p)?1.22:e.cafe&&[0,4].includes(p)?1.24:e.demand||1)
}
function quote(s,p){
 return round(products[p].price*demand(s,p)*(.94+s.rep*.0012))
}
const unlocked=s=>products.map((_,i)=>i).filter(i=>level(s)>=products[i].level)
function orders(s){
 const day1=!s.total.ship&&s.day===1
 const avail=unlocked(s)
 const dealers=shops.map((_,i)=>i).filter(i=>s.rep>=shops[i].rep)
 const list=[]
 const add=(p,q,store,bonus=1)=>{
  const unit=round(quote(s,p)*shops[store].rate*bonus/10)*10
  list.push({id:s.day*10+list.length,p,q,store,unit,until:s.day+(store>=2?1:0),accepted:false})
 }
 if(day1){add(0,4,0,1.03);add(0,2,1,1.04);return list}
 add(0,2+Math.floor(rng(s)*3),0,1+rng(s)*.06)
 const open=avail.filter(i=>i>0)
 if(s.day===2&&open.includes(1))add(1,3,1,1.04)
 else add(open.length?open[Math.floor(rng(s)*open.length)]:0,2+Math.floor(rng(s)*3),1,1+rng(s)*.05)
 if(avail.length>1){
  const newItem=avail.find(i=>products[i].level===level(s)&&!list.some(o=>o.p===i))
  const p=newItem??avail[Math.floor(rng(s)*avail.length)]
  add(p,Math.min(seats(s),3+Math.floor(rng(s)*4)),dealers[dealers.length-1],1+rng(s)*.05)
 }
 if(level(s)>2){
  const p=avail[Math.floor(rng(s)*avail.length)]
  add(p,Math.min(seats(s)+1,4+Math.floor(rng(s)*level(s))),dealers[Math.floor(rng(s)*dealers.length)],1.02)
 }
 if(level(s)>4)add(avail[Math.floor(rng(s)*avail.length)],5+Math.floor(rng(s)*5),1,1.03)
 return list
}
function daily(){return {in:0,out:0,litres:0,made:0,sent:0,used:0,milked:false,purchases:0,rev:0,cogs:0,freight:0,discard:0,waste:0,spot:[],done:[],farmCost:0,minutes:0,cut:false,overhead:0,fees:0}}
function create(seed=Date.now()){
 const s={v:1,day:1,name:'Молочная долина',cash:25000,seed:seed>>>0,loan:0,feed:300,feedValue:3900,xp:0,rep:50,up:Object.fromEntries(upgrades.map(u=>[u.id,0])),indices:products.map(()=>1),prev:[],feedIdx:1,rawIdx:1,event:0,next:0,log:[],lots:[],inbound:[],due:[],history:[],today:daily(),total:{ship:0,qty:0,milk:0,made:0,deals:0,supply:0,brands:[],profit:0,waste:0},guide:true,sound:true,reduce:false,badges:[],goal:0,challenge:0,finished:0,streak:0}
 s.orders=orders(s)
 s.base=assetValue(s)
 return s
}
// Pull the oldest saleable batches first. Costs of remainder lots always add up exactly.
function take(s,p,qty,consume=false,minQuality=0){
 let left=qty,cost=0,q=0
 const lots=s.lots.filter(l=>l.p===p&&l.quality>=minQuality).sort((a,b)=>a.end-b.end)
 for(const l of lots){
  if(!left)break
  const n=Math.min(l.qty,left),c=round(l.cost*n/l.qty)
  cost+=c
  q+=l.quality*n
  if(consume){l.qty-=n;l.cost-=c}
  left-=n
 }
 if(consume)s.lots=s.lots.filter(l=>l.qty>0)
 return {cost,quality:qty-left?round(q/(qty-left)):0,missing:left}
}
function care(s,i) {
 if(!Number.isInteger(i)||i<0||i>=herd(s)||s.today.milked||s.today.cared?.includes(i))return false
 s.today.cared??=[]
 s.today.cared.push(i)
 s.xp+=3
 s.today.minutes+=5
 return true
}
const farmQuality=s=>92+Math.round(8*(s.today.cared?.length||0)/herd(s))
function milkInfo(s){
 const qty=milkYield(s),feed=feedNeed(s),cost=round(s.feedValue*feed/Math.max(1,s.feed))
 const why=s.today.milked?'Стадо уже подоили':s.feed<feed?'Не хватает корма':raw(s)+qty>tank(s)?'Нужно место в танке':''
 return {qty,feed,cost,why}
}
function milk(s){
 const {why,qty,feed,cost}=milkInfo(s)
 if(why)return false
 s.feed-=feed
 s.feedValue-=cost
 s.lots.push({p:-1,qty,cost,quality:farmQuality(s),end:s.day+1})
 s.today.litres+=qty;s.today.milked=true;s.today.farmCost+=cost
 s.today.minutes+=60;s.total.milk+=qty;s.xp+=20
 return true
}
function plan(s,p,n,select=false){
 const t=products[p],litres=t.raw*n,rate=t.cost+(select?145:0),fee=rate*n
 const input=take(s,-1,litres)
 const max=Math.min(capacity(s)-s.today.made,space(s)-boxes(s),Math.floor(raw(s)/t.raw),Math.max(0,Math.floor(s.cash/rate)))
 const why=level(s)<t.level?'Нужен уровень '+t.level:s.today.made+n>capacity(s)?'Линия занята до завтра':boxes(s)+n>space(s)?'Склад заполнен':input.missing?'Нужно еще '+input.missing+' л молока':s.cash<fee?'Не хватает денег':''
 return {litres,fee,cost:fee+input.cost,quality:Math.min(100,input.quality+s.up.lab*5+(select?8:0)),max,why}
}
function produce(s,p,n,select=false){
 if(!Number.isInteger(n)||n<=0||!products[p])return false
 const a=plan(s,p,n,select)
 if(a.why)return false
 take(s,-1,a.litres,true)
 s.lots.push({p,qty:n,cost:a.cost,quality:a.quality,end:s.day+products[p].life-1+s.up.cold+(select?1:0)})
 book(s,-a.fee,'Выпуск · '+products[p].brand)
 s.today.made+=n;s.today.minutes+=20+10*n;s.total.made+=n
 s.xp+=4*n
 return true
}
function buyInfo(s,i,kind,n){
 const b=sellers[i],feed=kind==='feed',unit=round((feed?price(s):rawPrice(s))*b.price*10)/10,qty=n*(feed?100:40)
 const cost=round(qty*unit)
 const filled=(feed?s.feed:raw(s))+sum(s.inbound,l=>l.kind===kind?l.qty:0)
 const why=filled+qty>(feed?2400:tank(s))?'Нет места с учетом заказов':cost>s.cash?'Не хватает денег':''
 return {qty,unit,cost,kind,i,day:s.day+b.lead,quality:b.quality,why}
}
function receive(s,a){
 if(a.kind==='feed'){s.feed+=a.qty;s.feedValue+=a.cost}
 else s.lots.push({p:-1,qty:a.qty,cost:a.cost,quality:a.quality,end:s.day+1})
}
function buy(s,i,kind,n){
 if(!['feed','raw'].includes(kind)||!sellers[i]||!Number.isInteger(n)||n<1||n>sellers[i].max)return false
 const a=buyInfo(s,i,kind,n)
 if(a.why)return false
 book(s,-a.cost,(kind==='feed'?'Корм':'Молоко')+' · '+sellers[i].name)
 if(!sellers[i].lead)receive(s,a)
 else s.inbound.push(a)
 s.total.supply++;s.today.purchases++
 return true
}
function shipInfo(s,o,hire=false){
 const buyer=shops[o.store]
 const freight=round((hire?560+15*buyer.km+54*o.q:195+10*buyer.km+22*o.q)*(event(s).road||1))
 const batch=take(s,o.p,o.q,false,buyer.standard)
 const value=o.unit*o.q
 const net=value-freight-batch.cost
 const why=batch.missing?(stock(s,o.p)>=o.q?'Не проходит по качеству':'Не хватает ящиков'):!hire&&o.q>seats(s)?'Мало мест в машине':!hire&&s.today.used>=trips(s)?'Рейсы закончились':buyer.lag&&s.cash<freight?'Не хватает на рейс':''
 return {value,freight,net,why,cost:batch.cost,quality:batch.quality,short:batch.missing,lag:buyer.lag}
}
function accept(s,id){
 const o=s.orders.find(o=>o.id===id)
 if(!o||o.accepted)return false
 o.accepted=true
 return true
}
function sell(s,p,n,cost,value,freight,delay,name){
 if(freight){book(s,-freight,'Рейс · '+name);s.today.freight+=freight}
 if(delay)s.due.push({value,day:s.day+delay,name})
 else book(s,value,'Оплата · '+name)
 s.today.rev+=value;s.today.cogs+=cost;s.today.sent+=n
 s.total.qty+=n;s.total.ship++
 if(!s.total.brands.includes(p))s.total.brands.push(p)
}
function ship(s,id,hire=false){
 const o=s.orders.find(o=>o.id===id)
 if(!o)return false
 const a=shipInfo(s,o,hire)
 if(a.why)return false
 take(s,o.p,o.q,true,shops[o.store].standard)
 if(!hire)s.today.used++
 sell(s,o.p,o.q,a.cost,a.value,a.freight,a.lag,shops[o.store].name)
 s.today.done.push({...o,hire,freight:a.freight,net:a.net})
 s.orders=s.orders.filter(d=>d.id!==id)
 s.rep=Math.min(100,s.rep+(o.store>1?5:3));s.xp+=30
 if(o.series)s.seriesSent=(s.seriesSent||0)+1
 s.total.deals++
 s.today.minutes+=hire?15:30+round(shops[o.store].km*2)
 return true
}
function spotInfo(s,p,markup){
 const unit=round(quote(s,p)*(100+markup)/100)
 const demandQty=Math.max(0,Math.floor((4+s.rep/22)*demand(s,p)*Math.exp(-markup*.085)))
 const n=Math.min(stock(s,p),demandQty)
 const cost=take(s,p,n).cost
 const why=s.today.spot.includes(p)?'Торги по бренду завершены':!n?'Нет покупателей или запасов':''
 return {unit,n,demandQty,value:unit*n,net:unit*n-cost,cost,why}
}
function spot(s,p,markup){
 if(!products[p]||!Number.isInteger(markup)||markup< -25||markup>25)return false
 const a=spotInfo(s,p,markup)
 if(a.why)return false
 take(s,p,a.n,true)
 sell(s,p,a.n,a.cost,a.value,0,0,'Оптовый рынок')
 s.today.spot.push(p);(s.today.volume??={})[p]=a.n;s.today.minutes+=20;s.xp+=10
 return true
}
function upgrade(s,i){
 const u=upgrades[i]
 if(!u||s.up[u.id]>=u.max||s.cash<costUp(s,i)||level(s)<u.level)return false
 const cost=costUp(s,i)
 book(s,-cost,u.name,'asset')
 s.up[u.id]++;s.xp+=12
 return true
}
function credit(s,pay=false){
 if(pay){
  const n=Math.min(s.loan,Math.max(0,s.cash))
  if(n===0)return false
  s.loan-=n;book(s,-n,'Погашение займа','debt')
 }else{
  if(s.loan>=30000)return false
  const amount=Math.min(10000,30000-s.loan)
  s.loan+=amount;book(s,amount,'Оборотный заем','debt')
 }
 return true
}
function harvest(s){
 const {qty,why}=harvestInfo(s)
 if(why)return false
 s.today.harvested=qty
 s.feed+=qty;s.feedValue+=750;s.today.cut=true;s.today.minutes+=45
 book(s,-750,'Заготовка корма');s.total.supply++
 return true
}
function discard(s,p){
 const l=s.lots.filter(l=>l.p===p).sort((a,b)=>a.end-b.end)[0]
 if(!l)return false
 s.today.waste+=l.cost;s.today.discard++
 s.lots.splice(s.lots.indexOf(l),1)
 return true
}
const penalty=o=>round(o.unit*o.q*.12)
const missingOrders=s=>s.orders.filter(o=>o.accepted&&o.until<=s.day)
function forecast(s){
 const t=s.today,expire=s.lots.filter(l=>l.end<=s.day)
 const fines=sum(missingOrders(s),penalty)
 const interest=round(s.loan*.01)
 const waste=t.waste+sum(expire,l=>l.cost)
 const costs=overhead(s)+interest+fines
 const profit=t.rev-t.cogs-t.freight-waste-costs
 return {expire,waste,costs,fines,interest,profit,overhead:overhead(s)}
}
function closeDay(s){
 const a=forecast(s),t=s.today,notes=[]
 if(a.fines){book(s,-a.fines,'Штраф за срыв поставки');s.rep=clamp(s.rep-missingOrders(s).length*8,0,100)}
 if(a.interest)book(s,-a.interest,'Проценты по займу')
 book(s,-a.overhead,'Зарплаты и содержание')
 s.lots=s.lots.filter(l=>l.end>s.day)
 s.total.profit+=a.profit;s.total.waste+=a.waste
 s.streak=t.done.length&&!a.fines?s.streak+1:0
 const record={...t,day:s.day,event:s.event,quotes:products.map((_,p)=>quote(s,p)),profit:a.profit,overhead:a.overhead,interest:a.interest,fees:a.fines,waste:a.waste,cash:s.cash,notes}
 s.history.unshift(record)
 s.history=s.history.slice(0,30)
 s.today=daily();s.day++
 s.prev=record.quotes.slice()
 s.event=s.next;s.next=s.day===2?2:Math.floor(rng(s)*events.length)
 const drift=(x,vol)=>clamp(1+.64*(x-1)+(rng(s)-.5)*vol,.73,1.34)
 s.feedIdx=drift(s.feedIdx,.27);s.rawIdx=drift(s.rawIdx,.18)
 s.indices=s.indices.map((x,i)=>drift(x,.17)*(1-pressure(t,i)))
 for(const b of s.due.filter(b=>b.day<=s.day)){
  book(s,b.value,'Поступление · '+b.name);notes.push(b.name+' оплатил поставку')
 }
 s.due=s.due.filter(b=>b.day>s.day)
 for(const b of s.inbound.filter(b=>b.day<=s.day)){
  const name=sellers[b.i].name
  if(!b.late&&rng(s)<sellers[b.i].risk){
   b.day++;b.late=true;notes.push(name+' задерживает поставку на день')
  }else if(b.kind==='raw'&&raw(s)+b.qty>tank(s)){
   book(s,b.cost,'Возврат · '+name);notes.push('Танк полон. '+name+' вернул деньги')
  }else{
   receive(s,b)
   ;(s.today.received??=[]).push({kind:b.kind,qty:b.qty})
   notes.push(name+' доставил '+b.qty+(b.kind==='raw'?' л молока':' кг корма'))
  }
 }
 s.inbound=s.inbound.filter(b=>b.day>s.day)
 s.orders=s.orders.filter(o=>o.accepted&&o.until>=s.day).concat(orders(s))
 contractOrder(s)
 // Even a full tank is useless if there is no cash left for packaging.
 // Cover only the minimum viable route to the first sale, after pending receipts.
 const milkProduct=products[0]
 const topUp=raw(s)>=milkProduct.raw||s.feed>=feedNeed(s)?0:Math.min(
  buyInfo(s,0,'raw',1).cost,
  (s.feed+100>=feedNeed(s)?750:Infinity),
  buyInfo(s,0,'feed',Math.ceil((feedNeed(s)-s.feed)/100)).cost)
 const minimum=milkProduct.cost+topUp
 if(s.cash<minimum&&s.loan>=30000&&!boxes(s)&&!s.due.length&&!s.inbound.length){
  const rescue=3500-s.cash
  book(s,rescue,'Аванс кооператива','debt')
  s.loan+=rescue;s.rep=Math.max(0,s.rep-10)
  notes.push('Кооператив дал аванс под будущие продажи. Репутация снизилась на 10 пунктов.')
 }
 return record
}
return {advance,maxMinutes,climate,baseYield,extraYield,snackNames,recipe,treat,feedHits,grain,millTarget,grind,harvestInfo,tender,sign,fairInfo,fair,pressure,outlook,fairWindow,care,farmQuality,products,shops,sellers,events,upgrades,levels,names,sum,clamp,level,event,costUp,herd,feedNeed,milkYield,tank,capacity,space,trips,seats,stock,raw,boxes,overhead,price,rawPrice,assetValue,demand,quote,unlocked,create,take,milkInfo,milk,plan,produce,buyInfo,buy,shipInfo,accept,ship,spotInfo,spot,upgrade,credit,harvest,discard,penalty,missingOrders,forecast,closeDay}
})()
if(typeof module!=='undefined')module.exports=Dairy
