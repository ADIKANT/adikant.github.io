// A close-up of the dairy. Nothing in this renderer has a reference to a farm.
// All distances, including liquid heights and gripper travel, are in a 900 × 300 world.
const LineArt=(()=>{
'use strict'
const {min,max,round,ceil,sin,cos,PI,abs,pow}=Math
const TAU=PI*2,WIDTH=900,HEIGHT=300,DECK=231,PITCH=134
const FILL=224,SEAL=FILL+PITCH,WRAP=SEAL+PITCH,TAKE=WRAP+PITCH,DROP=799
const clamp=(x,lo=0,hi=1)=>min(hi,max(lo,x))
const number=(x,fallback=0)=>Number.isFinite(x)?x:fallback
const mix=(a,b,t)=>a+(b-a)*t
const ramp=(t,a,b)=>clamp((t-a)/(b-a))
function ease(t,a,b){
 const u=ramp(t,a,b)
 return u*u*(3-2*u)
}
const strokeAt=(u,a,b,c,d)=>ease(u,a,b)-ease(u,c,d)

// Source rectangles exclude transparent margins. Dimensions are kept proportional
// to the real p0…p11 artwork, including the wider twin tub and soft cheese packet.
//     crop, world height, container, lid, highlight, body, shadow, fruit accent
const packs=[
 [[35,10,138,371],145,'bottle','#175fcb','#ffffff','#fffbea','#b4d1dd'],
 [[17,17,281,288],108,'cup','#62a521','#fff7ec','#f9bbba','#cb6577','#ca2847'],
 [[21,15,163,304],127,'mini','#2871cb','#fffef7','#fff5e4','#dec6aa'],
 [[15,17,361,235],76,'duo','#6a3263','#ffd496','#af5833','#5d2732','#ffeec3'],
 [[28,10,234,333],135,'carton','#225fcc','#fffefb','#fff2ca','#e8b655'],
 [[24,10,156,377],142,'bottle','#58a52c','#fffffa','#fcf9df','#bcd4b8'],
 [[49,83,413,389],106,'cup','#118bd1','#fffefe','#fff8eb','#b1cad9'],
 [[19,142,473,280],70,'packet','#6296ca','#ffffff','#fffce8','#cec6ae','#d8d2bf'],
 [[148,12,212,492],142,'bottle','#c95514','#ffe9b0','#e99f5e','#ab5429'],
 [[119,17,271,480],136,'carton','#ff8a19','#fff68c','#ffb531','#cd5b10','#fff1b3'],
 [[43,72,402,410],111,'cup','#ff8055','#fff7cf','#ffc484','#e47e4d','#ed7633'],
 [[45,72,409,410],111,'cup','#792749','#fff1e6','#f28fa1','#bc2754','#940f3d']
].map(([crop,h,shape,cap,foam,milk,shade,fruit],p)=>{
 const w=h*crop[2]/crop[3],bottle=shape==='bottle'||shape==='mini'
 const lid=round(h*({bottle:.106,mini:.115,cup:.132,carton:.18,duo:.178,packet:.117}[shape]))
 const rim=bottle?w*(p===2 ? .35 : .268):w*({cup:.47,duo:.475,carton:.421,packet:.408}[shape])
 return {p,crop,h,w,shape,cap,foam,milk,shade,fruit,lid,rim,bottle}
})
// Neighbouring co-op, one farm line, upgraded plant and high capacity line.
const finishes=[
 {ink:'#4d6b4c',dark:'#374e3e',mid:'#83a26c',high:'#d5e6ae',face:'#edd399',edge:'#ac6a25'},
 {ink:'#12794e',dark:'#114e38',mid:'#27a267',high:'#91e6a8',face:'#188852',edge:'#ba7628'},
 {ink:'#126d78',dark:'#104258',mid:'#30a295',high:'#98eff5',face:'#107684',edge:'#7e9aa0'},
 {ink:'#04633e',dark:'#073c32',mid:'#19996d',high:'#9fe4b0',face:'#006443',edge:'#ca8428'}
]
function settings(o={}){
 o=o||{}
 return {
  p:clamp(round(number(o.p)),0,packs.length-1),
  level:clamp(round(number(o.level)),0,3),
  active:Boolean(o.active),preview:!o.active&&Boolean(o.preview),reduce:Boolean(o.reduce),
  qty:clamp(round(number(o.qty,1)),1,100),
  quality:clamp(number(o.quality,85),0,100),
  ...(o.weather?{weather:o.weather}:{}),progress:clamp(number(o.progress))
 }
}

// Indexing conveyor. A complete cycle moves every carrier exactly one pitch.
// Fill, press, sleeve and lift share a dwell. Only the overhead gantry can
// move sideways during that dwell. The outgoing case has its own feed.
function pose(o,time=0,display=o.progress){
 const pack=packs[o.p],style=finishes[o.level]
 const work=o.active||o.preview,finished=o.active&&o.progress===1
 const t=o.reduce?0:time
 const cycles=3+ceil(o.qty*.8)
 const u=!work?0:finished? .69:o.reduce? .293:o.active?
  (.072+clamp(display)*(cycles-.382))%1:
  (.293+t*(.372+o.level*.052))%1
 const index=ease(u,.619,1),shift=PITCH*index
 const lift=strokeAt(u,.135,.262,.478,.592)
 const travel=strokeAt(u,.245,.495,.786,1)
 const reach=strokeAt(u,0,.09,.666,.783)
 const grip=strokeAt(u,.07,.135,.592,.657)
 const cartX=mix(TAKE,DROP,travel)
 const out=ease(u,.677,1)
 const cargoX=mix(TAKE,DROP,ease(u,.245,.495))+out*193
 // Shallow trays travel above an insert so their flat foil lids stay visible.
 const insert=pack.h<90?0:pack.h<115?10:16
 const cargoY=DECK-31*lift+insert*ease(u,.478,.592)
 const feed=strokeAt(u,.01,.128,.47,.597)
 const stream=strokeAt(u,.128,.155,.427,.45)
 const portion=ease(u,.157,.471)
 const press=strokeAt(u,.018,.185,.344,.555)
 const close=ease(u,.018,.185)
 const label=ease(u,.072,.523)
 return {o,t,u,index,shift,pack,style,work,finished,lift,reach,grip,cartX,cargoX,cargoY,
  travel,out,insert,feed,stream,portion,press,close,label,
  level:o.active ? .93-.87*o.progress : o.preview ? .78 : .22,
  elapsed:o.active?o.progress:0}
}

// Drawing primitives. Metal bands use a warm key light and blue-green bounce.
const steel=['#466264','#8ca7a4','#ecf5e9','#fffff5','#acbcb1','#688486','#b1c6c3','#ecf6ea','#708481']
const copper=['#743b19','#b97629','#ffdf89','#fff5c5','#e9a13b','#99531b','#e8a740','#fee197','#98551c']
const brass=['#71401f','#c88737','#ffdd80','#fff4c0','#d89530','#98521d']
const coal=['#132e33','#456064','#78928c','#1f393d','#163332']
const joint='#364d4c',brown='#653819'
function wash(g,x,y,a,b,colors){
 const v=g.createLinearGradient(x,y,a,b)
 colors.forEach((c,i)=>v.addColorStop(i/(colors.length-1),c))
 return v
}
const across=(g,x,w,c)=>wash(g,x,0,x+w,0,c)
const down=(g,y,h,c)=>wash(g,0,y,0,y+h,c)
function ink(g,fill,stroke,width=1){
 if(fill){g.fillStyle=fill;g.fill()}
 if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
}
function rect(g,x,y,w,h,fill){
 g.fillStyle=fill;g.fillRect(x,y,w,h)
}
function box(g,x,y,w,h,r,fill,stroke,width){
 g.beginPath()
 if(g.roundRect)g.roundRect(x,y,w,h,r)
 else g.rect(x,y,w,h)
 ink(g,fill,stroke,width)
}
function oval(g,x,y,rx,ry,fill,stroke,width,angle=0){
 g.beginPath();g.ellipse(x,y,rx,ry,angle,0,TAU)
 ink(g,fill,stroke,width)
}
const disk=(g,x,y,r,fill,stroke,width)=>oval(g,x,y,r,r,fill,stroke,width)
function line(g,x,y,x2,y2,c,w=1){
 g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2)
 ink(g,null,c,w)
}
function curve(g,points,fill,stroke,w=1){
 g.beginPath();g.moveTo(...points[0])
 for(let i=1;i<points.length;i++){
  const p=points[i]
  if(p.length===2)g.lineTo(...p)
  else if(p.length===4)g.quadraticCurveTo(...p)
  else g.bezierCurveTo(...p)
 }
 if(fill)g.closePath()
 ink(g,fill,stroke,w)
}
function beam(g,x,y,w,h,inner,outer='#ffda7500'){
 g.save();g.translate(x,y);g.scale(w,h)
 const glow=g.createRadialGradient(0,0,0,0,0,1)
 glow.addColorStop(0,inner);glow.addColorStop(1,outer)
 disk(g,0,0,1,glow)
 g.restore()
}
const shadow=(g,x,y,w,h=6)=>beam(g,x,y,w,h,'#201e17aa','#263a2800')
function spark(g,x,y,r){
 if(r<.25)return
 beam(g,x,y,r*2.4,r*2.4,'#ffefa4df')
 oval(g,x,y,r*.17,r,'#ffffdf')
 oval(g,x,y,r,r*.17,'#ffffff')
}
function stud(g,x,y,r=2.2){
 disk(g,x,y+.55,r+.4,'#1c302ca8')
 disk(g,x,y,r,down(g,y-r,r*2,['#ffffcc','#deae4c','#854525']))
 line(g,x-r*.48,y+r*.28,x+r*.43,y-r*.27,'#885a28',r*.35)
}
function rail(g,x,y,w,h,palette=steel){
 box(g,x,y,w,h,min(4,h/3),down(g,y,h,palette),palette===steel?joint:brown,1.2)
}
function rod(g,x,y,w,h,palette=steel){
 box(g,x-w*.5,y,w,h,min(3,w/3),across(g,x-w*.5,w,palette),palette===copper?brown:joint,1.1)
}
function pipe(g,points,size=12,alloy=steel){
 const [edge,mid,light]=alloy===copper?['#713717','#c97d2d','#ffe28b']:['#394b49','#799494','#e0f0e9']
 curve(g,points,null,edge,size+2)
 curve(g,points,null,mid,size)
 g.save();g.translate(-size*.095,-size*.126)
 curve(g,points,null,light,size*.52)
 g.translate(-size*.085,-size*.062)
 curve(g,points,null,'#fffdf3',size*.135)
 g.restore()
}
function lamp(g,x,y,r,color,lit=true){
 disk(g,x,y,r+2,'#2a413d','#eaebc4',1.25)
 disk(g,x,y,r,lit?color:'#55746e')
 if(lit)beam(g,x,y,r*3.4,r*3.4,color+'82',color+'00')
 disk(g,x-r*.23,y-r*.31,r*.42,lit?'#fffedf':'#a9c3a5')
}
function gauge(g,x,y,r,value,premium=false){
 g.save();g.translate(x,y);g.scale(r/20,r/20)
 disk(g,1,2,21,'#142f2b60')
 disk(g,0,0,20,across(g,-18,35,premium?copper:steel),brown,1.6)
 disk(g,0,0,16.5,down(g,-16,32,['#ffe8b3','#fffdeb','#fff8c4']),'#543c24',1.7)
 for(let i=0;i<=12;i++){
  const a=PI*(.78+1.44*i/12)
  const d=i%3?12.4:10.8
  line(g,d*cos(a),d*sin(a),14*cos(a),14*sin(a),i>=9?'#228458':'#715532',i%3?1:1.8)
 }
 g.save();g.rotate(PI*(.78+1.44*clamp(value)))
 curve(g,[[-4,-1.5],[12.5,0],[-4,1.7]],'#d75229','#742a15',.7)
 g.restore()
 disk(g,0,0,2.4,'#5f5a34','#ffd86d',.8)
 oval(g,-5.5,-7.2,9,3.6,'#ffffff5e',null,0,-.24)
 g.restore()
}

// Architecture, fixed pipework and the rear half of both roller tables form
// one resolution-matched backing canvas. It is rebuilt only on a real change.
function walls(g,bg,style){
 rect(g,0,0,WIDTH,HEIGHT,down(g,0,HEIGHT,['#a3dddf','#ffedb8','#cdb983','#7a7559']))
 if(bg){
  // The window strip is above the unused overhead conveyor in creamery.webp.
  g.drawImage(bg,0,0,1672,269,0,-2,900,145)
  rect(g,0,0,900,143,down(g,0,145,['#57553569','#ffffea14','#fff9e680']))
 }else{
  for(let x=14;x<900;x+=180){
   box(g,x,-7,167,136,9,down(g,0,135,['#77bfdd','#e9f9ef','#a2c969']),'#fff5d7',10)
   line(g,x+84,0,x+84,123,'#fff6dd',6)
   line(g,x,63,x+165,63,'#fff6dd',6)
  }
 }
 rect(g,0,139,900,151,down(g,139,151,['#7d947a','#e0dab3','#c3cbb0','#65857d']))
 for(let j=0;j<4;j++)for(let i=-1;i<19;i++){
  const x=i*53+(j%2)*26.5,y=141+j*25
  const hue=(i*11+j*7+10)%5
  box(g,x+.6,y,51.8,23.6,2,['#d9e8d9','#d9ebdd','#e2e8d9','#e6efe0','#e4e6d3'][hue])
  line(g,x+2,y+1,x+50,y+1,'#fffff7d4')
  line(g,x+3,y+22,x+50,y+22,'#50695b42')
 }
 rect(g,0,154,900,17,down(g,154,17,[style.dark,style.ink,style.mid,style.dark]))
 line(g,0,157,900,157,'#fff2c778',2)
 for(let i=0;i<20;i++)line(g,i*46,155,i*46,170,'#14382955',1.4)
 for(const x of [179,468,747]){
  curve(g,[[x-22,79],[x+76,79],[x-31,227],[x-130,227]],down(g,80,150,['#fffec200','#fff5b550','#ffffe198']))
  curve(g,[[x+85,92],[x+97,92],[x+6,228],[x-7,228]],'#ffffe769')
 }
 rect(g,0,132,900,15,down(g,132,15,['#debf78','#ffedb3','#a68850','#526255']))
 rail(g,-10,134,925,6,copper)
 rect(g,0,184,900,98,down(g,184,98,['#49887800','#34716870','#163e37e2']))
 rect(g,0,263,900,37,down(g,263,37,['#526246','#aeac79','#eddfb6']))
 for(let x=-40;x<960;x+=81){
  line(g,x,271,x+(x-470)*.13,300,'#4f644a70',1.6)
 }
 line(g,0,293,900,293,'#4f644a65',1)
 rect(g,0,0,900,35,down(g,0,35,['#4927187c','#916c3615','#6e6a4800']))
}
function enamel(g,x,y,w,h,r,s){
 box(g,x,y+2.2,w,h,r,'#1d332759')
 box(g,x,y,w,h,r,down(g,y,h,[s.mid,s.ink,s.ink,s.dark]),s.dark,1.7)
 line(g,x+r,y+1.9,x+w-r,y+1.9,s.high,1.5)
}
function framing(g,m){
 const {style:s,o}=m
 // Far return pipes, behind the transparent guards.
 for(let i=0;i<2;i++){
  const x=149+i*17,y=194+i*19
  pipe(g,[[-15,y],[x-16,y],[x,y,x,y-16],[x,88],[x,73,x+15,73],[x+28,73]],8+i*2,i?steel:copper)
 }
 pipe(g,[[866,74],[877,74],[887,74,887,85],[887,171],[887,184,870,184],[711,184],[697,184,697,164],[697,97]],12)
 for(const x of [30,278,474,653,880]){
  shadow(g,x,298,33,3)
  rod(g,x,254,19,44)
  rail(g,x-17,293,34,6,copper)
 }
 for(const x of [23,152,291,424,560,887]){
  rod(g,x,7,12,218)
  rect(g,x-2,53,5,121,s.ink)
  for(const y of [73,175,211])rail(g,x-10,y,20,6,copper)
  box(g,x-14,204,28,23,4,across(g,x-14,28,[s.dark,s.ink,s.mid,s.ink,s.dark]),s.dark,1.4)
 }
 for(const x of [166,301,435]){
  const h=51+(x%6)
  curve(g,[[x,12],[x+1,h+10,x+12,h+29,x+34,47]],null,'#173733',6)
  curve(g,[[x-1,12],[x,h+10,x+11,h+29,x+33,47]],null,'#608378',1.8)
 }
 if(o.level>0){
  pipe(g,[[138,96],[138,31],[138,12,159,12],[526,12],[546,12,546,34],[546,45]],9,copper)
  for(const x of [259,393])rod(g,x,4,8,17,copper)
 }
 if(o.level>1){
  pipe(g,[[114,161],[114,42],[114,29,131,29],[278,29],[291,29,291,46],[291,117]],
   10,o.level===3?copper:steel)
  for(const y of [75,102])rail(g,281,y,20,7,copper)
  rod(g,291,84,12,12)
  if(o.level===3){
   pipe(g,[[119,168],[119,68],[119,58,131,58],[191,58]],7)
   pipe(g,[[526,61],[549,61],[560,61,560,71],[560,182]],8,copper)
  }
 }
 rail(g,-5,-4,920,12,steel)
 for(const x of [153,289,423,557,887]){
  box(g,x-11,-8,22,24,5,across(g,x-11,22,brass),brown,1.4)
  stud(g,x,9,3)
 }
 // Recessed work lights above each station.
 for(const x of [283,421,556,871]){
  beam(g,x,73,50,42,'#fff1b484')
  box(g,x-23,3,46,10,4,down(g,3,10,[s.mid,s.dark]),joint,1.2)
  box(g,x-19,11,38,5.5,2.75,'#fffacf','#bf9258')
  beam(g,x,15,28,10,'#fff8bdcc')
 }
 // Greenstone safety rail and a tray under the belt.
 enamel(g,-10,206,697,16,5,s)
 rail(g,-9,205,698,8)
 rect(g,0,215,681,24,down(g,215,24,['#48524b','#1e3839','#608882']))
 rect(g,0,237,688,50,down(g,237,50,['#354848','#163632','#264543']))
 rail(g,-8,280,699,10,copper)
 box(g,682,262,233,28,4,down(g,260,33,['#133637','#52745d','#2b4b3f']),joint,1)
 rail(g,686,284,229,8)
}
function manifold(g,m){
 const {o,style:s}=m
 // The process tank feeds the piston through a polished delivery line.
 pipe(g,[[58,65],[58,38],[58,19,80,19],[207,19],[FILL,19,FILL,34],[FILL,51]],16)
 for(const x of [86,183])rod(g,x,6,9.5,26,copper)
 for(const y of [32,45])rail(g,FILL-14,y,28,6.2,copper)
 if(o.level>1){
  box(g,105,7,44,24,8,across(g,105,44,steel),joint,1.5)
  for(let i=0;i<7;i++)line(g,111+i*5,9,111+i*5,28,s.dark,2)
  box(g,109,14,36,5,2,s.mid)
 }
 // The sealer and magazine are mounted on a separate crown.
 pipe(g,[[SEAL,52],[SEAL,25],[SEAL,17,SEAL+9,17],[407,17],[424,17,424,33],[424,55]],8,steel)
 for(let j=0;j<=o.level;j++)rod(g,SEAL+14+j*7,8,4,18,copper)
 rail(g,WRAP-23,23,88,13)
 rod(g,WRAP+34,10,8,38,copper)
 // Traverse track for the vacuum pick head.
 box(g,581,1,285,35,6,down(g,1,35,[s.mid,s.ink,s.dark,s.ink]),joint,2)
 rect(g,590,9,267,17,'#142f2d')
 for(let i=0;i<52;i++){
  rect(g,592+i*5,12,3,11,i%4?'#829588':'#eed397')
 }
 rail(g,585,5,278,8)
 rail(g,585,24,278,8)
 for(const x of [586,860]){
  rod(g,x,1,14,35,copper)
  stud(g,x,16,3.2)
 }
 if(o.level>0){
  enamel(g,562,31,47,20,5,s)
  for(let i=0;i<3;i++)lamp(g,574+i*12,41,3.4,'#70fdd3',i<o.level)
 }
}
function base(g,m,bg){
 walls(g,bg,m.style)
 framing(g,m)
 manifold(g,m)
}

// Transparent cutaway containers keep the growing volume visible up to the
// shrink sleeve. The twin dessert, curds and carton have different cavities.
function vesselPath(g,q){
 const {w,h,lid:y,shape}=q,a=w*.485,r=q.rim*.84,b=h-y
 g.beginPath()
 if(q.bottle){
  g.moveTo(-r,y)
  g.lineTo(-r,y+b*.082)
  g.bezierCurveTo(-r,y+b*.14,-a,y+b*.215,-a,y+b*.33)
  if(shape==='mini'){
   g.bezierCurveTo(-a,y+b*.43,-a*.82,y+b*.48,-a*.95,y+b*.59)
   g.bezierCurveTo(-a,y+b*.69,-a,y+b*.83,-a*.93,h-8)
  }else g.lineTo(-a,h-9)
  g.quadraticCurveTo(-a,h-1,-a*.63,h-1)
  g.quadraticCurveTo(-a*.3,h+1,0,h-1)
  g.quadraticCurveTo(a*.3,h+1,a*.65,h-1)
  g.quadraticCurveTo(a,h-1,a,h-9)
  if(shape==='mini'){
   g.bezierCurveTo(a,y+b*.8,a,y+b*.68,a*.95,y+b*.59)
   g.bezierCurveTo(a*.8,y+b*.52,a,y+b*.42,a,y+b*.33)
  }else g.lineTo(a,y+b*.33)
  g.bezierCurveTo(a,y+b*.215,r,y+b*.14,r,y+b*.082)
  g.lineTo(r,y)
 }else if(shape==='cup'){
  g.moveTo(-a*.91,y)
  g.lineTo(-a*.74,h-12)
  g.quadraticCurveTo(-a*.72,h,-a*.47,h-1)
  g.lineTo(a*.47,h-1)
  g.quadraticCurveTo(a*.72,h,a*.74,h-12)
  g.lineTo(a*.91,y)
 }else if(shape==='duo'){
  g.moveTo(-a*.94,y)
  for(const start of [-a*.94,0]){
   g.lineTo(start+6,h-12)
   g.quadraticCurveTo(start+7,h-2,start+18,h-2)
   g.lineTo(start+a*.94-18,h-2)
   g.quadraticCurveTo(start+a*.94-7,h-2,start+a*.94-6,h-12)
   g.lineTo(start+a*.94,y)
  }
 }else if(shape==='packet'){
  g.moveTo(-a*.83,y)
  g.lineTo(-a+5,h-7)
  g.quadraticCurveTo(-a+5,h-2,-a*.75,h-2)
  g.lineTo(a*.75,h-2);g.quadraticCurveTo(a-5,h-2,a-5,h-7)
  g.lineTo(a*.83,y)
 }else{
  g.moveTo(-a*.94,y);g.lineTo(-a*.94,h-4)
  g.quadraticCurveTo(-a*.94,h-1,-a*.82,h-1)
  g.lineTo(a*.78,h-1);g.lineTo(a*.94,h-7);g.lineTo(a*.94,y)
 }
 g.closePath()
}
function liquidTop(q,amount){
 return mix(q.h-2,q.lid+5,amount)
}
function liquid(g,q,amount,t){
 const {h,w,p,foam,milk,shade,fruit}=q
 const y=liquidTop(q,amount),a=w/2
 const ripple=(x)=>sin(x*.13+t*4.8)*1.45+cos(x*.235+t*2.4)*.7
 g.beginPath();g.moveTo(-a,h+3)
 for(let i=0;i<=30;i++){
  const x=mix(-a,a,i/30)
  g.lineTo(x,y+ripple(x))
 }
 g.lineTo(a,h+3);g.closePath()
 g.save();g.clip()
 rect(g,-a,y-4,w,h-y+6,across(g,-a,w,[shade,milk,foam,milk,milk,shade]))
 if(p===3||p===11){
  // The two dessert flavours have a cream ribbon folded through the fruit/cocoa.
  if(p===3)rect(g,0,y,a,h-y,across(g,0,a,['#ffca8d','#ffeabe','#fff7e2','#deb57f']))
  for(let j=0;j<3;j++){
   const z=h-12-j*23
   curve(g,[[-a,z],[1,z+sin(t+j)*4-20,14,z+8,a,z-22],[a,z-11],[20,z+16,1,z-10,-a,z+7]],
    j%2?shade+'b5':'#ffeed6da')
  }
 }
 if(fruit&&p!==3){
  for(let j=0;j<24;j++){
   const x=w*((.331*j+.074*sin(1.2*j))%1-.5)
   const z=h-(j*21.41%(h-q.lid))+sin(t*1.3+j)*1.2
   oval(g,x,z,1.8+j%4*.55,1.1+j%3*.7,fruit+'b0',null,0,j*.83)
  }
 }
 if(p===7){
  for(let i=0;i<66;i++){
   const x=a*(.94-1.88*(i*.611%1)),z=h-1-(i*12.771%62)
   oval(g,x,z,2+i%4,2+i%3,['#fffbed','#ede5ca','#fffef4'][i%3],'#a78e661c',.65)
  }
 }
 for(let i=0;i<10;i++){
  const x=(i*.311%1-.5)*w*.74
  const z=(i*.731+t*(.27+i*.019))%1
  disk(g,x,y+(h-y)*(1-z),.7+(i%3)*.56,'#ffffffbf')
 }
 g.restore()
 g.beginPath()
 for(let i=0;i<=30;i++){
  const x=mix(-a,a,i/30)
  g[i?'lineTo':'moveTo'](x,y+ripple(x))
 }
 ink(g,null,foam,3.8)
 for(let i=0;i<10;i++){
  const x=(i*.268%1-.5)*w*.81
  disk(g,x,y+ripple(x)+.55,.72+(i%4)*.66,foam,'#fffdefd9',.4)
 }
}
function mouths(q){
 return q.shape==='duo'?[-q.w*.232,q.w*.232]:[0]
}
function pour(g,q,m){
 const {portion,t,u,stream}=m
 const lower=strokeAt(u,.127,.204,.454,.489)
 if(lower<=0)return
 const end=liquidTop(q,portion)+1.8
 const start=q.lid-28
 const y=mix(start,end,ease(u,.128,.196))
 const cut=mix(start,end,ease(u,.425,.483))
 const curds=q.shape==='packet'
 const r=curds?10:q.shape==='cup'?7.5:q.bottle?5.55:6.4
 for(const dx of mouths(q)){
  const shake=sin(t*23+dx)*.67
  const foam=dx>0?'#fff2d5':q.foam,milk=dx>0?'#ffdaa8':q.milk
  const shade=dx>0?'#e9c189':q.shade
  const rr=r*(.6+stream*.4),tail=rr*.71
  g.save();g.translate(dx,0)
  if(curds){
   // A broad hopper portions small clusters, not a thin jet of liquid.
   for(let i=0;i<26;i++){
    const f=(i*.221+t*2.32)%1,x=(i*.33%1-.5)*(13+9*f)
    oval(g,x,mix(cut,y,f*f),3.2+i%3,2.7+i%4,foam,'#ddcdab',.64)
   }
  }else if(y-cut>.01){
   const z=mix(cut,y,.52)
   curve(g,[[-rr,cut],[-rr*.8,z,-tail+shake,y],[shake,y+4,tail+shake,y],
    [rr*.9,z,rr,cut]],
    across(g,-rr,rr*2,[shade,foam,milk,foam,shade]),'#4c5b5b8a',1.5)
   line(g,-rr*.28,cut+.7,shake-tail*.32,y,'#ffffffa1',1.9)
   if(q.fruit&&q.p!==3){
    for(let j=0;j<4;j++){
     const f=(t*2.5+j*.25)%1
     oval(g,.35*rr*cos(j*7),mix(cut,y,f*f),.96,2.9,q.fruit+'99')
    }
   }
  }
  if(u>=.185&&u<.504){
   const splash=strokeAt(u,.185,.21,.46,.504)
   oval(g,0,end,rr*1.96*splash,3*splash,foam)
   for(let i=0;i<9;i++){
    const f=(i*.237+t*(3+i%2))%1
    const x=(5+f*(8+i%4*2))*(i%2?1:-1)
    const z=end-(5+sin(PI*f)*(5+i%5*2))*splash
    if(z>q.lid||abs(x)<q.rim)
     disk(g,x,z,(.68+1.64*(1-f))*splash,foam,'#fff9eaa0',.5)
   }
  }
  g.restore()
 }
}
function clearPack(g,m,x,amount,underHead=false){
 const q=m.pack,{w,h,rim,lid,shape}=q
 g.save();g.translate(x,DECK-h)
 shadow(g,0,h+1,w*.68,5.8)
 vesselPath(g,q)
 ink(g,across(g,-w/2,w,['#57828bde','#b1e6ebbc','#ffffffe0','#d3f5fcbd','#90c9d199','#567489c2']),'#42656a',2.1)
 oval(g,0,lid+1,rim,4.2,'#638887c4','#466368',1.5)
 g.save();vesselPath(g,q);g.clip()
 if(amount>.003)liquid(g,q,amount,m.t)
 g.restore()
 if(underHead)pour(g,q,m)
 g.save();vesselPath(g,q);g.clip()
 rect(g,-w/2,lid,w,h,across(g,-w/2,w,['#18495d53','#ffffff54','#ffffff12','#d9e8fd06','#ffffff2a','#173b5036']))
 const y0=shape==='cup'?lid+10:h*.43
 if(q.bottle){
  box(g,-w*.37,y0,w*.104,h*.4,3,'#ffffffbc')
  line(g,w*.36,y0-1,w*.36,h-22,'#fffbe6bb',1.9)
  for(let i=0;i<3;i++)line(g,-w*.48,h-18+i*5,w*.48,h-18+i*5,'#3c656835',1.4)
  curve(g,[[-w*.13,lid+7],[-w*.12,lid+16,-w*.34,lid+18,-w*.35,h*.38]],null,'#ffffffdd',3.3)
 }else{
  curve(g,[[-w*.38,lid+11],[-w*.31,h-13]],null,'#ffffffbc',4.7)
  if(shape==='carton'){
   rect(g,w*.29,lid,w*.19,h,'#3e675a40')
   line(g,w*.29,lid,w*.29,h,'#ffffe7ec',2.6)
  }
 }
 g.restore()
 vesselPath(g,q);ink(g,null,'#334f507e',1.5)
 for(const offset of mouths(q)){
  const r=shape==='duo'?rim*.48:rim
  g.beginPath();g.ellipse(offset,lid+1,r,4.1,0,0,PI)
  ink(g,null,'#e2ffff',3)
  g.beginPath();g.ellipse(offset,lid+2,r,5.2,0,0,PI)
  ink(g,null,'#3e6468cc',1.3)
 }
 if(q.bottle){
  box(g,-rim,lid+4,rim*2,3.1,1.4,'#e7ffff','#456e73',.9)
 }
 g.restore()
}

function closure(g,q,x,y){
 const {w,rim:r,lid,shape,cap}=q
 g.save();g.translate(x,y)
 if(q.bottle){
  box(g,-r,.4,2*r,lid+1,3,across(g,-r,2*r,[cap,'#ffffff',cap,cap,cap,'#102d466e',cap]),'#233e54',1.5)
  rect(g,-r+1,2,2*r-2,lid-1,cap+'89')
  for(let i=1;i<r*.64;i++){
   const a=i*3-r
   line(g,a,2,a,lid-2,'#193a5d6e',1.1)
   line(g,a+.8,2,a+.8,lid-2,'#fff9dc4e',.7)
  }
  oval(g,0,2,r-1.1,2.6,cap,'#eff5fb9c',1.1)
  line(g,-r+1,lid-1,r-1,lid-1,'#ffffffac',1.8)
 }else if(shape==='carton'){
  curve(g,[[-r,lid+3],[-r*.76,1],[r*.76,1],[r,lid+3]],down(g,2,lid,['#fffceb','#d1dfd7','#9fbfc4']),'#526b6e',1.4)
  box(g,-r*.76,0,r*1.52,5,1.8,'#fffde8','#6a7d6e',1)
  box(g,-r*.34,lid*.28,r*.68,lid*.62,4.5,down(g,0,lid,['#f1edda',cap,cap,'#25414c']),joint,1)
  oval(g,0,lid*.31,r*.33,lid*.128,cap,'#fcf4d9',1)
 }else if(shape==='packet'){
  box(g,-w*.49,0,w*.98,lid+3,2,down(g,0,lid+3,steel),joint,1)
  for(let i=-.44*w;i<.45*w;i+=5)line(g,i,1,i+2,lid,'#fffde7a7',1.3)
 }else{
  const bezel=shape==='duo'?w*.5:w*.49
  box(g,-bezel,3,bezel*2,lid,5,down(g,3,lid,['#fff4da',cap,cap,'#433b46']),'#4a4741',1.2)
  oval(g,0,5,bezel-1,5.4,cap,'#fffce2',1.1)
  oval(g,-bezel*.18,4,bezel*.59,2,'#fff9dd62')
  if(q.p!==6)curve(g,[[-bezel+2,6],[-bezel-1,lid+7],[-bezel+13,lid+1]],cap,'#7048378a',.8)
 }
 g.restore()
}
function dropMark(g,x,y,k,fill,edge){
 g.save();g.translate(x,y);g.scale(k,k)
 curve(g,[[0,-13],[-4,-6,-10,1,-10,5],[-10,17,10,17,10,5],[10,0,4,-7,0,-13]],fill,edge,1.4)
 curve(g,[[-5,-.5],[-9,6,-4,8]],null,'#ffffffc3',2.1)
 g.restore()
}
function badge(g,q,x,y,k){
 g.save();g.translate(x,y);g.scale(k,k)
 if(q.p===1){
  curve(g,[[0,12],[-7,7,-14,-6,-6,-8],[0,-10,6,-8],[14,-6,7,7,0,12]],
   down(g,-8,19,['#ff8d74','#ed3537','#b81833']),'#8f261d',1)
  curve(g,[[-1,-8],[-10,-11],[-5,-6],[-8,-3],[-1,-5],[0,0],[3,-5],[9,-3],[6,-8],[8,-11],[2,-9],[0,-12]],
   '#528d3d','#376632',.7)
  for(const [a,b] of [[-4,-2],[4,-2],[-2,2],[3,2],[0,6]])oval(g,a,b,.82,1.1,'#fff1b4')
 }else if(q.p===11){
  for(const side of [-1,1]){
   line(g,0,-9,side*5,2,'#22653d',1.6)
   disk(g,side*5.2,3,7,down(g,-4,13,['#ff8571','#db203e','#811735']),'#7c2419',.8)
   disk(g,side*5.2-1.7,.7,1.9,'#ffdda9')
  }
  oval(g,4,-8,6,3,'#47983f','#356936',.8,.3)
 }else if(q.p===9){
  disk(g,0,0,11,'#ffa922','#cc6119',.8)
  disk(g,0,0,8.7,down(g,-8,16,['#ffd84e','#ff8213']),'#fff9da',1.45)
  for(let i=0;i<7;i++){
   line(g,0,0,8.5,0,'#fff5cd',1.2)
   g.rotate(TAU/7)
  }
 }else if(q.p===10){
  curve(g,[[0,11],[-17,4,-11,-11,-1,-8],[11,-14,17,4,0,11]],
   down(g,-8,19,['#fb7251','#ffb75c','#ffdc64']),'#bc5728',1)
  curve(g,[[0,10],[7,4,5,-5,0,-7]],null,'#d76229',1.1)
  oval(g,4,-9,6,2.7,'#41963b','#235223',.8,-.44)
  curve(g,[[-3,-4],[-9,1,-4,6]],null,'#fffbe9b8',2.7)
 }else if(q.p===3){
  for(const x of [-5,3])for(const y of [-6,1])
   box(g,x,y,7,7,1.4,down(g,y,7,['#b97842','#623024']),'#693c26')
 }else if(q.p===7){
  for(const [a,b] of [[-6,-2],[0,-5],[6,-2],[-2,0],[3,0]])disk(g,a,b,3.8,'#fffef0','#c79f61',.8)
  curve(g,[[-11,1],[-10,12,10,12,11,1]],down(g,0,10,['#f2fbfa','#8bc1dc']),q.cap,1)
  line(g,-11,1,11,1,'#437cbd',1.6)
 }else if(q.p===4||q.p===6){
  curve(g,[[-10,8],[-13,2,-7,0,-5,-1],[-8,-8,4,-6,1,-12],[10,-10,7,-3,7,-2],[11,-1,9,2,9,2],[14,9,2,11,-10,8]],
   down(g,-10,18,['#fffffa','#fffcea','#e8d1a2']),q.cap,1.15)
  curve(g,[[-7,3],[2,5,8,0]],null,'#c69054',1.2)
 }else dropMark(g,0,0,.81,q.p===8?'#ec9948':'#fffef2',q.cap)
 g.restore()
}
function substitute(g,q){
 // An image can still be in transit on slow connections. Keep the correct
 // kind of container, lid and recipe colours visible in the meantime.
 const {h,w,lid,cap}=q
 vesselPath(g,q);ink(g,across(g,-w/2,w,['#aaa897','#fffffb','#fdfbf1','#d0d8c3']),joint,1.3)
 g.save();g.clip()
 const y=lid+(h-lid)*.32
 rect(g,-w/2,y,w,h*.35,cap)
 rect(g,-w/2,y+3,w,1.4,'#ffefc8')
 disk(g,0,y+h*.18,h*.156,'#fff2cb')
 badge(g,q,0,y+h*.18,h*.0097)
 g.restore()
 closure(g,q,0,0)
}
function product(g,m,img,x,y,k=1,reveal=1){
 if(reveal<=.001)return
 const q=m.pack,{h,w,crop}=q
 g.save();g.translate(x,y);g.scale(k,k)
 if(reveal===1)shadow(g,0,0,w*.7,6.3)
 g.translate(0,-h)
 if(reveal<1){g.beginPath();g.rect(-w,0,w*2,h*reveal);g.clip()}
 if(img)g.drawImage(img,...crop,-w*.5,0,w,h)
 else substitute(g,q)
 g.restore()
}
function wheel(g,x,y,r,t,paint){
 g.save();g.translate(x,y);g.rotate(t)
 disk(g,0,0,r,'#3b332249','#542e1e',2)
 disk(g,0,0,r-1.7,null,paint,4)
 for(let i=0;i<6;i++){
  line(g,0,0,0,r-2,'#5c4526',4.6)
  line(g,0,0,0,r-2,paint,3.1)
  line(g,.64,3,.64,r-2,'#fff6c991')
  g.rotate(TAU/6)
 }
 stud(g,0,0,r*.34)
 g.restore()
}
function tank(g,m){
 const {level,pack:q,t,u,style:s,work,o}=m
 const center=58,flow=level*84,top=179-flow
 shadow(g,66,217,92,13)
 for(const x of [4,109]){
  rod(g,x,146,16.5,77)
  rail(g,x-12,199,24,7,copper)
 }
 const skin=across(g,-11,136,steel)
 box(g,-12,44,138,161,36,skin,joint,2.2)
 oval(g,57,61,64,27,skin,joint,1.6)
 rail(g,36,34,43,11,copper)
 box(g,-4,78,121,105,13,across(g,1,114,['#3c7270','#a6cfc8','#c7e4ce','#89b7b4','#3f7169']),joint,2)
 g.save()
 box(g,-1,80,115,101,10)
 g.clip()
 rod(g,57,78,8,96)
 const spin=work&&!m.finished?u*TAU*2:0
 for(const a of [0,PI*.5]){
  const radius=41*abs(cos(a+spin))+.3
  const y=a?151:118
  box(g,57-radius,y-4,radius*2,8,2,down(g,y-4,8,steel),joint,1)
 }
 // The sight glass reports exactly the supplied batch progress, independent
 // of the interpolated pose used for the belt.
 const waveX=x=>top+sin(x*.123+t*3.13)*1.9+sin(x*.051+t*1.72)*3.6
 g.beginPath();g.moveTo(-3,183)
 for(let x=-3;x<=118;x+=2)g.lineTo(x,waveX(x))
 g.lineTo(115,183);g.closePath()
 ink(g,across(g,-5,115,[q.shade,q.milk,q.foam,q.milk,q.shade]))
 g.beginPath();g.moveTo(-2,waveX(-2))
 for(let x=0;x<118;x+=2)g.lineTo(x,waveX(x))
 ink(g,null,q.foam,4.8)
 for(let j=0;j<31;j++){
  const x=(j*17.73+t*2)%117,y=waveX(x)
  const r=.9+(j%8)*.41
  const z=(.317*j+t*.4)%1
  disk(g,x,j<17?y-1+(j%3)*1.1:y+flow*(1-z),r,'#ffffeaa8','#fdf8e5a3',.6)
 }
 rect(g,-6,78,127,110,across(g,-6,127,['#4c575254','#fffedcac','#ffffff13','#ffffff00','#1d493345']))
 box(g,12,84,6,86,3,'#ffffff9a')
 line(g,21,87,21,166,'#ffffff9d',1.3)
 for(let i=0;i<10;i++)line(g,95,91+i*9,95-(i%3?7:13),91+i*9,'#37594abd',1.5)
 g.restore()
 for(const y of [69,175]){
  rail(g,-9,y-5,134,12)
  box(g,-11,y,139,13,4,across(g,-11,139,[s.dark,s.mid,s.ink,s.mid,s.dark]),s.dark,1)
  line(g,-10,y+1,126,y+1,'#fffec778',2)
  for(let i=0;i<7;i++)stud(g,3+i*18.5,y+6.6,2.4)
 }
 gauge(g,55,63,24,work ? .51+m.stream*.24+sin(t*3)*.024 : .12,true)
 // A small recipe medallion stays legible while a narrow bottle is moving.
 disk(g,28,113,17,'#375b4940')
 disk(g,28,111,16,'#fff7d9',q.cap,3)
 badge(g,q,28,111,1.06)
 rod(g,121,81,9,103,copper)
 pipe(g,[[114,114],[135,114],[143,114,143,105],[143,95]],7)
 wheel(g,140,98,15,.31+m.feed*.85,o.level<2?'#ad4e2a':'#138560')
 if(o.level>=1){
  rod(g,113,41,7,50)
  gauge(g,113,56,13,m.o.quality/100,true)
  rail(g,109,78,10,5,copper)
 }
 if(o.level>=2){
  rod(g,15,44,9,30)
  lamp(g,15,47,5,work?'#9df148':'#ffac29')
 }
}

// Interchangeable volumetric dosing heads.
function dispenser(g,m){
 const {pack:q,style:s,feed,o}=m
 const bottom=mix(62,DECK-q.h+q.lid-28,feed)
 const thick=q.shape==='packet',tip=thick?32:q.bottle?16:21
 const span=q.shape==='duo'?92:54
 for(const dx of [-16,16]){
  rod(g,FILL+dx,35,6,bottom-43)
  rail(g,FILL+dx-5,bottom-17,10,5,copper)
 }
 rod(g,FILL,30,22,bottom-33)
 if(bottom>75){
  const h=bottom-63
  box(g,FILL-8,48,16,h,2,across(g,FILL-8,16,[q.shade,q.foam,q.milk,q.shade]),'#37504c',1)
  rect(g,FILL-6,49,3,h-2,'#ffffff89')
 }
 for(let j=0;j<2;j++){
  const x=FILL+(j?32:-32),offset=(bottom-64)*.38
  curve(g,[[x,30],[x+(j?25:-25),33+offset,x+(j?21:-21),bottom-16,x*.32+FILL*.68,bottom-17]],null,'#234139',5.5)
  curve(g,[[x-1,30],[x+(j?25:-25),32+offset,x+(j?21:-21),bottom-17,x*.32+FILL*.68,bottom-18]],null,'#96b09a',1.35)
 }
 rail(g,FILL-span/2,bottom-23,span,12,copper)
 for(const dx of mouths(q)){
  const x=FILL+dx
  rod(g,x,bottom-16,tip+5,13)
  box(g,x-tip*.49,bottom-9,tip*.98,12,2.6,across(g,x-tip*.49,tip*.98,steel),joint,1.25)
  rail(g,x-tip*.66,bottom-12,tip*1.32,6,copper)
  oval(g,x,bottom+2,tip*.49,2,joint)
  if(m.stream>.1)oval(g,x,bottom+2,tip*.34,2,dx>0?'#ffe4c1':q.foam)
  else if(m.u>.466&&m.u<.6)oval(g,x,bottom+2,3,1.4+(1-m.feed)*2,q.milk)
 }
 enamel(g,FILL-37,21,74,25,7,s)
 box(g,FILL-25,26,50,13,4,across(g,FILL-25,50,steel),joint,1)
 const reserve=1-m.portion+m.index
 for(let i=0;i<8;i++)rect(g,FILL-20+i*5.5,29,3.1,7,i/8<reserve&&m.work?q.cap:s.dark)
 for(const x of [FILL-31,FILL+31])stud(g,x,33,2.7)
 if(o.level===3){
  rail(g,FILL-23,10,46,12,copper)
  for(let i=0;i<3;i++)lamp(g,FILL-13+i*13,15,3.3,'#7cff68',m.work)
 }
}
function sealer(g,m){
 const {pack:q,u,close,press,style:s}=m
 const y=DECK-q.h
 const bottom=mix(57,y,press)
 const spread=min(q.rim*.87,29)
 for(const side of [-1,1]){
  const x=SEAL+side*spread
  rod(g,x,25,6,bottom-29)
  box(g,x-5,27,10,9,2,down(g,27,9,copper),brown,1)
 }
 rod(g,SEAL,19,17,bottom-22)
 for(let i=0;i<5;i++){
  const a=30+i*(bottom-40)*.21
  line(g,SEAL-9,a+2,SEAL+9,a-.8,'#434d49',4.4)
  line(g,SEAL-9,a+1,SEAL+9,a-1.8,'#fff8d4',1.7)
 }
 const span=max(39,q.rim*1.8)
 if(close<1)closure(g,q,SEAL,mix(57,y,close))
 else if(u>.605)closure(g,q,SEAL,mix(30,57,ease(u,.605,.942)))
 rail(g,SEAL-span*.5,bottom-15,span,10)
 box(g,SEAL-span*.43,bottom-7,span*.86,8,3,s.dark,joint,1)
 line(g,SEAL-span*.4,bottom-6,SEAL+span*.4,bottom-6,s.mid,2)
 for(const side of [-1,1])stud(g,SEAL+side*span*.32,bottom-10,2.2)
 // A stack of foil lids or bottle caps indexes by one item per stroke.
 const stackWidth=min(q.rim*2.1,69)
 enamel(g,SEAL-43,2,86,29,6,s)
 box(g,SEAL-stackWidth/2-3,3,stackWidth+6,26,3,'#10292b','#acbd9a',1.4)
 g.save()
 g.beginPath();g.rect(SEAL-stackWidth/2,4,stackWidth,24);g.clip()
 for(let j=-2;j<5;j++){
  const v=5+j*6+6*ease(u,.605,.94)
  box(g,SEAL-stackWidth*.5,v,stackWidth,5.5,2,
   across(g,SEAL-stackWidth*.5,stackWidth,[q.cap,'#ffffdf',q.cap,q.cap,'#352d39']),joint,.7)
 }
 g.restore()
 for(const x of [SEAL-38,SEAL+38])stud(g,x,17,2.5)
 lamp(g,SEAL+49,33,4,press>.97?'#8cff78':'#fcc258',m.work)
}
function wrappingRig(g,m){
 const {style:s,o,pack:q,u,label}=m
 const width=min(123,q.w+13)
 for(const side of [-1,1]){
  const x=WRAP+side*width*.5
  rod(g,x,46,9,165)
  for(let j=0;j<8;j++)line(g,x-3,63+j*17,x+3,63+j*17,'#233d37aa',2)
  rail(g,x-8,199,16,9,copper)
 }
 // Branded roll above the sleeve former.
 rail(g,WRAP-width*.53-5,42,width*1.06+10,14)
 box(g,WRAP+14,16,29,26,4,q.cap,joint,1.1)
 line(g,WRAP+33,18,WRAP+33,41,'#fff3cd',4)
 enamel(g,WRAP-43,35,86,20,6,s)
 g.save();g.translate(WRAP,28);g.rotate(label*TAU)
 disk(g,0,0,28,across(g,-28,56,steel),joint,1.4)
 disk(g,0,0,24,'#fff4ce','#806a42',1.2)
 for(let i=0;i<4;i++)disk(g,0,0,12+i*3.2,null,i%2?q.cap:'#baa379',1.3)
 for(let i=0;i<3;i++){
  disk(g,0,7,2.2,s.dark)
  g.rotate(TAU/3)
 }
 stud(g,0,0,4.5)
 g.restore()
 for(const x of [WRAP-33,WRAP+33])stud(g,x,44,2.5)
 // A line scanner on upgraded machines checks the seal as it passes.
 if(o.level>=2){
  const x=WRAP+PITCH*.585
  rod(g,x,49,12,35)
  box(g,x-13,75,26,14,4,across(g,x-13,26,steel),joint)
  const scanning=m.index>.05&&m.index<.99
  lamp(g,x,84,4.1,'#9dff94',m.work)
  if(scanning)curve(g,[[x,86],[x+15,196],[x-14,196]],down(g,86,110,['#6effefcc','#b3ffee06']))
  if(o.level===3){
   for(const dx of [-10,10])line(g,x+dx,93,x+dx,194,'#59d7bf69',1.25)
  }
 }
 // Flexible wiring loop changes its arc only when the roller is tracking.
 const sY=mix(58,DECK-q.h*(1-label),strokeAt(u,.025,.079,.527,.594))
 curve(g,[[WRAP+19,54],[WRAP+width*.65,65,WRAP+width*.64,sY-18,WRAP+width*.5,sY]],null,'#314a427d',4)
}
function sleeve(g,m){
 const {pack:q,label,u}=m
 const contact=strokeAt(u,.025,.079,.527,.594)
 const y=mix(58,DECK-q.h*(1-label),contact)
 const a=q.w*.51
 for(const side of [-1,1]){
  const x=WRAP+side*(a+1+(1-contact)*3)
  box(g,x-5.3,y-11,10.6,22,3.8,across(g,x-5,10,copper),brown,1)
  stud(g,x,y,2.3)
 }
 if(contact>.02&&u<.548){
  g.save()
  // Release the front of the sleeve before the two guides rise. Their
  // return stroke must not sweep a second time over a finished label.
  g.globalAlpha=1-ease(u,.526,.545)
  const span=a*2+4
  rail(g,WRAP-span/2,y-5,span,10)
  box(g,WRAP-span/2+4,y-3,span-8,5.5,2,q.cap,'#20362e',.65)
  line(g,WRAP-span/2+6,y-1.6,WRAP+span/2-6,y-1.6,'#fafffe8d',1.5)
  beam(g,WRAP,y+2,span*.7,11,'#ffe78d8d')
  g.restore()
 }
}

// Pneumatic lines run behind the lifted product and bend with the carriage.
function serviceLoop(g,m){
 const {o,cartX:x}=m
 const anchor=816,cx=(anchor+x)*.5
 const belly=76-abs(anchor-x)*.117
 curve(g,[[anchor,23],[anchor,belly,cx,belly],[x,belly,x,26]],null,'#162e31',7.8)
 curve(g,[[anchor-1,22],[anchor-2,belly-1,cx,belly-1],[x-1,belly-1,x-1,26]],null,'#788e80',2.3)
 if(o.level>1){
  curve(g,[[anchor+10,25],[anchor+13,belly+7,cx,belly+7],[x+13,belly+7,x+12,22]],null,'#974e18',4)
  curve(g,[[anchor+10,25],[anchor+12,belly+6,cx,belly+6],[x+11,belly+6,x+11,22]],null,'#fcce67',1.5)
 }
}
// The jaws enclose the neck or sides at the same coordinates as the package,
// clear the belt, then open inside the case.
function transfer(g,m){
 const {pack:q,style:s,cartX:x,reach,grip,lift,u}=m
 const top=DECK-q.h
 const y=mix(54,top-31*lift+m.insert*ease(u,.478,.592),reach)
 const gap=q.bottle?q.rim:q.w*.474
 const span=gap+2+(1-grip)*10
 const pad=q.bottle?q.lid*.6:q.lid+6
 rod(g,x,23,13,max(7,y-26))
 for(const side of [-1,1]){
  rod(g,x+side*13,23,4.8,max(8,y-32))
 }
 rail(g,x-23,y-15,46,9,copper)
 box(g,x-12,y-8,24,9,3,across(g,x-12,24,coal),joint,1)
 for(const side of [-1,1]){
  const edge=x+side*span
  const y1=y-13,y2=y+pad
  const link=[[x+side*14,y1],[edge,y1+8],[edge,y2+1]]
  curve(g,link,null,'#23392e',7.2)
  curve(g,link,null,'#d6e1d3',4.6)
  curve(g,link,null,'#73867b',1.35)
  box(g,edge-4,y2-6.5,8,13,2.3,s.ink,joint,1.3)
  stud(g,edge,y2,2.1)
  stud(g,x+side*14,y1,2.6)
 }
 // Carriage rolls along the twin rail.
 for(const side of [-1,1]){
  const a=x+side*22
  disk(g,a,11,8,across(g,a-8,16,steel),joint,1.4)
  line(g,a,11,a+5*cos(x/8),11+5*sin(x/8),brown,1.6)
 }
 enamel(g,x-28,13,56,25,6,s)
 box(g,x-16,18,32,15,4,across(g,x-16,32,steel),joint,1)
 for(const offset of [-7,0,7])box(g,x+offset-1.5,20,3,11,1.5,s.dark)
 for(const side of [-1,1])stud(g,x+side*22,25,2.4)
 lamp(g,x,36,3.3,grip>.5?'#c4ff6d':'#ffc340',m.work)
}
function roller(g,x,y,r,angle,gold=false){
 disk(g,x,y,r,down(g,y-r,r*2,gold?copper:steel),joint,1.3)
 disk(g,x,y,r*.72,'#24494a')
 g.save();g.translate(x,y);g.rotate(angle)
 for(let i=0;i<3;i++){
  line(g,0,0,0,r*.64,gold?'#edb94f':'#c1d7cc',2.3)
  g.rotate(TAU/3)
 }
 g.restore()
 stud(g,x,y,r*.36)
}
function belt(g,m){
 const {shift,index,out}=m
 g.save();g.beginPath();g.rect(0,202,691,42);g.clip()
 for(let i=-1;i<27;i++){
  const x=(i+index*5%1)*PITCH/5
  curve(g,[[x-4,219],[x+19,219],[x+27,237],[x+3,237]],
   down(g,219,18,['#536963','#8a9385','#b4b9a7','#626f65']),'#203938',1)
  line(g,x+1,223,x+19,223,'#ebecd1ad',1.2)
 }
 for(let j=-1;j<6;j++){
  const x=-44+shift+j*PITCH
  oval(g,x,230,56,5.1,'#263c34b8')
  oval(g,x,229,54,4.3,across(g,x-54,108,steel),'#293f3c',1.2)
 }
 g.restore()
 rail(g,688,253,226,15,steel)
 for(let j=0;j<10;j++)roller(g,703+j*22,274,10.1,out*TAU*3,j%4===1)
}
function panel(g,m){
 const {o,style:s,index,work}=m
 box(g,-7,236,699,27,6,down(g,236,27,['#8b9687','#d6d7bc','#364845']),joint,1.3)
 box(g,-8,240,695,20,4,'#1e3834')
 for(let i=0;i<26;i++)roller(g,7+i*PITCH/5,249,10.75,index*TAU*2,i%5===3)
 rail(g,-5,257,695,10)
 box(g,-8,262,703,30,5,down(g,262,30,[s.mid,s.face,s.face,s.dark]),s.dark,1.5)
 line(g,0,263,690,263,s.high,2.4)
 for(const x of [14,157,189,513,636,680]){
  stud(g,x,273,2.85)
  stud(g,x,284,2.25)
 }
 // A built-in inspection window and needle, with no overlaid text.
 box(g,212,266,283,21,7,down(g,266,21,o.level===2?steel:copper),brown,1.4)
 box(g,218,270,271,13,4,'#123535','#122321',1.5)
 const illuminated=m.elapsed*267
 if(illuminated>0){
  rect(g,220,272,illuminated,9,down(g,272,9,['#eaffcb','#74dc78','#2db080']))
  beam(g,220+illuminated,276.5,16,10,'#bcff9c94')
 }
 // Each translucent cover is physical scale glass. Only an actual batch
 // lights it up. Neither idle motion nor a demonstration advances this gauge.
 for(let j=0;j<18;j++){
  const x=220+267*j/18
  box(g,x,271,12.8,10,1.4,'#bbffe51c')
  line(g,x,272,x,281,'#233d32',1.4)
  line(g,x+1,272,x+11,272,'#ffffe278',1.1)
 }
 for(let i=0;i<3;i++){
  const x=58+i*26
  const on=work?i===0&&o.active||i===1&&o.preview:i===2
  lamp(g,x,277,6.4,['#84ff71','#7aeafb','#ffb92f'][i],on)
 }
 if(o.level>0){
  for(let j=0;j<o.level;j++){
   const x=531+j*15
   curve(g,[[x,271],[x+7,278],[x,285],[x+5,285],[x+13,278],[x+5,271]],
    o.level===3?'#ffdb74':'#d3f6be',s.dark,.8)
  }
 }
 gauge(g,601,275,21,o.quality/100,o.quality>=95)
 for(let j=0;j<3;j++){
  const x=646+j*9
  box(g,x,270,4,15,2,s.dark,'#c1d0977c',.8)
 }
 // The edge guard hides the return of the case feeder under the first belt.
 rod(g,693,210,12,82)
 rail(g,683,209,20,9,copper)
 rail(g,683,254,21,11,copper)
}
function caseBack(g,m,img,x){
 const q=m.pack
 shadow(g,x,263,104,13)
 box(g,x-80,188,160,64,4,down(g,188,64,['#efc377','#96602f','#754628']),brown,1.7)
 line(g,x-76,191,x+76,191,'#ffdfa0',2.5)
 curve(g,[[x-78,189],[x-89,205],[x-89,258],[x-74,249]],'#a5682e',brown)
 curve(g,[[x+78,189],[x+89,205],[x+89,258],[x+74,249]],'#8d4e20',brown)
 const n=q.w<70?3:2,k=q.w<70 ? .79 : .694
 const shelf=213+m.insert
 for(let j=0;j<n;j++){
  const a=x+(j-(n-1)/2)*(n===3?48:72)
  product(g,m,img,a,shelf,k)
 }
 // The rear row is deeper inside the carton.
 box(g,x-76,162,152,77,8,down(g,162,77,['#582b1200','#542e103b','#5125116e']))
}
function caseFront(g,m,x){
 const {style:s,pack:q,o}=m,wood=o.level===0
 const shade=wood?['#ffdc8d','#e5a452','#c67e34','#a45c27']:['#ffe29a','#f5c475','#e5ab58','#ce8a39']
 box(g,x-89,212,178,50,4,down(g,212,50,shade),brown,1.8)
 for(let i=0;i<4;i++){
  const y=212+i*11
  line(g,x-86,y,x+86,y,'#99571a1f',1.4)
  if(wood){
   curve(g,[[x-81,y],[x-33,y-4,x+11,y+4,x+81,y-1]],null,'#9b592b65',1.1)
   line(g,x-87,y+1.5,x+87,y+1.5,'#ffe8988a',.8)
  }
 }
 box(g,x-91,209,182,9,2.5,down(g,209,9,['#ffeab7','#ffdb81','#b87029']),brown,1.3)
 if(!wood){
  rect(g,x-87,227,174,18,q.cap)
  line(g,x-87,230,x+87,230,'#fffcd9b2',1.6)
  line(g,x-87,242,x+87,242,'#fffcd980',1.1)
 }else{
  box(g,x-87,228,174,5,1.5,'#85451f')
  line(g,x-84,235,x+84,235,'#ffe99f',1.2)
 }
 for(const side of [-1,1]){
  const a=x+side*74
  box(g,a-6,208,12,55,2,across(g,a-6,12,wood?brass:[s.dark,s.mid,s.ink,s.dark]),brown,1.3)
  for(const y of [214,253])stud(g,a,y,2.4)
 }
 for(const side of [-1,1]){
  box(g,x+42*side-15,220,30,8,4,'#733f1b','#ffe9a4',1.2)
  box(g,x+42*side-14,221,28,4,2,'#452f20')
 }
 const prize=o.quality>=95
 disk(g,x,239,17,down(g,222,34,prize?copper:steel),brown,1.2)
 disk(g,x,239,13.8,prize?'#ffe598':'#fff7d6',q.cap,1.8)
 badge(g,q,x,239,.98)
 if(prize)spark(g,x+11,226,1+pow(.5+.5*cos(m.t*4),5)*6)
}
function cases(g,m,img,front){
 g.save();g.beginPath();g.rect(698,0,202,285);g.clip()
 for(const x of [DROP+193*m.out,DROP+193*(m.out-1)]){
  if(x<600||x>994)continue
  if(front)caseFront(g,m,x)
  else caseBack(g,m,img,x)
 }
 g.restore()
}

function atmosphere(g,m){
 const {t,work,finished}=m
 // Reflected daylight, kept out of the area where the sleeve is being read.
 beam(g,303,4,281,111,'#fffab529')
 beam(g,795,4,196,108,'#ffefa423')
 for(let i=0;i<22;i++){
  const x=(i*79.47+t*.8)%921,y=(i*157.2+sin(t*.7+i*17)*8+t*3)%148
  disk(g,x,y,.7+i%3*.3,'rgba(255,253,201,'+(.28+.24*sin(i+t*1.8))+')')
 }
 for(const [x,y,delay] of [[84,14,0],[24,72,1.4],[497,8,2.7],[794,26,4.6],[130,258,2.8],[574,264,5.6]]){
  spark(g,x,y,7*pow(max(0,cos(1.2*t+delay)),24))
 }
 if(work&&!finished&&m.label>.95)spark(g,WRAP+m.shift+m.pack.w*.25,DECK-m.pack.h+16,5*pow(max(0,sin(PI*ramp(m.u,.48,.795))),3))
 rect(g,0,280,900,20,down(g,280,20,['#31180000','#46260438']))
}
// A moving sky seen through the three glazed bays. Machines and
// milk remain fully lit in front of the windows.
function weatherOutside(g,m){
 const {weather:w}=m.o
 if(!w)return
 const night=clamp(w.night||0),shower=clamp((w.rain||0)*(.85+.25*sin(.56*m.t)))
 const snow=w.snow||0,intensity=clamp(night+.47*shower+.31*snow+.25*(w.fog||0))
 if(!intensity&&w.season<2)return
 g.save()
 g.beginPath()
 for(const x of [144,403,662]){
  for(let i=0;i<5;i++){
   const a=x+i*36
   for(const [y,h] of [[0,26],[32,36],[73,34]])g.rect(a,y,31,h)
  }
 }
 g.clip()
 if(w.season===3)rect(g,0,0,900,112,'#d7eeffba')
 if(w.season===2)rect(g,0,0,900,112,'#df7c2045')
 rect(g,0,0,900,112,'rgba(27,52,99,'+intensity*.84+')')
 for(let i=0;i<168*(snow+shower);i++){
  const x=(i*211+m.t*(snow?6:41))%890,y=(i*31+m.t*(snow?26:181)*(1+i%4*.13))%132-11
  if(snow)disk(g,x+5*cos(m.t+i),y,1+i%3*.52,'#f6faffed')
  else line(g,x,y,x+3,y+11,'#d2f2ffde',1.3)
 }
 g.restore()
 if(intensity>.27)for(const x of [176,433,756]){
  const glow=g.createRadialGradient(x,48,2,x,48,66)
  glow.addColorStop(0,'rgba(255,251,182,'+intensity*.89+')');glow.addColorStop(1,'#ffaf3500')
  disk(g,x,48,66,glow)
 }
}
function paint(g,m,images={},background=null){
 const {pack:q,shift,label,close}=m
 const img=images.pack
 g.save()
 g.beginPath();g.rect(0,0,WIDTH,HEIGHT);g.clip()
 g.lineCap='round';g.lineJoin='round';g.imageSmoothingEnabled=true
 if(background){
  // The cache has identical backing dimensions. A pixel copy prevents
  // expensive bicubic resampling of the whole room on each frame.
  g.save();g.setTransform(1,0,0,1,0,0)
  g.imageSmoothingEnabled=false;g.drawImage(background,0,0);g.restore()
 }else base(g,m,images.creamery)
 if('imageSmoothingQuality' in g)g.imageSmoothingQuality='high'
 weatherOutside(g,m)
 tank(g,m)
 wrappingRig(g,m)
 serviceLoop(g,m)
 belt(g,m)
 cases(g,m,img,false)
 if(q.w>88&&shift>119)clearPack(g,m,FILL-PITCH*3+shift,0)
 clearPack(g,m,FILL-PITCH*2+shift,0)
 clearPack(g,m,FILL-PITCH+shift,0)
 clearPack(g,m,FILL+shift,m.portion,!shift)
 dispenser(g,m)
 clearPack(g,m,SEAL+shift,1)
 if(close===1)closure(g,q,SEAL+shift,DECK-q.h)
 sealer(g,m)
 if(label<1){
  g.save()
  if(label>.001){
   g.beginPath()
   g.rect(WRAP-PITCH*.5,DECK-q.h*(1-label)-1,PITCH,q.h+14)
   g.clip()
  }
  clearPack(g,m,WRAP+shift,1)
  closure(g,q,WRAP+shift,DECK-q.h)
  g.restore()
 }
 product(g,m,img,WRAP+shift,DECK,1,label)
 sleeve(g,m)
 product(g,m,img,m.cargoX,m.cargoY)
 transfer(g,m)
 cases(g,m,img,true)
 panel(g,m)
 atmosphere(g,m)
 g.restore()
}

const pictures=new Map()
let scene=null
function requestPicture(id,ImageClass){
 if(!ImageClass||pictures.has(id))return
 const image=new ImageClass()
 const entry={image,ready:false}
 pictures.set(id,entry)
 image.decoding='async'
 image.onload=()=>{
  image.onload=image.onerror=null
  entry.ready=true
  scene?.loaded(id)
 }
 image.onerror=()=>{
  image.onload=image.onerror=null
  pictures.delete(id)
 }
 image.src=typeof asset==='function'?asset(id):globalThis.window?.asset?.(id)||'assets/'+id+'.webp'
}
function readPicture(id){
 const entry=pictures.get(id)
 return entry?.ready?entry.image:null
}
function destroy(){scene?.stop()}
function update(options){scene?.change(settings(options))}
function mount(host,options={}){
 destroy()
 if(!host)return
 const doc=host.ownerDocument||document
 const win=doc.defaultView||window
 const canvas=doc.createElement('canvas')
 const g=canvas.getContext?.('2d',{alpha:false})
 if(!g?.setTransform)return
 canvas.style.cssText='width:100%;height:auto;display:block;aspect-ratio:3/1;pointer-events:none'
 canvas.setAttribute('role','img')
 host.replaceChildren(canvas)
 const ImageClass=win.Image||globalThis.Image
 const floor=doc.createElement('canvas')
 const paper=floor!==canvas&&floor.getContext?.('2d',{alpha:false})
 const cacheable=Boolean(paper?.setTransform)
 let o=settings(options),shown=o.progress,remaining=0,time=0,live=true
 let staticDirty=true,sizeDirty=true,onscreen=true,frameId=null,last=null
 let resizer,observer
 const paused=()=>doc.hidden||!onscreen
 function request(){
  requestPicture('creamery',ImageClass)
  requestPicture('p'+o.p,ImageClass)
 }
 function describe(){
  const message=o.active?'Фасовка и упаковка. Выполнено '+round(100*o.progress)+'%':
   o.preview?'Предпросмотр розлива и упаковки':'Фасовочная линия ждет следующую партию'
  canvas.setAttribute('aria-label',message)
 }
 function loaded(id){
  if(id==='creamery')staticDirty=true
  if(id==='creamery'||id==='p'+o.p)draw()
 }
 function draw(){
  if(!live||paused())return
  if(canvas.isConnected===false){stop();return}
  if(sizeDirty){
   sizeDirty=false
   const px=clamp((host.clientWidth||canvas.clientWidth||600)*max(1.5,win.devicePixelRatio||1),900,2400)
   const width=ceil(px/3)*3
   if(canvas.width!==width||canvas.height!==width/3){
    canvas.width=width
    canvas.height=width/3
    if(cacheable){floor.width=width;floor.height=width/3}
    staticDirty=true
   }
  }
  const m=pose(o,time,shown),k=canvas.width/WIDTH
  if(cacheable&&staticDirty){
   paper.setTransform(k,0,0,k,0,0);paper.lineCap='round';paper.lineJoin='round'
   base(paper,m,readPicture('creamery'))
   staticDirty=false
  }
  g.setTransform(k,0,0,k,0,0)
  paint(g,m,{pack:readPicture('p'+o.p),creamery:readPicture('creamery')},cacheable?floor:null)
 }
 function cancel(){
  if(frameId!==null)win.cancelAnimationFrame(frameId)
  frameId=null;last=null
 }
 function schedule(){
  if(live&&!paused()&&!o.reduce&&frameId===null&&win.requestAnimationFrame)frameId=win.requestAnimationFrame(frame)
 }
 function frame(ms){
  frameId=null
  if(!live||paused()||o.reduce)return
  const gap=last===null?0:max(0,ms-last)
  const interval=o.preview||o.active&&o.progress<1?32:64
  if(last===null||gap>=interval){
   last=ms
   const dt=min(.16,gap/1000)
   time+=dt
   if(remaining>0){
    shown=mix(shown,o.progress,min(1,dt/remaining))
    remaining=max(0,remaining-dt)
   }
   draw()
  }
  schedule()
 }
 function visible(){
  if(!live)return
  cancel()
  if(!paused()){
   shown=o.progress;remaining=0
   draw();schedule()
  }
 }
 function resize(){
  sizeDirty=true
  draw()
 }
 function change(next){
  if(!live)return
  const same=o.p===next.p&&o.qty===next.qty&&o.active===next.active&&o.preview===next.preview
  const delta=next.progress-o.progress
  if(same&&!delta&&o.level===next.level&&o.quality===next.quality&&o.reduce===next.reduce)return
  if(!same||next.reduce||!next.active||delta<0||delta>.32||next.progress===1||paused()||!win.requestAnimationFrame){
   shown=next.progress;remaining=0
  }else if(delta>0){
   // Clock ticks are discrete. Interpolate *towards* the last received
   // reading without predicting production beyond it or adding a timer.
   remaining=.4
  }
  if(!same&&(!o.preview||!next.preview||o.p!==next.p))time=0
  if(o.level!==next.level)staticDirty=true
  const switched=o.p!==next.p
  o=next
  if(o.reduce)cancel()
  if(switched)request()
  describe();draw();schedule()
 }
 function stop(){
  if(!live)return
  live=false;cancel()
  doc.removeEventListener?.('visibilitychange',visible)
  win.removeEventListener?.('resize',resize)
  resizer?.disconnect();observer?.disconnect()
  canvas.remove()
  floor.width=0;floor.height=0
  if(scene?.stop===stop)scene=null
 }
 scene={stop,loaded,change}
 doc.addEventListener?.('visibilitychange',visible)
 win.addEventListener?.('resize',resize)
 if(win.ResizeObserver){resizer=new win.ResizeObserver(resize);resizer.observe(host)}
 if(win.IntersectionObserver){
  observer=new win.IntersectionObserver(entries=>{
   const latest=entries[entries.length-1]
   if(latest&&onscreen!==latest.isIntersecting){onscreen=latest.isIntersecting;visible()}
  })
  observer.observe(canvas)
 }
 request();describe();draw();schedule()
}
const api={mount,update,destroy}
if(typeof module!=='undefined'&&module.exports)module.exports={...api,settings,pose,packs,paint,base}
return api
})()
