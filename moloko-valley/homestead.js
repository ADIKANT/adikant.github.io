// Small, voluntary deals. All prices are quotes from farm state, independent of the camera and sound.
const DairyHome=D=>{
 const {round,min,max,floor,ceil}=Math
 const names=['Зорька','Ириска','Милка','Бусинка','Марта','Белка','Ромашка','Вишня','Кнопа','Майка','Лада','Снежка',
  'Вафля','Злата','Малина','Плюша','Дымка','Глаша','Капля','Березка','Ласточка','Ночка','Ива','Гречка','Луна','Пуговка',
  'Умка','Слива','Искра','Пеструшка','Июлька','Булочка','Лапка','Веснушка','Ягодка','Мечта','Любава','Пышка','Нюша',
  'Рада','Корица','Морошка','Рыжуля','Карамелька','Мята','Милкаша','Любаша','Дуся','Клепа','Незабудка','Ореха','Липа',
  'Фиалка','Клюква','Варежка','Рябинка','Стеша','Груша','Лютик','Пенка','Облачко','Иней','Ветка','Чайка','Долька','Земляника']
 const key=n=>n.trim().toLowerCase().replaceAll('\u0451','е')
 function nickname(s,id,turn=0){
  const used=new Set([...s.cows,...(s.away||[]).map(a=>a.cow)].map(c=>key(c.name)))
  const bag=names.filter(n=>!used.has(key(n)))
  return bag[(floor(D.roll(s.seed,id,49211)*bag.length)+turn)%bag.length]||'Милка '+id
 }
 const locals=[
  {name:'Катя',farm:'Лесной двор'}, {name:'Илья',farm:'У реки'}, {name:'Соня',farm:'Солнечный склон'},
  {name:'Ваня',farm:'Старый сад'}, {name:'Нина',farm:'Березки'}
 ]
 const visitTypes=['raw','trade','ride','hay','cow']
 // No re-rolling on refresh. A main story gets the morning to itself.
 function nextVisit(s){
  const day=s.day
  if(s.visit?.day!==day)delete s.visit
  if(day<4||day<(s.nextVisit||4)||s.story?.chosen===null||!s.total.ship)return
  const seed=x=>D.roll(s.seed,day,x,8801)
  const eligible=visitTypes.filter(k=>k!==s.lastVisit&&(k!=='cow'||day>=7&&!s.movingCow&&s.cows.length>1&&(s.away?.length||0)<12))
  const type=eligible[floor(seed(2)*eligible.length)]
  const v={type,day,who:floor(seed(7)*locals.length),taken:false}
  if(type==='cow'){
   const c=s.cows[floor(seed(8)*s.cows.length)]
   v.id=c.id
   v.price=round(D.breeds[c.breed].cost*(.69+seed(9)*.12+.03*(D.cowLevel(c)-1)+c.trust*.0006))
  }
  s.visit=v;s.lastVisit=type;s.nextVisit=day+3+floor(seed(3)*3)
 }
 const gift=(s,type)=>s.visit?.type===type&&s.visit.day===s.day&&s.visit.taken
 function moveOffer(s){
  const v=s.visit,c=D.cow(s,v?.id)
  if(!v||v.type!=='cow'||!c||s.cows.length<2||v.taken||v.day!==s.day)return null
  return {cow:c,who:v.who,price:v.price,back:v.price+150}
 }
 function offerStatus(s){
  const v=s.visit
  if(!v||v.day!==s.day||v.taken)return 'Предложение закрыто'
  switch(v.type){
   case 'trade':return D.raw(s)-rawHold(s)<8?'Нужно 8 л сверх запаса для заказов':s.feed+D.reserved(s,'feed')+32>2400?'В сеновале нет места для 32 кг':''
   case 'hay':return s.cash<220?'Нужно 220 ₽':s.feed+D.reserved(s,'feed')+40>2400?'Нужно место для 40 кг':''
   case 'ride':case 'raw':return ''
   case 'cow':return moveOffer(s)?'':'В стаде должна остаться хотя бы одна корова'
   default:return 'Нет предложения'
  }
 }
 function acceptVisit(s){
  if(offerStatus(s))return false
  const v=s.visit
  if(v.type==='cow'){
   const a=moveOffer(s)
   s.movingCow={id:a.cow.id,day:s.day,price:a.price,back:a.back,who:a.who}
  }
  if(v.type==='trade'||v.type==='hay'){
   const trade=v.type==='trade',cost=trade?D.take(s,-1,8,true).cost:220,qty=trade?32:40
   if(!trade)D.book(s,-cost,'Сено от соседей')
   D.job(s,'feed',qty+' кг от соседей',18,{kind:'feed',qty,cost,quality:96,origin:'field'})
  }
  v.taken=true
  D.note(s,'Соседи из хозяйства «'+locals[v.who].farm+'» приняли ответ.','journal')
  return true
 }
 // Transfer after the evening report. The cow must not be detached from an active milk job.
 function moveMorning(s){
  const a=s.movingCow,c=D.cow(s,a?.id)
  if(!c||s.cows.length<2||s.jobs.some(j=>j.lots?.some(l=>l.id===c.id)))return false
  if(c.meals)return false
  const basis=min(s.invested,c.basis??(c.id>1?D.breeds[c.breed].cost:0))
  D.book(s,a.price,'Переезд · '+c.name,'asset')
  s.invested+=a.price-basis
  s.today.bonus+=max(0,a.price-basis);s.today.extra+=max(0,basis-a.price)
  if(s.shift?.care===c.id)s.shift.care=0
  if(s.walk?.id===c.id)delete s.walk
  if(s.showAward?.id===c.id)delete s.showAward
  s.cows=s.cows.filter(x=>x.id!==c.id)
  ;(s.away??=[]).push({cow:c,who:a.who,back:a.back,day:s.day})
  delete s.movingCow
  D.note(s,c.name+' переехала в «'+locals[a.who].farm+'». Можно вернуть ее через двор соседей.','cow')
  return true
 }
 function returnWhy(s,id){
  const a=s.away?.find(x=>x.cow.id===id)
  return !a?'Корова уже дома':s.cows.length>=D.beds(s)?'Сначала расширьте коровник':s.cash<a.back?'Нужно еще '+(a.back-s.cash)+' ₽':''
 }
 function buyBack(s,id){
  if(returnWhy(s,id))return false
  const a=s.away.find(x=>x.cow.id===id)
  D.book(s,-a.back,'Возвращение · '+a.cow.name,'asset')
  a.cow.basis=a.back
  s.cows.push(a.cow);s.away=s.away.filter(x=>x!==a);s.today.milked=false
  D.note(s,a.cow.name+' вернулась домой. Она вас узнала!','cow')
  return true
 }
 function rawHold(s){
  // One allocated case cannot fulfill two different obligations.
  const claims=s.orders.filter(o=>o.accepted).sort((a,b)=>D.standard(b)-D.standard(a))
  let litres=0
  const stock=[...s.lots,...s.jobs.map(j=>j.lot).filter(Boolean)].map(l=>({...l})).sort((a,b)=>a.quality-b.quality)
  for(const o of claims){
   let need=o.q
   for(const l of stock)if(l.p===o.p&&l.quality>=D.standard(o)){
    const n=min(need,l.qty);need-=n;l.qty-=n
   }
   litres+=D.products[o.p].raw*need
  }
  return litres
 }
 function rawQuote(s,n=1){
  const total=D.raw(s),hold=rawHold(s),extra=gift(s,'raw'),sold=s.today.rawSold||0
  const daily=20+floor(D.roll(s.seed,s.day,404)*4)*10+(extra?55:0),free=max(0,total-hold),cap=min(free,max(0,daily-sold))
  const why=s.day<2||!s.total.ship?'Сначала доставьте первый заказ':!total?'В танке пока нет молока':!free?'Это молоко нужно для принятых заказов':
    sold>=daily?'Сегодня соседи уже набрали молока':!Number.isInteger(n)||n<1||n>cap?'Выберите от 1 до '+cap+' л':''
  const pick=D.take(s,-1,max(1,min(total,Number.isInteger(n)?n:1)))
  // Even a loyal wholesaler with a bulk discount cannot arbitrage a same-day pickup.
  const ceiling=min(...D.sellers.filter(x=>x.kinds.includes('raw')).map(x=>D.buyInfo(s,x.id,'raw',x.max).unit))
  const unit=max(1,min(floor(ceiling*.87),round(s.rawIdx*(21+3*D.roll(s.seed,s.day,439)+((pick.quality||90)-90)*.17+(extra?4:0)))))
  return {unit,cap,free,hold,sold,daily,total,why,n,value:unit*n,cost:pick.cost}
 }
 function sellRaw(s,n){
  const q=rawQuote(s,n)
  if(q.why)return false
  const batch=D.take(s,-1,n,true)
  s.today.rawSold=q.sold+n;s.today.rev+=q.value;s.today.cogs+=batch.cost
  D.book(s,q.value,'Соседняя сыроварня · '+n+' л')
  D.note(s,'Соседи забрали '+n+' л. Получили '+q.value+' ₽.','milk')
  return true
 }
 // Litter is a bonus activity only. The day and completed objects survive reload.
 function litter(s){
  const c=D.climate(s,500,s.day-1)
  if(s.day<3||!(c.rain||c.snow||D.roll(s.seed,s.day,118)<.24))return []
  return ['Ветка','Бумажка','Пустой мешок'].map((name,i)=>({name,i,found:s.today.tidy?.includes(i)||false}))
 }
 function tidy(s,i){
  const a=litter(s)[i]
  if(!a||a.found||!Number.isInteger(i))return false
  ;(s.today.tidy??=[]).push(i)
  if(s.today.tidy.length===3){
   for(const c of s.cows)c.mood=min(100,c.mood+5)
   s.xp+=5
   D.note(s,'Во дворе чисто. Все стадо довольно!','hay')
  }
  return true
 }
 return {nickname,locals,nextVisit,visitTypes,gift,moveOffer,offerStatus,acceptVisit,moveMorning,returnWhy,buyBack,rawHold,rawQuote,sellRaw,litter,tidy}
}
if(typeof module!=='undefined')module.exports=DairyHome
