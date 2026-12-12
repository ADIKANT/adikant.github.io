// Vector artwork in local coordinates, drawn at the current camera resolution.
// The four feet follow offset stride cycles. The neck and jaw can move independently.
const PastureArt=(()=>{
'use strict'
const tau=Math.PI*2,{sin,cos,abs,min,max,pow}=Math
const geometry=new Map()
function path(d){
 if(!geometry.has(d))geometry.set(d,new Path2D(d))
 return geometry.get(d)
}
let g
function paint(d,color,edge,width=1){
 const p=path(d)
 if(color){g.fillStyle=color;g.fill(p)}
 if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke(p)}
}
function oval(x,y,w,h,fill,angle=0){
 g.beginPath();g.ellipse(x,y,w,h,angle,0,tau);g.fillStyle=fill;g.fill()
}
function line(x,y,a,b,ink,l=1){
 g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=ink;g.lineWidth=l;g.stroke()
}
function stops(grad,colors){
 colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c))
 return grad
}
const grad=(x,y,X,Y,...cs)=>stops(g.createLinearGradient(x,y,X,Y),cs)
const spot=(x,y,r,...cs)=>stops(g.createRadialGradient(x,y,0,x,y,r),cs)
function shade(x,y,a,b){
 g.save();g.translate(x,y);g.scale(a,b);oval(0,0,1,1,spot(0,0,1,'#16281288','#1b280d4d','#18320e00'));g.restore()
}
const coats=[['#535975','#262a40','#191521'],['#965535','#71351e','#3c1d1a'],['#434255','#222039','#101425'],['#dd9760','#a95530','#5e2c1d'],['#49455a','#262332','#15121b']]
const patterns=[
 'M-42 -78L-15 -80C-4 -68 -13 -61 -7 -54Q-2 -44 -15 -42C-22 -42 -19 -30 -29 -33Q-39 -34 -44 -56ZM4 -76Q-2 -65 8 -61C18 -57 6 -39 22 -36L35 -35V-70Z',
 'M-55 -72H-27C-28 -57 -14 -60 -19 -50Q-28 -41 -31 -39Q-28 -30 -44 -31ZM-10 -80Q-17 -66 -5 -57Q-1 -53 -4 -45Q0 -32 8 -39Q8 -54 21 -52Q23 -66 13 -78Z',
 'M-46 -66Q-37 -65 -36 -57C-38 -48 -21 -44 -19 -54Q-6 -58 -12 -71L-30 -80ZM4 -70Q-5 -65 -1 -58Q7 -52 5 -46C1 -39 9 -32 18 -39L26 -58L24 -69Z'
]
function leg(x,y,stride,walk,rear,far){
 const dx=sin(stride)*walk*8,up=max(0,cos(stride))*walk*6
 g.save();g.translate(x,y);g.rotate(dx/35)
 const milk=far?'#c1aaa1':grad(-6,0,5,0,'#bf9b86','#fff9ec','#e4c7ac')
 paint(rear?'M-7 -9C-11 -2 -5 6 -8 13Q-10 19 -4 19Q2 19 2 13Q3 6 7 2L9 -6Q1 -9 -7 -9Z':'M-6 -6Q-7 6 -4 16Q-1 22 4 16L5 6Q9 -3 4 -7Q-1 -10 -6 -6Z',milk)
 if(!far)oval(rear?-3:0,14-up*.36,4.6,4.2,milk)
 g.translate(rear?-3:0,15-up*.36);g.rotate(-dx/52-up*.065)
 paint('M-4 -1Q-4 4 -3 13L3.5 13Q3 7 4 -1Q0 -4 -4 -1Z',milk)
 g.translate(0,13-up*.64)
 paint('M-3.8 -2Q1 -4 4 -2L5.8 2Q4 4 -4 3Z',grad(0,-3,0,3,'#615047','#201b28','#140f18'))
 line(3,0,3.5,2.7,'#937667',.8)
 g.restore()
}
function cow(ctx,i,x,y,k,t,dir=1,walk=0,grazing=0,stride=t*6,affection=0){
 g=ctx;g.save();g.translate(x,y);g.scale(k*dir,k)
 g.lineCap='round';g.lineJoin='round'
 const coat=coats[i%5],f=t+i*3.7,bob=walk*abs(sin(stride))*2.1+.65*sin(f*2.5)
 const dark=grad(-3,-69,-4,-23,...coat)
 shade(-7,0,56,10);shade(-11,-1,39,5)
 leg(-26,-34,stride+3.14,walk,true,true)
 leg(10,-34,stride+4.6,walk,false,true)
 g.save();g.translate(0,-bob)
 // Tail, udder, ribcage and individual coat markings
 g.save();g.translate(-38,-56);g.rotate(.16+.16*sin(f*3)+pow(max(0,cos(f*1.4)),12)*.86)
 paint('M0 0Q-10 5 -7 19Q-5 24 -9 28',null,coat[1],2.5)
 paint('M-9 25Q-17 34 -11 38Q-6 36 -9 25Z',coat[2])
 g.restore()
 for(let j=0;j<3;j++)oval(-29+j*6,-18,2,5,'#d87267',.14)
 oval(-22,-25,15,10,grad(-22,-29,-22,-14,'#ce6a64','#ffb0a0','#d57672'))
 const body='M-44 -48C-44 -63 -36 -70 -23 -69C-12 -67 -3 -67 10 -68C26 -69 32 -58 28 -41C24 -22 10 -20 -9 -21C-33 -21 -43 -28 -44 -48Z'
 paint(body,grad(-2,-70,-4,-22,'#fffefa','#fffcf6','#f4e6d7','#dab799','#aa8068'),'#743e2b70',1)
 g.save();g.clip(path(body));paint(patterns[i%3],dark)
 oval(-12+i%4*4,-32,3,4,coat[1],.5)
 paint('M-46 -63Q-30 -69 -12 -65Q16 -66 20 -61L28 -75H-48Z','#fff8e78c')
 oval(18,-49,23,30,spot(18,-52,22,'#46242354','#63352c00'))
 g.restore()
 g.restore()
 leg(-32,-30,stride,walk,true,false)
 leg(17,-30,stride+1.55,walk,false,false)
 // Pivot the whole neck, keeping the face near vertical while grazing.
 g.translate(12,-43-bob);g.rotate(-.065+grazing*1.34+.065*sin(f*2.1))
 paint('M-3 -14Q5 -22 19 -26L31 -5Q22 13 9 15Q1 14 -3 5Z',grad(-1,-20,17,12,...coat))
 paint('M7 -18Q7 -1 22 8',null,'#822d18',6)
 paint('M7 -18Q7 -1 22 8',null,['#ef4939','#229681','#2d8abb','#b94684','#df5137'][i%5],4.5)
 g.save();g.translate(18,8);g.rotate(sin(stride+.8)*.2-grazing)
 paint('M-3 0Q0 -3 3 0L5 6Q1 9 -5 6Z',grad(-4,4,4,4,'#c0701b','#fff693','#ef9d1f'),'#864827',.7)
 oval(0,7,1.3,1.6,'#6a3e19');g.restore()
 g.translate(25+grazing*3,-14+grazing*2);g.rotate(-grazing*.82+.05*sin(f*1.4))
 for(const side of [-1,1]){
  g.save();g.scale(side,1)
  paint('M8 -12Q9 -21 15 -23Q13 -17 16 -12Z',grad(10,-22,13,-11,'#87552a','#ffedb0','#d4a16e'),'#84482280',.65)
  g.translate(14,-9);g.rotate(.18*sin(f*4+side)+.47*pow(max(0,cos(f*2+side)),14))
  paint('M-2 -3Q7 -10 15 -3Q10 8 0 4Z',coat[1],'#412923',.7)
  paint('M0 0Q7 -5 12 -2Q8 4 1 3Z','#fb9784')
  g.restore()
 }
 const face='M-17 -2Q-20 -17 -3 -18Q14 -20 17 -6L18 8Q15 21 1 20Q-15 21 -17 -2Z'
 paint(face,spot(3,-10,30,'white','#fff8eb','#d9ad94'),'#51262d80',.9)
 g.save();g.clip(path(face))
 paint(i%2?'M1 -20Q6 -13 4 -6Q4 7 17 6L23 -19Z':'M-6 -21Q1 -12 -3 -8C-4 -2 -1 8 -13 7L-24 3V-18Z',grad(0,-16,0,6,...coat))
 g.restore()
 paint('M-8 -16Q-3 -25 6 -19L3 -17L10 -14Q2 -11 -8 -16Z','#fff3d8','#b39b7777',.55)
 const blink=pow(max(0,cos(f*1.68)),140)
 for(const u of [-7,11]){
  const h=1-.96*blink
  oval(u,-2,4.3,h*6,'#fff')
  oval(u+.5,-1.6,3.4,h*5,grad(0,-5,0,3,'#25172b','#221424','#8d5438'))
  if(h>.4){oval(u-.25,-3,1.28,1.6,'#fff');oval(u+1.8,-.2,.65,.75,'#fff')}
  oval(u,-10,3,.85,coat[1],u>0?.22:-.22)
 }
 oval(4,13+grazing*1.4*sin(f*7),13,8,'#b85253')
 oval(4,11,16,9.4,grad(3,2,4,22,'#ffcfb4','#ffa194','#db6e67'))
 oval(-2,10,2,2.7,'#8b413d',-.27);oval(11,9.6,1.9,2.6,'#8b413d',.22)
 paint('M2 16Q8 19 11 15',null,'#8f3a3a',1.3)
 oval(3,5.7,5,1.3,'#ffe5d497',-.07)
 g.restore()
 if(affection){
  g.save();g.translate(x+26*dir*k,y-(98+sin(t*3)*4)*k);g.scale(k*.7,k*.7)
  paint('M0 10C-24 -4 -9 -17 0 -8C9 -17 24 -4 0 10Z','#fc5265','#fff3d5',2);g.restore()
 }
}
function mill(ctx,X,Y,r,angle){
 g=ctx;g.save();g.translate(X,Y);g.scale(r/80,r/80);g.rotate(angle)
 g.lineJoin='round'
 for(let i=0;i<4;i++){
  g.rotate(Math.PI/2)
  paint('M-2 -6L-3 -81H17L15 -24H2V-6Z','#5c231b40')
  paint('M0 -26L-2 -82H15L14 -26Z','#fff4cd92','#faf2cd',2)
  for(let j=0;j<9;j++)line(0,-28-6.5*j,14,-28-6.5*j,'#fffcdd',1.9)
  line(7,-26,7,-82,'#fff8da',1.45)
  line(-2,0,-3,-82,'#632d21',4.6)
  line(-1,0,-2,-82,'#c84127',2.7)
  line(.5,-15,-.5,-82,'#feaa6b',.8)
 }
 g.rotate(-angle)
 oval(0,0,8,8,'#80241d')
 oval(0,-1,6,6,grad(0,-7,0,5,'#ff7750','#b82316'))
 oval(-1,-2,2.7,2.7,'#ffe4a1')
 g.restore()
}

function truck(ctx,x,y,k,dir,type,roll,moving){
 g=ctx;g.save();g.translate(x,y);g.scale(k*dir,k)
 g.lineCap='round';g.lineJoin='round'
 shade(0,-1,77,14)
 g.translate(0,-10)
 const metal=grad(0,-48,0,-5,'#bbd1d5','#fffefa','#95a9ac','#eff5ed','#808e9c')
 const glass=grad(0,-42,8,-18,'#254965','#79b8d1','#1b3445')
 const paintJob=type==='feed'?['#ffd65d','#e98b23','#963f1b']:type==='milk'?['#98d7fb','#257dd1','#134083']:['#84c972','#239861','#125233']
 const wheel=(x,y)=>{
  g.save();g.translate(x,y);g.scale(.91,1)
  oval(3,0,11.7,11.7,'#1b1825')
  oval(0,0,11.4,11.4,grad(-4,-9,4,10,'#514856','#241d24','#161421'))
  oval(0,0,7.1,7.1,grad(0,-7,0,7,'#fffcdf','#8b96a8','#efede5'))
  oval(0,0,4.5,4.5,'#485361');g.rotate(roll)
  for(let a=0;a<4;a++){g.rotate(tau/4);oval(0,-3.4,1,1.2,'#bfccd4')}
  oval(0,0,2,2,'#f3efe0');g.restore()
 }
 wheel(49,-7)
 paint('M-60 -18L51 -22L61 -6L37 3L-58 -5Z','#373543')
 g.save();g.translate(0,moving*sin(roll*1.72)*.8)
 if(type==='feed'){
  for(const [a,b] of [[-49,-34],[-16,-32],[-33,-52]]){
   g.save();g.translate(a,b)
   paint('M-17 -9L-7 -14L21 -11L13 -5L13 11L-17 7Z',grad(0,-10,0,10,'#fff098','#e7ad30','#b96413'),'#9a5319',.7)
   paint('M13 -5L21 -11V6L13 11Z','#ba7317')
   for(let j=0;j<12;j++)line(-16+j*2.4,-8+j*.26,-15+j*2.4,5+j*.32,'#ffe277',.7)
   for(const a of [-10,5]){line(a,-9,a,8,'#946328',1.15);line(a,-9,a+9,-13,'#b5874d',1)}
   g.restore()
  }
  paint('M-63 -31L11 -24V-7L-63 -15Z',grad(0,-29,0,-7,'#bd6724','#8e3d15','#e39342'),'#86411e')
  for(let a=-59;a<10;a+=21)line(a,-30+(a+60)*.1,a,-15+(a+60)*.1,'#655356',3)
 }else if(type==='milk'){
  paint('M-51 -55L6 -50Q18 -46 16 -26L4 -10L-50 -16Z',grad(0,-54,-4,-14,'#d2dfee','#fffef6','#b6d7e8','#7895a9','#eaf5fc','#637589'),'#72737b')
  oval(-50,-35,15,20,grad(-56,-51,-44,-19,'#fcfbf8','#8aabc1','#778ea2'))
  oval(-50,-35,12,17,grad(-53,-52,-45,-19,'#bfd5dd','#fffdf3','#55677d'))
  paint('M-38 -29L7 -25',null,'#2780bb',4)
  for(const a of [-32,-3]){g.save();g.translate(a,(a+35)*.09);paint('M0 -53Q-11 -36 -2 -15',null,'#5a768a',3);paint('M1 -53Q-9 -36 -1 -15',null,'#ecf7f5',1.5);g.restore()}
  paint('M-19 -48C-21 -42 -29 -35 -23 -31Q-18 -26 -13 -32Q-10 -36 -19 -48Z','#217fc1','#fff',1.6)
  line(-26,-56,-13,-55,'#4c6772',4)
 }else{
  paint('M-62 -56L-47 -62L24 -56L9 -47L-62 -55Z','#fffef6','#8e9ca3')
  paint('M-62 -55L10 -48V-8L-62 -15Z',grad(0,-56,-4,-10,'#fffef8','#e4e7dd','#b8bfc0'),'#878e8f')
  paint('M-60 -30Q-42 -38 -24 -25T9 -22V-10L-60 -17Z','#50a866')
  oval(-26,-33,11,11,'#fff8df');paint('M-26 -42Q-40 -25 -26 -25Q-13 -25 -26 -42Z','#2f9457')
 }
 paint('M9 -45L27 -49Q48 -49 52 -43L62 -23L62 -3L43 3L7 -5Z',grad(6,-46,10,3,...paintJob),'#463931',.9)
 paint('M9 -44L39 -42L52 -47L26 -50Z',paintJob[0])
 paint('M38 -40L51 -43L60 -24L42 -19Z',glass,'#2c4348',1)
 paint('M14 -40L32 -39L36 -21L14 -23Z',glass,'#263a42')
 paint('M17 -38H30L17 -28ZM40 -39L48 -40L43 -27Z','#d5f6ff67')
 paint('M42 -16L61 -21V-9L42 -4Z','#22444a')
 for(let i=0;i<3;i++)line(43,-13+i*3,59,-18+i*3,'#ccdee1',1.1)
 line(15,-18,21,-17,'#304346',2.3);line(38,-28,38,-21,'#363442',4.5)
 paint('M-62 -14L42 -3L63 -9V-3L42 4L-62 -9Z',metal)
 oval(43,-12,3,3.4,'#fff5ae');oval(60,-17,1.5,2.9,'#fff9d1')
 g.restore()
 wheel(-42,-2);wheel(25,3)
 g.restore()
}
return {cow,mill,truck}
})()
