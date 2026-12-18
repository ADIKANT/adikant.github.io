// Painted friends and scalable, unlabelled props. Shapes have their own
// outlines at any scale. There is no web font or emoji in a puzzle answer.
const pathFriends=['Теленок','Пчелка','Синица','Бельчонок','Зайчик','Щенок','Ежик','Лисенок','Козленок','Сова','Утенок','Ягненок','Водитель']
const pathTones=['ruby','gold','blue','mint']
const pathMarks={do:'Низкий',mi:'Средний',sol:'Высокий',la:'Самый высокий'}
const pathLabels={grass:'Трава',tree:'Дерево',pear:'Груша',pumpkin:'Тыква',cucumber:'Огурец',milkFarm:'Молочная ферма',
 cheese:'Сыр',yogurt:'Йогурт',bell:'Колокольчик',heart:'Сердце',leaf:'Листик',snow:'Снег',hat:'Панама',umbrella:'Зонтик',mittens:'Варежки',boots:'Сапоги',
 truck:'Машина',fridge:'Холодильник',chill:'Охладить',cultures:'Закваска',coat:'Для прогулки',mail:'Письмо',opt:'Подсказка',buds:'Цветы',
 clock:'Часы',warm:'Нагреть молоко',doorKey:'Ключ',rake:'Грабли',wiper:'Щетка для стекла',lights:'Фары',shovel:'Лопата',pauseHand:'Подождать',centerStar:'Звезда',
 ruby:'Красный',gold:'Желтый',blue:'Синий',sun:'Звезда',...pathMarks}
const pathColors={gold:['#fff376','#f3a114','#ad5b11'],ruby:['#ff9775','#ed394e','#aa2033'],blue:['#84efff','#208fea','#2259a3'],mint:['#bff56e','#57be62','#1b7944']}
let pathSvgID=0
function pathLabel(k){
 if(/^[nb]\d/.test(k))return k.slice(1)+(k[0]==='b'?' · Ягоды':' · Яблоки')
 if(k.includes('-'))return k.split('-').map(pathLabel).join(' · ')
 return pathLabels[k]||pantryCards[k]?.[1]||k
}
// Source boxes in the 1280 by 960 atlas. The bird's outer feather,
// kid's horn and duck's wake cross the nominal 320-pixel tile grid.
// Percentages keep both the small and large atlas aligned at every DPI.
const portraitFrames=[
 [2,3,315],[330,2,300],[623,1,316],[960,2,320],
 [0,312,320],[317,312,320],[636,316,320],[956,318,320],
 [1,623,325],[283,628,317],[604,624,335],[943,617,337]
].map(([x,y,n])=>'--crop-xy:'+100*x/(1280-n)+'% '+100*y/(960-n)+'%;--crop-size:'+128000/n+'% '+96000/n+'%')
function pathPortrait(i,cl=''){
 previewArt('path-friends')
 if(i===12)return '<i class="pal-avatar driver '+cl+'">'+img('truck','')+'</i>'
 return '<i data-animal="'+i+'" class="pal-avatar '+cl+'" aria-hidden="true" style="'+portraitFrames[i]+'"><span>'+pathFriends[i]+'</span></i>'
}
function pathShape(k){
 const uid='ps'+(++pathSvgID)
 const fill='url(#'+uid+')',white='#fff8df'
 let inks=pathColors.gold,content='',extra=''
 const path=(d,c=fill,b=inks[2],w=2)=>'<path d="'+d+'" fill="'+c+'" stroke="'+b+'" stroke-width="'+w+'"/>'
 const circle=(x,y,r,c,b='none',w=2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+b+'" stroke-width="'+w+'"/>'
 const box=(x,y,w,h,r,c,b='none')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" stroke="'+b+'" stroke-width="2"/>'
 const gleam=d=>path(d,'none','#fff9',4)
 const flake=(x=0,y=0,scale=1)=>'<g transform="translate('+x+' '+y+') scale('+scale+')">'+[0,60,120].map(a=>'<g transform="rotate('+a+' 40 40)">'+path('M40 11V69M32 16L40 24L48 16M32 64L40 56L48 64','none','#edfaff',4)+'</g>').join('')+'</g>'
 const hand=(x,y,a)=>'<g transform="translate('+x+' '+y+') rotate('+a+')">'+path('M0 28V4Q2 -11 13 -11Q25 -11 25 4V11Q33 1 35 9Q37 18 24 27L23 35H1Z')+
  path('M1 15L7 9 13 15 19 9 25 15','none',white,3)+box(-2,26,28,10,4,white,'#a57263')+gleam('M6 1Q7 -5 13 -6')+'</g>'
 if(k.includes('-')){
  const [tone,mark]=k.split('-')
  inks=pathColors[tone]
  // A small dot, two stripes or a ring repeat the colour cue.
  for(let i=0;i<7;i++){
   content+='<g transform="rotate('+i*360/7+' 40 40)">'+path('M40 32C12 -3 67 -4 40 32Z')+
    (tone==='blue'?circle(40,14,3.5,'none',white,2):tone==='ruby'?circle(40,14,2.7,white):path('M37 12H43M37 16H43','none',white,2))+'</g>'
  }
  content+=circle(40,40,18.5,'#fffcde','#b47831',2.1)+circle(40,40,15,'#fffefa')
  if(mark==='heart')content+=path('M40 51Q23 39 30 33Q35 28 40 34Q47 28 51 34Q56 41 40 51Z','#fa6073','#b63347')
  else if(mark==='sun')content+=path('M40 27L44 35L53 37L46 43L48 52L40 48L32 52L34 43L27 37L36 35Z','#ffbd32','#a2590c')
  else content+=path('M31 49Q25 31 50 30Q55 52 31 49Z','#6fbe59','#23743c')+path('M29 52L45 36','none','#23743c')
 }else if(k in pathMarks||k==='bell'){
  const i=Math.max(0,Object.keys(pathMarks).indexOf(k))
  inks=pathColors[pathTones[i]]
  content=circle(40,13,7,'#fff0b9',inks[2],4)+circle(40,62,9,'#ffa628','#9a4f11')+
   path('M10 60C24 44 13 17 40 16C67 17 55 44 70 60Q42 70 10 60Z')+
   path('M12 58Q38 53 68 58Q76 61 70 65Q44 70 10 65Q4 62 12 58','#ffcf50','#a7681b')+
   gleam('M28 33Q29 25 37 23')+Array.from({length:i+1},(_,j)=>circle(40+(j-i/2)*8.7,44,3.25,white,'#693c2540')).join('')
 }else switch(k){
 case 'grass':
  inks=pathColors.mint;content=path('M8 16Q29 30 31 51Q26 20 44 5Q47 42 41 59Q52 22 73 17Q56 51 57 69L24 72Q22 39 8 16')+
   path('M5 40Q24 45 35 69L24 68ZM43 70Q60 39 75 39Q65 59 61 66Z','#a1d444','#46944d')+path('M11 68Q38 63 69 67L72 73H8Z','#6fb737','#359048');break
 case 'tree':
  inks=pathColors.mint;content=path('M34 72L36 36L24 24L41 35L56 20L45 44L49 72Z','#c57a39','#8b5226')+
   path('M29 49C-1 60 -2 33 15 26C14 7 37 1 48 11C64 6 70 18 68 29C89 47 61 62 48 48Q40 57 29 49')+
   circle(26,22,8,'#bff67c')+circle(50,34,5,'#ffbf52')+circle(26,39,4,'#ff6c43');break
 case 'pear':
  inks=['#ffff84','#b7d532','#83972d'];content=path('M41 27Q47 17 40 6','none','#7f5225',4)+path('M43 16Q50 1 67 9Q55 23 43 16','#3ba659','#237c37')+
   path('M31 27Q34 18 42 18Q52 17 54 30C57 42 72 47 64 64C57 79 25 79 16 65C7 49 23 44 31 27')+gleam('M23 53Q24 48 30 43');break
 case 'cucumber':
  inks=pathColors.mint;content=path('M8 58C8 38 31 12 57 8C75 5 80 25 65 34Q47 45 36 62Q14 83 8 58Z')+gleam('M18 49Q30 24 53 19')+
   [0,1,2,3,4].map(i=>circle(21+i*10,58-i*9+(i%2?0:-4),2,'#31884a')).join('');break
 case 'pumpkin':
  inks=['#ffe351','#ff8b23','#ad5419'];content=path('M36 22Q37 10 51 7L53 13Q45 13 46 25','#72af47','#407436')+
  path('M7 38Q11 16 32 22Q42 17 51 22Q74 19 74 48Q72 71 48 68Q39 73 29 68Q1 71 7 38')+
  path('M30 25Q14 50 30 68M48 24Q63 49 50 66M39 25Q43 40 39 66','none','#e6731f',3)+gleam('M18 36L24 29');break
 case 'cheese':
  content=path('M8 32L48 12Q66 16 73 36L69 62L8 68Z')+path('M9 33L48 11Q66 15 73 36Z','#ffeda0','#bd7714')+
  [[36,48,5],[22,60,3],[59,52,7],[47,24,4]].map(([x,y,r])=>circle(x,y,r,'#d18829','#e49825')).join('');break
 case 'yogurt':case 'cultures':
  inks=pathColors.blue;content=path('M12 24L21 68Q40 75 59 68L68 24Z','#f8ffff','#4993ab')+
   box(12,30,56,26,5,fill,inks[2])+path('M6 20Q40 9 74 20L71 25H9Z',white,'#549ca3')+
   (k==='cultures'?circle(35,42,7,white)+circle(48,35,4,'#e6fbff')+circle(48,49,3,'#d3f7ff'):path('M40 52Q21 39 31 36Q36 34 40 38Q47 32 52 37Q54 44 40 52','#ff8489',white));break
 case 'fridge':
  inks=pathColors.blue;content=box(17,6,46,69,6,fill,'#245883')+box(20,9,40,22,5,'#b8ecff')+box(20,33,40,38,4,'#d8f6ff')+
   path('M26 43V53','none','#528ea2',4)+circle(42,51,14,'#198dd6')+flake(27,36,.375);break
 case 'chill':case 'snow':
  inks=pathColors.blue;content=circle(40,40,34,fill,'#357cb1')+flake();break
 case 'heart':
  inks=pathColors.ruby;content=path('M40 69Q-4 39 11 18Q24 3 40 21Q55 4 69 18Q86 39 40 69Z')+gleam('M17 31Q17 20 28 20');break
 case 'leaf':
  inks=pathColors.mint;content=path('M19 60Q6 14 67 8Q76 64 19 60Z')+path('M10 71L56 23M29 51L26 36M42 38L55 35','none',inks[2],4);break
 case 'umbrella':
  inks=pathColors.ruby;content=path('M40 10V64Q37 78 26 68','none','#77442b',5)+path('M5 43Q9 14 40 13Q70 13 75 43Q65 36 58 43Q40 36 22 43Q14 36 5 43')+
   path('M22 41Q24 19 40 13Q54 19 58 41Q40 36 22 41','#ffcc3d',inks[2]);break
 case 'hat':
  content=path('M17 45Q20 12 41 13Q64 12 63 49Z')+box(17,38,46,11,2,'#ee6e46','#ba492e')+path('M16 46Q40 53 64 46Q87 58 66 62Q37 71 10 61Q-5 54 16 46')+gleam('M27 30Q28 22 35 20');break
 case 'mittens':
  inks=pathColors.ruby;content=hand(7,32,-10)+hand(47,23,14);break
 case 'boots':
  inks=pathColors.blue;content=[[-4,-1],[26,7]].map(([x,y])=>'<g transform="translate('+x+' '+y+')">'+path('M12 10H34L35 46Q58 49 50 61H9Z')+box(9,8,28,9,4,'#ffd64b','#b4772a')+box(7,58,46,7,3,'#204b68')+circle(23,31,6,white)+'</g>').join('');break
 case 'mail':
  content=box(6,18,68,48,6,'#fff8e6','#c58421')+path('M8 62L37 35L72 62','#ffe7a2','#eba442')+path('M7 20L40 49L73 20','#ffdf84','#cc862d')+circle(40,48,9,'#ed7353','#b44e34');break
 case 'clock':
  inks=pathColors.mint;content=circle(40,41,33,fill,inks[2],3)+circle(40,41,26,white,'#337a4c',2)+
   Array.from({length:12},(_,i)=>circle(40+21*Math.cos(i*Math.PI/6),41+21*Math.sin(i*Math.PI/6),i%3===0?2:1,'#385f40')).join('')+
   path('M40 24V41L52 48','none','#3f5347',4)+circle(40,41,3.5,'#e17b29');break
 case 'warm':
  inks=pathColors.ruby;content=box(21,5,22,52,11,'#fff1d6','#8d3636')+circle(32,57,16,'#fff1d6','#8d3636',2)+
   box(27,19,10,42,5,'#f64c31')+circle(32,57,11,'#f64c31')+gleam('M25 55Q27 51 31 51')+
   [17,25,33,41].map((n,i)=>path('M44 '+n+'h'+(i%2?8:14),'none','#bd4a34',3)).join('')+
   path('M60 67Q54 62 60 54M69 66Q65 56 71 49','none','#e7782a',4);break
 case 'centerStar':
  content=path('M40 7L50 28L74 32L56 50L61 73L40 62L19 73L24 50L6 32L30 28Z')+gleam('M32 34L17 36');break
 case 'pauseHand':
  inks=pathColors.ruby
  content=path('M26 5H54L75 26V54L54 75H26L5 54V26Z')+
   path('M33 65V61C25 56 13 38 19 35Q23 32 30 42V22Q32 16 37 22V14Q40 8 44 14V19Q47 14 51 20V26Q55 21 58 26V46Q58 54 51 61V65Z','#fff9d8','#b13826')+
   path('M37 20V35M44 18V34M51 26V36','none','#d49c70',2);break
 case 'rake':
  inks=pathColors.blue
  content=path('M21 17L64 59L59 64L16 21Z','#df923a','#9a501d')+path('M48 67L68 47L74 53L54 74Z')+
   path('M11 43L6 38 38 6 44 11Z')+path('M10 38V47M17 31V40M24 24V33M31 17V26M38 10V19','none','#2259a3',4);break
 case 'shovel':
  inks=pathColors.ruby
  content=path('M17 66L61 22','none','#864d25',10)+path('M17 66L61 22','none','#eca047',6)+
   path('M62 29L71 20L60 9L51 18L62 29Z','none','#b32f35',7)+path('M6 56L26 36L45 55L26 75Q8 74 6 56Z','#73b4cd','#376786')+
   path('M16 62L30 48','none','#d9f8ff',5);break
 case 'doorKey':
  content=path('M37 32L45 41L33 53L36 58L29 65L24 61L19 66L21 69L16 74L7 66L7 60Z')+
   circle(53,25,19,fill,inks[2],3)+circle(58,20,6,'#fffeda','#b3690d',3)+gleam('M41 28Q39 18 48 14');break
 case 'wiper':
  inks=pathColors.blue
  content=path('M16 20Q40 10 64 20L73 59Q40 66 7 59Z','#b7e9fd','#477993',4)+path('M19 24L60 21L33 58L10 56Z','#dff9ff','none')+
   path('M39 60L23 33M14 42L36 22','none','#263d54',7)+path('M14 40L36 20','none','#e6edf1',2)+circle(39,60,6,'#406584','#174268')+
   path('M55 7Q69 26 55 28Q41 26 55 7')+path('M64 33Q76 48 64 50Q52 49 64 33');break
 case 'lights':
  inks=pathColors.blue;content=path('M37 18C0 18 -7 62 37 62Z')+box(30,15,13,49,6,'#fff4a4','#d89220')+
   path('M52 25L70 16M52 40H74M52 55L70 64','none','#f3a400',7)+gleam('M14 38Q15 30 24 27');break
 case 'opt':
  content=path('M4 40Q40 -2 76 40Q40 82 4 40','#fff','#266580',5)+circle(40,40,14,'#45b5ee','#266580',4)+circle(40,40,7,'#11394f')+circle(44,35,4,'#fff');break
 }
 return '<svg viewBox="0 0 80 80" class="path-draw" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round"><defs><linearGradient id="'+uid+'" x1="0" y1="0" x2=".2" y2="1"><stop stop-color="'+inks[0]+'"/><stop offset=".8" stop-color="'+inks[1]+'"/><stop offset="1" stop-color="'+inks[2]+'"/></linearGradient></defs>'+content+extra+'</svg>'
}
function pathToy(k,cl=''){
 let content=''
 if(k==='milkFarm')k='bottle'
 if(k==='truck')k='ride'
 if(k==='cow')content=pathPortrait(0)
 else if(pantryCards[k])content=sticker(k)
 else if(/^[nb]\d+$/.test(k)){
  const n=Number(k.slice(1))
  content='<i class="path-dots">'+sticker(k[0]==='n'?'apple':'strawberry').repeat(n)+'</i><b class="path-number">'+n+'</b>'
 }else content=pathShape(k)
 return '<span class="path-toy '+cl+'" aria-hidden="true">'+content+'</span>'
}

function pathWeather(p,q){
 const w=p.weather||D.sky(s),id=q?.type==='weather'?q.key:''
 const wet=id?['umbrella','boots'].includes(id):w.rain
 return (id?id==='mittens':w.snow)?'snowing':wet?'raining':!id&&w.night>.35?'moonlit':'bright'
}
function pathBackdrop(p,q,row=0){
 const kind=pathWeather(p,q)
 const season=q?.type==='weather'?({hat:1,boots:2,umbrella:0,mittens:3})[q.key]:p.weather.season
 const id=TripArt.routeFile({season})
 previewArt(id)
 const cloud=kind==='raining'||kind==='snowing'
 let decor=''
 if(kind==='bright')decor='<i class="path-sun"></i>'
 if(kind==='moonlit')decor='<i class="path-moon"></i>'
 if(cloud||q?.key==='boots')decor='<div class="path-cloud"></div><span class="path-puddle"></span>'+
  Array.from({length:17},(_,i)=>'<i class="path-flake" style="left:'+(i*7.13%101)+'%;animation-delay:-'+(.19+i*.296)+'s"></i>').join('')
 return '<div class="path-land '+kind+' path-land-'+row+'" aria-hidden="true" style="--scenery:var(--story-'+id+');--land-row:'+row+'">'+decor+'</div>'
}
function pathSeries(list,cls=''){
 return '<div class="path-series '+cls+'" style="--len:'+list.length+'">'+list.map(k=>!k?'<span class="path-gap">?</span>':pathToy(k)).join('')+'</div>'
}
function pathCrate(key,cl=''){
 return '<i class="path-crate '+cl+'"><i>'+pathToy(key)+'</i></i>'
}
function pathStore(key){
 return '<span class="path-store"><i></i>'+pathToy(key)+'</span>'
}
function pathRouteTile(p,i,selected=false){
 const id=TripArt.routeFile(p.weather)
 previewArt(id)
 const label=['Через сад','По мосту','В город'][i]
 return btn('pathRoad:'+i,'<span class="route-paint road-image-'+i+' '+pathWeather(p)+'" style="--land-row:'+i+';--scenery:var(--story-'+id+')"></span><b>'+label+'</b>',
   'path-route'+(selected?' path-marked':''),false,label)
}
function pathCargo(p,q,r){
 const n=p.stops.length
 const plan=p.reverse?'<div class="cargo-plan">'+p.stops.map((k,i)=>'<span class="'+(i>n-q.slot-1?'marked':i===n-q.slot-1&&(r.miss||r.help)?'look':'')+'"><b>'+(i+1)+'</b>'+pathToy(k)+'</span>').join('')+'</div>':''
 return plan+'<div class="cargo-back" style="--stops:'+n+'"><div class="cargo-hold">'+
  p.stops.slice().reverse().map((k,i)=>'<span class="cargo-cell '+(i<q.slot?'aboard':i===q.slot?'current':'')+'">'+
   (i<q.slot?pathCrate(k):!p.reverse||r.help?pathToy(k):'<b>?</b>')+'</span>').join('')+'</div><span class="cargo-cab"><i></i></span><i class="path-wheel"></i><i class="path-wheel front"></i></div>'
}
function pathPost(p,r){
 const i=p.id,road=pathLocation(p,r)
 const sign=r.print?p.sign:D.pathStamp(p,r).sign
 if(i===0&&!r.print&&!view.outside)return '<div id="pathTrip"></div><span class="path-seal walk-seal">'+icon('check')+'</span>'
 return pathBackdrop(p,null,road)+'<div class="path-ribbon"></div>'+
  pathPortrait(i,'path-star-pal')+'<span class="path-stamp">'+pathToy(sign)+'</span>'+
  '<span class="path-seal">'+icon('check')+'</span>'
}
function pathOpener(p,r){
 let items=[
  ['grass','wash','tree'],['ruby-heart','gold-sun','blue-leaf'],['do','mi','sol'],['apple','apple','apple'],
  ['apple','pear','carrot'],['apple','star','apple','star'],['hat','umbrella','boots'],['carrot','apple','bucket'],
  ['bucket','chill','bottle'],['apple','umbrella','bell'],['strawberry','strawberry','strawberry'],['tractor','star','shed'],['pack','ride','shop']
 ][p.id]
 if(p.chain)items=p.chain
 if(p.id===4&&p.intro==='pathSortFarm')items=['cheese','bottle','yogurt']
 if(p.id===0&&p.path.includes('shed'))items=['wash','grass','shed']
 return pathBackdrop(p,null,pathLocation(p,r))+
  pathPortrait(p.id,'path-greeter')+pathSeries(items,'path-greeting-toys')
}
// Number is the only dimension that changes within a set. Keep fruit
// size stable across all the choices, whatever the length of a row.
function fruitSlots(n){
 return Math.max(2,Math.min(4,n<=4?n:Math.ceil(n/2)))
}
function pathCalves(r,n){
 const offset=(r.day+r.visit+r.i)%3
 return '<div class="path-series count-cows" style="--len:'+n+'">'+
  Array.from({length:n},(_,i)=>{
   const pos=(offset+i)%3
   const calf=makePortrait(pos,(r.visit+r.day+i)%4)
   const art=pictureCow(calf,['happy','idle','eat'][pos])
   return btn('pathCount:'+i,art,'count-touch',false,'Посчитать теленка '+(i+1))
  }).join('')+'</div>'
}
// Use the part of the illustration where the story takes place. Keep
// the location of the shop and the road predictable between steps.
function pathLocation(p,r){
 if(p.id===12&&r.route>=0)return r.route
 return [0,0,1,0,2,2,((r.visit||0)+(r.i||0))%3,1,2,1,1,0,0][p.id]
}
function pathInside(p,r){
 const q=p.steps[r.i]
 if(r.stage==='intro')return pathOpener(p,r)
 if(r.stage==='done')return pathPost(p,r)
 if(r.stage==='roads')return pathBackdrop(p,null,0)+pathToy('ride','road-start')
 if(q.type==='walk')return '<div id="pathTrip"></div><span class="path-thought" style="--place:'+r.i/p.path.length+'">'+pathToy(q.key)+'</span>'
 if(q.type==='cargo')return pathBackdrop(p,null,pathLocation(p,r))+pathCargo(p,q,r)
 if(q.type==='roadside'&&r.stage==='play')return roadPuzzle(p,q)
 if(q.type==='deliver'||q.type==='roadside')return '<div id="pathTrip"></div><span class="cargo-bubble">'+pathCrate(p.stops[q.stop])+'</span>'
 const probe=k=>'<span class="path-thought">'+pathToy(k)+'</span>'
 const host=pathPortrait(p.id,'path-host'+(q.type==='flowers'&&r.i?' dusted':''))
 let body=''
 if(q.type==='flowers')body=host+probe(q.sample)+(q.byShape?'<i class="path-magnify">'+pathToy(q.sample.split('-')[1]==='sun'?'centerStar':q.sample.split('-')[1])+'</i>':'')
 if(q.type==='echo')body=pathSeries(p.seq.map((k,i)=>r.stage==='look'||i<r.i||i===r.i&&r.help?k:null),'echo-row')+host
 if(q.type==='count'){
  body=q.addition?'<div class="path-sum" style="--slots:'+fruitSlots(Math.max(q.a,q.n-q.a))+'">'+
   pathToy('n'+q.a)+'<b>+</b>'+pathToy('n'+(q.n-q.a))+'</div>':pathCalves(r,q.n)
 }
 if(q.type==='sort')body=host+'<div class="sort-basket">'+pathToy(q.sample)+'</div>'
 if(q.type==='pattern')body=pathSeries(q.head.concat(null),'path-flags')+'<span class="unit-cue" style="--size:'+100*q.unit/(q.head.length+1)+'%"></span>'
 if(q.type==='weather')body=host+probe(({hat:'star',umbrella:'wash',mittens:'snow',boots:'wash'})[q.key])+
  (q.key==='boots'?'<span class="path-splash"></span>':'')
 if(q.type==='memory')body=pathSeries(q.set.map(k=>r.stage==='look'||k!==q.key?k:null),'path-memory')+host
 if(q.type==='steps')body=pathSeries(p.chain.map((k,i)=>(q.gap===undefined?i<r.i||r.help&&i===r.i:i!==q.gap||r.help)?k:null),'path-recipe')+
   (q.gap===undefined&&p.chain[r.i-1]==='clock'?'<span class="ready-cup">'+pathToy('yogurt')+'</span>':'')
 if(q.type==='shadow')body=host+'<div class="shadow-lamp">'+pathToy(q.key)+'</div>'
 if(q.type==='compare')body=pathCompare(q,r)
 return pathBackdrop(p,q,pathLocation(p,r))+body
}
function pathChoices(p,r){
 const q=p.steps[r.i]
 if(r.stage==='roads')return '<div class="path-way">'+D.pathWays.map((k,i)=>pathRouteTile(p,i)).join('')+'</div>'+
  (r.origin!=='order'&&p.weather.season===3?btn('pathEvening',pathToy(r.dusk?'star':'lights')+(r.dusk?' Вернуться к дневной поездке':' Поехать в сумерках'),'quiet dusk-choice'):'')
 if(r.stage==='done')return ''
 if(r.stage==='look')return '<div class="path-options">'+(q.type==='echo'?btn('pathHear',icon('sound')+' Еще раз','quiet listen-notes'):'')+
   mainBtn('pathReady',pathToy(q.type==='echo'?'bell':'pack')+(q.type==='echo'?'Повторить':'Спрятать'))+'</div>'
 if(r.stage==='drive')return '<div class="path-options">'+mainBtn('pathArrive',pathToy('ride')+'К лавкам')+'</div>'
 if(r.stage==='intro')return '<div class="path-options">'+mainBtn('pathBegin',icon('play')+' Играть')+'</div>'
 const match=q.type==='cargo'||q.type==='deliver'
 const slots=['count','compare'].includes(q.type)?';--slots:'+fruitSlots(Math.max(...q.opts.map(v=>+v.slice(1)))):''
 return '<div class="path-answers answers-'+q.type+'" style="--options:'+q.opts.length+slots+'">'+q.opts.map(k=>{
  const help=r.help&&k===q.key
  const body=q.type==='cargo'?pathCrate(k):q.type==='deliver'?pathStore(k):pathToy(k)
  return btn('pathPick:'+r.i+':'+k,body,'path-pick'+(help?' path-show':'')+(match?' match-pick':'')+(view.retry===k?' path-retry':''),false,pathLabel(k))
 }).join('')+'</div>'
}

function pathCompare(q,r){
 const row=(k,i)=>{
  const n=+k.slice(1)
  const alt=q.opts.length===2?+q.opts[1-i].slice(1):0
  return '<div class="berry-strip" style="--idx:'+i+'">'+Array.from({length:n},(_,j)=>pathToy('strawberry',r.help&&alt>0&&j>=alt?'over':'')).join('')+'</div>'
 }
 const ask=q.large?'Больше':'Меньше'
 return pathPortrait(10,'path-host')+'<div class="compare-card">'+q.opts.map(row).join('')+'</div>'+
  '<span class="path-sign">'+ask+'</span>'
}

function roadPuzzle(p,q){
 let scene=''
 const event=q.event
 if(event==='ducks')scene=[0,1,2].map(pathDuck).join('')
 if(event==='gate'){
  scene='<span class="farm-door"><i></i><i></i>'+
    '<svg viewBox="0 0 64 75" class="gate-lock"><path d="M14 41V24C14-1 50-1 50 24V41" fill="none" stroke="#3b4053" stroke-width="9"/><rect x="5" y="30" width="54" height="40" fill="#ffcb45" rx="9" stroke="#995b11" stroke-width="3"/><path d="M28 51a8 8 0 1 1 8 0l4 11H24Z" fill="#644227"/></svg></span>'
 }
 if(event==='snow')scene='<span class="snow-bank"></span>'+pathToy('snow','snow-mark')
 if(event==='hay')scene=pathToy('hay','fallen-hay')+pathToy('hay','fallen-hay small')
 if(event==='bell')scene=pathStore('bell')
 if(event==='night')scene='<span class="beam"></span>'+pathPortrait(9,'night-owl')
 if(event==='drops'){
  scene='<div class="windscreen">'+Array.from({length:22},(_,i)=>'<i style="left:'+(5+i*53%86)+'%;top:'+(1+i*19%84)+'%;animation-delay:-'+i*.317+'s;--w:'+(2+i%4*.6)+'%"></i>').join('')+'<span class="sweep"></span></div>'
 }
 if(event==='bridge'){
  scene='<div class="boat-bridge"><i></i><i></i><svg viewBox="0 0 85 70"><path d="M3 47H82L67 63H16Z" fill="#db3436" stroke="#862920" stroke-width="3"/><path d="M44 45V3" stroke="#4b2c26" stroke-width="4"/><path d="M40 4V40H9Z" fill="#fff3d3"/><path d="M48 13V40H78Z" fill="#ffbd2f"/></svg></div>'
 }
 return '<div id="pathTrip"></div><span class="road-problem trouble-'+event+'">'+scene+'</span>'
}

// Walking mallards are separate articulated drawings. The swimming character
// from the pond never stands on the road. One foot swings while the other
// supports the body. The smaller ducklings hurry to keep up with the adult.
function pathDuck(index){
 const mother=index===2,id='duck'+(++pathSvgID)
 const feather=mother?['#fde7b5','#dfa267','#8a532c']:['#ffffba','#ffe157','#f5a636']
 const wing=mother?['#c78c49','#946034','#58382a']:['#fff990','#ffd743','#ed940d']
 const dark=mother?'#6d4226':'#d38a29'
 const grad=(name,c)=>'<radialGradient id="'+id+name+'" cx=".36" cy=".25" r=".86">'+
  '<stop stop-color="'+c[0]+'"/><stop offset=".6" stop-color="'+c[1]+'"/><stop offset="1" stop-color="'+c[2]+'"/></radialGradient>'
 const f='url(#'+id+'coat)',w='url(#'+id+'wing)'
 const foot=(x,color,side)=>'<g class="duck-leg '+side+'" style="transform-origin:'+x+'px 66px" fill="'+color+'" stroke="#a04a1b" stroke-width="1.3" stroke-linejoin="round">'+
  '<path transform="translate('+x+' 64)" d="M-2 0H4L6 12Q16 12 20 19L13 18L10 21L4 19L-1 20Q-5 17 1 13Z"/></g>'
 const eye=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#36251c" stroke="#9d5d29" stroke-width=".8"/>'+
  '<circle cx="'+(x+1.5)+'" cy="'+(y-2)+'" r="'+r*.34+'" fill="white"/>'
 return '<span class="duck-row bird-'+index+'"><svg viewBox="0 0 116 91" aria-hidden="true"><defs>'+
  grad('coat',feather)+grad('wing',wing)+'</defs>'+
  '<ellipse cx="54" cy="84" rx="32" ry="4.5" fill="#29262055"/>'+
  foot(54,'#d16824','far')+foot(45,'#f69821','near')+
  '<g class="duck-body" stroke="'+dark+'" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.5">'+
   '<path fill="'+f+'" d="M61 38Q37 33 20 43L6 34Q4 41 12 47L6 46Q17 77 57 74Q86 74 87 43L73 29Z"/>'+
   '<path fill="'+w+'" d="M65 51C49 25 20 50 10 44Q13 53 23 56L16 58Q22 62 31 62L25 65C54 74 71 56 65 51Z"/>'+
   (mother?'<path fill="#4074aa" stroke="#efe9cb" stroke-width="3" d="M22 55L46 52Q45 58 34 62Z"/><path d="M28 48L34 46M39 45L44 42M44 49L51 47M50 54L55 52" fill="none" stroke="#ffdb87"/>':
    '<path fill="none" stroke="#fff6a6" stroke-width="3" d="M54 45Q49 41 39 45M53 52Q48 51 40 55"/>')+
   '<g class="duck-head">'+
    (mother?'<path d="M60 42Q65 35 63 22Q66 4 83 6Q104 8 98 25Q100 35 83 36L86 50Q70 56 60 42Z" fill="'+f+'"/>'+
      '<path d="M64 20Q76 12 92 18L100 21Q98 5 82 5Q68 5 64 20" fill="#955627"/>'+
      '<path fill="none" stroke-width="3" d="M64 28Q77 20 91 23"/>'+eye(86,22,4.6):
     '<path d="M57 41Q48 24 62 15L56 10L69 12Q69 9 64 5Q73 3 80 9Q101 11 98 32Q97 48 77 51Q66 51 57 41Z" fill="'+f+'"/>'+
     '<path stroke="#fffab7" fill="none" stroke-width="3" d="M61 29Q62 20 70 19"/><circle cx="77" cy="39" r="5" stroke="none" fill="#ffa06a9c"/>'+eye(84,28,6.7))+
    '<path fill="#fb9421" stroke="#ae561e" transform="translate(0 '+(mother?-6:0)+')" d="M94 30Q105 33 111 31Q115 36 102 38Q96 44 91 34Z"/>'+
    '<path stroke="#9d4a1d" fill="none" transform="translate(0 '+(mother?-6:0)+')" d="M93 34Q100 37 110 35"/>'+
   '</g></g></svg></span>'
}
