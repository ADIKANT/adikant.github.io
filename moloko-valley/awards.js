// The week uses only settled sales. Titles and trophies survive a run of bad days.
// Append achievements at the end: their index is the persistent ID.
const DairyAwards=D=>{
const achievements=[
 ['truck','Первая поставка','Отвезти заказ в магазин',1,s=>s.total.deals],
 ['cow','Лучшие друзья','Завоевать полное доверие коровы',100,s=>Math.max(...s.cows.map(c=>c.trust))],
 ['milk','Молочная река','Собрать 1 000 л своего молока',1000,s=>s.total.milk],
 ['shed','Полный дом','Собрать все шесть пород',6,s=>new Set(s.cows.map(c=>c.breed)).size],
 ['plant','Своя линия','Открыть молокозавод',1,s=>s.buildings.works],
 ['mill','Мастер мельницы','Набрать 90 очков за помол',90,s=>s.minis?.mill||0],
 ['list','Можно положиться','Пять дней поставок без штрафов',5,s=>Math.max(s.streak,s.bestStreak)],
 ['market','Ярмарочная звезда','Открыть лавку в пять разных дней',5,s=>s.total.fairs],
 ['journal','Прочное партнерство','Выполнить три поставки по договору',3,s=>s.total.series],
 ['lab','Вкус долины','Открыть все рецепты',D.products.length,s=>s.recipes.length],
 ['p10','Большой выбор','Продать каждый вид продукции',D.products.length,s=>s.total.brands.length],
 ['star','На все руки','Пройти все семь мини-игр',7,s=>Object.keys(s.minis||{}).length],
 ['coin','Семейное дело','Получить 100 000 ₽ прибыли',100000,s=>Math.max(0,s.total.profit)],
 ['star','Меценат','Завершить все этапы проектов долины',12,s=>D.sum(s.village?.levels||[],v=>v)],
 ['trophy','Золотая долина','Улучшить все семь зданий',21,s=>D.sum(Object.values(s.buildings),v=>v)],
 ['p8','Дебют в лиге','Получить призовое место в кубке',1,s=>D.sum(s.league?.cups||[],n=>n)],
 ['trophy','Кубок долины','Занять первое место три раза',3,s=>s.league?.cups[0]||0],
 ['cow','Мой любимый луг','Побывать на десяти прогулках с буренками',10,s=>D.sum(s.cows,c=>c.outings||0)],
 ['trophy','Обаяние долины','Получить золотую ленту выставки',1,s=>s.cows.some(c=>c.ribbon===2)?1:0],
 ['journal','Нас здесь знают','Заслужить доверие трех магазинов',3,s=>s.clients?.filter(c=>c.trust>=55).length||0],
 ['star','Любимцы долины','Собрать знаки всех шести магазинов за витрины',6,s=>D.sealCount(s)],
 ['van','Один рейс на четверых','Развезти четыре заказа одной машиной',4,s=>s.tours?.max||0],
 ['trophy','Золотая ложка','Собрать в Книге вкусов все оценки от 92',D.products.length,s=>Object.values(s.reviews||{}).filter(r=>r.quality>=92).length]
]
function collectHonors(s){
 D.collectDiscoveries(s)
 const earned=[]
 for(let i=0;i<achievements.length;i++){
  const item=achievements[i]
  if(s.honors?.[i]!==undefined||item[4](s)<item[3])continue
  s.honors??={};s.honors[i]=s.day;earned.push(i)
 }
 return earned
}
function standings(s,live=false){
 const l=s.league
 if(!l)return null
 const sold=[0,0,0,0,0]
 for(const r of s.trading||[]){
  if(r.day<l.start||r.day>l.until)continue
  for(let i=0;i<sold.length;i++)sold[i]+=r.sales[l.p][i]
 }
 if(live&&s.day>=l.start&&s.day<=l.until){
  sold[0]+=s.market[l.p].filled
  for(const rival of s.rivals)sold[1+rival.id]+=rival.sold[l.p]
 }
 const rank=sold[0]?1+sold.filter(x=>x>sold[0]).length:0
 return {rank,sold,need:Math.max(0,Math.max(...sold.slice(1))-sold[0]+1)}
}
function leagueMorning(s){
 if(s.day<15||!D.active(s))return
 const l=s.league
 if(l&&s.day<=l.until)return
 const cups=l?.cups||[0,0,0],recent=l?.recent||[]
 if(l){
  const {rank,sold}=standings(s)
  recent.unshift({until:l.until,p:l.p,rank,sold})
  if(s.replay?.week===l.start&&s.replay.rank===undefined){
   Object.assign(s.replay,{rank,count:sold[0],seal:!!D.currentShelf(s)?.sealed})
   D.note(s,'Реванш · '+(rank&&rank<=3?'пьедестал ваш!':'кубок завершен.')+' Продано '+sold[0]+' ящ.','trophy')
  }
  recent.length=Math.min(recent.length,8)
  if(rank&&rank<=3){
   cups[rank-1]++
   const points=[100,60,35][rank-1]
   s.xp+=points
   D.inviteMaster(s)
   D.note(s,'Кубок долины · '+D.products[l.p].name+'. Место '+rank+'! Получено '+points+' опыта.','trophy')
  }
 }
 // Choose from recipes that can be made as the week begins. Prefer variety.
 const pool=s.recipes.filter(p=>!recent.slice(0,Math.min(2,s.recipes.length-1)).some(r=>r.p===p))
 const p=pool[Math.floor(D.roll(s.seed,s.day,540)*pool.length)]
 s.league={start:s.day,until:s.day+6,p,cups,recent}
 D.note(s,'Кубок долины · '+D.products[p].name+'. Считаем продажи до конца дня '+s.league.until+'.','p'+p)
}
return {achievements,collectHonors,standings,leagueMorning}
}
if(typeof module!=='undefined')module.exports=DairyAwards
