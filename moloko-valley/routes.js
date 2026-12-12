// An advisory planner replays the same actions as a human. Its forecasts never mutate the farm.
const Routes=(D=>{
 'use strict'
 const copy=s=>JSON.parse(JSON.stringify({...s,log:[],journal:[],history:[]}))
 function attempt(state,id,buy,quick){
  const s=copy(state),moves=[]
  const run=(action,...params)=>{
   if(!D[action](s,...params))return false
   moves.push({action,params});return true
  }
  const wait=()=>{
   for(let i=0;i<120&&D.nextAt(s)<s.day*840;i++)if(!run('fast'))break
  }
  wait()
  const o=s.orders.find(o=>o.id===id)
  if(!o)return null
  const b=D.shops[o.store],t=D.products[o.p]
  const want=D.take(s,o.p,o.q,false,b.standard).missing
  if(want){
   if(!s.recipes.includes(o.p)||D.capacity(s)-s.today.made<want)return null
   const litres=t.raw*want
   if(D.raw(s)<litres&&D.unmilked(s).length){
    if(D.feedNeed(s)>s.feed&&!s.today.cut&&!D.harvestInfo(s).why){run('harvest');wait()}
    if(D.feedNeed(s)>s.feed&&buy){run('buy',0,'feed',Math.min(4,Math.ceil((D.feedNeed(s)-s.feed)/40)));wait()}
    if(!D.milkInfo(s).why){run('milk');wait()}
    else for(const c of D.unmilked(s))if(D.raw(s)<litres&&run('milk',c.id))wait()
   }
   while(buy&&D.raw(s)<litres){
    if(!run('buy',0,'raw',Math.min(4,Math.ceil((litres-D.raw(s))/20))))return null
    wait()
    if(D.now(s)%840===839)return null
   }
   const grade=D.plan(s,o.p,want).quality<b.standard
   if(!run('produce',o.p,want,grade))return null
   wait()
  }
  if(!s.orders.some(x=>x.id===id))return null
  const mode=D.bestMode(s,o)
  const paths=['short','safe','fast'].map(r=>D.shipInfo(s,o,mode,r)).filter(a=>!a.why)
   .sort((a,b)=>quick?a.minutes-b.minutes:a.freight-b.freight)
  if(!paths.length)return null
  const info=paths[0]
  if(!run('ship',id,info.mode,info.route))return null
  wait()
  return {s,item:{o,moves,info}}
 }
 function suggest(s,allowBuy=false){
  const start=D.forecast(s),initial={state:copy(s),orders:[],f:start}
  let best=initial,frontier=[initial]
  const rank=(a,b)=>a.f.fines-b.f.fines||b.f.profit-a.f.profit||a.state.today.minutes-b.state.today.minutes
  for(let k=0;k<s.orders.length&&frontier.length;k++){
   const group=new Map()
   for(const a of frontier)for(const o of a.state.orders){
    const item=attempt(a.state,o.id,allowBuy,o.accepted&&a.state.today.minutes>730)
    if(!item)continue
    const node={state:item.s,orders:a.orders.concat(item.item),f:D.forecast(item.s)}
    const key=node.state.orders.map(o=>o.id).join('.')+'/'+item.s.today.used
    if(!group.has(key)||rank(node,group.get(key))<0)group.set(key,node)
    if(rank(node,best)<0)best=node
   }
   frontier=[...group.values()].sort(rank).slice(0,5)
  }
  const t=best.state
  return {orders:best.orders,open:D.missingOrders(t),profit:best.f.profit,delta:best.f.profit-start.profit,
   revenue:t.today.rev-s.today.rev,cash:t.cash-s.cash,freight:t.today.freight-s.today.freight,cogs:t.today.cogs-s.today.cogs,
   savedWaste:start.waste-best.f.waste,savedFines:start.fines-best.f.fines,due:t.due.slice(s.due.length)}
 }
 return {suggest}
})(typeof module==='undefined'?Dairy:require('./sim.js'))
if(typeof module!=='undefined')module.exports=Routes
