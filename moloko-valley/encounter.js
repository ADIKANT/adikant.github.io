// A visit to one cow. This module owns one canvas and no simulation state.
// The same articulated animal is rendered by PastureArt on the map and here.
const Encounter=(()=>{
'use strict'
const {PI,min,max,sin,cos,abs,exp,floor,round,hypot}=Math
const TAU=2*PI
const clamp=(v,lo=0,hi=1)=>max(lo,min(hi,v))
const ramp=v=>{const t=clamp(v);return t*t*(3-2*t)}
const gate=(v,start,inEnd,outStart,end)=>ramp((v-start)/(inEnd-start))*ramp((end-v)/(end-outStart))
const pulse=(v,sharp=9)=>max(0,cos(v))**sharp
const fract=v=>v-floor(v)
const mix=(a,b,t)=>a+(b-a)*t
const paths=new Map()
function shape(g,d,fill,edge,width=.42){
 let p=paths.get(d)
 if(!p){p=new Path2D(d);paths.set(d,p)}
 if(fill){g.fillStyle=fill;g.fill(p)}
 if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke(p)}
}
function ellipse(g,x,y,w,h,color,angle=0){
 g.beginPath();g.ellipse(x,y,w,h,angle,0,TAU)
 g.fillStyle=color;g.fill()
}
function arc(g,x,y,a,b,u,v,color,width){
 g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(a,b,u,v)
 g.strokeStyle=color;g.lineWidth=width;g.stroke()
}
function line(g,x,y,a,b,color,width){
 g.beginPath();g.moveTo(x,y);g.lineTo(a,b)
 g.strokeStyle=color;g.lineWidth=width;g.stroke()
}
function stops(p,colors){
 colors.forEach((color,i)=>p.addColorStop(i/(colors.length-1),color))
 return p
}
const grad=(g,x,y,a,b,...inks)=>stops(g.createLinearGradient(x,y,a,b),inks)
function glow(g,x,y,w,h,color,angle=0){
 g.save();g.translate(x,y);if(angle)g.rotate(angle);g.scale(w,h)
 const p=g.createRadialGradient(0,0,0,0,0,1)
 p.addColorStop(0,color);p.addColorStop(1,color.slice(0,7)+'00')
 ellipse(g,0,0,1,1,p)
 g.restore()
}
function wash(g,color,a){
 if(a<=.001)return
 g.save();g.globalAlpha*=clamp(a)
 g.fillStyle=color;g.fillRect(0,0,1040,585);g.restore()
}
function glint(g,x,y,r,color){
 if(r<.015)return
 g.save();g.translate(x,y);g.scale(r,r)
 shape(g,'M0 -1.36Q.074 -.18 .95 0Q.14 .11 0 1.36Q-.16 .1 -.95 0Q-.1 -.16 0 -1.36Z',color)
 g.restore()
}

// Coordinates for the barn painting, independent of both the image's
// resolution and the size of the card. The openings mask exterior weather.
const doorway='M205 70L364 88L363 308L204 324Z'
const openings=doorway+
 'M533 117L630 105L630 225L532 229Z'+
 'M743 90L866 74L868 224L743 225Z'
// Keep the wooden window muntins and lamp shade in front of passing rain.
// Each list holds the clear spans between rails on the painted perspective.
function panes(cols,rows){
 const left=cols[0],width=cols[cols.length-1]-left
 const at=(i,x)=>mix(rows[i][0],rows[i][1],(x-left)/width)
 let d=''
 for(let i=0;i<cols.length;i+=2){
  const x=cols[i],u=cols[i+1]
  for(let j=0;j<rows.length;j+=2){
   d+='M'+x+' '+at(j,x)+'L'+u+' '+at(j,u)+'L'+u+' '+at(j+1,u)+'L'+x+' '+at(j+1,x)+'Z'
  }
 }
 return d
}
let outside
function exterior(g){
 if(!outside)outside=new Path2D(doorway+
  panes([533,553,558,577,583,605,610,630],[[120,106],[142,131],[146,135],[170,161],[175,167],[200,196],[203,200],[227,226]])+
  panes([751,774,780,803,811,837,842,869],[[103,87],[117,106],[121,110],[152,143],[160,151],[191,186],[195,190],[226,225]]))
 g.clip(outside)
}
function geometry(width,height,cssWidth=width,breakfast=false){
 const scale=max(width/1040,height/585)
 const k=min(width/216,height/99)
 // A compact card has the care button in the lower right corner.
 const clear=width-63*k-114*width/cssWidth
 const x=breakfast?clamp(clear,width*.37,width*.452):width*.452
 return {width,height,scale,px:(width-1040*scale)*.5,py:(height-585*scale)*.45,
  x,y:min(height*.918,(height-585*scale)*.45+544*scale),k}
}
function local(g,v){
 g.setTransform(v.k,0,0,v.k,v.x,v.y)
 g.lineJoin='round';g.lineCap='round'
}
function barnSpace(g,v){
 g.setTransform(v.scale,0,0,v.scale,v.px,v.py)
 g.lineJoin='round';g.lineCap='round'
}
function lighting(climate){
 const c=climate||{}
 const hour=c.hour??8.75
 const night=clamp(c.night??((hour-18.6)/2))
 const wet=max(c.rain||0,c.snow||0)
 const shade=clamp((c.clouds||0)*.6+wet*.5)
 const dusk=clamp((hour-16)/2)*(1-night*.78)
 return {night,dusk,shade,wet,hour,wind:c.wind??.8,rain:c.rain||0,snow:c.snow||0,
  fog:c.fog||0,cold:clamp((5-(c.temp??16))/12),winter:c.season===3}
}
// A lightweight painted timber backdrop during image decoding or offline.
function timber(g){
 wash(g,grad(g,0,0,0,370,'#773a20','#c7703c','#9a4c2a'),1)
 for(let i=0;i<24;i++){
  const x=i*44
  line(g,x,0,x,361,'#73351c88',3)
  line(g,x+3,0,x+3,360,'#ffc17066',1)
 }
 shape(g,openings,grad(g,0,83,0,317,'#85d8f6','#fff2ba','#87bb61','#fff7bf'),'#693420',19)
 shape(g,'M0 341L1040 353V585H0Z',grad(g,0,340,0,585,'#bd7341','#ffcc6a','#e39540'))
 shape(g,'M142 67L187 84L188 339L136 356ZM381 92L435 81L434 349L379 337Z','#ab4024','#763822',7)
 for(const x of [178,380,518,642,726,880]){
  line(g,x,92,x,351,'#754428',17);line(g,x-3,92,x-3,351,'#e89859',4)
 }
 for(const x of [572,783,823])line(g,x,99,x,227,'#8e542f',6)
 for(const x of [530,741])line(g,x,164,x+110,160,'#854525',6)
 for(const y of [265,312]){
  line(g,461,y,1040,y+9,'#7f442b',31);line(g,461,y-10,1040,y-1,'#ffc579',5)
 }
 for(const x of [20,888]){
  g.fillStyle=grad(g,x,0,x+58,0,'#64351d','#be562d','#6a311b')
  g.fillRect(x,0,58,535)
  glow(g,x+29,538,103,16,'#4a291b99')
 }
 for(let i=0;i<122;i++){
  const x=fract(i*.618)*1040,y=359+fract(i*.2773)*220
  line(g,x,y,x+17+sin(i)*12,y+cos(i*2)*5,'#ffda86b8',1.1)
 }
 line(g,746,0,746,74,'#48341b',4)
 ellipse(g,746,85,47,19,'#326046')
 ellipse(g,746,96,46,9,'#fff6c2')
}
function plate(g,v,light,image){
 const {night,dusk,shade,fog,winter}=light
 barnSpace(g,v)
 // An image can report dimensions one turn before decoding finishes.
 // Keep the plate opaque even on that first draw and on failed loads.
 timber(g)
 if(image)g.drawImage(image,0,0,1040,585)
 wash(g,'#3f5775',.23*shade)
 wash(g,grad(g,663,130,520,540,'#ff9737','#dc6641','#8d4b57'),.32*dusk)
 wash(g,grad(g,510,1,535,531,'#081637','#171739','#201935'),.65*night)
 g.save();exterior(g)
 wash(g,'#eafcff',.42*fog)
 if(winter)wash(g,grad(g,291,121,312,324,'#def2ff40','#e6edff86','#eff8ffe8'),.82)
 wash(g,grad(g,313,84,296,311,'#d76784','#ffae6c','#ffdfa0'),.36*dusk)
 wash(g,grad(g,295,71,295,334,'#09183e','#173465','#282852'),.82*night)
 if(night>.2){
  g.globalAlpha*=clamp((night-.2)/.7)*(1-.6*shade)
  glow(g,310,120,56,56,'#cfecff9e')
  glow(g,556,153,69,147,'#99ccff3e')
  glow(g,833,146,92,154,'#92c7ff39')
  shape(g,'M316 105C294 104 291 137 316 135C324 134 329 127 328 121C325 135 300 125 316 105Z','#fff4ca')
  for(let i=0;i<14;i++){
   const x=225+fract(i*.631)*122,y=95+fract(i*.2773)*51
   if(hypot(x-310,y-120)>18)ellipse(g,x,y,i%2?1:.6,i%2?1:.6,'#fffacc')
  }
 }
 g.restore()
 // The warm overhead lamp picks out the straw and the animal at dusk.
 const lamp=.09+.83*night+.17*shade
 g.save()
 g.globalAlpha*=clamp(lamp)
 g.globalCompositeOperation='screen'
 g.fillStyle=grad(g,732,99,669,513,'#ffcf651e','#ffd1790c','#ffe6a500')
 for(let j=0;j<12;j++){
  g.beginPath();g.moveTo(694+j*2.7,88);g.lineTo(788-j*3.4,101)
  g.lineTo(1018-j*31,521);g.lineTo(272+j*29,514);g.closePath();g.fill()
 }
 glow(g,740,90,125,98,'#ffb444d9')
 glow(g,748,89,39,31,'#fff8af')
 glow(g,666,439,383,194,'#ffbd68a5')
 glow(g,608,365,291,314,'#ff97324d')
 g.restore()
 // A little shadow around the frame and at floor level keeps the silhouette clear.
 const p=g.createRadialGradient(515,305,201,519,292,609)
 p.addColorStop(0,'#461d0500');p.addColorStop(1,'#33142b70')
 wash(g,p,1)
}
function air(g,v,light,t){
 const {night,wet,snow,rain,wind}=light
 g.save();barnSpace(g,v)
 if(wet){
  g.save();exterior(g)
  const count=round(32+wet*61),speed=snow ? .21:1.75
  g.globalAlpha*=.53+.33*wet
  for(let i=0;i<count;i++){
   const seed=fract(i*.773)
   const j=i%3
   const life=fract(.219*i+t*speed*(.8+.6*seed))
   const x=[185,512,721][j]+fract(i*.381)*[211,138,177][j]-wind*31*life
   const y=70+life*(j===0?271:185)
   if(snow)ellipse(g,x+7*sin(i+t*2),y,.87+1.85*seed,1.8*seed+1,'#fcffffde')
   else line(g,x,y,x-wind*2.3,y+6+seed*10,'#e6f6ff9e',.75+seed*.95)
  }
  g.restore()
 }
 for(let i=0;i<34;i++){
  const phase=t*(.38+.13*(i%5))+i*2.73
  const x=144+fract(.6183*i)*745+sin(phase)*15
  const y=78+fract(.317*i+t*.029)*355+cos(phase*1.9)*8
  const mote=max(0,sin(phase*.87))
  if(mote<.11)continue
  const r=(i%4===0?2.36:1.52)*mote
  ellipse(g,x,y,r,r,night>.52?'#ffd587b0':'#fffbd9bf')
  if(i%4===0)glow(g,x,y,r*4,r*4,'#fffabe7f')
 }
 if(night>.16){
  g.globalAlpha*=night
  glow(g,748,89,59+5*sin(2.3*t),52,'#ffd3636f')
  for(let i=0;i<4;i++){
   const f=t*.75+i*7.23,x=691+sin(f*1.63)*62,y=113+cos(f)*37
   glow(g,x,y,9,9,'#ffe47ea0')
   ellipse(g,x,y,2.1,1.7,'#fff9cf')
  }
 }
 g.restore()
}

// Food in the trough matches the favourite in the breakfast mini-game.
function treat(g,type,x,y,k,angle){
 g.save();g.translate(x,y);g.rotate(angle);g.scale(k,k)
 if(type===0){
  for(let i=0;i<5;i++){
   g.save();g.rotate((i-2)*.51)
   shape(g,'M0 2Q-4 -1 -.62 -5Q2.6 -2 0 2Z',grad(g,-1,-4,1,1,'#d4e76a','#7ebf46','#376032'),'#526b25',.22)
   line(g,.04,1,-.32,-3.7,'#d3e77c',.22)
   g.restore()
  }
 }else if(type===1){
  shape(g,'M-1 -2Q-3.9 -6 -2 -6.1L-.23 -4Q.26 -8.5 1 -6L.87 -4.58Q4 -6.4 3 -4Q2 -3 1 -2Z',
   grad(g,0,-6,0,-1,'#ccdd4d','#498026'),'#355c22',.27)
  shape(g,'M-2.2 -1Q-2.17 -3 0 -2.93Q2.83 -2.9 2.36 -.74Q1.88 2 .58 5.11Q.12 5.89 -.31 4.9Q-2.12 1.24 -2.2 -1Z',
   grad(g,-2,0,2,0,'#dd5913','#ff9e22','#ffbf38','#f77111'),'#a94716',.3)
  line(g,-1.94,-1,-.49,-.78,'#b53c13',.27);line(g,.93,.95,1.56,.81,'#cd4a15',.32)
  line(g,-.98,1.53,-.12,1.67,'#ce5314',.27)
 }else if(type===3||type===4){
  g.scale(.28,.28)
  const i=type,stroke=line,oval=ellipse
  if(i===3){
  stroke(g,0,-12,3,-19,'#643619',2.1)
  oval(g,-5,-15,6,2.9,'#518938',.56)
  shape(g,'M0 -13C-7 -13 -4 -7 -10 0C-19 11 -7 17 0 15C11 18 19 9 10 0C5 -6 7 -13 0 -13Z',grad(g,-8,-7,11,11,'#f8fa8b','#d3de3d','#81a921'),'#608020')
  oval(g,-6,4,2.2,3.6,'#fffbd8',.47)
  oval(g,4,7,1,1,'#99902b')
 }else if(i===4){
  shape(g,'M-2 -5Q1 -10 -3 -15L2 -18Q7 -9 2 -5Z','#739631','#466124')
  oval(g,-7,-11,6,2.8,'#62a13d',.48)
  for(const dx of [-9,9,-5,5,0]){
   const h=13-Math.abs(dx)*.3
   g.beginPath();g.ellipse(dx,2,6,h,0,0,Math.PI*2)
   g.fillStyle=grad(g,dx-4,-7,dx+6,13,'#ffd962','#ff8518','#cc4c10');g.fill()
   g.strokeStyle='#be4a10';g.lineWidth=.85;g.stroke()
  }
  oval(g,-1.5,-4,1.4,3,'#ffedab',.21)
  }
 }else{
  line(g,0,-1.1,.6,-4.6,'#50302a',.58)
  shape(g,'M.4 -3Q.74 -6.3 4.26 -5.18Q3.2 -2.59 .4 -3Z',
   grad(g,1,-5,3,-2,'#d4d937','#43802e'),'#34613a',.23)
  shape(g,'M.06 -2.33C-3.71 -4.6 -5 .33 -2.77 2.81Q-1.28 4.2 0 3.64C2.81 4.6 5.11 -.75 2.56 -2.47Q1.51 -3.3 .06 -2.33Z',
   grad(g,-2,-2,2,4,'#ff9a42','#fa4331','#c4181d','#981f1d'),'#a62d1a',.28)
  ellipse(g,-1.57,-1.34,1.07,.5,'#fff3bfcf',-.51)
 }
 g.restore()
}
function breakfast(g,cow,bite,t){
 g.save();g.translate(37.6,-.25)
 glow(g,1,1,30.73,4.69,'#5e2710b0')
 shape(g,'M-18 -14L-15 -18L22 -17L25 -12L19 -3L-17 -4Z',
  grad(g,-1,-18,-1,-5,'#522819','#9b5526','#4f2a20'),'#683018',.65)
 shape(g,'M-17 -18.88L21 -18L23 -16.58L-17 -17.4Z','#f9bd6a','#955322',.34)
 shape(g,'M-22 -12L-16 -18.78L-13 -18.6L-17 -11Z',
  grad(g,-19,-17,-15,-12,'#f9b75d','#b45f29','#6d2919'),'#9b5628',.4)
 shape(g,'M-19 -10.57Q-16 -19.27 -9 -17.4Q-6 -21 4 -18.7Q12 -19.8 20 -16.54L24 -11.74L14 -6Z',
  grad(g,0,-20,0,-11,'#a88729','#d7a439','#ac6325','#5d321a'))
 // Each group settles a little as the muzzle presses into the straw.
 const hues=['#f0bb37','#fea42d','#ffe285','#85a13a','#af6823','#f2cd59','#d79221']
 for(let j=0;j<48;j++){
  const x=fract(j*.6179)*37-17
  const y=-13.26-fract(.39*j)*4.9+max(0,1-abs(x)/14)*(-.6+bite*1.44)
  const tilt=sin(j*4.2)*4.5+bite*.61*sin(t*4+j)
  arc(g,x-tilt*.61,y+.8,x,y-3.35,x+tilt,y-1.4+cos(j)*2,hues[j%7],.51+j%3*.18)
 }
 const fav=cow.favorite??0
 treat(g,(fav+2)%5,-11.3,-16.26,.77,-1.19)
 treat(g,(fav+1)%5,6.44,-17.41,.77,.71)
 treat(g,0,17.43,-16.06,.94,.79)
 treat(g,fav,12.73,-17.77,1.12,-.66+bite*.09)
 treat(g,0,.29,-18.33+bite*1.63,.85,-.25+.17*bite)
 g.restore()
}
function manger(g){
 g.save();g.translate(37.6,-.25)
 for(const x of [-17,16]){
  shape(g,x<0?'M-19 -6H-15L-15.5 1.49L-19.8 1.66Z':'M14 -5H18L19 2.3L14.68 2.1Z',
   grad(g,x-2,0,x+2,0,'#512617','#ab5a29','#6c371f'),'#501e0d',.45)
 }
 shape(g,'M-21 -13L22 -12L19 -1L-18 -1.8Z',grad(g,0,-12,0,-1,'#7e3619','#cd7035','#ef9b4e','#a75023'),'#66321e',.52)
 shape(g,'M22 -12L25 -16L22 -4L19 -1Z',grad(g,20,-10,25,-10,'#8b421f','#5c2511'),'#793b1a',.41)
 for(let j=0;j<9;j++){
  const x=-17+fract(j*.73)*18,y=-10.5+fract(j*.382)*6.71
  arc(g,x,y,x+12,y+sin(j*17),x+14.46+3.7*sin(j),y+.27,j%2?'#72321456':'#ffeaba73',.32+j*.019)
 }
 line(g,-19.4,-7.53,20,-6.86,'#743213',.35)
 line(g,-19.4,-7.1,20,-6.47,'#ffce7b',.37)
 ellipse(g,6.33,-4.1,2.26,.72,'#74331675',-.09)
 ellipse(g,6.25,-4,1.61,.4,'#fab15a75',-.07)
 shape(g,'M-22.23 -14.29L21.96 -13.35L25.4 -17L25.23 -14.6L22 -11.58L-21.95 -12.32Z',
  grad(g,0,-14,0,-11.8,'#ffe3a7','#e49048','#a0511d'),'#8a471e',.42)
 line(g,-21.35,-14.13,21.69,-13.17,'#ffdd98',.51)
 for(const sign of [-1,1]){
  g.save();g.translate(sign*17+.4,sign*.39);g.scale(sign,1)
  shape(g,'M-.7 -13.57L2.8 -13.48L.76 -1.22L-2.51 -1.23Z',
   grad(g,-1,-13,1,-2,'#3b3431','#ad9070','#74543e','#422b20'),'#502d21',.38)
  line(g,-.49,-13.21,-2.25,-1.71,'#e7bf8a',.35)
  for(const y of [-11,-3.17]){
   const x=(y===-11 ? .9:-.42)
   ellipse(g,x,y,.88,.91,'#493127');ellipse(g,x-.17,y-.32,.5,.41,'#fff4c2')
  }
  g.restore()
 }
 // Several blades overhang the rim instead of disappearing inside the board.
 for(const j of [-14,-9,4,16])arc(g,j-2,-15.41,j,-18.2,j+1.45,-11.71,'#f8cb51',.46)
 g.restore()
}
function mouthful(g,pose,act){
 if(act.sprig>.023){
  g.save();g.translate(pose.mouthX,pose.mouthY)
  g.rotate(-.16+.33*pose.chew+.18*pose.tilt)
  g.scale(act.sprig,act.sprig)
  arc(g,-.4,.1,5,.3,10,2.56,'#587a27',.74)
  shape(g,'M5 .26Q6.29 -3.85 12 -2.88Q9 .82 5 .26Z',
   grad(g,5,-2,9,1,'#bcd42b','#77b632','#43631d'),'#425c1c',.27)
  shape(g,'M6 .78Q11 -.1 12.4 5.01Q8.37 4.8 6 .78Z','#80b239','#486924',.26)
  arc(g,1,.45,4.9,-1.86,6.81,-2.54,'#ffde62',.51)
  g.restore()
 }
 // Oats dislodged by a bite drop straight back into the trough.
 if(act.bite<.13)return
 for(let j=0;j<8;j++){
  const f=(act.meal-2.16-j*.163)/.57
  if(f<0||f>1)continue
  const y=pose.mouthY-f*5+f*f*17
  if(y<-14.15)ellipse(g,pose.mouthX+sin(j*5)*8*f,y,.47,.79,j%2?'#ffc33a':'#fae397',j+f*5.9)
 }
}
// Warm reflections on polished steel, with a visible meniscus after milking.
function pail(g,t,arrival){
 g.save();g.translate(-62.63,1.89)
 glow(g,-.3,.12,23.6,4.1,'#5e260d9c')
 ellipse(g,.17,-.47,11.44,2.5,'#471f17ac')
 const metal=grad(g,-12,0,12,0,'#3e4650','#80929a','#fff7d5','#c0c2ac','#5e7478','#b2c3c3','#6b7679','#ebc888','#684725')
 shape(g,'M-12.25 -21.73L-9.47 -2Q-8.96 1.44 .37 .91Q9.62 .62 9.74 -2.17L12.12 -21.46Z',metal,'#483e35',.52)
 shape(g,'M-11.9 -19.15Q0 -12.62 11.66 -19.52L11.11 -16.3Q.16 -11 -11.4 -16.13Z','#26313e5e')
 shape(g,'M-9.43 -3.65Q0 -.57 9.74 -3.7L9.36 -1.8Q.33 1 -9.2 -1.47Z','#ffb6552c')
 for(const y of [-5,-2.86]){
  arc(g,-9.87,y,-1.26,y+4.32,9.82,y,'#2226348f',1.41)
  arc(g,-9.65,y-.22,-1.26,y+3.93,9.81,y-.22,'#fffbd1d0',.68)
 }
 // Enamel drop on a forest green medallion.
 ellipse(g,.08,-9.27,5.14,5.39,'#4f412e72')
 ellipse(g,-.13,-9.51,4.87,5.06,'#ecedc8')
 ellipse(g,-.13,-9.51,4.35,4.49,grad(g,-2,-13,2,-6,'#43b677','#00714c','#064939'))
 shape(g,'M-.12 -12.73C-1 -11.46 -2.4 -10.19 -2.4 -8.62C-2.4 -5.61 2.18 -5.91 2.18 -8.57Q2.18 -9.93 -.12 -12.73Z','#fffce9')
 arc(g,-1.47,-8.78,-1.39,-7.42,-.25,-7.59,'#a9c4b5',.47)
 // Bail and beech grip lie along the front when the pail has been set down.
 arc(g,-10.77,-16.14,-2,10.33,10.87,-16.64,'#342923',1.29)
 arc(g,-10.63,-16.14,-2,9.64,10.87,-16.64,'#d4ceb7',.65)
 shape(g,'M-5.37 -5.65Q-1.28 -3.43 4.6 -5.92L5.41 -3.87Q-.34 -1.36 -6 -3.58Z',
  grad(g,0,-5.72,0,-2.7,'#693519','#f9ae51','#713513'),'#56321b',.29)
 for(const side of [-1,1]){
  ellipse(g,side*10.83,-16.29,1.65,1.7,'#414249')
  ellipse(g,side*10.83-.2,-16.63,1.03,1.19,'#f0dba8')
 }
 ellipse(g,0,-21.2,12.8,4.75,'#282934')
 ellipse(g,0,-21.57,12.8,4.42,metal)
 ellipse(g,0,-21.58,11.97,3.89,grad(g,0,-25,0,-19,'#292f3e','#563c2d','#7e6451'))
 ellipse(g,0,-20.92,11.47,3.12,grad(g,0,-23,0,-17,'#fdf8e2','#fffffe','#efdbb0'))
 for(let j=0;j<14;j++){
  const a=j*1.52+t*.13
  ellipse(g,9.6*cos(a),-20.9+2.18*sin(a),.46+j%3*.17,.27+j%4*.08,j%2?'#e0c19891':'#fff')
 }
 const ripple=fract(t*.65)
 arc(g,-7.4*ripple,-20.99,.2,-20.68+2.8*ripple,7.4*ripple,-20.87,'#d4b79761',.41*(1-ripple))
 arc(g,-10.35,-23.77,-.14,-27.88,9.71,-23.96,'#fff8cd',.49)
 if(arrival>0)glint(g,-7.72,-24.71,2.62*arrival,'#fffde2')
 g.restore()
}

function visitor(g,p,act,t){
 if(act.visit<=.001)return
 const a=act.visit
 // The butterfly approaches from the rafters and briefly alights on the
 // nose. The last part of its trajectory is relative to the moving muzzle.
 const perch=act.perch
 const x=mix(91+7*sin(t*3.15),p.noseX+9.1,a)+(1-perch)*a*(12+5*cos(t*4.63))
 const y=mix(-110,p.noseY-7.29,a)-(1-perch)*a*(7.15+2.51*sin(t*4.7))
 const spread=.64+.34*mix(sin(t*28),sin(t*7.5),perch)
 g.save();g.translate(x,y);g.globalAlpha*=min(1,a*3)
 g.rotate(-.33+.17*sin(t*4.4))
 if(perch>.7)glow(g,.04,1,4.84,1.41,'#6f273490')
 for(const side of [-1,1]){
  g.save();g.scale(side*spread,1)
  shape(g,'M0 -.5Q2.2 -5.7 6.08 -5Q7.31 -2.12 3.55 -.1C6.1 3.4 1.51 4.38 .03 .69Z',
   grad(g,.62,-2,5,0,'#276798','#48d3fa','#2685ed','#203256'),'#152942',.53)
  arc(g,.17,-.15,2.62,-1.05,4.03,-.53,'#20375c',.36)
  arc(g,1,-1.87,2.54,-3,4.71,-3.65,'#b8edff',.41)
  ellipse(g,4.9,-3.01,.56,.51,'#fff6cb')
  ellipse(g,2.68,1.51,.48,.52,'#fcd579')
  arc(g,0,-1.67,.1,-3.44,1.73,-3.88,'#362039',.29)
  g.restore()
 }
 ellipse(g,0,.13,.52,2.28,'#261d32')
 ellipse(g,.1,-1.67,.66,.67,'#32273b')
 g.restore()
}
function breathCloud(g,p,light,act,t){
 const visible=light.cold*(1-act.bend)
 if(visible<.04)return
 for(let i=0;i<3;i++){
  const a=fract(t*.47+i*.048)
  const strength=gate(a,0,.12,.21,.47)*visible
  if(strength<.01)continue
  g.save();g.globalAlpha*=strength
  glow(g,p.noseX+9+a*35,p.noseY+4.7+sin(a*6)*2-a*13,2+18*a,1+12*a,'#fffde6b5')
  g.restore()
 }
}
function heart(g,x,y,k,alpha,angle){
 if(alpha<.01||k<=0)return
 g.save();g.translate(x,y);g.rotate(angle);g.scale(k,k);g.globalAlpha*=clamp(alpha)
 shape(g,'M0 5.27C-1.6 3.8 -6 .73 -5.93 -2.2C-5.84 -5.62 -1.96 -6.55 -.06 -3.29C2.67 -6.54 6.3 -5.31 6.1 -1.79Q6 .78 0 5.27Z',
  grad(g,-1,-5,1,5,'#ffb6a1','#ff6177','#eb2448','#c72242'),'#fff3c9',.65)
 arc(g,-4.52,-1.78,-4.29,-3.68,-2.5,-3.51,'#fffadc',.98)
 g.restore()
}
function brush(g,x,y,tilt,scale){
 if(scale<.04)return
 g.save();g.translate(x,y);g.rotate(tilt);g.scale(scale,scale)
 glow(g,.72,3.28,19.57,10.24,'#3f1915ba')
 // Tapered boar bristles and a lacquered beech rim.
 shape(g,'M-10 -1Q-.44 2.82 10 -1L10 4.7Q.3 9.38 -10 4.83Z',
  grad(g,0,.5,0,7.45,'#713a1c','#b17034','#f4c272','#e6a34d'),'#5d351a',.42)
 for(let j=0;j<21;j++){
  const d=j-10
  line(g,d*.93,1.22,d*.99+.19*sin(j),6.86-d*d*.024+.36*cos(j*3),j%2?'#ffeba2':'#7b4326a9',.38)
 }
 ellipse(g,0,.17,11.68,5.63,'#65371a')
 ellipse(g,0,-.67,11.72,5.71,grad(g,0,-5,0,4.2,'#f6c67a','#ffe1a4','#c36b2d'))
 ellipse(g,0,-1.72,11.44,5.16,'#9b4c21')
 ellipse(g,0,-2.14,11.18,5.27,grad(g,-2,-7,1,3,'#79c981','#198252','#075042'))
 arc(g,-8.44,-4.6,-3.3,-8.23,4.26,-6.31,'#c5e5ac',.67)
 // Leather palm strap with brass snaps.
 shape(g,'M-6.53 -.16C-7.52 -13 6.08 -13.6 6.74 -.16L4.32 1.34C4.62 -7.81 -5.05 -8.48 -4.41 1.35Z',
  grad(g,-6,-2,7,-1,'#663018','#e99848','#ffcc75','#ba5623','#75311c'),'#69371f',.5)
 arc(g,-5.79,-2.18,-4.91,-10.43,.72,-8.67,'#ffe4a6',.45)
 for(const sign of [-1,1]){
  ellipse(g,sign*5.54,.04,1.4,1.14,'#512819')
  ellipse(g,sign*5.57,-.27,1.12,.92,'#ffd367')
  ellipse(g,sign*5.53-.23,-.52,.56,.39,'#fff7dc')
 }
 g.restore()
}
function comfort(g,p,act,t,touch){
 if(act.love<.01)return
 const strength=act.love
 const age=act.age
 const moving=touch.hold
 // Brush the broad planes of the shoulder. A touch on the face instead gets
 // a little glow under the finger, leaving the expression unobstructed.
 const direct=touch.direct,x=direct?touch.x:-12.2+8.9*sin(age*4.63)
 const y=direct?touch.y:-46.44+4.5*cos(age*4.63)
 const body=touch.zone!=='head'&&x>=-41&&x<=11&&y<-27&&y>-66
 if(body&&moving&&!act.still){
  const sway=direct ? .12*sin(7*t):.16*cos(age*4.63)
  const follow=direct&&!moving?ramp(age/.53)*strength:0
  const u=clamp(x+6.12*follow*sin(age*4.32),-38,6.7)
  const w=clamp(y+2.61*follow*cos(age*4.32),-63,-31)
  brush(g,u,w-1.23,-.22+sway,.92*strength)
 }else if(direct&&!act.still){
  g.save();g.globalAlpha*=strength
  glow(g,x,y,9.37,8.9,'#fff7b580');g.restore()
 }
 if(!act.still)for(let j=0;j<5;j++){
  const f=fract(t*1.33+j*.216)
  const r=sin(f*PI)*strength
  glint(g,x+(j%2?1:-1)*(4+10*f)*cos(j*.6),y-1-f*11,1.49*r,'#fff9c9')
 }
 // Keep the hearts beside the ears, inside even a low mobile card.
 for(let i=0;i<3;i++){
  const f=act.still ? .31+i*.13:fract((moving?t:age)*.61+i*.33)
  const alpha=act.still?1:sin(f*PI)*strength
  const tx=i===1?p.hx-28+f*5:p.hx+27+(i?9:0)+sin(f*PI)*3
  const ty=i===1?p.hy-10-f*18:p.hy-8-f*22
  heart(g,tx,max(-85,ty),i===0 ? .9:.52,alpha,i===1?-.23:.16)
 }
}

// Choreography only. All cycles are deterministic functions of elapsed visible
// time, the cow's temperament and the state provided by the game.
function routine(v){
 const {time:t,cow,light,touch,still,fed,milked,aim}=v
 const seed=(cow.id||0)*1.217
 const tempo=[1.04,1.13,.83,1.2][cow.temper]||1
 const f=t*tempo,phase=f+seed
 const age=max(0,t-touch.at)
 const scritch=touch.direct?gate(age,.01,.17,.24,.69):0
 const love=still?+(touch.hold||age<1):gate(age,-.23,.16,1.37,2.46)
 const deep=max(ramp((light.night-.37)/.59),ramp((light.hour-19)/1.92))
 const sleep=deep*(still?1:ramp((t-.29)/2.48))*(1-love)
 const calm=(1-sleep)*(1-love)
 const breakfast=fed&&!milked
 const meal=breakfast?(still?1.8:(max(0,t-(v.cared?1.32:0))*tempo)%10.6):-1
 const bite=gate(meal,.81,1.42,3.29,4.26)*calm
 const bend=gate(meal,.07,1.24,3.41,4.97)*calm
 const sprig=gate(meal,2.99,3.61,5.19,6.54)*calm
 const chew=(.5+.5*sin(phase*7.11))*(.22*pulse(phase*.91,4)+.97*gate(meal,1,1.62,5.39,6.73))*calm
 const look=calm*(1-bend)
 const lick=still?0:(milked?gate(f%12,1.75,2.12,2.23,2.55):gate(meal,6.68,7.07,7.18,7.44))*look
 const flight=(f+(breakfast?16.25:3.16))%18
 const clearDay=light.night<.46&&!light.winter&&light.wet<.15
 const visit=!still&&clearDay?gate(flight,5.2,6.83,9.07,10.32)*look:0
 const perch=gate(flight,6.79,7.77,8.47,9.21)*visit
 const tickle=gate(flight,8.1,8.38,8.58,8.94)*visit
 const search=pulse(phase*.73+.63,5)*look*(1-visit)*ramp((t-.2)/.6)
 const fidget=pulse(phase*1.04+2.17,5)*look
 const pace=cow.temper===3?1.14:cow.temper===2 ? .71:.95
 const gaze=still?0:aim.mix*(1-sleep)
 const curiosity=cow.temper===1?1.38:1
 const gazeX=clamp((aim.x-34)/36,-1,1)*gaze
 const gazeY=clamp((aim.y+58)/28,-1,1)*gaze
 const nuzzle=touch.direct?clamp((touch.x-31)/36,-1,.98):-.72
 const snuggle=(cow.temper===0?1.12:1)*love
 const glance=still?0:clamp(search*(.64+.24*curiosity)+.5*max(0,-gazeX)*look+.56*max(0,-nuzzle)*love)
 const happy=still?0:love*max(scritch,gate(age,.06,.4,1.25,1.91))
 const pause=gate(meal,.16,.81,3.51,4.13)
 const inhale=.84*mix(sin(t*2.18+seed),sin(t*1.41+seed),sleep)+.16*sin(.84*t+seed)
 const chewLift=chew*.9
 const cue={
  sleep,breath:inhale,joy:love,chew,lick,milked,glance,
  close:max(happy,tickle*.91,fidget*.17),
  yaw:-.86*search*curiosity+.71*visit+.44*gazeX+.61*nuzzle*love,
  gazeX:.82*gazeX+.8*visit-.57*search,
  gazeY:.91*gazeY+.76*bend+.44*perch,
  tilt:-.15*search+.34*glance+.04*fidget+.08*sleep-.19*visit+.11*tickle+.15*nuzzle*love+.042*sin(phase*2.2)+.044*gazeY,
  dx:1.12*nuzzle*scritch-4.46*search*curiosity-2.56*glance+2.16*visit+4.5*nuzzle*snuggle+1.67*gazeX+1.4*bend-3.6*sleep,
  dy:-scritch*(touch.zone==='head'?2.23:1)+1.43*sin(phase*1.17)*pace+2.05*glance+2.58*fidget-.93*lick+sleep*5.75-visit*1.9-tickle*1.83-1.99*love+chewLift+.61*gazeY,
  ear:-.24*search+.1*fidget+.15*pause+.19*sleep-.19*love+.33*scritch*sin(age*21)+.21*tickle*sin(phase*18),
  bell:.16*visit+.13*bend+.08*sin(phase*2)+.23*love*sin(age*6.38)-.17*gate(meal,3.51,4.17,4.66,5.43),
  step:pulse(phase*.92+1.69,18)*look*pace+.56*love*gate(age,0,.42,.71,1.38),
  backStep:pulse(phase*.78+4.26,18)*calm*.74,
  swish:.11*sin(phase*.81)+.33*love*sin(age*4.74)
 }
 const drop=bend*(.604+.035*sin(phase*4.21)+.016*sin(phase*7.11))
 return {age,still,cue,love,bend,bite,drop,meal,sprig,visit,perch}
}
function render(v){
 const {g,view:c,time:t,cow,light,still}=v
 if(!c)return
 const act=routine(v)
 g.save()
 g.setTransform(1,0,0,1,0,0)
 g.drawImage(v.backing,0,0)
 air(g,c,light,t)
 local(g,c)
 glow(g,-8.8,-.31,64,9.9,'#5e240f84')
 glow(g,-25.58,1.38,47,5.5,'#61231253',-.033)
 const feeding=v.fed&&!v.milked
 if(feeding)breakfast(g,cow,act.bite,t)
 const p=PastureArt.cow(g,cow.id||0,0,0,1,t,1,0,act.drop,0,0,cow,'idle',act.cue)
 v.pose=p
 if(!still)breathCloud(g,p,light,act,t)
 if(feeding){
  mouthful(g,p,act)
  manger(g)
 }
 if(v.milked)pail(g,t,still ? .53:pulse(t*1.55+.19,15))
 if(light.night>.1){
  barnSpace(g,c)
  wash(g,grad(g,593,113,534,555,'#f6b64b','#271e48','#161937'),light.night*.13)
  local(g,c)
 }
 visitor(g,p,act,t)
 comfort(g,p,act,t,v.touch)
 g.restore()
}
// Body and face hit zones follow the moving pose. The ground, lantern,
// feed box and milk pail never trigger care by themselves.
function hit(v,x,y){
 const p=v.pose
 if(!p)return false
 const oval=(a,b,w,h)=>((x-a)/w)**2+((y-b)/h)**2<=1
 // Use the rotated skull and muzzle, rather than the bounding rectangle.
 const dx=x-p.hx,dy=y-p.hy,u=dx*cos(p.tilt)+dy*sin(p.tilt),w=dy*cos(p.tilt)-dx*sin(p.tilt)
 if((u/17.8)**2+(w/19.2)**2<=1||oval(p.noseX,p.noseY,14.9,10.08))return 'head'
 if(((abs(u)-20.5)/5.95)**2+((w+9.9)/4.4)**2<=1)return 'head'
 // Never treat hooves, the udder or the dangling bell as the flank.
 const z=y+p.lift
 if(z<-24&&(oval(-9.08,-45.21-p.lift,35.1,21.9)||oval(-31,-51-p.lift,12.61,15.8)||
     oval(13.44,-45.3-p.lift,12.15,17.36)))return 'body'
 return false
}

let live=null,handoff=null
function destroy(){
 if(!live)return
 const v=live
 live=null
 if(v.frame)v.win.cancelAnimationFrame(v.frame)
 v.resize?.disconnect();v.visibility?.disconnect()
 v.image.onload=v.image.onerror=null
 for(const remove of v.cleanup)remove()
 v.canvas.remove()
}
function mount(host,cow,options={}){
 destroy()
 if(!host||!cow)return
 const doc=host.ownerDocument,win=doc.defaultView||globalThis
 const canvas=doc.createElement('canvas'),backing=doc.createElement('canvas')
 canvas.style.cssText='display:block;position:absolute;inset:0;width:100%;height:100%;filter:none;touch-action:pinch-zoom;user-select:none;-webkit-user-select:none'
 canvas.setAttribute('role','img')
 canvas.setAttribute('aria-label',(cow.name||'Корова')+(options.milked?' после дойки':options.fed?' за завтраком':' в коровнике'))
 host.appendChild(canvas)
 const still=!!options.reduce
 const previous=!options.calm&&options.pet&&handoff?.id===cow.id&&Date.now()-handoff.time<1250?handoff:null
 handoff=null
 const v=live={canvas,backing,cow,win,still,frame:0,time:0,cared:!!options.pet,
  g:canvas.getContext('2d'),fed:!!options.fed,milked:!!options.milked,
  light:lighting(options.climate),cleanup:[],image:new win.Image(),ready:false,
  aim:{x:32,y:-53,targetX:32,targetY:-53,mix:0,to:0},touch:{x:previous?.x??-11,y:previous?.y??-48,
   direct:!!previous,zone:previous?.zone,hold:false,at:options.pet&&!options.calm?(previous?-.22:0):-100}}
 const listen=(target,event,fn)=>{
  target.addEventListener(event,fn)
  v.cleanup.push(()=>target.removeEventListener(event,fn))
 }
 function fit(force=false){
  if(live!==v)return
  const w=host.clientWidth,h=host.clientHeight
  if(!(w>0&&h>0))return
  const density=min(win.devicePixelRatio||1,2.75,2048/w,1280/h)
  const width=max(1,round(w*density)),height=max(1,round(h*density))
  const resize=!v.view||width!==canvas.width||height!==canvas.height
  if(!force&&!resize&&v.cssWidth===w)return
  if(resize){
   canvas.width=backing.width=width
   canvas.height=backing.height=height
  }
  v.cssWidth=w
  v.view=geometry(width,height,w,v.fed&&!v.milked)
  plate(backing.getContext('2d'),v.view,v.light,v.ready?v.image:null)
  render(v)
 }
 function queue(){
  if(live===v&&!still&&!v.offscreen&&!doc.hidden&&!v.frame)v.frame=win.requestAnimationFrame(frame)
 }
 let last=null
 function frame(now){
  v.frame=0
  if(live!==v||v.offscreen||doc.hidden)return
  if(host.isConnected===false){destroy();return}
  // The scenery is baked on load and resize, and card animation runs only
  // while visible. On a reduced-motion device it draws on input alone.
  if(last==null)last=now
  const delta=now-last
  if(delta>=32){
   last=now
   const dt=min(.1,delta*.001)
   v.time+=dt
   v.aim.mix=mix(v.aim.mix,v.aim.to,1-exp(-dt*7.3))
   v.aim.x=mix(v.aim.x,v.aim.targetX,1-exp(-dt*12))
   v.aim.y=mix(v.aim.y,v.aim.targetY,1-exp(-dt*12))
   render(v)
  }
  queue()
 }
 function location(e){
  if(!v.view||e.isPrimary===false)return
  const r=canvas.getBoundingClientRect()
  if(!r.width||!r.height)return
  const x=((e.clientX-r.left)*canvas.width/r.width-v.view.x)/v.view.k
  const y=((e.clientY-r.top)*canvas.height/r.height-v.view.y)/v.view.k
  return {x,y,zone:hit(v,x,y)}
 }
 function hover(e){
  const p=location(e)
  if(!p)return
  const a=v.aim,d=v.drag
  a.targetX=p.x;a.targetY=p.y;a.to=1
  canvas.style.cursor=p.zone?(d?'grabbing':'grab'):'default'
  if(!d||d.id!==e.pointerId)return
  // Leaving the silhouette breaks the path. A stroke cannot be made up
  // of two tiny contacts separated by a long trip across the scenery.
  if(!p.zone){
   d.previous=null;d.distance=0
   return
  }
  if(!d.previous){
   d.previous=d.origin=p
   return
  }
  const segment=hypot(p.x-d.previous.x,p.y-d.previous.y)
  if(segment<.46)return
  const mid=hit(v,(p.x+d.previous.x)*.5,(p.y+d.previous.y)*.5)
  d.previous=p
  if(!mid){d.distance=0;d.origin=p;return}
  d.distance+=segment
  const reach=hypot(p.x-d.origin.x,p.y-d.origin.y)
  const time=Number.isFinite(e.timeStamp)?e.timeStamp:v.time*1000
  const enough=d.active?d.distance>=14:d.distance>=6.8&&reach>=4.25
  if(enough&&time-d.last>=430){
   d.active=true;d.last=time;d.distance=0;d.origin=p
   v.touch={x:p.x,y:p.y,zone:p.zone,at:v.time-.1,direct:true,hold:true}
   // One audio cue per distinct rub. Rewards are handled only on release.
   options.onStroke?.(cow.id,p.zone)
   if(live!==v)return
  }
  if(!d.active)return
  const u=v.touch
  u.x=p.x;u.y=p.y;u.zone=p.zone
  if(still)render(v)
 }
 function start(e){
  if(e.button!==0||v.drag)return
  const p=location(e)
  if(!p?.zone)return
  v.drag={previous:p,origin:p,id:e.pointerId,distance:0,active:false,last:-Infinity}
  canvas.style.cursor='grabbing'
  canvas.setPointerCapture?.(e.pointerId)
 }
 function release(e,cancelled){
  const d=v.drag
  if(!d||d.id!==e.pointerId)return
  v.drag=null
  const p=cancelled?null:location(e)
  canvas.style.cursor=p?.zone?'grab':'default'
  if(e.pointerType!=='mouse')v.aim.to=0
  if(!d.active){
   if(!p?.zone)return
   if(options.tapPet&&!v.cared&&options.onPet){
    options.onTap?.(cow.id)
    v.cared=true
    handoff={id:cow.id,x:p.x,y:p.y,zone:p.zone,time:Date.now()}
    options.onPet(cow.id)
   }else options.onTouch?.(cow.id)
   return
  }
  const u=v.touch
  u.hold=false
  // A nuzzling animal can move out from under a stationary fingertip.
  if(!p||(!p.zone&&hypot(p.x-u.x,p.y-u.y)>6)){
   u.at=-100
   if(still)render(v)
   return
  }
  u.at=max(u.at,v.time-.43)
  if(still)render(v)
  // The controller may immediately replace the card after the first pet.
  // Carry only the position across that synchronous remount, never game data.
  if(!v.cared&&typeof options.onPet==='function'){
   v.cared=true
   handoff={id:cow.id,x:u.x,y:u.y,zone:u.zone,time:Date.now()}
   options.onPet(cow.id)
  }
 }
 listen(canvas,'pointerdown',start)
 listen(canvas,'pointermove',hover)
 listen(canvas,'pointerup',e=>release(e,false))
 listen(canvas,'pointercancel',e=>release(e,true))
 listen(canvas,'lostpointercapture',e=>release(e,true))
 listen(canvas,'pointerleave',()=>{v.aim.to=0})
 function focus(){
  if(live!==v)return
  last=null
  if(doc.hidden||v.offscreen){
   if(v.drag)release({pointerId:v.drag.id},true)
   if(v.frame)win.cancelAnimationFrame(v.frame)
   v.frame=0
  }else{fit();queue()}
 }
 listen(doc,'visibilitychange',focus)
 if(!still&&win.IntersectionObserver){
  v.visibility=new win.IntersectionObserver(entries=>{
   v.offscreen=!entries[entries.length-1].isIntersecting
   focus()
  })
  v.visibility.observe(host)
 }
 if(win.ResizeObserver){
  v.resize=new win.ResizeObserver(()=>fit())
  v.resize.observe(host)
 }
 listen(win,'resize',()=>fit())
 v.image.onload=()=>{if(live===v){v.ready=true;fit(true)}}
 v.image.onerror=()=>{if(live===v){v.ready=false;fit(true)}}
 v.image.src=options.barn||win.embedded?.barn||'assets/barn.webp'
 if(v.image.complete&&v.image.naturalWidth>0)v.ready=true
 // The cow picker already loaded the 720px barn. Keep that painting if
 // the visit is short, or if the larger background fails to decode.
 if(options.detail&&win.setTimeout){
  const detail=new win.Image()
  const upgrade=()=>{
   if(live!==v||detail.src||doc.hidden)return
   detail.fetchPriority='low';detail.decoding='async'
   detail.onload=()=>{
    if(live!==v)return
    v.image.onload=v.image.onerror=null
    v.image=detail;v.ready=true;fit(true)
   }
   detail.src=options.detail
  }
  const delay=win.setTimeout(upgrade,1250)
  const fallback=v.image.onerror
  v.image.onerror=()=>{fallback();upgrade()}
  v.cleanup.push(()=>{win.clearTimeout(delay);detail.onload=null})
 }
 fit();queue()
 return {destroy(){if(live===v)destroy()}}
}
// Accessible replay for players who cannot swipe. Only the first care
// action goes to the simulation. This repeats the expression in place.
function nuzzle(id){
 const v=live
 if(!v||v.cow.id!==id||!v.cared||v.drag)return false
 v.touch={x:-11,y:-48,direct:false,hold:false,at:v.time}
 if(v.still)render(v)
 return true
}
return {mount,destroy,nuzzle}
})()
