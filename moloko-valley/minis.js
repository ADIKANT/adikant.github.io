// A scene owns a temporary round. Only the final callback crosses over to the farm.
const MiniScenes=(()=>{
'use strict'
const {min,max,abs,round,PI,sin,cos,pow,floor}=Math
const clamp=(x,a=0,b=1)=>max(a,min(b,x))
const int=(x,otherwise=0)=>Number.isFinite(x)?round(x):otherwise
const percent=x=>clamp(round(x),0,100)
const formatter=new Intl.NumberFormat('ru-RU')
const num=n=>formatter.format(n)
const rub=n=>num(n)+' ₽'
const text=x=>String(x??'').replaceAll('\u0451','е').replaceAll('\u0401','Е').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
const names=['Сено','Морковь','Яблоко']
const paths=['short','safe','fast'],routeNames=['Напрямик','Шоссе','Экспресс']
const routes={
 short:'Грунтовка мимо озера',
 safe:'Плавные повороты и ровный асфальт',
 fast:'Платная трасса до города'
}
const titles={feed:'Кормление',milk:'Дойка',mill:'Помол',drive:'В пути',load:'Погрузка',lab:'Дегустация',trade:'Переговоры'}
const sets={feed:'pasture',milk:'barn',mill:'field',drive:'road',load:'warehouse',trade:'shop',lab:'lab'}
const strips=['pasture','barn','field','road','warehouse','shop','lab','fair']

// Each frame has a small overdraw so no neighbouring illustration bleeds in.
function backdrop(id){
 const index=max(0,strips.indexOf(id))
 const file=index>3?'mini-town':'mini-meadows'
 const src=typeof asset==='function'?asset(file):'assets/'+file+'.webp'
 return "background-image:url('"+src+"');background-repeat:no-repeat;background-size:100% 406%;background-position:50% "+((index%4*101.5+.75)/306*100).toFixed(4)+'%;'
}
function randomFor(kind,c){
 let n=0x811c9dc5
 // Feeding and milking cannot be rerolled by accepting a shop order
 // whose number happens to match the animal's ID.
 const care=['milk','pulse','feed'].includes(kind)
 const salt=[kind,c.seed,c.day,c.cow?.id,...(care?['','','']:[c.buyer,c.product,c.quantity])].join('|')
 for(const letter of salt)n=Math.imul(n^letter.charCodeAt(0),16777619)
 return count=>{
  n=(Math.imul(n,1664525)+1013904223)>>>0
  return floor((n/4294967296)*count)
 }
}
function shuffle(items,rng){
 const result=items.slice()
 for(let i=result.length-1;i>0;i--){
  const j=rng(i+1)
  ;[result[i],result[j]]=[result[j],result[i]]
 }
 return result
}
const average=list=>percent(list.reduce((a,b)=>a+b,0)/max(1,list.length))
const answer=(score,summary,extra={})=>({score:percent(score),summary,...extra})
const milkSteps=6
function milkPosition(m,t){
 if(m.manual)return m.hand
 // Position is stationary at the ends of each stroke and fastest near its centre.
 return 50-48*cos((t-(m.restart||0))*m.tempo+m.phase)
}
// Adjacent beats never overlap, even with a fully trusting cow. The hand
// slider retains its position on each beat for an equivalent untimed path.
function milkGoal(m){return m.rhythm[m.scores.length%milkSteps]}
function milkWidth(m){return (m.c.milkLevel==='hard'?9:13)+round(m.trust/25)}
function milkPattern(m,rng){
 const radius=milkWidth(m),right=rng(2)
 // In six beats each side needs three different centres. A separation
 // of five between any two on that side spans at least ten. No single
 // four-tick gold radius can cover all three, even with maximum trust.
 const place=(x,i)=>(right+i)%2?100-x:x
 for(let attempt=0;attempt<16;attempt++){
  const pattern=[]
  for(let i=0;i<m.beats;i++){
   const pool=[]
   for(let x=radius+1;x<=44;x++){
    const mark=place(x,i)
    if(i&&abs(mark-pattern.at(-1))<2*radius+4)continue
    if(i>=2&&abs(mark-pattern[i-2])<(m.beats===3?9:5))continue
    if(i>=4&&abs(mark-pattern[i-4])<5)continue
    pool.push(mark)
   }
   if(!pool.length)break
   pattern.push(pool[rng(pool.length)])
  }
  if(pattern.length===m.beats)return pattern
 }
 // A run of centre-heavy picks can leave too little room on the other
 // side. Bound retries with a reachable pattern for every radius (9..17).
 const a=radius+1+rng(3)
 return (m.beats===3?[0,7,11]:[0,12,7,0,14,6]).map((k,i)=>place(a+k,i))
}
function millSpeed(wind,sail,grain){return round(42+(wind+5)*(sail+1)*2.1-grain*13)}
const rpm=m=>millSpeed(m.winds[m.scores.length],m.sail,m.grain)
const ideal=m=>m.goals[m.scores.length]
const speedNames=['Медленно','Ровно','Бодро']
// A puzzle about handling a fragile delivery, with no time pressure or countdown.
function track(m){
 const rng=randomFor('road-'+m.route,m.c)
 const rain=m.weather.rain>0,snow=m.weather.snow>0,fog=m.weather.fog>0
 const choose=xs=>xs[rng(xs.length)]
 const common=[
  ['Разгрузочная зона','На площадку нужно въехать очень плавно.',0],
  ['Поворот у пекарни','Узкий проезд между домами.',0],
  ['Аллея у школы','Впереди пешеходный переход.',0],
  ['У ворот рынка','Овощная лавка разгружает фрукты. Слева мало места.',0],
  ['Въезд на склад','Односторонний проезд. Держите ровный темп до ворот.',1]
 ]
 const poor=[
  [rain?'Лужи у мельницы':'Кочки у мельницы','В кузове позвякивают бутылки.',0],
  m.c.bridge?['Каменный мост','Стройка позади. Едем без рывков до конца моста.',1]:['Деревянный мост','Под колесами старые доски.',0],
  ['Озерная тропа','Дорога вьется вдоль камышей.',1],
  ['Переезд у леса','На стыках рельсов кузов может подскочить.',0]
 ]
 const good=[
  ['Медовая поляна','Впереди свободная прямая.',2],
  ['Новый виадук','Сухой асфальт, отличная видимость.',2],
  ['Подъем у сосен','Держите тягу без рывков.',1],
  ['Южный обход','Длинный пустой участок после развязки. Можно наверстать время.',2]
 ]
 const wet=rain||snow||fog
 const approach=wet?[
  ['Сужение перед мостом','У обочины работает бригада. Минуйте ее на малой скорости.',0],
  ['Крытая галерея','Дорога под крышей. Сохраняйте ровный ход.',1],
  ['Скользкий спуск','Перед спуском снизьте скорость. Берегите груз.',0],
  ['Открытый тоннель','Внутри хорошая видимость. Двигайтесь ровно.',1]
 ]:good
 const start=choose(m.route==='short'?poor:approach)
 const sky=snow?['Снежный занос','Снег замел колею. Берегите груз.',0]:
   fog?['Туман в низине','Свет фар едва пробивается сквозь дымку.',0]:
   rain?choose([['Дождь у реки','На мокрой дороге держите умеренный темп.',1],
    ['Дождь у остановки','Объезжаем глубокую лужу. Снизьте скорость.',0],
    ['Дождь у склада','Развозка по крытой эстакаде. Держите ровный темп.',1],
    ['Дождь у моста','Вода на повороте. Проезжайте медленно.',0]]):
   m.weather.night>.5?['Вечерний лес','Повороты видны только в свете фар.',1]:
   m.weather.temp>=28?['Жаркое солнце','Холодильник гудит. На свободной прямой лучше не терять время.',2]:
   choose(good.filter(entry=>entry!==start))
 const legs=m.route==='fast'?[
   ['Развязка','Впереди плавный съезд с трассы.',1],
   ['Пункт оплаты','Подъезжайте к шлагбауму без рывков, почти шагом.',0]
  ]:m.route==='safe'?[
   ['Старый сад','Ровная дорога с плавными изгибами.',1],
   ['У заправки','Впереди сужение. Выпустите автобус на шоссе.',0]
  ]:[
   ['Грунтовая колея','Под колесами рыхлый гравий.',0],
   ['Долина клевера','На дороге гуси. Дайте им перейти дорогу.',0],
   ['Поля у реки','Ровная колея. Следуйте ее плавным изгибам.',1]
  ]
 if(start[2]===2&&(snow||rain||fog||m.weather.night>.5)){
  start[1]='Видимость хуже обычной. Держите ровный темп.'
  start[2]=1
 }
 // Do not offer the same correct button three stretches in a row.
 // In bad weather choose a different situation, never a riskier pace.
 const next=(pool,a,b)=>choose(a[2]===b[2]?pool.filter(item=>item[2]!==b[2]):pool)
 const ramp=next(legs,start,sky)
 const road=[start,sky,ramp,next(common,sky,ramp)]
 if(m.c.adult){
  // The final move is a loading bay decision; its position is independent
  // of the three pace signs. The game never asks for speed on a wet road.
  const cases=[
   ['Магазин еще закрыт. Нужна стоянка с холодом.','Холодный бокс','Рампа','Пункт оплаты'],
   ['Ящики забирают с тележкой. Где разгрузиться без ступенек?','У пандуса','У лестницы','На парковке'],
   ['Покупатель забирает заказ сам. На какой указатель повернуть?','Самовывоз','Возврат тары','Служебный вход'],
   ['На площадке идет ремонт. Как проехать к запасным воротам?','По объезду','Под шлагбаум','К ограждению']
  ]
  const [question,answer,...others]=choose(cases),names=shuffle([answer,...others],rng)
  road[3]=['Въезд в магазин',question,names.indexOf(answer),names]
 }
 return road
}
function drivingReport(m){
 const turns=m.road.map(([name,,speed,names=speedNames],i)=>({name,you:names[m.picks[i]],ideal:names[speed],score:m.scores[i],ok:m.picks[i]===speed}))
 const hits=turns.filter(r=>r.ok).length
 const near=turns.some(r=>!r.ok&&r.score>0)
 const tip=near?' Близкий темп тоже приносит часть баллов.':hits===0?' На поворотах и кочках стоит замедлиться.':''
 return answer(average(m.scores),hits===4?'Все четыре решения верны.':'Верных решений '+hits+' из 4.'+tip,{route:m.route,turns})
}
function loadCheck(m){
 const size=m.crates.length
 const placements=m.picks.map(({i,temp},index)=>{
  const crate=m.crates[i]
  return {crate,cold:crate.temp===temp,order:crate.stop===size-index}
 })
 const bad=placements.findIndex(x=>!x.cold||!x.order)
 const score=average(placements.map(x=>(x.cold?50:0)+(x.order?50:0)))
 if(bad<0)return {score}
 const box=placements[bad]
 const problem=m.c.tour?!box.order?'Следующий груз для магазина "'+m.c.tour.groups[size-bad-1].buyer+'".':
   'Магазину "'+box.crate.buyer+'" нужен отсек +'+box.crate.temp+' °C.':!box.order?'На место '+(bad+1)+' нужен груз № '+(size-bad)+'.':'Грузу № '+box.crate.stop+' нужно +'+box.crate.temp+' °C.'
 return {score,problem,bad}
}
function crateInfo(rng){
 const temps=shuffle([2,2,5,5],rng)
 const boxes=shuffle(temps.map((temp,i)=>({id:i,stop:i+1,temp})),rng)
 if(boxes.every((box,i)=>box.stop===4-i))boxes.reverse()
 return boxes
}
const flavor=['Мягкость','Аромат','Густота']
const qualities=xs=>[0,1,2].map(i=>xs.reduce((v,x)=>v+(x===i?2:x===(i+2)%3?1:0),0))
const marks=['мягкость','аромат','густота']
// Price is an integer in roubles. A buyer can pay a premium for either a full
// shelf or a small trial batch. The last firm offer remains available.
function limit(m,qty){
 const fit=m.maxQ===1?1:1-abs(qty-m.goal)/max(m.goal-1,m.maxQ-m.goal)
 const premium=m.premium+round(fit*m.flex)
 return clamp(round(m.base*(100+premium-m.impatience)/100),m.low,m.high)
}
const askUnit=m=>clamp(round(m.base*m.ask/100),m.low,m.high)
const tradeCost=(m,qty)=>m.c.costTable?.[qty]?.total??m.cost*qty
function tradeAnswer(m){
 const {unit,qty}=m.offer
 const net=unit*qty-tradeCost(m,qty)
 const best=max(1,m.best)
 const willingness=limit({...m,impatience:0},qty)
 const score=clamp(net/best,0,1)*65+clamp((unit-m.low)/max(1,willingness-m.low))*35
 return answer(score,'Заявка подана. '+qty+' ящ. по '+rub(unit)+'.',{unit,qty})
}
function create(kind,c={}){
 const rng=randomFor(kind,c)
 const m={kind,c,cow:c.cow||{},weather:c.weather||{},scores:[],picks:[],feedback:'',success:false,fx:-5,flash:'',t:0}
 switch(kind){
 case 'feed':{
  const fav=m.fav=clamp(int(m.cow.favorite),0,2)
  // The cow remembers her favourite. Only the order and the tray change per serving.
  const side=1+rng(2),turn=int(c.day)+int(c.seed)+int(m.cow.id)
  const duo=fav===0?[0,side]:[0,fav]
  if(turn%2)duo.reverse()
  // Shuffle complete decks of unique sequences, per cow. Across a
  // deck boundary only the first two entries can swap, so the previous
  // deck's last card can always be reconstructed without persistent state.
  function orders(xs){
   if(!xs.length)return [[]]
   return [...new Set(xs)].flatMap(n=>{
    const rest=xs.slice();rest.splice(rest.indexOf(n),1)
    return orders(rest).map(a=>[n,...a])
   })
  }
  function daily(items,key){
   const cards=orders(items),day=max(0,int(c.day)-1),cycle=floor(day/cards.length)
   const deck=i=>shuffle(cards,randomFor(key,{seed:c.seed,day:i,cow:c.cow}))
   const batch=deck(cycle)
   if(cycle&&batch[0]===deck(cycle-1).at(-1)) [batch[0],batch[1]]=[batch[1],batch[0]]
   return batch[day%batch.length]
  }
  m.recipes=[duo,daily([0,1,2],'side'),daily([0,1,2,fav],'treat')]
  m.trays=[daily([0,1,2],'tray'),shuffle([0,1,2],rng),shuffle([0,1,2],rng)]
  for(let i=1;i<m.trays.length;i++)if(m.trays[i].join()===m.trays[i-1].join())m.trays[i].push(m.trays[i].shift())
  if(c.intro)m.recipes.pop()
  else if(c.quickFeed)m.recipes=m.recipes.slice(-1)
  m.trays.length=m.recipes.length
  m.requested=Number.isInteger(c.requested)?c.requested:fav
  m.recall=!!(c.quickFeed&&c.adult&&!c.intro)
  m.task=m.recall?['heart','wish','missing'][(turn%3+3)%3]:'heart'
  m.heart=m.recipes.map(want=>{
   const target=m.task==='heart'?fav:m.task==='wish'?m.requested:null
   // For the deduction task leave the pair visible. The only
   // absent food is discoverable even without knowing the cow.
   const slots=want.map((v,i)=>(target==null?v!==fav:v===target)?i:-1).filter(i=>i>=0)
   return slots[rng(slots.length)]
  })
  break
 }
 case 'milk':
  m.manual=Boolean(c.reduced||c.untimed)
  m.trust=clamp(int(m.cow.trust,50),0,100)
  m.hand=50;m.machine=!!c.machine;m.gold=0;m.cups=0;m.held=false
  m.hands=!!c.untimed&&!m.machine;m.strokeTime=0;m.lockedPress=null
  m.training=c.teachMilk?1:m.machine?3:0
  m.beats=c.check?3:milkSteps
  m.rhythm=milkPattern(m,m.machine?randomFor('pulse',c):rng)
  m.tempo=c.milkLevel==='hard'?1.12+rng(25)/100:1.04
  m.phase=rng(80)/80*PI*2
  m.interval=m.machine&&c.adult&&!c.check&&(int(c.day)+int(c.seed)+int(m.cow.id))%2===0?2+rng(3):0
  if(c.check){m.cups=15;m.training=0}
  break
 case 'mill':{
  const wind=clamp(int(m.weather.wind*3.1,3),2,6)
  m.winds=shuffle([max(1,wind-1),wind,wind+1],rng)
  m.sail=1;m.grain=1
  let prior=rpm(m)
  m.goals=m.winds.map((w,i)=>{
   const targets=[]
   for(let s=0;s<3;s++)for(let g=0;g<3;g++){
    const value=millSpeed(w,s,g)
    if(value>=36&&value<=100&&abs(value-(i?prior:rpm(m)))>=9)targets.push(value)
   }
   prior=targets[rng(targets.length)]
   return prior
  })
  break
 }
 case 'drive':
  m.route=paths.includes(c.route)?c.route:'short'
  m.started=!!c.routeLocked
  m.road=track(m)
  m.motion={from:132,to:132,at:0,duration:1}
  break
 case 'load':
  m.crates=c.tour?shuffle(c.tour.groups,rng):crateInfo(rng);m.selected=-1
  m.pool=!c.tour&&(!c.mode||c.mode==='pool')
  if(!c.tour&&!m.pool)m.crates=m.crates.filter(x=>x.stop<=clamp(int(c.quantity,1),1,4))
  break
 case 'lab':{
  // Each unordered four-note blend has one stable number and one unique
  // target. Sampling blends, rather than notes, prevents overusing 2+1+1.
  const profiles=[]
  for(let a=0;a<=4;a++)for(let b=0;b<=4-a;b++)
   profiles.push([...Array(a).fill(0),...Array(b).fill(1),...Array(4-a-b).fill(2)])
  const available=profiles.map((_,i)=>i).filter(i=>!c.tastes?.includes(i))
  m.taste=available[rng(available.length)]
  const notes=shuffle(profiles[m.taste],rng)
  m.target=qualities(notes)
  if(c.adult&&c.questionLevel!=='easy'&&rng(4)===1){
   m.picks=notes.slice(0,3);m.correction=true
  }
  break
 }
 case 'trade':{
  m.base=clamp(int(c.price,1500),1,1e7)
  m.cost=clamp(int(c.cost),0,1e8)
  m.high=floor(m.base*1.10)
  m.low=clamp(int(c.minUnit),Math.ceil(m.base*.95),m.high)
  m.maxQ=clamp(int(c.quantity,1),1,1e4)
  m.qty=m.maxQ
  m.ask=clamp(Math.ceil(m.low/m.base*100),100,110)
  const prefer=c.priority==='size'||rng(3)===0
  m.goal=m.maxQ===1||prefer?m.maxQ:rng(2)?1:1+rng(m.maxQ)
  m.prefersBulk=m.goal===m.maxQ
  m.flex=2+rng(4)
  m.premium=(c.priority==='price'?0:1)+rng(5);m.round=0;m.impatience=0
  m.offer={qty:m.maxQ,unit:max(m.low,m.base)}
  m.best=1
  for(let q=1;q<=m.maxQ;q++)m.best=max(m.best,limit(m,q)*q-tradeCost(m,q))
  break
 }
 default:throw new RangeError('Неизвестная мини-игра')
 }
 return m
}
function flash(m,message,ok){
 m.feedback=message;m.success=ok
}
function input(m,key,value){
 if(!Number.isFinite(value))return
 if(m.kind==='milk'&&m.manual&&key==='hand')m.hand=percent(value)
 if(m.kind==='trade'&&!m.leaving&&m.round<3&&key==='ask')m.ask=clamp(round(value),max(95,floor(m.low*100/m.base)),110)
}
// No world state, timeouts or economic RNG calls are used by the reducer.
function press(m,action){
 const i=/^pick[0-8]$/.test(action)?Number(action.slice(4)):-1
 const pick=i>=0&&i<3
 const confirm=action==='next',undo=action==='undo'
 const {scores,picks}=m,step=scores.length
 m.flash=action;m.fx=m.t;m.retry=''
 switch(m.kind){
 case 'feed':{
  const want=m.recipes[step]
  if(action==='recall'){m.recall=!m.recall;m.feedback='';return}
  if(pick||undo)m.feedback=''
  if(m.c.helper&&pick&&picks.length<want.length&&want[picks.length]!==i){
   m.retry=action;m.flash=''
   flash(m,'Попробуй еще раз. '+names[want[picks.length]]+' ждет внизу.',false)
   return
  }
  if(pick&&picks.length<want.length)picks.push(i)
  if(undo&&picks.length)picks.pop()
  const mistake=picks.findIndex((n,j)=>n!==want[j])
  if(mistake>=0)flash(m,'Проверьте место № '+(mistake+1)+'. '+(m.recall?'Можно открыть подсказку.':'Нужный продукт. '+names[want[mistake]]+'. Отмените шаг.'),false)
  if(confirm&&picks.length===want.length){
   const count=want.filter((v,k)=>picks[k]===v).length
   scores.push(100*count/want.length)
   if(scores.length===m.recipes.length)return answer(average(scores),average(scores)>=85?(m.c.quickFeed?'Узнала знакомое угощение!':'Запомнили любимый завтрак. Со следующего раза хватит одной порции.'):'Корова сыта и довольна.')
   flash(m,count===want.length?'Вкусно! Соберите следующую порцию.':'Угадано '+count+' из '+want.length+'. Проверьте порядок.',count===want.length)
   picks.length=0
  }
  break
 }
 case 'milk':{
  if(m.paused){
   if(action==='resumePulse'){m.paused=false;m.restart=m.t;m.grip=null;m.feedback=''}
   return
  }
  if(action==='explain'){m.training=1;return}
  if(action==='startMilk'){m.training=0;m.cups=m.machine?15:0;m.feedback='';return}
  if(m.training){
   if(action==='clean'){m.training=2;return}
   if(action==='prepare'){m.training=m.machine?3:0;return}
   if(m.training===3&&i>=0&&i<4){
    m.cups|=1<<i
    if(m.cups===15){m.training=0;flash(m,'Все четыре стакана на месте!',true)}
   }
   return
  }
  if(action==='hands'&&!m.machine){
   m.hands=!m.hands;m.held=false;m.grip=null;m.strokeTime=0;m.feedback=''
   return
  }
  if(action==='mode'&&!m.c.reduced){
   m.manual=!m.manual
   m.hand=50
   return
  }
  if(!confirm)return
  // In the hand game a tap always works. A comfortable squeeze earns
  // the same optional gold bonus as a precise stop on the slider.
  const diff=m.hands?(m.c.reduced||m.strokeTime>=.32?0:8):abs((m.grip??milkPosition(m,m.t))-milkGoal(m))
  m.grip=null
  const score=percent(100-3*max(0,diff-milkWidth(m)))
  scores.push(score)
  if(diff<=4)m.gold++
  const count=scores.filter(v=>v===100).length
  if(scores.length===m.beats)return answer(average(scores),'Точных попаданий '+count+' из '+m.beats+'. Золотых '+m.gold+'.',{gold:m.gold})
  if(m.interval===scores.length)m.paused=true
  flash(m,diff<=4?'Золотое попадание!':score===100?'Точно в ритм!':score>=70?'Почти в центре.':'Ловите каплю внутри рамки.',score===100)
  break
 }
 case 'mill':{
  if(i>=0&&i<6)m.feedback=''
  if(pick)m.sail=i
  if(i>=3&&i<6)m.grain=i-3
  if(!confirm)return
  const delta=rpm(m)-ideal(m),gap=abs(delta)
  const score=percent(100-max(0,gap-5)*5)
  scores.push(score)
  if(scores.length===3)return answer(average(scores),'Смололи три мешка зерна. '+(average(scores)>90?'Отличный помол!':'Еще немного практики и помол будет ровнее.'))
  flash(m,score===100?'Ровный помол! Ветер изменился.':delta>0?'Обороты были выше цели. Добавляйте зерно, чтобы замедлить жернова.':'Обороты были ниже цели. Раскрывайте крылья, чтобы ускорить жернова.',score===100)
  break
 }
 case 'drive':{
  if(!m.started){
   if(pick&&!m.c.routeLocked){m.route=paths[i];m.road=track(m)}
   if(confirm)m.started=true
   return
  }
  if(!pick)return
  const goal=m.road[step][2]
  const bays=m.road[step][3]
  const score=bays?Number(goal===i)*100:m.c.adult&&goal!==i?(i<goal?34:16):[100,68,36][goal-i]??max(0,100-50*(i-goal))
  m.motion={from:truckPosition(m).x,to:132+80*(step+1),at:m.t,duration:[1.52,1.23,.92][i],rough:i>goal}
  scores.push(score);picks.push(i)
  const clue=' Лучше выбрать '+(bays||speedNames)[goal]+'.'
  flash(m,goal===i?'Участок '+(step+1)+' пройден отлично!':(bays?'Посмотрите на указатель.':goal>i?'На этом участке можно было ехать ровнее.':'Ящики встряхнуло.')+clue,goal===i)
  if(scores.length===4)return drivingReport(m)
  break
 }
 case 'load':{
  if(m.c.helper&&i>=0&&picks.length<m.crates.length&&
     (i<4?m.crates[i]?.stop!==m.crates.length-picks.length:m.crates[m.selected]?.temp!==(i===4?2:5))){
   m.retry=action
   return
  }
  if(i>=0&&i<m.crates.length&&!picks.some(a=>a.i===i))m.selected=i
  if((i===4||i===5)&&m.selected!==-1){
   const temp=i===4?2:5
   if(picks.filter(x=>x.temp===temp).length>=2)return
   picks.push({i:m.selected,temp})
   m.selected=-1
  }
  if(undo){
   if(m.selected!==-1)m.selected=-1
   else if(picks.length)picks.pop()
  }
  if(confirm&&picks.length===m.crates.length){
   const {score,problem}=loadCheck(m)
   return answer(score,problem?problem+' Кладовщик помог все поправить.':'Груз в нужном порядке и при нужной температуре.')
  }
  break
 }
 case 'lab':{
  if(pick&&picks.length<4)picks.push(i)
  if(undo&&(!m.correction||picks.length>3))picks.pop()
  if(confirm&&picks.length===4){
   const found=qualities(picks)
   const diff=found.reduce((d,v,i)=>d+abs(v-m.target[i]),0)
   return answer(100-diff*(m.c.questionLevel==='hard'?13:m.c.questionLevel==='normal'?9:6),diff===0?'Все три свойства совпали с заданием.':'Вкус отличается от заданного.',{taste:m.taste})
  }
  break
 }
 case 'trade':{
  if(m.leaving){
   if(action==='decline')return answer(0,'Переговоры закончились без сделки.',{unit:0,qty:0})
   if(action==='stay')m.leaving=false
   return
  }
  if(action==='exit'){m.leaving=true;return}
  if(action==='agree')return tradeAnswer(m)
  if(m.round>=3)return
  if(action==='less'||action==='more')m.qty=clamp(m.qty+(action==='less'?-1:1),1,m.maxQ)
  if(!confirm)return
  const unit=askUnit(m),qty=m.qty,cap=limit(m,qty)
  m.round++
  if(unit<=cap){
   m.offer={unit,qty}
   flash(m,'Цена подходит. Сравним с другими заявками.',true)
  }else{
   const jump=(unit-cap)/m.base
   if(jump>.035)m.impatience=min(3,m.impatience+1)
   const alt=max(m.low,min(cap,limit(m,qty)-round(m.base*.01*(3-m.round))))
   if(alt>m.offer.unit||m.offer.qty!==qty)m.offer={unit:alt,qty}
   flash(m,m.round===3?'Это моя последняя цена.':m.prefersBulk&&qty<m.maxQ?'За полную партию доплачу.':'Дороговато. Вот сколько могу дать.',false)
  }
  break
 }
 }
}

// All sentence fragments and controls are owned by the scene. External labels
// are text, including the name the player gave the cow.
const shapes={
 hay:'<path fill="#a8652e" d="M2 16 17 9l29 4v21L32 42 2 37Z"/><path fill="#efa632" d="M2 16 32 20v20L2 35Z"/><path fill="#ffe399" d="M2 16 17 8l29 4-14 8Z"/><path stroke="#ffe788" stroke-width="2" d="M4 20l26 3M4 25l26 3M4 30l26 3"/><path stroke="#905126" stroke-width="3" stroke-linejoin="round" fill="none" d="M9 37V17l13-8M24 40V19l13-8"/>',
 carrot:'<path fill="#38933d" d="M28 21C15-3 29-2 30 13 35-6 47 2 37 12 53 5 48 20 32 19Z"/><path fill="#e96722" d="M3 44C7 30 15 7 26 11 52 18 19 41 3 44Z"/><path fill="#ff9e27" d="M3 44C8 21 20 6 28 13 41 20 15 41 3 44Z"/><path stroke="#ca5119" stroke-linecap="round" stroke-width="3" d="M16 19l6 4M10 31l4 3M27 30l4 3"/>',
 apple:'<path stroke="#884129" fill="none" stroke-width="4" d="M24 18Q20 8 27 2"/><path fill="#6dac38" d="M25 14Q28 2 44 7Q38 18 25 14Z"/><path fill="#cc3820" d="M24 15C-7 1 3 52 21 44Q24 42 28 44C44 50 56 1 24 15Z"/><path fill="#fb512c" d="M24 15C-1 3 1 36 18 37Q39 41 39 19Q39 11 24 15Z"/><ellipse cx="14" cy="21" rx="4" ry="6" transform="rotate(32 14 21)" fill="#ffeace"/>',
 heart:'<path d="M24 42C-19 14 14-6 24 13 34-6 67 14 24 42Z" fill="#e14b65"/><path d="M9 19Q9 11 16 12" stroke="#ffc6bc" stroke-width="4" stroke-linecap="round" fill="none"/>',
 drop:'<path d="M24 2C24 2 7 21 7 30a17 16 0 0 0 34 0C41 20 24 2 24 2Z" fill="#5db2e4" stroke="#28639a" stroke-width="2"/><path d="M25 9C10 28 8 38 23 41Q6 32 25 9Z" fill="#fff"/>',
 undo:'<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="4"><path d="M8 8V21H21M8 21a17 17 0 1 1 3 14"/></g>',
 tick:'<path d="m7 25 11 11L41 12" stroke="currentColor" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
 bloom:'<g fill="#ea6684"><circle cx="23" cy="13" r="10"/><circle cx="13" cy="23" r="10"/><circle cx="16" cy="35" r="10"/><circle cx="32" cy="35" r="10"/><circle cx="35" cy="20" r="10"/></g><circle cx="24" cy="24" r="9" fill="#fed277"/><circle cx="22" cy="22" r="4" fill="#fff6aa"/>',
 cream:'<path fill="#e6af61" stroke="#925520" stroke-width="2" d="M25 22 40 5Q47 1 46 10L30 28Z"/><ellipse cx="19" cy="30" rx="17" ry="11" transform="rotate(-22 19 30)" fill="#c08240" stroke="#915124" stroke-width="2"/><ellipse cx="18" cy="26" rx="15" ry="9" transform="rotate(-19 18 26)" fill="#fffdf2" stroke="#e9c884" stroke-width="2"/><path d="M9 28Q16 19 26 23" fill="none" stroke="#ecdcb7" stroke-width="2"/>',
 box:'<path fill="#edb75a" d="M3 12L23 5 45 12V36L23 44 3 36Z"/><path d="M23 20 45 12V36L23 44Z" fill="#b4703b"/><path d="M3 12L23 5 45 12 23 20Z" fill="#ffdc83"/><path d="M13 9 34 16V26" stroke="#fff0b8" fill="none" stroke-width="5"/>'
}
const foodIcons=['hay','carrot','apple']
const icon=k=>foodIcons.includes(k)&&typeof asset==='function'&&!document.body?.classList?.contains?.('missing-toys')?
 '<span class="mini-icon mini-fruit" aria-hidden="true" style="background-position:'+({hay:0,apple:100/3,carrot:200/3})[k]+'% 0"></span>':'<svg aria-hidden="true" class="mini-icon" viewBox="0 0 48 48">'+shapes[k]+'</svg>'
function button(key,body,cls='',disabled=false,aria='',picked){
 return '<button type="button" data-mini="'+key+'" class="mini-btn '+cls+'"'+
  (disabled?' disabled':'')+(aria?' aria-label="'+text(aria)+'"':'')+(picked==null?'':' aria-pressed="'+picked+'"')+'>'+body+'</button>'
}
const primary=(label,disabled=false)=>button('next',label,'mini-main',disabled)
const pair=(a,b)=>'<div class="mini-pair">'+a+b+'</div>'
const undo=disabled=>button('undo',icon('undo'),'mini-undo',disabled,'Отменить последний шаг')
const prompt=html=>'<p class="mini-help">'+html+'</p>'
const line=html=>'<div class="mini-line">'+html+'</div>'
const row=(items,cls='')=>'<div class="mini-row '+cls+'">'+items.join('')+'</div>'
const label=s=>'<strong class="mini-heading">'+s+'</strong>'
// The live region reads the whole row as text. Preserve a pause before the count.
const tag=s=>' <span class="mini-tag">'+s+'</span>'
function bubbles(m){
 switch(m.kind){
 case 'feed':return text(m.cow.name||'Буренка')
 case 'milk':return text(m.cow.name||'Буренка')
 case 'mill':return 'Ветер '+m.winds[m.scores.length]+' м/с'
 case 'drive':return m.started?routeNames[paths.indexOf(m.route)]:text(m.c.buyer||'Доставка')
 case 'load':return m.c.mode==='own'?'Свой фургон':m.c.mode==='hire'?'Наемный фургон':'Сборный рейс'
 case 'lab':return text(m.c.product||'Пробная партия')
 case 'trade':return text(m.c.buyer||'Магазин')
 }
}
function progress(m,title,count){
 const done=m.scores.length
 if(!count)return line(label(title))
 return line('<span>'+label(title)+'<span class="mini-count"> '+(done+1)+' из '+count+'</span></span>'+
 '<span class="mini-dots" aria-hidden="true">'+Array.from({length:count},(_,i)=>{
  const state=i<done?m.scores[i]>=85?'great':'tried':i===done?'current':''
  return '<i class="mini-dot '+(state?'mini-'+state:'')+'"></i>'
 }).join('')+'</span>')
}
function note(m,base){
 return '<p class="mini-note'+(m.feedback?' '+(m.success?'mini-nice':'mini-caution'):'')+'">'+(m.feedback||base)+'</p>'
}
// The voiced and visible directions share a single next action. No timers
// and no click handlers outside the current scene can advance a round.
function roundClue(m){
 const j=m.c.helper,n=m.scores.length,filled=m.picks.length
 if(m.kind==='feed'){
  const want=m.recipes[n]
  if(m.recall&&filled<want.length)return {target:'recall'}
  if(m.picks.some((v,i)=>want[i]!==v))return {target:'undo'}
  const next=filled===want.length
  return {target:next?'next':'pick'+want[filled],step:j?'food-'+n+'-'+filled:undefined,
   key:next?'juniorYes':j?['juniorHay','juniorCarrot','juniorApple'][want[filled]]:'nextFood'}
 }
 if(m.kind==='milk'){
  if(m.paused)return {target:'resumePulse',key:'newFast',step:'pause-'+n}
  const stage=m.training
  const target=stage===1?'clean':stage===2?'prepare':stage===3?'pick'+[0,1,2,3].find(i=>!(m.cups&1<<i)):'next'
  const regular=stage===1?'cleanMilk':stage?m.machine?'machine':'handsDemo':m.hands?n%2?'handsRight':'handsLeft':m.manual?'easyRhythm':m.machine&&!m.c.fullTank?'machine':'rhythm'
  if(j&&stage===1)return {target,key:'juniorClean',step:'clean'}
  if(j&&stage===2)return {target,key:'juniorDemo',step:'prepare'}
  if(j&&stage===3)return {target,key:'juniorMachine',step:'machine'}
  if(j&&!stage&&m.hands){
   const key=n===0?'juniorLeft':n===1?'juniorRight':n%2?'juniorRightAgain':'juniorLeftAgain'
   return {target,key,step:'hand-'+n}
  }
  if(j&&!stage&&m.manual){
   const delta=m.hand-milkGoal(m)
   const key=abs(delta)<=4?'juniorGold':!n?'juniorTapMarker':delta>0?'juniorPulseLeft':'juniorPulseRight'
   return {target,key,step:'pulse-'+n+'-'+key}
  }
  return {target,key:regular}
 }
 if(m.kind==='drive'&&j){
  if(!m.started)return {key:'chooseRoad',target:'next',step:'road'}
  const pace=m.road[n][2]
  return {key:n?['softSlow','softTurn','softRoad'][pace]:'drivePractice',target:'pick'+pace,step:'drive-'+n}
 }
 if(m.kind==='load'&&j){
  const box=m.crates[m.selected],size=m.crates.length
  const i=m.crates.findIndex(c=>c.stop===size-filled)
  const target=box?'pick'+(box.temp===2?4:5):filled===size?'next':'pick'+i
  const key=box?'juniorFull':filled===size?'juniorGood':filled?'juniorPick':'juniorLoad'
  return {key,target,step:'load-'+filled+'-'+target}
 }
}
function feedPanel(m){
 const want=m.recipes[m.scores.length],favorite=names[m.fav].toLowerCase()
 const heart=m.heart[m.scores.length]
 const sequence=want.map((v,j)=>j===heart&&(m.scores.length||m.c.quickFeed)?'heart':foodIcons[v])
 const aria=want.map((v,i)=>i===heart&&m.recall?'пропуск':names[v]).join(', ')
 const shelf='<div class="mini-order" role="img" aria-label="'+text('Порядок угощений. '+aria)+'">'+sequence.map((pic,j)=>{
  const ready=j<m.picks.length
  const ok=ready&&want[j]===m.picks[j]
  const state=ready?ok?'right':'wrong':j===m.picks.length?'step':''
  const loved=m.c.helper&&pic==='heart'&&!ready
  const item=loved?foodIcons[m.fav]:!m.recall&&m.task!=='heart'?foodIcons[want[j]]:pic
  return '<span class="mini-place '+(state?'mini-'+state:'')+'">'+(m.recall&&!ready&&pic==='heart'&&m.task!=='heart'?'<b>?</b>':icon(ready?foodIcons[m.picks[j]]:item))+
   (loved?'<em>'+icon('heart')+'</em>':ready?'<i>'+(ok?icon('tick'):'×')+'</i>':'')+'</span>'
 }).join('')+'</div>'
 const food=row(m.trays[m.scores.length].map(i=>button('pick'+i,icon(foodIcons[i])+names[i],'mini-food',m.picks.length===want.length)),'mini-ingredients')
 const who=text(m.cow.name||'корова')
 const title=m.recall?({
  heart:icon('heart')+' Что больше всего любит '+who+'? Положите это на место сердца.',
  wish:'Вспомните, что сегодня просила '+who+'. Положите угощение на место вопроса.',
  missing:'На завтрак нужны все три угощения. Какого не хватает?'
 })[m.task]:
  m.task==='wish'?'Сегодня '+who+' просила '+names[m.requested].toLowerCase()+'. Соберите порцию по образцу.':
  m.task==='missing'?'На место вопроса положите '+names[want[heart]].toLowerCase()+'. Соберите порцию по образцу.':
  'Слева направо. '+icon('heart')+' Любимое угощение. '+names[m.fav]+'.'+(m.c.adult&&!m.c.quickFeed?' Просьба дня. '+names[m.requested]+'.':'')
 return progress(m,'Порция',m.recipes.length)+prompt(title)+shelf+food+
 (m.c.quickFeed&&m.c.adult&&!m.c.intro?button('recall',m.recall?'Подсказка':'Вспомнить самому','mini-text'):'')+
 note(m,m.picks.length===want.length?'Порция готова, пора угощать!':m.picks.length?'Теперь добавьте следующий кусочек.':m.recall?'Соберите завтрак слева направо.':'Сначала '+names[want[0]].toLowerCase()+'. Нажмите или перетащите в кормушку.')+
 pair(undo(!m.picks.length),primary((m.c.helper?icon('tick'):'')+'Угостить',m.picks.length!==want.length))
}
function gauge(start,width,pos,manual=false,gold=false){
 return '<div class="mini-scale">'+
 '<div class="mini-groove"><i class="mini-window" style="left:'+start+'%;width:'+width+'%"></i>'+
 (gold?'<i class="milk-gold" style="left:'+(start+width/2-4)+'%"></i>':'')+
 '<i class="mini-pointer" style="left:'+pos+'%"></i></div>'+
 (manual?'<input type="range" min="0" max="100" step="1" data-slide="hand" aria-label="Положение капли" value="'+pos+'">':'')+
 '</div>'
}
function milkPanel(m){
 const center=milkGoal(m),d=milkWidth(m),from=center-d,to=center+d
 const badge=(id,label)=>m.c.helper&&m.c.picture?m.c.picture(id,label):label
 const smallSkip=button('startMilk','Я знаю, к дойке','mini-text')
 if(m.training===1)return label('Начнем с чистоты')+prompt('Моем руки, очищаем и насухо вытираем вымя. Первые струйки проверяем в отдельной чашке.')+
  button('clean',badge('wash','Подготовить корову'),'mini-main')+smallSkip
 if(m.training===2)return label(m.machine?'Знакомимся с аппаратом':'Две руки, один ритм')+
  prompt(m.machine?'Четыре стакана по очереди создают и снимают давление. Установите их, а потом следите за ровным пульсом.':'Мягко сжимаем пальцы сверху вниз и отпускаем. Не тянем! Пока одна рука отдыхает, работает другая.')+
  button('prepare',badge('bucket',m.machine?'Установить аппарат':'Начать дойку'),'mini-main')+smallSkip
 if(m.training===3)return label('Закрепите четыре стакана')+row([0,1,2,3].map(i=>button('pick'+i,(m.cups&1<<i)?'✓':String(i+1),'mini-cup',!!(m.cups&1<<i),'Стакан '+(i+1))))+smallSkip
 if(m.paused)return progress(m,'Пульс',m.beats)+prompt('Пауза аппарата. Дайте давлению выровняться.')+
  note(m,'Следующая серия начнется с новой метки.')+button('resumePulse','Продолжить серию','mini-main')
 const hand=m.scores.length%2?'Правая':'Левая'
 if(m.hands){
  const keys=['Левая','Правая'].map((name,i)=>{
   const active=i===m.scores.length%2
   return button(active?'next':'rest',icon('drop')+'<span>'+name+'</span>','squeeze'+(active?' live':''),!active,name+' рука')
  }).join('')
  return progress(m,'Капля',milkSteps)+prompt('Руки работают по очереди. Сожмите и отпустите каплю.')+
   '<div class="two-hands">'+keys+'</div>'+
   note(m,m.c.reduced?'Нажимайте на активную каплю.':'Удерживайте до золотого блеска, и молока будет чуть больше.')+
   pair(button('explain','Как доить?','mini-text'),button('hands','Со шкалой','mini-text'))
 }
 return progress(m,m.c.check?'Проверка':m.machine?'Пульс':'Такт',m.beats)+prompt(m.manual?'Передвиньте каплю в рамку. Ромб в центре отмечает точное попадание.':m.machine?'Дайте импульс, когда капля окажется в рамке.':'Когда капля окажется в рамке, сожмите и отпустите.')+
 '<div class="mini-sync">'+gauge(from,d*2,milkPosition(m,m.t),m.manual,true)+
 (m.manual?line('<span>Цель '+from+'–'+to+'</span><output data-read="hand">'+m.hand+'</output>'):'')+
 '</div>'+note(m,m.c.fullTank?'Для всей прибавки мало места. Точность по-прежнему дает опыт.':m.c.check?'Три точных импульса для всего стада.':m.interval&&m.scores.length<m.interval?'Пауза после импульса № '+m.interval+'. Следите за меткой.':'Для золотого попадания ловите каплю в центре метки.')+
 primary((m.c.helper&&m.manual?icon('drop'):'')+(m.machine?'Дать импульс':hand+' рука · Сжать'))+
 '<div class="milk-options">'+button('explain','Как доить?','mini-text')+(m.machine?'':button('hands','Две руки','mini-text'))+
  (m.c.reduced?'':button('mode',m.manual?'В ритме':'Без таймера','mini-text'))+'</div>'
}
function millPanel(m){
 const speed=rpm(m),target=ideal(m)
 const group=(title,values,start,current)=>'<div class="mini-tuner"><b>'+title+'</b>'+row(values.map((v,i)=>button('pick'+(start+i),v,'mini-preset',false,title+' — '+v,i===current)))+'</div>'
 return progress(m,'Мешок',3)+prompt('Крылья ускоряют жернова, зерно замедляет. Настройте помол под ветер.')+
 '<div class="mini-sync">'+line('<span>Цель '+(target-5)+'–'+(target+5)+'</span>'+tag(speed+' об/мин'))+
 gauge((target-5)/1.3,10/1.3,speed/1.3)+'</div>'+
 group('Крылья',['⅓','⅔','Целиком'],0,m.sail)+group('Зерно',['Мало','Средне','Много'],3,m.grain)+
 note(m,abs(speed-target)<=5?'Скорость в норме. Зерно готово к помолу.':speed<target?'Раскройте крылья или убавьте зерно.':'Сложите крылья или прибавьте зерно.')+
 primary('Смолоть зерно')
}
const paceSigns=['M0 -18L-20 17H20Z','M-4 -21C-32 5 32 -6 4 21','M0 -21V21']
const paceWords=['Внимание','Повороты','Прямая']
function paceSign(i){
 const path='<path d="'+paceSigns[i]+'"'
 const mark=i?path+' fill="none" stroke="#eee2bf" stroke-width="25"/>'+path+' fill="none" stroke="#394759" stroke-width="22"/>'+path+' fill="none" stroke="white" stroke-dasharray="4 3" stroke-width="2"/>':
  path+' fill="#fffad9" stroke="#ed5d34" stroke-width="4" stroke-linejoin="round"/><path d="M0 -5V4" stroke="#404545" stroke-width="4" stroke-linecap="round"/><circle cy="10" r="2" fill="#404545"/>'
 return '<svg aria-hidden="true" class="pace-sign" viewBox="-33 -28 66 56"><rect x="-32" y="-27" rx="9" width="64" height="54" fill="#1c6f78" stroke="#fffefa" stroke-width="3"/>'+mark+'</svg>'
}
function drivePanel(m){
 if(!m.started){
  const options=paths.map((id,i)=>{
   const rate=m.c.rates?.[id]
   const info=rate?'<b>'+rub(int(rate.freight))+'</b><small>'+int(rate.minutes)+' мин. Качество '+int(rate.quality)+'</small>':''
   const art=m.c.roadIcon?.(id)||''
   return button('pick'+i,art+'<span><b>'+routeNames[i]+'</b><small>'+routes[id]+'</small></span><span>'+info+'</span>','mini-route',false,'',m.route===id)
  }).join('')
  const weather=m.weather.snow||m.weather.rain||m.weather.fog?'Непогода замедлит путь по грунту.':m.weather.temp>22?'Шоссе защитит груз от жары.':'Сравните время и цену поездки.'
  const warning=m.c.rates?.[m.route]?.why
  return label('Где потренируемся?')+prompt(weather)+options+
   (warning?prompt(text(warning)):note(m,'Скидка для выбранной дороги. Рейс подтвердим отдельно.'))+primary((m.c.helper&&m.c.picture?m.c.picture('ride','Начать тренировку'):'Начать тренировку'))
 }
 const [name,hint,pace,bays]=m.road[m.scores.length]
 if(bays)return progress(m,'Участок',4)+label(name)+prompt(hint)+
  row(bays.map((title,i)=>button('pick'+i,title,'mini-pace')))+note(m,'Выберите подходящий указатель.')
 return progress(m,'Участок',4)+line(label(name)+'<span class="pace-now" aria-label="Знак · '+paceWords[pace]+'">'+paceSign(pace)+'</span>')+prompt(hint)+
 row(speedNames.map((speed,i)=>button('pick'+i,paceSign(i)+speed,'mini-pace')))+
 note(m,'Выберите темп по знаку у дороги.')
}
function loadPanel(m){
 const filled=m.picks.length,check=loadCheck(m)
 const order=row(m.crates.map((crate,i)=>{
  const used=m.picks.findIndex(q=>q.i===i)
  if(m.c.tour)return button('pick'+i,'<b>'+text(crate.buyer)+'</b><small>'+text(crate.product)+', '+crate.qty+' ящ.</small><b>+'+crate.temp+' °C</b>',
   'mini-crate delivery-group'+(used>=0&&used===check.bad?' mini-misplaced':''),used!==-1,crate.buyer+', плюс '+crate.temp+' градусов',m.selected===i)
  return button('pick'+i,(used!==-1&&used!==check.bad?icon('tick'):icon('box'))+(m.c.helper?'<em>'+icon(crate.temp===2?'drop':'bloom')+'</em>':'')+'<b>№ '+crate.stop+'</b><small>+'+crate.temp+' °C</small>',
   'mini-crate'+(m.c.helper?' store-'+crate.temp:'')+(used>=0&&used===check.bad?' mini-misplaced':''),used!==-1,((m.pool?'Ящик для остановки ':'Груз номер ')+crate.stop)+', плюс '+crate.temp+' градусов',m.selected===i)
 }))
 const chambers=row([2,5].map((temp,i)=>{
  const content=m.picks.filter(x=>x.temp===temp)
  return button('pick'+(i+4),(m.c.helper?icon(temp===2?'drop':'bloom'):'')+'<b>+'+temp+' °C</b><span>'+[0,1].map(k=>content[k]?'№ '+m.crates[content[k].i].stop:'·').join(' / ')+'</span>','mini-zone mini-zone'+i,m.selected<0||content.length===2,'Отсек плюс '+temp+' градусов, занято '+content.length+' из 2')
 }))
 const size=m.crates.length
 const next=size-filled,box=m.crates[m.selected]
 const info=check.problem?check.problem+' Стрелка отменяет последний шаг.':
  filled===size?'Все на месте, можно закрывать кузов.':m.c.tour?
   (box?'Выберите отсек по температуре на этикетке.':'У двери должен оказаться груз для ближайшего магазина.'):box?box.stop!==next?'Сначала нужен № '+next+'. Смените груз.':'Выберите отсек +'+box.temp+' °C.':'Выберите груз № '+next+'.'
 const instruction=m.c.tour?'Сначала положите груз для последней остановки. Порядок поездки. '+m.c.tour.groups.map(g=>text(g.buyer)).join(' → ')+'.':m.pool?'Наш адрес первый, поэтому наш груз № 1 ставим у двери последним. Начните с № 4.':
  size===1?'У ящика на этикетке указана температура хранения.':
  (m.c.quantity>size?'Разделили заказ на 4 группы. ':'')+'У двери нужен № 1. Начните с № '+size+' и сверьте температуру.'
 return line(label('Порядок погрузки')+tag(filled+' из '+size))+
 prompt(instruction)+order+chambers+note({...m,feedback:check.problem||box&&box.stop!==next?info:'',success:false},info)+pair(undo(!filled&&m.selected<0),primary((m.c.helper?icon('tick'):'')+'Закрыть кузов',filled!==size))
}
function labPanel(m){
 const amounts=qualities(m.picks)
 const profile=flavor.map((name,i)=>{
  const n=amounts[i],target=m.target[i],state=n===target?'mini-perfect':n>target?'mini-excess':''
  return '<div class="mini-sample '+state+'"><span>'+name+'</span><div class="mini-swatch"><i style="width:'+n*12.5+'%"></i><b style="left:'+target*12.5+'%"></b></div><strong>'+n+' / '+target+'</strong></div>'
 }).join('')
 const switches=row(['Мягче','Ярче','Гуще'].map((v,i)=>
  button('pick'+i,icon(['drop','bloom','cream'][i])+'<b>'+v+'</b><small>+1 '+flavor[(i+1)%3].toLowerCase()+'</small>',
   'mini-tone',m.picks.length===4,v+', плюс 2 к шкале «'+flavor[i]+'», плюс 1 к шкале «'+flavor[(i+1)%3]+'»')
 ))
 const summary=m.picks.length?'Добавили '+marks[m.picks.at(-1)]+'. Сверьте полоски с метками.':'У каждой нотки свой оттенок во флаконе.'
 return line(label('Профиль вкуса')+tag(m.picks.length+' из 4'))+
 prompt((m.correction?'В основе уже три нотки. Выберите последнюю. ':'Смешайте четыре нотки. ')+'Каждая усилит свое свойство на 2, соседнее на 1.')+
 '<div class="mini-levels">'+profile+'</div>'+switches+
 note(m,m.picks.length===4?amounts.every((v,i)=>v===m.target[i])?'Идеальное совпадение!':'Можно изменить образец до дегустации.':summary)+
 pair(undo(m.picks.length<=(m.correction?3:0)),primary('Проверить вкус',m.picks.length!==4))
}
function quoteLine(m,unit,qty){
 const gross=unit*qty,net=gross-tradeCost(m,qty),q=m.c.costTable?.[qty],f=q?.forecast
 return '<span>'+qty+' ящ. по '+rub(unit)+'</span><strong>'+rub(gross)+'</strong>'+
  (q||m.cost?'<small>До расходов на рейс '+(net>0?'+':'')+rub(net)+'</small>':'')+
  (q?'<small>Со склада '+q.ready+' за '+rub(q.stock)+'. '+(q.queued?'В работе '+q.queued+' за '+rub(q.waitingCost)+'. ':'')+
   (q.missing?(q.select?'Отборный выпуск ':'Выпуск ')+q.missing+' за '+rub(q.make)+'.':'')+
   (q.raw?' Для '+q.raw+' л заложено около '+rub(q.estimate)+'. Закупка '+q.litres+' л за '+rub(q.purchase)+'.':'')+
   (q.why?' '+text(q.why)+'.':'')+'</small>':'')+
  (f?'<small>К сроку '+f.possible+' из '+qty+' без закупки.'+(f.extra?' С докупкой на '+rub(f.extra)+' получится '+f.withBuy+'.':'')+
    (q.risk?' В резерве других заказов '+q.risk+' л.':'')+
    ' Штраф за срыв '+rub(m.c.fine(unit,qty))+'.</small>':'')
}
function priceDelta(m,unit){
 const delta=round((unit/m.base-1)*100)
 return delta?'На '+abs(delta)+'% '+(delta>0?'выше':'ниже'):'Стартовая'
}
function offerText(m){
 if(m.feedback)return m.feedback
 if(m.goal>1&&!m.prefersBulk)return 'На полке места на '+m.goal+' ящ. За такую партию доплатим.'
 return m.prefersBulk?(m.maxQ===1?'Для пробы возьму один ящик. Какую цену предложите?':'Мне нужна полная партия. За объем готова доплатить.'):'Хочу взять на пробу. Небольшую партию куплю дороже.'
}
function tradePanel(m){
 const unit=askUnit(m),o=m.offer
 if(m.leaving)return label('Завершить торги?')+prompt('Сегодня поучаствовать еще раз не получится. Можно вернуться к переговорам.')+
  pair(button('decline','Отказаться','mini-cancel'),button('stay','Вернуться','mini-main'))
 let html=line(label(text(m.c.product||'Заказ магазина'))+tag('Торг '+m.round+' / 3'))
 if(m.round<3){
  const q=m.maxQ===1?'':pair(button('less','−','mini-qty',m.qty===1,'На ящик меньше'),'<span>'+m.qty+' ящ.</span>'+button('more','+','mini-qty',m.qty>=m.maxQ,'На ящик больше'))
  html+='<div class="mini-deal">'+line('<b>Ваша цена<small class="mini-delta">'+priceDelta(m,unit)+'</small></b>'+q)+
   '<input class="mini-bid" data-slide="ask" type="range" min="'+max(95,floor(m.low*100/m.base))+'" max="110" step="1" value="'+m.ask+'" aria-label="Цена в процентах от исходной" aria-valuetext="'+rub(unit)+' за ящик">'+
   '<div class="mini-quote" data-read="bid">'+quoteLine(m,unit,m.qty)+'</div>'+
   button('next','Предложить','mini-counter',o.unit===unit&&o.qty===m.qty)+'</div>'
 }
 return html+'<div class="mini-deal mini-accepted"><b>Предложение магазина</b>'+
  '<div class="mini-quote">'+quoteLine(m,o.unit,o.qty)+'</div></div>'+
  note({...m,feedback:''},'Заказ станет обязательным при победе. Срок до завтрашнего вечера.')+
  pair(button('exit','Отказаться','mini-cancel'),button('agree','Подать заявку на '+o.qty+' ящ.','mini-main',false,'Подать заявку. '+o.qty+' ящ. по '+rub(o.unit)))
}
const views={feed:feedPanel,milk:milkPanel,mill:millPanel,load:loadPanel,drive:drivePanel,trade:tradePanel,lab:labPanel}

// World space is 540 × 210. Mechanics and hit areas live in the DOM so they
// remain operable with a keyboard, large text or a static canvas.
const contours=new Map()
function path(d){
 let p=contours.get(d)
 if(!p){p=new Path2D(d);contours.set(d,p)}
 return p
}
function shape(g,d,color,border,width=1){
 const p=path(d)
 if(color){g.fillStyle=color;g.fill(p)}
 if(border){g.strokeStyle=border;g.lineWidth=width;g.stroke(p)}
}
function grad(g,x,y,X,Y,...colors){
 const p=g.createLinearGradient(x,y,X,Y)
 colors.forEach((c,k)=>p.addColorStop(k/(colors.length-1),c))
 return p
}
function box(g,x,y,w,h,r,ink,edge,s=1){
 g.beginPath();g.roundRect(x,y,w,h,r)
 if(ink){g.fillStyle=ink;g.fill()}
 if(edge){g.strokeStyle=edge;g.lineWidth=s;g.stroke()}
}
function oval(g,x,y,a,b,ink,angle=0){
 g.fillStyle=ink;g.beginPath();g.ellipse(x,y,a,b,angle,0,PI*2);g.fill()
}
function stroke(g,x,y,X,Y,color,w=1){
 g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=color;g.lineWidth=w;g.stroke()
}
function shadow(g,x,y,w,h){
 g.save();g.translate(x,y);g.scale(w,h)
 const v=g.createRadialGradient(0,0,0,0,0,1)
 v.addColorStop(0,'#2e251bbc');v.addColorStop(1,'#35231b00')
 oval(g,0,0,1,1,v);g.restore()
}
function shine(g,x,y,r){
 if(r<.1)return
 stroke(g,x-r,y,x+r,y,'#fff9bd',r*.48)
 stroke(g,x,y-r,x,y+r,'#fffea4',r*.44)
 oval(g,x,y,r*.32,r*.32,'white')
}
function dust(g,t){
 for(let i=0;i<29;i++){
  const x=(i*83.31+t*1.72)%540,y=(i*123.13+11*sin(i+t*.51)+t*2+12)%195
  const d=.5+.49*sin(t*1.6+i)
  oval(g,x,y,.66+d,1+d,'rgba(255,248,183,'+d*.72+')')
 }
}
function sky(g,m){
 const {snow=0,fog=0,night=0}=m.weather
 const t=m.t,rain=clamp((m.weather.rain||0)*(.92+.22*sin(t*.83)+.13*cos(t*1.64)))
 if(night||rain||fog||snow)box(g,0,0,540,210,0,grad(g,0,0,0,210,
  'rgba(14,37,81,'+clamp(night*.68+rain*.4+snow*.31+fog*.29)+')',
  'rgba(46,63,119,'+clamp(night*.52+rain*.24+snow*.13)+')'))
 if(fog)box(g,0,0,540,210,0,'rgba(244,248,255,'+fog*.43+')')
 for(let i=0;i<rain*125;i++){
  const depth=.65+(i%7)*.114,x=(i*197.8+i*i*.1-(t*47*depth)%551+551)%551,y=(i*7.25+t*264*depth)%243-20
  stroke(g,x,y,x-4*depth,y+16*depth,'#e4f6ffb5',depth)
 }
 for(let i=0;i<snow*113;i++){
  const x=(i*89.7+14*sin(t+i)*.8+t*12)%547,y=(i*33+t*(25+i%11))%216-3
  oval(g,x,y,1+i%3*.5,1+i%3*.5,'#f2fbffeb')
 }
}
// Weather in the small scenes is rendered at the stage resolution. The
// indoor scenery is clipped to the door or glass, behind actors and tools.
function lamplight(g,x,y,r,amount){
 if(amount<.02)return
 const c=g.createRadialGradient(x,y,1,x,y,r)
 c.addColorStop(0,'rgba(255,245,170,'+amount*.89+')')
 c.addColorStop(.28,'rgba(255,192,73,'+amount*.39+')')
 c.addColorStop(1,'#ffac3700')
 oval(g,x,y,r,r,c)
}
function stageAir(g,m){
 const {season=0,rain=0,snow=0,night=0,wet=0,fog=0}=m.weather
 const winter=season===3,t=m.t,dark=clamp(night+.49*rain+.28*snow+.18*fog)
 const outdoors=['feed','mill','drive'].includes(m.kind)
 if(outdoors){
  if(winter&&!m.garden){
   const y=m.kind==='drive'?144:m.kind==='mill'?104:126
   box(g,0,0,540,210,0,grad(g,0,y-42,0,190,'#deebf835','#effaff95','#d8ecffbd'))
   for(let i=0;i<43;i++)oval(g,i*56%553,y+(i*23%77),10+i%18,2+i%3,'#ebf6ff9e')
  }else if(season===2){
   box(g,0,58,540,152,0,grad(g,0,58,0,210,'#ec981900','#dc710f53'))
   for(let i=0;i<12;i++){
    const u=t/7+.783*i,x=(t*18+128.3*i+20*sin(u*19))%570-12,y=(u%1)*225-8
    oval(g,x,y,3.6,1.6,i%2?'#c87433':'#eda132',u*24)
   }
  }
  if(m.kind==='drive'&&m.started)landmarks(g,m,roadFeature)
  if(wet&&!winter){
   g.save();g.globalAlpha=wet
   const xs=m.kind==='mill'?[40,465]:[59,332,461]
   const shift=m.kind==='drive'?tripFrame(m).camera:0
   xs.forEach((x,i)=>{
    if(shift)x=(x+40+610-shift%610)%610-40
    const y=(m.kind==='drive'?169:177)+7*(i%2)
    oval(g,x,y,34*wet,5*wet,'#48667483')
    oval(g,x,y,32*wet,4*wet,'#aed2e7bc')
    if(rain)for(let j=0;j<4;j++){
     const a=(t*1.67+i*.6+j*.36)%1
     g.strokeStyle='rgba(231,245,255,'+(1-a)+')';g.lineWidth=1.15
     g.beginPath();g.ellipse(x+(j*11-15)*wet,y+sin(j*7)*2,1+a*7,.6+a*1.2,0,0,2*PI);g.stroke()
    }
   })
   g.restore()
  }
  if(!night&&!winter&&!rain&&!snow)return
  if(night>.42&&!snow&&!rain)for(let i=0;i<19;i++)shine(g,11+i*182.3%519,6+i*3.2%41,1.2+.54*sin(t*1.2+i))
  return
 }
 const milk=m.kind==='milk',lab=m.kind==='lab',shop=m.kind==='trade'
 const [x,y,w,h]=milk?[196,29,151,112]:lab?[151,-4,232,97]:shop?[401,34,115,86]:[336,7,94,48]
 if(shop||m.kind==='load'){
  box(g,x-6,y-6,w+12,h+13,4,'#7d6544','#fceab1',1.6)
  box(g,x,y,w,h,1,grad(g,0,y,0,y+h,'#8fcef9','#e8f5e0','#94bc59'))
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
  for(let j=0;j<4;j++)oval(g,x+j*w/3,y+h*.99,w*.45,h*(.31+.06*sin(j*7)),winter?'#d0e8ef':['#6ca153','#73b056','#c78433'][season],j*.17)
  for(let i=0;i<5;i++){
   const u=x+7+i*w/5,b=y+h*.83+sin(7*i)*5
   stroke(g,u,b,u,b-13,'#67462c',2)
   oval(g,u+sin(t+i),b-14,6,10,winter?'#6c9989':season===2?'#cd823a':'#448544')
  }
  g.restore()
 }
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip()
 if(m.garden){
  const image=m.garden,sw=image.width/2,sh=image.height/2
  g.drawImage(image,(season%2+.06)*sw,(floor(season/2)+.024)*sh,sw*.88,sh*.69,x,y,w,h)
 }
 if(!m.garden&&season===2)box(g,x,y,w,h,0,'#e8812742')
 if(!m.garden&&winter)box(g,x,y,w,h,0,grad(g,0,y,0,y+h,'#d4e3fb39','#def2ffc9'))
 if(rain||snow||night)box(g,x,y,w,h,0,grad(g,0,y,0,y+h,'rgba(38,71,103,'+clamp(dark*.79)+')','rgba(60,97,123,'+dark*.4+')'))
 sky(g,m)
 if(rain){
  // Extra close streaks on glass, with independent speeds.
  for(let i=0;i<rain*40;i++){
   const u=x+(i*57.1)%w,v=y+((i*7+t*(81+17*(i%6)))%(h+12))-10
   stroke(g,u,v,u-2,v+8+i%6,'#e0f2ffca',1.24)
  }
 }
 if(night>.3){
  for(let i=0;i<5;i++)lamplight(g,x+20+i*21,y+h*.62+2*sin(i),5,night)
 }
 g.restore()
 if(!milk){
  const rows=lab?4:2
  for(let i=1;i<rows;i++)stroke(g,x+w*i/rows,y,x+w*i/rows,y+h,lab?'#387667':'#b29464',lab?4:3)
  if(lab||shop)stroke(g,x,y+h*.53,x+w,y+h*.53,lab?'#387667':'#b29464',3)
 }
 if(dark){
  if(milk)lamplight(g,67,34,110,dark*.65)
  if(shop)lamplight(g,140,15,135,dark*.74)
  if(m.kind==='load')for(const x of [145,406])lamplight(g,x,25,74,dark)
 }
}
function snack(g,i,x,y,k,angle){
 g.save();g.translate(x,y);g.rotate(angle);g.scale(k,k)
 if(i===0){
  box(g,-16,-10,32,21,3,grad(g,0,-10,0,11,'#fff69a','#eaa330','#b87722'),'#945526')
  for(let j=0;j<11;j++)stroke(g,-15,j*1.8-10,12+(j%5),j*1.8-9,'#ffe165ac')
  for(const dx of [-9,10])stroke(g,dx,-10,dx,10,'#8c5128',2.6)
 }else if(i===1){
  shape(g,'M0 -6Q-11 -14 -6 -18Q-3 -19 0 -11Q0 -24 5 -23Q10 -22 5 -12Q13 -17 14 -12Q15 -9 3 -5Z','#529632','#276332')
  shape(g,'M-9 -5Q-9 -11 6 -9Q14 -9 1 18Q-3 24 -9 -5Z',grad(g,-6,4,9,4,'#ffb127','#ff7918','#df491e'),'#b45c20')
  stroke(g,-7,-3,-2,-3,'#be4a19',1.7);stroke(g,3,4,6,4,'#be4a19',1.5)
 }else{
  stroke(g,1,-10,4,-19,'#692d1d',2.5)
  oval(g,7,-13,7,3.4,'#60ac3e',-.51)
  shape(g,'M0 -10C-19 -21 -18 15 -3 13Q-1 12 3 13C18 17 23 -18 0 -10Z',grad(g,0,-13,7,12,'#ff8762','#fe4022','#a91d2d'),'#a4372c')
  oval(g,-6,-5,2.2,3.7,'#ffeece',.44)
 }
 g.restore()
}
function meadow(g,m,age){
 const t=m.t,waiting=m.picks.length
 const chewing=m.flash==='next'&&age<1.55
 const feeding=chewing?min(1,.52+.5*sin(PI*age/1.55)):waiting?.34+.17*sin(t*1.9):.04
 const happy=m.success&&age<2.2&&m.flash==='next'
 shadow(g,307,193,80,13)
 box(g,246,151,120,24,6,'#91451b','#61270e',2)
 box(g,250,155,112,15,4,'#58361b')
 const current=chewing?m.recipes[m.scores.length-1]:m.picks
 for(let j=0;j<current.length;j++){
  const slot=m.trays[m.scores.length]?.indexOf(current[j])??1
  const drop=j===current.length-1&&m.flash.startsWith('pick')?1-clamp(age/.47):0
  snack(g,current[j],267+j*25+drop*(m.dropX!=null?m.dropX-267-j*25:slot*163-172-j*25),160-sin(drop*PI)*78+34*drop,
   chewing?.93*(1-clamp(age/1.55))+.01:.91+.23*drop,-.5+j*.42+3.5*drop)
 }
 PastureArt.cow(g,int(m.cow.id),220,184,1.73,t,1,0,feeding,0,happy,m.cow,chewing?'eat':'idle')
 g.save();g.translate(305,172)
 for(let i=0;i<2;i++)box(g,i?37:-42,7,10,17,2,'#6e3617')
 shape(g,'M-59 -9H62L55 16H-52Z',grad(g,0,-9,0,16,'#ad5c22','#ec9b45','#ae571c'),'#743f20',1.5)
 stroke(g,-54,4,58,4,'#7c371f',1.5)
 stroke(g,-54,6,56,6,'#ffe99475')
 box(g,-63,-13,129,7,2,'#f7b85c','#8d4921',1.3)
 stroke(g,-59,-12,63,-12,'#ffedb1',1.7)
 for(const side of [-1,1]){
  stroke(g,side*48,-10,side*44,16,'#59452e',6)
  stroke(g,side*47,-10,side*43,13,'#806952',2)
  oval(g,side*48,-8,1,1,'#fff2bc')
 }
 g.restore()
 if(!m.weather.rain&&!m.weather.snow&&m.weather.season!==3&&!(m.weather.night>.5)){
  const x=386+50*cos(.8*t)+sin(t*1.53)*15,y=89+27*sin(t)+cos(t*1.6)*12
  const r=2+4*abs(sin(t*9.5))
  g.save();g.translate(x,y);g.rotate(sin(t*1.22)*.6)
  for(const d of [-1,1]){
   oval(g,r*d,-2,r,8,'#eb8524',d*.57)
   oval(g,r*d,1,r*.7,5,'#ffcf4a',d*.24)
  }
  oval(g,0,0,1.3,5,'#693114');g.restore()
 }
 if(!m.weather.rain&&!m.weather.snow)dust(g,t)
 if(m.garden&&m.weather.night>.15)lamplight(g,435,84,46,m.weather.night*.9)
 sky(g,m)
}
function glass(g,x,y,scale,level,fill,t,kind){
 g.save();g.translate(x,y);g.scale(scale,scale)
 const bottle=kind==='milk'
 const contour=bottle?
 'M-14 -83L-14 -67C-14 -59 -30 -58 -30 -43V-7Q-30 0 -23 0H23Q30 0 30 -7V-43C30 -58 14 -59 14 -67V-83Z':
 'M-10 -90V-60L-36 -14Q-43 0 -28 0H28Q43 0 36 -14L10 -60V-90Z'
 const glass=grad(g,-35,0,35,0,'#91babae6','#ffffffc2','#7ca1be64','#dff1ff9f','#5479a2dc')
 shadow(g,0,1,44,7)
 shape(g,contour,glass,'#587376',2.4)
 g.save();g.clip(path(contour))
 const y0=-(bottle?68:58)*level
 if(level>.002){
  g.beginPath();g.moveTo(-45,3)
  for(let x=-45;x<=45;x+=2)g.lineTo(x,y0+sin(x*.19+t*4)*1.35)
  g.lineTo(45,3);g.closePath()
  g.fillStyle=Array.isArray(fill)?grad(g,-33,-50,32,-5,...fill):fill;g.fill()
  oval(g,0,y0,36,2.5,'#ffffffa1')
  for(let i=0;i<9;i++){
   const f=(i*.12+t*(.44+i*.005))%1
   oval(g,cos(i*18.3+t*.77)*(21-i*.31),y0*f,1+.86*f,1+.88*f,'#fffc')
  }
 }
 box(g,-25,-58,8,54,4,'#ffffff86')
 box(g,-21,-50,2,33,1,'#fff')
 if(bottle)for(let i=1;i<7;i++)stroke(g,10,-11*i,19-(i%2)*4,-11*i,'#27546ca8',1.5)
 g.restore()
 shape(g,contour,null,'#f1ffffd4',1.4)
 const rad=bottle?17:13,top=bottle?-86:-91
 box(g,-rad,top,rad*2,6,2,grad(g,-rad,0,rad,0,'#6996b5','#fff','#6aa5af','#fefff6','#81abb8'),'#4f798e')
 oval(g,0,top,rad-.5,2.5,'#9cb6c8')
 oval(g,0,top,rad-2,1.5,'#505962')
 if(bottle){
  shape(g,'M-7 -41Q-20 -24 -7 -23Q6 -24 -7 -41Z','#3679ac','#fffad7',1.6)
 }
 g.restore()
}
// Milk is drawn from live joint positions. All contours are local to a single
// hand and mirrored, so the thumb meets the top first and the palm never pulls down.
const easeMilk=x=>clamp(x)**2*(3-2*clamp(x))
function milkingHand(g,d,close,t){
 const ink='#28596c',c=easeMilk(close),open=1-c
 g.save();g.scale(d,1)
 g.translate(28+open*8,68+open*(1.35*sin(t*2.1+d)))
 const glove=grad(g,0,-24,-1,33,'#e7ffff','#9edee6','#61b9ce','#3392b2','#2e718b')
 // Sleeve, placket, folded cuff and palm behind the fingers.
 shape(g,'M49 2 C79 -1 112 14 169 47 L166 102 Q127 75 92 56 Q59 39 37 36 Z',grad(g,67,3,50,50,'#ffed9d','#ffbc44','#de7620','#a95322'),'#99441f',1.8)
 shape(g,'M104 19Q92 34 95 54M119 27Q107 39 109 64M66 28Q98 31 154 73',null,'#8d391c44',3)
 shape(g,'M114 32Q141 41 160 56M88 17Q79 18 80 39',null,'#fff7b36c',3)
 shape(g,'M-4 -15 Q9 -30 32 -14 Q44 -6 69 -5 Q81 -1 76 14 L65 40 Q60 46 38 32 Q24 30 7 26 Q-9 19 -16 -2 Q-16 -12 -4 -15Z',glove,ink,2)
 shape(g,'M49 0Q58 2 58 9M48 5Q49 8 49 11M35 26Q45 22 51 24',null,'#3486a37f',1.6)
 shape(g,'M72 -8 Q80 -7 88 -1 Q94 4 85 23 Q81 40 70 49 Q59 45 54 40 Q65 27 66 10Q67 -4 72 -8Z',glove,ink,1.7)
 shape(g,'M75 -4Q83 -2 85 2Q82 18 73 30',null,'#e6ffff',1.6)
 // Four individually hinged fingers. Tip overlap hides the teat in a full grip.
 for(let i=3;i>=0;i--){
  const bend=easeMilk((close-i*.125)*1.9)
  const x=-4+7*i/3+(1-bend)*(7+i*2)-5*bend
  g.save();g.translate(x,-12+i*11.2);g.rotate(-.06+(.19-.095*i)*(1-bend)-bend*.065)
  g.scale((i===3?.77:1)*(.86+.12*bend),i===3?.91:1)
  shape(g,'M37 3Q36 -5 28 -6Q18 -8 4 -6C-5 -5 -8 1 -5 6Q-2 11 7 10L25 11Q36 11 37 3Z',
   grad(g,0,-7,0,11,'#edffff','#b9eef3','#81cfde','#469bb8','#347998'),ink,1.4)
  shape(g,'M0 -2Q5 -4 16 -3',null,'#fff9',1.7)
  shape(g,'M16 9Q18 6 16 2M21 8L21 5',null,'#318aa77d',1.3)
  g.restore()
 }
 // The thumb lies obliquely over the index finger.
 g.save();g.translate(6-10*easeMilk(close*2.2),-19)
 g.rotate(-.49*.5+c*.23)
 shape(g,'M32 16 Q27 11 22 9L5 6C-5 5 -7 -5 0 -9Q7 -12 22 -6Q37 -3 42 9 Q47 24 39 26Z',glove,ink,1.5)
 shape(g,'M1 -5 Q8 -8 21 -2',null,'#f4ffffbb',2.5)
 shape(g,'M15 4 Q17 1 15 -3',null,'#3595a775',1.4)
 g.restore();g.restore()
}
function dairyPail(g,level,t,impact,showCup){
 const top=showCup?134:147
 const metal=grad(g,-73,0,73,0,'#29495f','#a5beca','#ecf7fc','#7598b1','#e4f5f4','#8ea8b8','#fffefa','#537184','#324b62')
 g.save();g.translate(0,top)
 if(showCup)g.scale(.64,.86)
 shadow(g,0,48,88,13)
 shape(g,'M-67 -1L-54 44 C-49 58 49 58 54 44L67 -1Z',metal,'#294a5a',2.2)
 shape(g,'M-56 39Q-8 55 55 39M-59 28Q-7 43 59 28',null,'#28475e75',2)
 shape(g,'M-56 41Q-8 57 55 41M-59 30Q-7 45 59 30',null,'#f8ffffb3',1.5)
 for(const d of [-1,1]){
  oval(g,61*d,16,6,8,'#243f53')
  oval(g,61*d,14,4,6,metal)
 }
 oval(g,0,.5,68,15.8,'#375065');oval(g,0,0,67,14,metal)
 oval(g,0,0,62,11.1,grad(g,-59,0,59,0,'#486878','#1f374b','#67808b'))
 g.save();g.beginPath();g.ellipse(0,0,61.8,11,0,0,PI*2);g.clip()
 const y=(1-level)*11+1
 if(level>0||impact>.1){
  oval(g,0,y,51+10*level,7+3.1*level,'#fdf7dc')
  oval(g,0,y-.65,49+7*level,5+3*level,'#fffef8')
  for(let k=0;k<9;k++){
   const a=k*2.36,b=sin(t*3+k)
   oval(g,(26+k*3)*cos(a),y+sin(a)*(4.5+b),1.6+b*.5,.95,'#8aa2b75e')
  }
  if(impact){
   g.strokeStyle='#afcfdb9c';g.lineWidth=1.25
   g.beginPath();g.ellipse(0,y,12+(t*24%24),2.3+(t*8%4),0,0,PI*2);g.stroke()
  }
 }
 g.restore()
 // The handle sits in front, held by rivets at both sides.
 shape(g,'M-61 16 C-47 51 47 51 61 16',null,'#365468',3.9)
 shape(g,'M-61 15 C-47 49 47 49 61 15',null,'#eeffff',1.7)
 shape(g,'M-18 41Q0 45 18 41',null,'#774225',8.8)
 shape(g,'M-17 40Q0 43 17 40',null,'#d6883c',6.3)
 shape(g,'M-14 39Q0 41 14 39',null,'#ffd38c',1.8)
 g.restore()
}
function jet(g,from,x,y,pressure,clock){
 if(pressure<=0)return
 // Front and tail travel with a short delay. Falling milk gathers speed.
 const end=clamp(clock/.155),tail=clamp((clock-.33)/.19)
 if(tail>=end)return
 const sx=q=>x*(1-.54*q)+.53*sin(q*6+clock*11)
 const sy=q=>from+(y-from)*(.39*q+.61*q*q)
 const w=(1+pressure*3.1)*(.85+.15*sin(clock*11))
 for(let k=0;k<7;k++){
  const f=tail+(end-tail)*k/7,l=tail+(end-tail)*(k+1)/7
  stroke(g,sx(f),sy(f),sx(l),sy(l),'#fdf9ec',w*(1-.38*f))
 }
 if(clock<.13)return
 for(let i=0;i<10;i++){
  const a=clamp((clock-.13-i*.017)/(.21+.055*(i%4)))
  if(a===0||a===1)continue
  const u=sx(1)+(i%2?-1:1)*(7+2.7*i)*a,v=y-(9+i*1.62)*sin(PI*a)
  oval(g,u,v,1.32,2.8-a,'#fffef5',(i%2?1:-1)*a*.64)
 }
}
function milk(g,m,age){
 const t=m.t,n=m.scores.length,clean=m.training===1,tutor=m.training===2,small=m.c.tiny
 const goal=small?3:m.beats||milkSteps
 const press=m.flash==='next'&&n>0&&age<.69
 const side=m.held?n%2:Math.max(0,n-1)%2
 const duration=m.strokeTime||0
 const preview=t%2.32
 function squeeze(hand){
  if(m.c.reduced)return m.held&&hand===side?1:.07
  if(tutor||!n&&!m.held&&small){
   const beat=preview-hand*1.16
   return easeMilk(beat/.42)*(1-easeMilk((beat-.54)/.38))
  }
  if(hand!==side)return 0
  if(m.held)return easeMilk((t-m.heldAt)/.35)
  if(!press)return 0
  return easeMilk((age+duration)/.16)*(1-easeMilk((age-.2)/.36))
 }
 const wet=clean&&(t%3.6)>2.24
 const flow=press?(n-1+easeMilk((age-.075)/.42))/goal:n/goal
 const beat=tutor||!n&&small?preview%1.16-.26:wet?t%3.6-2.43:press?age-.02:-1
 const action=beat>=0&&beat<.66&&!m.c.reduced
 const hit=action&&beat>.13
 PastureArt.cow(g,int(m.cow.id),99,184,1.38,t,1,0,0,0,press&&m.success,m.cow,'milk')
 // The close-up has its own light but shares the barn's time and weather.
 g.save();g.translate(368,2)
 box(g,-165,3,335,204,25,'#3c281d59')
 box(g,-166,0,334,204,24,grad(g,0,0,0,204,'#fffdf0','#efd29b'),'#7b5428',1)
 g.beginPath();g.roundRect(-161,5,324,194,20);g.clip()
 const dim=(m.weather.night||0)>.5
 box(g,-164,3,332,203,0,grad(g,0,0,0,201,dim?'#355577':'#56a9b1','#c6e3ce','#f3dc9c','#936138'))
 for(let i=0;i<7;i++){
  const x=-165+i*49
  box(g,x,5,6,131,2,'#14496518')
  stroke(g,x+3,139,x-14,201,'#8151214d',3)
 }
 stroke(g,-178,130,178,130,'#c38f53',9)
 stroke(g,-178,132,178,132,'#88562b',3)
 // Fur, quarters and four separate teats. The far pair is in half shade.
 const peach=grad(g,0,6,0,62,'#d08960','#ffbe87','#ffcca1','#faac86','#db725e')
 const steel=grad(g,-14,0,14,0,'#38566d','#c9ebf4','#fff','#6292a6','#385369')
 shape(g,'M-148 -13Q-118 31 -89 42L-106 151Q-98 166 -76 153L-55 53 65 54 80 145Q94 160 108 148L91 34 147 -14Z',
  grad(g,-90,26,-63,68,'#cba174','#fff5dc','#ecd5b3','#baa07a'),'#9e6d4b',1.3)
 for(const d of [-1,1]){
  g.save();g.scale(d,1)
  box(g,50,31,18,47,10,grad(g,49,0,68,0,'#a54e49','#ec8d76','#c2564d'),'#a45e4c',1.5)
  g.restore()
 }
 shape(g,'M-98 -4 C-95 25 -73 45 -58 47 Q-30 61 -5 53 Q10 63 46 50 Q85 48 99 -6Z',peach,'#b46854',1.6)
 shape(g,'M-117 -10Q-105 23 -62 25L-69 20Q-38 31 -12 16Q9 8 35 16 Q82 40 107 -9Z',grad(g,0,4,0,26,'#fff9ed','#f4e3bc','#d89661'))
 shape(g,'M-15 -7Q-17 14 0 13Q23 8 41 18Q66 24 75 -3Z',m.cow.breed===1?'#926141':m.cow.breed===2?'#a45c36':'#473734')
 for(let i=0;i<2;i++){
  const d=i?1:-1,pressure=clean||m.machine?0:squeeze(i)
  g.save();g.translate(d*28,49);g.scale(1-.14*pressure,1)
  shape(g,'M-20 -7 C-6 3 -16 39 -11 46 Q-6 55 3 52 Q12 51 12 40 C11 15 8 1 20 -7',
   grad(g,-15,0,15,0,'#d26e5a','#ffb68f','#ffbc96','#f5947a','#c35b56'),'#c57362',1.35)
  oval(g,-3,41,4.5,5,'#fff4db68')
  g.restore()
 }
 dairyPail(g,clean?.42:tutor?.58:flow,t,hit,clean)
 if(clean&&!wet){
  g.save();g.translate(sin(t*3.5)*47,70+8*cos(t*7));g.rotate(.16*cos(t*3.5))
  box(g,-48,-26,96,51,11,grad(g,0,-25,0,22,'#fff','#d4f8fb','#a7d6ef'),'#468c9e',2)
  for(let i=0;i<3;i++)stroke(g,-44,10+i*4,44,10+i*4,'#40a8c8',2)
  for(let i=0;i<2;i++)shine(g,54+i*9,-20+i*14,5+cos(6*t+i))
  g.restore()
 }else if(m.machine){
  for(let i=0;i<4;i++){
   const d=i%2?1:-1,x=d*(i<2?59:28),attached=m.training!==3||!!(m.cups&1<<i)
   const y=(i<2?47:64)+(attached?0:21)
   g.save();g.translate(x,y)
   const tube='M0 31Q0 '+(i<2?70:52)+' '+(-x)+' '+(i<2?78:61)
   shape(g,tube,null,'#234451',10);shape(g,tube,null,press?'#fffcec':'#8bbdc3',5.7)
   box(g,-12,1,24,35,7,steel,'#1c4754',1.6)
   box(g,-13,0,26,10,4,attached?squeeze(d===1?1:0)>.45?'#47e29c':'#275866':'#f8af3a','#27424d',1.4)
   if(!attached){
    if(m.c.helper&&m.c.point&&i===[0,1,2,3].find(k=>!(m.cups&1<<k))){
     box(g,-16,-3,32,42,8,null,'#ffce35',3)
    }
    g.fillStyle='#2a4156';g.font='bold 14px sans-serif';g.textAlign='center';g.fillText(String(i+1),0,25)
   }
   g.restore()
  }
  box(g,-22,116,44,15,7,steel,'#2b4950',1.6)
 }else{
  milkingHand(g,-1,wet?.82:squeeze(0),t)
  milkingHand(g,1,squeeze(1),t)
 }
 const stream=m.machine?0:(wet?-1:tutor||!n&&small?preview>1.16?1:-1:side?1:-1)*28
 if(action)jet(g,m.machine?131:100,stream,clean?136:150+(1-flow)*6,1,beat)
 if(m.gold&&press)shine(g,63,150,9*(1-age/.69))
 // The progress column is outside the pail, so the metal itself remains opaque.
 if(!m.training){
  box(g,127,119,21,69,9,'#255464c2','#ffffe8',1.7)
  const q=clamp(flow)*60
  if(q)box(g,131,184-q,13,q,min(5,q/2),m.gold===n&&n?'#ffd54a':'#fffdee')
  for(let j=1;j<goal;j++)stroke(g,128,184-60*j/goal,134,184-60*j/goal,'#81bac7',1)
 }
 g.restore()
}
function mill(g,m,age){
 const t=m.t
 shadow(g,228,160,79,11)
 g.save();g.translate(218,83)
 shape(g,'M-30 -21L-45 80Q-7 90 45 80L30 -21Z',grad(g,-42,0,42,0,'#d0ae72','#fff3c0','#ffeed3','#cb9456','#a9744c'),'#916131',1.6)
 for(let n=0;n<8;n++){
  const y=n*11-5,d=29+n*1.8
  stroke(g,-d,y,d,y+2,'#af704536',.9)
  for(let i=0;i<3;i++)stroke(g,n%2*7-21+i*18,y+2,n%2*7-21+i*18,y+11,'#9c5d3338')
 }
 shape(g,'M-38 -19Q-36 -35 -15 -45L0 -57L15 -45Q36 -35 38 -19Q0 -13 -38 -19Z',
  grad(g,-36,-40,36,-28,'#be4728','#ec7346','#c84424','#853523','#69311d'),'#853421',1.4)
 for(let j=0;j<5;j++){
  const y=-22-j*5.3,k=34-j*4.5
  stroke(g,-k,y,k,y,'#7d301e60',1.4)
 }
 stroke(g,0,-55,0,-66,'#572c24',3)
 oval(g,0,-68,3.6,4,'#ffd365')
 box(g,-39,-20,78,6,2,'#713827','#5a2819')
 for(const x of [-17,17]){
  box(g,x-5,8,10,17,4,'#4e6164','#914621',2.3)
  stroke(g,x,9,x,24,'#fff7dc',1.6);stroke(g,x-4,16,x+4,16,'#fff7dc',1.6)
 }
 box(g,-13,49,26,34,[12,12,0,0],grad(g,-13,0,13,0,'#69321c','#aa5027','#69321c'),'#5b3122',2)
 for(let j=0;j<4;j++)stroke(g,-8+j*5,53,-8+j*5,81,'#412820c7')
 box(g,-39,41,78,4,1,'#713222')
 stroke(g,-39,31,39,31,'#fff6dc',2)
 for(let i=-37;i<=37;i+=7.4)stroke(g,i,31,i,41,'#fff6dc',2)
 g.restore()
 PastureArt.mill(g,218,83,72,m.angle??.71)
 for(let j=0;j<64&&m.weather.season!==3;j++){
  const x=152+j*2.02,y=164+sin(j*.39)*3,height=5+7*abs(sin(j*42.2))
  const tilt=sin(j*7.5)*3+sin(j*.13+t*2)*1.8
  stroke(g,x,y+5,x+tilt,y-height,'#bd7922',1.25)
  oval(g,x+tilt,y-height,1.45,3.7,j%2?'#ffe197':'#e5a52a',tilt*.14)
 }
 // Windsock reacts to the current gust. The sack pile grows as grain is milled.
 stroke(g,347,72,347,166,'#60381b',4)
 stroke(g,346,72,346,166,'#ffe4a4',1.7)
 const v=m.winds[m.scores.length]
 for(let j=0;j<9;j++){
  const y=81+sin(t*6-j*.64)*j*.5+j*(7.9-v)*.38
  const x=348+j*(4.9+v*.45)
  stroke(g,x,y,x+7,y+sin(t*5-j*.61)*3,j%2?'#fff8da':'#dc5737',17-j*1.5)
 }
 for(let j=0;j<3;j++){
  g.save();g.translate([307,355,398][j],j===1?194:187);g.rotate(.09*(j-1));g.scale(.89,.89)
  shadow(g,0,0,43,7)
  const done=j<m.scores.length
  const sack=done?['#aa6726','#ffe1a0','#d2954e']:['#8e7838','#fff5b9','#b58539']
  shape(g,'M-13 -53Q-4 -42 -18 -34Q-28 -25 -26 -5Q-18 3 20 0Q31 -3 25 -20Q21 -30 13 -37Q6 -43 16 -53Q0 -48 -13 -53Z',grad(g,-25,0,26,0,...sack),'#995f25',1.2)
  stroke(g,-11,-42,12,-42,'#653a1e',3)
  box(g,-17,-27,34,14,3,done?'#327d46':'#b46436')
  if(done)shape(g,'M-6 -20L-1 -15L7 -24',null,'#fff8ca',3)
  else for(let k=-1;k<2;k++)oval(g,k*6,-20,2,4,'#ffeac0',.35)
  g.restore()
 }
 if(age<1.2&&m.flash==='next')for(let i=0;i<14;i++){
  const x=307+(m.scores.length-1)*45
  oval(g,x+sin(i*4.3+age)*24*age,148-sin(PI*age)*26,4+age*6,3+age*4,'rgba(255,244,186,'+clamp(.29-.31*age)+')')
 }
 sky(g,m)
}

// Start the next stretch where the previous one actually ended, even if
// the player chose the new pace before the truck had come to a stop.
function truckPosition(m){
 const {from,to,at,duration}=m.motion
 const u=m.c.reduced?1:clamp((m.t-at)/duration)
 const x=from+(to-from)*u*u*(3-2*u)
 const speed=clamp((to-from)*6*u*(1-u)/duration/120)
 return {x,speed}
}
function tripFrame(m){
 const {x:position,speed}=truckPosition(m)
 const span=588,leg=clamp((position-132)/80,0,4)
 const camera=leg*span,finish=clamp(leg-3.18,0,.82)/.82
 const x=132+leg*7+21*sin(PI*leg)**2+finish*finish*147
 return {x,leg,speed,span,camera,distance:camera+x-132}
}
function landmarks(g,m,draw){
 const {span,camera}=tripFrame(m)
 for(let index=0;index<=m.road.length;index++){
  const offset=index*span-camera
  if(offset< -548||offset>540)continue
  g.save();g.translate(offset,0)
  draw(g,m,index,offset)
  g.restore()
 }
}
// Bring the sign, the road material and the written prompt into the
// same little scene. Only the choices affect the score, never the clock.
function roadFeature(g,m,index,offset){
 const t=m.t,title=m.road[index]?.[0]||'',bridge=title.endsWith('мост')||title==='Новый виадук'
 if(title==='Аллея у школы'){
  if(m.route==='short')box(g,253,147,190,42,4,'#706d63')
  for(let i=0;i<6;i++)box(g,321-i,152+6*i,62,3.8,.3,i%2?'#fffbe9':'#ffe369')
 }
 if(bridge){
  const old=title==='Деревянный мост'
  for(let i=0;i<15;i++){
   const x=177+i*20
   box(g,x,149,19.5,38,1.3,old?i%3?'#b47845':'#d49154':'#968f80',old?'#784323':'#77766a',.8)
   stroke(g,x+4,151,x+3,182,old?'#e6ac68':'#afa597',1.6)
  }
  for(let i=0;i<7;i++){
   const x=176+i*49
   box(g,x,119,10,32,2,old?'#8d532c':'#89847a','#655543',1.5)
   box(g,x-2,117,14,5,2,'#efcb8a')
   oval(g,x+5,139,2,2,'#fcf6d7')
  }
  for(let y=126;y<=144;y+=12)box(g,175,y,306,6,1,old?'#bf7639':'#a19d92','#734c2d',1.3)
 }
 if(title==='Переезд у леса'){
  for(let j=0;j<6;j++)stroke(g,250-j*3,146+j*8,333-j*3,146+j*8,'#9e703f',4)
  for(const x of [262,321]){
   stroke(g,x,143,x-18,190,'#55493d',7)
   stroke(g,x,143,x-18,190,'#d7d9c7',4)
  }
  stroke(g,352,98,352,151,'#574c49',5)
  for(const i of [-1,1]){
   stroke(g,332,112+12*i,372,112-12*i,'#b73521',8)
   stroke(g,339,112+8*i,365,112-8*i,'#fff6d6',6)
  }
 }
 if(title==='Долина клевера')for(let i=0;i<3;i++){
  const clear=clamp(-offset/113)
  const x=346-27*i+1.5*sin(t*3+i)+clear*42,y=148+5*(i%2)-27*clear
  shadow(g,x,y,14,2)
  for(const side of [-1,1])stroke(g,x+4*side,y-7,x+5*side,y,'#c86717',2)
  oval(g,x,y-11,12,7,'#b2ac96')
  oval(g,x-1,y-12,12,7,'#fffbeb')
  oval(g,x-4,y-11,8,4,'#e7e8dd',.23)
  const dy=sin(i+t*4)*2
  stroke(g,x+8,y-13,x+11,y-24+dy,'#fefbef',6)
  oval(g,x+15,y-24+dy,6.7,2.3,'#e87c18')
  oval(g,x+11,y-25+dy,5.3,4.6,'#fffcf4')
  oval(g,x+12,y-26+dy,1.4,1.4,'#252e3e')
 }
 if(['Разгрузочная зона','Въезд на склад','У ворот рынка','Пункт оплаты','У заправки'].includes(title)){
  for(let j=0;j<3;j++){
   g.save();g.translate(278+j*31,156)
   shadow(g,2,0,13,2);box(g,-11,-4,22,4,1,'#54412e')
   shape(g,'M-8 -4L-2 -24H2L8 -4Z','#ed6316','#a5420b',.8)
   shape(g,'M-6 -10L-4 -16H4L6 -10Z','#fff7de')
   g.restore()
  }
 }
 if(title==='Пункт оплаты'){
  const arm=clamp((-offset+14)/148)
  box(g,407,100,15,55,4,'#cc6225','#6a4a2d')
  g.save();g.translate(412,110);g.rotate(arm*1.42)
  stroke(g,-130,0,0,0,'#fffbdf',8)
  for(let i=0;i<6;i++)stroke(g,-126+i*22,0,-119+i*22,0,'#e44c3a',7)
  g.restore()
  oval(g,414,105,5,5,arm>.5?'#45f48a':'#ffdb33')
 }
}
function roadSign(g,m,step){
 const cx=step===4?435:456,cy=step===4?69:71
 stroke(g,cx,cy,cx,155,'#495b66',5);stroke(g,cx-1,cy,cx-1,155,'#dae8ec',2)
 g.save();g.translate(cx,cy)
 box(g,-33,-28,66,56,10,'#fffef7','#48616b',2)
 box(g,-30,-25,60,50,8,'#1c6f78')
 const pace=m.road[step]?.[2]
 if(step<m.scores.length){
  if(m.scores[step]===100)shape(g,'M-16 1L-5 12L16 -11',null,'#b1ffb0',6)
  else shape(g,'M-12 -12L12 12 M-12 12L12 -12',null,'#ffca75',5)
 }else if(pace===undefined||m.road[step]?.[3]){
  for(let r=0;r<4;r++)for(let c=0;c<5;c++)box(g,-25+10*c,-20+10*r,10,10,0,(c+r)%2?'#173e3e':'#fff8ec')
 }else if(pace===0){
  shape(g,paceSigns[0],'#fffdde','#ed5d34',3.5)
  stroke(g,0,-5,0,4,'#42484d',4);oval(g,0,10,2,2,'#42484d')
 }else{
  const path=paceSigns[pace]
  g.beginPath();g.rect(-28,-22,56,44);g.clip()
  shape(g,path,null,'#e8dcb6',25);shape(g,path,null,'#394759',22)
  g.setLineDash([3,4]);shape(g,path,null,'#fff',2);g.setLineDash([])
 }
 g.restore()
}
function drive(g,m,landscape=false){
 const t=m.t
 const {x,speed,distance}=tripFrame(m)
 if(m.started)landmarks(g,m,roadSign)
 else{
  shadow(g,399,163,54,7)
  box(g,390,39,11,125,3,'#b37333','#6f4017',1.6)
  stroke(g,392,43,392,159,'#ffe093',2)
  for(let i=0;i<3;i++){
   const active=m.route===paths[i]
   g.save();g.translate(active?402:393,55+34*i)
   shape(g,'M-72 -14H58L75 0L58 14H-72Z',active?'#14684c':'#ffdf92','#623a1c',2)
   oval(g,-65,0,2.5,2.5,'#a9783e')
   g.fillStyle=active?'white':'#593715';g.font='bold 17px system-ui, sans-serif';g.textAlign='center'
   g.fillText(routeNames[i],-4,6)
   g.restore()
  }
 }
 if(speed>.01){
  const wet=m.weather.rain||m.weather.snow
  for(let i=0;i<(wet?21:11);i++){
   const j=(t*(wet?3.5:1.8)+i*.63)%1
   if(wet){
    const ink=m.weather.snow?'255,255,255':'158,210,246'
    const arc=sin(PI*j)*(13+17*sin(i*71)**2)
    oval(g,x-47-j*52,174-arc,2.4-j,4-j,'rgba('+ink+','+speed*(1-j)+')',-.42)
   }else oval(g,x-59-j*56,172-j*19+sin(i*96)*4,5+j*11,6+j*6,'rgba(255,241,187,'+(1-j)*speed*.72+')')
  }
 }
 if(!landscape&&m.weather.night>.5){
  g.save();g.translate(x,170)
  shape(g,'M60 -44L234 -16V8L69 -27Z',grad(g,64,-30,235,-15,'#ffebacdd','#ffedaf00'));g.restore()
 }
 const bounce=m.motion.rough?speed*abs(sin((t-m.motion.at)*17))*5:0
 PastureArt.truck(g,x,174-bounce,1.25,1,'order',distance/14,speed)
 if(!landscape)sky(g,m)
}
function crate(g,x,y,number,temp){
 g.save();g.translate(x,y)
 shadow(g,0,3,46,9)
 const accent=temp===2?'#367aab':'#19786b'
 for(let i=-1;i<2;i++){
  box(g,i*17-7,-42,14,30,4,'#fffdfa','#a5bea2')
  box(g,i*17-4,-53,8,15,2,'#fffff9','#a5bea2')
  box(g,i*17-5,-52,10,5,1,accent)
 }
 shape(g,'M-31 -34H31L29 0H-29Z',grad(g,0,-34,0,1,'#ffc45b','#d99347','#b36031'),'#894a1c',1.6)
 for(let i=0;i<3;i++){
  stroke(g,-29,-29+i*10,30,-29+i*10,'#ffe8a4',1)
  stroke(g,-29,-26+i*10,30,-26+i*10,'#a65a24',1.4)
 }
 for(const side of [-1,1]){
  box(g,side*25-3,-35,6,35,1,'#f7bc62','#a9612f')
  for(const y of [-30,-5])oval(g,side*25,y,1.4,1.4,'#78563b')
 }
 box(g,-13,-31,26,26,5,accent,'#ffffd5',1.8)
 g.fillStyle='#fff';g.font='bold 20px system-ui, sans-serif';g.textAlign='center'
 g.fillText(String(number),0,-11)
 g.restore()
}
function warehouse(g,m,age){
 const steel=grad(g,0,64,0,187,'#fffdf4','#90b9c9','#dceff7','#638797')
 shadow(g,270,186,226,19)
 for(let i=0;i<2;i++){
  const temp=i===0?2:5,x=102+i*172
  const ink=i===0?'#387fba':'#167a6b',shine=i===0?'#88ddff':'#8fe9d0'
  const boxes=m.picks.filter(p=>p.temp===temp)
  box(g,x,55,164,125,8,steel,'#354858',1.8)
  box(g,x+6,64,152,109,5,grad(g,x,65,x,172,'#1a3043','#366574',ink,'#bfc9bc'),'#2f5666',2)
  for(let j=0;j<13;j++)stroke(g,x+11+j*11,71,x+11+j*11,153,'#b9cfe126',1.4)
  stroke(g,x+11,70,x+153,70,shine,5)
  stroke(g,x+15,69,x+149,69,'#faffff',2.3)
  box(g,x+50,76,64,25,5,ink,'#fffdf7',1.6)
  g.font='bold 18px system-ui, sans-serif';g.fillStyle='#fff';g.textAlign='center'
  g.fillText('+'+temp+'°',x+82,95)
  for(let j=0;j<2;j++){
   const p=boxes[j],cx=x+46+72*j,cy=165
   box(g,cx-32,cy-3,64,7,2,'#fff9e26b')
   if(!p)continue
   const active=p===m.picks.at(-1)&&('pick'+(i+4))===m.flash
   const drop=active?1-clamp(age/.49):0
   const crateData=m.crates[p.i]
   crate(g,cx+(i?-69:69)*drop,cy+40*drop-19*sin(drop*PI),crateData.stop,crateData.temp)
  }
  if(m.selected>=0&&boxes.length<2&&(!m.c.helper||!m.c.point||m.crates[m.selected].temp===temp)){
   g.save();g.setLineDash([6,6]);g.lineDashOffset=-m.t*16
   box(g,x+10,103,144,66,5,null,'#e8f7d7',1.7);g.restore()
  }
 }
 box(g,90,179,360,8,3,steel,'#395564')
 for(let i=0;i<23;i++){
  oval(g,101+i*15.4,184,4,4,'#475661');oval(g,100+i*15.4,183,2,2,'#effbff')
 }
 dust(g,m.t)
}
function lab(g,m,age){
 const t=m.t
 const fills=[
  ['#f4feff','#7bb9e8','#4492b6'],
  ['#ffbecd','#f26886','#bf365e'],
  ['#fff6bd','#ffc758','#f09a39']
 ]
 const values=qualities(m.picks),recent=Number(m.flash.slice(4))
 for(let i=0;i<3;i++){
  const x=154+i*116,drop=Number.isInteger(recent)&&m.flash.startsWith('pick')&&age<.6
  const amt=drop?(i===recent?2:i===(recent+1)%3?1:0):0
  const current=values[i]-amt*(1-clamp(age/.56))
  glass(g,x,181,1.14,.10+.89*current/8,fills[i],t+i,'lab')
  if(amt){
   const u=clamp(age/.54)
   oval(g,x,48+u*31,4,5+u*2,fills[i][1])
  }
  if(values[i]===m.target[i])shine(g,x+25,128,3+sin(4*t+i)*1.9)
 }
 dust(g,t)
}
function stall(g,m,age){
 const t=m.t
 const count=min(m.offer.qty,4),offset=(4-count)*12
 for(let i=0;i<count;i++){
  const x=228+offset+i*24
  const k=age<.45&&m.flash==='next'?9*sin(PI*clamp(age/.45)):0
  glass(g,x,174-k,.38,1,'#fffbea',t,'milk')
  box(g,x-7,140-k,14,3,1.4,'#118558','#fdf2d6',.5)
 }
 const n=clamp(round((m.offer.unit/max(1,m.base)-.95)*45),1,6)
 shadow(g,379,175,49,8)
 for(let j=0;j<2;j++){
  const x=358+j*31
  for(let i=0;i<(j?n:min(n+2,7));i++){
   const y=173-i*3
   oval(g,x,y,14,5,'#a3601e')
   oval(g,x,y-1,14,4,'#ffbe33')
   oval(g,x,y-3,13.7,3.7,'#ffed79')
   oval(g,x,y-3,10,2.7,'#f6b52a')
  }
  shine(g,x+8,170-n*3,4*pow(max(0,cos(t*3+j)),5))
 }
 dust(g,t)
}
const paintings={feed:meadow,milk,mill,load:warehouse,drive,lab,trade:stall}
function paint(g,m){
 g.save()
 g.lineJoin='round';g.lineCap='round'
 const age=m.c.reduced?10:m.t-m.fx
 if(m.kind==='drive'&&typeof TripArt!=='undefined'&&TripArt.practice){
  TripArt.practice(g,{weather:m.weather,route:m.route,variant:int(m.c.seed)%4,t:m.t,image:m.garden,frame:tripFrame(m)},()=>{
   if(m.started)landmarks(g,m,roadFeature)
   drive(g,m,true)
  })
 }else{
  stageAir(g,m)
  paintings[m.kind](g,m,age)
 }
 g.restore()
}

// One frame request per visible scene. The game can unmount a round at any
// point, including during a callback that opens the next scene synchronously.
let active=null
function destroy(){if(active)active.stop()}
function mount(host,kind,context={},finish,ending=null){
 destroy()
 const doc=host.ownerDocument||document
 const win=doc.defaultView||window
 const animate=!context.reduced&&typeof win.requestAnimationFrame==='function'
 const m=ending?{...ending,t:0,fx:0,picks:kind==='load'?ending.picks:[],held:false,flash:kind==='load'?ending.flash:'next',success:true}:create(kind,animate?context:{...context,reduced:true})
 if(ending&&kind==='drive')m.motion={...m.motion,at:0}
 const root=doc.createElement('section')
 const slideCrates=kind==='load'&&context.helper&&!ending
 const milkTouch=kind==='milk'&&context.helper&&!ending
 root.className='mini-play mini-'+kind+(m.c.reduced?' mini-still':'')+(ending?' mini-ending':'')
 root.setAttribute('aria-label',titles[kind])
 root.tabIndex=-1
 root.innerHTML='<div class="mini-stage">'+
  '<div class="mini-photo" aria-hidden="true"></div><canvas aria-hidden="true" width="1080" height="420"></canvas>'+
  (slideCrates?[0,1].map(i=>'<span class="cab-door bay-'+i+'" aria-hidden="true" data-bay="pick'+(4+i)+'">'+icon(i?'bloom':'drop')+'</span>').join(''):'')+
  (milkTouch?'<div class="milk-picture'+(context.point?' indicated':'')+'" aria-hidden="true">'+(context.washing?.()||'')+'<i></i></div>':'')+
  '<span class="mini-badge"></span>'+(kind==='trade'?'<div class="mini-speech"></div>':'')+
  '</div><div class="mini-playbody"></div><span class="mini-reader" role="status" aria-live="polite" aria-atomic="true"></span>'
 host.replaceChildren(root)
 const get=sel=>root.querySelector(sel),form=get('.mini-playbody')
 const canvas=get('canvas'),g=canvas.getContext?.('2d')
 const w=m.weather
 const dark=clamp((w.night||0)*.76+(w.rain||0)*.48+(w.snow||0)*.29+(w.fog||0)*.25)
 const exterior=['feed','mill','drive'].includes(kind)
 const tone=exterior?w.season===2?'sepia(.46) hue-rotate(-24deg) ':w.season===3?'grayscale(.85) ':w.season===1?'saturate(1.25) ':'' : ''
 get('.mini-photo').style.cssText=backdrop(sets[kind])+'filter:'+tone+'brightness('+(1-dark*.58)+') saturate('+(1-dark*.72)+');'
 let stopped=false,frameId=0,last=0,lastDraw=-1,pointer=null,beatButton=null
 let garden=null,drag=null,skipClick=false
 const scenery=kind==='drive'?context.journey:kind!=='mill'||w.season===3?context.yard:null
 if(scenery&&win.Image){
  const scene=new win.Image()
  scene.decoding='async'
  scene.onload=()=>{
   if(stopped)return
   garden=scene
   if(kind==='feed'||kind==='mill'){
    const season=w.season||0,x=season%2?99.62:.38,y=season>1?78.1:7.15
    get('.mini-photo').style.cssText="background-image:url('"+context.yard+"');background-size:201% 340%;background-position:"+x+'% '+y+'%;filter:brightness('+(1-dark*.44)+') saturate('+(1-dark*.41)+');'
   }
   draw()
  }
  scene.src=scenery
 }
 function schedule(){
  if(animate&&!stopped&&!doc.hidden&&!frameId)frameId=win.requestAnimationFrame(frame)
 }
 function shift(){
  if(pointer)pointer.style.left=(m.grip??milkPosition(m,m.t))+'%'
  if(beatButton){
   if(m.hands){
    if(m.held&&!m.c.reduced)beatButton.classList.toggle('glow',m.t-m.heldAt>=.32)
    return
   }
   const hold=!m.manual&&m.flash==='next'&&m.t-m.fx<.4
   if(hold!==beatButton.disabled){
    beatButton.disabled=hold
    beatButton.textContent=hold?'Отпустите…':m.machine?'Дать импульс':(m.scores.length%2?'Правая':'Левая')+' рука · Сжать'
   }
  }
 }
 function draw(){
  if(!g?.setTransform||typeof Path2D==='undefined')return
  const scale=clamp((canvas.clientWidth||540)*(win.devicePixelRatio||1)/540,1.35,3)
  const width=round(540*scale),height=round(210*scale)
  if(canvas.width!==width||canvas.height!==height){
   canvas.width=width;canvas.height=height
  }
  g.setTransform(width/540,0,0,height/210,0,0)
  g.clearRect(0,0,540,210)
  const weather=animate&&context.sky?context.sky(win.performance.now()*.001):w
  paint(g,{...m,weather,garden})
 }
 function frame(ms){
  frameId=0
  if(stopped||doc.hidden)return
  if(root.isConnected===false){stop();return}
  const dt=last?clamp((ms-last)/1000,0,.09):0
  last=ms;m.t+=dt
  if(kind==='mill')m.angle=((m.angle??.71)+dt*rpm(m)*.024)%(PI*2)
  if(ms-lastDraw>=32){draw();lastDraw=ms}
  shift()
  if(!ending||m.t<4.3)schedule()
 }
 function visibility(){
  if(doc.hidden&&frameId){win.cancelAnimationFrame(frameId);frameId=0}
  last=0;schedule()
 }
 function render(){
  if(stopped)return
  const key=doc.activeElement?.dataset?.mini
  const slide=doc.activeElement?.dataset?.slide
  const hadFocus=root.contains(doc.activeElement)
  get('.mini-badge').innerHTML=bubbles(m)
  if(kind==='trade'){
   const speech=get('.mini-speech')
   if(animate&&speech.textContent&&speech.textContent!==offerText(m)){
    speech.animate?.([{transform:'scale(.92)',opacity:.68},{transform:'scale(1)',opacity:1}],{duration:230,easing:'ease-out'})
   }
   speech.textContent=offerText(m)
  }
  if(milkTouch){
   const art=get('.milk-picture')
   if(art)art.dataset.step=m.training===1?'clean':m.training===2?'prepare':m.training===3?'tubes':!m.training&&m.hands?(m.scores.length%2?'right':'left'):''
  }
  form.innerHTML=views[kind](m)
  // A full tank and a machine pause need different instructions from the
  // usual bonus line. The spoken prompt is read from this very screen.
  // Use the bundled recording for ordinary milking even on devices
  // without a local Russian system voice.
  const exact=kind==='milk'?m.paused||!m.training&&(context.fullTank||context.check):
   context.adult&&['feed','drive','lab','load'].includes(kind)||kind==='load'&&context.tour
  context.setInstruction?.(exact?[get('.mini-help')?.textContent,get('.mini-note')?.textContent].filter(Boolean).join(' '):'')
  const direction=roundClue(m)
  if(direction){
   const {target,key,step}=direction
   if(context.helper||kind==='milk'||context.point)context.guideVoice?.(key,step,!!m.retry)
   if(context.point&&target)get('[data-mini="'+target+'"]')?.classList?.add('take-step')
   if(m.retry)get('[data-mini="'+m.retry+'"]')?.classList?.add('retry-mini')
   if(slideCrates)for(const bay of root.querySelectorAll('[data-bay]')){
    bay.classList.toggle('filled',get('[data-mini="'+bay.dataset.bay+'"]')?.disabled&&m.selected!==-1)
    bay.classList.toggle('land-here',!!context.point&&target===bay.dataset.bay)
   }
  }
  if(kind==='drive'&&!direction)context.guideVoice?.(m.started?'drivePractice':'drive')
  const noteEl=get('.mini-note')
  const detail=kind==='feed'?m.picks.map(i=>names[i]).join(', '):
   kind==='lab'?qualities(m.picks).map((n,i)=>flavor[i]+' '+n+' из '+m.target[i]).join('. '):
   kind==='mill'?'Цель '+ideal(m)+', сейчас '+rpm(m)+' оборотов в минуту':
   kind==='milk'&&m.manual?'Цель от '+(milkGoal(m)-milkWidth(m))+' до '+(milkGoal(m)+milkWidth(m)):
   kind==='drive'&&m.started&&m.road[m.scores.length][3]?m.road[m.scores.length][1]:
   kind==='drive'&&m.started?m.road[m.scores.length][0]+'. '+m.road[m.scores.length][1]+' Знак «'+paceWords[m.road[m.scores.length][2]]+'». Темп «'+speedNames[m.road[m.scores.length][2]]+'».':
   kind==='load'&&m.selected>=0?'Ящик № '+m.crates[m.selected].stop+', плюс '+m.crates[m.selected].temp+' градусов':''
  get('.mini-reader').textContent=kind==='trade'?offerText(m)+' '+m.offer.qty+' ящ. по '+rub(m.offer.unit):
   [get('.mini-line')?.textContent,noteEl?.textContent,detail].filter(Boolean).join('. ')
  if(hadFocus&&slide&&get('[data-slide="'+slide+'"]')){
   get('[data-slide="'+slide+'"]').focus({preventScroll:true})
  }else if(hadFocus&&key){
   const same=get('[data-mini="'+key+'"]')
   const next=same&&!same.disabled?same:get('button[data-mini="next"]:not(:disabled)')||get('button[data-mini]:not(:disabled)')||root
   next.focus({preventScroll:true})
  }
  pointer=kind==='milk'?get('.mini-pointer'):null
  beatButton=pointer||kind==='milk'&&m.hands?get('[data-mini="next"]'):null
  shift();draw();markPulse()
 }
 function markPulse(sliding=false){
  if(!milkTouch||m.training||m.hands||!m.manual||m.paused)return
  const bar=get('.mini-scale'),go=get('[data-mini="next"]')
  if(!bar||!go)return
  const gap=abs(m.hand-milkGoal(m)),ready=gap<=milkWidth(m),gold=gap<=4
  bar.classList.toggle('in-gold',gold)
  if(context.point){
   bar.classList.toggle('pulse-target',!ready)
   go.classList.toggle('pulse-ok',ready)
  }
  const slider=get('[data-slide="hand"]')
  slider?.setAttribute?.('aria-valuetext',gold?'В золотой зоне':ready?'В зеленой зоне':m.hand<milkGoal(m)?'Переместите вправо':'Переместите влево')
  if(sliding){
   if(gold&&m.ping!==m.scores.length){m.ping=m.scores.length;context.sound?.('gold')}
   const clue=roundClue(m)
   context.guideVoice?.(clue.key,clue.step)
  }
 }
 function move(e){
  const key=e.target?.dataset?.slide
  if(stopped||!key)return
  input(m,key,Number(e.target.value))
  if(key==='hand'){
   shift()
   get('[data-read="hand"]').textContent=String(m.hand)
   markPulse(true)
  }else if(key==='ask'){
   const unit=askUnit(m)
   get('.mini-delta').textContent=priceDelta(m,unit)
   get('[data-read="bid"]').innerHTML=quoteLine(m,unit,m.qty)
   e.target.setAttribute('aria-valuetext',rub(unit)+' за ящик')
   get('[data-mini="next"]').disabled=unit===m.offer.unit&&m.qty===m.offer.qty
  }
 }
 function take(key){
  if(stopped)return
  if(kind==='milk'&&key==='next'&&!m.hands&&!m.manual&&m.flash==='next'&&m.t-m.fx<.4)return
  if(kind==='milk'){
   m.strokeTime=key==='next'?m.lockedPress??0:0
   m.lockedPress=null
  }
  const result=press(m,key)
  if(kind==='drive'&&m.started&&key.startsWith('pick')&&!m.c.reduced)context.motor?.(m.motion)
  if(result){
   stop()
   finish(result,['feed','milk','drive','load'].includes(kind)?m:null)
   return
  }
  const fx=m.retry?'try':key==='next'?kind==='milk'?'milk':kind==='feed'?'chew':m.success?'success':'tick':
   key==='clean'?'wash':key==='prepare'?'bell':kind==='load'?'crate':kind==='lab'?'bubble':kind==='feed'?'pop':'tick'
  context.sound?.(fx)
  if(kind==='milk'&&key==='next'&&m.feedback.startsWith('Золотое'))context.sound?.('gold')
  render()
 }
 // Capture the position on first contact. Players may hold the button without losing their mark.
 function milkPicture(e){
  if(!milkTouch)return
  const area=e.target?.closest?.('.milk-picture')
  if(!area||!root.contains(area))return
  const action=area.dataset.step
  if(!action)return
  if(action==='clean'||action==='prepare')return action
  const {left,width}=area.getBoundingClientRect()
  if(action==='tubes'){
   const x=(e.clientX-left)/width
   if(x<.18||x>.82)return
   return 'pick'+(x<.37?0:x<.5?2:x<.63?3:1)
  }
  return (e.clientX<left+width*.5)===(action==='left')?'next':'rest'
 }
 function grip(e){
  if(milkTouch&&e.isPrimary!==false)skipClick=false
  if((kind==='feed'||slideCrates)&&e.button===0&&e.isPrimary!==false){
   skipClick=false
   const b=e.target?.closest?.(slideCrates?'.mini-crate':'.mini-food')
   if(!b||b.disabled||drag)return
   drag={b,id:e.pointerId,x:e.clientX,y:e.clientY}
   b.setPointerCapture?.(e.pointerId)
   return
  }
  if(kind!=='milk'||e.isPrimary===false||e.button>0||!beatButton||beatButton.disabled||e.target.closest?.('[data-mini="next"]')!==beatButton&&milkPicture(e)!=='next'||m.held)return
  m.heldStamp=e.timeStamp;m.contact=e.pointerId;m.lockedPress=null
  m.grip=milkPosition(m,m.t);m.held=true;m.heldAt=m.t
  beatButton.setPointerCapture?.(e.pointerId);beatButton.classList.add('pressed')
 }
 function dropTarget(e){
  const el=doc.elementFromPoint?.(e.clientX,e.clientY)?.closest?.('[data-bay],.mini-zone')
  return el&&root.contains(el)?el:null
 }
 function carry(e){
  if(!drag||e.pointerId!==drag.id)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.ghost&&Math.hypot(dx,dy)<11)return
  const stage=get('.mini-stage'),rect=stage.getBoundingClientRect()
  if(!drag.ghost){
   const ghost=doc.createElement('span')
   ghost.className='mini-carry';ghost.setAttribute('aria-hidden','true')
   ghost.innerHTML=drag.b.querySelector('.mini-icon').outerHTML
   drag.ghost=ghost
   root.append(ghost)
  }
  const base=root.getBoundingClientRect()
  drag.ghost.style.transform='translate('+(e.clientX-base.left-23)+'px,'+(e.clientY-base.top-31)+'px)'
  const x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height
  if(slideCrates){
   const at=dropTarget(e)
   if(drag.over!==at){
    drag.over?.classList.remove('bay-hover')
    drag.over=at
    at?.classList.add('bay-hover')
   }
   return
  }
  drag.ready=x>=-.02&&x<=1.02&&y>=-.02&&y<=1.12
  drag.dropX=clamp(x,.1,.93)*540
  stage.classList.toggle('ready-drop',drag.ready)
 }
 function release(e){
  if(drag&&e.pointerId===drag.id){
   const held=drag
   drag=null
   if(!held.ghost)return
   held.ghost.remove()
   get('.mini-stage').classList.remove('ready-drop')
   skipClick=true
   if(slideCrates){
    held.over?.classList.remove('bay-hover')
    if(e.type!=='pointerup')return
    const bay=dropTarget(e)
    if(!bay)return
    const to=bay.dataset.bay||bay.dataset.mini
    // A drag is equivalent to two taps. Ignore a different crate when a
    // previous selection is still active, and never close the truck here.
    press(m,held.b.dataset.mini)
    if(!m.retry&&'pick'+m.selected===held.b.dataset.mini)take(to)
    else{context.sound?.('try');render()}
    return
   }
   if(e.type==='pointerup'&&held.ready){
    m.dropX=held.dropX;take(held.b.dataset.mini)
   }
   return
  }
  if(!m.held||e.pointerId!==m.contact)return
  m.held=false;beatButton?.classList.remove('pressed','glow')
  if(e.type!=='pointerup'){m.grip=null;m.lockedPress=null;return}
  m.lockedPress=clamp(((e.timeStamp-m.heldStamp)||0)/1000,0,3)
  // Touch browsers do not have to synthesize click after the finger
  // moves. Count a held drop exactly once even if there is also a click.
  if(milkTouch&&m.hands&&!m.training){
   skipClick=true
   take('next')
  }
 }
 function click(e){
  if(skipClick&&e.detail){skipClick=false;return}
  m.dropX=null
  if(milkTouch){
   const match=milkPicture(e)
   if(match==='rest'){
    const clue=roundClue(m)
    context.guideVoice?.(clue.key,clue.step,true)
    return
   }
   if(match&&!(match.startsWith('pick')&&m.cups&1<<Number(match.slice(4))))return take(match)
  }
  if(slideCrates){
   const bay=e.target.closest?.('[data-bay]')
   if(bay){
    if(m.selected>=0)return take(bay.dataset.bay)
    const clue=roundClue(m)
    if(clue)context.guideVoice?.(clue.key,clue.step,true)
    return
   }
  }
  if(kind==='feed'&&context.helper&&e.target.closest?.('.mini-order')){
   const clue=roundClue(m)
   if(clue){
    context.guideVoice?.(clue.key,clue.step,true)
    const b=get('[data-mini="'+clue.target+'"]')
    if(b&&context.point&&!m.c.reduced)b.animate?.([{scale:1},{scale:1.09},{scale:1}],{duration:425})
   }
   return
  }
  const choice=e.target.closest?.('button[data-mini]')
  if(choice&&!choice.disabled&&root.contains(choice))take(choice.dataset.mini)
 }
 function keyboard(e){
  if(stopped||e.altKey||e.metaKey||e.ctrlKey||e.isComposing||e.defaultPrevented)return
  const target=e.target
  const submit=target.dataset?.slide==='hand'&&(e.code==='Space'||e.key==='Enter')||
   target.dataset?.slide==='ask'&&e.key==='Enter'
  if(!submit&&target.matches?.('input,textarea,[contenteditable="true"]'))return
  const hotkey=['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6'].indexOf(e.code)
  const handKey=m.hands&&!m.training&&['Digit1','Digit2','ArrowLeft','ArrowRight'].includes(e.code)
  const isNext=handKey&&Number(['Digit2','ArrowRight'].includes(e.code))===m.scores.length%2
  const key=submit||isNext?'next':hotkey>=0?'pick'+hotkey:e.key==='Backspace'?'undo':
   e.code==='Space'&&kind==='milk'&&target.dataset?.mini!=='mode'?'next':
   e.key==='Enter'&&target===root?'next':''
  if(!key){
   if(e.repeat&&(e.key==='Enter'||e.code==='Space'))e.preventDefault()
   return
  }
  const b=get('[data-mini="'+key+'"]')
  if(!b)return
  e.preventDefault()
  if(!b.disabled&&!e.repeat)take(key)
 }
 function stop(){
  if(stopped)return
  stopped=true
  if(frameId)win.cancelAnimationFrame(frameId)
  root.removeEventListener('pointerdown',grip)
  root.removeEventListener('pointermove',carry)
  root.removeEventListener('pointerup',release)
  root.removeEventListener('pointercancel',release)
  root.removeEventListener('lostpointercapture',release)
  root.removeEventListener('keydown',keyboard)
  root.removeEventListener('click',click)
  root.removeEventListener('input',move)
  doc.removeEventListener('visibilitychange',visibility)
  root.remove()
  if(active?.stop===stop)active=null
 }
 active={stop}
 if(ending){
  get('.mini-badge').innerHTML=bubbles(m)
  doc.addEventListener('visibilitychange',visibility)
  root.tabIndex=-1
  draw();schedule()
  return
 }
 root.addEventListener('pointermove',carry)
 root.addEventListener('pointerdown',grip)
 root.addEventListener('pointerup',release)
 root.addEventListener('pointercancel',release)
 root.addEventListener('lostpointercapture',release)
 root.addEventListener('keydown',keyboard)
 root.addEventListener('input',move)
 root.addEventListener('click',click)
 doc.addEventListener('visibilitychange',visibility)
 render()
 root.focus({preventScroll:true})
 schedule()
}
if(typeof module!=='undefined'&&module.exports)module.exports={create,press,input,views,paint,backdrop,mount,destroy,roundClue,
 tripFrame,qualities,limit,milkGoal,milkWidth,milkPosition,rpm,ideal,askUnit,sets}
function visitMilk(host,c,n){
 const m=create('milk',c)
 m.training=0;m.scores=Array(n).fill(100)
 mount(host,'milk',c,null,m)
}
return {mount,destroy,backdrop,visitMilk}
})()
