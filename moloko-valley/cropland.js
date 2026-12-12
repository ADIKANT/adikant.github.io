// Resolution-independent masonry, wood, copper, glass and crops.
// A static layer is composed with the terrain. Sails and village lights
// stay on the live canvas at their existing world coordinates.
const Cropland=(()=>{
'use strict'
const {sin,cos,PI,max,min,ceil,floor}=Math
const TAU=2*PI
function form(g,d,fill,edge,w=.54){
 const p=new Path2D(d)
 if(fill){g.fillStyle=fill;g.fill(p)}
 if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke(p)}
}
function stroke(g,x,y,x1,y1,color,w=.5){
 g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.stroke()
}
function oval(g,x,y,rx,ry,color,a=0){
 g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,a,0,TAU);g.fill()
}
function gradient(g,x,y,u,v,colors){
 const ramp=g.createLinearGradient(x,y,u,v)
 colors.forEach((color,i)=>ramp.addColorStop(i/(colors.length-1),color))
 return ramp
}
function timberWindow(g,x,y,w,h,skew){
 g.save();g.translate(x,y);g.transform(1,skew,0,1,0,0)
 g.fillStyle='#5a361d8f';g.fillRect(-w*.5-1.35,-h*.5-.34,w+2.7,h+2.5)
 g.fillStyle='#f8dec1';g.fillRect(-w*.5-.9,-h*.5-1.21,w+1.8,h+2.42)
 g.fillStyle=gradient(g,0,-h*.5,w*.12,h*.5,['#1c2830','#493527','#ad7849'])
 g.fillRect(-w/2,-h/2,w,h)
 for(let i=1;i<3;i++)stroke(g,-w/2,-h/2+h*i/3,w/2,-h/2+h*i/3,'#ead1ad',.52)
 stroke(g,0,-h*.5,0,h*.5,'#f8eddd',.72)
 stroke(g,-w*.46,-h*.1,-w*.1,-h*.48,'#d4e4fa65',.9)
 stroke(g,-w*.46,h*.33,w*.43,-h*.38,'#b9e0f22d',.96)
 stroke(g,-w/2-1.22,h/2+.99,w/2+1.22,h/2+.99,'#85512e',1.8)
 stroke(g,-w/2-1.34,h/2+.59,w/2+1.34,h/2+.59,'#fff6d2',1.11)
 g.restore()
}
function mill(g,season,rand){
 g.save();g.translate(718,0);g.lineCap='round';g.lineJoin='round'
 const winter=season===3
 const root=gradient(g,-34,156,34,156,['#64382e','#71381d','#a95022','#d67839','#974019'])
 const lime=gradient(g,-34,97,34,95,['#69543d','#ac9079','#dfbf98','#f0dabc','#f9e9c8','#ffeecd','#ffe5b5'])
 const copper=gradient(g,-27,0,27,0,['#174030','#266350','#245f4d','#34805f','#4c9872','#8bb389','#417154','#2c6446'])
 const eave=gradient(g,-38,0,38,0,['#4c402e','#626451','#828876','#c8bea0','#a48358'])
 oval(g,-3,173,37,4,'#382c1f80')
 form(g,'M-34 141L34 142V171L14 175H-12L-34 171Z',root,'#633c29')
 // Curved courses in the brick base, irregular bonding.
 g.save();g.clip(new Path2D('M-34 141L34 142V171L14 175H-12L-34 171Z'))
 for(let row=0;row<10;row++){
  const y=147+row*3
  form(g,'M-36 '+(y-3.2)+' Q0 '+(y+2.4)+' 36 '+(y-3.2),null,'#fcd4a566',.3)
  for(let i=-5;i<5;i++){
   const x=i*7.85+(row%2)*4.2
   stroke(g,x,y-.0026*x*x,x,y+3-.0026*x*x,'#62331e88',.32)
   if(rand(row,i)<.45)stroke(g,x+.7,y+1-.0026*x*x,x+6,y+.88-.0026*x*x,'#ffbf7b30',1.45)
  }
 }
 g.restore()
 form(g,'M-34 145L-10 150H13L34 146V151L11 155H-9L-34 151Z','#3d221e78')
 for(const [x,y,w,h,a] of [[-23,159,6.2,10.6,.09],[0,162,9,12.2,0],[24,159,6.4,10.6,-.1]])timberWindow(g,x,y,w,h,a)
 form(g,'M-37 141L-15 146H12L37 142L36 148L12 151H-13L-37 147Z','#594530','#573a28')
 form(g,'M-24 76L23 75L34 138L39 144Q12 150 -4 148Q-20 148 -39 144L-33 138Z',eave,'#673d24',.78)
 const body='M-21 76L21 76L33 141L14 145H-13L-33 141Z'
 form(g,body,lime,'#886548')
 g.save();g.clip(new Path2D(body))
 form(g,'M-8 78L-13 146L-36 144L-23 78Z','#69444647')
 form(g,'M10 78L14 145L37 144L23 78Z','#ffffdf85')
 for(let row=0;row<21;row++){
  const y=81+row*3.14
  form(g,'M-34 '+(y-2.5)+' Q0 '+(y+3)+' 35 '+(y-2.5),null,'#7c533730',.34)
  for(let j=-6;j<5;j++){
   const x=7.18*j+(row%2)*3.45
   stroke(g,x,y-.0018*x*x,x,y+2.88-.0018*x*x,'#7c53372b',.32)
   if(rand(row+12,j)<.47)stroke(g,x+.48,y+1-.0018*x*x,x+5.96,y+1.2-.0018*x*x,'#fff4d939',1.31)
  }
 }
 form(g,'M-26 76L25 76L24 83Q7 87 -23 84Z','#66432159')
 g.restore()
 for(const v of [[0,95,7.1,10.3,0],[-16.7,94,4.2,8.8,.09],[16.7,94,4.2,8.8,-.09],[-19,112,4.9,9.1,.09],[19,112,4.9,9.1,-.09],[0,132,8.4,11.8,0]])timberWindow(g,...v)
 form(g,'M-28 75L-25 80Q-1 84 26 80L29 76Z','#342f1c','#5b3c25')
 form(g,'M-27 76Q-22 55 -3 53L1 51Q21 54 27 76Q0 80 -27 76Z',copper,'#12412e',.94)
 for(let i=-3;i<=3;i++){
  const a=i*7.15
  form(g,'M0 53Q'+(a*.82)+' 56 '+a+' '+(78-a*a*.004),null,'#164432',1.1)
  form(g,'M.3 53Q'+(a*.82+.4)+' 56 '+(a+.51)+' '+(77.5-a*a*.004),null,'#b4d6a6',.33)
 }
 form(g,'M-27 75Q-2 81 28 75',null,'#a4ca87',.65)
 form(g,'M-38 143Q-4 151 38 143',null,winter?'#fff': '#fff0c1',winter?3.2:.63)
 if(winter){
  form(g,'M-24 66Q-16 52 -1 52Q13 52 20 63Q12 57 8 60T-2 57Q-15 60 -24 66Z','#eff9ff','#9eb3ca',.34)
  form(g,'M-27 74Q-2 79 27 74',null,'#fcffff',1.7)
 }
 stroke(g,0,53,0,46,'#6a4026',1.25);oval(g,0,49,1.7,1.7,'#e7a34d')
 // Posts and rails sit in front of the red base.
 for(const offset of [0,4]){
  form(g,'M-82 '+(164+offset)+'Q-53 '+(187+offset)+' 29 '+(180+offset)+'Q70 '+(178+offset)+' 86 '+(165+offset),null,'#67503d99',1.98)
  form(g,'M-82 '+(163+offset)+'Q-53 '+(186+offset)+' 29 '+(179+offset)+'Q70 '+(177+offset)+' 86 '+(164+offset),null,'#fff7db',1.22)
 }
 for(let i=0;i<17;i++){
  const x=-83+i*10.55,y=181.8-.00252*x*x
  stroke(g,x,y-6,x,y+4,'#7b5944',2.3);stroke(g,x+.33,y-6,x+.33,y+3.6,'#fffde2',1.4)
 }
 g.restore()
}
// Texture follows the original slant of the furrows and leaves the path,
// hay rolls, house and orchard trees visible in every season.
const slope='M578 28Q747 36 979 73L1040 85L1095 99L1164 107L1220 125L1230 157L1164 159L1145 125L1112 139L1086 185L1045 189L1020 141L992 107L962 132L926 173L829 154L788 148L736 120L651 120L598 144Z'
function grain(g,box,season,hash){
 const spring=season===0,winter=season===3
 const straw=winter?['#fafdffb8','#aec6e970','#fffdf5e6']:spring?['#77a3219c','#dee756c7','#588524aa']:['#edb23999','#bc6c1281','#ffe394b7']
 const fine=straw.map(()=>new Path2D()),ears=straw.map(()=>new Path2D())
 g.save();g.clip(new Path2D(slope))
 for(let j=max(5,floor(box.top/3)-1);j<=min(67,ceil(box.bottom/3)+4);j++){
  for(let i=max(173,floor(box.left/3.25)-4);i<min(392,ceil(box.right/3.25)+5);i++){
   const r=hash(i,j),u=hash(j,38+i),x=(i+r)*3.25,y=(j+u)*3
   if(x>682&&x<751&&y>50)continue
   const d=(a,b,w,h)=>((x-a)/w)**2+((y-b)/h)**2
   const mask=min(d(819,108,20,11),d(868,129,25,16),d(940,106,26,14))
   if(!spring&&mask<1.04+hash(j,i)*1.25)continue
   if(y<29+(x-578)*.133+hash(j,i+21)*12||y>145+(x-806)*.18+hash(j,i-16)*13)continue
   if(hash(i*89,j*17)<.11+.11*sin(x*.25+y*.37))continue
   const k=.58+y/211,dx=sin(x*.045+y*.09)*.86+r*1.85-1
   if(spring&&sin((x+y*.9)*.43)<.2)continue
   const height=(spring?3.8:winter?2:5.5)*k
   const q=fine[floor(r*3)],m=ears[floor(hash(i*7,j+478)*3)]
   q.moveTo(x,y);q.quadraticCurveTo(x+dx,y-height*.5,x+dx*.8,y-height)
   for(let l=0;l<(winter?1:spring?2:4);l++){
    const a=x+dx*(.8+l*.08),b=y-height+.54*l,dir=l%2?1:-1
    m.moveTo(a,b);m.quadraticCurveTo(a+dir*1.55*k,b+.62,a+dir*(spring?2.2:1.1)*k,b-1.42*k)
    m.quadraticCurveTo(a,b-.73,a,b)
   }
  }
 }
 for(let i=0;i<3;i++){
  g.strokeStyle=straw[i];g.lineWidth=.45;g.stroke(fine[i])
  g.fillStyle=straw[i];g.fill(ears[i])
 }
 g.restore()
}
// A small, tapered split-rail fence under the wooded skyline. It masks
// the top outline of the wheat where the stalks meet the background.
function fence(g,season){
 const winter=season===3
 g.save();g.lineCap='round';g.lineJoin='round'
 const rail=y=>'M582 '+(18+y)+'Q926 '+(58+y)+' 1244 '+(112+y)
 for(const n of [0,6.5]){
  form(g,rail(n+1.1),null,'#63432299',1.7)
  form(g,rail(n),null,winter?'#daeeff':'#ffeac2',1.25)
 }
 for(let i=0;i<=44;i++){
  const f=i/44,x=582+688*f-26*f*f,y=18+80*f+14*f*f
  stroke(g,x,y-1,x,y+9.3,'#76463598',2.7)
  stroke(g,x+.38,y-1.9,x+.38,y+9.1,winter?'#dfedfc':'#fffbe3',1.69)
  stroke(g,x-.49,y-1.9,x-.49,y+9.1,winter?'#bac5dd':'#bf9574',.53)
 }
 g.restore()
}
return {mill,grain,fence}
})()
if(typeof module!=='undefined')module.exports=Cropland
