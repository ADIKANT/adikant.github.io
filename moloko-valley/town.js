// Retailers, weekly orders and the cup share one set of settled deliveries.
function customerDoor(){
 const n=D.shops.filter(b=>D.client(s,b.id).trust>=55).length
 return line('journal','Наши покупатели',n?'Партнеры · '+n+' из 6':'Доверие, повторные заказы и сроки оплаты','buyers',flag(D.sealCount(s)+' / 6'))
}
function customerSlip(o){
 const a=D.relation(s,o.store),terms=[]
 if(o.regular)terms.push('Постоянный покупатель платит на '+D.regularBonus+'% больше базовой цены магазина.')
 if(o.full)terms.push('Остаток на полке −'+o.full+'%')
 if(o.pressure)terms.push('Цены соседей −'+o.pressure+'%')
 if(o.move!==undefined&&o.move+o.full+o.pressure)terms.push('За доверие +'+(o.move+o.full+o.pressure)+'%')
 return details(a.name+' · доверие '+a.trust+' / 100',track(a.trust),
  small(terms.join(' · ')||'Сумма согласована на весь срок заявки.'),
  small(D.payment(o)?'Оплата через '+days(D.payment(o))+' после доставки.':'Платит при получении.'),
  link('buyers:'+o.store,'История магазина'))
}
function buyers({storeId}){
 const sorted=D.shops.map(b=>D.client(s,b.id))
 const id=storeId??sorted.findIndex(x=>x.last===Math.max(...sorted.map(y=>y.last)))
 const b=stores(id),a=D.relation(s,id),pending=s.orders.filter(o=>o.store===id)
 const badge=D.shops.map(t=>{
  const v=D.relation(s,t.id)
  return btn('shopSelect:'+t.id,(v.seals?'<i>'+img('trophy','')+'</i>':'')+'<b>'+t.name+'</b>'+small(v.trust?'Доверие '+v.trust:'Знакомство')+track(v.trust),'partner '+(v.seals?'signed ':'')+(id===t.id?'selected':''))
 }).join('')
 const stock=a.stock.map((n,p)=>({n,p})).filter(o=>o.n)
 return sheet('Наши покупатели','journal',
  row('<b>Знаки магазинов</b>',flag(D.sealCount(s)+' из 6'))+
  '<div class="partners">'+badge+'</div>'+
  card(row('<h2>'+b.name+'</h2>',flag(a.name)),
   small(b.about+' '+(a.lag?'Оплата через '+days(a.lag)+' после доставки.':'Платит сразу.')),
   metrics(['Доставили',plural(a.delivered)],['Последняя оценка',a.grade||'—'],['Срывы',a.lost]),
   (a.seals?count('Витрины без пропусков',a.seals):''),
   small((a.level===2?'К цене +5%. Срок оплаты сокращен на день, если была отсрочка.':a.level?'К цене +2%. До партнерства еще '+(55-a.trust)+' доверия.':'До надбавки 2% еще '+(20-a.trust)+' доверия.')+(D.active(s)?'':' Новые цены действуют с начала конкуренции.')),
   stock.length?details('Еще на полке',...stock.map(o=>count(pr(o.p).name,plural(o.n))),small('Чем больше непроданных ящиков, тем меньше магазин заплатит за следующий привоз такого же продукта.')):'')+
  pending.map(formatOrder).join('')+
  details('Как укрепить отношения',small('Привозите вовремя. Первый рейс дня дает +4 доверия, остальные по +1. За качество от 95 еще +2, за дегустацию +4, за витрину +3. Срыв обязательства отнимает 14. После недели без поставок доверие снижается по одному пункту в день.'),
  small('Когда начнется кубок, выполните три поставки на витрину одного магазина и получите его знак. Набор магазинов меняется каждую неделю.')),
  btn('orders','Заказы')+(s.league?mainBtn('showcase','К витринам'):mainBtn('close','Карта')))
}
function displayDoor(){
 const w=D.currentShelf(s),l=s.league
 if(!l)return ''
 const t=w?w.won?w.sealed?'Знак получен':w.lost.length?'Пропуски · '+w.lost.length:'Доставлено · '+w.done.length+' из 3':'Витрина у «'+D.rivals[w.foe].name+'»':l.until-s.day>=2?'Предложения до дня '+(l.until-2):'Следующие торги в день '+(l.until+1)
 return line('p'+l.p,'Витрина недели',pr(l.p).name+' · '+t,'showcase',flag(w?'Итоги':'Условия','yellow'))
}
function windowArt(p,qty=1,finished=false){
 const count=Math.max(1,Math.min(8,qty))
 return strip('shop','<div class="in-shop '+(finished?'filled':'')+'"><div class="canopy"></div><div class="stock-row">'+
  Array.from({length:count},(_,i)=>'<span style="--i:'+i+'">'+img('p'+p,'')+'</span>').join('')+
  '</div><div class="board">'+safe(pr(p).brand)+'</div></div>')
}
function showcaseResult(w){
 const pending=s.orders.find(o=>o.shelf===w.week)
 const a=w.dates.map((d,i)=>{
  const yes=w.done.includes(d),lost=w.lost.includes(d),moving=s.jobs.some(j=>j.order?.shelf===w.week&&j.order.stop===d)
  return '<div class="day-ticket '+(yes?'yes':lost?'lost':'')+'">'+small('День '+d)+'<b>'+(yes?'Готово':lost?'Пропуск':moving?'В пути':s.day===d?'Сегодня':plural(w.q))+'</b>'+(yes?icon('check'):img('p'+w.p,''))+'</div>'
 }).join('')
 const name=stores(w.store).name
 const rival=D.rivals[w.foe].name
 return sheet(w.sealed?'Знак магазина!':w.won?'Витрина ваша!':'Итоги конкурса',w.sealed?'trophy':'market',
  windowArt(w.p,w.q,w.sealed)+row('<h2>'+name+'</h2>',flag(pr(w.p).name))+
  (w.won?'<div class="delivery-tickets">'+a+'</div>'+small(plural(w.q)+' по '+rub(w.unit)+' · качество от '+w.standard+' · '+(w.lag?'оплата через '+days(w.lag):'платят сразу'))+
   (w.sealed?hero('trophy','Все три привоза','Знак магазина в альбоме',small('+90 опыта. Доверие покупателя и спрос на продукт выросли.')):
    w.lost.length?note('Знак в этот раз не получить. Следующие привозы все еще принесут выручку и очки кубка.','warn'):
    tip('Все три поставки идут в кубок. Доставьте их без пропусков и получите знак магазина.')):
   note('Предложение фермы «'+rival+'» оказалось сильнее. За оформление ничего не списали. Новый конкурс в день '+(s.league.until+1)+'.'))+
  card(count('Ваша заявка',w.score+' б.'),count('«'+rival+'»',w.theirs+' б.'),w.won?count('За оформление',rub(w.fee)):'' )+
  (pending?formatOrder(pending):'')+link('buyers:'+w.store,'Знаки магазинов'),
  btn('cup','Кубок')+mainBtn(pending?'order:'+pending.id:'orders',pending?'Открыть заказ':'К заказам'))
}
function showcase({storeId,tier=0,pitch=1,confirmShelf=false}){
 const w=D.currentShelf(s)
 if(w)return showcaseResult(w)
 if(!s.league)return cup()
 const options=D.shelfStores(s),id=storeId??options[0],r=D.shelfBid(s,id,tier,pitch),b=stores(id)
 const {p,q,unit,standard,fee,dates,foe,score,theirs,why}=r
 const value=unit*q*3,change=D.pitches[pitch]
 const info='По '+plural(q)+' · качество от '+standard
 const terms=card(count('За каждый ящик',rub(unit)),count('Выручка за три привоза',rub(value)),
  count('Оформление при победе','−'+rub(fee)),small((r.lag?'Оплата через '+days(r.lag)+' после доставки. ':'Платят сразу. ')+'Розлив и доставка за ваш счет.'))
 const contest=card(person(foe+4,'«'+D.rivals[foe].name+'»','Соперник может изменить ставку на 3 балла.',flag(theirs+' б.')),
  row('<b>Ваша заявка</b>',flag(score+' б.',score<theirs?'yellow':'')),
  '<div class="tender-track"><i style="width:'+Math.min(100,score/1.2)+'%"></i><b style="left:'+theirs/1.2+'%"></b></div>',
  small(score>=theirs+3?'Запаса достаточно. При равенстве магазин выберет вас.':score<theirs-3?'Баллов не хватает. Снизьте цену или предложите больше товара.':'Заявки близки. Итог зависит от последней ставки соперника.'))
 if(confirmShelf)return sheet('Подать заявку?','journal',
   line('p'+p,b.name,article(p))+
   note('Обещаем три привоза в дни '+dates.join(', ')+'. '+info+'.')+capacityDiary(r)+terms+
   small('При победе магазин сразу выставит первый обязательный заказ. За срыв каждого привоза удержат '+rub(D.penalty(r))+' и снизят доверие и репутацию. При проигрыше деньги останутся у вас.')+
   whyNote(why),btn('shelfBack','Изменить')+mainBtn('confirmShelf','Подать заявку',!!why),cashCaption())
 return sheet('Витрина недели','market',
  (s.league.until-s.day>=2?whyNote(why):'')+windowArt(p,q)+row('<h2>'+pr(p).name+'</h2>',flag('Кубок · до дня '+s.league.until))+
  (s.league.until-s.day<2?note('Торги на этой неделе завершились. Следующая витрина откроется в день '+(s.league.until+1)+'.'):
  tabs(options.map(i=>['shelfSelect:'+i,stores(i).name]),'shelfSelect:'+id)+
  small(b.about+' За витрину соревнуются раз в неделю. Победитель получает три заказа.')+
  '<div class="tier-groups">'+D.shelfLevels.map((a,i)=>btn('shelfTier:'+i,'<b>'+plural(a.q)+'</b>'+small('от '+Math.max(b.standard,a.grade)),'tier '+(tier===i?'chosen':''))).join('')+'</div>'+
  small('Объем и минимальное качество каждого привоза')+
  tabs(D.pitches.map((k,i)=>['shelfPitch:'+i,k===0?'Базовая цена':plusPct(k/100)]),'shelfPitch:'+pitch)+
  contest+terms+small('Три привоза в дни '+dates.join(', ')+'. За все три получите знак магазина. Заявку можно подать один раз за неделю.'))+
  link('buyers:'+id,'Условия магазина и альбом'),
  btn('cup','Кубок')+(s.league.until-s.day<2?mainBtn('orders','Заказы'):mainBtn('askShelf','Проверить условия',!!why)),cashCaption())
}

function lastCup(){
 const l=s.league,y=l?.recent[0]
 if(!y||s.day!==l.start)return ''
 return card(row('<b>'+pr(y.p).name+' · итоги недели</b>',link('weekResult:0','Все места')),podium(y))
}
function standingsPlot(){
 const a=D.salesPace(s),l=s.league
 if(!a||a.leader<1)return ''
 const rival=D.rivals[a.leader-1]
 const x=i=>Math.round(10+i*340/7),h=Math.max(1,...a.now),y=v=>Math.round(91-v/h*83)
 function trace(id,color){
  const pts=a.points.slice(0,-1).map((r,i)=>[x(i),y(r[id])])
  const projection=[x(a.points.length-1),y(a.now[id])]
  const dots=pts.map(([u,v])=>`<circle cx="${u}" cy="${v}" r="3" fill="#fffef7" stroke="${color}" stroke-width="2"/>`).join('')
  return `<polyline fill="none" points="${pts.join(' ')}" stroke="${color}" stroke-width="3" stroke-linejoin="round"/><polyline fill="none" points="${pts.at(-1)} ${projection}" stroke="${color}" stroke-width="2.8" stroke-dasharray="4 4"/>${dots}<circle cx="${projection[0]}" cy="${projection[1]}" r="4" fill="${color}"/>`
 }
 return card(row('<b>К вечеру</b>',flag(a.medal?'До медали · '+a.medal:'В тройке','yellow')),
  row('<span class="your-line">Вы · '+a.now[0]+'</span>','<b style="color:'+rival.color+'">'+rival.name+' · '+a.now[a.leader]+'</b>'),
  `<svg class="points-chart" viewBox="0 0 360 96" role="img" aria-label="Продажи в ящиках, ваша ферма и сильнейший соперник">${Array.from({length:8},(_,i)=>`<path d="M${x(i)} 0v92" stroke="#d5e3ce"/>`).join('')}${trace(a.leader,rival.color)}${trace(0,'#087144')}</svg>`,
  row(small('День '+l.start),small('День '+l.until)),
  small('Пунктиром показан прогноз после торгов соседей. '+(a.coming?'Уже едет · '+plural(a.coming)+'. ':'')+
   (a.need?'Чтобы выйти вперед, продайте еще '+plural(a.need)+'.':'Пока вы лидируете.')))
}
function leagueMorningCard(){
 const l=s.league
 if(!l)return ''
 if(l.start===s.day)return lastCup()+cupLink(true)+displayDoor()
 const w=D.currentShelf(s)
 if(w?.won&&w.dates.includes(s.day))return line('truck','Сегодня привоз на витрину',stores(w.store).name+' · '+plural(w.q)+' · '+pr(w.p).name,'showcase',flag('Заказ','yellow'))
 if(l.until===s.day||s.day===l.start+3)return cupLink()
 return ''
}

function cherry(){
 return sheet('Испытание «Реванш»','trophy',windowArt(0,4)+
  '<h2>«Черемуха» · день 22</h2>'+
  metrics(['Коровы',5],['Рецепты',4],['В кассе',rub(92948)])+
  tip('В прошлом кубке до бронзы не хватило четырех ящиков. Началась неделя молока. Попробуем попасть в тройку?')+
  card('<b>Что поможет</b>',small('Заготовьте сено и выберите приоритет «Кубок» в плане смены. Подайте заявку на витрину и сравните цены на опте. Дополнительная цель — получить знак магазина за три привоза.'))+
  small('Сохранение сделано во время прохождения. Выберите свободное место или подтвердите замену. После дня 28 можно играть дальше.'),
  btn('back','Назад')+mainBtn('loadCherry','Выбрать место'))
}
function revengeDoor(){
 const x=s.replay
 if(!x)return ''
 if(s.day<=28)return line('trophy','Реванш · до дня 28','Цель — медаль за продажи молока','cup',flag('В лигу','yellow'))
 return card(row('<b>«Реванш» · '+(x.rank&&x.rank<=3?'цель достигнута':'итоги')+'</b>',flag(x.rank?x.rank+' место':'Без продаж','yellow')),
  small('Продано за неделю · '+plural(x.count)+'. '+(x.seal?'Вы получили знак магазина.':'Знак магазина можно получить в следующем конкурсе.')))
}

function podium(y,full=false){
 const result=y.sold.map((n,id)=>({id,n,rank:n?1+y.sold.filter(q=>q>n).length:0})).sort((a,b)=>b.n-a.n||a.id-b.id)
 const name=i=>safe(i?D.rivals[i-1].name:s.name)
 const win=y.rank&&y.rank<=3
 const best=result.slice(0,3)
 const faces=[1,0,2].map(slot=>{
  const {id,rank,n}=best[slot],level=rank||3
  if(!n)return '<div></div>'
  return `<div class="place step-${level}" style="--step:${level};--i:${slot}">${id?cameo(id+3):pictureCow(D.showCandidate(s),'happy','cup-star')}<div><b>${rank}</b><strong>${name(id)}</strong><span>${n} ящ.</span></div></div>`
 }).join('')
 const petals=win&&!reduced()?Array.from({length:23},(_,i)=>`<i style="--i:${i};left:${((i*67)%97)+1}%;background:${['#136d46','#fff4b1','#fe8c32','#41b5e8','#ffde55'][i%5]}"></i>`).join(''):''
 const scene=strip('fair',`<div class="podium">${faces}</div><div class="ribbon-shower">${petals}</div>`)
 const caption=win?['','Золотая медаль','Серебряная медаль','Бронзовая медаль'][y.rank]+' · +'+[0,100,60,35][y.rank]+' опыта':y.rank?'До бронзы · '+plural(Math.max(1,best[2].n-y.sold[0])):'На этой неделе вы пропустили соревнование.'
 return '<div class="festival">'+scene+'</div>'+row('<b>'+safe(s.name)+' · '+plural(y.sold[0])+'</b>',flag(y.rank?y.rank+' место':'Без продаж',win?'yellow':''))+small(caption)+
  (full?card(...result.map(r=>row('<span>'+(r.rank||'–')+' · '+name(r.id)+'</span>',flag(plural(r.n),r.id?'subtle':'yellow')))):'')
}
function weekResult({index=0}){
 const l=s.league,y=l?.recent[index]
 if(!y)return cup()
 return sheet('Итоги кубка','trophy',
  line('p'+y.p,article(y.p),'Дни '+(y.until-6)+'–'+y.until)+podium(y,true)+(D.adult(s)?nextVictory()+repeatDoor():'')+
  (s.replay&&y.until===28?revengeDoor():'')+
  small('Равные продажи дают одно место. На пьедестале показаны три хозяйства с наибольшими продажами. Опыт начисляется утром.'),
  btn('back','Назад')+mainBtn('cup','Текущая неделя'),'Неделя '+(1+Math.floor((y.until-21)/7)))
}
