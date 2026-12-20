// Stocks are costed in whole roubles. Lots with the earliest expiry leave first.
const DairyWorks=E=>{
 const {sum,clamp,products,materials,book,rand,mods}=E
 const unlocked=(l,keep)=>Math.max(0,l.qty-(keep?.get(l.id)||0))
 const stock=(s,p,min=0,keep,day=0)=>sum(s.lots,a=>a.p===p&&a.quality>=min&&!(a.end<day)?unlocked(a,keep):0)
 const raw=s=>stock(s,-1)
 const boxes=s=>sum(s.lots,a=>a.p>=0?a.qty:0)
 const tank=s=>Math.max(s.legacy?.tank||0,[105,240,420,720][s.buildings.cold])
 const space=s=>Math.max(s.legacy?.space||0,[7,18,36,60][s.buildings.cold])
 const seats=s=>Math.max(s.legacy?.seats||0,[0,5,9,14][s.buildings.garage])
 const trips=s=>Math.max(s.legacy?.trips||0,s.buildings.garage*2)+(mods(s).extraTrip||0)
 const capacity=s=>Math.max(s.today.made,Math.floor(Math.max(s.legacy?.capacity||0,[3,6,14,28][s.buildings.works])*(mods(s).capacity||1)))
 function reserved(s,kind){
  return sum(s.jobs,j=>j.kind===kind?j.qty:0)+sum(s.inbound,j=>j.kind===kind?j.qty:0)
 }
 // A hold is a read-only list of quantities assigned to other buyers.
 // Compute a split directly from the original lot to avoid rounding twice.
 function take(s,p,qty,consume=false,min=0,keep,day=0){
  const lots=s.lots.filter(l=>l.p===p&&l.quality>=min&&!(l.end<day)&&unlocked(l,keep)>0).sort((a,b)=>a.end-b.end||a.id-b.id)
  let left=qty,cost=0,q=0,fat=0,edition=0,seriesQty=0,seriesPoints=0
  const origin=[],sources=[],ids=new Set(),parts=[]
  for(const l of lots){
   if(left<=0)break
   const n=Math.min(unlocked(l,keep),left),value=Math.round(l.cost*n/l.qty)
   cost+=value;q+=l.quality*n;fat+=(l.fat||0)*n;origin.push(l.id)
   if(consume&&p>=0)parts.push({id:l.id,q:n,day:l.day,grade:l.quality})
   sources.push(...(l.sources||[]))
   for(const id of l.cowIds||[])ids.add(id)
   // Mixed loads retain their contract grade. A recipe review only
   // measures boxes from the latest trial in that load.
   if(l.edition&&l.edition>=edition){
    if(l.edition>edition){edition=l.edition;seriesQty=seriesPoints=0}
    seriesQty+=n;seriesPoints+=l.quality*n
   }
   if(consume){l.qty-=n;l.cost-=value}
   left-=n
  }
  if(consume)s.lots=s.lots.filter(l=>l.qty>0)
  const used=Math.max(1,qty-left)
  return {cost,quality:Math.round(q/used),fat:Math.round(fat*10/used)/10,missing:left,origin,...(parts.length?{parts}:{}),...(edition?{edition,seriesQty,seriesGrade:Math.round(seriesPoints/seriesQty)}:{}),sources:[...new Set(sources)].slice(0,20),...(ids.size?{cowIds:[...ids].slice(0,24)}:{})}
 }
 // Suppliers sell from a daily allocation. The morning's weather and
 // commitments are deterministic. Multiple smaller calls cannot restock it.
 const partnerDay=(s,i)=>Object.keys(s.today.ordered||{}).some(k=>k.startsWith(i+'_'))
 const previousDays=(s,i)=>Math.max(0,s.loyalty[i]-Number(partnerDay(s,i)))
 function supply(s,i,kind){
  const seller=E.sellers[i],key=i+'_'+kind,used=s.today.ordered?.[key]||0
  const familiar=Math.min(2,Math.floor(previousDays(s,i)/7))
  const milk=kind==='raw',feed=kind==='feed',season=E.climate(s,210)
  const variation=E.roll(s.seed,s.day,i,Object.keys(materials).indexOf(kind),893)
  const scarce=milk&&(season.temp>=28||season.snow>.4)
  const limit=i===0&&milk?(s.day<6?6:Math.max(2,3+Math.floor(variation*3)+familiar-Number(scarce))):
   i===0&&feed?Math.max(8,Math.floor(8+variation*4))+familiar:
   (milk||feed?seller.max+familiar:seller.max*2+familiar)
  const left=Math.max(0,limit-used),max=Math.min(left,seller.max)
  return {key,limit,used,left,max,scarce}
 }
 function buyInfo(s,i,kind,n=1){
  const b=E.sellers[i],feed=kind==='feed',rawMilk=kind==='raw',m=materials[kind]
  if(!b||!Object.hasOwn(materials,kind)||!b.kinds.includes(kind)||!Number.isInteger(n)||n<1||n>b.max)return {why:'Уточните товар и количество'}
  const rate=feed?s.feedIdx*(mods(s).feed||1):rawMilk?s.rawIdx*(mods(s).raw||1):1
  const a=supply(s,i,kind)
  const discount=Math.min(.14,Math.floor(previousDays(s,i)/3)*.02+(n>=5?.04:0))
  const quoted=m.base*rate*b.price*(1-discount),qty=n*m.step
  const urgent=i===0&&rawMilk&&s.day>=6
  const scarce=urgent&&a.scarce?.05:0
  const rush=urgent?Math.max(0,Math.min(n,a.used+n-2))*.08/n:0
  const unit=Math.round(quoted*(1+scarce+rush)*10)/10,cost=Math.round(qty*unit)
  const room=feed?2400-s.feed:rawMilk?tank(s)-raw(s):240-s.supplies[kind].qty
  const why=n>a.left?(a.left?'На сегодня осталось '+(a.left*m.step)+' '+m.unit:'На сегодня все разобрали'):qty+reserved(s,kind)>room?'Место занято с учетом поставок':s.cash<cost?'Не хватает денег':''
  return {qty,cost,unit,discount,rush:rush+scarce,kind,i,day:s.day+b.lead,quality:b.quality,why}
 }
 function inboundJob(s,a){
  const type=a.kind==='raw'?'raw':'feed'
  const label=materials[a.kind].name+' · '+a.qty+' '+materials[a.kind].unit
  const {kind,qty,quality,cost,i}=a
  E.job(s,type,label,15,{kind,qty,quality,cost,i,fat:3.9,origin:E.sellers[i].name})
 }
 function buy(s,i,kind,n=1){
  const a=buyInfo(s,i,kind,n)
  if(a.why||!Number.isInteger(i))return false
  book(s,-a.cost,materials[kind].name+', '+E.sellers[i].name,'stock')
  if(a.day===s.day)inboundJob(s,a)
  else s.inbound.push({...a,id:s.seq++})
  const allocation=supply(s,i,kind)
  if(!partnerDay(s,i))s.loyalty[i]++
  s.today.ordered??={}
  s.today.ordered[allocation.key]=allocation.used+n
  s.total.supply++;s.today.purchases++;return true
 }
 function suppliesMorning(s){
  const list=s.inbound.filter(a=>a.day<=s.day)
  s.inbound=s.inbound.filter(a=>a.day>s.day)
  for(const a of list){
   if(!a.late&&rand(s,'inbound')<E.sellers[a.i].risk){
    a.late=true;a.day++;s.inbound.push(a)
    E.note(s,E.sellers[a.i].name+' задерживает доставку до завтра. Цена сохранена.')
   }else inboundJob(s,a)
  }
 }
 function receive(s,j){
  if(j.kind==='feed'){
   s.feedGrade=Math.round(((s.feedGrade??92)*s.feed+j.quality*j.qty)/(s.feed+j.qty)*10)/10
   s.feed+=j.qty;s.feedValue+=j.cost
  }
  else if(j.kind==='raw'){
   const sources=j.lots?.map(x=>E.cow(s,x.id)?.name).filter(Boolean)||[j.origin]
   s.lots.push({p:-1,id:j.id,qty:j.qty,quality:j.quality,cost:j.cost,day:s.day,end:s.day+1,fat:j.fat,sources,...(j.lots?{cowIds:j.lots.map(l=>l.id)}:{})})
  }else{
   const item=s.supplies[j.kind];item.qty+=j.qty;item.cost+=j.cost
  }
  E.note(s,materials[j.kind].name+' · получено '+j.qty+' '+materials[j.kind].unit,materials[j.kind].pic)
 }
 function unitCost(s,p,select=false){
  const t=products[p],tech=s.tech[p]
  const rate=(s.buildings.works===0?120:0)+t.cost*(1-.075*tech[1])*(mods(s).processing||1)*(1-E.district(s,2)*.04)+(select?125:0)
  return Math.round(rate)+(s.editions?E.activeBlend(s,p)?.change||0:0)
 }
 function recipe(s,p,n,select=false){
  const ingredients=products[p].needs.map(kind=>{
   const a=s.supplies[kind],qty=Math.min(n,a.qty)
   return {kind,qty,cost:Math.round(a.cost*qty/Math.max(a.qty,1)),saved:materials[kind].credit*qty}
  })
  const grid=E.expert(s)||s.today.made&&s.today.agreement?E.tariffInfo(s,s.today.grid||s.today.agreement?.grid||'flat',p,n,select):null
  const fee=grid?.fee??Math.max(n*35,unitCost(s,p,select)*n-sum(ingredients,x=>x.saved))
  return {ingredients,fee,cost:fee+sum(ingredients,x=>x.cost),...(grid?{grid}:{})}
 }
 function plan(s,p,n=1,select=false){
  if(!Number.isInteger(p)||!products[p]||!Number.isInteger(n)||n<1||n>100)return {why:'Уточните размер партии',max:0}
  const t=products[p],litres=t.raw*n,tech=s.tech[p]
  const inlet=take(s,-1,litres),r=recipe(s,p,n,select)
  const line=capacity(s)-s.today.made,room=space(s)-boxes(s)-reserved(s,'boxes')
  let max=Math.max(0,Math.min(line,room,Math.floor(raw(s)/t.raw)))
  while(max>0&&recipe(s,p,max,select).fee>s.cash)max--
  const available=raw(s),total=capacity(s),commit=s.today.made
  const queued=s.jobs.filter(j=>j.type==='make'),busyUntil=queued.length?queued.at(-1).end:E.now(s)
  const pending=s.jobs.filter(j=>j.lot?.p===p)
  const readyAt=pending.length?Math.max(...pending.map(j=>j.end+(j.type==='make'?10:0))):0
  const queue=sum(pending,j=>j.qty)
  const blocked=[]
  if(!s.recipes.includes(p))blocked.push({code:'recipe',text:'Сначала откройте рецепт в лаборатории'})
  if(line<n)blocked.push({code:'limit',text:line?
   'Сегодня осталось мест на линии — '+line+' из '+total+'. Новый лимит завтра утром.':
   'На сегодня все места заняты ('+commit+' из '+total+'). Завтра можно снова выпускать продукцию.'})
  if(room<n)blocked.push({code:'space',text:'Освободите места на складе. Не хватает '+(n-room)+' ящ.'})
  if(inlet.missing)blocked.push({code:'raw',text:'Для этой партии нужно еще '+inlet.missing+' л молока'})
  if(s.cash<r.fee)blocked.push({code:'cash',text:'На розлив не хватает '+(r.fee-s.cash)+' ₽'})
  const why=blocked[0]?.text||''
  const blend=s.editions?E.activeBlend(s,p):null
  const quality=clamp((blend?.quality||0)+inlet.quality+tech[0]*3+(t.family==='rich'&&inlet.fat>=4.4?5:0)+s.buildings.lab*2+(select?7:0)+(mods(s).quality||0),0,100)
  const life=(blend?.life||0)+t.life+Math.max(s.legacy?.life||0,s.buildings.cold)+tech[2]+(select?1:0)+(mods(s).life||0)
  const minutes=Math.round((12+4*n)*(1-s.buildings.works*.08))
  return {...r,...(blend?{blend}:{}),litres,quality,life,minutes,fat:inlet.fat,max:s.recipes.includes(p)?max:0,why,cost:inlet.cost+r.cost,line,room,blocked,reason:blocked[0]?.code||'',
    queue,readyAt,busyUntil,total,commit,available,after:available-litres,finish:busyUntil+minutes+10}
 }
 // Forecast only the trucks that actually arrive before closing. The
 // driver, hired hands and other jobs can change the tank or queue first.
 function afterSupply(s,p,n,select=false){
  const times=[...new Set(s.jobs.filter(j=>j.kind==='raw'&&j.end<s.day*840).map(j=>j.end))].sort((a,b)=>a-b)
  if(!times.length)return null
  const copy=JSON.parse(JSON.stringify(s))
  let offer=null
  for(const at of times){
   if(!E.advance(copy,at-E.now(copy)))continue
   const a=plan(copy,p,n,select)
   offer={at,finish:a.finish,reason:a.reason,why:a.why,quality:a.quality,lack:Math.max(0,-a.after)}
   if(!offer.lack)break
  }
  return offer
 }
 function produce(s,p,n,select=false){
  const a=plan(s,p,n,select)
  if(a.why)return false
  const base=take(s,-1,a.litres,true)
  for(const x of a.ingredients){const m=s.supplies[x.kind];m.qty-=x.qty;m.cost-=x.cost}
  book(s,-a.fee,'Розлив, '+products[p].name,'stock')
  // A tariff chosen but never used may be recalled until the first standard batch.
  if(s.today.agreement&&!s.today.made&&!a.grid)s.today.agreement.grid='flat'
  if(a.grid&&s.today.agreement)s.today.agreement.delta+=a.grid.delta
  else if(a.grid)s.today.energyDelta=(s.today.energyDelta||0)+a.grid.delta
  const lot={p,qty:n,cost:a.cost,quality:a.quality,fat:a.fat,life:a.life,origin:base.origin,sources:base.sources,...(base.cowIds?{cowIds:base.cowIds}:{})}
  if(a.blend){lot.edition=s.editions[p].first;lot.blendCode=s.editions[p].code;s.editions[p].made+=n}
  const start=s.jobs.filter(j=>j.type==='make').reduce((b,j)=>Math.max(j.end,b),E.now(s))
  E.job(s,'make',products[p].name+' · '+n+' ящ.',a.minutes,{kind:'boxes',qty:n,lot},start)
  s.today.made+=n;s.total.made+=n;s.xp+=4*n
  return true
 }
 function pack(s,j){
  const lot={...j.lot,id:j.id,day:s.day,end:s.day+j.lot.life-1}
  E.job(s,'boxes',lot.qty+' ящ. на склад',10,{kind:'boxes',qty:lot.qty,lot})
 }
 function discard(s,id){
  const i=s.lots.findIndex(l=>l.id===id)
  if(i===-1)return false
  const [l]=s.lots.splice(i,1)
  s.today.waste+=l.cost;return true
 }
 function project(s,p,track=-1){
  if(!Number.isInteger(p)||!products[p]||![-1,0,1,2].includes(track))return {why:'Неизвестная технология'}
  const t=products[p],newItem=track<0,level=newItem?0:s.tech[p][track]
  const fee=newItem?t.fee:1000+level*1100+t.lab*250
  const days=Math.max(1,(newItem?t.lab:level+1)-(mods(s).research||0))
  const litres=Math.max(3,Math.ceil(t.raw/3))
  const capped=level>=3
  const why=capped?'Максимальный уровень':s.research?'Лаборатория занята':s.buildings.lab<Math.max(1,t.lab,level+1)?'Улучшите лабораторию':
   newItem&&s.recipes.includes(p)?'Рецепт открыт':!newItem&&!s.recipes.includes(p)?'Сначала откройте продукт':
   newItem&&!s.recipes.includes(t.prev)?'Сначала изучите «'+products[t.prev]?.name+'»':
   s.cash<fee?'Не хватает денег':raw(s)<litres?'Для образца нужно '+litres+' л молока':''
  return {p,track,fee,days,litres,why,capped}
 }
 // Pair a real production quote with an educational brief. If there is
 // insufficient milk, estimate missing litres from the local supplier,
 // never silently order anything. No preview draws market randomness.
 function prototypes(s,p,track=-1){
  const t=products[p],a=project(s,p,track)
  if(!t||a.p===undefined)return null
  const milk=take(s,-1,t.raw),vendor=buyInfo(s,0,'raw',1)
  const approximate=milk.missing>0,add=Math.round(milk.missing*vendor.unit)
  const samples=[false,true].map(select=>{
   const q=plan(s,p,1,select)
   const base=milk.quality||(vendor.quality||90)
   const average=Math.round((base*(t.raw-milk.missing)+milk.missing*(vendor.quality||90))/t.raw)
   const planQuality=clamp((q.blend?.quality||0)+average+s.tech[p][0]*3+(t.family==='rich'&&milk.fat>=4.4?5:0)+s.buildings.lab*2+(select?7:0)+(mods(s).quality||0),0,100)
   return {select,cost:q.cost+add,quality:approximate?planQuality:q.quality,life:q.life}
  })
  // The factory price is kept intact. These are two delivered offers
  // for an exercise, with the cost of a cold box shared across its cases.
  let terms=''
  if(E.adult(s)&&E.difficulty(s,'questions')!=='easy'){
   const cases=E.sampleCount(s,p)
   const upgrade=Math.floor(E.roll(s.seed,s.day,p,E.attempts(s,p),143)*3)
   const charge=upgrade===0?180:upgrade===1?90:210
   const delta=Math.round(charge/cases),cost=delta*cases,index=Number(upgrade!==0)
   const chosen=samples[index]
   chosen.routeCost=delta
   chosen.extraDay=Number(upgrade===2)
   chosen.cost+=delta;chosen.life+=chosen.extraDay
   terms='Охлаждение '+(index?'отборной':'обычной')+' партии из '+cases+' ящиков стоит '+cost+' ₽. В себестоимости уже учтено '+delta+' ₽ на ящик.'+
    (upgrade===2?' Защитный вкладыш добавляет еще день хранения.':'')+' В цехе цены останутся прежними.'
  }
  const question=E.problem(s,p,track,samples)
  const quantity=Math.max(0,E.compete(s,p).buyers)
  return {a,samples,terms,...question,approximate,quantity,quote:E.quote(s,p)}
 }
 function research(s,p,track=-1,score=0,sample,reviewed=false){
  const a=project(s,p,track)
  if(a.why||!E.validScore(score)||sample!==undefined&&![0,1].includes(sample))return false
  const result=E.studyResult(s,p,track,score)
  if(sample!==undefined&&!reviewed){const q=prototypes(s,p,track);E.finishLesson(s,p,q.aim,q)}
  const cost=take(s,-1,a.litres,true).cost
  book(s,-a.fee,'Исследование · '+products[p].name)
  s.today.extra+=cost+a.fee
  s.research={p,track,start:s.day,ready:result.ready,score}
  if(sample!==undefined)s.research.sample=sample
  return true
 }
 function launch(s){
  const a=s.research
  if(!a||a.ready>s.day)return false
  if(a.track<0){s.recipes.push(a.p);(s.launched??={})[a.p]=s.day;s.taste[a.p]=a.score>=70?1.15:1.03;E.sample(s,a.p)}
  else s.tech[a.p][a.track]++
  if(a.pilot)E.addEdition(s,a.p,a.pilot)
  s.research=null;s.xp+=45;s.total.research++;return true
 }
 return {unlocked,stock,raw,boxes,tank,space,seats,trips,capacity,reserved,take,supply,buyInfo,buy,suppliesMorning,receive,unitCost,recipe,plan,afterSupply,produce,pack,discard,project,prototypes,research,launch}
}
if(typeof module!=='undefined')module.exports=DairyWorks
