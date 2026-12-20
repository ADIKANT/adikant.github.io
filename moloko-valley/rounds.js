// Deterministic round rules. No rendering, wall clock, farm mutations or market RNG.
const DairyRounds=(()=>{
'use strict'
const {floor,max,min,round,abs,PI,cos}=Math
const clamp=(x,a=0,b=1)=>max(a,min(b,x))
const int=(v,other=0)=>Number.isFinite(v)?round(v):other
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
const milkSteps=6
function milkPosition(m,t){
 if(m.manual)return m.hand
 // Position is stationary at the ends of each stroke and fastest near its centre.
 return 50-48*cos((t-(m.restart||0))*m.tempo+m.phase)
}
// Adjacent beats never overlap, even with a fully trusting cow. The hand
// slider retains its position on each beat for an equivalent untimed path.
const milkLabel=m=>m.hands?'Капля':m.c.check?'Проверка':m.machine?'Пульс':'Такт'
function milkGoal(m){return m.rhythm[m.scores.length%milkSteps]}
// Some 12+ rounds use a slightly narrower target. The first round and
// the easy setting retain the wide range. All adult levels visit the centre.
function mixedBeats(m){
 return m.c.milkLevel==='normal'&&m.c.adult&&!!m.c.recentRhythm&&(int(m.c.seed)+int(m.c.day)+int(m.cow.id))%3!==0
}
function milkWidth(m){return m.band??(mixedBeats(m)?11+round(m.trust/40):(m.c.milkLevel==='hard'?9:13)+round(m.trust/25))}
// Same-side steps in advanced play break simple left-right alternation.
// Compare every earlier target, even those an odd number of beats ago.
function freeTarget(m,radius,line,x,pad=4){
 return (!line.length||abs(x-line.at(-1))>=2*radius+pad)&&
  line.every(mark=>abs(mark-x)>=(m.beats===3?9:5))
}
function milkPattern(m,rng){
 const radius=milkWidth(m),right=rng(2)
 const place=(x,i)=>(right+i)%2?100-x:x
 for(let attempt=0;attempt<16;attempt++){
  const pattern=[]
  for(let i=0;i<m.beats;i++){
   const pool=[]
   for(let x=radius+1;x<=44;x++){
    const mark=place(x,i)
    if(freeTarget(m,radius,pattern,mark))pool.push(mark)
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
// A fallback is still a playable board. Every possible choice must clear
// both the last cow-specific pattern and the most recent herd pattern.
function variedAgainst(line,previous,beats){
 const left=beats-line.length
 for(const old of previous){
  let moved=left,shape=left
  for(let i=0;i<line.length;i++){
   const delta=abs(line[i]-old[i])
   if(delta<5)return false
   if(delta>=9)moved++
   if(abs(line[i]+old[i]-100)>=9)shape++
  }
  if(2*moved<beats||3*shape<beats)return false
 }
 return true
}
// Reserve the middle before choosing its neighbours. Choosing the sides
// first used to remove the centre even before the first attempt.
function adultRhythm(m,rng){
 const n=m.beats,hard=m.c.milkLevel==='hard',check=m.c.check
 const last=[check?null:m.cow.lastRhythm,m.c.recentRhythm].filter(a=>a?.length===n)
 const history=[...(check?[]:m.cow.rhythms||[]),...last]
  .filter(a=>a?.length===n).filter((a,i,rows)=>rows.findIndex(b=>b.join()===a.join())===i)
 const traces=history.flatMap(a=>[a,a.map(x=>100-x)])
 const mid=x=>abs(x-50)<=5
 const spots=shuffle(Array.from({length:n},(_,i)=>i),rng)
 const desired=milkWidth(m)
 // The broadest green zones may leave only one permissible neighbour.
 // Try the full size first. A tight pair of previous patterns can require
 // a smaller band. Drawing and scoring always use the same real width.
 let best,low=Infinity
 for(let radius=desired;radius>=9;radius--){
  const pad=radius<=13?4:1,step=2*radius+pad
  const xs=Array.from({length:99-2*radius},(_,i)=>i+radius+1)
  const decks=spots.map((_,i)=>xs.filter(x=>last.every(old=>abs(x-old[i])>=5)))
  const anchors=spots.map(i=>[i,shuffle(decks[i].filter(mid),rng)]).filter(a=>a[1].length)
  if(!anchors.length)continue
  const worth=line=>{
   let worst=0,total=0
   for(const old of traces){
    let hits=0,gold=0,moves=0
    for(let i=0;i<n;i++){
     const diff=abs(line[i]-old[i])
     if(diff<=radius)hits++
     if(diff<=4)gold++
     if(i&&abs((line[i]-line[i-1])-(old[i]-old[i-1]))<9)moves++
    }
    const risk=Number(hits===n||gold>=n-1)*10000+hits*8+gold*20+moves*5
    worst=max(worst,risk);total+=risk
   }
   const same=line.some((x,i)=>i&&(x-50)*(line[i-1]-50)>0)
   const shared=last.reduce((p,a)=>p+line.filter((x,i)=>mid(x)&&mid(a[i])).length,0)
   const inner=line.filter(x=>abs(x-50)<=17).length
   return worst+total/20+shared*35+(hard&&!check&&!same?500:0)+
    (!check&&inner<2?44:0)+4*(desired-radius)
  }
  // Spread attempts over all six beats, including both ends. Fill each
  // arm outwards, so even a very narrow choice of neighbour remains viable.
  let good=0
  for(let k=0;k<anchors.length*24;k++){
   const [slot,centres]=anchors[k%anchors.length]
   const line=Array(n)
   line[slot]=centres[floor(k/anchors.length)%centres.length]
   const first=rng(2)?1:-1
   let ready=true
   for(const dir of [first,-first]){
    for(let i=slot+dir;i>=0&&i<n;i+=dir){
     const choices=decks[i].filter(x=>abs(x-line[i-dir])>=step&&
       line.every(mark=>abs(mark-x)>=(check?9:5))&&
       (!mid(x)||!check&&abs(x-line[slot])>=8))
     if(!choices.length){ready=false;break}
     line[i]=choices[rng(choices.length)]
    }
    if(!ready)break
   }
   if(!ready||!variedAgainst(line,last,n)||!line.some(x=>x<=33)||!line.some(x=>x>=67))continue
   const cost=worth(line)
   if(cost<low){best=line;low=cost;m.band=radius}
   if(++good>=16&&low<500)break
  }
  if(low<10000)break
 }
 if(best)return best
 // Imported histories can be legitimate numbers but rule out every middle
 // coordinate (for instance two legacy lines full of 46 and 54). This
 // construction always offers a reachable centre and disjoint bands.
 m.band=min(14,desired)
 const line=[18,48+rng(5),82,32,70,24].slice(0,n)
 if(rng(2))line.reverse()
 return rng(2)?line.map(x=>100-x):line
}
function freshRhythm(m,rng){
 if(m.c.adult)return adultRhythm(m,rng)
 // The guided children's slider retains its familiar alternating motion.
 const first=milkPattern(m,rng)
 const previous=[m.c.check?null:m.cow.lastRhythm,m.c.recentRhythm].filter(a=>a?.length===m.beats)
 if(!previous.length)return first
 const radius=milkWidth(m),startRight=Number(first[0]>50)
 // Prune partial lines that can no longer change half the beats by nine
 // ticks or distinguish the new line from a reflection of either history.
 const varied=line=>variedAgainst(line,previous,m.beats)
 // Hard: a broad green band no longer makes alternating two positions
 // sufficient. Include a short move on the same side within each full
 // sequence, and keep a usable gap between the two entire target bands.
 if(m.c.milkLevel==='hard'||mixedBeats(m)){
  const limit=radius+1,coords=Array.from({length:101-2*limit},(_,i)=>limit+i)
  const right=first[0]>50
  for(const gap of [9,5])for(const side of [right,!right]){
   const pools=first.map((_,i)=>shuffle(coords.filter(x=>(i||x!==50&&(x>50)===side)&&previous.every(old=>abs(old[i]-x)>=gap)),rng))
   const line=[]
   let budget=320
   function fill(i,near){
    if(--budget<0)return false
    for(const x of pools[i]){
     if(!freeTarget(m,radius,line,x))continue
     const same=near||i>0&&(x-50)*(line[i-1]-50)>0
     const left=m.beats-i-1
     if(!same&&left===0)continue
     line.push(x)
     if(varied(line)&&(!left||fill(i+1,same)))return true
     line.pop()
     if(budget<0)break
    }
    return false
   }
   if(fill(0,false))return line
  }
 }
 if(previous.every(old=>first.every((x,i)=>abs(old[i]-x)>=9))&&varied(first))return first
 // Keep the initial side if feasible. Always try the wider gap first.
 // Even five ticks puts the old centre outside the new gold target.
 for(const right of [startRight,1-startRight])for(const gap of [9,7,5]){
  const choices=first.map((_,i)=>{
   const pool=[]
   for(let x=radius+1;x<=44;x++){
    const mark=(right+i)%2?100-x:x
    if(previous.every(old=>abs(old[i]-mark)>=gap))pool.push(mark)
   }
   return shuffle(pool,rng)
  })
  if(choices.some(pool=>!pool.length))continue
  let budget
  const line=[]
  function fill(i){
   if(--budget<0)return false
   for(const x of choices[i]){
    if(!freeTarget(m,radius,line,x))continue
    line.push(x)
    if(varied(line)&&(line.length===m.beats||fill(i+1)))return true
    line.pop()
    if(budget<=0)return false
   }
   return false
  }
  // A first choice near the centre can rule out many completions.
  // Explore a few different prefixes instead of exhausting one branch.
  for(let attempt=0;attempt<(gap===5?48:2);attempt++){
   budget=96
   if(fill(0))return line
   for(let i=0;i<choices.length;i++)choices[i]=shuffle(choices[i],rng)
  }
 }
 // At full trust two different histories can rule out all alternating
 // patterns with four ticks of padding. Keep the bands disjoint and
 // preserve the history gaps, allowing just one clear tick between bands.
 const pools=first.map((_,i)=>shuffle(Array.from({length:99-2*radius},(_,j)=>radius+1+j)
  .filter(x=>previous.every(old=>abs(x-old[i])>=5)),rng))
 let budget=12000
 const flex=[]
 function recover(i){
  if(--budget<0)return false
  for(const x of pools[i]){
   if(!freeTarget(m,radius,flex,x,1))continue
   flex.push(x)
   if(varied(flex)&&(flex.length===m.beats||recover(i+1)))return true
   flex.pop()
   if(budget<=0)break
  }
  return false
 }
 return recover(0)?flex:first
}
function breakfast(m,c,rng){
  const fav=m.fav=clamp(int(m.cow.favorite),0,names.length-1)
  const history=m.cow.breakfastLog||[],last=history.at(-1),recent=history.slice(-4)
  m.requested=Number.isInteger(c.requested)&&names[c.requested]?c.requested:fav
  const lastSeen=n=>history.map(a=>a.answer).lastIndexOf(n)
  const variety=shuffle(names.map((_,i)=>i),rng).sort((a,b)=>lastSeen(a)-lastSeen(b))
  // Three large targets on a small phone. Always offer the favourite, the
  // current wish and a less familiar food. The first round teaches hay.
  const basket=[...new Set([fav,...(c.quickFeed&&c.adult&&!c.intro?[m.requested]:[0]),...variety])].slice(0,3).sort((a,b)=>a-b)
  const side=basket[1+rng(2)],turn=int(c.day)+int(c.seed)+int(m.cow.id)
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
  m.recipes=[duo,daily(basket,'side'),daily([...basket,fav],'treat')]
  m.trays=[daily(basket,'tray'),shuffle(basket,rng),shuffle(basket,rng)]
  for(let i=1;i<m.trays.length;i++)if(m.trays[i].join()===m.trays[i-1].join())m.trays[i].push(m.trays[i].shift())
  if(c.intro)m.recipes.pop()
  else if(c.quickFeed)m.recipes=m.recipes.slice(-1)
  m.trays.length=m.recipes.length
  m.recall=!!(c.quickFeed&&c.adult&&!c.intro)
  if(!m.recall){
   m.task='heart'
   m.heart=m.recipes.map(row=>{
    const slots=row.map((v,i)=>v===fav?i:-1).filter(i=>i>=0)
    return slots[rng(slots.length)]
   })
   return
  }
  // Two decisions on one tray. The first pair is given. Remember the
  // request, then complete the three food groups. The tray stays solvable
  // after a reload, even when the cow asks for the same treat as before.
  if(c.expert&&last?.task!=='pair'&&(turn%3===1||history.length>=4&&!recent.some(a=>a.task==='pair'))&&last?.answer!==m.requested){
   const request=m.requested
   for(const missing of shuffle(basket.filter(v=>v!==request),rng)){
    const rest=basket.find(n=>n!==request&&n!==missing)
    for(const given of shuffle([[request,rest],[rest,request]],rng)){
     const want=given.concat([request,missing])
     if(want.join('')===last?.order)continue
     const tray=shuffle(orders(basket),rng).find(t=>t.join('')!==last?.tray&&want.map(v=>t.indexOf(v)).join('')!==last?.gesture)
     if(!tray)continue
     m.task='pair';m.recipes=[want];m.trays=[tray];m.heart=[2]
     m.pairs=shuffle([[request,missing],[rest,missing],[request,rest],[rest,rest]],rng)
     m.meal={day:c.day,task:m.task,answer:request,requested:request,order:want.join(''),gesture:want.map(v=>tray.indexOf(v)).join(''),tray:tray.join('')}
     return
    }
   }
  }
  const foods=shuffle(basket,rng),tasks=shuffle(['heart','wish','missing'],rng)
  // A remembered request may be any of the three foods. The visible tray
  // never tells which one was on the card. Only a deduction has a missing kind.
  // A deduction about the favourite could give the same answer as both
  // memory questions tomorrow. Reserve it for the heart and wish cards.
  const rare=foods.filter(n=>n!==fav).sort((a,b)=>lastSeen(a)-lastSeen(b))[0]
  const memory=history.filter(a=>a.task==='wish')
  const fresh=!memory.slice(-2).some(v=>v.answer===m.requested)
  const overdue=history.length>=5&&lastSeen(rare)<history.length-5
  const priority=k=>{
   const answer=k==='wish'?m.requested:k==='heart'?fav:rare
   const gap=history.length-1-history.map(a=>a.task).lastIndexOf(k)
   return (overdue&&answer===rare?54:0)-(last?.task===k?200:0)+
    (gap>=4?32:0)+(fresh&&k==='wish'&&history.length?7:0)-
    (answer===last?.answer?72:0)-(history.at(-2)?.task===k?5:0)+
    (!recent.some(a=>a.answer===answer)?3:0)
  }
  m.task=tasks.sort((a,b)=>priority(b)-priority(a))[0]
  const answer=m.task==='wish'?m.requested:m.task==='heart'?fav:rare
  const others=foods.filter(x=>x!==answer)
  const visible=m.task==='missing'?[...others,others[rng(2)]]:basket
  const options=shuffle(orders(visible),rng),slots=shuffle([0,1,2,3],rng)
  for(const slot of slots)for(const row of options){
   const want=row.slice();want.splice(slot,0,answer)
   if(want.join('')===last?.order)continue
   const trays=shuffle(orders(basket),rng)
   const pattern=tray=>want.map(v=>tray.indexOf(v)).join('')
   const tray=trays.find(v=>pattern(v)!==last?.gesture&&v.join('')!==last?.tray)
   if(!tray)continue
   m.recipes=[want];m.heart=[slot];m.trays=[tray]
   m.meal={day:c.day,task:m.task,answer,requested:m.requested,order:want.join(''),gesture:pattern(tray),tray:tray.join('')}
   return
  }
}
function foodResult(want,picks){
 const index=want.findIndex((v,k)=>v!==picks[k])
 const count=want.filter((v,k)=>v===picks[k]).length
 return {count,size:want.length,index,right:want[index],given:picks[index]}
}
function pulse(m){
 const diff=m.hands?(m.c.reduced||m.strokeTime>=.32?0:8):abs((m.grip??milkPosition(m,m.t))-milkGoal(m))
 return {diff,score:clamp(round(100-3*max(0,diff-milkWidth(m))),0,100)}
}
const qualities=xs=>[0,1,2].map(i=>xs.reduce((v,x)=>v+(x===i?2:x===(i+2)%3?1:0),0))
function tasting(m,c,rng){
  // Each unordered four-note blend has one stable number and one unique
  // target. Sampling blends, rather than notes, prevents overusing 2+1+1.
  const profiles=[]
  for(let a=0;a<=4;a++)for(let b=0;b<=4-a;b++)
   profiles.push([...Array(a).fill(0),...Array(b).fill(1),...Array(4-a-b).fill(2)])
  const available=profiles.map((_,i)=>i).filter(i=>!c.tastes?.includes(i))
  const hard=c.adult&&c.questionLevel==='hard'
  const draw=randomFor('taste-budget',c)
  m.taste=available[(hard?draw:rng)(available.length)]
  const range=hard&&(c.blend?c.blend==='precise':draw(2)===1)
  if(range){
   const prices=shuffle([3,5,8],rng)
   const offers=profiles.map((recipe,id)=>({id,v:qualities(recipe),cost:recipe.reduce((n,i)=>n+prices[i],0)}))
   // Define ranges first, then solve all fifteen compositions. The minimum
   // must be unique, attainable and distinct from the recent recipes.
   const proposals=[]
   for(const a of offers)for(const b of offers){
    if(a.id>=b.id||a.v.some((v,i)=>abs(v-b.v[i])>2))continue
    const band=a.v.map((v,i)=>[min(v,b.v[i]),max(v,b.v[i])])
    const fit=offers.filter(z=>z.v.every((v,i)=>v>=band[i][0]&&v<=band[i][1])).sort((x,y)=>x.cost-y.cost)
    if(fit.length<2||fit[0].cost===fit[1].cost||!available.includes(fit[0].id))continue
    proposals.push({band,winner:fit[0],second:fit[1]})
   }
   if(proposals.length){
    const {band,winner,second}=proposals[draw(proposals.length)]
    m.band=band;m.taste=winner.id;m.target=winner.v;m.prices=prices
    m.budget=second.cost+draw(3);m.minimum=winner.cost
    return
   }
  }
  const notes=shuffle(profiles[m.taste],rng)
  m.target=qualities(notes)
  if(c.adult&&c.questionLevel!=='easy'&&rng(4)===1){
   m.picks=notes.slice(0,3);m.correction=true
  }
  if(hard){
   m.prices=shuffle([3,5,8],rng)
   m.budget=notes.reduce((n,i)=>n+m.prices[i],0)
  }
}
function tasteResult(m,picks){
 const actual=qualities(picks),diff=actual.reduce((d,v,i)=>d+abs(v-m.target[i]),0)
 const cost=m.prices?picks.reduce((sum,i)=>sum+m.prices[i],0):0
 const penalty=m.budget&&cost>m.budget?min(30,(cost-m.budget)*4):0
 // One substitution changes the three scales by four points in total.
 // A close full recipe earns interest (70+). Only exact recipes reach 75
 // on Practice and Tasks. A single correction has just one decision.
 const graded=m.budget||m.c.questionLevel==='normal'||m.c.questionLevel==='hard'
 const rate=graded?(m.correction?9:7):3
 const fits=m.band?actual.every((v,i)=>v>=m.band[i][0]&&v<=m.band[i][1]):diff===0
 const base=m.band&&diff?(fits?72:clamp(84-diff*6,0,64)):clamp(100-diff*rate,0,100)
 const score=max(0,base-penalty)
 return {diff,cost,penalty,base,score,fits}
}
const percent=x=>clamp(round(x),0,100)
const average=list=>percent(list.reduce((a,b)=>a+b,0)/max(1,list.length))
const answer=(score,summary,extra={})=>({score:percent(score),summary,...extra})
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
 if(m.c.adult)road.splice(2,2,...deliveryQuestions(m,rng))
 return road
}
function drivingReport(m){
 const turns=m.road.map(([name,,speed,names=speedNames,why],i)=>({name,why,you:names[m.picks[i]],ideal:names[speed],score:m.scores[i],ok:m.picks[i]===speed}))
 const hits=turns.filter(r=>r.ok).length
 const near=turns.some(r=>!r.ok&&r.score>0)
 const tip=near?' Близкий темп тоже приносит часть баллов.':hits===0?' На поворотах и кочках стоит замедлиться.':''
 return answer(average(m.scores),hits===4?'Все четыре решения верны.':'Верных решений '+hits+' из 4.'+tip,{route:m.route,turns})
}
function chamberSize(m,temp){
 return m.c.tour?max(1,m.crates.filter(a=>a.temp===temp).length):2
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
 return {score,problem,bad,errors:placements.flatMap((x,i)=>x.order&&x.cold?[]:[i])}
}
function crateInfo(rng){
 const temps=shuffle([2,2,5,5],rng)
 const boxes=shuffle(temps.map((temp,i)=>({id:i,stop:i+1,temp})),rng)
 if(boxes.every((box,i)=>box.stop===4-i))boxes.reverse()
 return boxes
}
// Time and cargo are copied from the route quote. The queue and
// the bays are explicitly practice situations, never actual delays.
function deliveryQuestions(m,rng){
 const c=m.c,rate=c.rates?.[m.route]||{},q=max(1,int(c.quantity,1))
 const route={short:'Грунтовка',safe:'Шоссе',fast:'Экспресс'}[m.route]
 const wet=m.weather.snow||m.weather.rain||m.weather.fog
 const mins=rate.minutes??({short:70,safe:55,fast:40})[m.route]
 const limit=Number.isFinite(c.timeLeft)?max(0,c.timeLeft):mins+30
 const queue=(wet?10:0)+5*(1+rng(5)),left=limit-mins-queue
 function question(name,body,options,key,why){
  const names=shuffle(options,rng)
  return [name,body,names.indexOf(key),names,why]
 }
 const n=abs(left),time=left<0?'Опоздание':left===0?'Точно в срок':'Есть запас'
 const window=c.deadline==='Показ'?'До конца показа':c.deadline==='Завтрак'?'До конца завтрака':'До конца приемки'
 const due=(c.deadline&&window==='До конца приемки'?c.deadline+'. ':'')+window+' '+limit+' мин. '
 const start=due+route+'. Дорога займет '+mins+' мин. '
 const times=()=>question('Учебная очередь',start+'Если ждать еще '+queue+' мин, успеем?',
  ['Есть запас','Точно в срок','Опоздание'],time,'На дорогу и очередь уйдет '+(mins+queue)+' мин. '+(left<0?'Опоздаем на '+n+' мин.':left?'В запасе '+n+' мин.':'Успеем впритык.'))
 const wait=()=>{
  const sign=left<0?'На сколько минут не успеваем?':'Сколько минут останется в запасе?'
  const options=shuffle([n-10,n-5,n+5,n+10,n+queue+10].filter(x=>x>=0),rng)
  return question('Учебная очередь',start+'У ворот очередь на '+queue+' мин. '+sign,
   [n,...options.slice(0,2)].map(x=>x+' мин'),n+' мин','Сравните '+limit+' и '+(mins+queue)+' мин. Разница '+n+' мин.')
 }
 const numberTask=(name,body,value,unit,step,reason)=>{
  const delta=max(1,step)
  const near=shuffle([value-delta,value+delta,value+2*delta,value-2*delta].filter(x=>x>=0),rng)
  const choices=[value,...near.slice(0,2)].map(v=>v+' '+unit)
  return question(name,body,choices,choices[0],reason)
 }
 const waitLimit=()=>{
  const reserve=limit-mins
  const prompt=reserve<0?'На сколько минут нужно сократить путь?':'Сколько минут можно ждать без опоздания?'
  return numberTask('Время в пути',start+prompt,abs(reserve),'мин',1+rng(7),'Разница между '+limit+' и '+mins+' мин составляет '+abs(reserve)+' мин.')
 }
 const alternatives=Object.entries(c.rates||{}).filter(([k,t])=>k!==m.route&&Number.isFinite(t?.freight)&&Number.isFinite(rate.freight)&&t.minutes!==mins&&t.freight!==rate.freight)
 const cost=()=>{
  const [key,t]=alternatives[rng(alternatives.length)]
  const other={short:'Грунтовка',safe:'Шоссе',fast:'Экспресс'}[key]
  const diff=abs(t.freight-rate.freight),minutes=abs(mins-t.minutes),expensive=(t.minutes<mins)===(t.freight>rate.freight)
  return numberTask('Сравнение дорог',(c.deadline?due:'')+route+', '+mins+' мин, '+rate.freight+' ₽. '+other+', '+t.minutes+' мин, '+t.freight+' ₽. На сколько '+(expensive?'дороже':'дешевле')+' быстрый рейс?',diff,'₽',5+rng(9),
   'Разница '+diff+' ₽ и '+minutes+' мин. Учебное сравнение не меняет маршрут.')
 }
 const options=[wait,waitLimit]
 if(abs(left)<=15)options.push(times)
 if(alternatives.length)options.push(cost)
 // Rotation is keyed to the day, not opening or closing the practice card.
 // For appointments that are already tight, keep the arrival in focus.
 const expertTasks=alternatives.length?[waitLimit,wait,cost]:[waitLimit,wait]
 const hard=c.questionLevel==='hard'||(c.expert&&!c.questionLevel)
 const turn=int(c.day)+int(c.dispatchTurn)
 const phase=(int(c.seed)+turn)%expertTasks.length
 const a=hard&&Number.isFinite(c.timeLeft)?
  (abs(left)<=15&&phase===1?times:expertTasks[phase])():options[rng(options.length)]()
 const label=c.product||'Заказ',cap=hard&&q>2?2+rng(min(5,q-2)):1+rng(max(1,min(6,q-1))),trips=Math.ceil(q/cap)
 const load=()=>{
  if(hard){
   const minutes=2+rng(4),prep=1+rng(4)
   return numberTask('Время разгрузки',q+' ящ. Тележка вмещает '+cap+' ящ. На подготовку уйдет '+prep+' мин, на каждую ходку еще '+minutes+' мин. Сколько минут нужно на всю партию?',prep+minutes*trips,'мин',minutes,
    'Всего ходок '+trips+'. На них уйдет '+(minutes*trips)+' мин, на подготовку еще '+prep+' мин.')
  }
  const values=trips>1&&rng(2)?[trips-1,trips,trips+1]:trips>2&&rng(2)?[trips-2,trips-1,trips]:[trips,trips+1,trips+2]
  return question('Разгрузка',label+', '+q+' ящ. На тележку помещается '+cap+' ящ. За сколько ходок можно разгрузить машину быстрее всего?',
   values.map(String),String(trips),'Одной ходкой увезем до '+cap+' ящ. Всего нужно '+trips+'.')
 }
 const gate=()=>{
  const cover=wet?'под крышей':m.weather.temp>=25?'с охлаждением':'с тележкой'
  const names=['А','Б','В'],[key,closed,slow]=shuffle(names,rng)
  const first=2+rng(4),second=first+1+rng(5)
  if(hard){
   const extra=1+rng(4),gap=1+rng(3),slowWait=first-1
   const sums=shuffle([key+' '+first+' + '+extra,slow+' '+slowWait+' + '+(extra+1+gap),closed+' 0 + '+extra],rng).join(', ')
   return question('Учебная разгрузка','Нужны ворота '+cover+'. Подходят '+[key,slow].sort().join(' и ')+'. Ожидание + разгрузка в минутах. '+sums+'. Где закончим раньше?',
    names,key,'У ворот '+key+' уйдет '+(first+extra)+' мин, у '+slow+' еще на '+gap+' мин больше. Ворота '+closed+' не подходят.')
  }
  const line=shuffle([key+' за '+first,slow+' за '+second,closed+' за '+(first-1)],rng).join(', ')
  return question('Учебная разгрузка',route+'. Нужны ворота '+cover+'. Подходят '+[key,slow].sort().join(' и ')+'. Где освободимся раньше? Время в минутах. '+line+'.',
   names,key,'Подходят '+key+' и '+slow+'. У ворот '+key+' сэкономим '+(second-first)+' мин.')
 }
 const quality=()=>{
  const quality=max(0,rate.quality||0),needed=c.standard,d=quality-needed
  if(hard&&!rate.loss&&d>=0){
   const premium=20+5*rng(5),fee=5*(1+rng(q===1?3:7)),net=premium*q-fee
   return numberTask('Учебная премия','Приняли '+q+' ящ. За каждый доплатят '+premium+' ₽. Проверка всей партии стоит '+fee+' ₽. На сколько вырастет прибыль?',net,'₽',fee,
    'За '+q+' ящ. начислят '+(premium*q)+' ₽. Вычитаем '+fee+' ₽ один раз.')
  }
  if(d!==0)return numberTask('Приемка груза',label+'. При выезде '+(quality+rate.loss)+' б., в пути потеряем '+rate.loss+' б. Нужно '+needed+'. '+
   (d>0?'Сколько баллов останется сверх нормы?':'Сколько баллов не хватит?'),abs(d),'б.',1+rng(3),
   'После дороги '+quality+' б. Разница с нормой '+abs(d)+' б.')
  const right=d===0?'Ровно норма':d<0?'Ниже нормы':'Выше нормы'
  return question('Приемка груза',label+'. Норма магазина '+needed+'. В пути потеряем '+rate.loss+'. В кузове при выезде '+(quality+rate.loss)+'. Что покажет проверка?',
   ['Выше нормы','Ровно норма','Ниже нормы'],right,'После дороги качество '+quality+'. '+right+'.')
 }
 const pool=q>1?[load,gate]:[gate]
 if(c.standard>0&&rate.quality>0&&!rate.short&&!rate.expires)pool.push(quality)
 const item=(floor(int(c.seed)/3)+turn)%pool.length
 return [a,pool[item]()]
}
function roadScore(m,step,i){
 const [,,goal,bays]=m.road[step]
 if(bays)return Number(goal===i)*100
 if(m.c.adult&&goal!==i)return i<goal?34:16
 return [100,68,36][goal-i]??max(0,100-50*(i-goal))
}

// A scene owns a round until the first returned result. Only the farm can
// commit that result. None of these seven rules depend on a browser.
const names=['Сено','Морковь','Яблоко','Груша','Тыква']
const serve=i=>['сено','морковь','яблоко','грушу','тыкву'][i]
const paths=['short','safe','fast']
const formatter=new Intl.NumberFormat('ru-RU')
const num=n=>formatter.format(n)
const rub=n=>num(n)+' ₽'
function millSpeed(wind,sail,grain){return round(42+(wind+5)*(sail+1)*2.1-grain*13)}
const rpm=m=>millSpeed(m.winds[m.scores.length],m.sail,m.grain)
const ideal=m=>m.goals[m.scores.length]
function truckPosition(m){
 const {from,to,at,duration}=m.motion
 const u=m.c.reduced?1:clamp((m.t-at)/duration)
 const x=from+(to-from)*u*u*(3-2*u)
 const speed=clamp((to-from)*6*u*(1-u)/duration/120)
 return {x,speed}
}
// Price is an integer in roubles. A buyer can pay a premium for either a full
// shelf or a small trial batch. The last firm offer remains available.
function limit(m,qty){
 const fit=m.maxQ===1?1:1-abs(qty-m.goal)/max(m.goal-1,m.maxQ-m.goal)
 const premium=m.premium+round(fit*m.flex)
 return clamp(round(m.base*(100+premium-m.impatience)/100),m.low,m.high)
}
const askUnit=m=>clamp(round(m.base*m.ask/100),m.low,m.high)
const tradeCost=(m,qty)=>m.c.costTable?.[qty]?.total??m.cost*qty
function feasibleBid(m,qty){
 const f=m.c.costTable?.[qty]?.forecast
 return !f||f.withBuy>=qty
}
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
  breakfast(m,c,rng)
  break
 }
 case 'milk':
  m.manual=Boolean(c.reduced||c.untimed)
  m.trust=clamp(int(m.cow.trust,50),0,100)
  m.hand=50;m.machine=!!c.machine;m.gold=0;m.cups=0;m.held=false
  m.hands=!!c.untimed&&!m.machine;m.strokeTime=0;m.lockedPress=null
  m.training=c.teachMilk?1:m.machine?3:0
  m.beats=c.check?3:milkSteps
  m.rhythm=freshRhythm(m,m.machine?randomFor('pulse',c):rng)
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
   const changed=c.expert&&i===1?targets.filter(target=>{
    for(let s=0;s<3;s++)for(let g=0;g<3;g++){
     if(abs(millSpeed(m.winds[0],s,g)-prior)<=5&&abs(millSpeed(w,s,g)-target)<=5)return false
    }
    return true
   }):[]
   const choices=changed.length?changed:targets
   prior=choices[rng(choices.length)]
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
  tasting(m,c,rng)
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
  for(let q=1;q<=m.maxQ;q++)if(feasibleBid(m,q))m.best=max(m.best,limit(m,q)*q-tradeCost(m,q))
  if(c.limitBids)while(m.qty>1&&!feasibleBid(m,m.qty))m.qty--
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
 const pick=m.kind==='feed'?!!m.trays[m.scores.length]?.includes(i):i>=0&&i<3
 const confirm=action==='next',undo=action==='undo'
 const {scores,picks}=m,step=scores.length
 m.flash=action;m.fx=m.t;m.retry=''
 switch(m.kind){
 case 'feed':{
  const want=m.recipes[step]
  if(action==='recall'){m.recall=!m.recall;m.feedback='';return}
  if(m.pairs){
   if(/^basket[0-3]$/.test(action)){
    const chosen=Number(action.slice(-1))
    m.basket=chosen
    picks.splice(0,picks.length,...want.slice(0,2),...m.pairs[chosen])
    m.feedback='Вы выбрали '+serve(picks[2])+', затем '+serve(picks[3])+'.'
    return
   }
   if(undo){m.basket=undefined;picks.length=0;m.feedback=''}
   if(!confirm)return
  }
  if(m.pairs&&pick)return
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
   const check=m.pairs?foodResult(want.slice(2),picks.slice(2)):foodResult(want,picks),{count,size}=check
   if(check.index>=0&&!m.mistake)m.mistake={...check,round:step+1}
   scores.push(100*count/size)
   if(scores.length===m.recipes.length){
    const x=m.mistake
    const summary=x&&m.pairs?'Совпало '+x.count+' из 2. '+(x.index===0?'Просьба дня':'Недостающий корм')+' '+names[x.right].toLowerCase()+'. Вы выбрали '+serve(x.given)+'.':x?'Порция '+x.round+'. Совпало '+x.count+' из '+x.size+'. Место '+(x.index+1)+'. Нужно положить '+serve(x.right)+', вы выбрали '+serve(x.given)+'.':
     'Все угощения на месте.'
    return answer(average(scores),summary,{meal:m.meal,mistake:x})
   }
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
  m.lastGold=false
  if(action==='explain'){m.training=1;m.feedback='';m.grip=null;return}
  if(action==='startMilk'){m.training=0;m.cups=m.machine?15:0;m.feedback='';return}
  if(m.training){
   if(action==='clean'){m.training=2;return}
   if(action==='prepare'){m.training=m.machine&&m.cups!==15?3:0;return}
   if(m.training===3&&i>=0&&i<4){
    if(m.cups&1<<i)return
    m.cups|=1<<i
    if(m.cups===15){m.training=0;flash(m,'Все четыре стакана на месте.',true)}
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
  const {diff,score}=pulse(m)
  m.grip=null
  scores.push(score)
  if(m.hands){m.handSteps=(m.handSteps||0)+1;if(diff<=4)m.handGold=(m.handGold||0)+1}
  else m.usedSlider=true
  m.lastGold=diff<=4
  if(m.lastGold)m.gold++
  const count=scores.filter(v=>v===100).length
  if(scores.length===m.beats){
   const hands=m.handSteps||0,slider=m.beats-hands
   const summary=(hands?'Правильный порядок '+hands+' из '+hands+'. '+
    (m.c.reduced?'Золотых капель '+(m.handGold||0)+'.':'Точных удержаний '+(m.handGold||0)+' из '+hands+'.'):'')+
    (slider?(hands?' ':'')+'Попаданий в полосу '+(count-hands)+' из '+slider+'. Золотых '+(m.gold-(m.handGold||0))+'.':'')
   return answer(average(scores),summary,{gold:m.gold,hits:count,beats:m.beats,hands,...(m.usedSlider?{rhythm:m.rhythm.slice()}:{})})
  }
  if(m.interval===scores.length)m.paused=true
  // The next target is already on screen when the result appears.
  const feedback=diff<=4?'Золотое попадание!':m.hands?'Порядок верный.':score===100?'Точно в ритм!':score>=70?'Чуть мимо рамки.':'За пределами рамки.'
  flash(m,milkLabel(m)+' '+scores.length+'. '+feedback,score===100)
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
  flash(m,score===100?(abs(rpm(m)-ideal(m))<=5?'Ветер изменился. Настройка подходит.':rpm(m)>ideal(m)?'Теперь обороты выше цели. Сложите крылья или добавьте зерна.':'Теперь обороты ниже цели. Раскройте крылья или убавьте зерно.'):delta>0?'Обороты были выше цели. Добавляйте зерно, чтобы замедлить жернова.':'Обороты были ниже цели. Раскрывайте крылья, чтобы ускорить жернова.',score===100)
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
  const score=roadScore(m,step,i)
  m.motion={from:truckPosition(m).x,to:132+80*(step+1),at:m.t,duration:bays?1.23:[1.52,1.23,.92][i],rough:!bays&&i>goal}
  scores.push(score);picks.push(i)
  const clue=bays?m.road[step][4]:' Лучше выбрать '+speedNames[goal]+'.'
  flash(m,'Участок '+(step+1)+'. '+(goal===i?'Верно!':(bays?'':goal>i?'Можно было ехать быстрее.':'Ящики встряхнуло.')+clue),goal===i)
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
   if(picks.filter(x=>x.temp===temp).length>=chamberSize(m,temp))return
   picks.push({i:m.selected,temp})
   m.selected=-1
  }
  if(undo){
   if(m.selected!==-1)m.selected=-1
   else if(picks.length)picks.pop()
  }
  if(confirm&&picks.length===m.crates.length){
   const {score,problem}=loadCheck(m)
   const fixes=[]
   if(problem){
    // Freeze the score before showing the warehouse worker's correction.
    for(const [index,{i,temp}] of picks.entries()){
     const c=m.crates[i],position=m.crates.length-c.stop+1
     if(c.temp!==temp||position!==index+1)fixes.push({stop:c.stop,from:temp,to:c.temp,old:index+1,position})
    }
    m.original=picks.slice()
    m.picks=m.crates.map((c,i)=>({i,temp:c.temp})).sort((a,b)=>m.crates[b.i].stop-m.crates[a.i].stop)
    m.flash=''
   }
   return answer(score,problem?'Кладовщик исправил погрузку. На рисунке итоговая расстановка.':'Груз в нужном порядке и при нужной температуре.',{fixes})
  }
  break
 }
 case 'lab':{
  if(pick&&picks.length<4)picks.push(i)
  if(undo&&(!m.correction||picks.length>3))picks.pop()
  if(confirm&&picks.length===4){
   const {cost,base,score,diff,fits}=tasteResult(m,picks)
   const summary=m.band?(!fits?'Смесь вышла за границы вкуса.':diff?'Вкус подошел. Самый дешевый вариант стоил '+m.minimum+' ₽.':'Вкус подошел, и вы нашли самый дешевый состав.'):diff===0?'Все три свойства совпали с заданием.':m.correction?'Последняя нотка не подошла.':diff===4?'Одна нотка отличается от нужной.':'Вкус отличается от заданного.'
   return answer(score,summary+
    (m.budget?' Смесь стоит '+cost+' ₽ при лимите '+m.budget+' ₽.'+(score<base?' Из-за превышения оценка снизилась с '+base+' до '+score+'.':''):''),{cost,base,diff,fits,budget:m.budget,minimum:m.minimum,taste:m.taste,blend:m.band?'range':m.budget?'precise':undefined})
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
  if(action==='agree')return !m.c.limitBids||feasibleBid(m,m.offer.qty)?tradeAnswer(m):undefined
  if(m.round>=3)return
  if(action==='less'||action==='more')m.qty=clamp(m.qty+(action==='less'?-1:1),1,m.maxQ)
  if(!confirm)return
  if(m.c.limitBids&&!feasibleBid(m,m.qty))return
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

return {create,input,press,limit,tradeCost,feasibleBid,askUnit,rpm,ideal,truckPosition,names,serve,paths,
 speedNames,track,roadScore,drivingReport,loadCheck,chamberSize,crateInfo,qualities,tasting,tasteResult,randomFor,shuffle,milkSteps,milkLabel,milkGoal,milkWidth,milkPattern,milkPosition,breakfast,foodResult,pulse}
})()
if(typeof module!=='undefined')module.exports=DairyRounds
