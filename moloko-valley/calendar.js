// Weather is derived from the world seed. Looking ahead never consumes random numbers.
const DairyCalendar=E=>{
 const {clamp,roll,now,book,rand}=E
 const events=[
  ['Летняя жара','На пастбище жарко. Коровам пригодится тень.','Навес у поилки',180,{yield:.82,hot:true,drink:1.22},{yield:1.04,hot:true,drink:1.22},1],
  ['Ранний иней','На траве серебрится иней. Покос под угрозой.','Укрыть травы',130,{harvest:.63},{harvest:1.16},2],
  ['Половодье','Вода подошла к нижней дороге. В объезд поедет вся долина.','Забронировать паром',210,{road:1.55,rain:true},{road:.86,rain:true},0],
  ['Богатый урожай','Земляки предлагают поделиться техникой на два дня.','Нанять комбайн',220,{harvest:1.18},{harvest:1.65,days:2},2],
  ['Ливень','На грунтовке глубокие лужи. Можно открыть объезд вместе с соседями.','Расчистить объезд',180,{road:1.35,rain:true},{road:.95,rain:true}],
  ['Снежная ночь','Снег заметает въезд на склад.','Вызвать трактор',260,{road:1.48,snow:true},{road:.9,snow:true},3],
  ['Маленькая гостья','В соседней деревне родилась телочка. Фермер ищет для нее новый дом.','Взять под опеку',620,{rep:1},{calf:true,rep:3}],
  ['Выставка буренок','Сегодня жюри выбирает самую ручную буренку долины.','Подготовить стадо',240,{},{show:true,trust:3}],
  ['Новые соседи','На соседнем лугу поселилось стадо. Наши коровы волнуются.','Погулять вместе',100,{mood:-6},{mood:8,trust:4}],
  ['Переезд на луг','Пастух предлагает провести стадо к лесным травам.','Арендовать луг',175,{},{yield:1.15,trust:2,days:2}],
  ['День заботы','Ветеринар проводит занятия для молодых фермеров.','Пригласить на ферму',210,{},{health:14,trust:6}],
  ['Тишина у реки','Вечером на берегу ждут музыкантов. Животным нужен спокойный отдых.','Устроить тихий уголок',145,{mood:-7},{quality:5,mood:12,days:2}],
  ['Закрытие моста','На два дня меняют настил. Объезд через холм занимает больше времени.','Продлить приемку вне витрин',200,{road:1.42,days:2},{road:1.05,extend:true,days:2}],
  ['Дефицит топлива','Бензовоз задержался в пути. Цены на заправках выросли.','Вступить в общий заказ',190,{road:1.28},{road:.87,days:2}],
  ['Дорога через сад','Открылся короткий путь к городу. Нужен сезонный пропуск.','Купить пропуск',250,{},{road:.68,days:3}],
  ['Ремонт холодильника','Механик нашел изношенную деталь. Сеть пока принимает груз со скидкой.','Арендовать охлаждение',180,{quality:-5},{quality:4}],
  ['Срочный рейс','Завтра на вокзале ярмарка. Перевозчики разбирают заказы.','Закрепить перевозчика',200,{road:1.35},{road:.85,extraTrip:1}],
  ['Попутная машина','Пустой грузовик возвращается из города. Можно привезти запас сырья.','Разделить рейс',130,{raw:.95},{raw:.71,feed:.75}],
  ['День города','На набережной открывают летнюю сцену. Дети ждут десертов.','Оформить витрину',230,{fruit:1.2},{fruit:1.45,fair:1.3}],
  ['Новая кофейня','Для кофейни ищут постоянного поставщика молока и сливок.','Отправить образцы',160,{fresh:1.11,rich:1.08},{fresh:1.25,rich:1.28,rep:3,days:2}],
  ['Мороженое у озера','Перед пляжем стоят очереди. Кондитерам нужны сливки.','Купить место у озера',285,{rich:1.15},{rich:1.41,fair:1.3},1],
  ['Школьные завтраки','Родители просят добавить кисломолочные напитки в школьное меню.','Устроить дегустацию',210,{drink:1.12},{drink:1.34,rep:2,days:2}],
  ['Медовая неделя','Пасечники хотят поставить на прилавок десерты и творог.','Общая реклама',220,{fruit:1.09},{fruit:1.28,rich:1.21,days:2}],
  ['Продуктовая ярмарка','У центральной площади строят крытый павильон.','Выбрать место у входа',300,{fair:1.08},{fair:1.72,fee:0}],
  ['Скидки на молоко','"Зеленые луга" распродают остатки. Утром на витринах красные ценники.','Провести акцию',140,{fresh:.8},{fresh:1.05,quality:3}],
  ['Свободная полка','"Белая речка" на день остановила линию. Освободилось место в магазинах.','Обновить выкладку',250,{demand:1.08},{demand:1.27,rep:2}],
  ['Торги в городе','Отель объявляет новый тендер. За него борется "Северная артель".','Предложить доставку',160,{demand:.95},{tender:1.2,extraTrip:1}],
  ['Премьера у соседей','"Ягодный берег" выпустил новый десерт. Покупатели пробуют новинку.','Устроить праздник вкуса',200,{fruit:.78},{fruit:1.13,rep:2}],
  ['Общий склад','Соседи предлагают совместно охладить сегодняшнюю продукцию.','Разделить аренду',150,{},{life:2,quality:2}],
  ['День открытых дверей','Местная газета готовит репортаж о фермах района.','Провести экскурсию',280,{},{rep:6,demand:1.12,days:2}],
  ['Предложение технолога','Инженер предлагает новый способ фасовки.','Испытать линию',260,{},{processing:.74,days:2}],
  ['Удачный опыт','Лаборант нашел способ улучшить вкус. Нужна контрольная партия.','Оплатить испытания',240,{quality:2},{quality:8,research:1,days:2}],
  ['Сервисный день','Производитель меняет детали линии. Часть оборудования простаивает.','Заказать выездную бригаду',250,{capacity:.72},{capacity:1.25}],
  ['Перебой с электричеством','На подстанции меняют трансформатор. Розлив замедлился.','Взять генератор',175,{capacity:.7},{capacity:1.04}],
  ['Свежая упаковка','Новый поставщик предлагает первую партию плотного картона.','Заказать тестовую партию',205,{},{life:1,processing:.87,days:2}],
  ['Научная практика','Студенты предлагают помочь с исследованиями и сбором отзывов.','Открыть практику',320,{},{research:2,quality:4,rep:2}]
 ].map(([name,info,choice,cost,basic,active,season],id)=>({id,name,info,choice,cost,basic,active,season,group:['Природа','Стадо','Дороги','Покупатели','Конкуренты','Наука'][Math.floor(id/6)]}))
 const seasonFor=day=>Math.floor((day-1)/14)%4
 function mods(s){const a=s.story;return !a?{}:a.chosen===1?events[a.id].active:events[a.id].basic}
 function sunlight(hour,season,clouds=0,rain=0,snow=0,fog=0){
  const sunset=[18,19.1,17,16][season],sunrise=[7.7,6.75,7.94,8.37][season]
  // One solar clock for the landscape, the hay loft and the electricity bill.
  // Cosmetic rain pulses in sky() do not alter the quote.
  const sunPath=clamp((hour-sunrise)/(sunset-sunrise),0,1)
  const altitude=Math.sin(Math.PI*sunPath)
  const light=clamp(Math.round(100*altitude*(1-clouds*.51-rain*.32-snow*.29-fog*.45)*[1,1,.94,.83][season]),0,100)
  return {sunset,sunrise,sunPath,light,night:clamp((hour-sunset)/2.4,0,1)}
 }
 function climate(s,minutes=s.today.minutes,day=s.day){
  const m=clamp(minutes,0,839),hour=8+m/60,slot=hour<12?0:hour<17?1:hour<20?2:3
  const season=seasonFor(day),r=roll(s.seed,day,179,Math.floor(slot/2)),v=roll(s.seed,day,182,slot)
  const e=day===s.day?mods(s):s.nextStory?.day===day?events[s.nextStory.id].basic:{}
  const rain=season===3||day<3||e.hot?0:e.rain?1:r<[.24,.13,.31,0][season]?(.32+.52*v):0
  const snow=e.snow?1:season===3&&r<.48?.38+v*.52:0
  const fog=day>3&&r>.79&&slot===0?.54:0
  const clouds=rain||snow?1:day>2&&r<.58?.72:0
  const temp=Math.round((e.hot?31:[14,24,10,-8][season])+[0,5,1,-4][slot]+(v-.5)*6-rain*3)
  const name=snow?'Снег':rain>.8?'Ливень':rain?'Дождь':fog?'Туман':temp>=30?'Жара':temp<=-11?'Мороз':clouds?'Облачно':'Ясно'
  return {hour,slot,season,...sunlight(hour,season,clouds,rain,snow,fog),phase:['Утро','День','Вечер','Ночь'][slot],rain,snow,fog,clouds,temp,wind:.5+v+.6*(rain+snow),name}
 }
 // Changes within a shower are visual/audio only. Freight quotes remain firm for the time slot.
 function sky(s,t=0){
  const c=climate(s),minute=s.today.minutes,seed=roll(s.seed,s.day,4171)*19
  const pulse=.78+.18*Math.sin(t*.22+seed)+.095*Math.sin(t*.51+seed*2)
  const rain=c.rain?clamp(c.rain*pulse,.09,1):0
  const start=[0,240,540,720][c.slot],elapsed=minute-start
  // After an event ends, the previous evening may differ from the seed's ordinary weather.
  const prev=start?climate(s,start-1):s.day>1?{rain:s.history?.[0]?.rainEnd??climate(s,839,s.day-1).rain}:{rain:0}
  const initial=prev.rain?Math.min(1,.3+prev.rain):0
  const wet=rain?clamp(Math.max(initial,c.rain*.45)+elapsed/72,0,1):initial*clamp(1-elapsed/155,0,1)
  return {...c,rain,wet}
 }
 function schedule(s,day){
  const options=events.filter(e=>!(e.id===4&&seasonFor(day)===3)&&(e.season===undefined||e.season===seasonFor(day))&&!s.storyLog.some(a=>a.id===e.id&&day-a.day<20)&&
   (e.group!=='Наука'||s.buildings.works)&&(e.group!=='Конкуренты'||s.day>=7)&&(e.id!==6||s.cows.length<E.beds(s))&&
   (![1,3].includes(e.id)||s.buildings.field)&&(![31,35].includes(e.id)||s.buildings.lab))
  return {day,id:options[Math.floor(rand(s,'story')*options.length)].id}
 }
 function decide(s,option){
  if(!s.story||s.story.chosen!==null||![0,1].includes(option))return false
  const o=events[s.story.id]
  if(option&&s.cash<o.cost)return false
  s.story.chosen=option
  if(option){book(s,-o.cost,o.choice);s.today.extra+=o.cost}
  const e=mods(s)
  s.story.ends=s.day+(e.days||1)-1
  const row=s.storyLog.find(r=>r.day===s.day&&r.id===o.id)
  if(row)row.chosen=option
  for(const c of s.cows)for(const k of ['trust','mood','health'])c[k]=clamp(c[k]+(e[k]||0),0,100)
  if(e.calf)s.calf={due:s.day+3}
  if(e.show){
   const c=E.showCandidate(s),gold=c.trust>=60,prize=gold?1100:320
   c.ribbon=Math.max(c.ribbon||0,gold?2:1)
   c.xp+=gold?12:6
   s.showAward={day:s.day,id:c.id,prize}
   E.rememberCow(s,c.id)
   E.prize(s,prize,c.name+(gold?' выиграла выставку':' получила ленту за участие'),{cow:c.id})
  }
  if(e.extend)for(const a of s.orders)if(a.accepted&&!a.shelf)a.until++
  if(e.research&&s.research)s.research.ready=Math.max(s.day,s.research.ready-e.research)
  s.rep=clamp(s.rep+(e.rep||0),0,100)
  return true
 }
 function morningStory(s){
  if(s.story&&s.day>s.story.ends)s.story=null
  if(s.nextStory.day===s.day){
   const {id,day}=s.nextStory
   s.story={id,day,chosen:null,ends:day}
   s.storyLog.unshift({day,id,chosen:null});s.storyLog.length=Math.min(s.storyLog.length,36)
   s.nextStory=schedule(s,s.day+4+Math.floor(rand(s,'story')*3))
  }
  if(s.calf&&s.calf.due<=s.day&&s.cows.length<E.beds(s)){
   const calf=E.makeCow(s,3);s.cows.push(calf);s.calf=null;E.note(s,calf.name+' подросла и присоединилась к стаду.','cow',{cow:calf.id})
  }
 }
 return {climate,sunlight,sky,mods,events,seasonFor,schedule,morningStory,decide}
}
if(typeof module!=='undefined')module.exports=DairyCalendar
