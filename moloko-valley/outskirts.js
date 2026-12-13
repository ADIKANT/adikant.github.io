// Seasonal countryside beyond the farm. Everything is in map units. The painter
// has no timers, game actions, save data or access to the simulation's random stream.
const Outskirts=(()=>{
'use strict'
const {abs,ceil,cos,floor,hypot,max,min,PI,round,sin,sqrt}=Math
const TAU=PI*2,W=1585,H=992,cell=304,bleed=5
const clamp=x=>max(0,min(1,x)),mix=(a,b,f)=>a+(b-a)*f
const mod=(n,d)=>((n%d)+d)%d
const cache=new Map(),brushes=new Map()
let generation=0,footprint=0,lastSeason=-1
const palettes=[
 {sky:['#3e98d7','#83cef1','#fff1bd'],mount:['#70acd2','#bfdadd','#fff1b6'],hill:['#69a965','#bed679','#e1e98f'],
  grass:['#6f9d14','#9abd23','#bdd93d','#658927'],hedge:['#203f25','#699216','#a1c631','#dee953'],
  orchard:['#733853','#cf627b','#ffacbb','#fff2ee'],field:['#b0c843','#8fac2c','#ddec73'],distance:'#569459'},
 {sky:['#2884d7','#72cafa','#fff6ce'],mount:['#5f9ed1','#b3d6db','#f7eabd'],hill:['#5b9f55','#c3d35b','#eadb61'],
  grass:['#6b960c','#98b819','#c2d838','#628417'],hedge:['#244221','#527c0e','#91b927','#e1e84e'],
  orchard:['#20471d','#679c15','#a8c934','#e3ee68'],field:['#fbb43b','#ffe178','#e8d23b'],distance:'#4d8a58'},
 {sky:['#538ebe','#9ccfe9','#fff1bb'],mount:['#879dc1','#d1c9b2','#ffe4aa'],hill:['#989555','#d3ad46','#f3cd62'],
  grass:['#8e9522','#a8b12a','#d8c63f','#78852c'],hedge:['#6f340f','#bc6310','#f3a019','#ffe65a'],
  orchard:['#652217','#b3341a','#f35a18','#ffa929'],field:['#dd8727','#ffbf3d','#f5de75'],distance:'#8e813e'},
 {sky:['#5e99d1','#b6def6','#fff5df'],mount:['#80a3c8','#d9e8f0','#fffaf2'],hill:['#87b4d6','#c3d7e8','#eaf6ff'],
  grass:['#a5c1e5','#dbe9fb','#f9faff','#86a8cb'],hedge:['#335377','#8eb4db','#d3e6ff','#fffefb'],
  orchard:['#486d8d','#99b5d8','#dae8fa','#fffdfa'],field:['#d3dacd','#ffedc5','#f4f8ff'],distance:'#7197b0'}
]
// Fixed coordinates yield the same blades, reflections and branches in adjacent tiles.
function noise(i,j=0){
 let n=Math.imul(i,0x2c1b3c6d)^Math.imul(j,0x297a2d39)^0x78402f85
 n=Math.imul(n^(n>>>15),0x2c1b3c6d)
 n=Math.imul(n^(n>>>12),0x297a2d39)
 return ((n^(n>>>15))>>>0)/4294967296
}
function blend(a,b,f){
 const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16),p=clamp(f)
 const q=i=>round(mix((x>>>i)&255,(y>>>i)&255,p))
 return 'rgb('+q(16)+','+q(8)+','+q(0)+')'
}
function shade(p,colors){
 for(let i=0;i<colors.length;i++)p.addColorStop(i/(colors.length-1),colors[i])
 return p
}
const grad=(g,x,y,u,v,...c)=>shade(g.createLinearGradient(x,y,u,v),c)
const band=(g,y,h,...c)=>grad(g,0,y,0,y+h,...c)
function rect(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
function dot(g,c,x,y,w,h=w,a=0){
 g.beginPath();g.ellipse(x,y,w,h,a,0,TAU);g.fillStyle=c;g.fill()
}
function wash(g,x,y,w,h,...c){
 g.save();g.translate(x,y);g.scale(w,h)
 dot(g,shade(g.createRadialGradient(0,0,0,0,0,1),c),0,0,1)
 g.restore()
}
function path(g,f,...p){
 g.beginPath();g.moveTo(p[0],p[1])
 for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
 g.closePath()
 if(f){g.fillStyle=f;g.fill()}
}
function line(g,c,w,...p){
 g.beginPath();g.moveTo(p[0],p[1])
 for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
 g.strokeStyle=c;g.lineWidth=w;g.stroke()
}
function stroke(g,c,w){g.strokeStyle=c;g.lineWidth=w;g.stroke()}
function fill(g,c){g.fillStyle=c;g.fill()}
function bounds(g,e){
 if(Number.isFinite(e.bounds?.left)&&Number.isFinite(e.bounds?.top)&&
  Number.isFinite(e.bounds?.right)&&Number.isFinite(e.bounds?.bottom))return e.bounds
 const m=g.getTransform?.()
 if(!m?.a||!m.d||!g.canvas?.width)return {left:-260,top:-400,right:1845,bottom:1200}
 return {left:-m.e/m.a,top:-m.f/m.d,right:(g.canvas.width-m.e)/m.a,bottom:(g.canvas.height-m.f)/m.d}
}
function touches(b,x,y,w,h){return x<b.right&&y<b.bottom&&x+w>b.left&&y+h>b.top}
function release(a){
 if(!a)return
 footprint-=a.c.width*a.c.height
 a.c.width=a.c.height=1
}
function clear(){
 for(const m of [cache,brushes]){
  for(const a of m.values())release(a)
  m.clear()
 }
 lastSeason=-1;footprint=0
}
function surface(w,h){
 const c=typeof document!=='undefined'&&document.createElement?document.createElement('canvas'):
  typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):null
 if(!c?.getContext)return
 c.width=w;c.height=h
 const g=c.getContext('2d')
 if(!g||!g.setTransform)return
 g.lineJoin=g.lineCap='round'
 footprint+=w*h
 return {c,g,seen:generation}
}
function brush(g,key,w,h,z,draw){
 let b=brushes.get(key)
 if(b&&b.c.width<w*z*.94){release(b);brushes.delete(key);b=null}
 if(!b){
  b=surface(ceil(w*z),ceil(h*z))
  if(!b)return draw(g)
  b.g.setTransform(b.c.width/w,0,0,b.c.height/h,0,0)
  draw(b.g)
  brushes.set(key,b)
 }
 b.seen=generation
 g.drawImage(b.c,0,0,w,h)
}
function retire(){
 const mobile=typeof window!=='undefined'&&window.innerWidth<720
 const budget=mobile?5150000:8200000
 if(footprint<budget)return
 for(const m of [cache,brushes])for(const [id,a] of m){
  if(a.seen===generation||m===brushes&&a.seen>=generation-1)continue
  release(a);m.delete(id)
  if(footprint<=budget)return
 }
}
// Clouds are mobile stamps, assembled from lit shoulders, shadowed valleys and
// shallow wisps. Four distinct silhouettes plus a band of cirrus keep sky sparse.
function cumulus(g,shadeKey,index){
 const storm=shadeKey==='rain',late=shadeKey==='sunset',dark=shadeKey==='night'
 const cols=storm?['#e0eefa','#b9cfe6','#708eb0']:late?['#fffadb','#ffc9a7','#d9868a']:
  dark?['#91acca','#6880a4','#3c587d']:['#fffffe','#f1faff','#9dcdf1']
 const vapor=(x,y,w,h,c,bend)=>{
  g.beginPath();g.moveTo(x-w,y)
  g.bezierCurveTo(x-w*.2,y-bend-h,x+w*.3,y-h,x+w,y+h*.2)
  g.quadraticCurveTo(x-w*.32,y+bend+h,x-w,y)
  fill(g,c)
 }
 if(index===4){
  for(let i=0;i<16;i++){
   const x=130+75*noise(i,782),y=44+i*2,w=67+noise(i,352)*60
   vapor(x,y,w,1.2+4*noise(i,12),cols[0]+(i%2?'4a':'2b'),sin(i*.6)*3)
  }
  return
 }
 const shapes=[
  [[49,80,34,11],[105,74,49,22],[149,56,57,48],[201,61,43,35],[238,77,51,23],[302,82,34,14]],
  [[30,81,26,9],[91,78,53,16],[137,68,42,24],[218,53,59,42],[254,69,42,33],[302,76,41,20]],
  [[35,83,28,10],[77,75,36,21],[121,62,46,31],[161,69,50,27],[195,71,39,23],[268,80,64,12]],
  [[58,78,35,14],[105,63,40,36],[170,52,58,44],[216,60,42,37],[252,51,38,36],[284,76,46,21]]
 ]
 wash(g,173,88,170,21,cols[2]+'ba',cols[2]+'73',cols[2]+'00')
 const clouds=shapes[index]
 const lobe=(x,y,w,h,i,k)=>{
  const c=grad(g,x-w*.47,y-h,x-w*.17,y+h,cols[0],cols[1],cols[1]+(k?'e3':'ff'),cols[2]+(k?'00':'dd'))
  dot(g,c,x,y,w,h)
  const h2=grad(g,x-w*.5,y-h*.9,x,y+h*.31,cols[0]+'f6',cols[1]+'00')
  for(let j=0;j<9;j++){
   const a=PI*(1.04+j*.112)
   const X=x+w*cos(a)*.8,Y=y+h*sin(a)*.76,r=min(X-2,Y-1,356-X,w*(.17+.27*noise(i+index,j+64)))
   if(r>0)dot(g,h2,X,Y,r,r*.79)
  }
 }
 for(let i=0;i<clouds.length;i++)lobe(...clouds[i],i,false)
 for(let i=0;i<10;i++){
  const x=51+i*26+12*noise(i,12),y=77+10*noise(i,54),a=sin(PI*i/9)
  const w=(.41+a*.53)*(19+30*noise(i,index+27))
  lobe(x,y,w,w*(.33+noise(index,i)*.33),i+8,true)
 }
 wash(g,176,93,162,16,cols[2]+'bd',cols[2]+'63',cols[2]+'00')
 for(let i=0;i<8;i++){
  const x=119+noise(i,index+15)*127,y=91+i*2.55,w=33+noise(i,index+9)*61
  vapor(x,y,w,.76+noise(i,11),cols[1]+'ac',1.85)
 }
}
function sky(g,e,b,t){
 if(b.top>=0)return
 const c=e.c,p=palettes[c.season],hr=c.hour??12
 const set=c.sunset??[18,19.1,17,16][c.season]
 const dusk=clamp(1-abs(hr-set)/2.29),dawn=clamp((10.96-hr)/2.96)
 const glow=max(dusk,dawn*.71),dark=clamp(c.night||0)
 const storm=clamp((c.clouds||0)*.42+(c.rain||0)*.72+(c.snow||0)*.25)
 const showers=!!(c.rain||c.snow),density=showers?1:clamp(c.clouds||0)*.62
 const clear=p.sky,overcast=['#779abd','#b0c9dc','#e0e7ed']
 const red=['#7567af','#ffaf8d','#fff2ae'],night=['#15325d','#4167a1','#9fb9e0']
 g.save();g.beginPath();g.rect(b.left-2,b.top-2,b.right-b.left+4,2-b.top);g.clip()
 rect(g,band(g,-513,378,...clear.map((a,i)=>blend(a,overcast[i],storm))),b.left-2,b.top-2,b.right-b.left+4,3-b.top)
 if(b.top< -513){
  rect(g,band(g,-1270,757,'#1e408b7d','#1e408b00'),b.left-2,b.top-3,b.right-b.left+4,-510-b.top)
 }
 if(glow>0){
  g.globalAlpha=glow*(1-storm*.82)
  rect(g,band(g,-490,346,...red),b.left-2,b.top-2,b.right-b.left+4,3-b.top)
 }
 if(dark>0){
  g.globalAlpha=dark
  rect(g,band(g,-495,350,...night),b.left-2,b.top-2,b.right-b.left+4,3-b.top)
  g.globalAlpha=dark*(1-storm*.94)
  for(let i=floor(b.left/39);i<=ceil(b.right/39);i++)for(let j=floor(b.top/36);j<-5;j++){
   const u=noise(i,j),v=noise(j,i+67)
   const x=(i+.87*v)*39,y=(j+u)*36,w=.46+u*.69+.11*sin(t*1.9+i)
   dot(g,'#fbffff',x,y,w)
   if(u>.93){
    line(g,'#fff9c6b0',.65,x-w*3,y,x+w*3,y)
    line(g,'#fffcdeb7',.67,x,y-w*3,x,y+w*3)
   }
  }
 }
 // The sky is many kilometres behind the pasture. This small parallax
 // keeps the sun over the horizon when the camera is centred on the mill.
 const f=c.sunPath??clamp((hr-7.7)/max(1,set-7.7))
 const span=b.right-b.left,mid=(b.right+b.left)*.5
 const at=u=>mid+min(span,1880)*(u-.5)*.7+(W*.5-mid)*min(.08,span/18500)
 const x=at(f),hidden=max(0,(c.sunrise??7.7)-hr,hr-set)
 const y=-218-144*Math.pow(max(0,sin(PI*f)),.72)+min(165,hidden*101)
 const alpha=(1-dark)*(1-storm*.92)*max(0,1-hidden*.96)
 const radius=26+9*glow
 if(alpha>.006&&touches(b,x-400,y-280,800,590)){
  g.globalAlpha=alpha
  wash(g,x,y,336,227,'#fff790c9','#ffe18b63','#ffdc8100')
  g.save();g.translate(x,y);g.rotate(t*.024)
  for(let i=0;i<16;i++){
   g.rotate(PI*.125)
   const end=58+29*(1+cos(i*5.12+t*.29))
   g.globalAlpha=alpha*(.29+.08*sin(i+t*.52))
   const sheen=g.createLinearGradient(0,-radius,0,-end)
   sheen.addColorStop(0,'#fff5a5');sheen.addColorStop(1,'#fff5a500')
   g.beginPath();g.moveTo(-4,-radius*.88);g.lineTo(0,-end);g.lineTo(4,-radius*.88);g.closePath()
   g.fillStyle=sheen;g.fill()
  }
  g.restore()
  wash(g,x,y,85,85,'#fffedf','#ffe699bc','#fff68b00')
  dot(g,band(g,y-radius,radius*2,'#ffffff','#fff7c1','#ffce60'),x,y,radius)
  dot(g,band(g,y-radius,radius*2,'#ffffee','#fffcea','#fff1a9'),x,y-1,radius*.95)
 }
 if(dark>.1){
  g.globalAlpha=dark*(1-storm*.7)
  const mx=at(clamp((hr-set)/10+.16)),my=-242-17*(hr-set)
  wash(g,mx,my,87,87,'#fffbe7a9','#ddeffb58','#cee9ff00')
  dot(g,band(g,my-21,42,'#fffdfa','#e8f2ff','#a4c3e1'),mx,my,21)
  for(let i=0;i<9;i++)dot(g,'#7793b653',mx+13*cos(i*2.62),my+13*sin(i*3.7),1.25+noise(i)*2.22)
 }
 g.globalAlpha=1
 const variant=dark>.42?'night':showers||density>.56?'rain':glow>.42?'sunset':'day'
 for(let j=floor(b.top/109)-2;j<=min(-2,ceil(b.bottom/109)+1);j++){
  const high=j<-3,far=j===-2
  // Freight weather changes in slots. Rain intensity varies every frame,
  // so only cloud opacity responds to those pulses, never stamp positions.
  const speed=far?2.25:high?6.9:4.37
  const gap=(far?461:high?727:618)*(1-density*.36)
  const dx=(t+3.63*((c.wind||.5)-.5)*sin(t*.13+j))*speed+mod(j*391,641)+(high?87:0)
  for(let i=floor((b.left-dx)/gap)-2;i<=ceil((b.right-dx)/gap)+1;i++){
   const u=noise(i,j),v=noise(j,i+7),q=noise(i*291,j+62)
   if(j< -5&&q>.61+density*.3)continue
   const X=i*gap+dx+(q-.5)*gap*.51
   const Y=j*109+(far?-12:-29)+v*(far?44:72)
   const k=(far?.27:high?.76:.44)+(far?.51:.7)*u+.25*density
   if(!touches(b,X,Y,358*k,119*k))continue
   const wispy=!far&&density<.53&&q<.34
   const id=wispy?4:mod(i+j,4)
   const mirror=noise(i,j+63)>.54
   g.save();g.translate(mirror?X+358*k:X,Y)
   g.scale(mirror?-k:k,k*(.83+noise(i,j+56)*.21))
   const veil=showers?1:clamp(abs((X+160*k)-x)/(224*k))
   g.globalAlpha=(far?.44+v*.23+.14*storm:.65+v*.23+.08*storm)*max(.38,veil)
   brush(g,'cloud'+variant+id,358,119,1.5,a=>cumulus(a,variant,id))
   g.restore()
  }
 }
 g.restore()
}

// Long ridgelines are continuous functions of world x. Each tile includes a
// common margin so pasture furrows, tree rows and sloping light meet in the same place.
const peaks=x=>-210+19*sin(x*.0104+1)+8*sin(x*.025+1.8)-14*sin(x*.0041+.86)+3.2*cos(x*.059)+1.46*sin(x*.124)
const ridge=x=>-187+15*sin(x*.008)+7*sin(x*.027+1)-17*sin(x*.0044+.2)+2*cos(x*.059)
const farther=x=>-158+10*sin(x*.007+1.5)-11*sin(x*.012)+2.4*sin(x*.038)
const middle=x=>-128+12*sin(x*.012+3)+4*cos(x*.020)+1.3*sin(x*.044)
const near=x=>-81+17*sin(x*.009)+13*cos(x*.013)
const foreground=x=>-40+11*sin(x*.015)+6*cos(x*.031)
function outline(g,b,fn,end,step=4){
 const lo=floor((b.left-12)/step)*step,hi=ceil((b.right+12)/step)*step
 g.beginPath();g.moveTo(lo,end)
 for(let x=lo;x<=hi;x+=step)g.lineTo(x,fn(x))
 g.lineTo(hi,end);g.closePath()
}
// Recessive blue peaks, patches of snow in shaded valleys, then three ranks
// of woods. South-facing slopes take broad, warm washes, not hard outlines.
function mountains(g,b,p,winter){
 const {mount}=p
 const lo=b.left-8,wi=b.right-b.left+16
 outline(g,b,peaks,0,2)
 fill(g,band(g,-253,90,mount[0],mount[1],mount[1]))
 g.save();g.clip()
 const cap=x=>peaks(x)+max(0,(-201-peaks(x))*.41+sin(x*.041)*6+sin(x*.146)*2+cos(x*.373)*1.31+(winter?7:-7))
 outline(g,b,cap,-274,1.5)
 fill(g,band(g,-243,57,mount[2],winter?'#e6f4ff':'#fdf6ddba',mount[1]+'22'))
 for(let i=floor(b.left/36)-3;i<=ceil(b.right/36)+3;i++){
  const x=i*36+noise(i,1)*26,y=peaks(x),lit=peaks(x-8)>peaks(x+8)
  const w=19+noise(i,17)*52
  const col=lit?mount[2]:'#6080ad'
  wash(g,x,y+8,w,28,col+(lit?'a5':'53'),col+'00')
  for(let j=0;j<6;j++){
   const u=noise(i,j+27),v=noise(i+13,j)
   const X=x+(u-.5)*47,Y=peaks(X)+noise(i,j-13)*9
   const delta=lit?-1:1
   g.beginPath();g.moveTo(X,Y)
   g.bezierCurveTo(X+2*delta,Y+4,X+23*v*delta,Y+11,X+38*v*delta,Y+19+v*10)
   stroke(g,band(g,Y,24,col+'60',col+'00'),.48+u*1.72)
  }
 }
 rect(g,band(g,-221,39,'#fcfaff00','#fff7dc45','#e5f5ffb2'),lo,-221,wi,74)
 g.restore()
 outline(g,b,ridge,0,2)
 fill(g,band(g,-222,88,winter?'#668ebd':'#5795b6',mount[1],mount[1]))
 g.save();g.clip()
 for(let i=floor(b.left/84)-2;i<=ceil(b.right/84)+2;i++){
  const x=i*84+noise(i,44)*69,y=ridge(x)
  const pale=ridge(x-22)>ridge(x+22),col=pale?(winter?'#fffdeb':'#d6e2ab'):'#4e77a3'
  wash(g,x,y+5,86,33,col+'b4',col+'4e',col+'00')
 }
 for(let i=floor(b.left/3)-3;i<=ceil(b.right/3)+3;i++){
  const x=i*3,y=ridge(x)+noise(i,82)*11
  line(g,'#e4f6fc22',.56,x,y,x+noise(i,7)*18,y+.64)
 }
 g.restore()
 outline(g,b,farther,0)
 fill(g,band(g,-187,82,winter?'#6f9cc4':'#478895',winter?'#d2e4f5':'#a7cb98',mount[1]))
 for(let i=floor(b.left/2)-4;i<=ceil(b.right/2)+4;i++){
  const x=i*2,y=farther(x),r=.55+noise(i,90)*1.76
  const c=winter?'#7ba4c6':'#5e9693'
  dot(g,c,x,y+.45,r*1.3,r)
  if(noise(i,17)>.55)path(g,c,x-r*.56,y,x+.13,y-r*2.7,x+r*.56,y)
  if(noise(i,7)<.5)dot(g,winter?'#d5e9ff96':'#9ac690a6',x+.3,y-r*.51,r*.8,r*.38)
 }
}
// Hand-plotted, tapering parcels follow the roll of the hills. Neighbouring
// patches share both boundaries. The far and near slopes differ in direction.
function parcels(g,b,p,winter,close){
 const gap=close?152:106,base=close?near:middle,seed=close?7:45
 const at=(i,t)=>gap*(i+.29*(noise(i,seed)-.5)+t*(.08+.43*sin(i*.85+seed))+.082*cos(i+PI*1.12*t+seed))
 const edge=(i,k,t)=>{
  const x=mix(at(i,t),at(i+1,t),k)
  const y=base(x)-4+t*(close?125:94)+sin(x*.036+t*1.1)*t*4
  return [x,y]
 }
 const colors=winter?['#ebfaff','#d3e8fc','#82afd4','#fffaf2','#bedde8']:
  [p.hill[2],p.hill[1],p.hill[0],p.field[1],p.grass[2]]
 outline(g,b,base,10)
 fill(g,band(g,close?-109:-143,close?104:82,p.hill[0],p.hill[1],p.grass[2]))
 g.save();g.clip()
 const height=close?-111:-151
 for(let i=floor(b.left/gap)-2;i<ceil(b.right/gap)+2;i++){
  const type=floor(noise(i*3,seed)*5)
  const c=colors[type],k=close?13:18
  g.beginPath()
  for(let j=0;j<=12;j++)g.lineTo(...edge(i,0,j/12))
  for(let j=12;j>=0;j--)g.lineTo(...edge(i,1,j/12))
  for(let j=0;j<=k;j++)g.lineTo(...edge(i,1-j/k,0))
  g.closePath()
  fill(g,band(g,height,92,c+'d3',c+'a9',c+'33'))
  if(type!==1&&type!==4){
   for(let j=1;j<k;j++){
    g.beginPath()
    for(let h=0;h<=7;h++)g.lineTo(...edge(i,j/k,h/7))
    stroke(g,j%2?'#fffbd44e':'#45573023',close?1.43:.87)
   }
  }else{
   for(let j=0;j<6;j++){
    g.beginPath()
    for(let h=0;h<=12;h++)g.lineTo(...edge(i,h/12,.042+.061*j))
    stroke(g,j%2?'#fffbed30':'#4256301c',.87)
   }
  }
  for(let j=0;j<42;j++){
   const u=noise(i+seed,j+62),v=noise(i+12,j+43)
   const [x,y]=edge(i,u,v*.68)
   dot(g,j%5?'#fffdd542':'#665d2316',x,y,.54+u*3.07,.38+v*.34)
  }
  const [x,y]=edge(i,.36,.17)
  wash(g,x,y,97,32,'#fffadc65','#fffacc00')
  const nearWood=noise(i+41,seed)>.55
  if(!nearWood)continue
  for(let j=0;j<29;j++){
   const [x,y]=edge(i,.012+.019*sin(j*.7),j*.021)
   const h=(.38+noise(i,j+42)*.97)*(close?2.4:1.84)
   dot(g,p.distance,x,y,h*1.52,h)
   dot(g,winter?'#eff9ff':'#d5de84',x-h*.45,y-h*.73,h*.93,h*.42)
  }
 }
 g.restore()
}
function edgeWood(g,b,p,winter,close){
 const step=close?6:3,base=close?near:middle,seed=close?33:9
 for(let i=floor(b.left/step)-6;i<=ceil(b.right/step)+6;i++){
  const x=i*step+noise(i,seed)*step*.81,y=base(x)+.88
  const amp=.38+.61*cos(x*.037+seed)+.35*sin(x*.021+seed)
  const h=(close?14:7)*(.42+noise(i,seed+16)*1.19)*amp
  if(h<1.3)continue
  const col=p.distance,lit=winter?'#eaf7ff':close?p.grass[2]:p.hill[1]
  const tall=noise(i,77)>.79,w=tall?h*.21:h*.81
  dot(g,'#294f383d',x+w*.85,y,w*1.64,h*.21)
  if(tall){
   line(g,col,.72,x,y+1,x,y-h*.78)
   dot(g,col,x,y-h*.87,w,h*.75)
   dot(g,lit+'a8',x-w*.34,y-h,w*.48,h*.48)
  }else{
   dot(g,col,x,y-h*.19,w,h*.61)
   dot(g,col,x+w*.68,y-h*.62,w*.42,h*.42)
   dot(g,lit+'b6',x-w*.3,y-h*.53,w*.64,h*.28)
   dot(g,lit+'aa',x+w*.37,y-h*.76,w*.42,h*.22)
   if(close&&h>5.4){
    g.save();g.globalAlpha*=.54
    cluster(g,x-w*.14,y-h*.34,w*.72,p,winter,0)
    cluster(g,x+w*.67,y-h*.62,w*.44,p,winter,0)
    g.restore()
   }
  }
 }
}
function hills(g,b,p,winter){
 if(b.top>=30||b.bottom< -261)return
 g.save();g.beginPath();g.rect(b.left-8,-272,b.right-b.left+16,303.12);g.clip()
 if(b.top< -100)mountains(g,b,p,winter)
 if(b.top< -35){
  parcels(g,b,p,winter,false)
  edgeWood(g,b,p,winter,false)
 }
 parcels(g,b,p,winter,true)
 edgeWood(g,b,p,winter,true)
 outline(g,b,near,0)
 g.save();g.clip()
 // Sunlight on a meandering river and a field track curving towards the farm.
 if(touches(b,42,-127,706,137)){
  const water=band(g,-105,102,'#e2f4f4','#93d7e4','#53bcdb')
  g.beginPath();g.moveTo(102,4)
  g.bezierCurveTo(121,-37,572,-46,528,-63)
  g.bezierCurveTo(497,-75,376,-68,411,-84)
  g.bezierCurveTo(447,-101,651,-111,745,-106)
  g.bezierCurveTo(620,-108,463,-94,437,-84)
  g.bezierCurveTo(415,-75,580,-77,578,-61)
  g.bezierCurveTo(576,-34,233,-22,250,4)
  g.closePath();fill(g,water)
  stroke(g,'#fffde5d2',1.2)
  for(let i=0;i<17;i++){
   const x=321+noise(i,7)*147,y=-30-(x-300)*.094-noise(i,3)*8.4
   dot(g,'#fffefd9a',x,y,1+noise(i,1)*9,.58)
  }
 }
 if(touches(b,525,-125,450,144)){
  g.beginPath();g.moveTo(598,10);g.bezierCurveTo(568,-22,927,-50,814,-64)
  g.bezierCurveTo(760,-73,723,-85,946,-119)
  g.bezierCurveTo(758,-84,788,-74,843,-67)
  g.bezierCurveTo(963,-39,632,-17,643,10);g.closePath()
  fill(g,winter?'#e8f9ff':'#ffde9a')
 }
 g.restore()
 outline(g,b,foreground,32)
 fill(g,band(g,-55,68,p.grass[0],p.grass[2],p.grass[1]))
 g.save();g.clip()
 g.globalAlpha*=.46
 grassTexture(g,b,p,winter,-65,29)
 g.restore()
 g.restore()
}
function sward(g,p,winter){
 // This small watercolor underprint wraps at 336 by 264. The broader patches
 // of sun above it and individual trees are placed in unwrapped world space.
 for(let i=-1;i<=24;i++)for(let j=-1;j<=24;j++){
  const I=mod(i,24),J=mod(j,24)
  const x=(i+noise(J,I))*14,y=(j+noise(I,J))*11
  const tone=p.grass[noise(I,J+8)>.44?2:0]+'7a'
  dot(g,tone,x,y,8*noise(J,I-7)+2,1.14+noise(I,J)*2,-.12)
 }
 if(winter)return
 for(let j=0;j<2;j++){
  g.beginPath()
  for(let i=-1;i<=42;i++)for(let k=-1;k<=44;k++){
   const I=mod(i,42),K=mod(k,44)
   const d=noise(I,K),x=(i+d)*8,y=(k+noise(I+37,K))*6
   if((d<.5)!==!!j)continue
   const lean=sin(I*.89+K*.72)*2
   g.moveTo(x,y);g.lineTo(x-1.42+lean,y-3.3)
   g.moveTo(x,y);g.lineTo(x+1.13+lean,y-4*d)
  }
  stroke(g,j?'#51691261':'#f7f97792',.76)
 }
}
function grassTexture(g,b,p,winter,top,bottom){
 const z=max(1,min(3,ceil(g.getTransform?.()?.a||1)))
 g.save();g.beginPath();g.rect(b.left-1,top,b.right-b.left+2,bottom-top);g.clip()
 for(let i=floor(b.left/336);i<ceil(b.right/336);i++){
  for(let j=floor(top/264);j<ceil(bottom/264);j++){
   g.save();g.translate(i*336,j*264)
   brush(g,'grass'+z,336,264,z,a=>sward(a,p,winter))
   g.restore()
  }
 }
 g.restore()
}
function ground(g,b,p,winter){
 const w=b.right-b.left,y0=max(-2,b.top),y1=b.bottom
 if(y1<0)return
 rect(g,p.grass[1],b.left,y0,w,max(0,y1-y0))
 for(let i=floor(b.left/121)-1;i<=ceil(b.right/121);i++)for(let j=floor(y0/64)-1;j<=ceil(y1/64);j++){
  const u=noise(i,j),x=(i+.5*u)*121,y=(j+u)*64
  if(!touches(b,x-149,y-79,298,158)||x>187&&x<W-187&&y<H-93)continue
  const color=p.grass[noise(j,-i-3)>.42?2:0]
  wash(g,x,y,98+u*39,40+u*26,color+'c9',color+'6b',color+'00')
 }
 grassTexture(g,b,p,winter,y0,y1)
}

// Short, overlapping leaf strokes and translucent shadows form each crown. Only
// a handful of brush stamps are needed for the forest, even on a wide display.
function leaf(g,x,y,w,h,a,c,d){
 const X=cos(a)*w,Y=sin(a)*w,L=sin(a)*h,T=cos(a)*h
 g.beginPath();g.moveTo(x-X,y-Y)
 g.bezierCurveTo(x-X*.37-L,y-Y*.37+T,x+X*.42-L*1.25,y+Y*.42+1.25*T,x+X,y+Y)
 g.bezierCurveTo(x+X*.16+L,y+Y*.16-T,x-X*.44+L,y-Y*.44-T,x-X,y-Y)
 fill(g,c)
 if(d)line(g,d,max(.24,h*.13),x-X*.6,y-Y*.6,x+X*.61,y+Y*.61)
}
function daisy(g,x,y,r,c){
 for(let j=0;j<6;j++){
  const a=TAU*j/6
  dot(g,c,x+r*cos(a),y+r*sin(a),r*1.02,r*.59,a)
 }
 dot(g,'#c07515',x,y+.22,r*.83);dot(g,'#ffd34a',x-.15*r,y-.14*r,r*.68)
}
function clusterSketch(g,colors,kind,winter,variant){
 const [dark,mid,bright,hi]=colors,seed=kind*431+variant*151
 dot(g,band(g,9,35,bright,mid,dark),32,30,18,14)
 if(winter){
  for(let i=0;i<21;i++){
   const f=i*2.417,a=noise(i,8+variant)
   const x=31+sin(f)*17*sqrt(a),y=27.26+cos(f)*12*sqrt(a)
   dot(g,grad(g,x-2,y-4,x+5,y+5,'#fffdfa','#f6fdff','#cddffc','#89add0'),x,y,5+a*3,4+a*2,f*.21)
  }
  return
 }
 // Leaves are distributed over a dome, with a sunlit edge and a darker infold
 // near the stem. Each clump has a different phyllotaxis and a few stray tips.
 const n=63
 for(let i=n-1;i>=0;i--){
  const angle=i*2.39996+seed*1.3
  const k=sqrt((.5+i)/n),u=noise(i,seed)
  const x=32+cos(angle)*19.1*k+1.46*sin(i*5),y=28+sin(angle)*15.47*k+1.73*cos(i*8)
  const a=angle+noise(i+19,seed)*1.93-.96
  const L=3.94+2.61*u,w=(3.62+1.16*noise(i,seed+4))*(.87+.26*noise(i,seed+8))
  const d=y+x*.56+noise(i*9,seed)*23
  const edge=d>70?mid:d>48?bright:hi
  const top=d>70?dark:d>49?mid:bright
  const f=grad(g,x-L*.52,y-w,x+.34*L,y+w,edge,top,dark)
  leaf(g,x+.68,y+1.36,L*1.09,w*1.1,a,'#1e301381')
  leaf(g,x,y,L,w,a,f,d>58?'#e4e78c6d':'#ffffba84')
  if(u>.42)leaf(g,x-1.24,y-1.5,L*.62,w*.26,a,'#fffbb23d')
 }
 if(kind===2)for(let j=0;j<10;j++){
  const a=TAU*j/10+seed,z=sqrt(noise(j,seed+77))
  const x=31+cos(a)*z*20,y=27+sin(a)*z*16
  daisy(g,x,y,1.29+noise(j,seed)*1.19,j%3===0?'#fff8fa':'#ffd8e0')
 }
}
function cluster(g,x,y,r,p,winter,kind=0,shadow=false){
 const k=r/23
 const col=kind===0?p.hedge:kind===3?['#0c3d26','#37662b','#58992b','#bfd85a']:p.orchard
 const colors=shadow?[col[0],col[0],col[1],col[2]]:col
 const variant=mod(floor(x*21+y*31),3)
 const key='leaf'+kind+'.'+variant+(shadow?'s':'')
 g.save();g.translate(x,y);g.scale(k,k)
 g.rotate(.35*sin(x*9+y*13))
 g.translate(-32,-28)
 brush(g,key,64,57,3,a=>clusterSketch(a,colors,kind,winter,variant))
 g.restore()
}
function bark(g,seed){
 const trunk=grad(g,61,122,91,134,'#3c1c14','#996134','#edb467','#803d1d','#3a1c20')
 g.beginPath();g.moveTo(51,156)
 g.bezierCurveTo(69,150,75,134,66,114)
 g.quadraticCurveTo(60,101,44,91)
 g.lineTo(47,87);g.quadraticCurveTo(64,96,71,107)
 g.lineTo(77,87);g.lineTo(87,64);g.lineTo(95,75)
 g.bezierCurveTo(77,106,75,143,101,157)
 g.quadraticCurveTo(83,154,80,148)
 g.lineTo(82,159);g.quadraticCurveTo(76,156,74,151)
 g.lineTo(63,159);g.lineTo(67,152);g.closePath();fill(g,trunk)
 const branches=grad(g,48,75,83,114,'#392114','#87502e','#563220')
 for(const d of [-1,1]){
  g.beginPath();g.moveTo(77,120)
  g.quadraticCurveTo(79+18*d,101,77+32*d,95)
  g.quadraticCurveTo(77+45*d,89,77+42*d,75)
  stroke(g,branches,6.3)
  g.beginPath();g.moveTo(75,118)
  g.quadraticCurveTo(77+18*d,100,76+32*d,94)
  stroke(g,'#c08a4d',1.55)
 }
 for(let i=0;i<5;i++){
  const a=69+i*2.92,b=sin(seed+i)*4
  g.beginPath();g.moveTo(a,117+b)
  g.quadraticCurveTo(a+b,132,a+2.31*i-6,151)
  stroke(g,i%2?'#41221692':'#ffca8066',.87)
 }
 dot(g,'#482419a7',73,132,1.83,4,.18)
 dot(g,'#ffb7627a',72.84,133.24,.77,2)
 line(g,'#f9cb84',1.17,58,154,70,148,72,141)
}
function bare(g,x,y,a,len,depth,n,dir){
 const X=x+len*cos(a),Y=y+len*sin(a),w=.53+depth**1.64*.34
 const hx=mix(x,X,.52)+len*(noise(n,13)-.5)*.26,hy=mix(y,Y,.55)+len*(noise(n,9)-.5)*.22
 const twig=offset=>{
  g.beginPath();g.moveTo(x,y-offset);g.quadraticCurveTo(hx,hy-offset,X,Y-offset)
 }
 twig(0);stroke(g,'#513124',w)
 if(depth>0){
  twig(w*.18);stroke(g,'#ac693a',w*.51)
  twig(w*.54);stroke(g,'#acceef',w*.81)
  twig(w*.73);stroke(g,'#fcfbef',w*.48)
  const left=min(-.21,max(-PI+.21,a+dir*(.06+noise(n,87)*.39)))
  const right=min(-.09,max(-PI+.09,a-dir*(.38+noise(n,43)*.76)))
  bare(g,X,Y,left,len*(.49+noise(n,12)*.31),depth-1,n*2,-dir)
  bare(g,X,Y,right,len*(.39+noise(n,53)*.35),depth-1,n*2+1,dir)
  if(depth>1){
   dot(g,'#eaf6ff',hx,hy-w*.66,w*1.39,w*.44,a)
   if(n%3===0)bare(g,hx,hy,a-dir*.93,len*.32,depth-2,n*9+1,-dir)
  }
 }
}
function broad(g,p,winter,kind){
 if(winter){
  const trunk=grad(g,65,133,87,133,'#56331f','#9c663e','#efbb83','#7d4d32','#49291e')
  g.beginPath();g.moveTo(51,156)
  g.bezierCurveTo(69,150,75,133,67,113)
  g.quadraticCurveTo(71,105,82,110)
  g.bezierCurveTo(77,119,77,147,101,157)
  g.quadraticCurveTo(83,154,80,148)
  g.lineTo(82,159);g.quadraticCurveTo(76,156,74,151)
  g.lineTo(63,159);g.lineTo(67,152);g.closePath();fill(g,trunk)
  for(let i=0;i<5;i++){
   const X=69+i*2.81
   g.beginPath();g.moveTo(X,116)
   g.quadraticCurveTo(X+sin(i)*3,132,X+i*1.51-4,151)
   stroke(g,i%2?'#4f2f28a1':'#ffc6898a',.86)
  }
  dot(g,'#482419a7',73,132,1.83,4,.18)
  dot(g,'#ffb7627a',72.84,133.24,.77,2)
  const branches=[[70,114,-2.64,26,4,25],[73,111,-2.16,35,4,93],[78,119,-1.69,39,5,38],
   [78,111,-1.04,33,4,46],[80,113,-.68,35,4,107],[73,115,-1.38,23,4,71]]
  for(const [x,y,a,l,h,n] of branches)bare(g,x,y,a,l,h,n+kind*13,n%2?1:-1)
  for(let i=0;i<13;i++)dot(g,'#effaff',54+noise(6,i)*48,154+noise(i,4)*4,4,1.44)
  return
 }
 bark(g,kind)
 dot(g,kind===1?p.orchard[0]:p.hedge[0],76,64,46,36)
 const crowns=[
  [24,85,18],[44,95,20],[80,95,19],[122,89,24],[53,72,22],[104,72,20],
  [18,67,18],[36,74,22],[57,90,17],[93,92,21],[139,74,17],[112,79,22],
  [129,52,22],[107,45,27],[69,66,26],[53,49,20],[34,49,19],[86,39,21],
  [76,25,24],[106,29,17],[53,28,16],[79,47,16]
 ]
 for(let i=0;i<crowns.length;i++){
  const [x,y,r]=crowns[i]
  const dx=sin(i*3.42+kind)*4.42,dy=cos(i*6.15-kind)*4.13
  cluster(g,x+dx,y+dy,r,p,false,kind,i<6||i===11||i===13)
 }
}
function fir(g,p,winter,variety){
 const x=78,seed=variety*41
 const trunk=grad(g,72,0,84,0,'#3b2219','#7c4925','#b26c2c','#45251c')
 path(g,trunk,72,155,76,15,80,15,85,155,89,157,68,157)
 line(g,'#dd9146',1.1,76,111,77.4,153,72,156)
 for(let i=0;i<8;i++){
  const rank=1-i/8,w=(61+noise(i,63+seed)*6)*rank**.78
  const y=127.2-i*16.48,h=23.9+rank*12.9
  for(let j=0;j<3;j++)for(const d of [-1,1]){
   if(i===7&&j>1)continue
   const n=i*116+j*31+d+seed
   const span=w*(.93+.13*noise(n,11))*[1,.63,.31][j]
   const top=y-h+j*3.53
   const bottom=y-12.24+j*8.04+noise(n,62)*7.2
   const lift=2.8+noise(n,12)*5.62
   const point=t=>[x+span*t*d,top+(bottom-top)*(1-(1-t)**1.71)+lift*sin(PI*t)*.8]
   const [endX,endY]=point(1),r=4+rank*4
   const light=d===-1
   const shadow=grad(g,x,top,endX,endY+6,'#0a3730','#0d4732','#12513a')
   g.beginPath();g.moveTo(x,top)
   for(let a=1;a<=9;a++)g.lineTo(...point(a/9))
   g.quadraticCurveTo(endX-d*span*.21,endY+r*1.73,x+d*span*.43,endY+r*.82)
   g.quadraticCurveTo(x+d*span*.21,endY+r*.65,x,top+6);g.closePath()
   fill(g,shadow)
   const N=round(4+span*.123)
   for(let k=0;k<N;k++){
    const t=(k+.54)/N,u=noise(n,k),[X,Y]=point(t)
    const dx=d*(1.8+(5.3+u*2)*t)*(.55+rank*.45)
    const dy=(7+sin(PI*t)*5.2+u*2.9)*(1-.59*t)*(.6+rank*.46)
    const a=Math.atan2(dy,dx),len=hypot(dx,dy)
    const tint=light?u>.58?'#8ebd48':'#74ab41':u>.62?'#479c59':'#32874a'
    const tone=grad(g,X-d*1.31,Y-1.36,X+dx,Y+dy,tint,light?'#418336':'#22764c','#14553d')
    leaf(g,X+dx*.49,Y+dy*.48,len*.83,2.76+.71*u,a,tone)
    for(let k=0;k<4;k++){
     const f=.18+k*.21,lean=sin(k*4+n)*1.17
     const ux=X+dx*f,uy=Y+dy*f
     const col=light?(k%2?'#b3d860ac':'#5b9c52'):(k%2?'#81c56c98':'#40a075')
     line(g,col,.72,ux-d*1.1,uy-2,ux+d*(1.32+lean),uy+2.81+u)
    }
   }
   const hi=grad(g,x,top,endX,endY,light?'#2c7235':'#1f653f',light?'#87b64d':'#4aa866',light?'#c3e064':'#75b755')
   g.beginPath();g.moveTo(x,top)
   for(let a=1;a<=9;a++)g.lineTo(...point(a/9))
   stroke(g,hi,j===0?1.88:1.43)
   if(winter){
    for(let k=0;k<2;k++){
     g.beginPath();g.moveTo(x,top-k*1.6)
     for(let a=1;a<=8;a++){
      const [X,Y]=point(a/8);g.lineTo(X,Y-k*1.46)
     }
     stroke(g,k?'#f3fbff':'#8aadd0',k?2.89:4.31)
    }
    for(let i=0;i<N;i++){
     const t=(i+.18)/N,[X,Y]=point(t),u=noise(i,n)
     const a=.13+d*(1-t)*1.03
     dot(g,'#c7def3',X,Y-.45,1.61+u*2.4,1.83+.68*u,a)
     dot(g,'#fffef9',X,Y-1.97,1.72+u*2.07,1.51+u*.7,a)
    }
   }
  }
  for(let j=0;j<9;j++){
   const d=j%2?1:-1,k=noise(i*7+j,seed+93)
   const X=x+5*(k-.5),Y=y-11+1.77*j
   const f=grad(g,X-1.2,Y-3,X+.65,Y+4,winter?'#f4faff':'#88bc41',winter?'#cedbf3':'#4a8d2a','#185a35')
   leaf(g,X,Y,3.93+2.13*k,1.93,1.67+d*.66,f)
  }
 }
}
function tree(g,x,y,h,p,winter,type=0,variant=0){
 const k=h/154,flip=variant%2?-1:1
 wash(g,x+h*.13,y-1,h*.46,h*.126,winter?'#4e689d83':'#24310b9c',winter?'#81a1c141':'#2c45095f','#223e1500')
 g.save();g.translate(x,y);g.scale(k*flip,k)
 if(type===3)g.scale(.55,1)
 g.translate(-90,-176)
 const kind=type===1&&p===palettes[0]?2:type
 const key='crown'+kind+(type===4?mod(variant,2):'')
 const z=min(4,max(2.5,ceil(abs(g.getTransform?.()?.d||1))))
 brush(g,key,180,192,z,a=>{
  a.save();a.translate(12,21)
  if(type===4)fir(a,p,winter,mod(variant,2))
  else broad(a,p,winter,kind)
  for(let j=0;j<23;j++){
   const X=51+54*noise(j,kind),Y=152+noise(j,31)*7
   if(winter)dot(a,j%2?'#c3dbef':'#fff',X,Y,4.28,2.09)
   else{
    const w=1.43+noise(j,8)*4.11
    leaf(a,X,Y,w,1.25,1.61+.62*cos(j*4),j%3===1?p.grass[2]:j%2?'#487215':'#89a428')
   }
  }
  a.restore()
 })
 g.restore()
}
function boulder(g,x,y,r,winter,seed){
 const v=sin(seed*37),h=r*(.63+.17*v)
 wash(g,x+r*.21,y+h*.24,1.43*r,h,'#0a2b319f','#17332a00')
 const f=grad(g,x-r*.9,y-h,x+r*.77,y+h*.32,'#efe1c0','#bfaa9e','#686277','#493e4a')
 g.beginPath();g.moveTo(x-r,y)
 g.quadraticCurveTo(x-r*.91,y-.73*h,x-r*.46,y-.88*h)
 g.quadraticCurveTo(x-r*.21,y-h*1.16,x+r*.29,y-h)
 g.quadraticCurveTo(x+r*.83,y-.71*h,x+r,y+.08*h)
 g.quadraticCurveTo(x+r*.75,y+.43*h,x-r*.13,y+.33*h)
 g.lineTo(x-r*.72,y+.17*h);g.closePath();fill(g,f)
 g.save();g.clip()
 const top=grad(g,x-r*.39,y-h,x+r*.29,y-h*.13,'#ffecbd','#ceaaa0','#a27f71')
 path(g,top,x-r*1.18,y-.15*h,x-r*.71,y-.94*h,x+.42*r,y-1.2*h,x+.78*r,y-h*.38,x+r*.13,y-h*.55,x-r*.55,y-h*.21)
 path(g,'#472d3162',x-r,y,x-.56*r,y-.08*h,x-r*.24,y-.33*h,x+r*.28,y-h*.31,x+.8*r,y+.22*h,x-r*.23,y+.74*h)
 for(let j=0;j<13;j++){
  const X=x+r*(noise(j,seed)*1.86-.96),Y=y-h*noise(seed,j)*1.16
  dot(g,j%3?'#ffe8af7a':'#412e434e',X,Y,.32+r*noise(j,12)*.084,.46+r*.013,-.31)
 }
 line(g,'#f9e4c2aa',r*.047,x-r*.8,y-.38*h,x-r*.55,y-.31*h,x+r*.21,y-h*.56)
 line(g,'#8b614858',r*.057,x-r*.55,y-.31*h,x-r*.35,y-.63*h,x-.41*r,y-.91*h)
 g.restore()
 if(winter){
  dot(g,'#bfd5f5',x-.17*r,y-h*.77,r*.75,h*.46,-.11)
  dot(g,'#fff',x-.17*r,y-h*.95,r*.75,h*.43,-.07)
 }
}
function flowers(g,x,y,k,winter,f=0){
 g.save();g.translate(x,y);g.scale(k,k);g.translate(-25,-53)
 brush(g,'blossom'+f,50,62,2.5,a=>wildflowers(a,winter,f))
 g.restore()
}
function wildflowers(g,winter,f){
 g.save();g.translate(25,53)
 dot(g,'#23421055',2,0,14,3.4)
 for(let i=0;i<9;i++){
  const u=noise(i+9,f),a=1.96+1.11*sin(i*12.23+f)
  leaf(g,sin(i*2.43)*8,-3,4+u*4,1.87+u,a,winter?'#7b9c93':i%2?'#568319':'#a7c632',winter?'#dbeaff':'#e8f271')
 }
 for(let i=0;i<6;i++){
  const u=noise(i,f+1),v=sin(i*7.04)*11,X=-11+i*4.3+sin(i*5+f)*3,Y=-3-11*u
  if(winter){
   dot(g,'#cce8ff',X,Y+4,6,3)
   dot(g,'#fff',X-.37,Y+2,6.1,3)
  }else if(f===1){
   line(g,'#557924',1.05,X,0,X+v*.52,Y*2.64)
   for(let j=0;j<5;j++)dot(g,j<2?'#aa62cd':j<4?'#c584f3':'#ead2ff',X+v*.52+sin(j*7),Y*2.64-j*2,2.85-j*.37,1.81)
  }else{
   if((i+f)%5===1)continue
   line(g,'#557b1a',.8,X*.66,0,X,Y)
   daisy(g,X,Y,.87+u*1.43,f===2?'#ffcbd8':f===3?'#fff5b2':'#fffef3')
  }
 }
 g.restore()
}

// Cubic joins match the tyre line of inbound trucks, then taper towards the
// forest. The farther bend passes behind the trees in the foreground layer.
function hermite(y,span,a,b,u,v){
 const t=y/span
 return mix(a,b,t*t*(3-2*t))+span*t*(1-t)*((1-t)*u-t*v)
}
function entrance(y){
 if(y<H)return 603-1.12*(y-H)
 if(y<1040)return hermite(y-H,48,603,535,-1.12,-1.31)
 if(y<1140)return hermite(y-1040,100,535,450,-1.31,-.49)
 if(y<1232)return hermite(y-1140,92,450,412,-.49,-.51)
 if(y<1352)return hermite(y-1232,120,412,302,-.51,-1.19)
 const d=y-1352
 return 302-.52*d-124*(1-Math.exp(-.0054*d))
}
const shoulder=y=>95-14*clamp((y-H)/135)+10*clamp((y-1127)/174)-62*clamp((y-1299)/306)
function turn(x){
 const X=max(-246,x),d=min(0,x+246)
 return 314+.16*X-.00128*X*X+5*sin(X*.021)+(Math.exp(d*.00913)-1)*92+10*sin(d*.021)*clamp(-d/220)
}
function westRoad(g,b,winter,stone){
 const lo=floor((b.left-48)/4)*4,hi=min(40,ceil((b.right+48)/4)*4)
 g.beginPath();g.moveTo(lo,turn(lo))
 for(let x=lo+4;x<=hi;x+=4)g.lineTo(x,turn(x))
 for(const [color,w] of [[winter?'#e3edff':'#749416',51],['#b87842',43],['#e4a967',39],[stone&&winter?'#d4e5f7':'#efbf7c',30],[stone&&winter?'#eff7ff':'#f5ca8b',19]])stroke(g,color,w)
 for(const d of [-1,1]){
  g.beginPath();g.moveTo(lo,turn(lo)+d*7)
  for(let x=lo;x<=hi;x+=4)g.lineTo(x,turn(x)+d*7)
  stroke(g,'#8a563232',1.82)
 }
 for(let i=lo;i<hi;i++){
  const x=i+noise(i)*1.17
  dot(g,i%3?'#ffe39c91':'#5c31153a',x,turn(x)+15*(noise(i,13)*2-1),.5+noise(i,61)*1.34,.64,.33)
 }
}
function roadside(g,winter,side){
 for(let i=0;i<39;i++){
  const x=13+noise(i,side)*17+1.92*cos(i),y=5+noise(i,35)*21
  const r=1.43+noise(i,91)*4.76
  if(winter)dot(g,i%3?'#edfbff':'#d2e2f8',x,y,r,r*.49)
  else{
   const color=i%3===0?'#47720f':i%3===1?'#80a113':'#d6dc3a'
   leaf(g,x,y,r,1.52,1.2+sin(i*8)*.91,color,'#eef56974')
  }
 }
}
// The gate of the district orchard meets the edge of the farm at x=1173.
// Once a plot is marked out, a narrow gravel track replaces part of the beds.
function orchardX(y){
 if(y<1108)return hermite(y-992,116,1173,1245,.42,0)
 return hermite(y-1108,228,1245,1151,0,-.27)
}
function orchardPath(g,b,winter){
 const start=max(968,floor((b.top-20)/3)*3),end=min(1335,ceil((b.bottom+23)/3)*3)
 if(start>=end)return
 for(const [width,color] of [[38,winter?'#91acd6':'#7b6f2e'],[34,winter?'#bcd7f9':'#bb8e4e'],
    [30,winter?'#c8e0f4':'#d8a169'],[24,winter?'#e1f0fc':'#e5b87d'],[15,winter?'#e5f2ff':'#f3c788']]){
  g.beginPath()
  for(let y=start;y<=end;y+=3)g.lineTo(orchardX(y),y)
  stroke(g,color,width)
 }
 for(let y=start;y<=end;y++){
  const x=orchardX(y)
  for(let j=0;j<3;j++){
   const u=noise(j,y),v=noise(y,j)
   dot(g,winter?'#f7ffff8c':j===0?'#60321d4a':'#ffe8a581',x+(u-.5)*35,y+v,.43+v*2,.37+.82*u,-.24)
  }
  if(y%13===0)for(const d of [-1,1]){
   g.save();g.translate(x+d*15,y);g.scale(d*.68,.68);g.translate(-14,-15)
   brush(g,'shoulder'+d,40,36,2.5,a=>roadside(a,winter,d))
   g.restore()
  }
 }
}
function orchardRim(g,winter){
 for(let i=0;i<179;i++){
  const u=noise(i,8),x=16+i*2.29,y=21+sin(i*.21)*3.2+7*noise(i,38)
  if(x>125&&x<160)continue
  const w=4.31+u*4.46
  if(winter){
   dot(g,'#bed5f9',x,y,w*1.1,w*.67)
   dot(g,'#f6fcff',x-.77,y-2,w,w*.68)
  }else{
   for(let j=0;j<4;j++){
    const color=j===0?'#557916':j===2?'#8bb022':j===3?'#cade48':'#6b9315'
    leaf(g,x+sin(j)*2,y-j*1.18,w,1.81,.38+noise(i,j)*2.39,color,'#f9ee9085')
   }
   if(u>.82)daisy(g,x,y-3.71,w*.21,'#fffce2')
  }
 }
}
function roads(g,b,winter,s){
 if(b.left<42&&b.bottom>82&&b.top<370)westRoad(g,b,winter,s?.village?.levels?.[0]>0)
 if(touches(b,1112,H-38,194,425)&&(s?.village?.levels?.[1]||s?.village?.active?.id===1))orchardPath(g,b,winter)
 const lo=max(H-32,floor((b.top-45)/4)*4),hi=ceil((b.bottom+43)/4)*4
 if(lo>=hi||b.left>entrance(lo)+124||b.right<entrance(hi)-124)return
 const start=y=>.98*sin(y*.092)+.77*cos(y*.43)+.43*sin(y*.81)
 const winterGrade=winter?'#d89b5c':'#df9247'
 for(const [w,c] of [[7,winter?'#f4f9ff':'#738416'],[1,'#9e6129'],[-3,winterGrade],[-10,'#f4b56b'],[-21,'#ffc673']]){
  g.beginPath()
  for(let y=lo;y<=hi;y+=4)g.lineTo(entrance(y)-shoulder(y)-w+start(y),y)
  for(let y=hi;y>=lo;y-=4)g.lineTo(entrance(y)+shoulder(y)+w-start(y+31),y)
  g.closePath();fill(g,c)
 }
 for(const side of [-1,1]){
  for(const d of [0,-1,1]){
   g.beginPath()
   for(let y=lo;y<=hi;y+=4){
    const x=entrance(y)+side*shoulder(y)*.52+d*5.4+sin(y*.081+side)*1.8
    g.lineTo(x,y)
   }
   stroke(g,d===0?'#ac632125':d===1?'#ffeda34c':'#c8732429',d===0?8.25:2.1)
   if(!d)stroke(g,'#af692225',2.93)
  }
  for(let i=floor(lo/12);i<=ceil(hi/12);i++){
   const y=i*12,u=noise(i,side),x=entrance(y)+side*(shoulder(y)-11+u*13)
   if(!touches(b,x-33,y-27,64,68))continue
   g.save();g.translate(x,y);g.scale(side*(.85+.49*u),.81+noise(i,5)*.36);g.translate(-14,-15)
   brush(g,'shoulder'+side,40,36,2.5,a=>roadside(a,winter,side))
   g.restore()
  }
 }
 for(let y=lo;y<=hi;y++)for(let j=0;j<7;j++){
  const k=noise(y,j),x=entrance(y)+(noise(j,y)*2-1)*shoulder(y)
  if(x<b.left-4||x>b.right+4)continue
  const f=k<.45?'#96521c52':'#ffe4a66e'
  dot(g,f,x,y+noise(y,j+8),.46+k*2.18,.27+noise(y,j+2)*.61,-.48)
 }
}
// Leaf rosettes and furrows continue the vegetable patch through the east
// and south edges of the original painting. A darker root, a rolled ridge of
// soil and two tiers of pointed leaves keep the same silhouette at high zoom.
function rosette(g,winter,seed){
 wash(g,17,19,15,7,'#281602','#2b150bbb','#37190500')
 dot(g,'#241207a9',16,16,10,4.5)
 for(let level=0;level<2;level++){
  const n=level?8:10
  for(let j=0;j<n;j++){
   const a=TAU*j/n+seed*.83+level*.437
   const u=noise(seed+level*19,j),r=(level?9.03:12.18)*(.94+.17*u)
   const dx=r*cos(a),dy=r*sin(a)*.76+(level?-1:3.57)
   const X=16+dx,Y=12+dy
   const w=(level?2.38:3.17)*(.87+u*.22)
   const L=hypot(dx,dy)||1,px=-dy/L*w,py=dx/L*w
   const m=16+dx*.46,b=12+dy*.31-(level?1.21:1.48)
   const c=grad(g,m-px,b-py,m+px*.91,b+py*.91,
    level?'#5b9e10':'#143908',level?'#a6e428':'#459f0a',level?'#dcfe68':'#99d72a',level?'#75af08':'#1a670b')
   g.beginPath();g.moveTo(16,12)
   g.quadraticCurveTo(m-2.01*px,b-1.83*py,X,Y+1.37)
   g.quadraticCurveTo(m+1.97*px,b+1.92*py,16,12)
   fill(g,'#12240bc4')
   g.beginPath();g.moveTo(16,12)
   g.quadraticCurveTo(m-1.92*px,b-1.91*py,X,Y)
   g.quadraticCurveTo(m+2.06*px,b+1.96*py,16,12)
   fill(g,c)
   g.beginPath();g.moveTo(16,12)
   g.quadraticCurveTo(m,b-1.04,X-.31,Y-.38)
   stroke(g,level?'#fffcd195':'#d4ee8194',.38)
  }
 }
 dot(g,'#598600',16,10,1.76,1.57)
 dot(g,'#b9ce15',15.84,9.44,1.43,1.04)
 dot(g,'#f7e324',15.41,9.31,.88,.64)
 if(winter){
  dot(g,'#a5bed5',16,11,11.47,5.45)
  dot(g,'#eef9ff',15,9.1,10.77,4.89)
  for(let j=0;j<5;j++)dot(g,'#fff',9+j*3.1,7.13+sin(j*2+seed)*1.54,4.2,2.3,j*.13-.3)
 }
}
function soil(g,winter,seed){
 const tone=winter?['#594631','#afa490','#e9f6fc','#fefefe','#dce6f6','#a4bdd8','#50412b']:
  ['#64300f','#b75b21','#eb9146','#ffb965','#f6a452','#ae5620','#47200f']
 rect(g,band(g,1,43,...tone),0,0,51,46)
 for(let i=0;i<36;i++){
  const x=(i+.68*noise(i,seed))*1.41,y=noise(i+31,seed)*7
  const offset=noise(i,seed+37)*5
  g.beginPath();g.moveTo(x-offset,y*1.56+1)
  g.quadraticCurveTo(x+offset*2.16,19+y,x+offset*.36,29+noise(i,89)*15)
  stroke(g,i%2?'#fff9e332':winter?'#8eb1c926':'#7c401431',.31+.46*noise(i,27))
 }
 for(let i=0;i<132;i++){
  const x=50*noise(i,7+seed),y=44*noise(i+3,seed),r=.26+noise(i,11)*1.12
  dot(g,i%4?'#fff0c05e':'#381a1272',x,y,r,r*.59,.34)
  if(i%4===0)dot(g,'#fff3dc89',x-.1,y-r*.51,.66*r,.23*r)
 }
}
function cropRows(g,b,winter,orchard){
 if(!touches(b,1156,580,920,1010))return
 const border=y=>orchard?1448-.42*max(0,y-978)+3.41*sin(y*.044):1215
 const western=orchard?1236:1215
 const y=(x,i)=>{
  const d=x-W
  return 779+i*28.5+i*i*3.62-(.236+i*.038)*d+.000095*d*d
 }
 const lo=max(western,floor((b.left-42)/8)*8),hi=min(2015,ceil((b.right+42)/8)*8)
 if(lo>=hi||b.bottom<y(hi,0)-24||b.top>y(lo,8)+42)return
 g.save();g.beginPath()
 if(orchard){
  for(let y=580;y<=1600;y+=5)g.lineTo(border(y),y)
  g.lineTo(2050,1600);g.lineTo(2050,580);g.closePath();g.clip();g.beginPath()
 }
 for(let a=lo;a<=hi;a+=8)g.lineTo(a,y(a,0)-19)
 g.lineTo(hi,y(hi,0)-19)
 for(let a=hi;a>=lo;a-=8)g.lineTo(a,y(a,8)+28)
 g.lineTo(lo,y(lo,8)+28);g.closePath()
 fill(g,winter?'#f5fbff':'#cd7833')
 g.save();g.clip()
 for(let i=-1;i<9;i++){
  if(y(hi,i)>b.bottom+4||y(lo,i+1)<b.top-5)continue
  for(let j=floor(lo/48);j<=ceil(hi/48);j++){
   const x=j*48,Y=y(x,i)
   const slope=(y(x+48,i)-Y)/48,sy=(y(x,i+1)-Y)/42
   g.save();g.transform(1,slope,0,sy,x,Y-2*sy)
   const seed=mod(i+j,3)
   brush(g,'soil'+seed,51,46,3,a=>soil(a,winter,seed))
   g.restore()
  }
 }
 g.restore()
 for(let i=0;i<9;i++){
  if(y(hi,i)>b.bottom+38||y(lo,i)<b.top-44)continue
  const size=.89+i*.12,gap=24.61*size
  for(let a=floor((lo-33)/gap);a<=ceil((hi+33)/gap);a++){
   const x=1578+(a-round(1578/gap))*gap+(noise(i,a)-.5)*3+5*sin(i*2.43),Y=y(x,i)
   if(x<border(Y)+4||x>2018||!touches(b,x-34,Y-29,70,64))continue
   const r=size*(.91+.15*noise(a,4+i))
   g.save();g.translate(x,Y);g.scale(r,r);g.translate(-16,-10)
   const seed=mod(i*3+a,4)
   brush(g,'sprout'+seed,32,29,3.5,a=>rosette(a,winter,seed))
   g.restore()
  }
 }
 g.restore()
}
const riverX=y=>y<752?55-.52*(y-490):-81-44*sin((y-752)*.012)-max(0,(y-958)*.49)
const riverR=y=>55+6*sin((y-490)*.027)+max(0,min(36,(y-726)*.073))
function reedBed(g,winter,seed){
 for(let j=0;j<5;j++){
  const x=19+j*4.3,y=57,v=9*sin(j*7.31+seed),h=22+15*noise(seed,j)
  g.beginPath();g.moveTo(x,y)
  g.quadraticCurveTo(x+v*.18,y-h*.67,x+v,y-h)
  stroke(g,'#467416',1.43)
  if(noise(j,seed+65)>.81)continue
  const X=x+v,Y=y-h-3
  const col=grad(g,X-2.2,Y,X+2.2,Y,'#7f3e16','#d47815','#ffc643','#944711')
  line(g,'#6b4421',.58,X,Y,X+v*.35,Y-10)
  dot(g,col,X,Y,2.03,7,v*.024)
  if(winter)dot(g,'#ebf8ff',X-.32,Y-4,1.8,3.76,v*.021)
 }
 for(let j=0;j<19;j++){
  const u=noise(seed+13,j),x=16+25*noise(j,seed+87),y=53+u*6,h=8+u*28
  const v=(x-28)*1.14+sin(j*9)*8
  const f=grad(g,x,y,x+v*.37,y-h,winter?'#344e52':'#183525',winter?'#879f98':'#5a991b',winter?'#dfebff':j%2?'#bfdb2e':'#f7e673')
  g.beginPath();g.moveTo(x-2.7,y+.38)
  g.quadraticCurveTo(x+v*.32-3,y-h*.77,x+v*.85,y-h)
  g.quadraticCurveTo(x+v*.26+3,y-h*.63,x+2.4,y);g.closePath();fill(g,f)
  g.beginPath();g.moveTo(x,y-.46);g.quadraticCurveTo(x+v*.29,y-h*.63,x+.85*v,y-h)
  stroke(g,winter?'#f7faff85':'#e5ee818b',.69)
 }
}
function reflections(g,b,lo,hi){
 // The bright, broken net beneath the running ripples is fixed in world
 // coordinates. Adjacent tiles share the same points even at the river bend.
 function point(j,i){
  const y=j*12+4.3*noise(i,j)+2*sin(j*4+i)
  return [riverX(y)+(.226*i+.061*sin(j+i)+.093*noise(j,i))*riverR(y),y]
 }
 for(let pass=0;pass<2;pass++){
  g.beginPath()
  for(let j=floor(lo/12)-1;j<=ceil(hi/12)+1;j++)for(let i=-4;i<4;i++){
   if(noise(i,j+7)>(pass?.44:.67))continue
   const [x,y]=point(j,i)
   if(!touches(b,x-44,y-12,90,42))continue
   const [X,Y]=point(j+pass,i+1-pass)
   g.moveTo(x,y)
   g.quadraticCurveTo((x+X)*.5+4.42*sin(j+i),(y+Y)*.5+2.65*cos(j-i),X,Y)
  }
  stroke(g,pass?'#4cdde95e':'#8df7ff78',pass?.62:.93)
 }
 for(let j=floor(lo/69);j<=ceil(hi/69);j++){
  const y=69*j
  for(const side of [-1,1]){
   const x=riverX(y)+side*(riverR(y)-15)
   for(let k=0;k<4;k++){
    const r=9+noise(j,k)*18
    g.beginPath();g.ellipse(x+sin(k)*4,y+k*1.23,r,r*.37,.08,0,PI)
    stroke(g,k%2?'#bfffffa4':'#007ca366',.79)
   }
  }
 }
}
function banks(g,b,p,winter){
 if(b.left>42||b.bottom<446||b.top>1100&&b.left>180-.49*(b.top-960))return
 const lo=max(448,floor(b.top/5)*5-75),hi=ceil(b.bottom/5)*5+75
 function ribbon(d){
  g.beginPath()
  for(let y=lo;y<=hi;y+=5)g.lineTo(riverX(y)-riverR(y)-d,y)
  for(let y=hi;y>=lo;y-=5)g.lineTo(riverX(y)+riverR(y)+d,y)
  g.closePath()
 }
 for(const [d,c] of [[11,winter?'#91b6dc':'#677c0e'],[4,'#75502a'],[0,'#124d65'],[-7,'#046291'],[-14,'#0087b6'],[-23,'#0ba9d6']]){
  ribbon(d);fill(g,c)
 }
 g.save();ribbon(-1);g.clip()
 for(let j=floor(lo/39);j<=ceil(hi/39);j++){
  const a=j*39,x=riverX(a),r=riverR(a)
  wash(g,x,a,r,60,j%2?'#30e7f9cc':'#074e9ac9',j%2?'#20cff097':'#144f714d','#1b669000')
  for(let i=0;i<31;i++){
   const y=a+noise(i,j)*42,u=noise(j,i)*2-1
   const X=riverX(y)+u*riverR(y),w=2+noise(i+8,j)*9
   line(g,i%2?'#c3faff6e':'#04387e40',.45+noise(j*51,i)*1.42,X-w,y+.97,X,y,X+w,y+.33)
   if(i%3===1)dot(g,'#b3fffdce',X+1,y+1.45,2.28*noise(j,i),.66)
  }
 }
 reflections(g,b,lo,hi)
 g.restore()
 for(let j=floor(lo/14);j<=ceil(hi/14);j++)for(const side of [-1,1]){
  const y=14*j+noise(j,side)*10,x=riverX(y)+(riverR(y)+sin(j)*3)*side
  if(!touches(b,x-35,y-61,71,88))continue
  const u=noise(j+48,side),stone=8.6+noise(j,side+8)*15
  boulder(g,x,y,stone,winter,j)
  if(u>.75)boulder(g,x-side*stone*.63,y+4.3,stone*.41,winter,j+7)
  if(u<.31)cluster(g,x+14*side,y-8,15+6*noise(j),p,winter,3)
  if(u>.49){
   g.save();g.translate(x,y);g.scale(side*(.78+u*.35),.72+.51*noise(j,8));g.translate(-25,-54)
   const seed=mod(j+side,4)
   brush(g,'reeds'+seed,56,64,2.6,a=>reedBed(a,winter,seed))
   g.restore()
  }
 }
}
function lotus(g,x,y,r,t,winter){
 const Y=y+.61*sin(2*t+x)
 g.save();g.translate(x,Y);g.rotate(.07*sin(t*.66+x))
 for(let i=0;i<2;i++){
  const f=(t*.57+i*.5+abs(sin(x)))%1
  g.beginPath();g.ellipse(0,2+f*3,r*(.92+f*.83),r*(.36+f*.33),.04,.09,PI*.91)
  stroke(g,'rgba(214,255,255,'+.8*(1-f)+')',.91)
 }
 dot(g,'#124661a5',0,4,r*1.13,r*.55)
 dot(g,'#547109',0,1.88,r,r*.42)
 dot(g,band(g,-r*.45,r,winter?'#cbe2de':'#d5ed49',winter?'#5f9085':'#93b411','#527d1c'),0,0,r,r*.42)
 path(g,'#117499',-2,0,-r*.46,r*.4,-r*.81,r*.3)
 for(let j=0;j<10;j++){
  const a=TAU*j/10
  line(g,'#eff3797e',.46,0,0,r*.87*cos(a),r*.35*sin(a))
 }
 if(!winter){
  for(let j=0;j<10;j++){
   const a=TAU*j/10,w=r*.24,X=w*cos(a),Y=-2+w*.53*sin(a)
   dot(g,'#45725382',X,Y+1.3,w,w*.47,a)
   dot(g,band(g,Y-w,w*2,'#fffed6','#fff','#bdc8e3'),X,Y-1,w,w*.48,a)
  }
  dot(g,'#b75611',0,-3.26,r*.21,r*.13)
  dot(g,'#ffcb19',0,-4,r*.19,r*.12)
  dot(g,'#fff2ad',-.42,-4.61,r*.113,r*.071)
 }
 g.restore()
}
function current(g,b,e,t){
 if(b.left>=0||b.bottom<468)return
 const winter=e.c.season===3
 g.save();g.beginPath();g.rect(b.left-22,422,-b.left+22,b.bottom-408);g.clip()
 for(let j=max(11,floor(b.top/39)-1);j<=ceil(b.bottom/39)+1;j++){
  for(let i=0;i<6;i++){
   const q=(noise(i,j)+t*(.28+.11*noise(i+9,j)))%1,y=j*39+q*46
   const x=riverX(y)+riverR(y)*(noise(i+9,j+1)-.5)*1.39,w=3.4+sin(q*PI)*(5.8+i)
   const trail=i===2||i===5
   if(trail?!touches(b,riverX(y)-riverR(y),y-28,2*riverR(y),42):!touches(b,x-18,y-4,48,8))continue
   g.save();g.globalAlpha=sin(q*PI)*.82
   g.beginPath();g.moveTo(x-w,y-.82);g.quadraticCurveTo(x,y+2.7,x+w,y)
   stroke(g,i%2?'#c1fbff':'#8fe4ff',.58+.7*noise(j,i))
   if(i%3===1)dot(g,'#fff',x+4,y-.91,1.4,.85)
   if(trail){
    const amp=sin(q*PI)
    const side=.56*sin(i*2.35+j)
    g.beginPath()
    for(let k=0;k<8;k++){
     const Y=y+5-k*4
     const X=riverX(Y)+riverR(Y)*side+3.2*sin(k*.66+t*1.31+j)
     g.lineTo(X,Y)
    }
    stroke(g,'#07dcfa55',4.38)
    stroke(g,'#dffbffbb',.97)
    if(amp>.93&&i===5){
     const v=(amp-.93)/.07
     line(g,'#f5ffff',.86,x-v*4,y,x+v*4,y)
     line(g,'#f5ffff',.91,x,y-v*4,x,y+v*4)
    }
   }
   g.restore()
  }
 }
 for(const [x,y,r] of [[-37,621,18],[-98,727,21],[-119,706,12],[-79,872,14],[-92,891,22],[-115,1084,16],[-173,1180,19]]){
  if(touches(b,x-r*2,y-r,4*r,2.3*r))lotus(g,x,y,r,t,winter)
 }
 g.restore()
}

function woodenLine(g,x,y,x2,y2,h,interval,winter){
 const n=max(1,round(hypot(x2-x,y2-y)/interval))
 for(const dy of [.29,.71]){
  line(g,'#715138',h*.181,x,y-h*dy+.7,x2,y2-h*dy+.7)
  line(g,winter?'#eeeeff':'#fae4b9',h*.156,x,y-h*dy,x2,y2-h*dy)
  line(g,'#fffde6',h*.063,x,y-h*dy-.6,x2,y2-h*dy-.6)
 }
 for(let j=0;j<=n;j++){
  const a=mix(x,x2,j/n),d=mix(y,y2,j/n)
  line(g,'#976434',h*.24,a,d,a,d-h)
  line(g,'#f1ce90',h*.17,a-.4,d,a-.4,d-h)
  dot(g,winter?'#fff':'#faebc9',a,d-h,h*.128,h*.09)
 }
}
function lineOfTrees(g,b,p,winter){
 if(b.top>32||b.bottom< -194)return
 // Hedges lay out the far fields. Keep the central saddle open to the sky.
 for(let j=floor(b.left/18)-4;j<=ceil(b.right/18)+4;j++){
  const x=j*18+7*noise(j)-9
  const y=near(x)+22+6*sin(x*.015)
  if(x>541&&x<926&&noise(j,12)<.72||x>390&&x<584&&y>-78&&y< -44||x>705&&x<941&&y> -85&&y< -34)continue
  const h=(22+26*noise(j,12))*(.71+.18*cos(j))
  tree(g,x,y,h,p,winter,j%3===1?3:j%2?4:0,j)
 }
 if(touches(b,329,-37,217,63))woodenLine(g,352,-14,571,22,10.2,16.7,winter)
 const ranks=[
  [-244,31,119,1],[-208,9,157,4],[-149,7,96,0],[-111,56,163,4],[-59,2,104,1],
  [0,0,102,1],[43,-4,128,0],[103,10,117,0],[188,-2,99,4],[218,1,113,0],
  [286,-4,88,1],[331,15,95,0],[376,11,115,4],[431,33,146,4],[485,-12,59,3],
  [520,-9,42,1],[576,-8,47,0],[642,-27,25,0],[746,-14,42,4],[794,0,34,0],
  [854,-18,74,0],[911,1,99,1],[985,1,118,4],[1033,18,141,4],[1088,10,96,4],
  [1136,-2,92,0],[1191,5,139,4],[1258,0,85,1],[1297,32,115,4],[1327,23,127,4],
  [1361,7,118,4],[1424,16,96,4],[1471,27,144,4],[1528,21,116,4],[1632,22,129,3],
  [1703,-5,90,0],[1761,28,113,4],[1854,15,129,1]
 ]
 for(let j=0;j<ranks.length;j++){
  const [x,y,h,type]=ranks[j]
  if(touches(b,x-h*.66,y-h*1.2,h*1.32,h*1.48))tree(g,x,y,h,p,winter,type,j)
 }
}
function habitat(g,b,p,winter,orchard){
 // Multi-scale undergrowth, with a clear channel on the west bank and a
 // continuation of the same vegetable beds to the east.
 for(let j=floor(b.top/44);j<=ceil(b.bottom/44)+1;j++){
  for(let i=floor(b.left/55)-1;i<=ceil(b.right/55);i++){
   const u=noise(i+772,j),x=(i+u)*55,y=(j+noise(i,j+16))*44
   if(y<0||x>4&&x<W-4&&y<H-1||!touches(b,x-18,y-32,40,46))continue
   if(x<0&&(abs(turn(x)-y)<38||y>421&&abs(x-riverX(y))<riverR(y)))continue
   if(y>H&&abs(x-entrance(y))<shoulder(y)+9)continue
   if(orchard&&y>=H&&y<1254&&abs(x-orchardX(y))<31)continue
   if(x>1214&&x<1937&&y>650&&y<1283)continue
   if(u>.76)flowers(g,x,y,.61+u*.69,winter,mod(i+j*11,5))
   else if(u>.46&&x<1891){
    const r=8+u*13
    wash(g,x+2,y+r*.53,r*1.32,r*.41,winter?'#4773986e':'#32460a86','#51601300')
    cluster(g,x,y,r,p,winter,3)
   }
   else for(let n=0;n<5;n++){
    const X=x+noise(n,j)*20-10,Y=y+noise(i,n)*12-6
    if(winter)dot(g,'#ffffff99',X,Y,2.52,.82)
    else if(n%2)dot(g,'#ffffc4',X,Y,1.61,.75)
    else daisy(g,X,Y,.61+.63*noise(n,i),n%3?'#ffffce':'#fff9ed')
   }
  }
 }
 for(let j=1;j<=ceil((b.bottom+217)/110);j++){
  if(j*110<b.top-124)continue
  for(let i=floor(b.left/109)-2;i<ceil(b.right/109)+2;i++){
   const x=(i+noise(i,j)*.75)*109,y=(j+noise(i*5,j+12)*.82)*110
   const h=115+noise(i,j+52)*85
   if(!touches(b,x-h*.69,y-h*1.23,h*1.39,h*1.45))continue
   if(x>-39&&x<W+44&&y<H+91)continue
   if(x<0&&y>431&&abs(x-riverX(y))<riverR(y)+49)continue
   if(x>W-60&&x<1934&&y>635&&y<1208)continue
   if(orchard&&x>1124&&x<1284&&y>1014&&y<1190)continue
   if(y>H&&abs(x-entrance(y))<shoulder(y)+(y<1328?46:12))continue
   if(x<70&&abs(y-turn(x))<70)continue
   if(x>658&&x<1471&&y<1112&&y>923)continue
   const v=noise(i+12,j)
   if(v>.29)tree(g,x,y,h,p,winter,v>.67?4:v>.5?0:v>.439?1:3,i+j)
   else{
    boulder(g,x,y,h*.19,winter,i)
    cluster(g,x+12,y+2,h*.23,p,winter,j%3)
   }
   cluster(g,x-h*.23,y-h*.012,h*.171,p,winter,0)
  }
 }
}
function seam(g,b,p,winter,s){
 // A few irregular clusters meet the cropped crowns of the farm. Keep the
 // field, road, river and existing trunks continuous instead of fencing them in.
 const orchard=s?.village?.levels?.[1]||s?.village?.active?.id===1
 const tuft=(x,y,r,type)=>{
  if(!touches(b,x-r*1.3,y-r*1.25,r*2.6,r*2.5))return
  cluster(g,x,y,r,p,winter,type)
 }
 const sprig=(x,y,r,k=0)=>{
  if(touches(b,x-r*22,y-r*44,r*44,r*52))flowers(g,x,y,r,winter,k)
 }
 if(b.top<32&&b.bottom>-60){
  const crowns=[[22,0,29,1],[64,-13,35,0],[99,-14,32,0],[142,-6,21,0],[187,-20,26,3],
   [236,-3,30,0],[277,-15,28,1],[310,-4,37,0],[332,-8,23,1],[445,-21,23,3],
   [851,-7,23,0],[903,-10,39,1],[935,-11,24,1],[985,-22,28,3],[1118,-24,26,3],
   [1235,-15,27,0],[1271,-6,22,0],[1321,-18,26,3],[1550,-8,19,3]]
  for(const [x,y,r,k] of crowns)tuft(x,y,r,k===1&&p===palettes[0]?2:k)
  sprig(490,5,.5);sprig(528,-4,.57);sprig(844,2,.43)
 }
 if(b.left<36&&b.right> -81){
  const flowersOnTree=p===palettes[0]?2:p===palettes[2]?1:0
  for(const [y,x,r,k] of [[65,-6,27,flowersOnTree],[114,-2,32,flowersOnTree],[155,-25,33,0],
   [229,-13,21,3],[277,-16,30,3],[376,-17,36,3],[437,-16,26,3],[723,-4,29,3],[820,-15,32,0],
   [883,-18,36,0],[946,-9,26,0]])tuft(x,y,r,k)
  sprig(-12,242,1.16);sprig(-12,273,.85,1)
  sprig(-8,383,1.21,2);sprig(-11,738,1.44,2);sprig(-8,769,.98)
  if(touches(b,-31,439,74,80)){
   boulder(g,-3,473,25,winter,4);sprig(-12,460,1.07,1)
   boulder(g,-22,503,17,winter,49)
  }
  if(touches(b,-63,665,92,93)){
   boulder(g,4,699,19,winter,3);sprig(3,722,1.31,2)
  }
 }
 if(b.right>W-35&&b.left<W+81){
  for(const [y,x,r,k] of [[91,14,24,0],[198,20,37,3],[256,15,21,3],[351,9,32,1],[378,22,35,1],
   [427,6,28,1],[530,4,29,0],[562,10,37,0],[697,19,23,3],[730,7,18,3]])tuft(W+x,y,r,k===1&&p===palettes[0]?2:k)
  sprig(W+2,283,1.12,2);sprig(W+8,639,1.3);sprig(W+8,668,1.28,1)
 }
 if(b.bottom>H-34&&b.top<H+67){
  const roots=[[23,17,32,0],[83,19,34,3],[130,29,33,3],[190,17,30,0],[225,7,23,0],
   [293,31,29,3],[368,24,39,0],[402,11,26,0],[441,16,31,3],[478,19,19,3],
   [727,31,18,0],[765,18,26,3],[862,5,36,3],[898,19,32,0],[932,42,33,3],
   [1069,26,30,3],[1106,14,27,0],[1157,14,31,3],[1245,21,34,3],[1356,17,29,3],[1386,32,23,0]]
  for(const [x,y,r,k] of roots)if(!orchard||x<953||x>1221)tuft(x,H+y,r,k)
  sprig(167,H+15,1.23);sprig(246,H+13,1.24);sprig(420,H+26,1.24,2)
  sprig(736,H+32,1.21);sprig(807,H+9,1.47);sprig(1344,H+22,1.37)
 }
}
function feather(g,b){
 // Each corner blends according to its closest side. Independent horizontal
 // and vertical masks would leave a straight cut through the diagonal furrows.
 if(!touches(b,0,0,W,H))return
 const edge=(x,y,u,v,dx,dy)=>{
  const sx=Math.sign(u-x)*30.7,sy=Math.sign(v-y)*30.7
  const fade=grad(g,x,y,x+28*dx,y+28*dy,'#00000000','#00000019','#00000084','#000000eb','#000000ff')
  path(g,fade,x,y,u,v,u-sx+31*dx,v-sy+31*dy,x+sx+31*dx,y+sy+31*dy)
 }
 g.save();g.globalCompositeOperation='destination-out'
 edge(0,0,0,H,1,0)
 edge(W,0,W,H,-1,0)
 edge(0,0,W,0,0,1)
 edge(0,H,W,H,0,-1)
 g.restore()
}
function staticLand(g,b,e,soft=false){
 const season=e.c.season,p=palettes[season],winter=season===3
 const orchard=e.s?.village?.levels?.[1]||e.s?.village?.active?.id===1
 g.save()
 // The game stays entirely transparent inside this hole. Only irregular leafy
 // silhouettes overlap its rim, never production buildings, pastures or stalls.
 g.beginPath();g.rect(b.left-2,b.top-2,b.right-b.left+4,b.bottom-b.top+4)
 const margin=soft?30:0
 g.moveTo(margin,margin);g.lineTo(margin,H-margin);g.lineTo(W-margin,H-margin);g.lineTo(W-margin,margin);g.closePath();g.clip()
 ground(g,b,p,winter)
 hills(g,b,p,winter)
 roads(g,b,winter,e.s)
 cropRows(g,b,winter,orchard)
 banks(g,b,p,winter)
 lineOfTrees(g,b,p,winter)
 habitat(g,b,p,winter,orchard)
 seam(g,b,p,winter,e.s)
 g.restore()
 if(soft)feather(g,b)
}
function front(g,e){
 const b=bounds(g,e)
 const orchard=(e.s?.village?.levels?.[1]||e.s?.village?.active?.id===1)&&touches(b,1031,965,451,55)
 if(!orchard&&!touches(b,142,996,605,528))return
 if(lastSeason!==e.c.season){clear();lastSeason=e.c.season}
 const p=palettes[e.c.season],snow=e.c.season===3
 g.save();g.lineCap=g.lineJoin='round'
 if(orchard){
  g.save();g.translate(1031,970)
  brush(g,'orchardRim',451,53,2.5,a=>orchardRim(a,snow))
  g.restore()
 }
 for(const [x,y,h,j] of [[584,1242,175,3],[273,1250,188,0],[529,1304,202,4],[456,1324,268,4],[383,1355,244,4],[387,1401,221,1],[583,1421,218,0]]){
  if(touches(b,x-h*.66,y-h*1.2,h*1.3,h*1.43))tree(g,x,y,h,p,snow,j,x%2)
 }
 g.restore()
}

// All tiles are aligned in world space. Sampling an integer device-pixel
// rectangle out of the extra margin prevents seams at fractional pinch zooms.
function drawTile(g,a,m,x,y,span){
 const L=round(x*m.a+m.e),T=round(y*m.d+m.f)
 const w=round((x+span)*m.a+m.e)-L,h=round((y+span)*m.d+m.f)-T
 if(w<1||h<1)return
 const dx=(L-m.e)/m.a-x+bleed,dy=(T-m.f)/m.d-y+bleed
 g.save();g.setTransform(1,0,0,1,0,0)
 g.drawImage(a.c,dx*a.z,dy*a.z,w*a.z/m.a,h*a.z/m.d,L,T,w,h)
 g.restore()
}
function tiles(g,b,e){
 if(b.bottom< -267)return
 const m=g.getTransform?.()
 if(!g.canvas?.width||!m?.a||!m.d||m.a<=0||m.d<=0||m.b||m.c||
  typeof document==='undefined'&&typeof OffscreenCanvas!=='function'){
  staticLand(g,b,e);return
 }
 const scale=max(m.a,m.d)
 const target=scale<.69?.75:scale<=1?1:scale<=1.57?1.5:scale<=2.38?2.5:scale<=4.8?4:5
 const z=b.moving?min(1,target):target
 const span=target>2.6?cell/2:cell
 const side=ceil((span+bleed*2)*z)
 const x0=floor((b.left-32)/span),x1=floor((b.right-32)/span)
 const y0=floor((max(-263,b.top)-32)/span),y1=floor((b.bottom-32)/span)
 for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++){
  const x=32+i*span,y=32+j*span
  if(x>=32&&x+span<=W-32&&y>=32&&y+span<=H-32)continue
  if(e.see&&!e.see(x,y,span,span))continue
  const id=span+':'+i+','+j
  const orchard=y+span>H-43&&x+span>930&&x<1619&&!!(e.s?.village?.levels?.[1]||e.s?.village?.active?.id===1)
  const stone=x<2&&y+span>82&&y<376&&!!e.s?.village?.levels?.[0]
  const key=(orchard?'o':'')+(stone?'s':'')
  let a=cache.get(id)
  if(a&&(a.key!==key||a.z<z*.96||!b.moving&&a.z>max(2,z*2.62))){
   release(a);cache.delete(id);a=null
  }
  if(!a){
   a=surface(side,side)
   if(!a){staticLand(g,b,e);return}
   a.key=key;a.z=side/(span+2*bleed)
   const box={left:x-bleed,top:y-bleed,right:x+span+bleed,bottom:y+span+bleed}
   a.g.setTransform(a.z,0,0,a.z,-box.left*a.z,-box.top*a.z)
   staticLand(a.g,box,e,true)
   cache.set(id,a)
  }
  a.seen=generation
  drawTile(g,a,m,x,y,span)
 }
}
function drift(g,b,e,t){
 if(b.top>=-59||e.c.night>.63||e.c.rain>.3)return
 for(let i=0;i<8;i++){
  const x=mod(205+t*24+floor(i/4)*1050+26*i,2375)-350
  const y=-239+29*cos(t*.13+i*.04)+7*(i%4)+10*sin(i*3.63)+5*sin(t*.52+i)
  if(!touches(b,x-10,y-12,20,21))continue
  const k=3.65*sin(t*4.36+i*1.27)
  g.beginPath();g.moveTo(x-6,y+k)
  g.quadraticCurveTo(x-2,y+k-1.14,x,y)
  g.quadraticCurveTo(x+2,y+k-1.14,x+6,y+k)
  stroke(g,'#1b405b94',1.08)
 }
}
function paint(g,e){
 const b=bounds(g,e)
 const season=e.c.season
 if(season!==lastSeason){clear();lastSeason=season}
 generation++
 if(b.left>31&&b.top>31&&b.right<W-31&&b.bottom<H-31){
  if(cache.size)retire()
  return
 }
 const t=e.reduce?0:e.t||0
 g.save();g.lineCap=g.lineJoin='round'
 sky(g,e,b,t)
 tiles(g,b,e)
 current(g,b,e,t)
 drift(g,b,e,t)
 g.restore()
 retire()
}

// Rainwater follows low points in the actual roads, field, pasture and approach.
// The caller owns wetness and drying. A tiny remnant darkens the soil after
// open water has gone, so the last few drops do not switch every pool on at once.
const hollows=[
 [560,971,16,3.9,-.31],[619,943,30,8.5,-.26],[651,891,11,4.1,.04],
 [718,822,14,3.9,-.29],[798,788,27,7.3,-.15],
 [833,738,11,4.7,-.19],[796,671,13,4.8,.19],
 [754,578,22,6,.28],[626,534,12,3.5,.15],
 [903,551,18,4.6,-.17],[925,543,8,2.9,-.05],[1077,522,12,3.7,.04],
 [1245,502,16,4.7,-.28],[1338,457,10,3.5,-.18],
 [1321,389,9,3.8,.21],[1014,767,16,4.7,-.16],
 [1127,758,15,4.2,-.05],[1212,750,15,4.3,-.12],
 [963,739,8.3,3.7,.17,'garage'],[794,480,6.8,3.6,.11,'lab'],
 [872,423,7,3.3,-.22,'field'],[867,255,6,2.9,.36,'field'],
 [927,213,14,3.8,.05,'grass'],[1055,241,11,3.7,.01,'grass'],[1133,270,13,3.8,.1,'grass'],
 [697,216,14,4.3,.06,'grass'],[1461,101,14,4.6,-.28,'furrow'],
 [316,755,14,4.2,.08,'grass'],[487,591,12,3.91,-.12,'grass'],
 [536,679,13,4.8,-.05,'grass'],[732,498,12,4,.12,'grass'],
 [517,1062,34,9.8,-.24],[400,1168,19,7.3,-.08],[-82,289,16,4.6,.37],
 [1647,631,29,7.7,-.19,'grass'],[-124,373,17,5,.11,'grass']
].map(([x,y,w,h,a,place],id)=>{
 const points=[]
 for(let i=0;i<21;i++){
  const p=TAU*i/21,k=.82+.19*sin(p*3+id)+.115*cos(5*p+id*.71)+.22*noise(i,id+5)
  points.push([cos(p)*k,sin(p)*k+sin(p*3+.53*id)*.084])
 }
 return {x,y,w,h,a,place,id,points,sill:.05+noise(id,79)*.38}
})
function poolOutline(g,points,w,h,dy=0){
 const [x,y]=points.at(-1)
 g.beginPath();g.moveTo((x+points[0][0])*w/2,(y+points[0][1])*h/2+dy)
 for(let i=0;i<points.length;i++){
  const [x,y]=points[i],[u,v]=points[(i+1)%points.length]
  g.quadraticCurveTo(x*w,y*h+dy,(x+u)*w/2,(y+v)*h/2+dy)
 }
 g.closePath()
}
function concentric(g,x,y,w,h,f,rain){
 const a=sin(PI*f)*rain
 if(a<.02)return
 g.save();g.globalAlpha*=a
 const rx=.21+f*w,ry=.1+f*h
 g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU)
 stroke(g,'#355977a3',.66)
 g.beginPath();g.ellipse(x,y-.44,rx,ry,0,.13,PI*1.4)
 stroke(g,'#f2faff',.62)
 if(f>.25){
  g.beginPath();g.ellipse(x,y,rx*.53,ry*.53,0,3.72,TAU*1.28)
  stroke(g,'#eaffffd9',.47)
 }
 g.restore()
}
function puddle(g,spot,c,t,amount,reduce,scale){
 const {x,y,w,h,a,id,points,place,sill}=spot
 const grass=place==='grass'||place==='furrow',freeze=c.season===3&&(c.temp??-1)<0
 const depth=clamp((amount-sill)/(1-sill))
 const soil=clamp((amount-sill*.19)/(1-.19*sill))
 if(soil<=0)return
 if(freeze)t=0
 const W=w*sqrt(depth),H=h*depth**.62
 const small=W*scale<11||H*scale<2.8
 const rain=clamp(c.rain||0),night=clamp(c.night||0),clouds=clamp(c.clouds||0)
 const warm=clamp(1-abs((c.hour??12)-[18,19.1,17,16][c.season])/1.87)
 g.save();g.translate(x,y);g.rotate(a)
 const op=g.globalAlpha
 g.globalAlpha=op*(grass?.35:.26)*sqrt(soil)
 const soilColor=freeze?'#647fa6':grass?'#333713':'#8b4e21'
 wash(g,0,.81,w*(.72+.78*soil),h*(1+soil),soilColor,soilColor+'b7',soilColor+'00')
 poolOutline(g,points,w*(.51+.58*soil),h*(.68+.61*soil),.61)
 fill(g,soilColor+'b6')
 if(depth<.025){g.restore();return}
 g.globalAlpha=op*min(.93,depth*2.31)*(grass?.7:.87)
 poolOutline(g,points,W+.42,H+.31,.52)
 fill(g,freeze?'#f5ffff':grass?'#cfd673':'#ffcf8d')
 poolOutline(g,points,W,H)
 g.save();g.clip()
 const a0=freeze?'#799cca':night>.35?'#304363':grass?'#4f6650':'#766854'
 const a1=freeze?'#d5ecff':warm>.45?'#e6a594':clouds>.41?'#8ab3ce':'#69b5d7'
 const a2=freeze?'#fcffff':warm>.45?'#ffe485':clouds>.45?'#cee4e7':'#c8edf1'
 rect(g,band(g,-H,2*H,a0,a1,a2),-W*1.32,-H*1.37,W*2.64,H*2.77)
 // Soft bands of reflected cloud and foliage break up the sky in the water.
 for(let i=0;i<(small?2:5);i++){
  const u=2*noise(id,i)-1,drift=sin(t*1.33+5*i+id)*(.62+rain)
  dot(g,i%2?'#f9f7d87a':'#5892af54',u*W+drift,H*(i*.32-.57),W*(.26+noise(i,id)*.43),max(.22,.16*H),.05*sin(id))
 }
 if(!small)for(let j=0;j<6;j++){
  const u=(j*.31-.82)*W,k=(.13+.54*noise(j,id))*(1+cos(j+id)*.31)*H
  path(g,grass?'#35431349':'#50453635',u-W*.36,-H*1.1,u-W*.14,-H+k,u+W*.17,-H*1.1)
 }
 const speed=.41+.54*rain
 if(freeze){
  line(g,'#edffffa8',.54,-W*.75,H*.7,-W*.26,H*.26,-W*.32,-H*.11,W*.51,-H*.83)
  line(g,'#faffff99',.48,-W*.26,H*.29,W*.32,H*.14,W*.6,H*.52)
 }else if(rain>.01){
  for(let j=small?1:0;j<(small?2:3);j++){
   const f=(t*speed*(1.2+.36*j)+noise(id,j))%1
   concentric(g,(j-1)*W*.52,(noise(j,id)-.5)*H,W*.44,H*.61,f,rain)
  }
 }
 const u=W*(.36*sin(id)+.17*sin(t*.54+id)),v=H*.32
 line(g,'#fcffffac',.62,u-W*.36,v+.16,u+W*.24,v)
 line(g,'#f7ffc891',.5,u+W*.16,v+H*.33,u+W*.53,v+H*.27)
 if(!small&&!freeze&&rain<.2&&night<.6){
  const glint=(.5+.5*sin(1.84*t+2.74*id))**5
  g.globalAlpha*=glint
  line(g,'#fffbd2',.87,u-2.42,v,u+2.42,v)
  line(g,'#fffce2',.63,u,v-2.6,u,v+2.6)
 }
 g.restore()
 if(small){g.restore();return}
 if(grass){
  const green=freeze?'#9bada9':place==='furrow'?'#969326':'#678513'
  for(let j=0;j<7;j++){
   const u=(noise(j,id)-.5)*W*1.68,v=(j%3?-1:1)*H*.94
   const k=1+noise(j,id+13)*2
   line(g,green,.74,u-1.5,v-k,u,v,u+1.41,v-k*1.3)
  }
 }else for(const sign of [-1,1]){
  if(noise(sign,id)<.57)continue
  const u=sign*W*(1.13+.21*noise(id)),v=sign*H*(.91*noise(sign+8,id)-.46)
  dot(g,'#8c714471',u,v+.48,W*.11,H*.23)
  dot(g,freeze?'#d7f4ff':'#b8dfecbd',u,v,W*.091,H*.163)
 }
 if(rain>.28&&!freeze&&!reduce){
  const f=(t*speed*1.2+noise(id,0))%1
  if(f<.31){
   const z=f/.31,h=4.97*z*(1-z)*min(1,H*.7)
   for(const sign of [-1,1])dot(g,'#f0ffff',-W*.52+sign*z*2,-H*.42-h,.5*(1-z),.89*(1-z))
  }
 }
 g.restore()
}
function wet(g,e){
 const amount=clamp(e.wet||0)
 if(amount<=0)return
 const b=bounds(g,e),s=e.s,c=e.c,t=e.reduce?0:e.t||0
 const scale=abs(g.getTransform?.()?.a||1)
 g.save();g.lineCap=g.lineJoin='round'
 for(const site of hollows){
  const {x,y,w,h,place}=site
  if(!touches(b,x-1.5*w,y-2.3*h,3*w,4.6*h)||e.see&&!e.see(x-1.5*w,y-2.3*h,3*w,4.6*h))continue
  if((place==='garage'||place==='lab')&&!s?.buildings?.[place])continue
  if(place==='field'&&!s?.buildings?.field&&!s?.jobs?.some(j=>j.origin==='field'))continue
  puddle(g,site,c,t,amount,e.reduce,scale)
 }
 g.restore()
}

// Reuse the same seasonal palette and cached brush strokes where the
// fixed illustration meets the interactive field at close range.
function orchard(g,season){
 if(lastSeason!==season){clear();lastSeason=season}
 const p=palettes[season]
 for(const [x,y,h,type,side] of [[640,300,114,1,0],[991,247,131,0,1],[1145,245,126,0,0]]){
  g.save();g.translate(x,y)
  if(season===3)g.globalAlpha*=.81
  else g.scale(.96,1)
  tree(g,0,0,h,p,season===3,type,side)
  g.restore()
 }
}
return {paint,wet,front,clear,orchard}
})()
