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
function soft(x,y,a,b,ink,angle=0){
 g.save();g.translate(x,y);if(angle)g.rotate(angle);g.scale(a,b)
 oval(0,0,1,1,spot(0,0,1,ink,ink.slice(0,7)+'00'));g.restore()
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
 const depth=side*(pose.cue?pose.profile:1)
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
 const depth=side*(pose.cue?pose.profile:1)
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
 for(const side of [-1,1]){
  const x=side*9.28+.8*pose.profile
  const hot=(side===1?rDark:lDark)[breed][coat]
  if(happy>.3)soft(side*13+1,5.3,5,3.61,'#fa604591')
  eye(side,x+yaw*.98,-3.2+.18*side*(pose.cue?pose.profile:1),p,pose,hot&&breed!==1,detail)
 }
 muzzle(phase,breed,pose,detail)
 if(!pose.cue&&graze>.84&&!pose.drink&&pose.chew>.13){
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
function cow(ctx,i,x,y,k,t,dir=1,walk=0,grazing=0,stride=t*6,affection=0,cowData=null,stateName='idle',cue=null){
 g=ctx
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
 g.restore()
 bake=false
 if(affection){
  const beat=t*.58+pose.seed*.49,f=beat-floor(beat)
  heart(x+dir*19*k,y+(-92-3.3*sin(t*3))*k,k*(.68+.091*sin(5.7*t)),1)
  heart(x+dir*(30+4.21*f)*k,y+(-88-15*f)*k,k*.41,sin(PI*f))
 }
 if(cue)return pose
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
function truck(ctx,x,y,k,dir=1,type='order',roll=0,moving=0){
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
