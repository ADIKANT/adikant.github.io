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
 const crateCount=n=>n+(n===1?' ящик':n<5?' ящика':' ящиков')
 const exercises=['volume','offer','queue','journey','pack','shelf']
 function exercise(s,p){
  const pool=exercises.filter(id=>!s.practice?.recent?.includes(id))
  return pool[Math.floor(draw(s,p,30)*pool.length)]
 }
 // Conditional first visits. The same stock or two offers lead to
 // different answers when the customer's actual requirement changes.
 function application(s,p,id){
  const k=Math.floor(draw(s,p,81)*3),t=D.products[p],raw=t.raw
  const question=(prompt,answers,right,hint,explain)=>({id,prompt,choices:[answers[right],...answers.filter((_,i)=>i!==right)],hint,explain})
  const option=[1,2,3].map(crateCount)
  if(p===0){
   const keep=[15,35,55][k]
   return question('Из 78 л молока оставьте '+keep+' л на завтра. На ящик нужно 20 л. Цех примет до трех ящиков. Сколько целых ящиков можно разлить сегодня?',option,2-k,
    'Сначала отделите запас. Учтите предел цеха.','Свободно '+(78-keep)+' л. В полные ящики уйдет '+(60-20*k)+' л. Останется еще 3 л.')
  }
  if(p===2){
   const wait=[8,18,28][k]
   return question('До отправки 42 минуты. Кисломолочный напиток разливают по одному ящику за 8 минут. Линия освободится через '+wait+' минут. На складе ждут всю партию за 5 минут до отправки. Молока 40 л, расход 10 л на ящик. Сколько ящиков успеем собрать?',option,2-k,
    'Оставьте пять минут на приемку.','На розлив есть '+(37-wait)+' мин. Хватит на '+crateCount(3-k)+'. Молока хватило бы на четыре.')
  }
  if(p===3){
   const order=[1,2,3][k],need=order*raw+20
   return question('В баке 66 л. Отложите 20 л для лавки. Кафе заказало '+crateCount(order)+' десерта по 24 л. Сколько литров придется докупить на два заказа?',
    ['Хватит запаса','2 л','26 л'],k,'Сосчитайте расход для двух магазинов.','На оба заказа нужно '+need+' л. '+(need<=66?'В баке останется '+(66-need)+' л.':'Не хватает '+(need-66)+' л.'))
  }
  if(p===4){
   const grade=[92,95,99][k]
   return question('Для сливок есть две партии молока. В первой 92 балла и жирность 4,3%, во второй 91 балл и 4,5%. В этой задаче от 4,4% добавьте 5 баллов. Что пройдет порог '+grade+'?',
    ['Обе партии','Только вторая','Ни одна'],k,'Сначала примените надбавку за жирность, потом сравните с порогом.','Первая остается на 92. Вторая получает 91 + 5 = 96. Сравните обе оценки с '+grade+'.')
  }
  if(p===5){
   const left=[20,28,40][k]
   return question('Самовывоз кефира займет 21 минуту. На готовый ящик нужна проверка в 4 минуты. Свежему дополнительно нужны 10 минут до склада. В запасе '+left+' мин. Какой ящик успеют забрать?',
    ['Ни один','Только готовый','Любой из двух'],k,'Прибавьте проверку к каждому варианту.','Готовый приедет через 25 мин., свежий через 35 мин. До закрытия '+left+' мин.')
  }
  if(p===6){
   const reserved=[27,54,81][k],free=102-reserved-20
   return question('Для сметаны оставьте молоко на '+crateCount(k+1)+' по 27 л. В баке 102 л. Еще 20 л нужны на розлив. Сколько опытов по 18 л можно провести без закупки?',
    ['3 опыта','1 опыт','Ни одного'],k,'Не расходуйте запас обоих заказов.','Нужно оставить '+(reserved+20)+' л. '+(free<0?'Даже для заказов не хватает литра.':'Для опытов остается '+free+' л. Делим на 18 и берем только целые опыты.'))
  }
  if(p===7){
   const extra=[110,150,180][k]
   return question('За два ящика творога ярмарка доплатит по '+extra+' ₽. Нужна проверка по 125 ₽ за ящик и еще 50 ₽ за рейс. Магазин возьмет без проверки. Куда выгоднее везти?',
    ['В магазин','Прибыль равна','На ярмарку'],k,'Проверку оплачиваем дважды, рейс один раз.','Доплата за два ящика составит '+(extra*2)+' ₽, проверка и рейс стоят 300 ₽.')
  }
  if(p===8){
   const at=[0,1,2][k],steps=['нагреть молоко','остудить основу','внести закваску']
   const spent=[0,18,26][at]
   return question('На линии ряженки сначала нагревают молоко 18 минут, потом остужают 8 минут. Закваску добавляют после охлаждения. Первая партия началась в 16:00. Что пора начать в '+(at?'16:'+spent:'16:00')+'?',
    ['Нагрев','Охлаждение','Внесение закваски'],at,'Определите момент окончания каждой операции.','В 16:18 нагрев закончен, в 16:26 основа остыла. Сейчас нужно '+steps[at]+'.')
  }
  if(p===9){
   const reserved=[10,22,34][k]
   return question('В игре на ящик сывороточного напитка уходит 12 л из общего бака. На линии есть три места. Из 49 л оставьте '+reserved+' л на завтра. Сколько ящиков сделаем и сколько литров сверх резерва останется?',
    ['3 ящика и 3 л','2 ящика и 3 л','1 ящик и 3 л'],k,'Отделите резерв и разделите остаток на 12.','Свободно '+(49-reserved)+' л. На розлив уйдет '+((3-k)*12)+' л. Останется 3 л сверх резерва.')
  }
  if(p===10){
   const berry=k+1
   return question('На два вкуса йогурта есть 75 л молока и четыре комплекта упаковки. На ящик любого вкуса нужно 15 л и один комплект. Для клубничного уже отложили '+crateCount(berry)+'. Сколько ящиков с персиком можно обещать без новой закупки?',option,2-k,
    'Сравните остаток молока и упаковки.','Молока хватило бы еще на '+crateCount(5-berry)+'. Комплектов осталось '+(4-berry)+'.')
  }
  const due=[800,150,8800][k]
  return question('За вишневый десерт сеть заплатит 8 400 ₽ через два дня, кафе даст 8 000 ₽ сразу. После рейса останется 300 ₽ до оплаты. Сегодня нужно '+due+' ₽ на корм. Как получить больше денег и обойтись без займа и других продаж?',
   ['Выбрать кафе','Выбрать сеть','Потребуется еще один источник денег'],k,'Сравните деньги к моменту покупки корма, затем всю выручку.','Сегодня с заказом сети будет 300 ₽, с кафе 8 300 ₽. Если хватает обоих вариантов, сеть принесет на 400 ₽ больше.')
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
    hint:sugar?'Ищите две пробы, где ягод поровну, а сахара в одной больше.':'Ищите две пробы, где сахара поровну, а ягод в одной больше.',
    explain:sugar?'В обеих пробах по 5 г ягод, а сахара 2 и 5 г.':'В обеих пробах по 2 г сахара, а ягод 5 и 10 г.'}
  }
  if(!n&&D.difficulty(s,'questions')==='hard')return application(s,p,id)
  if(!n)return {id,prompt,choices,hint,explain}
  const kind=exercise(s,p),hard=D.difficulty(s,'questions')==='hard'
  // Further visits change the actual constraint, not just the fruit label.
  const t=D.products[p],qty=2+Math.floor(draw(s,p,31)*4)
  const direction=Math.floor(draw(s,p,63)*3)
  if(kind==='volume'){
   // A wrong calculation misses or doubles one real term. Vary the
   // direction of each error independently of the required volume.
   const total=t.raw*qty,limit=Math.floor(total/4)
   const reserve=1+Math.floor(draw(s,p,33)*limit)
   const second=1+(reserve+Math.floor(draw(s,p,35)*(limit-1)))%limit
   const deficit=limit+1+Math.floor(draw(s,p,32)*(total-2*limit-1))
   const inTank=total-deficit+reserve+(hard?-second:second)
   const shift=draw(s,p,36)<.5?[reserve,second]:[second,reserve]
   const delta=[deficit,deficit+(direction===0?1:-1)*shift[0],deficit+(direction===2?-1:1)*shift[1]]
   const terms=hard?'Для кафе отложите '+reserve+' л. До розлива привезут еще '+second+' л уже оплаченного молока.':
    'Оставьте '+reserve+' л для кафе и '+second+' л для магазина.'
   return {id:'volume-'+id,prompt:'На ящик нужно '+t.raw+' л. В танке '+inTank+' л. '+terms+' Сколько литров нужно докупить, чтобы разлить '+crateCount(qty)+'?',
    choices:delta.map(v=>v+' л'),hint:hard?'Учтите и запас для кафе, и оплаченную поставку.':'Сначала вычтите оба резерва.',
    explain:'Для партии нужно '+total+' л. После учета '+(hard?'резерва и поставки':'двух резервов')+' доступно '+(total-deficit)+' л. Осталось купить '+deficit+' л.'}
  }
  if(kind==='queue'){
   const wait=7+Math.floor(draw(s,p,37)*16),work=12+4*qty,van=10,free=hard?Math.floor(draw(s,p,38)*5)+1:0
   const end=wait+work+van+free
   return {id:'queue-'+id,prompt:'Сейчас 17:00. Линия занята еще '+wait+' мин. '+(free?'После этого ее промоют за '+free+' мин. ':'')+'Розлив займет '+work+' мин., до склада еще 10 мин. Когда можно забрать ящики со склада?',
    choices:[end,end+(direction? -van:van),end+(direction===2?-wait-van:wait+van)].map(v=>(17+Math.floor(v/60))+':'+String(v%60).padStart(2,'0')),
    hint:'Забрать ящики можно только после прибытия на склад.',
    explain:'До розлива пройдет '+(wait+free)+' мин., затем '+work+' мин. на линии и еще 10 мин. в пути.'}
  }
  if(kind==='journey'){
   const price=200+Math.floor(draw(s,p,38)*5)*50,second=price+100
   const room=30+Math.floor(draw(s,p,39)*20)
   const trip=room+(direction===0?-5:5),load=hard?7:0,highway=direction===2?room+3:20+load
   return {id:'journey-'+id,prompt:'До закрытия '+room+' мин. '+(load?'Погрузка займет 7 мин. ':'')+'По грунтовке ехать '+(trip-load)+' мин. за '+price+' ₽, по шоссе '+(highway-load)+' мин. за '+second+' ₽. Как отправить заказ вовремя и дешевле?',
    choices:[direction,(direction+1)%3,(direction+2)%3].map(i=>['По грунтовке','По шоссе','Сегодня уже не успеть'][i]),
    hint:'Сначала сравните время в пути с оставшимся временем, затем цену.',
    explain:'По грунтовке понадобится '+trip+' мин., по шоссе '+highway+' мин. '+['Оба рейса успеют. По грунтовке дешевле на 100 ₽.','Успеет только машина на шоссе.','Оба рейса опоздают.'][direction]}
  }
  if(kind==='pack'){
   const own=qty-1,credit=30+5*Math.floor(draw(s,p,38)*7),fee=195+5*Math.floor(draw(s,p,39)*6)
   const add=hard?25:0,total=(fee+add)*qty
   return {id:'pack-'+id,prompt:'Розлив стоит '+fee+' ₽ за ящик. Своя упаковка снижает плату на '+credit+' ₽ за ящик. Ее хватит на '+crateCount(own)+'. '+(add?'За проверку каждого ящика доплатим 25 ₽. ':'')+'Сколько заплатим цеху за '+crateCount(qty)+'?',
    choices:[total-credit*own,total-credit*(direction===0?own-1:qty),direction===2?total-credit*qty-((fee+add)-credit):total+credit].map(n=>n+' ₽'),hint:'Вычтите скидку только за свою упаковку.',
    explain:'До скидки заплатили бы '+total+' ₽. Упаковка сэкономит '+credit*own+' ₽.'}
  }
  if(kind==='shelf'){
   const normal=3+Math.floor(draw(s,p,40)*3),extra=direction,keep=hard?2:1
   return {id:'shelf-'+id,prompt:'До конца срока у обычного ящика '+normal+' дн., у дорогого на день больше. Дорога займет '+keep+' дн. Магазину нужно не меньше '+(normal+extra-keep)+' дн. после приемки. Какой ящик выгоднее при той же цене продажи?',
    choices:[extra,(extra+1)%3,(extra+2)%3].map(i=>['Обычный','Дорогой','Ни один не подойдет'][i]),
    hint:'Вычтите дорогу из обоих сроков.',explain:'После доставки останется '+(normal-keep)+' и '+(normal+1-keep)+' дн. '+['Оба подходят. У обычного себестоимость ниже.','Обычный не пройдет проверку.','Оба срока короче, чем просит магазин.'][extra]}
  }
  const plus=25+Math.floor(draw(s,p,34)*5)*25,fee=qty*125,offer=fee+(direction-1)*plus
  return {id:'offer-'+id,prompt:'Дополнительная проверка стоит 125 ₽ за ящик. За всю партию из '+qty+' ящиков покупатель добавит '+offer+' ₽. Как изменится прибыль?',
   choices:[direction,(direction+1)%3,(direction+2)%3].map(i=>['Снизится на '+plus+' ₽','Останется прежней','Вырастет на '+plus+' ₽'][i]),
   hint:'Доплата указана за всю партию.',explain:'Расходы вырастут на '+fee+' ₽. Доплата составит '+offer+' ₽. '+(offer===fee?'Суммы равны. Прибыль останется прежней.':'Разница '+plus+' ₽.')}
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
 function sampleCount(s,p){
  const hard=D.difficulty(s,'questions')==='hard'
  return (hard?3:2)+Math.floor(draw(s,p,46)*(hard?4:3))
 }
 // Advanced cases always combine a delivery threshold and the net
 // return on the entire consignment. Both numbers appear in the question.
 function jointOffer(s,p,track,[a,b],aim,want){
  const count=sampleCount(s,p),diff=(b.cost-a.cost)*count
  if(diff<=0)return null
  // The offer type determines the calculation at every quality level.
  // Only the grade exercise itself needs two distinct quality scores.
  if(aim==='limit'){
   const raw=D.products[p].raw,litres=raw*count+Math.floor(draw(s,p,94)*(raw-1))
   const budget=b.cost*count+(want?1:-1)*(1+Math.floor(draw(s,p,95)*Math.min(50,diff)))
   const price=Math.max(D.quote(s,p),b.cost+200),extra=b.cost-a.cost+20
   const units=[a,b].map(x=>Math.min(Math.floor(litres/raw),Math.floor(budget/x.cost)))
   const values=[units[0]*(price-a.cost),units[1]*(price+extra-b.cost)]
   const expected=Number(values[1]>values[0])
   const brief='Есть '+litres+' л и '+budget+' ₽. На ящик уйдет '+raw+' л. Лавка платит за обычный '+price+' ₽, за отборный '+(price+extra)+' ₽. Можно выбрать один вариант. Какой принесет больше прибыли?'
   const reason='Обычных ящиков можно сделать '+units[0]+', отборных '+units[1]+'. Прибыль за обычные '+values[0]+' ₽, за отборные '+values[1]+' ₽. Учитываем и деньги, и молоко.'
   return {aim,brief,reason,expected,rule:{measure:'budget',raw,litres,budget,price,extra,units,values,count}}
  }
  if(aim==='margin'){
   const paid=count-1,threshold=Math.ceil(diff/paid)
   const unit=Math.max(1,threshold+(want?5:-5)),premium=unit*paid
   const expected=Number(premium>diff)
   const brief='Кафе берет '+crateCount(count)+'. Базовая цена одинакова. За каждый отборный ящик, кроме одного пробного, доплатят '+unit+' ₽. Что выгоднее?'
   const reason='Доплата за '+crateCount(paid)+' составит '+premium+' ₽. Все отборные обойдутся на '+diff+' ₽ дороже. Для прибыли выше обычной нужна доплата от '+(Math.floor(diff/paid)+1)+' ₽ за каждый оплачиваемый ящик.'
   return {aim,brief,reason,expected,rule:{measure:'premium',count,paid,unit,premium,diff}}
  }
  const grade=aim==='grade'&&b.quality>a.quality
  const measure=grade?'quality':'life',value=a[measure]
  if(b[measure]<=value)return null
  const loss=Math.max(0,Math.min(value-1,1+Math.floor(draw(s,p,60+track)*2)))
  const extraOnly=!!want&&draw(s,p,66+track)<.52
  const minimum=(extraOnly?b:a)[measure]-loss
  const step=Math.min(diff,10+10*Math.floor(draw(s,p,70+track)*6))
  const storage=aim==='storage'?Math.min(diff-step,10+5*Math.floor(draw(s,p,75+track)*5)):0
  const premium=diff-storage+(want&&!extraOnly?step:-step)
  const price=Math.max(D.quote(s,p),b.cost+100)
  const values=[count*(price-a.cost)-storage,count*(price-b.cost)+premium]
  const allowed=[a,b].map(row=>row[measure]-loss>=minimum)
  const expected=Number(!allowed[0]||allowed[1]&&values[1]>values[0])
  const quantity=n=>n+' '+(grade?['баллов','балл','балла']:['дней','день','дня'])[n%100>=11&&n%100<=14?0:n%10===1?1:n%10>=2&&n%10<=4?2:0]
  const terms=grade?'В пути качество снизится на '+quantity(loss)+'. Для приемки нужно хотя бы '+quantity(minimum)+'.':
   'Дорога займет '+quantity(loss)+'. При получении до конца срока годности должно остаться хотя бы '+quantity(minimum)+'.'
  const why=grade?'Качество при доставке':'Срок при доставке'
  const names={margin:'Кафе',distance:'Дальний магазин',storage:'Склад',grade:'Кондитерская',limit:'Лавка'}
  const brief=names[aim]+' примет '+crateCount(count)+' по '+price+' ₽. '+terms+
   (storage?' За хранение обычной партии заплатим '+storage+' ₽.':'')+
   ' За всю отборную партию доплатят '+premium+' ₽. Какую партию выгоднее отправить с учетом условий приемки?'
  const reason=(allowed[0]?'Магазин примет обе партии. '+(expected?'Отборная':'Обычная')+' принесет на '+Math.abs(values[0]-values[1])+' ₽ больше. ':
    'Обычная не пройдет по '+(grade?'качеству':'сроку')+'. '+why+' у нее '+quantity(value-loss)+', нужно '+quantity(minimum)+'. ')+
   (allowed[0]?'Прибыль за обычную '+values[0]+' ₽, за отборную '+values[1]+' ₽.':'Прибыль за отборную '+values[1]+' ₽.')
  return {aim,brief,reason,expected,rule:{measure,minimum,loss,price,count,storage,premium,allowed,values}}
 }
 function problem(s,p,track,samples,requested=''){
  const [a,b]=samples,hard=D.difficulty(s,'questions')==='hard',simple=D.difficulty(s,'questions')==='easy'
  const options=[],recent=s.practice?.topics||[],diff=b.cost-a.cost
  const keys=s.practice?.keys||[]
  const streak=fn=>keys.length>=2&&fn(keys.at(-1))===fn(keys.at(-2))
  function add(aim,expected,brief,reason){
   const advanced=hard&&jointOffer(s,p,track,samples,aim,expected)
   options.push(advanced||{aim,expected,brief,reason})
  }
  if(simple){
   if(diff)add('cost',Number(diff<0),'Какой ящик обойдется дешевле?','Обычный ящик стоит '+a.cost+' ₽, отборный стоит '+b.cost+' ₽.')
   if(b.quality!==a.quality)add('quality',Number(b.quality>a.quality),'У какого образца выше оценка?','У обычного образца '+a.quality+' из 100, у отборного '+b.quality+' из 100.')
   if(b.life!==a.life)add('life',Number(b.life>a.life),'Какой образец дольше сохранит свежесть?','Обычный хранится '+a.life+' дн., отборный хранится '+b.life+' дн.')
  }else{
   const strict=streak(k=>k>>1)?!(keys.at(-1)>>1):draw(s,p,(hard?193:41)+track)<.5
   const count=sampleCount(s,p)
   const fee=diff*count
   if(fee>0){
    const extra=Math.min(Math.max(1,fee-1),50+Math.floor(draw(s,p,47)*4)*50),bonus=fee+(strict?extra:-extra)
    add('margin',Number(bonus>fee),'Сегодня магазин заберет '+crateCount(count)+'. За всю отборную партию он доплатит '+bonus+' ₽. Какой вариант принесет больше прибыли при одинаковой доставке?',
     'Отборный вариант дороже на '+diff+' ₽ за ящик, всего '+fee+' ₽. Покупатель доплатит '+bonus+' ₽. '+(bonus>fee?'Отборная':'Обычная')+' партия принесет на '+extra+' ₽ больше.')
   }
   const ride=Math.min(a.life-1,hard?2:1),minimum=(strict?b.life:a.life)-ride
   if(diff>0&&b.life>a.life){
    add('distance',Number(b.life-ride>=minimum&&a.life-ride<minimum),'В пути вычтем '+ride+' дн. из срока. Лавке нужно еще хотя бы '+minimum+' дн. после доставки. Какой подходящий вариант дешевле?',
     'У обычного останется '+(a.life-ride)+' дн., у отборного '+(b.life-ride)+' дн. Лавка просила минимум '+minimum+'.')
    const cooling=diff+(strict?1:-1)*[10,15,25,35,45][Math.floor(draw(s,p,88)*5)]
    if(cooling>0)add('storage',Number(a.cost+cooling>b.cost),'Для обычного ящика нужен холодный склад за '+cooling+' ₽. Отборный хранится дольше и обойдется без склада. Что дешевле с учетом хранения?',
     'Обычный с хранением стоит '+(a.cost+cooling)+' ₽, отборный стоит '+b.cost+' ₽.')
   }
   if(diff>0&&b.quality>a.quality){
    const goal=strict?b.quality:a.quality
    add('grade',Number(a.quality<goal),'Кафе просит оценку не ниже '+goal+' из 100. Срок подходит у обоих. Какой вариант дешевле с учетом требований?',
     'У обычного '+a.quality+' из 100, у отборного '+b.quality+'. Нужно от '+goal+'. '+(a.quality<goal?'Подойдет только отборный.':'Подойдут оба. Обычный дешевле на '+diff+' ₽.'))
   }
   if(diff>0&&(hard||a.quality===b.quality)){
    const gain=[10,20,25,45,50][Math.floor(draw(s,p,89)*5)],paid=strict?diff+gain:Math.max(1,diff-gain)
    add('limit',Number(paid>diff),'Оценки равны. За весь дополнительный срок магазин добавит '+paid+' ₽ за ящик. Что выгоднее?',
     'Отборный обойдется на '+diff+' ₽ дороже. Магазин доплатит '+paid+' ₽. '+(paid>diff?'Отборный':'Обычный')+' принесет на '+Math.abs(paid-diff)+' ₽ больше.')
   }
  }
  if(!options.length)add('life',Number(b.life>a.life),'Какой ящик хранится дольше?','У обычного '+a.life+' дн., у отборного '+b.life+' дн.')
  // The two recorded topic ids also work for older farms. Exclude a
  // repeated operation BEFORE filtering repeated wordings.
  let pool=options
  if(hard){
   const skill={storage:'life',distance:'life',margin:'premium',grade:'quality',limit:'budget'}
   for(const id of [...recent].reverse()){
    const fresh=pool.filter(q=>q.rule?.measure!==(skill[id]||id))
    if(fresh.length)pool=fresh
   }
  }
  for(const id of [...recent].reverse()){
   const next=pool.filter(x=>x.aim!==id)
   if(next.length)pool=next
  }
  if(!simple){
   // A run of visits to the same product covers every feasible skill.
   // Switching products still respects the last two completed questions.
   const measure=q=>q.rule?.measure||q.aim
   const skills=[...new Set(options.map(measure))]
   const order=skills.map((key,i)=>({key,n:D.roll(s.seed,p,i,481)})).sort((a,b)=>a.n-b.n)
   const visit=attempts(s,p)
   for(let i=0;i<order.length;i++){
    const key=order[(visit+i)%order.length].key
    const match=pool.filter(q=>measure(q)===key)
    if(match.length){pool=match;break}
   }
  }
  const pick=options.find(q=>q.aim===requested)||pool[Math.floor(draw(s,p,52+track)*pool.length)]
  const first=streak(k=>k&1)?pick.expected^(1-(keys.at(-1)&1)):Number(draw(s,p,48+track)>=.5)
  const order=[first,1-first]
  return {...pick,order,eligible:options.map(x=>x.aim)}
 }
 // Extra cases are explicitly hypothetical. Reuse the pricing and cutoff
 // rules, fix the topic, vary the figures, avoid billing or recording a visit.
 function sameRule(s,p,track,q,round){
  const roll=salt=>D.roll(s.seed,s.day,p,attempts(s,p),round,salt,418)
  const easy=['cost','quality','life'].includes(q.aim)
  const seed=Math.floor(roll(7)*2147483647)+1
  const local={...s,seed,practice:undefined,challenge:{questions:easy?'easy':q.rule?'hard':'normal'}}
  const premium=90+5*((round*7+Math.floor(draw(s,p,129)*21))%21)
  const base=q.samples[0].cost+10*(1+round%7)
  const a={cost:base,quality:84+Math.floor(roll(8)*8),life:3+Math.floor(roll(9)*4)}
  const b={cost:base+premium,quality:a.quality+(q.aim==='limit'||q.rule?.measure==='premium'?0:3+Math.floor(roll(10)*5)),life:a.life+1+Math.floor(roll(11)*2)}
  if(easy&&roll(5)<.5){
   const key=q.aim
   ;[a[key],b[key]]=[b[key],a[key]]
  }
  const samples=[a,b]
  const task=problem(local,p,track,samples,q.aim)
  return {...task,samples,terms:'Учебные цены и сроки за один ящик. Результат исследования и деньги на ферме не изменятся.'}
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
 // First reveal records the learning outcome. Reviewing it, correcting it
 // or paying later must never consume a second draw from the lesson deck.
 function reviewLesson(s,v,q,score){
  if(![0,1].includes(v.sample)||!D.validScore(score)||v.curd)return false
  if(!v.lesson){
   const original=s.practice?JSON.parse(JSON.stringify(s.practice)):undefined
   if(!finishLesson(s,v.p,q.aim,q))return false
   const visit=attempts(s,v.p)
   v.lesson={visit,original,question:q,best:score}
   const right=v.sample===q.expected
   const method=v.skipped?'skipped':v.assisted?'guided':v.retried?'retry':right?'first':'review'
   const row={p:v.p,day:s.day,visit,aim:q.aim,method,right,corrected:false,score}
   s.practice.log=[...(s.practice.log||[]),row].slice(-24)
   return true
  }
  const r=s.practice?.log?.find(x=>x.p===v.p&&x.visit===v.lesson.visit&&x.day===s.day)
  if(!r)return false
  if(v.sample===q.expected&&!r.right)r.corrected=true
  r.score=Math.max(r.score,score);v.lesson.best=r.score
  return true
 }
 // A corrected answer keeps the study reward. Independent mastery requires
 // the first answer on a fresh set of figures, with no second lab charge.
 function markPractice(s,v){
  const r=s.practice?.log?.find(x=>x.p===v.p&&x.visit===v.lesson?.visit&&x.day===s.day)
  const d=v.drill
  if(!r||r.method==='first'||r.mastered||!d||d.checked||d.n<=(r.drills||0)||![0,1].includes(v.sample))return false
  r.drills=d.n
  if(v.sample===d.task.expected)r.mastered=true
  return true
 }
 function finishTasting(s,id,blend){
  if(!Number.isInteger(id)||id<0||id>14)return false
  const m=memory(s)
  m.tastes=m.tastes.slice(-3).concat(id)
  if(['precise','range'].includes(blend))m.blend=blend
  return true
 }
 function studyResult(s,p,track,score=0){
  const a=D.project(s,p,track)
  if(!a||a.days===undefined||!D.validScore(score))return null
  const duration=Math.max(1,a.days-Number(score>=75))
  return {...a,duration,ready:s.day+duration,saved:a.days-duration,interest:track<0?(score>=70?15:3):0,after:D.raw(s)-a.litres,left:s.cash-a.fee}
 }
 return {situation,problem,sampleCount,sameRule,stepOrder,answerOrder,problemIds,exercises,finishLesson,reviewLesson,markPractice,finishTasting,studyResult,attempts}
}
if(typeof module!=='undefined')module.exports=DairyInquiry
