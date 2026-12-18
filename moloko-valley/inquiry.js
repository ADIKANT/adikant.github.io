// Stable lesson identifiers. Use only keyed draws, never a simulation stream.
// The first option is the answer in the catalogue, never a fixed screen position.
function DairyInquiry(D){
 'use strict'
 const cases=[
  ['tank','В баке 59 л. На ящик нужно 20 л. Заказали три ящика. Что можно выпустить сейчас?',
   ['Два ящика, до третьего не хватает 1 л','Три ящика, останется 1 л','Два ящика, до третьего не хватает 19 л'],
   'Сравните содержимое бака с расходом на весь заказ.','На три нужно 60 л. Два заберут 40 л, останется 19 л.'],
  ['filling','Две порции из одной основы. Только во вторую добавили ягодный наполнитель. Что можно проверить такой дегустацией?',
   ['Как наполнитель меняет вкус','Как влияет другая закваска','Как влияет жирность основы'],
   'Найдите единственное различие между порциями.','Основа и закваска одни и те же. Менялся только наполнитель.'],
  ['line','В цехе три свободных места. Есть 40 л, на ящик нужно 10 л. Сколько ящиков можно выпустить сейчас?',
   ['Три, ограничивает линия','Четыре, ограничивает молоко','Два, останется 10 л'],
   'Посчитайте отдельно запас молока и места на линии.','Молока хватило бы на четыре. После трех ящиков останется 10 л, а мест уже нет.'],
  ['promise','В баке 66 л. Магазину обещали 20 л молока и два ящика десерта по 24 л. Сколько литров не хватает на весь заказ?',
   ['2 л','Молока хватает','22 л'],
   'Сначала отложите 20 л для магазина.','Останется 46 л, а на два десерта нужно 48 л. Не хватает 2 л.'],
  ['cream','У двух партий качество 93. У первой жирность 4,3%, у второй 4,5%. В игре от 4,4% добавляем 5 баллов. Какая пройдет порог 95?',
   ['Только вторая','Только первая','Обе партии'],
   'Проверьте жирность каждой партии отдельно.','У первой останется 93, у второй получится 98. Верхняя граница оценки в игре равна 100.'],
  ['pickup','Сейчас 21:35. Самовывоз занимает 21 минуту. Для нового ящика до выезда потребуется еще 10 минут. Что успеет к 22:00?',
   ['Только готовый ящик','Оба варианта','Оба опоздают'],
   'До закрытия 25 минут.','Готовый заберут в 21:56. Для нового нужна 31 минута.'],
  ['reserve','В баке 47 л. Для сметаны нужно 27 л, на другой заказ еще 20 л. Что произойдет, если потратить 7 л на опыт?',
   ['Для заказов не хватит 7 л','После заказов останется 7 л','Хватит ровно на оба заказа'],
   'Сложите расходы двух заказов.','Все 47 л уже нужны для заказов. Опыт оставит в баке 40 л.'],
  ['fair','У обычного ящика 93 балла. Магазин согласен его купить. Ярмарке нужно 95, она доплатит 100 ₽. Проверка поднимет оценку до 100 за 125 ₽. Где прибыль выше при равной дороге и без аренды?',
   ['В магазине на 25 ₽','На ярмарке на 25 ₽','На ярмарке на 100 ₽'],
   'Сравните доплату и стоимость проверки.','Проверка обойдется на 25 ₽ дороже всей доплаты.'],
  ['cool','По карточке закваску вносят в остывшую основу. В журнале записали нагрев, закваску и охлаждение. Что нужно изменить?',
   ['Остудить основу перед закваской','Нагреть еще раз после закваски','Внести закваску до нагрева'],
   'Вспомните, какой должна быть основа к моменту смешивания.','Сначала готовят топленое молоко, потом остужают и добавляют закваску.'],
  ['whey','После выпуска творога осталось 23 л молока. В игре на ящик напитка списывают 12 л. Сколько ящиков сделаем и сколько молока останется без закупки?',
   ['Один ящик, останется 11 л','Два ящика, останется 1 л','Один ящик, останется 12 л'],
   'Здесь запас сыворотки отдельно не ведется.','На два ящика ушло бы 24 л. Для второго не хватает литра.'],
  ['split','Оба йогурта расходуют по 15 л. Есть 45 л, уже обещали два клубничных ящика. Сколько еще ящиков с персиком можно пообещать при свободной линии?',
   ['Один ящик','Два ящика','Три ящика'],
   'Вычтите уже обещанные ящики.','На клубничный вкус уйдет 30 л. Остается 15 л на один персиковый.'],
  ['cash','За два ящика сеть даст 8 400 ₽ через два дня, кафе даст 8 000 ₽ сразу. После расходов на рейс в кассе 300 ₽, сегодня нужен корм за 600 ₽. Как обойтись без займа и других продаж?',
   ['Выбрать кафе','Выбрать сеть','Оба варианта подходят'],
   'Проверьте, когда пополнят кассу.','Сеть заплатит больше, но к покупке корма не хватит 300 ₽. Кафе заплатит сегодня.']
 ]
 const problemIds=['margin','distance','grade','storage','limit','cost','quality','life']
 const attempts=(s,p)=>s.practice?.visits?.[p]||0
 const draw=(s,p,salt)=>D.roll(s.seed,s.day,p,salt,attempts(s,p),16137)
 const exercises=['volume','offer','queue','journey','pack','shelf']
 function exercise(s,p){
  const pool=exercises.filter(id=>!s.practice?.recent?.includes(id))
  return pool[Math.floor(draw(s,p,30)*pool.length)]
 }
 function situation(s,p){
  const [id,prompt,choices,hint,explain]=cases[p],n=attempts(s,p)
  // One carefully controlled comparison, independent of the fruit
  // shown on the label. The matching pair changes between farms.
  if(!n&&id==='filling'&&D.difficulty(s,'questions')==='hard'){
   const cups=['А','Б','В'],pairs=[[0,1],[0,2],[1,2]],odd=Math.floor(draw(s,p,59)*3)
   const sugar=draw(s,p,60)<.5
   const amounts=cups.map((_,i)=>i===odd?[10,5]:i===(odd+1)%3?[5,2]:sugar?[5,5]:[10,2])
   const rows=cups.map((name,i)=>name+' содержит '+amounts[i][0]+' г ягод и '+amounts[i][1]+' г сахара.')
   const name=([i,j])=>cups[i]+' и '+cups[j]
   const match=pairs.find(pair=>!pair.includes(odd))
   const caption='Основа трех проб одинаковая.'
   const ask='Какие две пробы покажут влияние только '+(sugar?'сахара':'количества клубники')+' на вкус?'
   return {id,prompt:[caption,...rows,ask].join(' '),comparison:{caption,ask,rows:cups.map((name,i)=>[name,...amounts[i]])},
    choices:[name(match),...pairs.filter(x=>x!==match).map(name)],
    hint:'Найдите пару, в которой меняется только один ингредиент.',
    explain:sugar?'В обеих пробах по 5 г ягод, а сахара 2 и 5 г.':'В обеих пробах по 2 г сахара, а ягод 5 и 10 г.'}
  }
  if(!n)return {id,prompt,choices,hint,explain}
  const kind=exercise(s,p),hard=D.difficulty(s,'questions')==='hard'
  // Further visits change the actual constraint, not just the fruit label.
  const t=D.products[p],qty=2+Math.floor(draw(s,p,31)*4),extra=Math.floor(draw(s,p,32)*(t.raw-1))+1
  const other=D.products[p?0:5],reserved=other.raw*(1+Math.floor(draw(s,p,33)*3))
  const missed=t.raw-extra
  if(kind==='volume')return {id:'volume-'+id,prompt:'На ящик нужно '+t.raw+' л. В танке '+(t.raw*qty+reserved-extra)+' л. Другому магазину оставьте '+reserved+' л. Сколько литров не хватает на '+qty+' ящ.?',
   choices:[extra+' л',([extra,reserved+extra].includes(missed)?extra+2:missed)+' л',(reserved+extra)+' л'],
   hint:'Сначала вычтите резерв.',explain:'Свободно '+(t.raw*qty-extra)+' л. Для этой партии нужно '+(t.raw*qty)+' л.'}
  if(kind==='queue'){
   const wait=7+Math.floor(draw(s,p,37)*16),work=12+4*qty,van=10,free=hard?Math.floor(draw(s,p,38)*5)+1:0
   const end=wait+work+van+free
   return {id:'queue-'+id,prompt:'Сейчас 17:00. Линия занята еще '+wait+' мин. '+(free?'После этого ее промоют за '+free+' мин. ':'')+'Розлив займет '+work+' мин., до склада еще 10 мин. Когда можно забрать ящики со склада?',
    choices:[end,end-van,end-wait-van].map(v=>(17+Math.floor(v/60))+':'+String(v%60).padStart(2,'0')),
    hint:'Забрать ящики можно только после прибытия на склад.',
    explain:'До розлива пройдет '+(wait+free)+' мин., затем '+work+' мин. на линии и еще 10 мин. в пути.'}
  }
  if(kind==='journey'){
   const price=200+Math.floor(draw(s,p,38)*5)*50,second=price+100
   const room=30+Math.floor(draw(s,p,39)*20),diff=draw(s,p,40)<.5?5:-5
   const trip=room+diff,load=hard?7:0
   return {id:'journey-'+id,prompt:'До закрытия '+room+' мин. '+(load?'Погрузка займет 7 мин. ':'')+'По грунтовке ехать '+(trip-load)+' мин. за '+price+' ₽, по шоссе 20 мин. за '+second+' ₽. Как отправить заказ вовремя и дешевле?',
    choices:[diff>0?'По шоссе':'По грунтовке',diff>0?'По грунтовке':'По шоссе','Сегодня уже не успеть'],
    hint:'Сначала сравните время в пути с оставшимся временем, затем цену.',
    explain:'По грунтовке понадобится '+trip+' мин., по шоссе '+(20+load)+' мин. '+(diff>0?'Первый рейс опоздает.':'Оба рейса успеют. По грунтовке дешевле на 100 ₽.')}
  }
  if(kind==='pack'){
   const own=qty-1,credit=30+5*Math.floor(draw(s,p,38)*7),fee=195+5*Math.floor(draw(s,p,39)*6)
   const add=hard?25:0,total=(fee+add)*qty
   return {id:'pack-'+id,prompt:'Розлив стоит '+fee+' ₽ за ящик. Своя упаковка снижает плату на '+credit+' ₽ за ящик. Ее хватит на '+own+' ящ. '+(add?'За проверку каждого ящика доплатим 25 ₽. ':'')+'Сколько заплатим цеху за '+qty+' ящ.?',
    choices:[total-credit*own,total-credit*qty,total].map(n=>n+' ₽'),hint:'Вычтите скидку только за свою упаковку.',
    explain:'До скидки заплатили бы '+total+' ₽. Упаковка сэкономит '+credit*own+' ₽.'}
  }
  if(kind==='shelf'){
   const normal=3+Math.floor(draw(s,p,40)*3),extra=draw(s,p,39)<.5?1:0,keep=hard?2:1
   return {id:'shelf-'+id,prompt:'До конца срока у обычного ящика '+normal+' дн., у дорогого на день больше. Дорога займет '+keep+' дн. Магазину нужно не меньше '+(normal+extra-keep)+' дн. после приемки. Какой ящик выгоднее при той же цене продажи?',
    choices:[extra?'Дорогой':'Обычный',extra?'Обычный':'Дорогой','Ни один не подойдет'],
    hint:'Вычтите дорогу из обоих сроков.',explain:'После доставки останется '+(normal-keep)+' и '+(normal+1-keep)+' дн. '+(extra?'Обычный не пройдет проверку.':'Оба подходят. У обычного себестоимость ниже.')}
  }
  const plus=25+Math.floor(draw(s,p,34)*5)*25,loss=draw(s,p,35)<.5,fee=qty*125,offer=fee+(loss?-plus:plus)
  return {id:'offer-'+id,prompt:'Дополнительная проверка стоит 125 ₽ за ящик. За всю партию из '+qty+' ящ. покупатель добавит '+offer+' ₽. Как изменится прибыль?',
   choices:[(loss?'Снизится':'Вырастет')+' на '+plus+' ₽',(loss?'Вырастет':'Снизится')+' на '+plus+' ₽','Останется прежней'],
   hint:'Доплата указана за всю партию.',explain:'Расходы вырастут на '+fee+' ₽. Сравните их с доплатой '+offer+' ₽.'}
 }
 // A completed workshop, not opening its pages, advances both decks.
 const orders=[[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]
 function stepIndex(s,p){
  const pool=[0,1,2,3,4].filter(i=>i!==s.practice?.step)
  return pool[Math.floor(draw(s,p,7)*pool.length)]
 }
 function stepOrder(s,p){return [...orders[stepIndex(s,p)]]}
 function answerOrder(s,p){
  const order=[0,1,2].map(i=>({i,n:D.roll(s.seed,s.day,p,0,i,attempts(s,p),4092)}))
   .sort((a,b)=>a.n-b.n).map(x=>x.i)
  const last=s.practice?.places,at=order.indexOf(0)
  if(last?.length===2&&last.every(i=>i===at)){
   const other=(at+1+Number(draw(s,p,18)<.5))%3
   order[at]=order[other];order[other]=0
  }
  return order
 }
 function problem(s,p,track,samples){
  const [a,b]=samples,hard=D.difficulty(s,'questions')==='hard',simple=D.difficulty(s,'questions')==='easy'
  const options=[],recent=s.practice?.topics||[],diff=b.cost-a.cost
  const keys=s.practice?.keys||[]
  const streak=fn=>keys.length===3&&keys.every(k=>fn(k)===fn(keys[0]))
  function add(aim,expected,brief,reason){
   options.push({aim,expected,brief,reason})
  }
  if(simple){
   if(diff)add('cost',Number(diff<0),'Какой ящик обойдется дешевле?','Обычный ящик стоит '+a.cost+' ₽, отборный стоит '+b.cost+' ₽.')
   if(b.quality!==a.quality)add('quality',Number(b.quality>a.quality),'У какого образца выше оценка?','У обычного образца '+a.quality+' из 100, у отборного '+b.quality+' из 100.')
   if(b.life!==a.life)add('life',Number(b.life>a.life),'Какой образец дольше сохранит свежесть?','Обычный хранится '+a.life+' дн., отборный хранится '+b.life+' дн.')
  }else{
   const strict=streak(k=>k>>1)?!(keys[0]>>1):draw(s,p,41+track)<.5
   const count=hard?3+Math.floor(draw(s,p,46)*4):2+Math.floor(draw(s,p,46)*3)
   const fee=diff*count
   if(fee>0){
    const extra=Math.min(fee,50+Math.floor(draw(s,p,47)*4)*50),bonus=fee+(strict?extra:-extra)
    add('margin',Number(bonus>fee),'Магазин заберет '+count+' ящ. сегодня. За всю отборную партию он доплатит '+bonus+' ₽. Какой вариант принесет больше прибыли при одинаковой доставке?',
     'Проверка стоит '+diff+' ₽ за ящик, всего '+fee+' ₽. Покупатель доплатит '+bonus+' ₽. '+(bonus>fee?'Отборная':'Обычная')+' партия принесет на '+extra+' ₽ больше.')
   }
   const ride=Math.min(a.life-1,hard?2:1),minimum=(strict?b.life:a.life)-ride
   if(diff>0&&b.life>a.life){
    add('distance',Number(b.life-ride>=minimum&&a.life-ride<minimum),'В пути вычтем '+ride+' дн. из срока. Лавке нужно еще хотя бы '+minimum+' дн. после доставки. Какой подходящий вариант дешевле?',
     'У обычного останется '+(a.life-ride)+' дн., у отборного '+(b.life-ride)+' дн. Лавка просила минимум '+minimum+'.')
    const cooling=diff+(strict?15:-15)
    if(cooling>0)add('storage',Number(a.cost+cooling>b.cost),'Для обычного ящика нужен холодный склад за '+cooling+' ₽. Отборный хранится дольше и обойдется без склада. Что дешевле с учетом хранения?',
     'Обычный с хранением стоит '+(a.cost+cooling)+' ₽, отборный стоит '+b.cost+' ₽.')
   }
   if(diff>0&&b.quality>a.quality){
    const goal=strict?b.quality:a.quality
    add('grade',Number(a.quality<goal),'Кафе примет качество от '+goal+' баллов. Срока достаточно у обоих. Какой подходящий вариант дешевле?',
     'У обычного '+a.quality+' из 100, у отборного '+b.quality+'. Нужно от '+goal+'. За проверку нужно доплатить '+diff+' ₽.')
   }else if(diff>0){
    const paid=strict?diff+40:Math.max(0,diff-40)
    add('limit',Number(paid>diff),'Оценки равны. За лишние сутки хранения магазин добавит '+paid+' ₽ за ящик. Что выгоднее?',
     'Качество у обоих '+a.quality+'. Дополнительный день стоит '+diff+' ₽. Доплата '+paid+' ₽.')
   }
  }
  if(!options.length)add('life',Number(b.life>a.life),'Какой ящик хранится дольше?','У обычного '+a.life+' дн., у отборного '+b.life+' дн.')
  let pool=options
  for(const id of [...recent].reverse()){
   const next=pool.filter(x=>x.aim!==id)
   if(next.length)pool=next
  }
  const pick=pool[Math.floor(draw(s,p,52+track)*pool.length)]
  const first=streak(k=>k&1)?pick.expected^(1-(keys[0]&1)):Number(draw(s,p,48+track)>=.5)
  const order=[first,1-first]
  return {...pick,order,eligible:options.map(x=>x.aim)}
 }
 const memory=s=>(s.practice??={visits:Array(D.products.length).fill(0),topics:[],tastes:[]})
 function finishLesson(s,p,aim,q){
  if(!Number.isInteger(p)||!D.products[p]||!problemIds.includes(aim))return false
  const m=memory(s)
  if(m.visits[p]&&D.adult(s)&&D.difficulty(s,'questions')!=='easy'){
   m.recent=(m.recent||[]).slice(-2).concat(exercise(s,p))
  }
  if(q&&[0,1].includes(q.expected))m.keys=(m.keys||[]).slice(-2).concat(2*q.expected+q.order.indexOf(q.expected))
  m.places=(m.places||[]).slice(-1).concat(answerOrder(s,p).indexOf(0))
  m.step=stepIndex(s,p)
  m.visits[p]=Math.min(9999999,m.visits[p]+1)
  m.topics=m.topics.slice(-1).concat(aim)
  return true
 }
 function finishTasting(s,id){
  if(!Number.isInteger(id)||id<0||id>14)return false
  const m=memory(s)
  m.tastes=m.tastes.slice(-3).concat(id)
  return true
 }
 function studyResult(s,p,track,score=0){
  const a=D.project(s,p,track)
  if(!a||a.days===undefined||!D.validScore(score))return null
  const duration=Math.max(1,a.days-Number(score>=75))
  return {...a,duration,ready:s.day+duration,saved:a.days-duration,interest:track<0?(score>=70?15:3):0,after:D.raw(s)-a.litres,left:s.cash-a.fee}
 }
 return {situation,problem,stepOrder,answerOrder,problemIds,exercises,finishLesson,finishTasting,studyResult,attempts}
}
if(typeof module!=='undefined')module.exports=DairyInquiry
