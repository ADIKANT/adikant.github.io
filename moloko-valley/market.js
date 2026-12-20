// Price drift, consumer sell-through and rival decisions are settled once per morning.
const DairyMarket=E=>{
 const {sum,clamp,roll,rand,products,shops,rivals,mods,book,take,stock}=E
 const {min,max,round,floor,ceil,exp}=Math
 const active=s=>s.day>=7&&s.total.ship>=3
 const quote=(s,p)=>round(products[p].price*s.indices[p]*(.94+s.rep*.0012)*Math.sqrt(demand(s,p)/s.indices[p]))
 function demand(s,p){
  const t=products[p],e=mods(s),c=E.climate(s,285),hot=c.temp>=26
  const season={fresh:[1,1,.99,1.08],fruit:[1,1.16,1.04,.92],rich:[.98,.95,1.02,1.13],drink:[1,1.18,.97,.91]}[t.family][c.season]
  return clamp(s.indices[p]*s.taste[p]*season*(hot&&t.family==='drink'?1.17:1)*(e[t.family]||1)*(e.demand||1),.48,2.35)
 }
 function initRivals(){
  return rivals.map(r=>({id:r.id,size:r.capacity,wallet:3000,quality:r.quality,reliability:r.reliability,
   stock:products.map(()=>0),sold:products.map(()=>0),rates:products.map(()=>r.price),won:0}))
 }
 function customerScore(preference,price,quality,reliability,amount){
  const elasticity=preference==='price'?5.6:preference==='quality'?1.5:3.4
  const weight=preference==='quality'?3.6:preference==='fresh'?2.7:1.28
  const trust=preference==='trust'?3.3:1.1
  return exp(-elasticity*(price-1)+weight*(quality-86)/65+trust*(reliability-70)/80)*(preference==='size'?min(1.5,.6+amount/10):1)
 }
 // Allocate integer boxes to suppliers with remaining inventory. A firm can
 // sell out, freeing the remainder for the next best offers. Ties rotate by day.
 function allocate(list,n,day,product){
  const available=list.map(x=>({...x,sold:0,tie:roll(day,product,x.id+1)}))
  let left=n,open=available.filter(x=>x.qty>0)
  while(open.length&&left>0){
   const total=sum(open,x=>x.weight),start=left
   for(const a of open){
    const share=start*a.weight/total
    const q=min(a.qty-a.sold,floor(share))
    a.sold+=q;left-=q;a.frac=share-floor(share)
   }
   open=open.filter(x=>x.qty>x.sold).sort((a,b)=>b.frac-a.frac||b.tie-a.tie)
   for(const a of open){if(!left)break;a.sold++;left--}
   open=open.filter(x=>x.qty>x.sold)
  }
  return available.map(({id,qty,weight,sold})=>({id,qty,weight,sold}))
 }
 function compete(s,p,markup=0,q=90,store=0,closing=false){
  const ch=shops[store].priority,m=s.market[p]
  const committed=sum(s.rivals,r=>r.sold[p])+sum(s.jobs,j=>(j.type==='order'||j.type==='sale')&&j.p===p&&j.end<s.day*840?j.qty:0)
  const buyers=max(0,round(m.buyers*demand(s,p))-m.shelf-m.filled-committed)
  const ours=customerScore(ch,1+markup/100,q,s.rep,E.capacity(s))
  const offers=active(s)?s.rivals.map(a=>({id:a.id,qty:a.stock[p],weight:customerScore(ch,a.rates[p],a.quality,a.reliability,a.stock[p])})):[]
  const cap=max(0,floor((4+s.rep/20)*demand(s,p)*exp(-markup*.052)))
  // Only the demand left AFTER the player's and the rivals' booked deliveries
  // is settled at closing. Never reserve a second share for the player.
  const [self,...split]=allocate([{id:-1,qty:closing?0:cap,weight:ours},...offers],buyers,s.day,p)
  return {buyers,share:self.sold,split,demandQty:self.sold}
 }
 // After a close season, one real contender may put a bigger share
 // of its existing production behind next week's item. The campaign is
 // settled from that farm's own wallet. It never changes booked prices.
 function response(s,a){
  const l=s.league,prior=l?.recent?.[0]
  if(!prior||s.day<=l.start||s.day>l.until||s.replay?.week===l.start||
     !prior.rank||prior.rank>2||prior.sold[0]<5||a.wallet<970||a.id===1&&s.story?.id===25)return null
  const leader=max(...prior.sold.slice(1))
  if(!leader||prior.sold.indexOf(leader,1)!==a.id+1)return null
  const start=l.start+1+floor(roll(s.seed,l.start,a.id,3031)*3)
  const until=start+1+Number(roll(s.seed,l.start,a.id,3032)>.48)
  if(s.day<start||s.day>until)return null
  const price=a.id===0||a.id===3
  return {foe:a.id,p:l.p,until,discount:price?6:3,weight:price?1.38:1.74,cost:80+a.size*(price?8:5)}
 }
 // A launch is booked once, from this neighbor's real budget. The extra
 // recipe shares their existing capacity and never unlocks ours.
 const archive=s=>!!s.replay&&s.replay.week===s.league?.start&&s.day<=s.replay.week+6
 function openShowcase(s){
  if(s.previewBrand||s.day<8||archive(s)||!active(s)||!E.adult(s))return
  const eligible=products.filter(t=>!s.recipes.includes(t.id)&&s.recipes.includes(t.prev)&&t.lab<=max(1,s.buildings.lab+1))
  if(!eligible.length)return
  const item=eligible[floor(roll(s.seed,33241)*eligible.length)]
  const a=s.rivals.filter(x=>x.wallet>=400).sort((x,y)=>Number(rivals[y.id].family===item.family)-Number(rivals[x.id].family===item.family)||y.wallet-x.wallet)[0]
  if(!a)return
  a.wallet-=400
  s.previewBrand={p:item.id,foe:a.id,day:s.day+max(4,item.lab+2)}
  E.note(s,'Ферма '+rivals[a.id].name+' готовит продукт '+item.name+'. Начало продаж в день '+s.previewBrand.day+'.','p'+item.id)
 }
 function rivalPlan(s,a){
  const brand=rivals[a.id],sales=sum(a.sold,n=>n),left=sum(a.stock,n=>n)
  // Rivals pay for operating their depots and carrying yesterday's stock.
  const margin=sales*165
  a.wallet+=margin-60-a.size*6-left*12
  if(a.wallet>7800&&a.size<24){a.size++;a.wallet-=4600;a.quality=min(99,a.quality+1)}
  if(a.wallet<0&&a.size>5){a.size--;a.wallet+=2400}
  a.reliability=clamp(a.reliability+round((rand(s,'rivals')-.48)*5),55,100)
  const push=response(s,a)
  if(push){
   a.wallet-=push.cost
   s.today.pursuit=push
  }
  const noise=products.map(()=>[rand(s,'rivals'),rand(s,'rivals')])
  const launch=s.previewBrand
  const leading=launch&&launch.foe===a.id&&s.day>=launch.day
  const range=leading&&!s.recipes.includes(launch.p)?s.recipes.concat(launch.p):s.recipes
  const weights=range.map(p=>{
   const showcase=E.currentShelf(s)
   const target=showcase&&showcase.p===p&&showcase.foe===a.id
   const preference=(brand.family===products[p].family?2.85:1)*(target?(showcase.won?1.35:1.9):1)*(push?.p===p?push.weight:1)
   const trend=(a.sold[p]+1)/(a.sold[p]+a.stock[p]+2)
   const debut=leading&&p===launch.p&&s.day<launch.day+3
   return {id:p,qty:120,weight:(debut?2.5:1)*preference*demand(s,p)*(.5+trend)*(.8+.4*noise[p][0])}
  })
  const output=round(a.size*(1+.16*(s.recipes.length-1)))
  // A limited daily output is shared among lines, instead of granting a
  // full factory to each recipe. A fraction of yesterday's stock spoils.
  const due=a.delivery
  // Future cases won at yesterday's tender consume today's output first.
  const booked=due?min(output,due.q):0
  const schedule=allocate(weights,output-booked,s.day,a.id)
  const e=s.story?.id
  for(const t of products){
   const p=t.id,goal=schedule.find(x=>x.id===p)?.sold||0
   const discount=e===24&&a.id===0&&t.family==='fresh'||e===27&&a.id===3&&t.family==='fruit'
   const offline=e===25&&a.id===1
   const priceSignal=a.sold[p]&&a.stock[p]===0?.045:a.stock[p]>goal*.75?-.065:0
   const base=brand.price+(s.indices[p]-1)*.28+(noise[p][1]-.5)*.08
   a.stock[p]=offline?0:min(160,round(a.stock[p]*.55)+goal+(discount?3:0))
   const normal=clamp(base+priceSignal-(discount?.11:0),.72,1.3)
   a.rates[p]=push?.p===p?max(.72,normal*(1-push.discount/100)):normal
  }
  a.sold.fill(0)
  if(due){
   a.sold[due.p]=due.ready+booked
   if(booked<due.q)a.reliability=max(55,a.reliability-6)
   delete a.delivery
  }
 }
 function sharesFor(totals){
  // Round a 5-way split once, including deterministic tie breaking, so
  // historical chart labels and the summary always agree.
  return allocate(totals.map((n,id)=>({id,qty:n?100:0,weight:n})),100,0,0).map(a=>a.sold)
 }
 function marketResults(s,p=null,days=7){
  const records=(s.trading||[]).slice(0,days)
  const totals=[0,0,0,0,0]
  for(const r of records)for(let i=0;i<r.sales.length;i++){
   if(p!==null&&p!==i)continue
   for(let j=0;j<totals.length;j++)totals[j]+=r.sales[i][j]
  }
  const volume=sum(totals,x=>x)
  const shares=sharesFor(totals)
  return {totals,volume,shares,days:records.length,leader:volume?totals.indexOf(max(...totals)):-1}
 }
 function nextMarket(s,t){
  delete s.today.pursuit
  const drift=(x,sigma,shift=0)=>clamp(1+.69*(x-1)+(rand(s,'market')-.5)*sigma+shift,.72,1.36)
  s.feedIdx=drift(s.feedIdx,.22);s.rawIdx=drift(s.rawIdx,.16,(s.feedIdx-1)*.16)
  openShowcase(s)
  if(active(s))for(const a of s.rivals)rivalPlan(s,a)
  s.market.forEach((m,p)=>{
   const supply=sum(s.rivals,a=>active(s)?a.stock[p]:0)
   const growth=clamp((m.loyal-1)*.94+min(8,m.filled)*.006-.009,-.18,.5)
   m.loyal=1+growth
   const bought=round((5+s.rep*.08)*demand(s,p)*m.loyal*(.84+rand(s,'market')*.32))
   m.shelf=clamp(m.shelf+m.filled-bought,0,16)
   const pressure=min(.19,(t.openVolume[p]||0)*.018)
   const scarcity=clamp((m.buyers-m.filled-supply-m.shelf)/max(1,m.buyers)*.039,-.045,.045)
   const newIndex=drift(s.indices[p],.135,scarcity)*(1-pressure)
   s.indices[p]=clamp(newIndex,.68,1.36)
   const release=s.previewBrand
   if(release&&p===release.p&&s.day===release.day){
    const qty=s.rivals[release.foe].stock[p]
    if(!qty)release.day++
    else{
     const base=quote(s,p)
     s.indices[p]=clamp(newIndex-.055,.68,1.36)
     release.delta=base-quote(s,p)
     release.qty=qty
     E.note(s,'Ферма '+rivals[release.foe].name+' выпустила продукт '+products[p].name+'. На рынке еще '+qty+' ящ. '+(release.delta?'Цена ниже на '+release.delta+' ₽ за ящик.':'Цена уже у нижней границы.'),'p'+p)
    }
   }
   m.buyers=max(3,round((7+s.rep*.052+(active(s)?8:0))*m.loyal*(.91+rand(s,'market')*.18)))
   m.lastSold=m.filled;m.filled=0
   s.taste[p]=1+(s.taste[p]-1)*.82
  })
 }
 function outlook(s,p){
  const pressure=min(.19,s.today.openVolume[p]*.018)
  const future={...s,day:s.day+1,story:s.story?.ends>s.day?s.story:s.nextStory.day===s.day+1?{...s.nextStory,chosen:0}:null,indices:s.indices.slice(),taste:s.taste.slice()}
  future.taste[p]=1+(s.taste[p]-1)*.82
  const mid=1+.69*(s.indices[p]-1)
  const at=x=>{future.indices[p]=clamp(clamp(mid+x,.72,1.36)*(1-pressure),.68,1.36);return quote(future,p)}
  return {low:at(-.113),mid:at(0),high:at(.113),impact:pressure}
 }
 function offer(s,p,q,store,extra={}){
  const unit=round(quote(s,p)*shops[store].rate*1.035/10)*10
  // A regular buyer pays its own fixed premium. Keep the settlement
  // delay, but never attach unrelated daily discounts to its receipt.
  const retail=extra.series||extra.lesson||extra.bid?{}:E.storeTerms(s,store,p,extra.unit??unit)
  const terms=extra.regular?(retail.lag===undefined?{}:{lag:retail.lag}):retail
  return {id:s.seq++,p,q,unit,store,until:s.day+(store>=2?1:0),accepted:false,...extra,...terms}
 }
 // An open enquiry only tops up this shop. Accepted work, launches,
 // contracts and display weeks have their own reserved shelf space.
 function replenishment(s,store,p){
  const left=E.client(s,store).stock[p],regular=store===0?3:store===1?4:store+6
  // The archived cup uses its published purchasing plan until Sunday.
  if(!active(s)||s.replay?.week===s.league?.start&&s.replay&&s.day<=s.replay.week+6)return {left,room:Infinity,limit:Infinity}
  const rival=s.rivals.filter(a=>a.stock[p]>0&&a.rates[p]<.94).sort((a,b)=>a.rates[p]-b.rates[p])[0]
  const shared=rival?min(2,floor(rival.stock[p]/3)):0
  const local=.87+.26*roll(s.seed,s.day,p,store,8965)
  const limit=max(1,round(regular*local*demand(s,p))-shared)
  return {left,limit,room:max(0,limit-left),shared,foe:shared?rival.id:null}
 }
 // Keep the first outlet for plain milk. Others reorder based on what
 // actually sold there. A short launch window is followed by normal demand.
 function request(s,b,pool,list,slot){
  const choices=pool.filter(p=>!list.some(o=>o.p===p&&o.store===b.id)&&replenishment(s,b.id,p).room>0)
  if(choices.length<=1)return choices[0]
  const client=E.client(s,b.id)
  const weights=choices.map(p=>{
   const age=s.day-(s.launched?.[p]??-8)
   const ago=s.day-(client.bought?.[p]??-8)
   const recent=(s.recentRequests||[]).findIndex(row=>row.includes(b.id*products.length+p))
   const room=replenishment(s,b.id,p)
   const space=Number.isFinite(room.limit)?room.room/room.limit:1
   const fresh=age<=2&&age>=0
   const turn=fresh?5:recent===0?.05:recent===1?.48:1
   return {p,w:turn*demand(s,p)*space*(.23+.77*min(1,ago/4))}
  })
  let pick=roll(s.seed,s.day,b.id,slot,34007)*sum(weights,a=>a.w)
  return (weights.find(a=>(pick-=a.w)<0)||weights.at(-1)).p
 }
 function orders(s){
  if(s.day===1)return [offer(s,0,1,0,{unit:1520,lesson:true})]
  const count=s.cows.length,limit=min(E.capacity(s),max(1,round(count*1.06)))
  const list=[offer(s,0,min(3,limit),0,{unit:s.day<=3?1520:round(quote(s,0)*1.03)})]
  const stores=shops.filter(b=>s.rep>=b.rep&&b.id>0),choose=a=>a[floor(rand(s,'orders')*a.length)]
  const n=min(5,1+floor(s.total.ship/4)+Number(s.recipes.length>1))
  for(let i=0;i<n;i++){
   const b=i===0?shops[1]:choose(stores)
   const matching=s.recipes.filter(p=>b.id===4?[0,4].includes(p):b.id===5?[1,7,10,3].includes(p):true)
   const pool=matching.length?matching:s.recipes
   const p=s.recipes.length===1||archive(s)?(i===0?s.recipes.at(-1):choose(pool)):request(s,b,pool,list,i)
   if(p===undefined)continue
   if(list.some(o=>o.store===b.id&&o.p===p))continue
   const size=min(14,max(1,ceil((.25+.65*rand(s,'orders'))*limit*demand(s,p))))
   list.push(offer(s,p,size,b.id,{unit:round(quote(s,p)*b.rate*(1+rand(s,'orders')*.06)/10)*10}))
  }
  const a=s.contract
  if(a&&s.day>a.end)s.contract=null
  else if(a&&a.start<=s.day)list.unshift(offer(s,a.p,a.q,a.store,{series:true,unit:a.unit,accepted:true,until:s.day}))
  const result=list.flatMap(o=>{
   if(o.accepted||o.trial||o.series||o.shelf||o.lesson)return [o]
   const {room}=replenishment(s,o.store,o.p)
   return room>0?[{...o,q:min(o.q,room)}]:[]
  })
  if(!archive(s)&&s.recipes.length>1){
   ;(s.recentRequests??=[]).unshift(result.filter(o=>!o.accepted).map(o=>o.store*products.length+o.p))
   if(s.recentRequests.length>2)s.recentRequests.pop()
  }
  return result
 }
 // Tonight's ordinary offers expire regardless of acceptance. Only a later
 // free offer needs a manual hold to survive the overnight refresh.
 function canHold(s,o){
  return !!o&&!o.accepted&&!o.regular&&!o.festival&&!o.trial&&o.until>s.day
 }
 function accept(s,id){
  const o=s.orders.find(a=>a.id===id)
  if(!o||o.accepted||o.trial||o.festival||E.promiseWindow(s,o).blocked)return false
  o.accepted=true;return true
 }
 function tender(s,p){
  const store=s.rep>=75?3:s.rep>=60?2:1
  const q=max(1,min(5,s.cows.length,1+floor(s.total.ship/4)))
  return {p,store,q,unit:round(quote(s,p)*shops[store].rate*1.07*(mods(s).tender||1)),start:s.day+1,end:s.day+3}
 }
 function sign(s,p){
  if(s.contract||!s.recipes.includes(p)||s.total.ship<3)return false
  s.contract=tender(s,p);return true
 }
 function historicBid(s,p){
  const b=shops[s.rep>=70?5:s.rep>=60?2:1],q=min(E.capacity(s),max(1,ceil(s.cows.length*1.2))),price=round(quote(s,p)*b.rate*1.06*(mods(s).tender||1))
  return {store:b.id,q,price,minUnit:ceil(price*.95),maxUnit:floor(price*1.1)}
 }
 function historicNegotiation(s,p,unit,qty,score,select=false){
  if(!s.recipes.includes(p)||s.today.bid||s.total.ship<2||!E.validScore(score))return false
  const a=historicBid(s,p)
  if(!Number.isInteger(qty)||qty<0||qty>a.q||!Number.isInteger(unit)||qty&&(unit<a.minUnit||unit>a.maxUnit))return false
  const b=shops[a.store],ch=b.priority
  score=qty?E.rateBid(s,p,select,a,unit,qty).score:0
  const us=customerScore(ch,unit/a.price,91+s.buildings.lab*2,s.rep,qty)
  const other=s.rivals.map(r=>({r,value:r.stock[p]>=qty?customerScore(ch,r.rates[p],r.quality,r.reliability,r.stock[p])*(.69+.13*roll(s.seed,r.id,p,s.day))*(s.story?.id===26&&r.id===2?1.26:1):0})).sort((a,b)=>b.value-a.value)[0]
  const won=!!qty&&(!active(s)||us>=other.value)
  s.today.bid={p,unit,qty,won,store:a.store,rival:other.r.id,score}
  if(won)s.orders.unshift(offer(s,p,qty,a.store,{unit,until:s.day+1,accepted:true,bid:true}))
  else if(qty){other.r.won++;other.r.stock[p]=max(0,other.r.stock[p]-qty);other.r.sold[p]+=qty}
  return true
 }
 return {canHold,active,quote,demand,initRivals,compete,sharesFor,marketResults,nextMarket,outlook,replenishment,orders,accept,tender,sign,archive,offer,historicBid,historicNegotiation}
}
if(typeof module!=='undefined')module.exports=DairyMarket
