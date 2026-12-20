// The farm book links a completed order to its actual load, even after
// the warehouse has sold the rest of the lot or a cow has been renamed.
function friendLine(id,caption){
 const c=D.cow(s,id)
 if(!c)return ''
 return btn('cow:'+c.id,pictureCow(c)+'<span class="flex"><b>'+cowName(c)+'</b>'+small(caption)+'</span>'+flag('К корове'),'cow-line line action')
}
function lastCowLine(){
 if(s.cows.length<2)return ''
 const a=s.familiar
 if(a&&a.day>=s.day-1)return friendLine(a.id,a.day===s.day?'Сегодня вы ухаживали за ней':'Вчера вы ухаживали за ней')
 const c=s.cows.find(c=>c.lastCare===s.day-1&&c.lastCare>0)
 return c?friendLine(c.id,'Вчера вы гладили ее'):''
}
const recordFor=id=>s.receipts?.find(r=>r.id===id)
const receiptAction=id=>recordFor(id)?'receipt:'+id:null
function newsLine(j){
 const target=j.target
 let action='',label=''
 if(target?.receipt){action=receiptAction(target.receipt);label='Партия'}
 else if(target){
  const [kind,value]=Object.entries(target)[0]
  if(kind!=='cow'||D.cow(s,value)){
   action='focusNews:'+kind+':'+value
   label='На карте'
  }
 }
 return line(j.pic,safe(j.text),'День '+j.day+', '+formatTime(j.time||0),action,action?flag(label):'')
}
function receipt({orderId}){
 const r=recordFor(orderId)
 if(!r)return sheet('Поставка','case',note('Этой поставки уже нет в последних записях.'),mainBtn('back','Назад'))
 const at=r.day+r.lag,profit=r.value-r.cost-r.freight
 const lots=r.parts?.map(p=>count('Партия №'+p.id+', день '+p.day,plural(p.q)+', качество '+p.grade)).join('')||
  (r.lots.length?small('Номера партий на складе '+r.lots.join(', ')):'')
 return sheet('Поставка в магазин','case',
  hero('p'+r.p,pr(r.p).name,stores(r.store).name+', '+plural(r.qty),'')+
  card(count('Качество при приемке',r.grade+' из 100'),small(r.loss?'В дороге потеряли '+r.loss+' из 100.':'В пути качество сохранилось.'),lots,
   r.names.length?count('Откуда молоко',r.names.map(safe).join(', ')):'')+
  card(count('Заказ',rub(r.value)),count('Себестоимость',rub(r.cost)),count('Рейс',rub(r.freight)),count('Прибыль',priceText(profit)),
   small(at>s.day?'Деньги поступят в день '+at+'.':'Оплата поступила в день '+at+'.'))+
  r.cows.map(id=>friendLine(id,'Молоко в этой поставке')).join(''),
  btn('back','Назад')+mainBtn('focusNews:shop:'+r.store,'Магазин на карте'),'День '+r.day+', заказ № '+r.id)
}

// Remember the exact panel, scroll, zoom and camera centre. A deliberate
// move on the map always wins over the timed return.
let mapPeek=null
function peekNews(kind,arg){
 if(!root.open||!s||s.booklet||!['receipt','journal'].includes(view.id))return
 const id=Number(arg)
 const title=kind==='cow'?D.cow(s,id)?.name:kind==='project'?D.projects[id]?.name:
  kind==='building'?D.buildings[arg]?.name:kind==='shop'?stores(id)?.name:null
 if(!title)return
 const old={state:s,frame:Valley.snapshot(),history:historyStack,view,focus:focusReturn,
  scroll:panel.querySelector('.content')?.scrollTop||0,action:document.activeElement?.dataset?.act,title}
 mapPeek=old
 closePanel(true)
 if(kind==='cow')Valley.focusCow(id)
 else if(kind==='project')Valley.focusProject(id)
 else{
  const site=kind==='shop'?'orders':atSite[arg]
  Valley.center(site,true)
  old.highlight=$('#targets [data-landmark="'+site+'"]')
  old.highlight?.classList.add('news-focus')
 }
 updateClock()
 $('#enroute [data-act="newsBack"]')?.focus({preventScroll:true})
 old.timer=setTimeout(()=>{if(mapPeek===old)finishPeek(true)},6200)
}
function finishPeek(back){
 if(!mapPeek)return
 const old=mapPeek
 mapPeek=null
 clearTimeout(old.timer)
 old.highlight?.classList.remove('news-focus')
 if(old.state!==s||root.open)return
 $('#enroute').replaceChildren()
 updateClock()
 if(!back){markMap();return}
 Valley.restore(old.frame)
 historyStack=old.history;view=old.view;focusReturn=old.focus
 render()
 panel.querySelector('.content').scrollTop=old.scroll
 if(old.action)restoreControl(old.action)
}
for(const event of ['pointerdown','wheel'])$('#camera').addEventListener(event,()=>finishPeek(false),{passive:true})

function waitSummary(q,compact=false){
 if(!q)return ''
 const rows=q.finish.slice(0,3).map(safe)
 if(q.finish.length>3)rows.push('еще '+(q.finish.length-3))
 const changes=[rows.length?'Будет готово к этому часу. '+rows.join(', ')+'.':'',q.remaining?'Останется в работе '+q.remaining+'.':'',
  !compact&&q.made?'Помощники поставят на линию '+plural(q.made)+'.':'',q.cash!==s.cash?'На счету будет '+rub(q.cash)+'.':''].filter(Boolean)
 const show=q.missedShow?note('После перевода часов сегодняшнюю поставку на фестиваль уже не засчитают. Груз нужен до '+formatTime(q.missedShow)+'. Штрафа нет.','warn'):''
 const club=q.missedClub?note('После ожидания уже не успеть к открытию. Для отметки привезите заказ до 12:00.','warn'):''
 return (changes.length?small(changes.join(' ')):'')+show+club+q.risk.map(a=>{
  const first=a.first&&s.orders.find(o=>o.id===a.first.id)
  const pay=a.payment
  const income=pay?' Первый платеж за эти заказы '+rub(pay.value)+(pay.at>=s.day*840?' в день '+(Math.floor(pay.at/840)+1):' к '+formatTime(pay.at))+'.':''
  const help=a.recoverable&&first?' В '+formatTime(a.first.at)+' сначала '+(a.first.type==='make'?'выпустите':'отправьте')+' "'+pr(first.p).name+'" для магазина "'+stores(first.store).name+'".':
   a.code==='raw'?' Проверьте поставки молока до перевода часов.':a.code==='cash'?' Отложите траты или пополните кассу.':' Проверьте заказ до перевода часов.'
  return note(stores(a.store).name+'. '+safe(a.why).replace(/\.$/,'')+'.'+help+income+' За срыв удержат '+rub(a.fine)+'.','warn')
 }).join('')+(q.sequence?.length?details('Как успеть после перевода часов',...q.sequence.map(x=>{
  const action=x.type==='make'?'Выпустите '+plural(x.qty)+(x.select?' с проверкой':''):
   'Отправьте '+plural(x.qty)+'. '+({own:'Свой фургон',hire:'Наемная машина',pool:'Сборный рейс'})[x.mode]+'. Маршрут "'+D.paths[x.route][0]+'"'
  return '<div class="schedule-step"><b><time>'+formatTime(x.at)+'</time> '+stores(x.store).name+'</b>'+small(pr(x.p).name+'. '+action+'. Расход '+rub(x.fee)+'. '+(x.type==='make'?'Готовность':'Прибытие')+' в '+formatTime(x.end)+'.')+'</div>'
 }),small('Этот порядок учитывает текущие запасы и деньги. Если измените заказы или расходы, проверьте прогноз заново.')):'')
}
