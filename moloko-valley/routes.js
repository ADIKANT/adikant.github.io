// The preview replays real operations, including staff decisions at each arrival.
// Never make a production or purchasing decision from the pre-arrival inventory.
const Routes=(D=>{
 'use strict'
 const copy=s=>JSON.parse(JSON.stringify({...s,log:[],journal:[],history:[]}))
 function attempt(state,id,buy=false,quick=false,pair=null){
  const s=copy(state),moves=[]
  const o=s.orders.find(o=>o.id===id)
  if(!o)return {why:'Заказ уже отправлен'}
  const b=D.shops[o.store],t=D.products[o.p],standard=o.standard??b.standard
  const fail=why=>({why:why||'Нужно пересмотреть условия'})
  let floor=s.cash,info=null
  const run=(action,...params)=>{
   const start=D.now(s),spent=s.today.out,received=s.today.in,head=s.log[0],before=s.cash
   if(!D[action](s,...params))return false
   const entries=s.log.slice(0,head?s.log.indexOf(head):s.log.length).reverse().map(({amount,name})=>({amount,name}))
   moves.push({action,params,start,end:D.now(s),cost:s.today.out-spent,paid:s.today.in-received,entries})
   let cash=before
   for(const e of entries){cash+=e.amount;floor=Math.min(floor,cash)}
   floor=Math.min(floor,s.cash)
   return true
  }
  const wait=()=>{
   for(let i=0;i<160&&D.nextAt(s)<s.day*840;i++){
    const j=s.jobs.find(job=>job.order?.id===id&&job.end===D.nextAt(s))
    if(!run('fast'))break
    if(j&&!info)info={mode:j.mode,route:j.route,end:j.end,lag:j.lag,freight:j.freight,net:j.value-j.freight-j.batch.cost,value:j.value,quality:j.batch.quality}
   }
  }
  const ordered=()=>s.orders.some(a=>a.id===id)
  const want=()=>D.take(s,o.p,o.q,false,standard).missing
  const purchase=(kind,n)=>{
   const a=D.buyInfo(s,0,kind,n)
   if(a.why)return a.cost>s.cash?'Для закупки не хватает '+(a.cost-s.cash)+' ₽':a.why
   if(!run('buy',0,kind,n))return 'Проверьте объем закупки'
   wait()
   return ''
  }
  if(pair&&!(pair.ids[0]===id&&pair.end<s.day*840&&run('departTour',pair.ids,pair.route)))return fail('Рейс не успеет завершиться сегодня')
  wait()
  for(let i=0;ordered()&&i<36;i++){
   const missing=want()
   if(!missing){
    info=D.choices(s,o,quick)[0]
    if(!info)return fail(D.shipInfo(s,o).why)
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
     if(!D.milkInfo(s).why&&run('milk')){wait();continue}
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
  return {s,item:{o,moves,info,other,floor,until:D.now(s),out:s.today.out-state.today.out,in:s.today.in-state.today.in,cash:s.cash}}
 }
 function suggest(s,allowBuy=false){
  const start=D.forecast(s),initial={state:copy(s),orders:[],f:start}
  let best=initial,frontier=[initial]
  const rank=(a,b)=>a.f.fines-b.f.fines||b.f.profit-a.f.profit||a.state.today.minutes-b.state.today.minutes
  for(let k=0;k<s.orders.length&&frontier.length;k++){
   const group=new Map()
   for(const a of frontier){
    const options=a.state.orders.map(({id,accepted})=>({id,accepted}))
    const pair=D.suggestedTour(a.state)
    if(pair)options.push({id:pair.ids[0],pair})
    for(const o of options){
     const item=attempt(a.state,o.id,allowBuy,o.accepted&&a.state.today.minutes>730,o.pair)
     if(!item.item)continue
     const node={state:item.s,orders:a.orders.concat(item.item),f:D.forecast(item.s)}
     const key=node.state.orders.map(o=>o.id).join('.')+'/'+item.s.today.used
     if(!group.has(key)||rank(node,group.get(key))<0)group.set(key,node)
     if(rank(node,best)<0)best=node
    }
   }
   frontier=[...group.values()].sort(rank).slice(0,5)
  }
  const t=best.state
  return {orders:best.orders,open:D.missingOrders(t),profit:best.f.profit,delta:best.f.profit-start.profit,
   revenue:t.today.rev-s.today.rev,cash:t.cash-s.cash,freight:t.today.freight-s.today.freight,cogs:t.today.cogs-s.today.cogs,
   savedWaste:start.waste-best.f.waste,savedFines:start.fines-best.f.fines,due:t.due.slice(s.due.length)}
 }
 return {suggest,attempt}
})(typeof module==='undefined'?Dairy:require('./sim.js'))
if(typeof module!=='undefined')module.exports=Routes
