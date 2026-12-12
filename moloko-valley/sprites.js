// Artwork is expressed in world units at the canvas' current pixel density.
// Only immutable contours are cached. Joints and facial expressions are evaluated
// each frame, with no timers, state writes or calls to the simulation's RNG.
const PastureArt=(()=>{
'use strict'
const {PI,sin,cos,abs,min,max,pow,floor,hypot,atan2}=Math
const tau=PI*2
const limit=a=>max(0,min(1,a))
const smooth=a=>{const f=limit(a);return f*f*(3-2*f)}
const pulse=(v,n)=>pow(max(0,cos(v)),n)
const geometry=new Map()
function path(d){
 let p=geometry.get(d)
 if(!p){p=new Path2D(d);geometry.set(d,p)}
 return p
}
let g
function paint(d,color,edge,width=1){
 const p=path(d)
 if(color){g.fillStyle=color;g.fill(p)}
 if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke(p)}
}
function fill(ink){g.fillStyle=ink;g.fill()}
function stroke(ink,w){g.strokeStyle=ink;g.lineWidth=w;g.stroke()}
function oval(x,y,w,h,ink,angle=0){
 g.beginPath();g.ellipse(x,y,w,h,angle,0,tau);fill(ink)
}
function line(x,y,a,b,ink,l=1){
 g.beginPath();g.moveTo(x,y);g.lineTo(a,b);stroke(ink,l)
}
function arc(x,y,c,d,a,b,ink,l=1){
 g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(c,d,a,b);stroke(ink,l)
}
function stops(gradient,colors){
 colors.forEach((c,i)=>gradient.addColorStop(i/(colors.length-1),c))
 return gradient
}
const grad=(x,y,X,Y,...colors)=>stops(g.createLinearGradient(x,y,X,Y),colors)
const spot=(x,y,r,...colors)=>stops(g.createRadialGradient(x,y,0,x,y,r),colors)
const glows=new WeakMap()
function soft(x,y,a,b,ink,angle=0){
 g.save();g.translate(x,y);if(angle)g.rotate(angle);g.scale(a,b)
 let paints=glows.get(g)
 if(!paints){paints=new Map();glows.set(g,paints)}
 let shader=paints.get(ink)
 if(!shader){shader=spot(0,0,1,ink,ink.slice(0,7)+'00');paints.set(ink,shader)}
 oval(0,0,1,1,shader);g.restore()
}
function shade(x,y,a,b){soft(x,y,a,b,'#1a280da8')}


// Mobile viewports can show a dozen animals at once. Reuse the small, fixed
// paint layers at 3 px per unit, while preserving every live joint, expression
// and contour. Closeups render directly at the requested pixel density.
// Keys are limited to six breeds, four coats and fixed equipment variants.
const layers=new Map()
let bake=false, canBake=typeof OffscreenCanvas==='function'
function densityAt(k){
 // Include the camera and display resolution, including rotated route canvases.
 const m=g.getTransform?.()
 if(!m)return k
 const axis=max(hypot(m.a||0,m.b||0),hypot(m.c||0,m.d||0))
 return (axis||1)*k
}
function layer(key,x,y,w,h,draw){
 if(!bake)return draw()
 let piece=layers.get(key)
 if(!piece){
  const target=g
  try{
   const tile=new OffscreenCanvas(w*3,h*3)
   g=tile.getContext('2d')
   g.scale(3,3);g.translate(-x,-y)
   g.lineCap='round';g.lineJoin='round'
   draw()
   piece=tile.transferToImageBitmap?.()||tile
   layers.set(key,piece)
  }catch{
   // Some embedded browsers expose OffscreenCanvas without a 2D context.
   canBake=bake=false
  }finally{g=target}
  if(!piece)return draw()
 }
 g.drawImage(piece,x,y,w,h)
}
// Each breed has four pigment recipes, four different spot shapes, a face,
// ears and a silhouette. Pigments run from sunlit fur to deep occlusion.
const coats=[
 // Holstein, Jersey, Ayrshire, Simmental, Kholmogory, Yaroslavl
 [['#62637a','#303040','#171720','#141326'],['#645968','#302937','#1e1720','#221627'],['#72687a','#393647','#201c26','#181627'],['#536375','#292f3e','#161621','#161626']],
 [['#ffda89','#e9a356','#b46a31','#72351b'],['#ffeeb0','#f1bd74','#bd804c','#804b28'],['#e7af73','#bd7744','#864528','#522a21'],['#dfb98a','#b58a5c','#8f6139','#583727']],
 [['#fbab66','#c16238','#8e3b22','#552220'],['#c47e59','#8e4227','#5f291c','#42201c'],['#ed8e53','#bb4c2c','#832e22','#52211c'],['#b76e50','#873525','#56261d','#351b19']],
 [['#ffd488','#df9041','#b9662c','#85391d'],['#ffa965','#cd6234','#993e1d','#662c19'],['#ffdc9f','#e4a356','#b57639','#7d4423'],['#fdc08b','#c57849','#a35436','#6e3928']],
 [['#656773','#313843','#1d1f28','#151320'],['#63617a','#33303c','#201c29','#141120'],['#706970','#433b3c','#272224','#201a21'],['#78869b','#495565','#28313e','#181f2c']],
 [['#5f5861','#2b252b','#141218','#17101d'],['#6d7086','#2c3342','#1b1b24','#0b101b'],['#664f53','#332126','#1f1519','#191221'],['#58555f','#29272e','#17161e','#10111a']]
]
const straps=[
 ['#ff9272','#e04e36','#96231f'],['#66ddc2','#119b80','#056252'],
 ['#8bbdff','#3273cb','#1a478c'],['#ff9db3','#dd4675','#92325d'],
 ['#c5a3ff','#8b6dce','#4d3689'],['#fff385','#f2ab20','#b86419']
]
const marks=[
 // Black and white. Sinuous borders look organic even when zoomed in.
 [
  'M-51 -81H-24C-12 -65 -22 -61 -16 -54C-9 -45 -13 -39 -19 -39C-27 -39 -23 -29 -33 -31Q-43 -35 -50 -33ZM3 -76C1 -69 -8 -66 -2 -57C4 -49 -8 -41 -1 -36C7 -32 8 -40 16 -35Q28 -29 32 -44L36 -74Z',
  'M-51 -74H-20Q-25 -68 -20 -60C-17 -55 -26 -51 -22 -42C-16 -28 -30 -25 -36 -23Q-46 -26 -49 -35ZM-5 -78C-10 -66 -15 -63 -10 -50C-5 -37 2 -48 6 -41Q7 -31 22 -30L37 -42V-77Z',
  'M-45 -74H-25C-31 -62 -18 -62 -23 -53C-31 -41 -16 -39 -26 -32C-30 -30 -40 -36 -48 -43ZM-14 -73C-9 -62 -21 -56 -14 -49C-10 -44 -5 -54 -3 -46C-2 -31 15 -25 19 -31C24 -39 23 -57 32 -60V-74Z',
  'M-50 -67C-33 -64 -40 -53 -32 -51C-22 -50 -23 -40 -31 -39C-39 -38 -34 -28 -41 -26L-53 -33ZM-34 -76C-30 -66 -19 -67 -20 -57C-22 -47 -12 -42 -5 -51C3 -61 -6 -64 -5 -75ZM8 -75C14 -62 1 -59 4 -53C12 -42 -1 -34 15 -28L36 -38V-79Z'
 ],
 // Fawn with a lighter saddle and darker extremities
 [
  'M-54 -79H34V-27C20 -28 19 -20 11 -26C4 -32 -9 -23 -20 -28Q-42 -30 -48 -23Z',
  'M-54 -79H34V-26C20 -21 9 -18 1 -23C-8 -29 -22 -22 -31 -26L-48 -17Z',
  'M-54 -79H34V-21L8 -24Q-10 -22 -29 -22L-50 -30Z',
  'M-54 -79H34V-25C20 -26 17 -30 7 -26C-8 -21 -20 -26 -29 -22L-48 -20Z'
 ],
 // Mahogany splashes and speckles
 [
  'M-48 -74H-19C-23 -65 -33 -64 -34 -55C-31 -42 -42 -48 -41 -38Q-42 -29 -48 -27ZM-15 -76Q-18 -65 -24 -61C-30 -54 -14 -54 -19 -43C-22 -34 -10 -29 -5 -34C4 -40 -2 -47 4 -51C12 -61 4 -70 9 -74ZM15 -76C10 -64 17 -54 10 -48C4 -43 9 -36 22 -38L34 -41V-72Z',
  'M-47 -71C-35 -63 -34 -70 -32 -60C-35 -51 -24 -50 -27 -40Q-30 -32 -40 -34L-49 -26ZM-25 -75C-32 -63 -21 -59 -16 -61C-11 -54 -5 -54 -4 -61Q-4 -66 5 -75ZM14 -76C14 -62 -1 -58 2 -51C8 -41 -5 -33 11 -31Q30 -26 35 -48L35 -76Z',
  'M-46 -75H-1C-10 -66 -19 -64 -16 -55C-8 -40 -19 -47 -20 -40C-23 -34 -38 -40 -36 -29L-48 -27ZM15 -75C21 -60 3 -64 7 -52C11 -47 0 -45 2 -41Q6 -36 22 -37L35 -54V-78Z',
  'M-42 -77C-29 -71 -32 -63 -28 -57C-19 -47 -33 -47 -32 -38C-32 -28 -45 -30 -47 -24ZM-19 -75C-26 -67 -17 -59 -19 -55C-22 -49 -11 -42 -6 -51C2 -63 1 -53 8 -48C14 -42 19 -49 32 -42V-80Z'
 ],
 // Light shoulder belt, white face
 [
  'M-51 -75H-2C-7 -59 -3 -44 1 -37C4 -28 -2 -28 -6 -30C-9 -34 -16 -27 -22 -30C-28 -33 -32 -22 -46 -23ZM14 -73Q7 -54 19 -33L36 -32V-79Z',
  'M-50 -78H8C1 -67 -6 -55 2 -47C11 -36 -2 -29 -8 -32C-21 -37 -27 -24 -47 -27ZM23 -78Q11 -49 27 -37L37 -68Z',
  'M-47 -74H-10C-7 -66 -13 -50 -10 -43C-6 -33 -15 -27 -23 -32Q-34 -38 -46 -26ZM12 -74Q2 -47 12 -36L37 -34V-73Z',
  'M-52 -78H-32Q-23 -65 -30 -31L-48 -24ZM-23 -75Q-18 -59 -22 -42C-24 -32 -13 -27 -6 -33Q-3 -40 1 -48Q-5 -61 3 -75ZM18 -77Q7 -51 18 -30L32 -40V-81Z'
 ],
 // Large dark shields
 [
  'M-54 -75H-28C-32 -68 -22 -55 -28 -46C-35 -35 -22 -25 -41 -21L-49 -16ZM-15 -74C-11 -62 -22 -42 -13 -33C-6 -26 0 -31 9 -28Q19 -26 27 -17L35 -74Z',
  'M-53 -75H-11C-7 -66 -17 -58 -14 -49C-4 -35 -10 -28 -21 -31Q-41 -36 -52 -18ZM7 -77Q-6 -57 6 -46Q12 -38 8 -27L36 -23V-77Z',
  'M-48 -73H-20C-15 -61 -36 -52 -23 -45C-15 -32 -31 -25 -44 -23ZM-2 -73C-3 -64 -21 -54 -13 -46C-8 -41 -2 -36 -6 -29Q7 -32 19 -23L36 -29V-78Z',
  'M-53 -76H4C8 -55 -9 -57 -7 -47C-4 -37 -14 -40 -18 -32Q-29 -23 -47 -27ZM21 -76C11 -63 18 -52 11 -44Q4 -34 10 -21L33 -23V-79Z'
 ],
 // Nearly solid with pale underbelly and socks
 [
  'M-55 -77H36V-21C17 -22 2 -25 -14 -24Q-35 -21 -47 -20Z',
  'M-55 -77H36V-27C14 -22 8 -24 0 -26Q-13 -31 -29 -23L-49 -20Z',
  'M-55 -78H35V-19Q0 -23 -17 -24Q-29 -28 -51 -25Z',
  'M-55 -76H35V-25C22 -27 13 -19 3 -25Q-6 -30 -25 -25Q-45 -20 -53 -20Z'
 ]
]
const blazes=[
 ['M-22 -23H-1C4 -14 -6 -15 -3 -8C-1 0 -6 5 -12 6L-23 5Z','M3 -23C8 -14 1 -10 5 -4Q9 5 19 3L24 -24Z','M-23 -22H-7C-7 -15 -3 -15 -5 -8C-8 -1 -4 6 -14 7Q-23 6 -23 0ZM4 -21C1 -10 9 -10 6 -3Q7 3 20 1V-20Z','M-24 -20H5Q0 -12 -9 -11C-17 -10 -10 4 -23 5Z'],
 ['M-24 -24H24V11Q13 13 10 4Q6 -2 2 1Q-1 -3 -4 4Q-13 14 -23 12Z','M-24 -24H24V10Q13 12 9 3Q4 -2 0 -10Q-5 0 -9 4Q-14 13 -23 11Z','M-24 -24H24V11L12 9Q10 1 1 -2Q-7 0 -10 8L-24 11Z','M-24 -24H24V9L12 8Q9 0 3 3Q0 1 -3 2Q-13 11 -24 11Z'],
 ['M-22 -20H-7Q-10 -9 -6 -5Q-2 2 -18 5ZM6 -20Q0 -13 6 -10Q8 1 20 5V-21Z','M5 -22C6 -8 1 -7 8 -3C10 2 11 7 21 4V-24Z','M-22 -21H-6Q-2 -12 -13 -8Q-11 1 -21 3ZM13 -22C6 -12 14 -8 10 -3Q6 3 20 5L23 -22Z','M-23 -20H-6C-6 -8 -4 -10 -4 -4C-2 5 -18 6 -23 4Z'],
 ['M13 -19Q23 -6 17 3L23 -5V-25Z','M-24 -23H-10Q-18 -12 -11 -7Q-11 1 -21 1Z','M-24 -22H-9L-20 -4ZM12 -23Q10 -10 24 -4L24 -22Z','M-24 -22H-12L-20 -10ZM13 -23C11 -15 15 -12 12 -7Q14 -2 23 -3V-24Z'],
 ['M-23 -22H-4C-11 -13 3 -10 -6 1Q-16 8 -22 5ZM8 -23Q2 -12 7 -6Q4 2 21 5V-20Z','M-23 -21H-1Q2 -14 -5 -6Q-5 3 -12 2Q-18 2 -21 7ZM11 -22Q4 -9 17 0L24 7V-21Z','M-23 -20H-8C-6 -12 -2 -10 -5 0Q-8 7 -23 7ZM3 -23Q11 -12 5 -5Q5 4 22 6V-22Z','M-21 -21H-9Q-5 -17 -11 -8Q-15 1 -20 2ZM3 -21Q2 -12 5 -6Q3 4 19 6L23 -23Z'],
 ['M-14 -5Q-9 -14 -4 -8C1 0 -7 6 -12 4Q-17 2 -14 -5ZM6 -8Q11 -12 15 -6Q19 4 11 4Q4 4 6 -8Z','M-16 -4Q-14 -13 -5 -9C0 -4 -4 4 -11 4Q-17 4 -16 -4ZM7 -8Q15 -13 16 -4Q16 6 10 4Q5 3 7 -8Z','M-16 -3Q-11 -15 -5 -7C0 -2 -5 5 -11 4Q-17 3 -16 -3ZM6 -8Q11 -11 16 -6Q19 1 12 3Q5 3 6 -8Z','M-15 -6C-6 -15 -1 -8 -5 0Q-9 7 -16 3ZM6 -9C12 -13 18 -6 15 2Q6 7 6 -9Z']
]

// A planted hoof travels backwards at a constant speed relative to the body.
// During swing it clears the grass and reaches forward. The ankle, knee and
// shoulder only inherit part of the hoof travel, so the legs bend naturally.
function hoofPose(phase,walk,rear,far,lift){
 const u=phase/tau-floor(phase/tau)
 const isDown=u<.6, swing=(u-.6)/.4
 const step=walk*(isDown?8.7-29*u:17.4*(smooth(swing)-.5))
 const rise=isDown?0:walk*sin(swing*PI)**2*(rear?6.9:6)
 const base=rear?(far?-24:-34):(far?10:19)
 const x=base+step, y=(far?-7:-3)-rise+lift
 const knee=base+(rear?-2.6:.35)+step*.46+rise*(rear?-.18:.65)
 const ky=(far?-19.5:-16.45)+lift*.5-rise*.51
 return {x,y,knee,ky,rear,far,rise}
}
// Start at the outside of an upper leg and trace around the hoof and back.
// For the hind leg the trace starts on the inside so the torso is one path.
function traceLeg(leg){
 const {x,y,knee:a,ky:b,rear}=leg
 if(rear)g.bezierCurveTo(-20,-21,a+4,b-7,a+4,b)
 else g.bezierCurveTo(24,-27,a+3.9,b-4,a+3.8,b)
 g.bezierCurveTo(a+3.55,b+5,x+2.2,y-6,x+3.2,y-2.7)
 g.quadraticCurveTo(x+4.25,y-1,x+3.75,y+.8)
 g.lineTo(x-3.9,y+.8)
 g.quadraticCurveTo(x-4.3,y-2.8,x-3.5,y-3.4)
 g.bezierCurveTo(x-2.8,y-7,a-(rear?3.25:2.85),b+4,a-(rear?4.3:3.72),b+1)
 if(rear)g.bezierCurveTo(a-5,b-3,-37,-22,-40,-31)
 else g.bezierCurveTo(a-4.5,b-4,11.5,-21.5,10.1,-28)
}
function legShading(leg,breed,p,detail){
 const {x,y,knee:a,ky:b,rear,far,rise}=leg
 if(detail){
  g.save();g.clip()
  // The fetlock and the lower cannon are shaded as a single cylinder.
  if(!far){
   if(breed===1)soft(a,b,9,22,p[2]+'f3')
   if(breed===5&&rear)soft(a,b-7,10,10,p[1]+'e6')
   soft(a-3,b+1,5,13,'#74412d62')
  }
  soft((a+x)*.5-.86,(y+b)*.5,3.35,10.6,'#ffface83',(a-x)*.077)
  soft(x+2.55,y-1.83,4.73,10,'#57272d70',(a-x)*.061)
  if(!far){
   arc(a+1.7,b+2,x+.6,y-7,x+2,y-3,'#fffde26e',.72)
   arc(a-3.2,b-1,a-1,b+1,a+2,b-.5,'#87594335',.72)
   oval(a+.7,b-2,1.3,1.65,'#fffde139',.28)
  }
  g.restore()
 }else if(!far){
  soft(a-1.7,b,2.6,4.5,'#fff1be63')
 }
 g.save();g.translate(x,y);g.rotate(rise*.047)
 layer(far?'back-hoof':'hoof',-6,-4,13,9,()=>{
  paint('M-3.9 -1.9Q-.6 -3 3.25 -2Q4.84 -1 5.52 2.58C3.3 3.9 -2.65 3.67 -4.25 3Q-4.74 .83 -3.9 -1.9Z',
   grad(-3,-2,-1,3,far?'#4e3d41':'#8c7061','#463335','#221b24','#17131b'),'#28191f',.51)
  paint('M-4.3 1.8Q.2 2.67 5.23 1.79L5.57 2.8Q1 4.27 -4.3 3Z','#19121dd4')
  if(detail||bake){
   arc(.58,-1.6,1.41,-.57,1.95,2.4,'#291927',.68)
   arc(1.3,-1.5,2.21,-.22,2.44,1.71,'#d7b69b9c',.55)
   oval(-1.9,-.8,.68,1.12,'#ffe9c95b',.22)
  }
 })
 g.restore()
}
function tail(phase,walk,p){
 const flick=pulse(phase*1.35+.3,17),sweep=sin(phase*2.6)*1.4+sin(phase*4)*walk
 const a=-47-sweep-flick*7,b=-25-flick*11+sin(phase*2.6)
 g.beginPath();g.moveTo(-36,-61)
 g.bezierCurveTo(-48,-64,-46-flick*6,-46,-45.8-flick*5,-39-flick*6)
 g.quadraticCurveTo(-45.2-flick*3,-30-flick*8,a,b)
 stroke('#4728248a',3.2);stroke(grad(-44,-59,-44,-22,p[1],'#f7e3c7','#dcba91',p[1]),2.22)
 g.save();g.translate(a,b);g.rotate(.15+.19*sin(phase*2.65+.1)+flick*.29)
 paint('M0 -1C-1 2 -5 3 -4 8Q-4 11 -2 13L-2 9Q-2 12 1 14Q0 12 2 10L2.3 12C6 6 .74 3 .4 -.9Z',
  grad(-2,1,2,11,p[2],p[0],p[1],p[3]),'#4022299c',.5)
 arc(-.29,2,-4,5,-2.75,9,'#ffffee48',.49)
 g.restore()
}
function coatSide(p,breed,coat,detail,arch){
 layer('fur'+breed+coat,-48,-76,84,76,()=>{
  paint(marks[breed][coat],grad(0,(-68+arch)-2,-2,-23,p[0],p[1],p[2],p[3]))
  if(breed===1){
   soft(-1,-43,39,22,'#ffde8b97')
   soft(15,-51,17,25,p[3]+'b0')
   soft(-33,-50,16,27,p[3]+'98')
   arc(-33,(-68+arch)+2,-12,(-68+arch)+2,13,(-68+arch)+4,'#ffefb34d',1.9)
  }else if(breed===2){
   for(let j=0;j<8;j++){
    const f=j*5.19+coat
    const a=-13+20*sin(f),b=-40+8*cos(f*4.62)
    oval(a,b,.65+j%3*.53,1+j%3*.7,p[1],f)
   }
  }else if(breed===0){
   oval(-15.6+4*coat,-30+cos(coat)*3,3.39,2.75,p[2],.91*coat)
   oval(-19.5+4*coat,-30+cos(coat)*3,1.22,1.22,p[1])
  }
  // Soft bounce light and shaped planes of shoulder, belly and rump.
  soft(-8,-16,29,23,'#67392fad')
  soft(-27,-60,20,13,'#fff9d842',-.07)
  soft(-39,-42,12,25,'#9a527635',.32)
  soft(-44,-47,12,29,'#39213765',-.2)
  soft(15,-51,26,31,'#431e27ad')
  soft(26,-41,16,24,'#613529bf')
  soft(-26,-34,9,17,'#ffecd53a',-.3)
  if(detail||bake){
   soft(-32,-29,13,13,'#3615265d')
   soft(15,-27,5,13,'#43202580',-.21)
   soft(-41,-57,4.6,9,'#fff7e558',.37)
   soft(-6,-54,23,8,'#fffbdc17')
   arc(-35,-63,-27,-68,-13,-64,'#fffad524',.9)
   arc(-31,-61,-26,-63,-22,-62,'#ffefcd3c',.6)
   arc(-34,-29,-29,-25,-24,-34,'#47212624',.7)
   arc(-29,-31,-24,-32,-22,-39,'#fff6d141',.73)
   arc(-19,-30,-12,-23,-2,-27,'#fff4cd24',.78)
   arc(7,-43,8,-34,12,-31,'#31182b3b',.71)
   // Small tapered fur accents in directional groups, never random per frame.
   for(let j=0;j<33;j++){
    const f=j*.27, x=-41+(j*9.37)%54,y=(-68+arch)+3.2+23*(.5+.5*sin(j*7.87))
    arc(x,y,x+cos(f)*.55,y+.95,x+sin(f)*.85,y+1.5+cos(f)*.6,j%2?'#fff6d91d':'#4b203517',.36)
   }
  }
 })
}
function torso(pose,p,breed,coat,detail){
 const {lift,stance,walk,phase,graze}=pose
 const legs=[hoofPose(stance+PI,walk,true,false,lift),hoofPose(stance+.32*PI,walk,false,false,lift),
  hoofPose(stance,walk,true,true,lift),hoofPose(stance+1.32*PI,walk,false,true,lift)]
 // A standing cow occasionally shifts her weight onto three feet. The
 // planted hooves compensate for torso lift, just as they do during a step.
 const adjust=(l,f,sign)=>{
  if(!f)return
  l.x+=2.8*f*sign;l.y-=4.2*f;l.rise+=4.2*f
  l.knee+=4.34*f*sign;l.ky-=2.7*f
 }
 adjust(legs[1],pose.shift,1)
 adjust(legs[0],pose.cue?.backStep,-1)
 soft(-8,-.8,57,8.6,pose.cue?'#58201291':'#1e3410a1')
 if(detail)soft(-6,-.4,41,4.8,pose.cue?'#401a1255':'#1d321170')
 for(const leg of legs)soft(leg.x+.9,leg.far?-3.2:.75,8+leg.rise*.35,1.9,leg.rise>2?'#2221094b':'#22210988')
 g.save();g.translate(0,-lift)
 const [hind,front,farBack,farFront]=legs
 // Opposite side limbs, behind udder and belly.
 for(const l of [farBack,farFront]){
  g.beginPath();g.moveTo(l.rear?-15:16,-35);traceLeg(l);g.closePath()
  fill(grad(0,-30,0,-3,'#836257',breed===1?'#9f5f37':'#b89b88',breed===1?'#ba8050':'#d5b79e'));stroke('#56353388',.74)
  legShading(l,breed,p,detail)
 }
 g.save()
 g.translate(28*pose.turn,-17*pose.turn)
 tail(phase+(pose.cue?.swish||0),walk,p)
 g.restore()
 g.save();g.translate(0,-13*pose.turn)
 if(pose.cue?.milked){
  g.translate(-21,-29);g.scale(.94,.82);g.translate(21,29)
 }
 // The calf that can join during a valley event uses the same art and gait.
 if(!pose.calf)layer('udder',-35,-35,29,23,()=>{
  for(let i=0;i<4;i++){
   const x=-26+i*4.2,y=-19.1+(bake?0:sin(phase*2)*.24)-(i%2?1.8:0)
   oval(x,y,1.54,3.9,grad(x-2,y,x+1.5,y,'#b34742','#ff9080','#db6a61'),(i-1.9)*.09)
  }
  oval(-20.7,-25.5,12.57,8.21,grad(-21,-27,-22,-17,'#97453c','#e68379','#ffad9b','#e78172'))
  soft(-17,-19.65,6,2.16,'#ffccb494')
 })
 g.restore()
 const arch=[0,1.68,.75,-1.8,-1.25,.5][breed]
 const high=-68+arch+.8*graze-(pose.cue?.breath||0)*.43
 const roundness=pose.cue?pose.breath*.96:sin(phase*2.4)*.43
 g.beginPath()
 g.moveTo(-44,-49)
 g.bezierCurveTo(-44,high+1,-36,high-4.3,-24,high-2)
 g.bezierCurveTo(-11,high-.42,-1,high+1.9,11,high+.13)
 g.bezierCurveTo(25,high-.7,34,-51,26,-33.8)
 traceLeg(front)
 g.bezierCurveTo(8,-22.4,-12,-18.65+roundness,-20.2,-23.75+roundness)
 traceLeg(hind)
 g.quadraticCurveTo(-43.9,-40.75,-44,-49)
 g.closePath()
 fill(grad(0,high-2,0,-18,'#fff6dd','#fffefa','#fffdf4','#f4e4d1','#e5c5ad','#d0a893'))
 stroke('#6a39364c',.69)
 g.save();g.clip()
 coatSide(p,breed,coat,detail,arch)
 g.beginPath();g.moveTo(-43.7,-51)
 g.bezierCurveTo(-43,high+1,-36,high-3.4,-24,high-1.53)
 g.bezierCurveTo(-11,high+.05,-1,high+2.36,11,high+.63)
 stroke('#fffae537',2.2)
 stroke('#fff7db3e',.75)
 g.restore()
 // Clip stack is scoped to the original silhouette for each limb.
 g.beginPath();g.moveTo(-43,-35);g.lineTo(-22,-31);traceLeg(hind);g.closePath()
 legShading(hind,breed,p,detail)
 g.beginPath();g.moveTo(25,-34);traceLeg(front);g.closePath()
 legShading(front,breed,p,detail)
 g.restore()
}

// The collar tracks the neck. The bell hangs vertically while the strap tilts.
function neck(pose,p){
 const {hx,hy,lift}=pose
 const a=hx-11,b=hy+47+lift
 const angle=atan2(b,a),extent=hypot(a,b)
 g.save();g.translate(11,-47-lift);g.rotate(angle)
 g.beginPath();g.moveTo(-7,-13)
 g.quadraticCurveTo(4,-18.73,extent,-13.9)
 g.lineTo(extent+1,13.6);g.quadraticCurveTo(15,20.8,4,18.35)
 g.bezierCurveTo(-6,15,-8,5,-7,-13)
 fill(grad(-7,-2,9,2,p[1]+'00',p[1]+'46',p[2]+'e0',p[2]))
 g.save();g.clip()
 soft(3,11.7,11,13,p[3]+'75')
 soft(11,-16,16,10,p[0]+'c4')
 g.restore()
 // Shade transition beneath the head.
 soft(13,5,17,16,'#30162ab5')
 g.restore()
}
// Turn the strap from an oblique ellipse to a frontal arc. Sampling that
// same pair of curves locates the studs, buckle and the moving attachment.
function collar(pose,strap,side,detail){
 const {turn,walk,stance,phase,lift,graze}=pose
 const angle=atan2(pose.hy+47+lift,pose.hx-11), c=cos(angle), s=sin(angle)
 const factor=smooth(turn/.97), across=1-.34*turn
 const point=(x,y,fx,fy)=>[
  across*(11+7.5*turn+(5.5+x)*c-y*s)*(1-factor)+factor*fx,
  (-47+(5.5+x)*s+y*c)*(1-factor)+factor*fy]
 const outer=[point(-3.5,-16,-17.92,-36.46),point(-6,2,-9,-27.4),point(.13,18.5,9,-27.4),point(11,19,17.92,-36.46)]
 const inner=[point(4,-16,-18.71,-43),point(2.2,.35,-9,-35.9),point(6,13,9,-35.9),point(15,15,18.71,-43)]
 function along(curve,t){
  const r=1-t
  return [0,1].map(i=>r*r*r*curve[0][i]+3*r*r*t*curve[1][i]+3*r*t*t*curve[2][i]+t*t*t*curve[3][i])
 }
 g.save();g.translate(0,-lift);g.scale(side,1)
 g.beginPath();g.moveTo(...outer[0]);g.bezierCurveTo(...outer[1],...outer[2],...outer[3])
 g.lineTo(...inner[3]);g.bezierCurveTo(...inner[2],...inner[1],...inner[0]);g.closePath()
 fill(grad(...outer[0],...outer[3],strap[2],strap[0],strap[1],strap[1],strap[2]));stroke('#582329aa',.76)
 g.beginPath();g.moveTo(...outer[0]);g.bezierCurveTo(...outer[1],...outer[2],...outer[3])
 stroke(strap[0],.65)
 if(detail && factor<.88){
  for(const t of [.09,.27,.36,.45]){
   const a=along(outer,t),b=along(inner,t)
   const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2
   oval(x,y,.64,.79,'#59262696')
   oval(x+.28,y-.28,.37,.47,'#ffebb7')
  }
  const a=along(outer,.174),b=along(inner,.174)
  line(...a,...b,'#aa5820',2.34);line(...a,...b,'#ffd746',1.56)
  line(a[0],a[1]-.45,b[0],b[1]-.45,'#fff4b0',.57)
 }
 if(pose.ribbon&&!pose.calf){
  const pin=along(outer,.37-.19*factor)
  g.save();g.translate(pin[0]-2.71,pin[1]+.89)
  g.rotate(.081*sin(phase*1.98)+.127*walk*sin(stance+.2)-.15+graze*.22)
  rosette(pose.ribbon,phase)
  g.restore()
 }
 g.translate(...along(outer,.85-.35*factor))
 g.rotate(.24*walk*sin(stance+.6)+.094*sin(phase*2.1)+graze*.1+(pose.cue?.bell||0))
 bell()
 g.restore()
}
// The pleats and medal are one reusable tile per award. Motion belongs to the
// pin on the collar. Its fabric moves separately from the heavier brass bell.
function rosette(award,phase){
 const gold=award===2
 layer('ribbon'+award,-13,-11,26,30,()=>{
  const [deep,shadow,base,light,edge]=gold
   ? ['#922d0d','#d1640e','#f7a420','#ffde53','#fff2a6']
   : ['#13286b','#124293','#1f6fda','#50b7ff','#a0e8ff']
  soft(.45,4.1,10.2,10.1,'#33141c9c')
  for(const sign of [-1,1]){
   g.save();g.scale(sign,1);g.rotate(sign>0?-.14:-.24)
   paint('M-1 1L4 1L6.7 15.4L3.64 13.64L1.41 16.2L-1 5Z',
    grad(-.29,7,5.26,6,deep,shadow,base,light,base),'#4b291f8f',.41)
   line(.7,5.55,1.72,14.84,edge,.46)
   line(4.06,4.7,5.79,14.13,edge,.41)
   g.restore()
  }
  oval(.2,.9,7.21,7.17,deep)
  const pleat=grad(-1.82,-5.38,1.58,-6.63,shadow,base,light,base,shadow)
  for(let i=0;i<14;i++){
   g.save();g.rotate(i*tau/14)
   paint('M-.84 -2.6L-2 -6.56Q-.86 -8.69 1.72 -7.42L.66 -2.52Z',pleat,deep,.34)
   arc(-1.57,-6.4,-.33,-7.51,1.1,-7.04,edge,.47)
   line(-.67,-4.55,-.82,-6.38,light,.61)
   g.restore()
  }
  oval(.19,.57,5.29,5.36,'#45231878')
  oval(0,0,5.15,5.15,grad(-1,-4,1,5,'#fff7b3','#ffcf33','#f1a627','#b45416'))
  oval(0,0,4.18,4.18,grad(.2,-3.6,0,4,deep,shadow,base))
  oval(-.25,-.08,3.78,3.78,grad(0,-3.37,0,3,shadow,base,light))
  paint('M0 -3.12L.99 -1.09L3.21 -.88L1.6 .78L2.01 3.04L0 2L-2.02 3.04L-1.6 .78L-3.22 -.88L-.99 -1.09Z',
   grad(0,-3,0,2.94,'#fffde7','#fffaad','#ffe257','#fff8dc'),gold?'#9f450a':'#123475',.33)
  paint('M0 -2.86L0 -.16L-1 1L-1.82 2.71L-1.47 .72L-2.81 -.8L-.92 -.89Z','#fffdeab2')
  arc(-4.42,-1.98,-3.43,-4.65,-.84,-4.69,'#fffbd7',.59)
 })
 const gleam=pulse(phase*1.26+.48,19)
 if(gleam>.02){
  g.save();g.translate(-3.15,-3.58);g.scale(gleam,gleam)
  paint('M0 -3.78L.52 -.64L2.73 0L.54 .59L0 3.78L-.54 .61L-2.78 0L-.49 -.57Z','#fffde9')
  g.restore()
 }
}
function bell(){
 layer('bell',-6,-3,12,15,()=>{
  oval(.17,.38,2.09,2.69,'#593624')
  oval(.11,.21,1.65,2.38,grad(-1,0,2,0,'#e1a036','#fff08a','#ab5b13'))
  oval(0,.12,.69,1.32,'#782e17')
  paint('M-4.8 8Q-3.48 6.8 -3.32 3.6C-3.22 -.5 3.38 -.53 3.48 3.6Q3.7 6.97 5 7.64Q5.31 8.68 0 9Q-5 9 -4.8 8Z',
   grad(-4,0,4,0,'#88461d','#e99716','#fff58d','#ffce33','#a9490e'),'#6c3919',.6)
  arc(-4,7.44,0,6.69,4.28,7.32,'#ffef85',.67)
  oval(.06,8.57,4.67,1.08,'#73451a')
  oval(.27,9.14,1.47,1.52,grad(0,8,0,10.6,'#54231a','#a85414','#e6a735'))
  oval(-1.2,3,.83,1.23,'#fffcd7',.35)
 })
}
// As a cow turns, both shoulders come into view and the bell moves in
// front of the chest. Keep the face in camera space throughout the turn.
function chest(pose,p){
 const {turn,look,lift}=pose
 g.save();g.translate(17*look,-43-lift)
 const width=smooth((turn-.05)/.92)
 g.scale(width,width);g.translate(0,43)
 paint('M-20 -47Q-23 -26 -12 -23.5Q0 -20 12 -23.5Q23 -26 20 -47Q15 -65 0 -66Q-16 -65 -20 -47Z',
  grad(-20,-47,19,-47,p[2],p[1],p[0],p[1],p[2]))
 paint('M-13 -43Q-9 -31 -6 -29L-6 -31Q-1 -25.5 0 -25Q8 -29 13 -43Z',grad(0,-42,0,-25,'#bb9179','#fff8e4','#fedeb9'))
 soft(0,-43,20,21,'#37183195')
 g.restore()
}
function ear(side,breed,p,pose,detail){
 const {phase,happy,doze,walk,stance,graze}=pose
 g.save();g.scale(side,1)
 const earY=breed===1?-10:-9
 const depth=side*(pose.cue||pose.axis?pose.profile:1)
 const angle=.0275+.0425*depth
 const flick=pulse(phase*1.8+side*1.82+.55,32)
 const droop=pose.need*.31+doze*.2+graze*.18+(pose.cue?.ear||0)*(1+.46*side)+([.02,-.1,.09,.12,-.18,-.03][breed])
 g.translate(13.35-.25*depth,earY+(pose.cue ? .62*depth:0))
 g.rotate(angle+droop+flick*.47+.076*sin(phase*3+side)+walk*.11*cos(stance*2+side)-.18*happy)
 g.scale((.93-.07*depth)*(breed===1?1.1:1),breed===4 ? .89:1)
 layer('ear'+p[0],-4,-8,22,16,()=>{
  paint('M-3 -3Q3 -8 10 -5Q14 -2 16 -4C14 3 10 6 4 5Q-2 5 -3 -3Z',
   grad(0,-6,2,5,p[0],p[1],p[2],p[3]),'#4b252760',.62)
  paint('M-.8 -.57Q4.5 -5 9 -2.66Q12 -1.72 13.35 -2.06Q9.1 4.4 4.6 3.41Q1.2 3 -.8 -.57Z',
   grad(0,-3,1,4,'#aa4947','#e8796e','#ffb493','#ffdcc1'),'#64354166',.51)
  if(detail||bake){
   arc(.1,1,3.46,-2.42,9.68,-1.23,'#98323474',.7)
   arc(4.44,2.5,7.63,3.59,11.3,.26,'#ffd7ae99',.54)
   arc(2,-4.9,5.1,-6,9.14,-4.88,'#fff4d462',.59)
   paint('M-.3 -1Q1 1 3.6 1.3L2.18 .12L5 .8Q1.4 -2.3 -.6 -1.74Z','#ffdbbaa8')
  }
 })
 g.restore()
}
function horn(side,breed,p,detail,pose){
 const depth=side*(pose.cue||pose.axis?pose.profile:1)
 g.save();g.scale(side,1);g.translate(10.5+(pose.cue ? .8*depth:0),-14.19+(pose.cue ? .42*depth:0))
 g.rotate([-.08,.25,.33,.12,.42,.17][breed])
 g.scale(.925-.075*depth,[.86,.72,.94,1.02,.99,.91][breed])
 layer('horn'+p[2],-5,-12,13,15,()=>{
  const d='M-3 .65Q-.8 -5.33 4 -10.47Q3.91 -4.74 6 -.46Q4 1.27 1 1.28Z'
  paint(d,grad(-1,-7,5,-4,'#d3a56d','#fff3bf','#f6d796','#b6773e'),'#7643247d',.66)
  g.save();g.clip(path(d))
  paint('M-2 -13H7L5 -6.59Q1 -7.5 -1 -6Z',grad(2,-11,4,-6,p[2],'#a27348c4','#8a562949'))
  if(detail||bake){
   arc(.31,-5.4,1.77,-6.1,4.7,-5.45,'#96552557',.38)
   arc(-.76,-3,1.12,-4.17,4.95,-3.55,'#95573448',.44)
   line(.4,-4,2.33,-7.35,'#fffde197',.63)
  }
  g.restore()
 })
 g.restore()
}
function tuft(breed,p,white,detail){
 const lock='M-8 -16Q-7 -20 -2.4 -21.25Q2.58 -23.11 7 -20.04Q5.84 -19.91 4.7 -18.7Q8 -18.9 9.24 -15.83Q5.27 -17.09 2.23 -14.49Q-1 -12.5 -2.3 -13.09Q-1.22 -13.73 -.92 -15.42Q-3.73 -13.17 -7.72 -13Q-5.64 -14.39 -5.55 -16.14Q-7.66 -16.8 -9.93 -15.07Z'
 g.save();g.translate(-1,-.18)
 if(breed===4)g.scale(1.16,1.04)
 if(breed===5)g.scale(-1,1)
 layer('tuft'+(white?'white':p[1]),-11,-24,22,13,()=>{
  paint(lock,white?grad(0,-22,2,-13,'#fff8da','#fffdec','#fff5dd','#e7bb87'):grad(0,-23,2,-13,p[0],p[1],p[2]),'#64311c49',.61)
  if(detail||bake){
   arc(-6,-17,-4,-20,1,-19.2,white?'#f3c580b3':'#fff0c84b',.66)
   arc(-5.1,-19,-1,-22,3.46,-20.87,'#fffce789',.58)
   arc(.44,-16.75,2.47,-18.32,4.9,-18.21,'#a9653147',.56)
   arc(-6.8,-17.4,-5.1,-20.85,-1.18,-22.15,'#fff6d3ad',.33)
  }
 })
 g.restore()
}
function eye(side,x,y,p,pose,dark,detail){
 const {blink,doze,phase,happy,interest,yaw,graze}=pose
 g.save();g.translate(x,y);g.scale(.965-side*pose.profile*(pose.cue ? .058:.035),1)
 g.rotate(-side*.1+.051*yaw)
 const height=max(.035,1-blink)
 const browY=-7.4-.43*interest-.76*happy+.48*doze-.27*sin(phase*2+side)
 const brow=dark?'#e6c296e6':p[2]
 soft(0,-.36,6.4,7.88,'#56262363')
 // Separate smile and sleep curves remain expressive when closed.
 if(height<.22){
  const d=doze>.4?1.93:-2.4
  arc(-4,.38,0,d,4,.33,'#ffcf9e',1.66)
  arc(-4.05,.2,0,d-.29,4.05,.12,'#33192a',1.3)
  line(3.59*side,.2,4.98*side,-.89,'#321627',.9)
 }else{
  g.save();g.scale(1,height)
  const lid='M-4.4 .8C-4.61 -3.11 -2.5 -5.78 .2 -5.78C3.36 -5.86 5 -3.1 4.62 1C4.42 4.23 2.23 5.49 -.1 5.43Q-4.17 5.2 -4.4 .8Z'
  paint(lid,grad(0,-5,0,4.11,'#bfb8bb','#fffdf7','#fff'),dark?'#381e2aae':'#69372be1',.54)
  g.save();g.clip(path(lid));g.scale(1,1/height)
  const dx=-side*.59+.48*interest+.36*yaw+pose.watch*pose.look*.72+(pose.cue?.gazeX||0)
  const dy=.04+graze*.54+pose.watch*.72+.16*sin(phase*1.1)+(pose.cue?.gazeY||0)
  g.translate(min(1.58,max(-1.58,dx)),min(1.02,max(-1.02,dy)))
  layer('iris',-5,-6,10,12,()=>{
   oval(0,0,3.7,5.15,'#241325')
   oval(-.14,.32,3.17,4.46,grad(-.13,-3,.12,5,'#211126','#331622','#733522','#d28938'))
   if(detail||bake){
    for(let j=0;j<6;j++){
     const a=j*.42+.46
     line(2.52*cos(a),3.62*sin(a),2.96*cos(a),4.28*sin(a),'#ffbf5270',.31)
    }
   }
   oval(0,-.59,2.77,3.77,'#150f1f')
   oval(-1.11,-2.3,1.37,1.45,'white')
   oval(1.44,.73,.71,.78,'#fff6ee')
   if(detail||bake)oval(.61,-3.72,.36,.38,'#fffdf1d6')
  })
  g.restore()
  paint('M-4.54 .4C-4.44 -7.72 4.42 -8.57 4.72 -.35',null,'#311625',1.08)
  g.save();g.scale(side,1)
  paint('M2.52 -4.87Q4.83 -4.08 5.52 -5.59Q5.79 -4.07 4.5 -3.69Q6.19 -3.49 6.45 -4.47Q6.32 -2.4 4.28 -2.32Z','#341824')
  g.restore();g.restore()
 }
 g.save();g.scale(side,1);g.translate(.04,browY)
 g.rotate((.1+pose.need*.39-doze*.42+happy*.11)+.037*sin(phase*1.42+side))
 paint('M-3 -.14Q-.05 -2.88 3.33 -.06Q3.68 1 2.61 .55Q-.33 -1 -2.15 .9Q-3.75 1.26 -3 -.14Z',brow)
 g.restore();g.restore()
}

function muzzle(phase,breed,pose,detail){
 const {graze,happy,chew,bliss,doze,yaw,drink}=pose
 const jersey=breed===1,dark=breed===5
 const pink=jersey?['#a5837b','#825d59','#593e3d','#321f28']:dark?
 ['#fcc4b0','#dc9085','#be716c','#804341']:['#ffd0af','#ffa692','#f28579','#b74745']
 g.save()
 const nudge=.36*sin(phase*2.1)
 const nx=2.65*pose.profile+yaw*2.1+chew*.41,ny=10.26+graze*.14+nudge*.16
 g.translate(nx,ny)
 if(pose.cue){
  // These landmarks share the exact jaw transform with the mouthful, steam
  // and hit testing in the barn. Coordinates are local to the animal.
  const c=cos(pose.tilt),s=sin(pose.tilt)
  pose.noseX=pose.hx+c*nx-s*ny;pose.noseY=pose.hy+c*ny+s*nx
  const u=.66+.55*chew,v=5.86+.85*chew
  pose.mouthX=pose.noseX+c*u-s*v;pose.mouthY=pose.noseY+c*v+s*u
 }
 // The lower jaw moves independently with a small side-to-side motion.
 g.save();g.translate(chew*.61,chew*1.08+.28*happy)
 oval(.1,3.2,13.55,8.32,grad(0,5,0,12,pink[3],pink[2],pink[1],pink[3]))
 oval(.37,5.22,10.21,4.8,pink[3]+'90')
 g.restore()
 layer('nose'+(jersey?1:dark?2:0),-17,-11,34,24,()=>{
  const sniff=bake?0:phase
  const nose='M-15 -.1C-14.6 -7 -9 -9.73 .35 -9.67C8.3 -9.87 15.1 -7.3 15.15 .02C15.07 6.95 8.5 10.56 .31 10.71C-8.64 10.84 -15.7 7.17 -15 -.1Z'
  paint(nose,grad(-1,-9.7,2.25,11,...pink),jersey?'#512f32c7':'#a746457f',.62)
  g.save();g.clip(path(nose))
  soft(-2.5,-4,13.3,8.8,'#ffeec36a')
  soft(1.6,8.25,14,4.4,'#7f1b3752')
  arc(-14.65,1,-14.6,-9.85,0,-9.2,'#fff7d591',.89)
  arc(-9.68,-6.75,-6.74,-8.13,-2.94,-8.02,'#fff3de82',.76)
  for(const side of [-1,1]){
   g.save();g.translate(side===1?7.1:-6.19,-1.75);g.scale(side,1)
   g.rotate(.15+.057*sin(sniff*3+side))
   g.scale(1+.043*sin(sniff*2+side),1+.035*sin(sniff*3.8))
   oval(.23,.68,2.44,3.12,'#ffebca7d')
   paint('M-2.15 -.17C-2.03 -3.28 1.6 -4.48 2.45 -1.56C3.27 1.12 1.7 3.31 .04 3.12Q-2.37 2.77 -2.15 -.17Z',
    grad(.2,-3,-.66,3,jersey?'#260f19':'#821d29',jersey?'#341d26':'#9e3e42',jersey?'#4e3337':'#c1665d'))
   arc(-1.57,-1.63,.57,-4.87,2.07,-1.62,jersey?'#1c172692':'#5e1e2da6',.53)
   if(detail||bake){
    oval(4.17,1.36,.5,.58,pink[3]+'87')
    oval(3.21,2.8,.37,.41,pink[3]+'76')
    oval(2.24,3.55,.28,.32,pink[3]+'87')
   }
   g.restore()
  }
  oval(-1.35,-6.39,3.92,1.01,'#fff5df86',-.084)
  oval(4.18,-6.08,.86,.55,'#fff6df95')
  g.restore()
 })
 const lick=pose.cue?.lick||0
 const smile=happy*.64+.38*bliss+.25-.8*pose.need, open=(.64*chew+.92*happy+.5*lick)*(1-doze)
 g.save();g.translate(.66+.55*chew,4.51+.29*chew)
 const width=4.2+smile*1.08
 g.beginPath();g.moveTo(-width,-.12-.62*smile)
 g.quadraticCurveTo(.46,3.4*smile+.55,width,-.96*smile)
 if(open>.11){
  g.quadraticCurveTo(.28,3.4*smile+open*5.58,-width,-.12-.62*smile)
  fill('#5a202b')
 }
 stroke(jersey?'#2f1825':'#7e2f34',1.04)
 if(open>.25){arc(-1.5,1.81*smile+open,0,1.96*smile+open*1.57,2,1.73*smile+open*.82,'#fe8078',.73*open)}
 if(lick>.02){
  // A single curved lick after a mouthful, with its root anchored at the lip.
  const tip=1.58-5.04*lick
  g.save();g.translate(.54,.85);g.scale(lick,lick)
  g.beginPath();g.moveTo(-.63,.34)
  g.bezierCurveTo(2.65,.79,6.78,.86,7.19,tip+.06)
  g.bezierCurveTo(6.72,tip-2.33,10.26,tip-2.57,10.5,tip+.11)
  g.bezierCurveTo(10.47,2.78,4.56,4.3,-.46,1.67)
  g.quadraticCurveTo(-1,.99,-.63,.34)
  fill(grad(.2,2,8.92,tip,'#ad354b','#ff8392','#ff9b9a'))
  stroke('#923348',.38)
  arc(1.84,1.68,8.53,2.08,8.63,tip+.62,'#cf5666',.33)
  oval(8.68,tip-.81,.62,.39,'#ffdbb9',.4)
  g.restore()
 }else if(!drink&&!doze&&((graze>.86&&pulse(phase*1.39+.31,12)>.66)||happy>.88)){
  const size=happy>.88?1:limit(3*(pulse(phase*1.39+.31,12)-.66))
  g.save();g.translate(.45,1.47*smile+.46);g.scale(.76,size)
  paint('M-1.88 .5Q.4 -.83 2.73 -.3C3.7 3.71 -1.63 4.74 -1.88 .5Z','#ff8e90','#9c3643',.43)
  line(.74,.2,.91,1.36,'#c74a57',.47)
  g.restore()
 }
 g.restore();g.restore()
}
const lDark=[[1,0,1,0],[1,1,1,1],[1,0,0,1],[0,0,0,0],[1,0,1,0],[1,1,1,1]]
const rDark=[[0,1,1,0],[1,1,1,1],[1,1,1,0],[0,0,0,0],[1,0,1,1],[1,1,1,1]]
function head(pose,p,breed,coat,detail){
 const {hx,hy,tilt,yaw,phase,happy,graze}=pose
 g.save();g.translate(hx,hy);g.rotate(tilt)
 if(pose.calf)g.scale(1.11,1.11)
 const face='M-18 -.77C-18.97 -12.36 -12.54 -19.73 -.69 -19.53C11.29 -19.86 17.49 -12.12 17.42 -2.45C17.37 3.86 18.76 8.1 14.25 13.16C9.81 17.94 4.26 18.09 .89 18.29C-6.29 18.29 -12.8 16.88 -16.18 11.48Q-18.34 7.88 -18 -.77Z'
 for(const side of [-1,1]){ear(side,breed,p,pose,detail);if(!pose.calf)horn(side,breed,p,detail,pose)}
 if(pose.reverse>=.999){
  nape(pose,p,breed,face,detail)
  tuft(breed,p,![1,4].includes(breed),detail)
  g.restore();return
 }
 layer('face'+breed+coat,-20,-25,40,46,()=>{
  paint(face,spot(-3.5,-10,31,'#fffefa','#fff9ef','#f7e7d9','#d09b82'),'#61313093',.88)
  g.save();g.clip(path(face))
  g.save();g.translate(bake?0:yaw*.89+.43*(pose.profile-pose.look),0)
  paint(blazes[breed][coat],grad(-2,-19,2,6,p[0],p[1],p[2],p[3]))
  g.restore()
  soft(-2,-14,14,8,'#fff6d543')
  soft(10,-.78,13,21,'#91563847')
  soft(-3,-16,13,4.1,'#57201f35')
  if(detail||bake){
   soft(-16,3,9,22,'#bd675037')
   soft(16,3,7,15,'#69332c3a')
   arc(-16,-8,-12,-17,-5,-17.9,'#fffcd961',.94)
   if(breed!==1){
    arc(1,-11,.7,-5,2,-2,'#ecd7b791',.55)
    arc(-1,-8,-1.17,-5,-.11,-3,'#f0dfc886',.33)
   }
  }
  for(const side of [-1,1]){
   soft(side*13+1,5.3,6.3,4.8,'#fa7d797c')
   if(detail||bake){
    for(let j=0;j<3;j++)line(side*(12+j*1.54)+.8,4.42+.4*(j===0),side*(11.59+j*1.51)+.8,5.1+.4*(j===0),'#fff7dd81',.52)
   }
  }
  soft(2,10.65,22.9,12.5,'#642238d9')
  g.restore()
  tuft(breed,p,![1,4].includes(breed),detail)
 })
 const back=pose.reverse||0
 const co=pose.profile>=0?1:-1
 for(const side of [-1,1]){
  const x=side*9.28+.8*pose.profile
  const hot=(side===1?rDark:lDark)[breed][coat]
  if(happy>.3)soft(side*13+1,5.3,5,3.61,'#fa604591')
  const dx=x+yaw*.98,dy=-3.2+.18*side*(pose.cue||pose.axis?pose.profile:1)
  if(back>0){
   const away=co===side
   const k=1-smooth(away?back*2.71:(back-.53)/.24)
   if(k<=.16)continue
   g.save();g.translate(dx+(away?6.8:28.7)*co*back,dy-1.33*back)
   g.scale(k,.64+.36*k);eye(side,0,0,p,pose,hot&&breed!==1,detail);g.restore()
  }else eye(side,dx,dy,p,pose,hot&&breed!==1,detail)
 }
 if(back>0){
  g.save();g.translate(co*(14.12*sin(PI*back)-3.64*back),-6.31*back)
  g.scale(1-.43*back,1-.18*back)
  muzzle(phase,breed,pose,detail);g.restore()
  nape(pose,p,breed,face,detail)
 }else muzzle(phase,breed,pose,detail)
 if(!pose.cue&&back<.28&&graze>.84&&!pose.drink&&pose.chew>.13){
  g.save();g.translate(6,15.5);g.rotate(-.34+.11*sin(phase*5));g.scale(pose.chew,.8)
  paint('M0 0Q5 -3 10 -2Q5 -1 0 0Q9 -1 12 3Q9 2 0 0','#6ca93c','#40561f',.37)
  g.restore()
 }
 g.restore()
}
function heart(x,y,k,alpha){
 g.save();g.translate(x,y);g.scale(k,k)
 if(typeof g.globalAlpha==='number')g.globalAlpha*=alpha
 paint('M0 9C-5 4.8 -12.6 .14 -9.42 -5Q-5.73 -10.62 .12 -5Q5.63 -10.45 9.3 -5C12.32 .5 5.47 4.94 0 9Z',
  grad(0,-7,2,9,'#ff96a1','#ff455f','#d1203f'),'#fff6dd',1.6)
 oval(-5.49,-4,2.02,1.23,'#ffe8dd',-.48)
 g.restore()
}
function poseAt(i,t,dir,walk,grazing,stride,affection,data,state,cue){
 const seed=Number.isSafeInteger(data?.id)?data.id:i
 const phase=t+seed*2.971+.84
 const mood=(data?.mood??78)/100
 const w=limit(walk),doze=state==='rest'?1:limit(cue?.sleep||0)
 const bliss=(data?.trust??50)*.01
 const happy=cue?limit(cue.joy||0):state==='happy'?1:affection ? .68+.13*cos(phase*3):0
 const need=smooth((.52-mood)/.35)*(1-happy)
 const drink=state==='drink'
 const graze=limit(grazing)
 const chewing=state==='eat'||drink||state==='graze'
 const chew=cue?limit(cue.chew||0):(chewing ? .96:graze*.91+.28*pulse(phase*.64,2))*(.5+.5*cos(phase*(drink?4.1:6.8)))
 const breath=cue?.breath??sin(phase*2.28)
 const lift=w*1.23*(1-cos(2*stride))+.49*breath+happy*.28*sin(phase*6)
 // During milking the cow follows the jug beside her and looks up on success.
 const watch=state==='milk' ? (.69+.25*sin(phase*1.52))*(1-happy) : 0
 const rest=(1-w)*(1-graze)*(1-doze)*(1-happy)
 const curious=cue?0:rest*pulse(phase*(data?.temper===1 ? .88:.63)+1.63,6)
 const interest=.16*sin(1.52*phase)+.61*sin(.89*phase)+.16*cos(.72*phase)
 const turn=smooth((1-min(1,abs(dir)))/.35), look=(dir<0?-1:1)*(1-turn)
 // A glance pivots the ears, horns, eyes and nose around the skull while
 // the shoulders, feet and coat remain oriented along the animal's course.
 const profile=look*(1-2*limit(cue?.glance||0))
 const yaw=interest*(.68-.4*watch)+(.14*graze+.46*watch-curious*.85)*look+(cue?.yaw||0)
 const tilt=-.095+.07*watch+.08*need+.51*graze+.056*sin(phase*1.45)+.097*pulse(phase*.91,7)+.09*happy+.16*doze+.04*w*cos(stride)
  -.1*curious+(cue?.tilt||0)
 const hx=33.69+graze*3.41+1.11*interest-.51*sin(phase*2)*graze+.45*w*sin(stride)-.72*doze-1.36*curious+(cue?.dx||0)
 const hy=-57.2+graze*35.15-.54*lift+.6*sin(phase*2.34+.38)+.62*w*cos(2*stride+.38)-1.36*happy
  +doze*(7.5+2*sin(phase*1.54))+(1-graze)*(1.21*(1-mood)+3.32*watch+2.15*need)-.93*curious+(cue?.dy||0)
 // A still portrait sampled at t=0 is always awake unless explicitly resting.
 const period=3.95+.58*sin(seed*4.43)
 const when=.67+(.5+.5*sin(seed*4.95))*(period-1.34)
 const tick=t%period-when
 const blink=max(smooth(1-abs(tick)*8.53),seed%3?0:smooth(1-abs(tick-.27)*10),doze,.96*happy*smooth(1-abs(tick+.42)*5),limit(cue?.close||0))
 const shift=cue?.step??(rest*pulse(phase*(data?.temper===3 ? .82:.59)+2,22)*.46)
 const ribbon=data?.ribbon===2?2:data?.ribbon===1?1:0
 return {phase,seed,need,watch,walk:w,graze,stance:stride,lift,hx,hy,tilt,yaw,turn,look,profile,interest,blink,drink,chew,happy,doze,bliss,ribbon,cue,shift,breath}
}
// Orthographic ground plane. Longitudinal distances follow the spine,
// transverse distances point to the near side of an eastbound animal.
// Only solid geometry changes with heading. The stride is measured in screen
// distance, so a planted hoof does not slide while its owner climbs a slope.
// Snap floating point noise on the four axes so a complete revolution
// has exactly the same occlusion order as zero degrees.
const axisComponent=v=>abs(v)<1e-12?0:v
function cowFoot(a,pose,rear,side){
 const {c,s,floorY}=a
 const length=rear?-28.5-4.68*c*side:16.9+3.88*c*side
 const lateral=side*(rear?11.8:11.15)*(1-.32*max(0,rear?s:-s)**2)
 const axis=length*c-lateral*s
 const depth=length*s+lateral*c
 const phase=pose.stance+(side===1?PI:0)-(rear?0:.68*PI)
 const u=phase/tau-floor(phase/tau), swing=limit((u-.61)/.39)
 const step=pose.walk*(u<=.61?8.845-u*29:17.69*(smooth(swing)-.5))
 const shift=side===(c>=0?1:-1)&&!rear?pose.shift:0
 const rise=(rear?6.76:6.17)*pose.walk*sin(swing*PI)**2+shift*4.1
 const offset=step+2.8*shift
 const x=axis+offset*c, ground=floorY+depth*.348+offset*s
 const y=ground-rise
 // A foreleg folds forward at the carpus, a hind leg backwards at the hock.
 const bend=rear?-2.38-.23*rise:.48+.68*rise
 const kx=axis+(bend+step*.48)*c-side*.71*s+pose.balance*.28
 const ky=floorY+(depth+bend*s)*.348-13.08-rise*.55+step*s*.5-.26*pose.lift
 const hip=axis+(rear?1.52:-.53)*c+side*s*1.17+pose.balance*(rear?1.16:.64)
 const top=floorY+depth*.348-(rear?28.7:27)-pose.lift
 return {rear,side,depth,x,y,ground,kx,ky,hip,top,rise,phase}
}
function cowLeg(leg,a,p,b,detail){
 const {x,y,kx,ky,hip,top,rear,rise,depth}=leg
 const r=rear?6.53:5.44,far=depth<0
 const ankle=x-.48*a.c
 const flex=rear?2.43*a.c:-.95*a.c
 const thigh=b===1?p[1]:b===5&&rear?p[0]:'#f8e7d3'
 const tone=far?['#936652','#a77d68','#cfad8e','#b8917d','#d2ad93']:
  [thigh,'#fbebd7','#e9cbb1','#c69982','#f1d6bf']
 g.beginPath()
 g.moveTo(hip-r,top+.6)
 g.quadraticCurveTo(hip-r+flex,top+(ky-top)*.56,kx-3.54,ky-2.33)
 g.bezierCurveTo(kx-4.71,ky+1.52,ankle-2.54,y-6.21,ankle-3.43,y-3.63)
 g.quadraticCurveTo(x-3.28,y-1.14,x-2.91,y+.07)
 g.lineTo(x+3.49,y-.14)
 g.quadraticCurveTo(ankle+3.27,y-5.98,kx+3.79,ky+.28)
 g.quadraticCurveTo(kx+4.11,ky-2.67,hip+r+flex,top+.67)
 g.bezierCurveTo(hip+r,top-8.27,hip-r+.96,top-7.8,hip-r,top+.6)
 fill(grad(hip,top,kx,y,...tone))
 if(detail||!far&&b===1){
  g.save();g.clip()
  if(!far){
   if(b===1||b===5&&rear)soft(hip,top,r+2,13,p[2]+'cd')
   soft(hip-r*.66,top+5,5.7,11,'#80453366')
   soft(hip+r*.68,top+4,6.3,13,'#6023344b')
   soft(kx-.56,ky-2.18,4.68,7.32,'#fffae5aa')
  }
  if(detail){
   arc(kx-1.3,ky+.53,ankle-2.1,y-5.7,ankle-1.43,y-1.21,'#fffbe153',.61)
   arc(kx+1.87,ky+1,ankle+2.23,y-6.41,ankle+1.48,y-1,'#85432d3d',.66)
   arc(kx-2.79,ky-1.22,kx,ky+.33,kx+2.46,ky-1.28,'#83463536',.72)
   oval(kx-.94,ky-2.26,1.04,.69,'#fff4db8c')
  }
  g.restore()
 }
 // The hoof has a rounded heel and two independently lit toes.
 g.save();g.translate(x,y-2.31);g.rotate(rise*.049*a.c)
 const h=far?'#55404a':'#8b6859'
 const toe=a.c*1.33
 g.beginPath();g.moveTo(-3.55,-1.61)
 g.bezierCurveTo(-2.04,-2.61,2.82,-2.57,3.67,-1.34)
 g.quadraticCurveTo(4.78+toe*.5,.54,4.76+toe,2.35)
 g.quadraticCurveTo(.88,4.02,-4.72+toe,2.41)
 g.quadraticCurveTo(-4.7,.21,-3.55,-1.61)
 fill(grad(-4,-3,1,3,h,'#4c3441','#2b222c','#15131a'))
 stroke('#3d20267f',.51)
 const split=.22+2.67*a.c
 arc(split*.61,-1.78,split,.37,split,2.88,'#1d1422',.87)
 if(detail){
  arc(split*.61+.56,-1.46,split+.76,.7,split+.52,2.51,'#c183696b',.56)
  oval(-1.87,-.29,1.12,.76,far?'#dbc8b039':'#ffdfb980',-.47)
  line(-3.72+toe*.42,1.98,2.91+toe,2.34,'#1513208f',.6)
 }
 g.restore()
}
// Pale stockings blend into the haunch instead of a hard ball joint. The
// upper leg remains attached while its lower end follows the flexing knee.
function cowThigh(l,a,p,b,detail){
 const {hip,top,kx,ky,depth,rear}=l
 const r=rear?6.31:5.32
 const dx=rear?2.41*a.c:-.96*a.c
 g.save();g.globalAlpha*=smooth(depth/9)
 g.beginPath();g.moveTo(hip-r,top)
 g.bezierCurveTo(hip-r,top-9.76,hip+r+dx,top-10,hip+r+dx,top+.97)
 g.quadraticCurveTo(kx+r-.42,ky-5.6,kx+3.67,ky+.1)
 g.quadraticCurveTo(kx,ky+1.48,kx-3.78,ky-.52)
 g.quadraticCurveTo(kx-r+dx,ky-7.2,hip-r,top)
 const coat=b===1?p[1]:'#f7dfc9'
 fill(grad(hip,top-7.21,kx,ky+.31,coat+'00',coat+'4c',coat+'b4','#eecdb9ee','#e9c9b0'))
 if(!detail){g.restore();return}
 g.clip()
 soft(hip-r*.63,top+6,3.4,8.7,'#76402c58')
 soft(hip+r*.63,top+5,3.6,10.1,'#8e50395b')
 soft(hip-.92,top+.5,5.87,9.43,'#fff4d569')
 arc(kx-2.23,ky-1.93,kx+.71,ky-.65,kx+2.51,ky-2.71,'#fbe6cdaa',.67)
 g.restore()
}
function cowTail(a,pose,p,detail){
 const {s,c,floorY}=a
 const x=-40.56*c+1.07*pose.balance,y=floorY-54.16-13.4*s-8.31*max(0,-s)+13.62*max(0,s)-pose.lift
 const t=pose.phase,w=pose.walk
 const swat=pulse(t*1.32+.2,17)+.37*w*pulse(t*2.3+.53,12)
 const sway=sin(t*2.36)*(3.53+1.91*abs(s))+sin(4*t)*w
 const sweep=s*(sway+13.72*swat)-c*(6.04+.54*sway+7.29*swat)
 const tx=x+sweep,ty=y+30.08+cos(2.31*t)-swat*9.37
 g.beginPath();g.moveTo(x+4.91*c,y-3.5)
 g.bezierCurveTo(x-6.2*c,y-2,x-5.23*c,y+7.37,x+.28*sweep-3.53*c,y+14.65)
 g.quadraticCurveTo(x+.79*sweep-1.52*c,y+25,tx,ty)
 stroke(grad(x,y-3,tx,ty,'#3c171700','#522b3194','#582428b0'),3.5)
 stroke(grad(x,y-3,tx,ty,'#fbe9c100','#fff3d1','#eed6ac','#b17e61',p[1]),2.37)
 if(s<0){
  arc(x+4.93*c,y-3.47,x+1.81*c,y-2.16,x-.62*c,y+2.44,'#ffedd496',1.48)
  arc(x+6.32*c-.18,y-3.84,x+2.61*c-.71,y-2.83,x-.88*c-.86,y+1.16,'#ffedcf99',.62)
 }
 g.save();g.translate(tx,ty);g.rotate(-sweep*.027+.12*sin(t*3.3))
 paint('M0 -1C-1 1 -5 3 -4 7Q-4.33 10 -1.83 13L-1.86 9.3Q-1.77 12.4 1.71 14.16Q.91 12 2 10L2.74 12C6 5.89 1.12 2 .46 -.89Z',
  grad(-2,1,2,12,p[2],p[0],p[1],p[3]),'#4022298f',.44)
 if(detail){
  arc(-.44,1.72,-4.28,5.66,-2.66,9.13,'#fff4d568',.61)
  arc(.14,2.53,2.03,5.42,.33,10.37,'#160f1f62',.71)
 }
 g.restore()
}
function milkBag(a,pose){
 if(pose.calf)return
 const {s,c,floorY}=a
 g.save();g.translate(-20.84*c+pose.balance*.95,floorY-18.33-7.31*s-pose.lift*.72)
 g.rotate(.055*c*s+.02*sin(pose.phase*2))
 const width=9.34+2.91*abs(c)
 for(let j=0;j<4;j++){
  const x=((j&1)?-4.14:4.14)*c+((j&2)?5.62:-5.62)*s
  const y=((j&1)?-1.41:1.41)*s-((j&2)?1.19:-1.19)*c
  oval(x,5.6+y,1.48,3.86,grad(x-2,0,x+2,0,'#a34843','#f79682','#e67465'),x*-.019)
 }
 oval(0,-.69,width,7.51,grad(-4,-6,2,6,'#a34e45','#e38577','#ffaf99','#dd6b5e'))
 soft(2.9,4.36,5.7,2.53,'#ffe5b9a1')
 g.restore()
}

// The two ends of the barrel are modelled separately. The flank comes into
// view between them, with the markings of the same breed and individual.
const ends=[
 'M-31 -32H-3C-1 -24 -7 -15 -14 -10C-17 -7 -11 -3 -13 3Q-19 8 -31 5ZM3 -32H32V14Q22 13 13 6C5 1 14 -6 8 -12C3 -17 11 -23 3 -32Z',
 'M-30 -33H18Q14 -23 8 -14C4 -8 14 -8 12 1C8 10 -2 -3 -8 8Q-17 18 -30 10ZM16 -2C20 -6 29 -7 33 -1L31 15Q13 9 16 -2Z',
 'M-32 -31H13Q3 -20 -1 -21C-19 -21 -4 -7 -15 -3Q-24 1 -32 12ZM19 -32H32V1C23 8 20 10 12 9C6 5 9 0 5 -2Q4 -14 19 -32Z',
 'M-28 -30H30V7Q12 4 14 -3C15 -13 7 -3 6 -10Q3 -23 -1 -12C-1 -4 -16 -11 -9 -3C-5 1 -10 5 -16 3Q-26 1 -28 11Z'
]
function cowBarrel(a,pose,p,b,coat,detail){
 const {s,c,C,S,floorY}=a
 const arch=[0,1.68,.75,-1.8,-1.25,.5][b]
 const x=-7.88*c+pose.balance, y=floorY-41.48-2.9*s+4.76*max(s,0)**2-pose.lift+.48*arch
 const rx=23.33+12.76*C,ry=23.38+4.24*S-2.31*max(0,s)-.48*arch+.23*pose.breath
 g.save();g.translate(x,y);g.rotate(.35*s*c+.021*pose.balance)
 g.beginPath()
 const round=smooth((S-.61)/.39)
 g.moveTo(-rx,-.04*ry)
 g.bezierCurveTo(-rx,-.72*ry,-rx*.73,-ry*(1.13-round*.32),-.38*rx,-ry*(1-round*.08))
 g.bezierCurveTo(-.05*rx,-ry*(.94+round*.089),.16*rx,-ry*(.94+round*.124),.48*rx,-ry*(.97-round*.08))
 g.bezierCurveTo(.84*rx,-ry*(.98-round*.22),rx*1.04,-.51*ry,rx*.99,.06*ry)
 g.bezierCurveTo(.95*rx,.81*ry,.63*rx,ry,.02*rx,ry)
 g.bezierCurveTo(-.54*rx,ry*1.01,-rx,.88*ry,-rx,-.04*ry)
 g.closePath()
 fill(grad(0,-ry,0,ry,'#fff3d9','#fffef7','#fff9ec','#f6e6d5','#e6c6af','#bc8a77'))
 stroke('#6c38325f',.81)
 g.save();g.clip()
 g.save()
 g.scale((c<0?-1:1)*rx/35.75,ry/23.4);g.translate(8.32,45.56-.45*arch)
 g.globalAlpha*=1-smooth((S-.76)/.24)
 coatSide(p,b,coat,detail,arch)
 g.restore()
 if(S>.62){
  g.save()
  const rear=s<0
  const center=(rear?-1:1)*18.71*c
  g.translate(0,.46*S)
  g.globalAlpha*=smooth((S-.62)/.38)
  g.save();g.scale(rx/27.5,ry/26.76)
  const color=grad(-7,-26,9,21,p[0],p[1],p[2],p[3])
  if(b===1||b===5)oval(0,-7.1,32,29,color)
  else paint(ends[coat],color)
  g.restore();g.translate(center,0)
  if(rear){
   // Hip points and paired outlines of the gluteal muscles.
   soft(-1,5,6.6,17,'#46242c74')
   for(const side of [-1,1]){
    g.save();g.scale(side,1)
    soft(13.63,2.91,10.34,18.36,'#ffebcb5f',-.16)
    soft(19.81,9.32,5.19,16,'#70372578',.3)
    arc(1.34,3.5,3.1,19.71,12.6,16.67,'#69352c5e',.86)
    if(detail){
     arc(2.71,6.5,5.74,17.36,12.2,15.39,'#ffeece8a',.68)
     arc(7.74,-13.4,14.39,-14.3,16.9,-9.26,'#ffe9c544',1.01)
     oval(12.21,-11.68,3.86,1.41,'#fbf7dc27',.23)
    }
    g.restore()
   }
  }else{
   paint('M-18 -14Q-12 1 -4 6L-7 4Q-2 13 0 16Q3 12 8 4L5 6Q13 1 18 -16Z',
    grad(.2,-13,.2,16,'#a7776200','#ecd4b677','#fff9eb','#d3ac91'))
   soft(0,-1,21,19,'#4526317f')
  }
  g.restore()
 }
 soft(0,-ry*.86,rx*.84,5.66,'#fffbd341')
 soft(-rx*.95,1,8.6,18,'#5e353743')
 soft(rx*.96,4,10.7,21,'#6136385d')
 soft(.21,ry,rx*.71,9.76,'#82453261')
 if(detail){
  arc(-rx*.89,-ry*.45,-rx*.85,-ry*1.01,-rx*.4,-ry*.945,'#fffbd948',1.46)
  arc(-rx*.34,-ry*.95,0,-ry*.9,rx*.49,-ry*.919,'#fffbe04f',1.04)
 }
 g.restore();g.restore()
}
function cowThroat(a,pose,p,strap,detail){
 const {c,s,C,S,floorY}=a
 const {hx,hy}=pose
 const u=11.16*c+.58*pose.balance,v=floorY-42.82+3.8*s-pose.lift
 const theta=atan2(hy-v,hx-u),l=hypot(hy-v,hx-u)
 g.save();g.translate(u,v);g.rotate(theta)
 g.beginPath();g.moveTo(-6,-13.42)
 g.quadraticCurveTo(3,-18.4,l+1.34,-13.68)
 g.lineTo(l+1,13.28)
 g.quadraticCurveTo(4.3,19.92,-5.7,14.4)
 g.bezierCurveTo(-8.5,12.82,-7.3,-9,-6,-13.42)
 fill(grad(-7,1,l-1,1,p[1]+'00',p[0]+'76',p[1],p[2]))
 soft(l*.76,.28,16.72,16.84,'#46243183')
 g.restore()
 if(s<-.45){
  g.save();g.translate(hx*.78,hy+12.42)
  g.rotate(.14*c)
  paint('M-16 -4Q1 .5 16 -4L15.11 1.65Q1 6.9 -14.87 1.58Z',
   grad(-16,0,16,0,strap[2],strap[1],strap[0],strap[2]),'#51272599',.44)
  g.restore()
  return
 }
 const side=c>=0?1:-1
 const front=smooth((S-.05)/.95)
 const rear=s<0
 // A leather band follows the neck. Viewed from behind its buckle moves to
 // the nape and the bell is occluded by the chest.
 const y=v+(rear?-8.4:3.31)*front
 const x=(13.1+3.7*pose.graze)*C
 const bow=smooth(pose.graze)
 const x0=x-3.01*C-18.19*front+(3.4*front+2.21*C)*bow
 const y0=y-11.61*C-9.61*front+(10.37*C+16.43*front)*bow
 const x1=min(18.15+10.3*C,x+(16.87+min(s,0)*7.8)*C+(18.19-3.4*bow)*front-10.39*pose.graze*C)
 const y1=y+(9.3+11.45*pose.graze)*C+(-8.8+16.51*bow)*front
 const mx=(9.81-3.67*pose.graze)*C
 const my=y+8.44*C+(rear?-.91:40.67-18.42*bow)*front+7.27*pose.graze*C
 g.save();g.scale(side,1)
 if(bow*front>.03){
  const mid=(x0+x1)*.5,v=(y0+y1)*.5
  g.save();g.globalAlpha*=bow*front
  g.beginPath();g.moveTo(x0,y0+.53)
  g.quadraticCurveTo(mid,v-2.41,x1,y1)
  g.lineTo(x1+3*C,y1-5.58)
  g.quadraticCurveTo(mid,v-11.4,x0+5*C,y0-5.82)
  g.closePath();fill(grad(x0,y0,x1,y1,strap[2],strap[1],strap[0],strap[2]))
  arc(x0+4*C,y0-5.3,mid,v-10.31,x1+3*C,y1-5.12,strap[0],.42)
  oval(mid,v-4.41,.91,.87,'#ffd540');g.restore()
 }
 g.beginPath();g.moveTo(x0,y0)
 g.quadraticCurveTo(mx,my,x1,y1)
 g.quadraticCurveTo(x1+5.3*C+1.84,y1-3.73,x1+4.1*C,y1-5.68)
 g.quadraticCurveTo(mx+8*C,my-6.7,x0+6.69*C,y0-5.81)
 g.quadraticCurveTo(x0-1.86,y0-5.14,x0,y0)
 g.closePath();fill(grad(x0,y0,x1,y1,strap[2],strap[0],strap[1],strap[2]));stroke('#4c2a2b96',.65)
 arc(x0,y0,mx,my,x1,y1,strap[0],.69)
 const at=(q,z,o,e)=>q*(1-e)*(1-e)+z*2*e*(1-e)+o*e*e
 const pinX=u=>at(x0,mx,x1,u),pinY=u=>at(y0,my,y1,u)
 if(detail){
  for(const f of [.2,.27,.34,.41,.48]){
   oval(pinX(f)+2.74*C,pinY(f)-2.8,.68,.74,'#48282f8a')
   oval(pinX(f)+2.8*C,pinY(f)-3.09,.34,.31,'#fff1ac')
  }
  const f=rear ? .48:.185
  line(pinX(f),pinY(f),pinX(f)+7*C,pinY(f)-6,'#7f441a',2.64)
  line(pinX(f),pinY(f),pinX(f)+7*C,pinY(f)-6,'#ffce53',1.58)
 }
 if(pose.ribbon&&!pose.calf&&s>-.43){
  g.save();g.translate(pinX(.36-.17*front)-2.11+(side===-1?31*smooth((s-.76)/.24):0),pinY(.36-.17*front)+2.57)
  g.rotate(-.14+sin(pose.phase*2.7)*.081+.147*pose.walk*sin(pose.stance))
  rosette(pose.ribbon,pose.phase)
  g.restore()
 }
 if(s>-.43){
  const f=.92-.42*front
  g.translate(pinX(f),pinY(f))
  g.rotate(.25*pose.walk*sin(pose.stance+.59)+.09*sin(pose.phase*2.1)+pose.graze*.18*C)
  bell()
 }
 g.restore()
}

function nape(pose,p,b,face,detail){
 const r=pose.reverse
 if(!r)return
 g.save()
 g.clip(path(face))
 const side=pose.profile<0?-1:1
 g.scale(side,1)
 const edge=-22.7+47.72*r
 g.beginPath();g.moveTo(-25,-25);g.lineTo(edge-1.26,-25)
 g.bezierCurveTo(edge+2.1,-14,edge-5.22,-11,edge-3.6,-6.51)
 g.bezierCurveTo(edge-2.73,-1.17,edge+1.3,-2.6,edge+2.12,2.54)
 g.bezierCurveTo(edge+3.8,10.14,edge-1.64,9.37,edge+.49,24)
 g.lineTo(-25,24);g.closePath()
 fill(spot(-4,-13.5,34,p[0],p[1],p[2],p[3]))
 g.clip()
 soft(edge-5,.7,7.21,15.9,'#fff1c32d')
 if(b!==1&&b!==5){
  paint('M-8 -24Q-4 -19 -6 -14Q-4 -9 -2 -8Q-.9 -6 -1 -3Q3 -7 4 -12Q10 -14 6 -23Z',
   grad(.2,-20,-.3,-4,'#fffce9','#efddbf','#fff6df'))
 }
 soft(-11,-4,10,16,'#fffac63d')
 soft(14,2,11,14,'#4d172766')
 if(detail){
  arc(-16,-5,-12,-15,-5,-17.5,'#fff7d755',1.19)
  arc(6.51,-16.89,11.13,-15,13.7,-11.4,'#fff2ca51',.76)
  for(let j=0;j<9;j++){
   const x=(j-4)*2.7,y=-13.31+4*sin(j*12.8)
   arc(x,y,x+.46,y+1.29,x-.44,y+2.14,'#ffe8cc31',.43)
  }
 }
 g.restore()
}
function directionalCow(pose,p,b,coat,strap,heading,detail){
 const c=axisComponent(cos(heading)),s=axisComponent(sin(heading)),S=abs(s),C=abs(c)
 const a={c,s,S,C,floorY:-4.28-8.74*S}
 const {walk,phase}=pose
 // The torso rolls gently over the supporting diagonal; toes remain planted.
 pose.balance=S*(1.17*walk*sin(pose.stance-.36)+.16*sin(phase*2.1))
 pose.look=c;pose.profile=c;pose.axis=true
 pose.reverse=smooth((-s-.06)/.68)
 pose.hx=pose.hx*c*(1-.136*pose.reverse)-.31*pose.balance+S*(1.37*sin(phase*1.87)+walk*.56*cos(pose.stance))
 pose.hy+=s*11.47-8.7*S-8.59*max(0,s)*(1-.94*pose.graze)+2.39*pose.reverse
 pose.tilt=pose.tilt*c+S*.042*sin(phase*1.39)
 pose.yaw=pose.yaw*.81+c*.45
 const legs=[]
 for(const rear of [true,false])for(const side of [-1,1])legs.push(cowFoot(a,pose,rear,side))
 legs.sort((x,y)=>x.depth-y.depth)
 pose.feet=legs
 shade(-6*c,a.floorY-1.48*s,31+31*C,9.9+10.33*S)
 for(const l of legs)soft(l.x,l.ground,7.33+.41*l.rise,2.31,l.rise>2?'#3121144c':'#23190ba4')
 for(const l of legs)cowLeg(l,a,p,b,detail)
 if(s>=0)cowTail(a,pose,p,detail)
 const away=s<=-.605
 if(away){
  cowThroat(a,pose,p,strap,detail)
  head(pose,p,b,coat,detail)
 }
 milkBag(a,pose)
 cowBarrel(a,pose,p,b,coat,detail)
 for(const l of legs)if(l.depth>0)cowThigh(l,a,p,b,detail)
 if(!away){
  cowThroat(a,pose,p,strap,detail)
  head(pose,p,b,coat,detail)
  // As the head passes behind the shoulder, reveal the existing coat
  // along the rounded shoulder line. Both passes use identical geometry.
  if(s<-.315){
   const turn=smooth((-s-.25)/.355),brow=-3.1+turn*46
   const side=c<0?-1:1
   g.save();g.scale(side,1)
   g.beginPath();g.moveTo(-4,-94);g.lineTo(brow-6,-94)
   g.bezierCurveTo(brow+4,-71,brow+1,-48,brow-4,-36)
   g.lineTo(-4,-36);g.closePath();g.clip();g.scale(side,1)
   cowBarrel(a,pose,p,b,coat,detail);g.restore()
  }
 }
 if(s<0)cowTail(a,pose,p,detail)
}

function cow(ctx,i,x,y,k,t,dir=1,walk=0,grazing=0,stride=t*6,affection=0,cowData=null,stateName='idle',cue=null,heading=cue?.heading){
 g=ctx
 if(Number.isFinite(heading)){
  dir=axisComponent(cos(heading))<0?-1:1
  if(cue&&Number.isFinite(cue.heading)&&Object.keys(cue).length===1)cue=null
 }
 const breed=cowData?.breed??(i%2?2:0),coat=cowData?.coat??i%4
 const pigment=coats[breed]?.[coat]||coats[0][0]
 const dataValid=!!coats[breed]?.[coat]
 const pose=poseAt(i,t,dir,walk,grazing,stride,affection,cowData,stateName,cue)
 pose.calf=cowData?.calf===true
 g.save();g.translate(x,y)
 const density=densityAt(k)
 const detail=density>1.31
 bake=canBake&&density<2.75&&typeof g.drawImage==='function'
 g.scale(k,k);g.lineCap='round';g.lineJoin='round'
 const b=dataValid?breed:0,c=dataValid?coat:0
 const strap=straps[Math.abs(cowData?.id??i)%straps.length]||straps[0]
 const {turn,look}=pose
 if(Number.isFinite(heading)){
  directionalCow(pose,pigment,b,c,strap,heading,detail)
 }else{
  g.save()
  g.scale((dir<0?-1:1)*(1-.34*turn),1);g.translate(7.5*turn,0)
  torso(pose,pigment,b,c,detail)
  if(turn<.52){
   g.translate(11,0);g.scale(1-smooth((turn-.13)/.39),1);g.translate(-11,0)
   neck(pose,pigment)
  }
  g.restore()
  if(turn>.05)chest(pose,pigment)
  collar(pose,strap,dir<0?-1:1,detail)
  pose.hx*=look;pose.tilt*=look
  head(pose,pigment,b,c,detail)
 }
 g.restore()
 bake=false
 if(affection){
  const beat=t*.58+pose.seed*.49,f=beat-floor(beat)
  const face=Number.isFinite(heading)?axisComponent(cos(heading)):dir
  heart(x+face*19*k,y+(-92-3.3*sin(t*3))*k,k*(.68+.091*sin(5.7*t)),1)
  heart(x+face*(30+4.21*f)*k,y+(-88-15*f)*k,k*.41,sin(PI*f))
 }
 if(cue||Number.isFinite(heading))return pose
}

// Reuse the milk-drop monogram already shipped in the game's logo.svg.
const seal='M17.837 18.402a1.05 1.05 0 00-.772-.334h-1.036c-.536 0-.99.406-1.055.945-.338 2.782-2.823 4.802-5.909 4.802s-5.57-2.02-5.909-4.8a1.07 1.07 0 00-1.054-.946H1.066c-.295 0-.569.119-.772.335a1.08 1.08 0 00-.288.852C.6 24.2 5.282 27 9.065 27c4.9 0 8.61-3.55 9.064-7.805a1.08 1.08 0 00-.292-.793M4.813 8.706h1.148a1.07 1.07 0 00.97-.632L8.632 4.39a.48.48 0 01.868 0l1.7 3.68c.173.384.554.632.97.632h1.148c.784 0 1.3-.8.972-1.507l-2.61-5.57C11.153.516 10.322 0 9.067 0S6.981.516 6.455 1.624L3.837 7.208a1.06 1.06 0 00.976 1.498'
const sealMiddle='m1.358 17.302 1.135.002c.47 0 .89-.319 1.021-.773q.23-.8.583-1.799a.48.48 0 01.89-.046l2.32 4.948c.174.374.552.615.961.615h1.599c.409 0 .786-.241.961-.614l2.32-4.95a.48.48 0 01.89.047q.35.99.584 1.799c.13.454.55.773 1.021.773h1.07a1.072 1.072 0 001.028-1.354c-.41-1.509-1.107-3.438-2.129-5.896a1.06 1.06 0 00-.98-.658h-1.823c-.41 0-.787.24-.962.614l-2.343 5a.48.48 0 01-.871 0l-2.344-5a1.07 1.07 0 00-.961-.614H3.504c-.43 0-.814.258-.98.658C1.5 12.512.804 14.44.393 15.949a1.073 1.073 0 00.964 1.353'
function emblem(x,y,scale,paintColor){
 g.save();g.translate(x,y);g.scale(scale,scale);g.translate(-9,-13.5)
 paint(seal,paintColor);paint(sealMiddle,paintColor);g.restore()
}

function mill(ctx,X,Y,r,angle=0){
 g=ctx;g.save();g.translate(X,Y);g.scale(r/82,r/82)
 g.lineJoin='round';g.lineCap='round'
 // The vanes cast their shadow consistently below the hub in world space.
 g.save();g.translate(.94,2.03);g.rotate(angle)
 for(let i=0;i<4;i++){
  paint('M-5 -4L-5 -82H15L13 -26H.65V-4Z','#51201347')
  g.rotate(PI/2)
 }
 g.restore();g.save();g.rotate(angle)
 const timber=grad(-5,-3,.47,-3,'#733322','#ce6134','#8e311d')
 const flax=grad(0,-81,1,-24,'#fffedba9','#fbe8b898','#fffce5b3','#deb180a0')
 for(let i=0;i<4;i++){
  paint('M-3 -26L-4 -81H14.6L13 -26Z',flax,'#9d674146',1.12)
  paint('M1 -79L13 -79L3 -59L13 -51L2 -45Z','#fff1c061')
  for(const x of [3.7,8.64,14]){
   line(x,-26,x+.39,-80,'#99613c78',2.36)
   line(x-.34,-26,x+.21,-80.65,'#ffebc8',1.43)
  }
  for(let j=0;j<9;j++){
   const y=-26.6-6.7*j,w=13.6+j*.11
   line(-.25,y+.5,w,y+.6,'#965326bb',2.28)
   line(-.25,y,w,y,'#fff8e3',1.62)
  }
  paint('M-5 -2L-4.85 -80.9Q-2.75 -83 .5 -81L.33 -2Z',timber,'#67291e',.93)
  line(-1.08,-9,-1.26,-80,'#ffbb766d',1.04)
  line(-3.58,-13,-3.86,-77,'#bf372b',1.11)
  for(const y of [-17,-28,-78]){
   line(-4.87,y,.15,y,'#723725',1.8)
   line(-4.54,y-.41,.01,y-.41,'#fec676',.76)
   oval(-2.3,y-.4,.76,.76,'#ffe8ad')
  }
  g.rotate(PI/2)
 }
 g.restore()
 oval(.6,.7,9.18,9.21,'#582b21')
 oval(0,0,8.45,8.45,spot(-2.2,-3,10,'#fcbd76','#cd4824','#87201b'))
 oval(-.22,-.7,5.69,5.69,'#79251a')
 oval(-.31,-1,4.91,4.91,spot(-1.34,-3,6,'#ffefb2','#faa83e','#ab431a'))
 oval(-1,-1.37,2.48,2.48,'#502822')
 g.rotate(angle)
 for(let j=0;j<6;j++){
  oval(0,6.86,.73,.71,'#ffdaa0')
  g.rotate(PI/3)
 }
 g.restore()
}

const trucks={
 feed:['#ffdf69','#ee8b20','#ac470f','#793719'],
 milk:['#9ce2ff','#3088d8','#1459af','#193563'],
 boxes:['#79d7b1','#209679','#146249','#123e33'],
 order:['#9adb79','#28975a','#126342','#123e30'],
 sale:['#ffad72','#e35731','#a92f22','#682123'],
 empty:['#a3d9b4','#3a8c75','#165d4c','#1d4035'],
 tractor:['#c7ee64','#67aa38','#2e7936','#214523']
}
const steel=(y,h)=>grad(0,y,1,y+h,'#effcff','#8ea7ac','#5f707b','#c9dce6','#697988')
function wheel(x,y,r,roll,track=false,far=false){
 g.save();g.translate(x,y);g.scale(r*.92/11,r/11)
 const rubber=grad(-2,-11,4,10,'#544e58','#33333f','#171926','#12111e')
 oval(3,0,11.12,11.16,'#14121a')
 oval(0,0,11.25,11.16,rubber)
 if(!far){
  g.save();g.rotate(roll)
  const n=track?18:15
  for(let i=0;i<n;i++){
   if(track)paint('M-1.7 -10.4L-.95 -12.17L2 -12.37L1.22 -10.45Z','#28232c','#191923',.32)
   else line(.2,-10.38,1.03,-9.64,'#9a909849',.72)
   g.rotate(tau/n)
  }
  g.restore()
  oval(.04,.07,8.68,8.68,'#12151f')
  oval(-.2,.02,7.93,7.93,rubber)
  oval(-.31,-.14,6.74,6.8,track?grad(0,-7,1,7,'#fff889','#dc8d26','#eda330'):steel(-7,14))
  oval(-.52,-.16,5.58,5.51,track?'#9a3f14':'#344154')
  oval(-.46,.12,4.45,4.67,track?'#eca531':steel(-4,8))
  g.save();g.rotate(roll)
  for(let l=0;l<6;l++){
   oval(0,-3.76,.79,.8,'#3e3130')
   oval(-.23,-3.72,.45,.48,'#f3f9e9')
   g.rotate(tau/6)
  }
  g.restore()
  oval(-.54,.12,2.36,2.38,track?'#76421b':'#34404d')
  oval(-.79,-.02,1.67,1.67,steel(-2,4))
  arc(-7.5,-4.2,-4.7,-9.26,1.58,-8.67,'#c6c3cd6b',.38)
 }
 g.restore()
}
function deck(p){
 paint('M-63 -22L-48 -32L27 -23L10 -12Z',grad(0,-31,0,-10,'#d2b08d','#765042','#deb785'),'#634339',.91)
 for(let i=0;i<7;i++)line(i*10-61,-21+(i-1)*1.19,i*10-47,-31+(i-1)*1.19,'#6c4633',.76)
 paint('M-63 -22L10 -14V-8L-63 -15Z',grad(0,-25,0,-7,...p),'#522c23',.77)
}
function hay(x,y,tilt=0){
 g.save();g.translate(x,y);g.rotate(tilt)
 paint('M-16 -9L-8 -14L22 -10L14 -4V10L-16 7Z',grad(0,-14,0,9,'#fff6ac','#ffd05e','#df8b1c'),'#ad591e',.75)
 paint('M14 -5L22 -10V5L14 10Z',grad(0,-10,0,8,'#d68419','#a2511a'),'#874117',.51)
 paint('M-16 -9L-8 -14L22 -10L14 -5Z','#ffe98c')
 for(let n=0;n<27;n++){
  const a=n*8.7%29-15,b=-7+10*(.5+.5*cos(n*8.59))+a*.1
  arc(a,b,a-1.35,b+2.38,a+.08,b+4+sin(n*7),n%2?'#b8601857':'#fff393cf',.65)
  if(n<11)line(-14+n*2.47,-9+n*.26,-7+n*2.43,-12+n*.34,'#e2ab37',.69)
  if(n<10)line(15,-4+n*1.41,21,-8.23+n*1.41,'#eaba4d84',.81)
 }
 for(const a of [-9.73,6.62]){
  line(a,-7.21+a*.12,a,8+a*.1,'#8b4719',1.32)
  line(a-.45,-7.1+a*.12,a-.45,7.6+a*.1,'#ffe7a4',.62)
  line(a,-7.34+a*.11,a+8,-12.89+a*.12,'#af7a3a',1.11)
 }
 g.restore()
}
function pallet(x,y,color){
 g.save();g.translate(x,y)
 paint('M-16 -9L-8 -14L22 -10L14 -5V10L-16 7Z',grad(0,-11,0,9,'#d99a51','#fac983','#bd7333'),'#7f481e',.79)
 paint('M-16 -9L-8 -14L22 -10L14 -5Z','#ffe5ac')
 paint('M14 -5L22 -10V5L14 10Z','#ad6634','#703b15',.65)
 paint('M-4 -7L4 -12L11 -11L2 -7L1 .1H-4Z','#ffefbdac')
 paint('M-11 -4L-2 -2V5L-11 3Z','#fffde7')
 emblem(-6.41,.43,.21,color)
 line(2.5,4,11,5,'#714423',.73)
 line(5,-3,10,-2,'#a8612c',1.7)
 g.restore()
}
function flatbed(kind,p){
 deck(p)
 const grain=kind==='feed'
 if(kind!=='empty'){
  const load=grain?hay:pallet
  load(-46,-37,grain?-.04:'#247252')
  load(-14,-33,grain ? .025:'#247252')
  load(-30,-53,grain ? .036:'#2b74be')
 }
 const planks=grain?['#f5ae42','#b24f1a','#d87f28']:p
 for(let j=0;j<2;j++){
  g.save();g.translate(0,-j*6.64)
  paint('M-63 -21L10 -13V-7L-63 -15Z',grad(-30,-23,-31,-10,...planks),'#402529a4',.83)
  line(-62,-20.8,9,-13,'#fff4cc8e',.83)
  if(grain)arc(-61,-18.41,-31,-16.67,8,-11.24,'#7c351574',.79)
  g.restore()
 }
 for(let a=-61;a<9;a+=22.23){
  const top=-28+(a+62)*.109
  line(a,top,a,top+13.2,'#373748',3.19);line(a,top,a,top+12.5,'#a6aaab',1.75)
  oval(a,top+2,.58,.71,'#414558');oval(a,top+10,.56,.66,'#404352')
 }
}
function tanker(){
 const tank=grad(0,-56,-4,-12,'#fffbee','#cfdae9','#fffefe','#9cb0cc','#658aa7','#c8e5ef','#495e74')
 paint('M-49 -55L4 -50Q17 -48 17 -30Q16 -14 6 -10L-53 -16Z',tank,'#516273',.81)
 paint('M-50 -30L12 -24V-18L-50 -24Z',grad(0,-33,0,-18,'#75cbf8','#2387cb','#194891'))
 line(-49,-29.33,11,-23.31,'#d6feffab',.71)
 oval(-50,-35,15.6,20,grad(-58,-50,-43,-17,'#fafbf3','#aac9df','#586879'),-.11)
 oval(-50,-35,13.07,17.5,grad(-53,-51,-46,-15,'#728b9a','#fffef4','#708ba5','#bad1db','#5f7485'),-.09)
 arc(-60,-42,-55,-54,-46,-50,'#fffdeeec',1.3)
 for(const a of [-32.7,-2.1]){
  g.save();g.translate(a,(a+33)*.091)
  paint('M0 -53Q-9.64 -36 -2 -15',null,'#415772',3.61)
  paint('M.51 -53Q-9.14 -36 -1.5 -15',null,'#bbceca',2.66)
  paint('M.62 -51Q-3.85 -42 -3.62 -34',null,'#fffef2',1.02)
  oval(-3.56,-23,1.6,1.9,'#6c7a86')
  oval(-3.79,-23.45,.73,.93,'#c0dce5')
  g.restore()
 }
 oval(-20.42,-35,9.72,10.01,'#eefaff')
 emblem(-20.42,-35,.62,'#12648b')
 paint('M-29 -53V-57L-12 -56V-51Z',steel(-57,6),'#47566a',.64)
 oval(-20.54,-56.41,8.69,1.85,'#ced7d9',.08)
 oval(-20.78,-56.57,6.54,1.06,'#7a8b9d',.08)
 // Steel ladder and discharge tap.
 for(let i=0;i<6;i++)line(-56,-48+i*5.41,-49,-47+i*5.41,'#5d7381',1.61)
 for(const x of [-56,-49]){
  line(x,-51,x,-17,'#425671',2.33);line(x-.35,-51,x-.35,-17,'#f9ffff',.93)
 }
 oval(-42,-28,3.64,4.3,'#556674')
 oval(-42.55,-28.65,2.55,3.2,'#db4336')
 line(-43,-30,-41,-27,'#fca77d',1.37)
}

function fridge(p,market){
 paint('M-62 -55L-47 -62L24 -56L10 -48V-8L-62 -15Z',grad(-38,-62,-43,-8,'#fffef4','#fffffa','#f3f2e5','#bfced0'),'#73858d',.8)
 paint('M-62 -55L-47 -62L24 -56L10 -48Z',grad(0,-61,0,-50,'#fffefe','#c7d2d5','#eff7f7'),'#78949f',.59)
 for(let j=0;j<4;j++)line(-57+j*2.28,-55.8-j*1.15,9+j*2.25,-49.85-j*1.15,'#dbe7e7',.78)
 paint('M-61 -31Q-47 -38 -25 -27T10 -24V-8L-61 -15Z',grad(-43,-37,-45,-11,p[0],p[1],p[2]))
 paint('M-61 -19Q-43 -27 -29 -20T9 -17V-10L-60 -16Z',p[2])
 line(-60.45,-53,9,-46.46,'#a0acb9',.56)
 line(5,-46.95,5,-11,'#68797aa6',1.06)
 line(-58,-53,-58,-17,'#73818b87',1.31)
 for(let j=0;j<6;j++){
  oval(-58,-51+j*6.43,.49,.51,'#566578')
  oval(5,-46+j*6.41,.45,.56,'#566578')
 }
 // Cooling unit above the cab.
 paint('M9 -48L23 -55L29 -51V-44L12 -40Z',steel(-55,15),'#5e747d',.76)
 for(let n=0;n<4;n++)line(16,-47+n*1.53,27,-50+n*1.53,'#334352',.84)
 g.save();if(market)g.translate(0,4.72)
 oval(-27.22,-33.18,15.16,14.94,p[2]+'d5')
 oval(-27.5,-33.77,14.69,14.3,'#fff9df')
 emblem(-27.52,-33.85,market ? .8 : .89,market?p[2]:'#12573e')
 g.restore()
 for(const sign of [-1,1]){
  g.save();g.translate(-27.32+sign*18,-30);g.scale(sign,1)
  paint('M0 0Q3.2 -6 9 -5Q7 -.4 0 0ZM2 1.44Q6 -1 10 2.7Q4 4.1 2 1.44Z',
   market?'#ffe9bd':'#8fc453')
  g.restore()
 }
 if(market){
  for(let j=0;j<8;j++){
   g.save();g.translate(j*8,-.6+j*.74)
   paint('M-58 -51H-50V-45Q-54 -41 -58 -45Z',j%2?'#fff4c4':p[1],'#8847274b',.72)
   g.restore()
  }
 }
}
function driver(){
 paint('M-6 8Q-4 2 -.23 2Q6 2 7 9Z','#e7ce88')
 oval(-1.7,-2,4.31,5.53,'#56372e')
 oval(.18,-1.54,3.86,4.56,grad(0,-6,.1,3,'#fff2c5','#f6bc83','#d98860'))
 oval(3.53,-.81,1.45,1.16,'#f2b47a')
 oval(1.81,-2.18,.62,1.01,'#211628')
 paint('M-4 -6Q-1 -3 1 -4Q-2 -2 -2.46 .4L-4 .91Z','#593022')
 oval(-2.47,-.65,1.07,1.4,'#ffbf88')
 paint('M-5 -4Q-5 -9 -.89 -9Q2 -9.6 4 -5Q8 -6 6 -4.6Q2 -3 -5 -4Z','#186344')
 arc(-4,-5,0,-4.81,3.83,-5.3,'#9ad893',.68)
 arc(1.67,1.15,2.15,1.72,3.5,.44,'#893d2b',.56)
 line(.25,5.46,6.86,7,'#f4c18d',2.3)
 line(7,5.83,9,8.85,'#332936',1.7)
}
function lamp(x,y,w,h,amber=false){
 oval(x+.34,y+.45,w+.52,h+.62,'#303748')
 oval(x,y,w+.31,h+.36,'#becaca')
 oval(x,y,w,h,amber?'#ffa536':'#fff0a0')
 oval(x-w*.25,y-h*.24,w*.56,h*.46,'#fffbe2')
}
function cab(p){
 const glass=grad(0,-43,7,-17,'#1c3545','#65aac4','#35586b','#1f3344')
 paint('M8 -41Q10 -47 26 -49Q49 -52 52 -44L62 -23.7L62 -4L42.33 2L8 -4Z',
  grad(10,-45,4,2,...p),'#343038',.84)
 paint('M9 -44L21 -50Q25 -51 47 -49L53 -45.6L38 -40.9Z',p[0],'#6d6b645c',.63)
 arc(10,-44,22,-41,37,-41.22,'#fff3cfae',.88)
 paint('M38 -40L52 -44L61 -23L42 -18Z',glass,'#153143',1.11)
 paint('M14 -40L31 -38.61L35.83 -20.91L14 -23Z',glass,'#243e48',1.16)
 g.save();g.translate(23.72,-29.37);driver();g.restore()
 paint('M16 -38.24L29.01 -37.66L15.16 -26ZM42 -39L49 -41L44.5 -29ZM47 -22L54 -37L57 -30L53 -24Z','#d4f6ff66')
 paint('M14 -21L36.1 -19.31L36 -5.51L14 -7Z',null,p[2],.83)
 paint('M40 -20L62 -26V-8L41 -1Z',p[2])
 paint('M42 -16L62 -21V-9L42 -4Z','#173641')
 for(let i=0;i<4;i++)line(43,-14+i*2.54,60,-18.8+i*2.54,'#aed0d7',1.06)
 line(45,-21,55,-27,'#233944',.92)
 line(45,-24.07,57,-27.44,'#1e2e3b',.81)
 line(16,-18.78,21,-18.23,'#204041',2.48)
 line(16.38,-19.36,20.82,-18.96,'#b5dcde',.92)
 line(38,-26,34.5,-22.95,'#30323b',1.6)
 oval(36.5,-28,2.53,5.51,'#233344')
 oval(36,-28.71,1.56,4.18,steel(-34,9))
 oval(37,-42.11,1.91,1.09,'#ffbf44')
 lamp(43.5,-12.37,2.19,3.08)
 lamp(60,-16.29,1.37,2.41)
 lamp(36.48,-14.74,1.38,1.54,true)
 paint('M-63 -15L42 -4L64 -10V-3L42 4L-63 -9Z',steel(-10,15),'#465062',.65)
 paint('M42 -3.94L64 -10V-3L42 4Z',steel(-5,8),'#4f5762',.49)
 paint('M-55 -5Q-53 -17 -42 -16Q-32 -16 -29 -3L-34 -3L-51 -5.44Z',p[3])
 paint('M12 1Q13 -13 24 -12.39Q36 -11.8 38 2L33 2L15 2Z',p[3])
 arc(12,-.11,23.35,-23.5,37.75,1.34,p[1],1.61)
 paint('M-27 -8.91L8 -5.5V1L-27 -2.11Z',steel(-9,11),'#5d656c',.53)
 line(-24,-8,-24,-2.8,'#334651',2);line(5,-5,5,-.15,'#334651',2)
 line(-60.44,-15.5,-60.44,-10.19,'#c32920',2.23)
 line(-61,-15.14,-61,-13.56,'#ffdb96',1.3)
}
function tractor(p){
 // Tall glass cab, amber beacon, air intake and louvred engine cover.
 paint('M-50 -26L31 -26V-8L-34 -6Z','#41404c')
 paint('M-39 -30L-36 -59L-15 -65L1 -60L11 -21L-33 -15Z',grad(-22,-62,-17,-21,'#16445b','#79b2cf','#1e3940'),'#2b3544',3)
 g.save();g.translate(-16,-41);g.scale(1.38,1.38);driver();g.restore()
 paint('M-33 -55L-21 -54L-34 -36ZM-2 -54L3 -39L-8 -26L-9 -42Z','#c1ecfa79')
 line(-8,-55,-5,-25,'#273640',2.65)
 paint('M-44 -59L-20 -68L4 -64L7 -59L-9 -53L-40 -55Z',grad(-28,-68,-29,-52,...p),'#374329')
 line(-39,-58,-9,-56,'#f2ffab',1.24)
 line(-30,-64,-30,-70,'#313a3b',3.3)
 oval(-30,-68.62,3.59,3.49,'#ff940a')
 oval(-31,-69.3,1.56,1.61,'#ffef79')
 line(11,-38,11,-56,'#2e3141',4.4)
 line(11,-56,14.36,-58.76,'#303446',4)
 line(10.3,-41,10.3,-54,'#a1b8c3',1)
 paint('M-7 -30L4 -39L41 -36L52 -27V-10L-7 -9Z',grad(-21,-38,-24,-8,...p),'#324824')
 paint('M0 -29L7 -37L41 -34L35 -27Z',p[0])
 paint('M35 -28L52 -27V-10L34 -11Z','#173c39','#353d44',.65)
 for(let i=0;i<5;i++)line(36,-25+i*2.6,51,-24+i*2.6,'#8cadac',.83)
 for(let i=0;i<5;i++)line(3+i*3,-26,2+i*3,-19,p[3],1.28)
 lamp(38,-24,2,2.86);lamp(49,-23,2.33,2.74)
 paint('M-59 -23C-51 -47 -13 -43 -9 -19L-17 -19Q-37 -46 -57 -21Z',p[2],'#173729',1.3)
 arc(-57,-25,-36,-53,-10,-22,p[0],2.21)
 paint('M-12 -21L5 -19V-2L-10 -6Z','#2a3033')
 for(let n=0;n<3;n++)line(-12,-18+n*5,4,-16+n*5,'#b9c1b5',1.95)
 line(38,-8,56,-10,'#212132',5.5)
}
// Truck space is longitudinal, lateral, upwards. The camera sees the top
// and either of the two ends. Body panels keep their world coordinates
// through every bend, including on northbound routes.
const groundPitch=.355,vertical=.9349
function point(v,x,w,z){
 return [x*v.c-w*v.s,v.y+groundPitch*(x*v.s+w*v.c)-vertical*z]
}
function sidePlane(v,w,draw){
 if(v.C<.002)return
 g.save()
 g.transform(v.c,groundPitch*v.s,0,vertical,-w*v.s,v.y+w*v.c*groundPitch)
 draw()
 g.restore()
}
function endPlane(v,x,draw,slope=0){
 if(v.S<.002&&!slope)return
 const sign=slope?1:v.end
 g.save()
 g.transform(v.s*sign,-v.c*groundPitch*sign,slope*v.c,vertical+groundPitch*slope*v.s,x*v.c,v.y+groundPitch*x*v.s)
 draw()
 g.restore()
}
function topPlane(v,z,draw){
 g.save()
 g.transform(v.c,groundPitch*v.s,-v.s,groundPitch*v.c,0,v.y-z*vertical)
 draw()
 g.restore()
}
function quad(x,y,u,w,color,border,width=.49){
 g.beginPath();g.moveTo(x,y);g.lineTo(u,y);g.lineTo(u,w);g.lineTo(x,w);g.closePath()
 if(color)fill(color)
 if(border)stroke(border,width)
}
function rail(v,x,w,z,xx,ww,zz,color,width){
 line(...point(v,x,w,z),...point(v,xx,ww,zz),color,width)
}
function box3(v,x0,x1,w0,w1,z0,z1,colors){
 sidePlane(v,v.side>0?w1:w0,()=>quad(x0,-z0,x1,-z1,colors[0],colors[3]))
 endPlane(v,v.end>0?x1:x0,()=>quad(-v.end*w0,-z0,-v.end*w1,-z1,colors[1],colors[3]))
 topPlane(v,z1,()=>quad(x0,w0,x1,w1,colors[2],colors[3]))
}
function rim(roll,track){
 const ink=track?'#ffc44e':'#dbe7eb'
 layer(track?'field-rim':'road-rim',-13,-13,26,26,()=>{
  oval(0,0,11,11,grad(-4,-11,1,11,'#393a49','#252934','#151723','#292a38'))
  oval(0,.08,9.69,9.7,grad(-1,-9,-1,10,'#515564','#30313d','#1c1d2a','#10121d'))
  oval(.04,.09,7.84,7.82,'#121823')
  oval(0,0,6.61,6.62,track?grad(-4,-5,2,6,'#fff6a7','#ffbf38','#b14a14','#ffd055'):steel(-6,12))
  oval(0,0,5.53,5.56,track?'#8d411a':'#374455')
  oval(0,.15,4.37,4.37,track?grad(-3,-4,2,4,'#e48715','#ffe67a','#ffb21f'):steel(-4,8))
  arc(-8.33,-4.13,-6.43,-9.14,1.6,-9.03,'#ffffff57',.44)
  arc(1.41,8.98,7.24,7.4,8.42,3.1,'#fff9bd18',.57)
 })
 g.save();g.rotate(roll)
 const n=track?18:14
 for(let j=0;j<n;j++){
  if(track)paint('M-2.04 -10.1L-1.01 -11.95L1.63 -12.2L.79 -10.14Z','#2d303b','#181a25',.31)
  else line(-.28,-10.63,.56,-9.63,'#aab7c43e',.55)
  g.rotate(tau/n)
 }
 for(let j=0;j<6;j++){
  oval(0,-3.82,.81,.8,'#172136')
  oval(-.22,-3.87,.44,.43,ink)
  g.rotate(PI/3)
 }
 g.restore()
 oval(-.16,-.12,2.41,2.41,track?'#92461c':'#1c2a3a')
 oval(-.21,-.17,1.8,1.8,track?grad(0,-2,0,2,'#fffeae','#e69026'):steel(-2,4))
 oval(-.51,-.83,.67,.51,'#ffffffbe')
}
function tire(v,axis,width,r,thickness,roll,near,track=false){
 const mid=(near?1:-1)*width*v.side
 const back=mid-thickness*v.side*.5,front=mid+thickness*v.side*.5
 const center=r*(track?1.038:.96)
 const at=(q,side,delta=0)=>point(v,axis+(r+delta)*cos(q),side,center+(r+delta)*sin(q))
 // Visible tangent points on the tread are solved from the wheel axis.
 // The sidewalls become edge-on in a head-on view but the tread still rolls.
 const h=atan2(groundPitch,vertical*v.s)
 const enter=h-PI*.5,exit=h+PI*.5
 sidePlane(v,back,()=>oval(axis,-center,r,r,'#121320'))
 const [cx,cy]=point(v,axis,mid,center)
 g.beginPath()
 g.moveTo(...at(enter,front))
 for(let j=1;j<=16;j++)g.lineTo(...at(enter+PI*j/16,front))
 for(let j=16;j>=0;j--)g.lineTo(...at(enter+PI*j/16,back))
 g.closePath();fill(grad(cx,cy-r,cx,cy+r,'#454554','#2e303b','#11141c','#0d1015'))
 stroke('#151420',.38)
 const spacing=tau/(track?18:21)
 for(let i=0;i<=11;i++){
  const a=enter+spacing*(i+(-roll/spacing-floor(-roll/spacing)))
  if(a>exit)break
  if(track){
   const extra=r*.078
   const k=at(a+.05,mid,extra)
   for(const side of [back,front]){
    line(...at(a-.096,side,extra),...k,'#171821',r*.17)
    line(...at(a-.059,side,extra),...k,'#454650',r*.081)
   }
  }else if(v.S>.08){
   line(...at(a,back),...at(a+.06,front),'#757b8858',.56)
   if(v.detail)line(...at(a+.064,back),...at(a+.113,front),'#040714bd',.61)
  }
 }
 sidePlane(v,front,()=>{
  g.save();g.translate(axis,-center);g.scale(r/11,r/11)
  if(near)rim(roll,track)
  else oval(0,0,11,11,grad(0,-11,0,11,'#373843','#10131d'))
  g.restore()
 })
}
function chassis(v,kind,p){
 const tractor=kind==='tractor'
 const axles=tractor?[[-27.1,18.7,18.02,11.6],[32.8,17.4,10.83,8.73]]:[[-38.91,17.75,11.31,7.13],[36.2,17.75,11.31,7.13]]
 topPlane(v,.13,()=>{
  soft(tractor?-5:-1,0,tractor?64:78,31,'#253016ad')
  soft(-6,0,51,25,'#17161c98')
  for(const [x,w,r] of axles)for(const sign of [-1,1])soft(x,sign*w,r*1.28,8.2,'#15121ab6')
 })
 for(const near of [false,true]){
  if(near){
   box3(v,tractor?-41:-58,tractor?49:56,-14,14,10.4,18.6,['#2e3542','#262832','#485364','#1c2330'])
   if(!tractor){
    box3(v,-22,17,-17.3,17.3,7.71,17.81,['#718498','#657e90','#9cb1b6','#293746'])
    sidePlane(v,17.5*v.side,()=>{
     quad(-20.57,-8.61,15,-17.16,steel(-17,10),'#364858')
     for(const x of [-15.13,8.84]){
      line(x,-8.76,x,-17.18,'#434d5b',2.13)
      line(x-.48,-8.88,x-.48,-17.28,'#b5c9ca',.68)
     }
     line(-20.16,-10.38,15.54,-10.38,'#141c288e',.75)
    })
   }
  }
  if(!tractor||!near||v.C<=.23){
   for(const [x,w,r,span] of axles)tire(v,x,w,r,span,v.roll*11.3/r,near,tractor)
  }
 }
 if(!tractor){
  box3(v,-61.3,11.2,-20.2,20.2,20.9,23.5,['#444a5e','#313f51','#98adbc','#364254'])
  sidePlane(v,20.7*v.side,()=>{
   paint('M-53 -12Q-53 -26 -38.9 -26Q-25 -26 -24.7 -12L-26.66 -12Q-27.21 -23.46 -38.9 -23.46Q-50.21 -23.46 -50.88 -12Z',
    grad(-45,-26,-43,-13,p[0],p[1],p[2]),p[3],.61)
   quad(-53,-12,-50.8,-3.5,'#2b2b36')
   line(-52.97,-6,-50.84,-6,'#d33c28',1)
   line(-23.5,-22.61,9,-22.61,'#d2dbd6',.82)
   for(const x of [-57,-19,5])oval(x,-22.46,1.42,.73,'#ffaf30')
  })
 }
}

function fleetBadge(x,y,r,p,mirror=1){
 g.save();g.translate(x,y);g.scale(mirror,1)
 oval(.12,.41,r*1.02,r*1.02,p[3]+'c7')
 oval(0,0,r,r,grad(-1,-r,1,r,'#ffffff','#fffdf1','#ebe3c7'))
 emblem(-.069,-.16,r*.0578,p[2])
 if(r>7){
  arc(-.88*r,-.31*r,-.63*r,-.93*r,-.16*r,-.93*r,'#fff',.58)
  arc(-.16*r,.95*r,.55*r,.95*r,.89*r,.34*r,'#bfc6bb',.46)
 }
 g.restore()
}
function dashboard(driverRear=false){
 g.save()
 paint('M-8.43 9Q-7.75 2.24 .12 2.04Q7.53 2.41 8.26 9Z','#f0b043')
 oval(-.05,-1.12,4.57,5.29,'#502d28')
 if(!driverRear){
  oval(.26,-.81,4.3,4.81,grad(-2,-6,.35,3,'#f79564','#ffe0a9','#f4b981'))
  for(const sign of [-1,1]){
   oval(1.77*sign,-1.01,.61,.98,'#252033')
   oval(4.17*sign,-.42,.7,1.14,'#ffab76')
  }
  arc(-1.14,1.04,.13,2.78,1.41,1,'#8d3f27',.51)
  line(-5.18,3.63,.77,8.68,'#174038',1.46)
 }else{
  paint('M-6.18 8V3Q0 .27 6 3V8Z','#36404e')
 }
 paint('M-5 -3.17Q-4.8 -8.45 0 -8.29Q4.76 -8.41 5.26 -3.16Z',
  grad(0,-8,0,-3,'#78ba76','#147550','#125038'),'#173942',.26)
 if(!driverRear){
  oval(.33,-3.26,5.55,.89,'#075440')
  oval(.13,-5.47,1.43,1.14,'#fff3c9')
  arc(-6.21,9.2,-.47,.18,6.37,9.27,'#17202d',1.36)
  for(const sign of [-1,1])oval(sign*4.33,6.75,1.06,1,'#ffca8b')
 }
 g.restore()
}
// The driver is a single figure in the cab, seen successively through
// the door, the pillar and the windscreen. The pillars stay in front.
function occupant(v,farm=false){
 const side=v.side,end=v.end
 const rear=v.s<0
 const w=farm?13.61:20.17
 const sideWindow=farm?
  [[-39.55,32.85],[-37.4,57.34],[-1.73,57.34],[2.49,32.85]]:
  [[19.8,34.4],[19.86,46.88],[41.27,46.85],[47.62,33.27],[22.34,32.03]]
 const endWindow=farm?
  [[-12.87,57.8],[12.87,57.8],[12.87,33.23],[-12.87,33.23]]:
  rear?[[-13.97,46.7],[13.97,46.7],[13.97,34.3],[-13.97,34.3]]:
  [[-17.2,48.85],[17.2,48.85],[17.2,34.56],[-17.2,34.56]]
 const atEnd=h=>farm?(rear?-41.95:3.8):rear?11.11:69.71-.466*h
 const crossing=smooth((v.S-.25)/.48)
 const profile=crossing<.5
 const px=farm?-17.97:31.72
 const py=farm?43:37.94
 const sideSpot=point(v,px,side*w,py)
 const endSpot=point(v,atEnd(py),farm?0:-7.54,py+(farm?0:1.47))
 const x=sideSpot[0]+(endSpot[0]-sideSpot[0])*crossing
 const y=sideSpot[1]+(endSpot[1]-sideSpot[1])*crossing
 const scale=farm?1.17:.93
 for(const window of [false,true]){
  if(window?v.S<.22:v.C<.13)continue
  const corners=window?endWindow:sideWindow
  g.save();g.beginPath()
  for(let j=0;j<corners.length;j++){
   const [a,h]=corners[j]
   const p=window?point(v,atEnd(h),-end*a,h):point(v,a,w*side,h)
   if(j)g.lineTo(...p);else g.moveTo(...p)
  }
  g.closePath();g.clip()
  g.translate(x,y+v.moving*.21*sin(v.roll*2.12))
  g.scale(profile?side*scale:scale,scale)
  g.globalAlpha*=.94
  if(profile)driver()
  else dashboard(rear)
  g.restore()
 }
}
function cabSide(p){
 paint('M11.1 -21L11.13 -46Q11.14 -52.1 17.23 -52.27H44.61Q46.13 -52.32 47.16 -49L55.18 -31L58.44 -29.4V-15.14L51.2 -13.71Q50 -25.91 36 -26Q22.43 -26 21.39 -14.77H12.46Z',
  grad(9,-51,16,-16,p[0],p[1],p[1],p[2]),p[3],.72)
 paint('M16.03 -16.1L16 -47Q16.16 -49 18.6 -49L43.26 -48.87L50.4 -31.59L43.42 -25.66Q24 -31.19 19.27 -16Z',null,p[3]+'ac',.6)
 const pane='M19.32 -34.17V-44.53Q19.48 -47.28 22.21 -47.27L41.76 -47.13L48.16 -32.81L22.13 -31.44Q19.21 -31.3 19.32 -34.17Z'
 paint(pane,grad(20,-48,44,-29,'#385070','#387297','#225073','#152b43'),'#132c40',1.24)
 g.save();g.clip(path(pane))
 paint('M18 -48L30 -46L17 -33ZM31 -49H37L21 -30H18Z','#c4f4ff5e')
 paint('M20 -29L18 -39Q23 -43 26 -41L27 -30Z','#253341')
 arc(39,-32.65,40.51,-36.48,44.54,-36.59,'#192b3e',1.25)
 line(41.31,-35.94,44,-32.55,'#182c39',1.14)
 paint('M47 -48L52 -43L37 -30H33Z','#c9f4ff34')
 line(41,-47.4,45.33,-32.49,'#152f43',.93)
 g.restore()
 arc(19,-47.1,28,-49.86,41,-48.3,'#fffbd789',.72)
 line(18.67,-28.32,23.39,-28.45,p[3],1.62)
 line(19.06,-28.78,23.12,-28.82,'#d7ddcb',.75)
 line(45.48,-29.53,56.37,-30.12,'#fff7ca93',.74)
 paint('M21 -12Q21 -25.98 36 -26Q51 -25.78 51.51 -12L48.47 -12Q48 -23.11 36 -23.32Q24.51 -23.32 23.74 -12Z',
  grad(22,-26,22,-13,p[0],p[1],p[2]),p[3],.65)
 arc(21.22,-15.8,23.48,-28.63,41.75,-25.24,'#f8f3d893',.93)
 quad(11.34,-15.52,20.99,-12.81,steel(-16,5),'#2e3f52')
 quad(11.84,-11.84,19.95,-8.49,'#627687','#2b3549')
 line(11.86,-11.48,19.88,-11.53,'#dae6de',.97)
 oval(53.17,-25.89,2,1.11,'#ffb22e')
 oval(53.05,-26.31,1.39,.34,'#fff7c1')
 quad(51.51,-18.36,59.61,-12.74,steel(-18,6),'#294056')
}
function windscreen(p){
 paint('M-20.22 -51.31Q-19 -52.8 -15 -52.8H15.19Q20 -52.43 20.25 -50.71L20.18 -30.8H-20.15Z',
  grad(-17,-47,13,-29,p[0],p[1],p[2]),p[3],.71)
 const glass='M-17.81 -48Q-17.55 -49.38 -15.21 -49.45H15.46Q17.82 -49.36 17.82 -47.74L17.61 -34.05Q.15 -32.73 -17.45 -34.13Z'
 paint(glass,grad(0,-49,0,-33,'#203455','#548ca5','#294665','#122739'),'#10273a',1.17)
 g.save();g.clip(path(glass))
 oval(-8.21,-35.48,5.92,5.67,'#203047')
 oval(8.21,-35.48,5.92,5.67,'#203047')
 paint('M-17 -51L-8 -52L-18 -37ZM-3 -53L3 -51L-12 -32H-16ZM18 -50L19 -45L7 -34Z','#e6ffff51')
 line(-19,-32.42,18,-32.42,'#132134',3.51)
 g.restore()
 for(const sign of [-1,1]){
  const x=sign*8.43
  line(x-2,-33.82,x+6,-37.52,'#141f2d',.71)
  line(x-2.2,-33.86,x-4.49,-33.38,'#141f2d',.77)
 }
 arc(-15,-50.09,0,-51.53,14.48,-50.11,'#eefaf8a1',.93)
}
function frontCab(p){
 paint('M-20.27 -29.58H20.24V-14.32H-20.28Z',
  grad(-4,-32,-4,-14,p[0],p[1],p[2]),p[3],.6)
 paint('M-11.61 -28.59Q0 -30 11.7 -28.58L10.42 -18.3H-10.27Z','#142b39','#293848',.72)
 for(let i=0;i<4;i++){
  const y=-27.15+2.4*i
  line(-10.36+i*.31,y,10.45-i*.31,y,'#778b96',1.15)
  line(-10.32+i*.31,y-.44,10.41-i*.31,y-.44,'#b7cdd1',.38)
 }
 fleetBadge(.01,-24.13,4.67,p)
 for(const sign of [-1,1]){
  g.save();g.scale(sign,1)
  paint('M12.73 -25.31L19.17 -26V-20Q18.82 -18.71 16.61 -18.93H13Z',
   grad(13,-25,13,-19,'#f7f9d7','#d1d2b6','#7d959f'),'#29425a',.7)
  lamp(15.61,-22.24,2.09,1.94)
  line(18.51,-25.41,18.41,-21.35,'#ff9a22',1.14)
  g.restore()
 }
 paint('M-20.82 -18.32Q.2 -17.66 20.87 -18.31L20.92 -12.56H-20.98Z',steel(-18,6),'#394452',.78)
 quad(-11.48,-16.17,11.71,-12.74,'#1e303f')
 quad(-5.12,-16.21,5.23,-13.01,'#eef1e0')
 for(const x of [-16.88,16.87])lamp(x,-15.45,1.64,.89)
}
function hardTop(v,x0,x1,z,p){
 topPlane(v,z,()=>{
  g.save();g.translate(x0,0);g.scale((x1-x0)/37,1)
  paint('M-1.17 -16.47Q-1 -21 4 -21H33Q38 -21 38 -16.39V16.13Q37.7 21 33.21 21H3.54Q-1 21 -1.13 16Z',
   grad(0,-19,.8,21,p[0],'#fffff6','#eff7db',p[0]),p[2],.77)
  for(const y of [-14.9,-9.62,9.62,14.9]){
   line(3.38,y,29.88,y,p[3]+'52',.83)
   line(3.6,y-.58,29.28,y-.58,'#ffffffbd',.54)
  }
  g.restore()
 })
}
function projections(v,p){
 for(const side of [-1,1]){
  if(v.C>.47&&side!==v.side)continue
  rail(v,50.67,17.71*side,37.6,48.16,25.96*side,39.91,'#293440',1.28)
  rail(v,48.16,25.96*side,39.91,47.66,26.5*side,43.29,'#152636',1.08)
  const [x,y]=point(v,47.86,26.2*side,42.52)
  g.save();g.translate(x,y)
  paint('M-2.49 -3.08Q-2.19 -5.47 1 -4.63Q3.08 -4.31 2.6 2.63Q2.36 5.1 -1.7 4.31Q-3 3.84 -2.49 -3.08Z',
   grad(-2,-3,2,3,'#617382','#172738','#142133'),'#192535',.61)
  line(-1.71,-2.56,-1.56,1.61,v.s>0?p[1]:'#b8eaff',.88)
  g.restore()
 }
}
function cab3(v,p,kind){
 if(v.s<-.01)endPlane(v,11.12,()=>{
  quad(-20,-52.6,20,-18,grad(-1,-51,0,-17,p[0],p[1],p[2]),p[3])
  quad(-14,-47,14,-34,'#24415b','#172534',.99)
  quad(-13,-34,13,-20,p[1])
 })
 sidePlane(v,20.18*v.side,()=>layer('fleet-door-'+kind,9,-54,53,48,()=>cabSide(p)))
 if(v.s>=-.146)endPlane(v,69.71,()=>layer('fleet-glass-'+kind,-22,-55,44,26,()=>windscreen(p)),.466)
 if(v.s>-.12){
  g.beginPath();g.moveTo(...point(v,55.21,-20.1,31.34))
  g.lineTo(...point(v,55.21,20.1,31.34));g.lineTo(...point(v,58.44,20.1,29.49))
  g.lineTo(...point(v,58.44,-20.1,29.49));g.closePath()
  fill(p[0]);stroke(p[2],.49)
 }
 if(v.s>0){
  endPlane(v,58.44,()=>layer('fleet-front-'+kind,-22,-33,44,23,()=>frontCab(p)))
  box3(v,58.38,60.42,-20.8,20.8,12.6,17.33,['#7d93a4','#93a9b2','#d5dae0','#475365'])
 }
 if(v.s>0)endPlane(v,60.43,()=>{
  quad(-7.43,-16.51,7.46,-13.31,'#f3f2df','#546a76',.43)
  for(const x of [-17,17])lamp(x,-15.24,1.63,.93)
 })
 occupant(v)
 hardTop(v,11.06,45.88,52.72,p)
 if(v.s>-.74)projections(v,p)
}

function refrigeratedSide(p,market){
 const white=grad(-19,-63,-20,-22,'#fffdf2','#ffffff','#edece0','#c1cfd1')
 quad(-60,-63,10,-23.3,white,'#637f91',.72)
 for(let x=-57;x<9;x+=3.46)line(x,-61.48,x,-24.48,'#496b7d18',.57)
 paint('M-59 -42C-42 -53 -21 -26 9 -43V-24H-59Z',
  grad(-44,-44,-45,-25,p[0],p[1],p[2]))
 paint('M-59 -34Q-42 -41 -25 -33T9 -34V-24H-59Z',p[2])
 line(-59,-62,9,-62,'#bccacc',1.61)
 line(-59,-61.1,9,-61.1,'#fffffa',.72)
 for(const x of [-57.78,7.61]){
  line(x,-62.14,x,-24.52,'#8898a0',1.61)
  line(x+.34,-61.8,x+.34,-24.44,'#cad7dd',.89)
  for(let j=0;j<7;j++)oval(x,-59.91+j*5.44,.47,.47,'#57677a')
 }
 const y=market?-40.73:-43.92
 fleetBadge(-25.21,y,market?13:15.11,p)
 for(const sign of [-1,1]){
  g.save();g.translate(-25.03+sign*18.41,y+1.67);g.scale(sign,1)
  paint('M0 0Q3.2 -6 9 -5Q7 -.4 0 0ZM2 1.44Q6 -1 10 2.7Q4 4.1 2 1.44Z',
   market?'#ffe8c4':'#9aca59')
  g.restore()
 }
 if(market){
  for(let j=0;j<8;j++){
   g.save();g.translate(j*8.14,0)
   paint('M-57.51 -62H-49.32V-55Q-53.13 -50.66 -57.51 -55Z',
    j%2?'#fff5cc':p[1],'#8f54368d',.39)
   line(-56.7,-61.21,-50.23,-61.21,'#fff7e98a',.69)
   g.restore()
  }
 }
}
function refrigeratedRear(p){
 quad(-21,-63,21,-23,grad(-11,-63,-14,-22,'#fffffa','#eef3ee','#aebcc0'),'#637486',.71)
 for(const side of [-1,1]){
  g.save();g.scale(side,1)
  quad(1.09,-61.66,19.52,-24.32,grad(0,-60,0,-24,'#fcfcf1','#faf8ea','#d9e6df'),'#556371',.71)
  paint('M1.5 -35Q13 -38 19 -44V-25H1.5Z',p[1])
  paint('M1.5 -31Q13 -32 19 -36V-25H1.5Z',p[2])
  for(const y of [-54.6,-43.56,-31.38]){
   quad(16.89,y-1.34,20.8,y+1.36,steel(y-1.34,2.71),'#455260',.42)
   line(19.74,y-1.48,19.74,y+1.27,'#354254',.74)
  }
  line(4.2,-59.7,4.2,-26.72,'#5c6a79',1.81)
  line(4.02,-59.67,4.02,-26.64,'#e0ece6',.72)
  for(const y of [-58.18,-36.36,-27.34])quad(2.83,y-.8,5.37,y+.8,steel(y-.8,1.61),'#495d6f',.35)
  quad(3.23,-34.11,9.76,-32.31,'#253648')
  line(4.65,-33.6,9.11,-33.62,'#a2b6bd',.55)
  g.restore()
 }
 fleetBadge(11.73,-48.86,6.82,p)
 for(let j=0;j<4;j++)line(-15.79,-57.69+j*1.55,-8.01,-57.69+j*1.55,'#73939c',.73)
}
function refrigerator3(v,p,kind){
 sidePlane(v,v.side*21,()=>layer('fleet-box-'+kind,-61,-65,73,44,()=>refrigeratedSide(p,kind==='sale')))
 if(v.s<0)endPlane(v,-60,()=>layer('fleet-hatch-'+kind,-23,-65,46,44,()=>refrigeratedRear(p)))
 else endPlane(v,10,()=>quad(-21,-63,21,-23,grad(0,-62,0,-26,'#fffcf0','#cdcfc9','#9fabb3'),'#617584'))
 topPlane(v,63,()=>{
  quad(-60,-21,10,21,grad(-56,0,7,0,'#dce6e7','#f9fbf5','#eef4eb','#fffefa'),'#78929f',.64)
  for(let j=0;j<7;j++){
   const w=-16.65+j*5.56
   line(-58.41,w,7.86,w,'#9daeb8',.92)
   line(-58.41,w-.62,7.86,w-.62,'#fff',.72)
  }
 })
 // Refrigeration unit on the front bulkhead, with a radial condenser fan.
 if(v.s>-.18){
  box3(v,9.91,21.18,-14.47,14.47,53.22,62.74,['#abbac0','#d6dddd','#fcfff7','#6f8392'])
  if(v.s>0)endPlane(v,21.18,()=>{
   for(let j=0;j<4;j++)line(-12,-60.89+j*1.88,7.63,-60.89+j*1.88,'#536a78',.88)
   oval(11.12,-58,1.17,1.17,'#55c87a')
  })
  topPlane(v,62.98,()=>{
   for(const w of [-7.49,7.49]){
    oval(15.35,w,4.43,4.43,'#79929b')
    oval(15.35,w,3.84,3.86,'#374f5e')
    g.save();g.translate(15.35,w);g.rotate(v.roll*1.72)
    for(let i=0;i<5;i++){oval(1.76,-.33,1.68,.76,'#aed4d9',.51);g.rotate(tau/5)}
    g.restore()
   }
  })
 }
}
function rearLampBar(v){
 if(v.s>=0)return
 box3(v,-62.35,-58.97,-20.5,20.5,11.7,20.54,['#738694','#314050','#8499a6','#394354'])
 endPlane(v,-62.35,()=>{
  quad(-19.82,-19.87,19.74,-12.77,'#303748','#526777')
  line(-19.8,-13.24,19.74,-13.24,'#92a4a9',.71)
  quad(-6.44,-18.06,6.53,-13.93,'#fcf3d8')
  for(const sign of [-1,1]){
   g.save();g.scale(sign,1)
   quad(9.88,-18.72,18.77,-14.28,'#94222c','#131f2b',.71)
   quad(10.38,-18.34,14.43,-14.89,'#ff4037')
   quad(15.1,-18.34,18.15,-14.89,'#ff9d32')
   line(10.94,-17.62,17.67,-17.62,'#ffdd8f',.7)
   g.restore()
  }
 })
}
function loadItem(v,x,w,z,hayLoad,tone){
 const len=10.67,d=8.82,h=hayLoad?14.42:15.46
 const inks=hayLoad?['#edb044','#c9892e','#ffe094','#9d6520']:
  tone?['#8ecf6b','#52964b','#bde699','#3a7340']:['#82b9e9','#487ebc','#abcfe9','#375a7a']
 box3(v,x-len,x+len,w-d,w+d,z,z+h,inks)
 sidePlane(v,w+v.side*d,()=>{
  g.save();g.translate(x,-z)
  if(hayLoad){
   for(const a of [-6,6]){
    line(a,-.33,a,-h+.25,'#804922',1.82);line(a-.25,-.28,a-.25,-h+.41,'#e6d493',.72)
   }
   for(let j=0;j<9;j++){
    const u=sin(j*3.42)*8.3,t=-1.7-j*1.29
    line(u-1.45,t,u+1.73,t+cos(j)*.91,j%2?'#fff2a0':'#ae681b',.56)
   }
  }else{
   line(-10.6,-13.67,10.6,-13.67,inks[3],1.01)
   quad(-3.07,-12.11,3.11,-10.08,inks[3])
   oval(.04,-5.73,4.11,3.43,'#f9fdea')
   emblem(.04,-5.81,.203,inks[3])
   for(const u of [8.1,-8.1])line(u,-1.33,u,-12.07,inks[2],.71)
  }
  g.restore()
 })
 endPlane(v,x+v.end*len,()=>{
  g.save();g.translate(-w*v.end,-z)
  if(hayLoad){
   for(let j=0;j<8;j++){
    const u=sin(j*3.41)*5.85,t=-1.45-j*1.44
    line(u-1.29,t,u+1.55,t-.66,j%2?'#ffd168':'#e2a234',.5)
   }
  }else{
   line(-8.53,-13.53,8.43,-13.53,inks[3],.77)
   quad(-2.7,-11.9,2.73,-9.96,'#253c4b')
   quad(-4.73,-8.78,4.7,-3.29,'#fff9e3')
   line(-3.7,-6.84,3.11,-6.84,inks[2],.77)
   line(-3.66,-5.06,2.36,-5.06,inks[1],.61)
  }
  g.restore()
 })
 topPlane(v,z+h+.03,()=>{
  if(hayLoad){
   for(const dx of [-6,6])line(x+dx,w-d,x+dx,w+d,'#967337',1.32)
   for(let i=0;i<7;i++)line(x-8.32+i*2.6,w-6.31,x-8.07+i*2.6,w+6.67,'#fff39e',.52)
  }else{
   quad(x-len+1.4,w-d+1,x+len-1.4,w+d-1,inks[2],inks[1],.61)
   line(x,w-d+.69,x,w+d-.69,inks[1],.53)
  }
 })
}
// A bale is a cylinder laid across the bed. The twine follows the curved
// surface, and the exposed spiral stays on the cut end as the lorry turns.
function bale(v,x){
 const R=13.64,mid=51.91,w=18.71
 const tangent=atan2(groundPitch,vertical*v.s)-PI/2
 const at=(q,d,extra=0)=>point(v,x+(R+extra)*cos(q),d,mid+(R+extra)*sin(q))
 sidePlane(v,-w*v.side,()=>oval(x,-mid,R,R,'#b06c1d'))
 const [cx,cy]=point(v,x,0,mid)
 g.beginPath();g.moveTo(...at(tangent,w))
 for(let i=1;i<=20;i++)g.lineTo(...at(tangent+PI*i/20,w))
 for(let i=20;i>=0;i--)g.lineTo(...at(tangent+PI*i/20,-w))
 g.closePath()
 fill(grad(cx,cy-R,cx,cy+R,'#ffe18f','#ffcd50','#f4aa2e','#ca751d','#955223'))
 stroke('#834520',.58)
 const grains=['#fff3a1','#feb632','#9b541e','#ffdf6a','#b6751e']
 for(let i=0;i<28;i++){
  const q=tangent+PI*i/28
  const y=-w+1.4+((i*5.73)%26)
  line(...at(q,y),...at(q+.02,y+7.52),grains[i%5],.56+(i%3)*.1)
  if(v.detail)line(...at(q,-y-2),...at(q-.08,-y-6.69),grains[(i+1)%5],.43)
 }
 for(const y of [-11.9,11.9]){
  g.beginPath();g.moveTo(...at(tangent,y))
  for(let i=1;i<=17;i++)g.lineTo(...at(tangent+PI*i/17,y,.16))
  stroke('#7c4521',1.85);stroke('#e7ce8f',.96)
 }
 sidePlane(v,w*v.side,()=>{
  g.save();g.translate(x,-mid)
  layer('hay-spiral',-16,-16,32,32,()=>{
   oval(0,0,R,R,spot(-2,-4,20,'#fff9ab','#ffc949','#e89b24','#a04c15'))
   g.beginPath()
   for(let i=0;i<=84;i++){
    const a=i*.36,r=1.02+.142*i+.31*sin(i*1.62)
    if(!i)g.moveTo(r,0);else g.lineTo(r*cos(a),r*sin(a))
   }
   stroke('#c87719ab',1.74);stroke('#ffdc5f',.64)
   for(let i=0;i<47;i++){
    const a=i*2.41,r=i%2?12.9:6.46+sin(i)*3.85
    line(r*cos(a),r*sin(a),(r+.66)*cos(a+.24),(r+.72)*sin(a+.24),grains[i%5],.51+i%3*.095)
   }
   oval(.23,-.17,1.82,1.46,'#ae661a')
   arc(-12.3,-3.41,-9.43,-12.83,-1.17,-12.91,'#fff0a7bd',.91)
  })
  g.restore()
 })
}
function platform3(v,p,kind){
 const food=kind==='feed'
 // Pale interior faces, then stacked bales or crates, then the near railing.
 topPlane(v,23.62,()=>{
  quad(-59.63,-20.32,9.43,20.32,'#c98d51','#714326')
  for(let w=-18;w<=19;w+=4)line(-59.58,w,9.4,w,'#795136',.76)
 })
 sidePlane(v,-20.41*v.side,()=>quad(-60,-33.81,10,-23.48,p[2],p[3]))
 endPlane(v,v.s<0?10:-60,()=>quad(-20.33,-33.81,20.33,-23.48,p[2],p[3]))
 if(kind!=='empty'){
  const cargo=[]
  for(let layer=0;layer<(food?1:2);layer++){
   const xs=layer?[-38,-13]:[-48.39,-25.45,-2.43]
   for(const x of xs)for(const w of [-9.56,9.56]){
    cargo.push({x,w,d:x*v.s+w*v.c})
   }
   cargo.sort((a,b)=>a.d-b.d)
   for(const q of cargo)loadItem(v,q.x,q.w,23.68+layer*(food?14.66:15.87),food,(q.w<0)!==!!layer)
   cargo.length=0
  }
  if(food){
   bale(v,-25.8-15.72*v.end)
   bale(v,-25.8+15.72*v.end)
  }
 }
 sidePlane(v,20.63*v.side,()=>{
  quad(-60,-33.87,10,-23.48,grad(0,-33.87,0,-23.48,p[0],p[1],p[2]),p[3])
  line(-60,-29.37,10,-29.37,p[3],.62);line(-60,-28.63,10,-28.63,p[0],.52)
  for(const x of [-59,-42.1,-25.1,-7.64,8.9]){
   quad(x-1.1,-34.62,x+1.11,-23,steel(-36,13),p[3],.36)
   for(const y of [-31.64,-25.12])oval(x,y,.47,.56,'#526678')
  }
 })
 endPlane(v,v.s<0?-60:10,()=>{
  quad(-20.42,-33.81,20.42,-23.48,grad(0,-33.8,0,-23.48,p[0],p[1],p[2]),p[3])
  line(-19.87,-29.17,19.87,-29.17,p[3],.59)
  for(const x of [-17.16,-8.43,8.43,17.16])line(x,-33.62,x,-23.94,'#b0b8c1',1.61)
  fleetBadge(-.05,-28.72,4.33,p)
 })
}

function milkTank(v,p){
 const R=19.76,H=43.67
 const [x,y]=point(v,-25,0,H)
 const length=hypot(v.c,groundPitch*v.s)*30.41
 const angle=atan2(groundPitch*v.s,v.c)
 const cap=hypot(R*v.S*vertical,3.51*v.C)
 // The circular section of a horizontal tank projects to an ellipse whose
 // major axis stays perpendicular to the projected chassis, even on bends.
 g.save();g.translate(x,y);g.rotate(angle);g.scale(1,v.side)
 g.beginPath()
 g.moveTo(-length,-R);g.lineTo(length,-R)
 g.ellipse(length,0,cap,R,0,-PI*.5,PI*.5)
 g.lineTo(-length,R)
 g.ellipse(-length,0,cap,R,0,PI*.5,PI*1.5)
 g.closePath()
 fill(grad(-3,-R,1,R,'#8ea5b1','#fffef4','#eaf4f8','#bdd2e0','#687e91','#425e7b','#d9e7e4','#9aa8a0','#536374'))
 stroke('#4a647a',.84)
 g.save();g.clip()
 line(-length-cap,-R+3.45,length+cap,-R+3.45,'#fcffffbd',1.32)
 line(-length-cap,2.14,length+cap,2.14,p[2],8.47)
 line(-length-cap,-.67,length+cap,-.67,p[0],1.98)
 line(-length-cap,6.74,length+cap,6.74,'#fffde1',.93)
 for(const t of [-.71,.71]){
  const at=t*length
  const q=v.s>0?PI/2:-PI/2
  g.beginPath();g.ellipse(at,0,cap,R,0,q,q+PI)
  stroke('#435666',3.21);stroke(steel(-20,40),2.46);stroke('#f4fbfba3',.72)
 }
 const cx=v.end*length
 oval(cx,0,cap,R,grad(cx-cap,-R,cx+cap,R,'#798fa4','#f3fdff','#afc3ce','#cbd9db','#7a8a99'))
 oval(cx,0,cap*.94,R*.94,grad(cx-cap*.5,-R,cx+cap,R,'#fcffff','#dde5eb','#859eb4','#536275','#f8fdfd'))
 oval(cx,0,cap*.89,R*.89,grad(cx-cap*.55,-R,cx+cap,R,'#afc4d7','#edf5f8','#dae9ed','#9eacb7','#768791'))
 g.restore();g.restore()
 sidePlane(v,v.side*19.51,()=>{
  fleetBadge(-25.32,-46.61,12.21,p)
  for(const x of [-56.69,-50.8])line(x,-25.31,x,-60.29,'#536776',1.41)
  for(let j=0;j<7;j++){
   const h=-27.17-j*5.14
   line(-56.66,h,-50.85,h,'#535e65',1.16)
   line(-56.6,h-.32,-50.82,h-.32,'#fff6d8',.65)
  }
  quad(-44.07,-27.97,-5.52,-23.73,p[2],'#364d65',.31)
  line(-43,-26.9,-6.57,-26.9,'#9bb5c2',.51)
 })
 endPlane(v,v.s<0?-55.72:5.72,()=>{
  if(v.s<0)fleetBadge(0,-46.47,11.81,p)
  for(let j=0;j<14;j++){
   const a=j*tau/14
   oval(16.83*sin(a),-H+16.83*cos(a),.48,.48,'#577081')
  }
  for(const a of [-1,1]){
   quad(a*10.87,-28.15,a*17.21,-23.51,p[2],p[3],.58)
   oval(a*14.37,-25.06,1.71,1.21,'#ff7844')
  }
 })
 for(const hatch of [-37.75,-12.34]){
  box3(v,hatch-6.3,hatch+6.23,-4.48,4.48,62.41,64.41,['#657789','#51677b','#9eb4c3','#415770'])
  topPlane(v,64.71,()=>{
   oval(hatch,0,7.3,7.36,'#253e57')
   oval(hatch,0,6.77,6.76,'#e8eef7')
   oval(hatch,0,5.84,5.94,steel(-6,12))
   line(hatch-2.17,-2.82,hatch-2.17,3.26,'#506fa6',1.26)
  })
 }
 if(v.s<0){
  box3(v,-61.51,-55.63,-8.81,8.81,21.46,30.34,['#687888','#6f818f','#bbc9d0','#3b5366'])
  endPlane(v,-61.58,()=>{
   quad(-7.85,-29.62,7.86,-22.48,'#253846')
   for(const x of [-4.36,4.46]){
    oval(x,-26,2.55,2.53,'#b7c8ce')
    oval(x,-26,1.81,1.88,'#45576a')
   }
   line(-2.1,-25.16,2.3,-27.11,'#fb4c28',1.26)
  })
 }
}

function tractor3(v,p){
 const {s,side}=v
 // The tall agricultural cab, wide rear axle and small front axle are
 // separate solids. The hood hides the seat only when approaching.
 const body=()=>{
  box3(v,-41.21,3.67,-13.5,13.5,19.16,31.47,[p[1],p[2],p[0],p[3]])
  sidePlane(v,13.6*side,()=>{
   paint('M-42 -29L-37.92 -58.61H-1L3.96 -29Z',
    grad(-44,-57,-17,-28,'#99d1de','#375670','#1a3851'),'#1b2e2d',1.44)
   paint('M-38 -55H-30L-39 -44ZM-25 -57H-15L-37 -33H-41Z','#defbff54')
   paint('M-32 -30Q-38 -44 -31 -45L-25 -45Q-22 -44 -22 -31Z','#353336')
   line(-28,-58,-30,-29,'#234231',1.77)
   line(-7.14,-57.46,-4.14,-29.14,'#1b332e',1.84)
   quad(-6.5,-40.31,-2.74,-39.12,'#a8d795')
   line(-6,-54,-24,-32,'#ecfff825',3.61)
  })
  endPlane(v,s<0?-42.12:4,()=>{
   quad(-13.56,-58.48,13.61,-29.14,grad(-12,-57,13,-29,'#6fbdcf','#2a5268','#10263b'),'#12322f',1.41)
   quad(-13.21,-33,13.2,-28.7,p[2])
   paint('M-11.9 -57H-4L-11 -49ZM-1 -57H4L-12 -41V-46Z','#c2f5fc4a')
   if(s<0){
    line(-9,-36,2.4,-50.3,'#123232',.96)
    quad(-8.9,-25.32,8.9,-15.76,'#314036','#172620',.63)
    paint('M0 -29L6.3 -19H-6.3Z','#fa6532','#781f13',1)
    paint('M0 -26.27L3.4 -20.74H-3.22Z','#ffe689')
   }else line(-7.79,-35,3.41,-50,'#252e31',.98)
  })
  occupant(v,true)
  box3(v,-41.8,3.46,-16.21,16.2,57.73,61.13,[p[1],p[1],p[0],p[2]])
  hardTop(v,-42.7,3.46,61.32,p)
  for(const w of [-10.6,10.6]){
   const [x,y]=point(v,s>0?3.66:-41.7,w,56.37)
   lamp(x,y,2.16,1.64,s<0)
  }
  const [x,y]=point(v,-33.67,7.41,63.23)
  g.save();g.translate(x,y)
  oval(0,1.13,3.83,1.57,'#233222')
  paint('M-2.61 0L-2.29 -4.5Q.17 -6.42 2.52 -4.5L2.89 0Z',
   grad(-3,0,3,0,'#d96811','#ffcb3d','#ed7513'),'#82451e',.45)
  oval(.91*sin(v.roll*2),-2.71,1.24,1.53,'#fff3ae')
  if(v.moving)soft(0,-2,8.65,8.65,'#ffab3777')
  g.restore()
 }
 const hood=()=>{
  box3(v,-4,49.26,-12.7,12.72,15.33,34.23,[p[1],p[2],p[0],p[2]])
  sidePlane(v,12.87*side,()=>{
   quad(-2.5,-32.8,48.47,-21.19,grad(0,-33,0,-21,p[0],p[1],p[2]))
   line(2,-30.5,46.8,-30.5,'#ffe767',1.47)
   for(let j=0;j<7;j++)line(11+j*2.12,-27,10.22+j*2.12,-22.74,'#1f4625',1.17)
   quad(-7.36,-17.97,7.93,-15.16,steel(-18,4),'#26393c',.48)
   quad(-7.36,-12.2,7.93,-9.65,'#4c595e','#243642')
   line(-5.33,-16,-5.41,-10,'#35412e',1.26)
  })
  rail(v,16.84,-7,33.1,16.84,-7,52.73,'#12211d',3.93)
  rail(v,16.84,-7,52.73,19.53,-7,55.69,'#1c2520',3.88)
  rail(v,16.94,-7.1,34.63,16.94,-7.1,51.3,'#758680',.88)
  if(v.moving){
   const [x,y]=point(v,19.53,-7,55.72)
   for(let i=0;i<3;i++){
    const f=v.roll*.11+i/3-floor(v.roll*.11+i/3)
    soft(x-v.c*14*f,y-f*13,2.53+5.24*f,3.2+3.7*f,'#fff0c97e')
   }
  }
  if(s>0){
   endPlane(v,49.41,()=>{
    quad(-10.6,-32.42,10.8,-19.14,'#1a272a','#254830',1.26)
    for(let j=0;j<5;j++)line(-9,-30.83+j*2.51,9,-30.83+j*2.51,'#566863',.83)
    for(const x of [-9,9])lamp(x,-30,2.68,2.1)
    fleetBadge(0,-27.36,3.67,p)
   })
   box3(v,48.3,53.58,-15.83,15.84,9.86,16.53,['#334441','#25343a','#576668','#213737'])
  }
 }
 if(s>0){body();hood()}else{hood();body()}
 // Mudguards and tyre clearance.
 for(const sign of [-side,side]){
  if(sign===-side&&v.C>.34)continue
  if(v.C>.23&&sign===side){
   tire(v,-27.1,18.7,18.02,11.6,v.roll*.627,true,true)
   tire(v,32.8,17.4,10.83,8.73,v.roll*1.04,true,true)
  }
  topPlane(v,39.36,()=>{
   quad(-42.3,sign*14.1,-12.38,sign*24.39,p[0],p[3],.69)
  })
  sidePlane(v,sign*24.45,()=>{
   paint('M-47 -24Q-42.76 -41.71 -27.93 -41.98Q-13.18 -41.76 -6.54 -25L-9.03 -24.08Q-14.34 -39.55 -27.44 -39.36Q-40.5 -39.11 -44.23 -23.64Z',
    grad(0,-42,0,-24,p[0],p[1],p[2]),p[3],.55)
  })
  const [x,y]=point(v,-43.14,sign*19.3,38.25)
  if(s<.09)lamp(x,y,2.17,1.52,true)
 }
 if(s<0){
  box3(v,-48.82,-41.24,-7.61,7.61,10.81,15.77,['#52666d','#334047','#54646d','#223538'])
  const [x,y]=point(v,-49.76,0,15.6)
  oval(x,y,2.93,2.52,'#313639');oval(x-.23,y-.65,2.26,1.97,steel(y-3,4))
 }
}
function directionalTruck(ctx,x,y,k,type,roll,moving,heading){
 g=ctx;g.save();g.translate(x,y)
 const density=densityAt(k)
 bake=canBake&&density<2.75&&typeof g.drawImage==='function'
 const c=axisComponent(cos(heading)),s=axisComponent(sin(heading)),C=abs(c),S=abs(s)
 const v={c,s,C,S,y:-5.89-12.79*S,side:c<0?-1:1,end:s<0?-1:1,roll,moving,detail:density>1.18}
 const kind=type==='raw'?'milk':Object.hasOwn(trucks,type)?type:'order'
 const p=trucks[kind]
 g.scale(k,k);g.lineCap='round';g.lineJoin='round'
 chassis(v,kind,p)
 v.y+=.62*moving*sin(roll*1.71)
 if(kind==='tractor')tractor3(v,p)
 else{
  if(s<0)cab3(v,p,kind)
  if(kind==='milk')milkTank(v,p)
  else if(kind==='order'||kind==='sale')refrigerator3(v,p,kind)
  else platform3(v,p,kind)
  if(s>=0)cab3(v,p,kind)
  else rearLampBar(v)
 }
 g.restore()
 bake=false
}

function truck(ctx,x,y,k,dir=1,type='order',roll=0,moving=0,heading=null){
 if(Number.isFinite(heading))return directionalTruck(ctx,x,y,k,type,roll,moving,heading)
 g=ctx;g.save();g.translate(x,y)
 const density=densityAt(k)
 g.scale(k*dir,k)
 g.lineCap='round';g.lineJoin='round'
 const kind=type==='raw'?'milk':Object.hasOwn(trucks,type)?type:'order'
 const p=trucks[kind],farm=kind==='tractor'
 bake=canBake&&density<2.75&&typeof g.drawImage==='function'
 shade(0,-.91,71,11.4)
 soft(-23,.48,31,5,'#10161580');soft(24,2.34,26,5.5,'#10161580')
 g.translate(0,-10)
 if(farm){
  wheel(-18,-15,17.17,roll*.6,true,true);wheel(41,-10.5,11,roll,true,true)
 }else{
  wheel(-21,-9,10.39,roll,false,true);wheel(49,-7,10.44,roll,false,true)
  paint('M-60 -18L51 -22L61 -6L37 3L-58 -5Z','#373543')
 }
 g.save();g.translate(0,moving*sin(roll*1.72)*.64)
 layer('vehicle-'+kind,-70,-77,140,86,()=>{
  if(farm)tractor(p)
  else{
   if(kind==='feed'||kind==='boxes'||kind==='empty')flatbed(kind,p)
   else if(kind==='milk')tanker()
   else fridge(p,kind==='sale')
   cab(p)
  }
 })
 g.restore()
 if(farm){
  wheel(-34,-9,19.3,roll*.56,true);wheel(26,.62,11.51,roll,true)
  if(moving){
   for(let i=0;i<4;i++){
    const beat=roll*.13+i*.25,f=beat-floor(beat)
    soft(14-f*16,-60-f*16,2+7*f,3+5*f,'#fffed19e')
   }
  }
 }else{
  wheel(-42,-2.1,11.11,roll);wheel(25,2.19,11.16,roll)
 }
 bake=false
 g.restore()
}
return {cow,mill,truck}
})()
