/* Explore only executable moves. Every candidate uses the same prices, lots,
   quality gates, per-day limits and settlement terms as the playable game. */
const Routes = ((D) => {
  'use strict'
  function copy(s) {
    return {...s, up:{...s.up}, orders:s.orders.slice(), lots:s.lots.map(x=>({...x})),
      inbound:s.inbound.slice(), due:s.due.slice(), history:[], log:[],
      today:{...s.today,done:[],spot:s.today.spot.slice()},
      total:{...s.total,brands:s.total.brands.slice()}}
  }
  function append(a,action,params,info) {
    if(!D[action](a.s,...params))return false
    a.moves.push({action,params,...info})
    return true
  }
  function fill(a, shortage, allowBuy) {
    const s=a.s
    if(shortage<=0)return true
    if(!s.today.milked && D.raw(s)+D.milkYield(s)<=D.tank(s)){
      let missing=D.feedNeed(s)-s.feed
      if(missing>0 && !s.today.cut){
        const qty=D.harvestInfo(s).qty
        if(!append(a,'harvest',[],{fee:750,qty}))return false
        missing-=qty
      }
      if(missing>0 && allowBuy){
        const n=Math.ceil(missing/100)
        const offer=D.buyInfo(s,0,'feed',n)
        if(!append(a,'buy',[0,'feed',n],{fee:offer.cost,qty:offer.qty}))return false
      }
      if(s.feed>=D.feedNeed(s)){
        const m=D.milkInfo(s)
        if(!append(a,'milk',[],{qty:m.qty,feed:m.feed}))return false
        shortage-=m.qty
      }
    }
    while(allowBuy && shortage>0){
      const n=Math.min(D.sellers[0].max,Math.ceil(shortage/40))
      const offer=D.buyInfo(s,0,'raw',n)
      if(!append(a,'buy',[0,'raw',n],{fee:offer.cost,qty:offer.qty}))return false
      shortage-=offer.qty
    }
    return shortage<=0
  }
  function attempt(prev,o,allowBuy,source) {
    const a={s:copy(prev.s), moves:[], orders:prev.orders.slice()}
    const s=a.s
    const buyer=D.shops[o.store]
    const need=D.take(s,o.p,o.q,false,buyer.standard).missing
    if(need>0){
      if(need>D.capacity(s)-s.today.made || need>D.space(s)-D.boxes(s))return null
      const raw=D.products[o.p].raw*need
      if(!fill(a,raw-D.raw(s),allowBuy))return null
      const plan=D.plan(s,o.p,need)
      if(plan.why||plan.quality<buyer.standard)return null
      if(!append(a,'produce',[o.p,need],{qty:need,fee:plan.fee,litres:raw}))return null
    }
    const own=D.shipInfo(s,o,false)
    const hire=!!own.why || source==='hire'
    const info=hire?D.shipInfo(s,o,true):own
    if(info.why || !append(a,'ship',[o.id,hire],{fee:info.freight,lag:info.lag,value:info.value}))return null
    a.orders.push({o,hire,info,moves:a.moves})
    return a
  }
  function score(node,base) {
    node.forecast=D.forecast(node.s)
    node.delta=node.forecast.profit-base.profit
    node.fines=D.missingOrders(node.s).length
    return node
  }
  function compare(a,b) {
    return a.fines-b.fines || b.delta-a.delta || b.s.cash-a.s.cash || a.orders.length-b.orders.length
  }
  function suggest(s,allowBuy=false) {
    const base=D.forecast(s)
    const root=score({s:copy(s),orders:[]},base)
    let best=root
    let frontier=[root]
    // Bound the search even for a long backlog of accepted orders.
    for(let depth=0;depth<s.orders.length&&frontier.length;depth++){
      const next=new Map()
      for(const item of frontier){
        for(const o of item.s.orders){
          const modes=item.s.today.used<D.trips(item.s)&&o.q<=D.seats(item.s)&&item.s.orders.length>1?['own','hire']:['own']
          for(const mode of modes){
            const node=attempt(item,o,allowBuy,mode)
            if(!node)continue
            score(node,base)
            const key=node.s.orders.map(x=>x.id).join('-')+'/'+node.s.today.used
            const old=next.get(key)
            if(!old || compare(node,old)<0)next.set(key,node)
            if(compare(node,best)<0)best=node
          }
        }
      }
      frontier=[...next.values()].sort(compare).slice(0,32)
    }
    const sales=best.orders
    return {orders:sales, profit:best.forecast.profit, delta:best.delta,
      cash:best.s.cash-s.cash, revenue:best.s.today.rev-s.today.rev, freight:best.s.today.freight-s.today.freight,
      cogs:best.s.today.cogs-s.today.cogs, open:D.missingOrders(best.s),
      due:best.s.due.slice(s.due.length), savedWaste:base.waste-best.forecast.waste,
      savedFines:base.fines-best.forecast.fines}
  }
  return {suggest}
})(typeof module==='undefined'?Dairy:require('./sim.js'))
if(typeof module!=='undefined')module.exports=Routes
// The plan is advisory only. Reopening the panel accounts for any manual moves.
function renderRoutePlan(s,buy=false) {
  const m=n=>new Intl.NumberFormat('ru-RU').format(n).replace(/-/g,'−')+' ₽'
  const signed=n=>(n>0?'+':'')+m(n)
  const {orders,profit,delta,cash,open,due,revenue,cogs,freight,savedWaste,savedFines}=Routes.suggest(s,buy)
  const row=(label,n)=>'<div><span>'+label+'</span><b>'+m(n)+'</b></div>'
  function step(a,hire) {
    if(a.action==='milk')return 'Подоите коров. Из '+a.feed+' кг корма получите '+a.qty+' л молока.'
    if(a.action==='harvest')return 'Заготовьте '+a.qty+' кг корма за '+m(a.fee)+'.'
    if(a.action==='buy')return 'Купите у соседней фермы '+a.qty+(a.params[1]==='raw'?' л молока':' кг корма')+' за '+m(a.fee)+'.'
    if(a.action==='produce')return 'Выпустите '+a.qty+' ящ. Потребуется '+a.litres+' л молока и '+m(a.fee)+'.'
    return (hire?'Наймите машину':'Отправьте свою машину')+' за '+m(a.fee)+'. Оплата '+m(a.value)+(a.lag?' в день '+(s.day+a.lag):' сегодня')+'.'
  }
  const body=orders.map(({o,hire,moves,info},i)=>{
    const product=Dairy.products[o.p]
    return '<article class="itinerary"><div class="trip-n">'+(i+1)+'</div><div class="trip-info"><div class="trip-head"><strong>'+Dairy.shops[o.store].name+'</strong><b class="'+(info.net<0?'trip-loss':'')+'">'+signed(info.net)+'</b></div><p class="trip-sub">'+product.brand+' · '+o.q+' ящ.'+(o.accepted?' · заказ принят':'')+'</p><ol>'+moves.map(a=>'<li>'+step(a,hire)+'</li>').join('')+'</ol></div></article>'
  }).join('')
  let empty='Сегодня нет выгодного рейса из доступных запасов. Проверьте цены на оптовом рынке.'
  if(!orders.length&&!buy&&s.orders.length&&Routes.suggest(s,true).orders.length)empty='Своих запасов не хватает. Включите закупки у соседней фермы и сравните результат.'
  else if(s.today.made>=Dairy.capacity(s)&&!Dairy.boxes(s))empty='На сегодня линия полностью загружена. Завтра можно будет выпустить новую партию.'
  else if(s.cash<Dairy.products[0].cost&&!Dairy.boxes(s))empty='На розлив не хватает денег. Проверьте поступления и условия займа в финансах.'
  const other=(savedWaste?row('Экономия на списаниях',savedWaste):'')+(savedFines?row('Сэкономите на штрафах',savedFines):'')
  const warnings=open.length?'<p class="trip-alert">Под угрозой '+open.map(o=>'«'+Dairy.shops[o.store].name+'»').join(', ')+'. За срыв принятых заказов спишут '+m(Dairy.sum(open,Dairy.penalty))+'.</p>':''
  const owed=due.length?'<p class="trip-note">Позже поступит '+m(Dairy.sum(due,r=>r.value))+'. Эта сумма уже учтена в выручке.</p>':''
  const totals='<div class="trip-numbers">'+row('Выручка от поставок',revenue)+row('Себестоимость',-cogs)+row('Доставка',-freight)+other+'<div class="trip-total"><strong>Изменение прибыли</strong><b>'+signed(delta)+'</b></div>'+row('Изменение баланса сегодня',cash)+'</div>'
  const preview='<div class="trip-prediction"><span>Прибыль за день по плану</span><b class="'+(profit<0?'trip-loss':'')+'">'+m(profit)+'</b></div>'
  return '<div class="trip-body"><label class="trip-switch"><input type="checkbox" id="trip-buy" '+(buy?'checked':'')+'>Учесть закупки у соседней фермы</label>'+
    (orders.length?preview+body+totals+owed:'<p class="trip-note">'+empty+'</p>')+warnings+
    '<p class="trip-note">План сначала учитывает принятые заказы со сроком до конца дня, затем прибыль. Выполняйте шаги вручную. Расчет обновится, когда вы вернетесь к заказам.</p></div>'
}
function routeCard(){
 return '<details class="route-card"><summary><img src="'+asset('map')+'" alt=""><span>План поставок</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></summary><div class="trip-result"></div></details>'
}
function setupRoutes(read){
 let useSupplier=false
 document.addEventListener('toggle',event=>{
  if(event.target.matches?.('details.route-card[open]'))event.target.querySelector('.trip-result').innerHTML=renderRoutePlan(read(),useSupplier)
 },true)
 document.addEventListener('change',event=>{
  if(event.target.id!=='trip-buy')return
  useSupplier=event.target.checked
  const target=event.target.closest('.trip-result')
  target.innerHTML=renderRoutePlan(read(),useSupplier)
  target.querySelector('input').focus({preventScroll:true})
 })
}
// A compact history. Closing quotes and completed days stay separate from today's forecast.
function trendView(state,productId=null) {
 const price=productId!==null
 const data=state.history.slice(0,price?6:7).reverse()
    .filter(r=>Number.isFinite(price?r.quotes?.[productId]:r.profit))
    .map(r=>({day:r.day,y:price?r.quotes[productId]:r.profit,event:r.event}))
 if(price)data.push({day:state.day,y:Dairy.quote(state,productId),event:state.event})
 if(data.length<2)return ''
 const ys=data.map(a=>a.y),min=Math.min(...ys),max=Math.max(...ys)
 const label=price?'Цена за ящик':'Прибыль по дням'
 const currency=n=>new Intl.NumberFormat('ru-RU').format(n).replace(/-/g,'−')+' ₽'
 const x=i=>14+i*292/(data.length-1)
 const y=n=>max===min?44:76-64*(n-min)/(max-min)
 const coords=data.map((a,i)=>x(i)+','+y(a.y)).join(' ')
 const zero=(!price&&min<0&&max>0)?'<line x1="6" x2="314" y1="'+y(0)+'" y2="'+y(0)+'" stroke="#b75d4b" stroke-dasharray="3 4"/>':''
 const legend=a=>'День '+a.day+' · '+currency(a.y)+(Dairy.events[a.event]?' · '+Dairy.events[a.event].name:'')
 const display=data.map((a,i)=>'<button type="button" class="trend-day" data-legend="'+legend(a)+'" aria-label="'+legend(a)+'" aria-pressed="'+(i===data.length-1)+'" style="--px:'+x(i)/3.2+'%;--py:'+y(a.y)/.88+'%"><span>'+a.day+'</span></button>').join('')
 return '<details class="trend" '+(price?'':'open')+'><summary>'+label+' · '+data.length+' дн.</summary>'+
  '<div class="trend-limits"><span>Мин. '+currency(min)+'</span><span>Макс. '+currency(max)+'</span></div>'+
  '<div class="trend-plot"><svg viewBox="0 0 320 88" preserveAspectRatio="none" aria-hidden="true">'+zero+
  '<polyline points="'+coords+'" fill="none" stroke="#258152" vector-effect="non-scaling-stroke" stroke-width="2.7" stroke-linejoin="round"/></svg>'+display+'</div>'+
  '<output aria-live="polite">'+legend(data[data.length-1])+'</output></details>'
}
function selectTrend(event) {
 const point=event.target.closest?.('.trend-day')
 if(!point)return
 const container=point.closest('.trend')
 for(const other of container.querySelectorAll('.trend-day'))other.setAttribute('aria-pressed',String(point===other))
 container.querySelector('output').textContent=point.dataset.legend
}
if(typeof document!=='undefined'){
 document.addEventListener('click',selectTrend)
 document.addEventListener('focusin',selectTrend)
}
