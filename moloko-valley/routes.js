// The preview replays real operations, including staff decisions at each arrival.
// Never make a production or purchasing decision from the pre-arrival inventory.
const Routes=(D=>{
 'use strict'
 // A sibling route starts from precisely the same farm. Serialize that
 // shared input once, then parse an independent working copy per route.
 const snapshot=s=>JSON.stringify({...s,log:[],journal:[],history:[],receipts:[]})
 const copy=s=>JSON.parse(snapshot(s))
 function record(s,moves,action,params){
  const start=D.now(s),spent=s.today.out,received=s.today.in,head=s.log[0]
  if(!D[action](s,...params))return false
  const entries=s.log.slice(0,head?s.log.indexOf(head):s.log.length).reverse().map(({amount,name})=>({amount,name}))
  moves.push({action,params,start,end:D.now(s),cost:s.today.out-spent,paid:s.today.in-received,entries})
  return true
 }
 function attempt(state,id,buy=false,quick=false,pair=null,source=null){
  const s=source?JSON.parse(source.data):copy(state),moves=[]
  const o=s.orders.find(o=>o.id===id)
  if(!o)return {why:'Заказ уже отправлен'}
  const b=D.shops[o.store],t=D.products[o.p],standard=o.standard??b.standard
  const fail=why=>({why:why||'Нужно пересмотреть условия'})
  let floor=s.cash,info=null
  const run=(action,...params)=>{
   const before=s.cash
   if(!record(s,moves,action,params))return false
   const {entries}=moves.at(-1)
   let cash=before
   for(const e of entries){cash+=e.amount;floor=Math.min(floor,cash)}
   floor=Math.min(floor,s.cash)
   return true
  }
  const bestTrip=()=>Number.isFinite(D.showDeadline(s,o))?D.delivery(s,o).best:D.choices(s,o,quick)[0]
  const wait=(until=s.day*840-1)=>{
   for(let i=0;i<160&&D.nextAt(s)<=until;i++){
    // The trip can start while a different delivery or construction is
    // in progress. Only wait for work this order actually needs.
    if(!pair&&!info&&ordered()&&(o.accepted||!s.staff.some(Boolean)||D.shift(s).pause)){
     const gap=want()
     if(!gap){
      const q=bestTrip()
      if(q&&!q.why)break
     }else if(D.cover(s,o).missing===gap&&D.raw(s)>=gap*t.raw){
      const plan=D.plan(s,o.p,gap)
      if(!plan.why&&plan.quality>=standard)break
     }
    }
    const j=s.jobs.find(job=>job.order?.id===id&&job.end===D.nextAt(s))
    if(!run('fast'))break
    if(j&&!info)info={mode:j.mode,route:j.route,end:j.end,lag:j.lag,freight:j.freight,net:j.value-j.freight-j.batch.cost,value:j.value,quality:j.batch.quality}
   }
  }
  const ordered=()=>s.orders.some(a=>a.id===id)
  const want=()=>D.take(s,o.p,o.q,false,standard,D.keepFor(s,o.p,o.id)).missing
  const purchase=(kind,n)=>{
   const a=D.buyInfo(s,0,kind,n)
   if(a.why)return a.cost>s.cash?'Для закупки не хватает '+(a.cost-s.cash)+' ₽':a.why
   if(!run('buy',0,kind,n))return 'Проверьте объем закупки'
   wait()
   return ''
  }
  if(pair?.shared){
   // Shared plans may launch two independent vehicles at the same minute.
   // Replay only manual steps. The simulation runs staff on each arrival.
   for(const step of pair.shared.steps){
    if(D.now(s)<step.at)wait(step.at)
    if(D.now(s)!==step.at)return fail('Изменилось расписание работ')
    const ok=step.type==='make'?run('produce',step.p,step.qty,step.select):
      run('ship',step.id,step.mode,step.route)
    if(!ok)return fail('Нужно пересчитать общие поставки')
   }
  }else if(pair&&!(pair.ids[0]===id&&pair.end<s.day*840&&run('departTour',pair.ids,pair.route)))return fail('Рейс не успеет завершиться сегодня')
  wait()
  for(let i=0;ordered()&&i<36;i++){
   const missing=want()
   if(!missing){
    info=bestTrip()
    if(!info||info.why)return fail(info?.why||D.shipInfo(s,o).why)
    if(!run('ship',id,info.mode,info.route))return fail('Машина недоступна')
    wait()
    break
   }
   if(!s.recipes.includes(o.p))return fail('Нужен рецепт из лаборатории')
   if(D.capacity(s)-s.today.made<missing)return fail('Не хватает мощности линии на сегодня')
   if(D.space(s)-D.boxes(s)-D.reserved(s,'boxes')<missing)return fail('Освободите место на складе')
   const deficit=t.raw*missing-D.raw(s)
   if(deficit>0){
    const cows=D.unmilked(s)
    if(cows.length){
     const feed=D.feedNeed(s)-s.feed
     if(feed>0&&!s.today.cut&&!D.harvestInfo(s).why&&run('harvest')){wait();continue}
     if(feed>0&&buy){
      const why=purchase('feed',Math.min(4,Math.ceil(feed/40)))
      if(!why)continue
     }
     if(!D.milkInfo(s).why&&run('helpMilk')){wait();continue}
     if(cows.some(c=>!D.milkInfo(s,c.id).why&&run('milk',c.id))){wait();continue}
    }
    if(!buy)return fail('Не хватает '+deficit+' л молока. Можно проверить закупки')
    const n=Math.min(D.supply(s,0,'raw').max,Math.ceil(deficit/20),Math.floor((D.tank(s)-D.raw(s)-D.reserved(s,'raw'))/20))
    if(n>0){
     const why=purchase('raw',n)
     if(why)return fail(why)
     if(D.now(s)%840===839)return fail('До закрытия уже не успеть')
     continue
    }
    if(!D.supply(s,0,'raw').left)return fail('Соседи продали все молоко. Закажите сырье к завтрашнему дню')
   }
   // A large order may be bottled in batches smaller than the tank.
   let n=Math.min(missing,Math.floor(D.raw(s)/t.raw))
   if(!n)return fail('В танке нет места для партии молока')
   let grade=D.plan(s,o.p,n).quality<standard
   const plan=D.plan(s,o.p,n,grade)
   if(plan.why)return fail(plan.fee>s.cash?'На розлив нужно еще '+(plan.fee-s.cash)+' ₽':plan.why)
   if(plan.quality<standard)return fail('Качество '+plan.quality+' из нужных '+standard+'. Нужна другая партия молока')
   if(!run('produce',o.p,n,grade))return fail('Проверьте условия розлива')
   wait()
   if(s.jobs.some(j=>j.lot?.p===o.p&&j.end>=s.day*840))return fail('Партия будет готова завтра')
  }
  if(!info||ordered())return fail('До закрытия не успеть')
  const done=s.today.done.find(a=>a.id===id)
  if(done)info={...info,mode:done.mode,freight:done.freight,net:done.net}
  const other=s.today.done.slice(state.today.done.length).filter(d=>d.id!==id)
  const risks=D.regressions(source?.claims||D.coverage(state),D.coverage(s))
  return {s,item:{o,moves,info,other,risks,floor,later:s.due.slice(state.due.length),until:D.now(s),out:s.today.out-state.today.out,in:s.today.in-state.today.in,cash:s.cash}}
 }
 const objective=s=>s.league&&s.planning?.week===s.league.start?s.planning.goal:'earn'
 function chooseGoal(s,goal){
  if(!s.league||!Object.hasOwn(D.shiftGoals,goal))return false
  s.planning={week:s.league.start,goal}
  return true
 }
 // Retain a complete path without purchasing. A larger beam of candidates
 // must not evict this fallback before the last stop has been evaluated.
 function planRank(a,b,goal){
  return a.f.fines-b.f.fines||a.risks-b.risks||
   (goal==='cash'?b.state.cash-a.state.cash:goal==='cup'?b.points-a.points:goal==='signed'?a.signed-b.signed:0)||
   (b.f.profit+b.prize)-(a.f.profit+a.prize)||b.marks-a.marks||b.state.cash-a.state.cash||a.state.today.minutes-b.state.today.minutes
 }
 function search(s,allowBuy,goal,start){
  function candidate(state,orders,f){
   const active=state.festival,marks=active?.marks.length||0,rule=active&&D.festivals[active.key]
   const prize=active?.until===state.day&&marks===rule.goal?rule.prize:0
   return {state,orders,f,marks,prize,risks:D.sum(orders,x=>x.risks.length),signed:state.orders.filter(o=>o.accepted).length,
    points:state.league?state.market[state.league.p].filled:0}
  }
  const initial=candidate(copy(s),[],start)
  let best=initial,frontier=[initial]
  const rank=(a,b)=>planRank(a,b,goal)
  for(let k=0;k<s.orders.length&&frontier.length;k++){
   const group=new Map()
   for(const a of frontier){
    const options=a.state.orders.filter(o=>goal!=='signed'||o.accepted).map(({id,accepted})=>({id,accepted}))
    const pair=D.suggestedTour(a.state)
    if(pair&&(goal!=='signed'||pair.ids.every(id=>options.some(o=>o.id===id))))options.push({id:pair.ids[0],pair})
    // This is one more candidate. A cheaper joint tour, a better plan
    // with purchases, or a plan that preserves a reservation can still win.
    if(k===0&&options.filter(o=>o.accepted).length>=2){
     const shared=D.sharedPlan(a.state)
     const first=shared.steps.find(x=>x.type==='ship')
     if(first&&!shared.failed.length)options.push({id:first.id,pair:{shared}})
    }
    const source={data:snapshot(a.state),claims:D.coverage(a.state)}
    for(const o of options){
     const item=attempt(a.state,o.id,allowBuy,o.accepted&&a.state.today.minutes>730,o.pair,source)
     if(!item.item)continue
     const node=candidate(item.s,a.orders.concat(item.item),D.forecast(item.s))
     const key=node.state.orders.map(o=>o.id).join('.')+'/'+item.s.today.used+'/'+node.marks
     if(!group.has(key)||rank(node,group.get(key))<0)group.set(key,node)
     if(rank(node,best)<0)best=node
    }
   }
   frontier=[...group.values()].sort(rank).slice(0,5)
  }
  return best
 }
 // Replay against the complete farm, including history used by the seasonal closing.
 // Only a prize actually credited at the next opening belongs in this projection.
 function showResult(s,items){
  const f=s.festival
  if(!f||s.day<f.start)return null
  const future=items.length?complete(s,items.flatMap(t=>t.moves)):JSON.parse(JSON.stringify(s))
  if(!future)return null
  const day=D.closeDay(future),r=D.festivals[f.key]
  const finish=s.day===f.until?future.seasonResult?.festival:null
  return {profit:day.profit,count:finish?.count??future.festival?.marks.length??f.marks.length,goal:r.goal,
   closing:s.day===f.until,prize:finish?.prize||0,morning:future.cash}
 }
 function clubForecast(s,t){
  const c=D.clubPlan(t)
  if(!c?.active||c.won||t.day<c.start)return null
  return {name:c.name,key:c.key,today:c.today,reason:c.reason,
   milk:Math.max(0,(t.today.ordered?.['0_raw']||0)-(s.today.ordered?.['0_raw']||0))*D.materials.raw.step}
 }
 function shiftPreview(s,goal,buy=false){
  const t=JSON.parse(JSON.stringify(s))
  if(!D.configure(t,'goal',goal))return null
  return suggest(t,buy)
 }
 function suggest(s,allowBuy=false){
  const start=D.forecast(s),goal=objective(s)
  const own=search(s,false,goal,start)
  const shopping=allowBuy&&s.orders.length?search(s,true,goal,start):null
  const best=shopping&&planRank(shopping,own,goal)<0?shopping:own
  const t=best.state
  return {goal,club:clubForecast(s,t),tomorrow:D.sum(t.due,d=>d.day===s.day+1?d.value:0),milk:t.today.litres-s.today.litres,show:showResult(s,best.orders),buy:best.orders.some(i=>i.moves.some(m=>m.action==='buy')),until:D.now(t),fines:best.f.fines,
   raw:D.raw(t),stock:D.boxes(t),place:D.standings(t,true)?.rank||0,points:best.points,
   orders:best.orders,open:D.missingOrders(t),profit:best.f.profit,delta:best.f.profit-start.profit,
   revenue:t.today.rev-s.today.rev,cash:t.cash-s.cash,freight:t.today.freight-s.today.freight,cogs:t.today.cogs-s.today.cogs,
   savedWaste:start.waste-best.f.waste,savedFines:start.fines-best.f.fines,due:t.due.slice(s.due.length)}
 }
 // Market day uses the regular production queue, grade requirements, rival
 // supply, weather, fees and delivery clock. Only plan the free part of the
 // farm. In particular, never commit an unconfirmed purchase or use a box
 // promised to a store. Call this only when the comparison panel is opened.
 function cupIdeas(state){
  const league=state.league
  const fail=(why,action='cup',label='К кубку')=>({options:[],why,action,label})
  if(!league||league.until<state.day)return fail('Дождитесь начала недели.')
  const p=league.p,product=D.products[p],dayEnd=state.day*840
  if(!state.recipes.includes(p))return fail('Сначала откройте рецепт.','lab:'+p,'В лабораторию')
  if(state.jobs.length||state.building){
   const today=D.nextAt(state)<dayEnd
   return today?fail('Дождитесь ближайшей поставки или завершения работы. Пересчитаем запасы после нее.','fast','Дождаться'):
    fail('Текущая работа закончится завтра. Сегодня можно торговать вручную.','market:'+p,'На рынок')
  }
  if(D.now(state)+15>=dayEnd)return fail('До закрытия дня груз уже не доедет. Новые торги откроются утром.','end','Итоги дня')
  if(state.today.spot.includes(p)&&state.today.fair)return fail('Сегодня вы уже продали этот товар оптом и заняли место на ярмарке. Попробуйте доставку в магазин.','orders','К заказам')
  if(state.replay?.week===league.start)return fail('В этом реванше сравниваем результаты по правилам исходной недели.','market:'+p,'К ценам')
  const promises=D.promises(state)
  const due=promises.filter(r=>r.o.until<=state.day)
  if(due.length){
   const blocked=fail('Сначала выполним обещания на сегодня. После доставки пересчитаем, что осталось для кубка.','planner','К заявкам')
   // Try one due order in isolation. The general plan can legitimately use
   // all the remaining milk on other (optional) orders and leave no cup lot.
   for(const {o} of due){
    const {item,why}=attempt(state,o.id,true,state.today.minutes>730)
    if(item)return {...blocked,delivery:item,count:due.length}
    if(due.length===1&&why)blocked.why+=' '+why
   }
   return blocked
  }
  const same=promises.filter(r=>r.o.p===p)
  const rest=promises.filter(r=>r.o.p!==p)
  const retained=D.sum(rest,r=>r.left)
  const reserved=Math.max(D.sum(rest,r=>r.litres),D.shift(state).milk)
  const raw=Math.max(0,D.raw(state)-reserved)
  const plan=D.plan(state,p)
  const room=Math.max(0,Math.min(plan.max,Math.floor(raw/product.raw),plan.line-retained,plan.room-retained))
  const available=D.stock(state,p,0,D.keepFor(state,p))
  if(!room&&!available){
   if(retained&&Math.min(plan.line,plan.room)<=retained)return fail('Оставляем свободные места на линии и на складе для подтвержденных заказов.','orders','К заказам')
   if(raw<product.raw){
    const free=reserved?' Оставляем '+reserved+' л для заказов и команды.':''
    return fail('Нужно еще '+(product.raw-raw)+' л молока для первого ящика.'+free,
     D.unmilked(state).length?'farm':'buy:raw',D.unmilked(state).length?'К стаду':'К поставщикам')
   }
   return fail(plan.why||'Проверьте загрузку цеха.','factory:'+p,'В цех')
  }
  const best=new Map(),reserve=Math.max(D.fixed(state),D.reserve(state))+D.sum(promises,r=>r.left*D.unitCost(state,r.o.p,true))
  let staffBusy=false,lowCash=false,late=false
  // Use the full price ladder. Rounding the shares among five farms can
  // change demand at a single price, so a binary search is not equivalent.
  function consider(base,n,select,fair){
   const s=fair?copy(base):base
   // A fresh run can also finish tomorrow's order. Count that part once
   // and leave it locked in storage for the promised customer.
   const held=same.length?D.sum(same,r=>r.left)-D.sum(D.promises(s,p),r=>r.left):0
   if(D.raw(s)<Math.max(D.rawHold(s),D.shift(state).milk))return
   const stall=fair?D.fairInfo(s,p,fair):null
   if(fair&&(stall.why||!D.fair(s,p,fair)))return
   if(s.cash<reserve){lowCash=true;return}
   const bid=s.today.spot.includes(p)||!D.stock(s,p,0,D.keepFor(s,p))?null:D.priceOptions(s,p)
   const quotes=[null]
   if(bid?.volume)quotes.push(bid.volume)
   if(bid?.best&&bid.best.n!==bid.volume?.n)quotes.push(bid.best)
   for(const q of quotes){
    const sold=fair+(q?.n||0)
    if(!sold||sold+held<n)continue
    const net=(stall?.net||0)+(q?.net||0)
    if(net<=0)continue
    const key=fair?q?'both':'fair':'spot'
    const item={p,key,n,select,held,fair,wholesale:q?.n||0,markup:q?.markup,sold,net,
     value:(q?.value||0)+(stall?.value||0),fee:stall?.fee||0,unit:q?.unit||0,
     fairUnit:stall?.unit||0,litres:n*product.raw,price:n?D.recipe(state,p,n,select).fee:0}
    const old=best.get(key)
    if(!old||item.sold>old.sold||item.sold===old.sold&&item.net>old.net)best.set(key,item)
    const earning=best.get('margin')
    if(!earning||net>earning.net||net===earning.net&&sold>earning.sold)best.set('margin',item)
   }
  }
  for(let n=0;n<=room;n++){
   const plain=n?D.plan(state,p,n):null
   const choices=n&&plain.quality<95?[false,true]:[false]
   for(const select of choices){
    const s=copy(state)
    if(n){
     if(!D.produce(s,p,n,select)||s.cash<reserve){lowCash=true;continue}
     // Exactly two handoffs: filler to van, van to storage. If an
     // employee begins a different job, keep that out of this quote.
     if(D.nextAt(s)+25>=dayEnd){late=true;continue}
     if(!D.fast(s)||s.jobs.length!==1||s.jobs[0].type!=='boxes'||!D.fast(s)||s.jobs.length){
      staffBusy=true;continue
     }
    }
    if(s.cash<reserve){lowCash=true;continue}
    if(D.now(s)+15<dayEnd)consider(s,n,select,0)
    const fair=D.fairInfo(s,p)
    if(D.now(s)+21<dayEnd&&!fair.why){
     const count=Math.min(fair.max,fair.stockQty)
     // Take the most crates that qualify for the premium stall first.
     consider(s,n,select,count)
    }
   }
  }
  const ideas=[...new Set(best.values())].sort((a,b)=>b.net-a.net||b.sold-a.sold)
  const options=ideas.map(item=>traceCup(state,item)).filter(Boolean)
  if(options.length)return {options,reserved,available}
  if(same.some(r=>r.left))return fail('Нужно отложить ящики для заказа. Пока нет свободной партии на продажу.','orders','К заказам')
  if(staffBusy)return fail('Во время розлива сотрудники начнут другие дела. Можно приостановить их поручения или торговать вручную.','team','К команде')
  if(late)return fail('Розлив и доставка не успеют до вечера.','end','Итоги дня')
  if(lowCash)return fail('На работу фермы оставляем '+reserve+' ₽. Для этой партии денег пока мало.','finance','К деньгам')
  return fail('Выгодного варианта сейчас нет. Для ярмарки нужно качество от 95, а на опте важны цена и свободный спрос.','market:'+p,'К ценам')
 }
 function traceCup(state,item){
  const {p,n,select,sold,fair,wholesale,markup}=item
  const s=copy(state),moves=[]
  const run=(action,...params)=>record(s,moves,action,params)
  if(n&&(!run('produce',p,n,select)||!run('fast')||!run('fast')))return null
  if(fair&&!run('fair',p,fair))return null
  if(wholesale&&!run('spot',p,markup))return null
  for(let i=0;i<2&&s.jobs.length;i++){
   if(!(D.nextAt(s)<s.day*840&&run('fast')))return null
  }
  const net=s.today.rev-state.today.rev-(s.today.cogs-state.today.cogs)-(s.today.freight-state.today.freight)
  if(s.jobs.length||s.market[p].filled-state.market[p].filled!==sold||
   net!==item.net||s.cash!==state.cash+item.value-item.fee-item.price)return null
  return {...item,until:D.now(s),cash:s.cash,pace:D.salesPace(s).now,moves}
 }
 // Immediate mode goes through exactly the actions the player reviewed.
 // Apply them to a private copy and compare every time and cash movement.
 // A stale or impossible preview never leaves a half-spent farm behind.
 function complete(state,moves){
  if(!Array.isArray(moves)||!moves.length)return null
  const farm=JSON.parse(JSON.stringify(state))
  for(const m of moves){
   if(!['fast','buy','harvest','milk','helpMilk','produce','departTour','ship','fair','spot'].includes(m.action)||!Array.isArray(m.params)||D.now(farm)!==m.start)return null
   const {out,in:paid}=farm.today
   if(m.action==='fast'&&D.nextAt(farm)!==m.end)return null
   if((m.action==='fair'||m.action==='spot')&&(m.params.length!==2||m.params[0]!==state.league?.p))return null
   if(!D[m.action](farm,...m.params)||D.now(farm)!==m.end||farm.today.out-out!==m.cost||farm.today.in-paid!==m.paid)return null
   D.collectHonors(farm)
  }
  return farm
 }
 return {clubForecast,shiftPreview,suggest,showResult,attempt,cupIdeas,complete,objective,chooseGoal}
})(typeof module==='undefined'?Dairy:require('./sim.js'))
if(typeof module!=='undefined')module.exports=Routes
