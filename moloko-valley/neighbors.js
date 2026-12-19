// Repeat customers and the weekly shelf. Scores depend on the retailer,
// actual service history and a stable rival proposal, never the number of views.
const DairyNeighbors=D=>{
 const {max,min,round,floor}=Math
 const {clamp,products,shops,rivals,roll}=D
 const fresh=()=>({trust:0,delivered:0,lost:0,last:0,grade:0,seals:0,stock:products.map(()=>0)})
 const client=(s,i)=>s.clients?.[i]||fresh()
 const customer=(s,i)=>(s.clients??=shops.map(fresh))[i]
 const standard=o=>o.standard??shops[o.store].standard
 const payment=o=>o.lag??shops[o.store].lag
 const relation=(s,i)=>{
  const a=client(s,i),level=a.trust>=55?2:a.trust>=20?1:0
  return {...a,level,name:['Знакомство','Постоянный покупатель','Партнер'][level],premium:[0,2,5][level],lag:max(0,shops[i].lag-Number(level===2))}
 }
 function storeTerms(s,i,p,unit){
  if(!D.active(s))return {unit}
  const b=relation(s,i)
  const rival=s.rivals.filter(r=>r.stock[p]>0).sort((x,y)=>x.rates[p]-y.rates[p])[0]
  const full=min(13,round(b.stock[p]*1.35))
  const pressure=rival?min(9,max(0,round((1-rival.rates[p])*50))):0
  const move=b.premium-full-pressure
  return {unit:round(unit*(1+move/100)),lag:b.lag,move,full,pressure}
 }
 // A launch always gets its own optional tasting. A missed debut, the base
 // milk and a low-scoring recipe can also be presented through the album.
 // Re-run the available actions on a copy. Old milk is used first, so buying
 // a better lot alone does not improve an already full tank.
 function betterSample(s,p,grade,latest){
  const clone=t=>JSON.parse(JSON.stringify(t))
  let best=0
  function check(v,tip){
   for(;;){
    const a=D.plan(v,p,1,true)
    if(!a.why){
     best=max(best,a.quality)
     if(a.quality>=grade&&a.finish<=latest)return {ready:a.finish,tip}
    }
    const at=D.nextAt(v)
    if(at>latest-a.minutes-10||!D.fast(v))break
   }
  }
  const direct=check(clone(s),'Для повторной пробы выберите отборный выпуск.')
  if(direct)return direct
  const a=D.plan(s,p,1,true),last=latest-a.minutes-10
  if(last>=D.now(s)){
   // Try removing just the older lots, or processing them while the
   // supplier is on the way. No purchase, release or milking is committed.
   const quoted=D.rawQuote(s),sizes=new Set([0,quoted.cap])
   let consumed=0
   for(const lot of s.lots.filter(l=>l.p===-1).sort((a,b)=>a.end-b.end)){
    consumed+=lot.qty
    if(consumed<=quoted.cap)sizes.add(consumed)
   }
   const tryNew=(v,tip)=>{
    let option=check(clone(v),tip+'Выберите отборный выпуск.')
    if(option)return option
    const packs=max(1,Math.ceil((a.litres-D.raw(v))/D.materials.raw.step))
    if(last>=D.now(v)+15){
     const t=clone(v)
     if(D.buy(t,0,'raw',packs)){
      option=check(t,tip+'Закажите у соседей '+packs*D.materials.raw.step+' л и дождитесь молока. Выпустите отборный ящик.')
      if(option)return option
     }
    }
    if(last>=D.now(v)+14){
     const t=clone(v)
     if(D.milk(t))return check(t,tip+'Подоите стадо и дождитесь молока. Выпустите отборный ящик.')
    }
   }
   for(const n of sizes){
    const t=clone(s)
    if(n&&!D.sellRaw(t,n))continue
    const result=tryNew(t,n?'Сдайте сыроварне '+n+' л. ':'')
    if(result)return result
    if(D.raw(t)&&last>=a.busyUntil+a.minutes){
     const qty=Math.min(D.plan(t,0).max,Math.ceil(D.raw(t)/D.products[0].raw))
     if(qty&&D.produce(t,0,qty)){
      const r=tryNew(t,(n?'Сдайте сыроварне '+n+' л. ':'')+'Сначала разлейте молоко в ящики ('+qty+'). ')
      if(r)return r
     }
    }
   }
  }
  const gap=grade-best
  return {why:best&&best<grade?'Качество отборного ящика '+best+' из 100. До нужных '+grade+' не хватает '+gap+(gap%10===1&&gap%100!==11?' балла.':' баллов.')+' Попробуйте другой продукт. Приглашение сохранится.':
   'До последнего самовывоза не успеваем приготовить ящик нужного качества. Приглашение сохранится.'}
 }
 function firstPickup(s,p,grade=0){
  const now=D.now(s),end=s.day*840
  const item={id:-1,p,store:1,trial:true,q:1,unit:1,until:s.day,standard:grade}
  const travel=D.freight(s,item).minutes
  const cover=D.cover(s,item)
  let ready=cover.ready?now:cover.waiting?cover.at:Infinity
  if(grade&&ready+travel>=end){
   const q=betterSample(s,p,grade,end-1-travel)
   if(q.why)return q
   return {...q,finish:q.ready+travel,why:''}
  }
  if(!Number.isFinite(ready)){
   const a=D.plan(s,p,1)
   if(a.line<1||a.room<1||!s.recipes.includes(p))return {why:'Нет места для выпуска и самовывоза сегодня'}
   let supply=now
   if(a.after<0){
    // Only count a supplier that can actually deliver before closing.
    const trucks=s.jobs.filter(j=>j.kind==='raw')
    let litres=D.raw(s)
    supply=Infinity
    for(const j of trucks){
     litres+=j.qty
     if(litres>=a.litres){supply=j.end;break}
    }
    const own=D.milkInfo(s)
    if(!own.why&&own.qty>=-a.after)supply=Math.min(supply,now+14)
    const offer=D.buyInfo(s,0,'raw',Math.ceil(-a.after/D.materials.raw.step))
    if(!offer.why&&s.cash>=offer.cost+a.fee)supply=Math.min(supply,now+15)
   }
   if(s.cash<a.fee)return {why:'На розлив пока не хватает денег'}
   ready=Math.max(a.busyUntil,supply)+a.minutes+10
  }
  return {ready,finish:ready+travel,why:ready+travel>=end?'Лавка уже не успеет забрать ящик сегодня':''}
 }
 function tastingInfo(s,p){
  if(!Number.isInteger(p)||!products[p])return {why:'Выберите продукт'}
  const review=s.reviews?.[p],pending=s.orders.find(o=>o.p===p&&o.trial)
  const road=s.jobs.find(j=>j.order?.trial&&j.p===p)
  const next=review?review.day+3:s.day,standard=review?92:0
  const unit=round(D.quote(s,p)*1.07)
  let pickup
  const why=!s.recipes.includes(p)?'Сначала откройте рецепт':!s.buildings.lab?'Нужна лаборатория':
   pending?'Лавка уже ждет ящик':road?'Образец в пути':review?.quality>=92?'Золотая отметка уже есть':
   s.day<5?'Лавка начнет принимать заявки с пятого дня':s.day<next?'Повторим пробу в день '+next:
   s.tastingDay===s.day?'Сегодня вы уже пригласили лавку. Новая заявка завтра.':
   s.orders.some(o=>o.trial)?'Сначала отправьте другой пробный ящик':
   (pickup=firstPickup(s,p,standard)).why
  return {why,unit,standard,pending,road,review,tip:pickup?.tip}
 }
 function sample(s,p,repeat=false){
  const a=tastingInfo(s,p)
  if(!a.unit||a.pending||a.road||repeat&&a.why)return false
  if(!repeat&&(firstPickup(s,p).why||s.orders.some(o=>o.trial))){
   const debut=s.debuts??=[]
   if(!debut.includes(p)){
    debut.push(p)
    D.note(s,'Первый ящик оставим на завтра. Лавка дождется выпуска.','p'+p)
   }
   return false
  }
  if(s.debuts){
   s.debuts=s.debuts.filter(i=>i!==p)
   if(!s.debuts.length)delete s.debuts
  }
  const o={id:s.seq++,store:1,p,q:1,unit:a.unit,trial:true,accepted:false,until:s.day,lag:0}
  if(repeat){
   s.tastingDay=s.day
   if(a.standard)o.standard=a.standard
  }
  s.orders.unshift(o)
  D.note(s,'Добрая лавка заберет на пробу один ящик · '+products[p].name+'. Самовывоз до вечера.','p'+p)
  return true
 }
 function inviteTasting(s,p){return sample(s,p,true)}
 function queuedTasting(s){
  if(!s.debuts?.length||s.orders.some(o=>o.trial))return
  const p=s.debuts.find(p=>!firstPickup(s,p).why)
  if(p!==undefined)sample(s,p)
 }
 function served(s,o,batch){
  const a=customer(s,o.store)
  D.courseService(s,o,batch)
  D.festivalService(s,o,batch)
  const same=a.last===s.day
  const points=(same?1:4)+(batch.quality>=95?2:0)+(o.trial?4:0)+(o.shelf?3:0)
  const before=relation(s,o.store).level
  a.trust=clamp(a.trust+points,0,100)
  a.grade=batch.quality;a.last=s.day;a.delivered+=o.q
  a.stock[o.p]=min(60,a.stock[o.p]+o.q)
  ;(a.bought??={})[o.p]=s.day
  ;(s.service??=[]).unshift({day:s.day,store:o.store,p:o.p,q:o.q,quality:batch.quality})
  if(s.service.length>40)s.service.pop()
  if(o.trial){
   const before=s.taste[o.p]
   const prior=s.reviews?.[o.p]
   const gain=prior?(prior.quality<92&&batch.quality>=92?.05:0):batch.quality>=92?.09:.04
   s.taste[o.p]=min(1.35,before+gain)
   const boost=round((s.taste[o.p]-before)*100)
   ;(s.reviews??={})[o.p]={day:s.day,quality:batch.quality,boost}
   D.note(s,'Отзыв из лавки · '+products[o.p].name+' · качество '+batch.quality+'. Интерес к продукту +'+boost+' п.','p'+o.p)
  }
  if(before<relation(s,o.store).level)D.note(s,shops[o.store].name+' · '+relation(s,o.store).name+'. Условия новых заявок стали лучше.','journal')
  if(o.shelf&&s.shelf?.won&&s.shelf.week===o.shelf){
   const w=s.shelf
   if(!w.done.includes(o.stop))w.done.push(o.stop)
   if(w.done.length===3&&!w.sealed){
    w.sealed=true;a.seals++;a.trust=min(100,a.trust+8);s.xp+=90
    s.taste[o.p]=min(1.35,s.taste[o.p]+.12)
    D.note(s,'Знак магазина · '+shops[o.store].name+'. Все поставки на витрину вовремя!','trophy')
   }
  }
 }
 function clientsNight(s){
  for(const o of D.missingOrders(s)){
   const a=customer(s,o.store);a.trust=max(0,a.trust-14);a.lost++
   if(o.shelf&&s.shelf?.week===o.shelf&&!s.shelf.lost.includes(o.stop))s.shelf.lost.push(o.stop)
  }
  if(!s.clients)return
  s.clients.forEach((c,i)=>{
   if(c.last&&s.day-c.last>=8)c.trust=max(0,c.trust-1)
   for(const p of s.recipes){
    const v=c.stock[p]
    if(v)c.stock[p]=max(0,round(v*.69-(i===0?1:1.5)*D.demand(s,p)))
   }
  })
 }
 const shelfLevels=[
  {q:2,grade:86,name:'На пробу',fee:.6},
  {q:4,grade:92,name:'Семейная',fee:1.75},
  {q:7,grade:96,name:'Большая',fee:3.6}
 ]
 const pitches=[-10,0,9]
 const currentShelf=s=>s.league&&s.shelf?.week===s.league.start?s.shelf:null
 const shelfStores=s=>{
  if(!s.league)return []
  const k=floor((s.league.start-15)/7)
  return [k%2?0:1,k%2?2:3,k%2?4:5]
 }
 const sealCount=s=>s.clients?.filter(c=>c.seals).length||0
 function rivalBid(s,store){
  const week=s.league,p=week.p
  return s.rivals.map(r=>{
   const quality=r.quality,fit=rivals[r.id].family===products[p].family
   const pitch=roll(s.seed,week.start,r.id,store,120)
   const grade=round(55+quality*.09+r.reliability*.06+pitch*8+(fit?4:0)+(store>=2?4:0)+min(5,sealCount(s)))
   return {foe:r.id,score:grade}
  }).sort((a,b)=>b.score-a.score||a.foe-b.foe)[0]
 }
 function shelfBid(s,store,tier=0,pitch=1){
  const l=s.league,z=shelfLevels[tier],b=shops[store]
  if(!l||!shelfStores(s).includes(store)||!Number.isInteger(tier)||!z||!Number.isInteger(pitch)||pitches[pitch]===undefined)return {why:'Выберите магазин и условия'}
  const p=l.p,r=relation(s,store),opponent=rivalBid(s,store)
  const {q}=z,standard=max(z.grade,b.standard),change=pitches[pitch]
  const fit=b.priority==='size'?tier*2:b.priority==='price'?-change*.38:b.priority==='quality'?standard-91:0
  const score=round(42+s.rep*.19+r.trust*.115+(standard-80)*.84+q*1.95-change*.98+fit)
  const won=score>=opponent.score,unit=round(D.quote(s,p)*b.rate*(1+(change+r.premium)/100))
  const fee=round(products[p].price*z.fee/10)*10
  const dates=[s.day,floor((s.day+l.until)/2),l.until]
  const why=currentShelf(s)?'Заявка этой недели уже подана':l.until-s.day<2?'Заявки на эту неделю закрыты':
   s.rep<b.rep?'Нужна репутация от '+b.rep:D.capacity(s)<q?'Не хватает мощности цеха':s.cash<fee?'Не хватает на оформление витрины':
   D.promiseWindow(s,{id:s.seq,store,p,q,standard,unit,until:s.day}).reason
  return {week:l.start,p,store,tier,pitch,standard,q,unit,fee,dates,lag:r.lag,won,foe:opponent.foe,score,theirs:opponent.score,why}
 }
 function addShelfOrder(s){
  const w=currentShelf(s)
  if(!w?.won||!w.dates.includes(s.day)||w.sent.includes(s.day))return
  w.sent.push(s.day)
  const {store,p,q,unit,standard,lag,week}=w
  s.orders.unshift({id:s.seq++,store,p,q,unit,standard,lag,accepted:true,shelf:week,stop:s.day,until:s.day})
  D.note(s,shops[store].name+' ждет поставку на витрину · '+products[p].name+' × '+q,'p'+p)
 }
 function bookShelf(s,store,tier,pitch){
  const a=shelfBid(s,store,tier,pitch)
  if(a.why)return false
  // The competing buyer can revise its final bid by three points. The
  // same seed and week produce the same sealed bid after a reload.
  a.theirs+=floor(roll(s.seed,a.week,a.foe,store,588)*7)-3
  a.won=a.score>=a.theirs
  const {why,...record}=a
  s.shelf={...record,done:[],lost:[],sent:[],sealed:false}
  if(!a.won){
   s.rivals[a.foe].won++
   D.note(s,'Витрина досталась ферме «'+rivals[a.foe].name+'». Плата не списана.','list')
  }else{
   D.book(s,-a.fee,'Оформление витрины · '+shops[a.store].name)
   s.today.extra+=a.fee
   addShelfOrder(s)
  }
  return true
 }
 function salesPace(s){
  if(!s.league)return null
  const l=s.league
  const rows=(s.trading||[]).filter(r=>r.day>=l.start&&r.day<s.day).slice().reverse()
  const tally=[0,0,0,0,0]
  const points=[[...tally]]
  for(const r of rows){
   for(let i=0;i<tally.length;i++)tally[i]+=r.sales[l.p][i]
   points.push([...tally])
  }
  const live=D.standings(s,true),sold=live.sold
  points.push([...sold])
  const now=[...sold]
  const split=D.compete(s,l.p,0,89,0,true).split
  for(const x of split)now[x.id+1]+=x.sold
  const coming=D.sum(s.jobs,j=>j.p===l.p&&j.end<s.day*840?j.qty:0)
  now[0]+=coming
  const byVolume=now.slice(1).sort((a,b)=>b-a)
  const need=max(0,byVolume[0]-now[0]+1),medal=max(now[0]?0:1,byVolume[2]-now[0])
  return {points,now,sold,need,medal,leader:now.indexOf(byVolume[0],1),coming}
 }
 return {client,standard,payment,relation,storeTerms,sample,firstPickup,queuedTasting,tastingInfo,inviteTasting,served,clientsNight,shelfLevels,pitches,currentShelf,shelfStores,sealCount,shelfBid,bookShelf,addShelfOrder,salesPace}
}
if(typeof module!=='undefined')module.exports=DairyNeighbors
