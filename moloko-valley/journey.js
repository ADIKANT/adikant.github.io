// Travelling camera for an actual shipment. The painter accepts a clock
// fraction and a weather report, never a simulation to advance.
const TripArt=(()=>{
'use strict'
const {sin,cos,PI,max,min,floor,round}=Math,TAU=2*PI,W=900,H=366
const sat=x=>max(0,min(1,x))
const wave=x=>x-floor(x)
const seed=i=>wave(sin(i*87.61+24)*42765.21)
const blend=t=>t*t*(3-2*t)
const travel=t=>.67*t+.33*blend(t)
const imageBand=[0,0,1,2]
function motion(o){
 const f=sat(o.progress),u=travel(f),snow=o.weather.season===3
 const k=o.kind==='tractor'?2.35:2.21
 const lane=o.kind==='tractor'?1:o.route==='safe'?2:o.route==='fast'?3:0
 const length=[2460,1620,2810,3280][lane]+o.variant*73
 const distance=length*u,truckX=218+432*u
 const camera=distance-truckX+218
 const moving=o.hold||o.reduce?0:sat(12*f)*sat(12*(1-f))
 const bounce=lane<2?1.23:.29
 return {k,lane,snow,f,u,distance,camera,truckX,moving,
  y:301+moving*bounce*(.51*sin(.079*distance)+.81*cos(.034*distance)),
  roll:distance/(k*(lane===1?11.51:11.16))}
}
function ramp(g,y,h,...inks){
 const v=g.createLinearGradient(0,y,0,y+h)
 inks.forEach((ink,i)=>v.addColorStop(i/(inks.length-1),ink))
 return v
}
function rect(g,x,y,w,h,ink){
 g.fillStyle=ink;g.fillRect(x,y,w,h)
}
function dot(g,x,y,w,h,ink,turn=0){
 g.beginPath();g.ellipse(x,y,w,h,turn,0,TAU);g.fillStyle=ink;g.fill()
}
function line(g,x,y,u,v,c,w=1){
 g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke()
}
function patch(g,c,...xy){
 g.beginPath();g.moveTo(xy[0],xy[1])
 for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1])
 g.closePath();g.fillStyle=c;g.fill()
}
function glow(g,x,y,w,c){
 const a=g.createRadialGradient(x,y,0,x,y,w);a.addColorStop(0,c);a.addColorStop(1,'#fff9d200')
 dot(g,x,y,w,w,a)
}
const palettes=[
 ['#253e31','#36673b','#669b32','#a3c941','#daea6b','#d2dc6a'],
 ['#184334','#327347','#72a934','#b0ca3b','#e9ed79','#cfdb5d'],
 ['#714537','#9d5023','#d46423','#efab32','#ffe15a','#e5a642'],
 ['#315576','#4a7692','#7da3ae','#c0d8eb','#ffffff','#c1d8ec']
]
function leaves(g,x,y,r,p,z,t){
 for(let i=0;i<15;i++){
  const a=i*2.42,k=r*(.18+.24*seed(i+z+6))
  const u=x+cos(a)*r*.8*seed(i*3+z),v=y+sin(a)*r*.67*sin(i)
  dot(g,u,v,k,k*.97,p[0])
  dot(g,u-1,v-2,k*.94,k*.96,p[1])
 }
 for(let i=0;i<51;i++){
  const a=i*2.38,k=r*(.12+.16*seed(i+z+6)),d=r*(.21+.62*seed(i*2-z))
  const u=x+cos(a)*d+sin(i+t)*.6,v=y-2+sin(a)*d*.81
  const l=sin(a)*.5+cos(a)*.3
  dot(g,u,v,k,k*.83,p[l>.28?1:2])
  dot(g,u-k*.19,v-k*.36,k*.81,k*.57,p[l>.31?2:l<-.26?4:3])
  if(i%3===0)dot(g,u-k*.52,v-k*.61,k*.43,k*.19,p[4],-.4)
 }
}
function tree(g,x,y,h,z,w,t,p,apples=false){
 if(x< -h||x>W+h)return
 const sway=sin(t*1.42+z)*w.wind*1.5
 g.save();g.translate(x,y);g.scale(h/110,h/110)
 dot(g,7,1,36,5,'#143d4140')
 const t1=ramp(g,-92,92,'#472e29','#65402d','#422c24')
 patch(g,t1,-9,3,-4,-84,1,-94,4,-26,10,4,1,1)
 for(const [u,v] of [[-22,-79],[23,-81],[29,-54],[-35,-50]]){
  line(g,0,v+26,u,v,t1,4);line(g,-2,v+26,u-1,v,'#cd8c4d',1.5)
 }
 line(g,-4,-4,-1,-74,'#ce9258',2);line(g,-5,-14,-6,-2,'#eeb76e',1.7)
 g.translate(sway,0)
 for(const [a,b,r]of [[-22,-66,29],[18,-74,35],[4,-104,33],[-6,-68,22]])leaves(g,a,b,r,p,z+a,t)
 if(apples&&w.season!==3){
  for(let i=0;i<14;i++){
   const u=seed(i+z)*76-38,v=-55-seed(i*2+53)*48
   dot(g,u,v,3,3.1,'#bc3a27');dot(g,u-.75,v-1,1.7,1.59,'#ff9c47')
  }
 }
 g.restore()
}
function landscape(g,o,m,t,image){
 const w=o.weather,i=imageBand[w.season],p=palettes[w.season]
 if(image?.width){
  // Omit the two-pixel painted seam between seasons.
  const y=[2,315,629][i],h=[308,309,309][i]
  const width=260*image.width/h
  const x=(W-width)*(o.variant%2?.08+.9*m.u:m.u)
  g.drawImage(image,0,y,image.width,h,x,0,width,260)
 }else{
  rect(g,0,0,W,270,ramp(g,0,240,'#78bfed','#dff7ff','#bde2e8',p[5]))
  for(let i=0;i<9;i++)dot(g,i*157-m.u*235,246,174,72+seed(i)*30,'#87afa5')
  rect(g,0,199,W,68,p[3])
 }
 const haze=sat(w.fog*.6+w.rain*.41+w.snow*.31)
 if(haze){
  g.save();g.globalAlpha=haze
  rect(g,0,0,W,242,ramp(g,0,235,'#8098af','#e4f3f4','#c5dce000'));g.restore()
 }
 for(let i=0;i<4;i++){
  const x=wave(.56+i*.006+t*.009-m.camera*.00009)*1020-60
  const y=58+8*sin(i*4)+11*cos(t*.5+i*.2)
  const f=sin(4*t+i)*5.6
  g.lineWidth=1.7;g.strokeStyle='#264457bd';g.beginPath()
  g.moveTo(x-8,y-f);g.quadraticCurveTo(x-3,y-f*.6,x,y+2);g.quadraticCurveTo(x+4,y-f*.6,x+8,y-f);g.stroke()
 }
 const mid=m.camera*.5
 for(let i=-1;i<10;i++){
  const x=105+i*383-mid+o.variant*15
  if(x<-170||x>1090)continue
  const y=221+6*sin(i*4)
  if(i%3===1){
   const shade=ramp(g,y-93,93,'#c54428','#873533','#fbddad')
   patch(g,shade,x-24,y,x-14,y-87,x+13,y-87,x+24,y)
   patch(g,'#fff3d2',x-21,y,x-13,y-80,x+2,y-80,x+7,y)
   rect(g,x-5,y-19,11,19,'#693a26')
   patch(g,'#804039',x-21,y-79,x,y-103,x+21,y-79)
   PastureArt.mill(g,x,y-76,51,t*.36*w.wind+i)
  }else{
   tree(g,x,y,66+17*seed(i),i,w,t,p)
   if(!m.snow)PastureArt.cow(g,i+5,x+97,y+5,.47,t,i%2===0?1:-1,0,.6+.4*sin(.79*t),0,0,{id:i+2,breed:Math.abs(i)%6,coat:0},'eat')
  }
 }
 if(w.fog)rect(g,0,80,W,188,ramp(g,80,188,'#e3fafa00','#eef6f799','#d5f4ec00'))
}
function fence(g,cam,y,winter,h=1){
 const light=winter?'#fafdff':'#fff1b9',shade=winter?'#92acb5':'#a36e43'
 for(const off of [12,27]){
  rect(g,0,y-off*h,W,7*h,shade);rect(g,0,y-off*h,W,4*h,light)
 }
 for(let i=floor(cam/74)-1;i<=(cam+W)/74+1;i++){
  const x=i*74-cam
  patch(g,shade,x-5*h,y,x-5*h,y-37*h,x,y-44*h,x+5*h,y-37*h,x+5*h,y)
  patch(g,light,x-5*h,y,x-5*h,y-37*h,x,y-44*h,x+2*h,y-37*h,x+2*h,y)
  for(const off of [11,25])dot(g,x,y-off*h,h,h,'#614036')
 }
}
function verge(g,o,m,t){
 const p=palettes[o.weather.season],w=o.weather,c=m.camera*.83
 rect(g,0,228,W,32,ramp(g,228,26,p[5]+'00',p[5],p[2]))
 for(let i=floor(c/41);i<=(c+W+23)/41;i++){
  const x=i*41-c+26
  if((i+2*o.variant)%11===1)tree(g,x,243,87+51*seed(i),i,w,t,p,i%3===1)
  else if(i%3)leaves(g,x,242,11+7*seed(i),p,i,t)
 }
 if(m.lane<2)fence(g,m.camera*.91,248,m.snow,.85)
 else{
  rect(g,0,239,W,11,'#475a60');rect(g,0,238,W,5,'#e7edda')
  for(let i=0;i<14;i++){
   const x=i*82-wave(m.camera/82)*82
   rect(g,x,228,6,22,'#6d7a84')
   rect(g,x,227,6,8,'#fdfff5')
   rect(g,x+1,228,4,4,'#e8924c')
  }
  for(let i=0;i<4;i++){
   const x=i*392-wave(m.camera/392)*392
   line(g,x,248,x,86,'#536368',6);line(g,x-1.4,248,x-1.4,86,'#ebead4',1.5)
   line(g,x,85,x-24,71,'#4c656a',5);line(g,x-23,71,x-41,71,'#39515a',7)
   line(g,x-26,74,x-40,74,'#fff6c1',3)
   if(w.night>.25)glow(g,x-32,76,39,'#ffeb82cc')
  }
 }
}
function road(g,o,m,t){
 const p=palettes[o.weather.season],w=o.weather,paved=m.lane>=2,c=m.camera
 const wet=w.rain||w.snow
 const colors=m.snow?['#d6e7ef','#afc8dc','#d6e9f3','#a8c2d4']:paved?
  ['#4e6269','#7f8a8a','#889293','#5e6b70']:['#a47038','#dfac67','#f6d183','#b18451']
 rect(g,0,248,W,94,ramp(g,248,90,...colors))
 for(const y of [253,275,319,332])rect(g,0,y,W,1.3,y<280?'#ffefbf63':'#47392440')
 if(paved){
  rect(g,0,254,W,3,'#e3ebe2')
  for(let i=0;i<8;i++)rect(g,i*150-wave(c/150)*150,318,88,4,'#fffde7')
 }else{
  for(const y of [281,301])rect(g,0,y-5,W,18,ramp(g,y-5,18,'#a9763600','#9967362c','#ffe4b25c','#e6c48f00'))
 }
 for(let i=floor(c/3.8)-3;i<=(c+W)/3.8+8;i++){
  const x=i*3.8-c,y=256+seed(i)*75,r=seed(i*13)
  dot(g,x,y,.5+r*4,.45+r*.62,i%2?'#fff5ce68':'#4529192e')
 }
 if(wet){
  for(let i=floor(c/210)-1;i<=(c+W)/210+1;i++){
   const x=i*210-c,y=284+seed(i)*39
   dot(g,x,y,38+seed(i)*43,5,'#604f4246')
   dot(g,x-3,y,42,4,'#cbe2eea6')
   line(g,x-26,y-2,x+16,y-2,'#eaffffb3',1)
   const f=wave(t*1.2+i*.27)
   dot(g,x-10,y,10*f,1.2*f,'#f3ffff91')
  }
 }
 rect(g,0,334,W,32,ramp(g,334,32,p[2],p[3],p[1]))
}
function flowers(g,cam,season,base,t){
 const p=palettes[season],winter=season===3
 for(let i=floor(cam/5.3)-2;i<=(cam+W)/5.3+2;i++){
  const x=i*5.3-cam,y=base+seed(i+4)*24,h=7+seed(i+1)*17
  const sway=sin(t*2+seed(i)*2)*3
  if(winter){
   dot(g,x,y,h,5,i%5?'#e9f6fb':'#cae4f6')
   continue
  }
  line(g,x,y,x+4+sway,y-h,p[1],1.4)
  dot(g,x+sway,y-h*.4,7,2,p[2],.48)
  if(i%5)continue
  for(let k=0;k<5;k++){
   const a=k*TAU/5
   dot(g,x+4+sway+cos(a)*4,y-h+sin(a)*4,3.1,2.6,i%2?'#fffef9':season===2?'#ffa439':'#ffec95')
  }
  dot(g,x+4+sway,y-h,2.6,2.6,'#df9131')
 }
}

function sign(g,x,y,label){
 if(x< -110||x>W+130)return
 g.save();g.translate(x,y)
 dot(g,19,1,33,3,'#4231233e')
 g.translate(0,-48)
 for(const dx of [-49,43]){
  rect(g,dx,-117,10,165,'#704627');rect(g,dx,-116,6,164,'#bc884c')
  rect(g,dx-1,-119,12,5,'#ffe4aa')
 }
 g.beginPath();g.roundRect(-91,-110,182,57,12)
 g.fillStyle='#634529';g.fill()
 g.beginPath();g.roundRect(-89,-109,178,52,10)
 g.fillStyle='#fff8d0';g.fill()
 g.beginPath();g.roundRect(-85,-105,170,44,9)
 g.fillStyle='#196755';g.fill()
 g.fillStyle='#fffade';g.textAlign='center';g.textBaseline='middle';g.font='900 18px Nunito, sans-serif'
 g.fillText(label,0,-83,153)
 g.restore()
}
function driving(g,o,m,t){
 const {truckX:x,y,k,moving,roll}=m,w=o.weather
 if(w.rain&&moving){
  for(let i=0;i<34;i++){
   const f=wave(t*2+i*.37),u=x-95-f*93,v=y-26*sin(f*PI)*seed(i)
   dot(g,u,v,max(.2,3*(1-f)),max(.2,2*(1-f)),'#e1f9f9ae')
  }
 }else if(moving&&m.lane<2){
  for(let i=0;i<13;i++){
   const f=wave(t*1.17+i*.41),u=x-105-f*124,v=y-12-21*f+6*cos(i+t)
   g.save();g.globalAlpha=moving*(1-f)*.4
   glow(g,u,v,19+44*f,m.snow?'#ffffff':'#fbe5ad');g.restore()
  }
 }
 PastureArt.truck(g,x,y,k,1,o.kind,roll,moving)
}
function lighting(g,o,t,car=null){
 const w=o.weather,level=sat(w.night),wet=w.rain||w.snow||0
 const late=wave((w.hour+1)/24)
 if(wet||w.fog){
  g.save();g.globalAlpha=sat(wet*.26+w.fog*.18)
  rect(g,0,0,W,H,ramp(g,0,H,'#304461','#8ba7c3','#3f6183'));g.restore()
 }
 if(late>.7&&!wet&&!level){
  rect(g,0,0,W,H,ramp(g,0,H,'#f874201c','#ffca5c45','#ffae2a21'))
 }
 if(level){
  g.save();g.globalAlpha=level
  rect(g,0,0,W,H,ramp(g,0,H,'#122045d9','#242847a8','#151f4fba'))
  if(!wet){
   for(let i=0;i<54;i++)dot(g,seed(i)*W,seed(45+i)*63,.5+seed(89+i),1,'#fffee3cc')
   dot(g,758,43,22,22,'#fff6d8');glow(g,758,43,81,'#fffac446')
  }
  if(car){
   const x=car.truckX+car.k*53,y=car.y-48
   const cone=g.createLinearGradient(x,y,x+240,y+40)
   cone.addColorStop(0,'#fff7afda');cone.addColorStop(1,'#fff3ca00')
   patch(g,cone,x,y,x+255,y-20,x+283,y+87,x+6,y+12)
   glow(g,x,y,27,'#fff7ab')
   glow(g,car.truckX-car.k*55,y+3,21,'#ed552f')
  }
  g.restore()
 }
 if(wet){
  for(let i=0;i<135*wet;i++){
   const f=seed(i+62),k=.42+.67*f
   const x=wave(seed(i)-t*(car?.13:.035)*k)*(W+18)-9
   const y=wave(seed(i*7)+t*(w.rain?1.49:.29)*k)*H
   if(w.snow)dot(g,x+sin(t*1.45+i)*7,y,2.9*k,2.9*k,'#fffef4cf')
   else line(g,x,y,x-7*k,y+13*k,'#e2f6ff9e',1.3*k)
  }
 }
}
function walk(g,o,t,image){
 const p=palettes[o.weather.season],d=o.reduce?1:blend(sat(t/7)),go=o.finished&&d<1,now=o.finished?d:.5
 const m={u:.44+.2*now,camera:now*210,snow:o.weather.season===3}
 landscape(g,o,m,t,image)
 rect(g,0,211,W,155,ramp(g,211,155,p[4]+'00',p[5],p[3],p[1]))
 for(let i=0;i<1280;i++){
  const u=seed(i)*920-10,v=seed(i*3+6)
  dot(g,u,236+130*v,1.5+3*v,.6+v,p[i%3+2],-.3)
 }
 const apple=o.place===1
 if(o.place===2){
  rect(g,0,72,152,207,ramp(g,72,203,'#8d3728','#cb5736','#ab4731'))
  patch(g,'#504950',0,12,137,64,182,92,0,92)
  for(let i=1;i<8;i++)rect(g,19*i,92,2,182,'#692e2096')
  rect(g,134,90,16,186,'#ffedbf')
  for(let i=0;i<4;i++){
   rect(g,20+34*(i%2),133+28*floor(i/2),31,25,'#ffecb4')
   rect(g,23+34*(i%2),136+28*floor(i/2),26,20,'#508083')
  }
  tree(g,798,266,185,4,o.weather,t,p)
 }else{
  for(let i=0;i<(apple?5:2);i++)tree(g,[86,817,269,623,905][i]-m.camera*.21,245-i*6,apple?153-i*14:116,i*5,o.weather,t,p,apple)
 }
 fence(g,m.camera,267,m.snow,1.2)
 flowers(g,m.camera,o.weather.season,284,t)
 const x=259+379*now
 PastureArt.cow(g,o.cow.id,x,319,2.69,t,1,go?.78:0,!go&&o.finished?.56+.25*sin(t*.75):0,now*17.3,!!o.finished,o.cow,go?'walk':o.finished?'happy':'idle')
 flowers(g,m.camera*1.3,o.weather.season,357,t)
 lighting(g,o,t)
}
// Rehearsals and real trips share the landscape, weather and road. The
// rehearsal owns its signs, its truck and a distance driven by four choices.
function practice(g,{weather,route,t,frame,variant,image},draw){
 const w={season:0,wind:1,hour:12,night:0,rain:0,snow:0,fog:0,...weather}
 const o={weather:w,variant},kx=540/W,ky=210/H
 const m={u:frame.leg/4,camera:frame.camera/kx,snow:w.season===3,
  lane:route==='safe'?2:route==='fast'?3:0,truckX:frame.x/kx,k:1.25/kx,y:174/ky}
 g.save();g.scale(kx,ky)
 landscape(g,o,m,t,image);verge(g,o,m,t);road(g,o,m,t)
 g.restore()
 draw()
 g.save();g.scale(kx,ky)
 flowers(g,m.camera*1.29,w.season,355,t)
 lighting(g,o,t,m)
 g.restore()
}
function paint(g,o,t,image,shop){
 g.save();g.lineCap='round';g.lineJoin='round'
 if(o.reduce)t=0
 if(o.cow){walk(g,o,t,image);g.restore();return}
 const m=motion(o)
 landscape(g,o,m,t,image)
 verge(g,o,m,t)
 road(g,o,m,t)
 sign(g,126-m.camera,246,o.origin)
 const arrival=W-103+(motion({...o,progress:1}).camera-m.camera)
 if(shop&&arrival<W+123){
  const w=shop.naturalWidth/4,h=shop.naturalHeight/4
  // The same red awning as the child's destination tile, behind the truck.
  dot(g,arrival,228,101,10,'#51332b52')
  g.drawImage(shop,0,h*2,w,h,arrival-108,26,216,216)
 }else sign(g,arrival,246,o.destination)
 driving(g,o,m,t)
 flowers(g,m.camera*1.29,o.weather.season,355,t)
 lighting(g,o,t,m)
 g.restore()
}
let session=null
function destroy(){
 if(!session)return
 const v=session;session=null
 if(v.frame)v.win.cancelAnimationFrame(v.frame)
 v.image.onload=null
 if(v.shop)v.shop.onload=null
 v.win.removeEventListener('resize',v.resize)
 v.doc.removeEventListener('visibilitychange',v.visible)
 v.observer?.disconnect();v.box?.disconnect()
 v.canvas.remove();v.canvas.width=v.canvas.height=0
}
function mount(host,o){
 destroy()
 if(!host)return
 const doc=host.ownerDocument,win=doc.defaultView
 const canvas=doc.createElement('canvas'),g=canvas.getContext('2d')
 canvas.setAttribute('role','img')
 canvas.setAttribute('aria-label',o.cow?'Прогулка · '+o.cow.name:o.origin+' → '+o.destination)
 host.append(canvas)
 const v=session={doc,win,canvas,image:new win.Image(),ready:false,frame:0,time:0,stamp:0,
  start:o.progress,from:o.progress,display:o.preview&&!o.reduce&&!o.hold?0:o.progress,lerp:1,opts:o,onscreen:true}
 function draw(){
  if(v!==session||doc.hidden||!v.onscreen)return
  g.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)
  paint(g,{...v.opts,progress:v.display},v.time,v.ready?v.image:null,v.shop?.naturalWidth?v.shop:null)
 }
 function queue(){
  if(v!==session||v.frame||!v.onscreen||doc.hidden||v.opts.reduce||v.opts.hold)return
  v.frame=win.requestAnimationFrame(frame)
 }
 function frame(stamp){
  v.frame=0
  if(v!==session)return
  if(!v.stamp||stamp-v.stamp>=32){
   const dt=v.stamp?max(0,min(.14,(stamp-v.stamp)/1000)):0
   v.stamp=stamp;v.time+=dt;v.lerp=sat(v.lerp+dt/.4)
   v.display=v.opts.preview?sat(v.time/(v.opts.seconds||9.5)):v.from+v.lerp*(v.opts.progress-v.from)
   draw()
  }
  queue()
 }
 v.resize=()=>{
  if(v!==session)return
  const w=round(min(2450,max(540,host.clientWidth*min(3,win.devicePixelRatio||1))))
  if(w!==canvas.width){canvas.width=w;canvas.height=round(w*H/W)}
  draw()
 }
 v.visible=()=>{v.stamp=0;if(!doc.hidden&&v.onscreen){v.resize();queue()}}
 v.change=target=>{
  v.from=v.display;v.opts=target;v.lerp=0
  if(target.hold||target.reduce||target.progress-v.display>.45||target.progress===1||target.progress<v.display){
   v.from=v.display=target.progress;v.lerp=1
  }
  draw();queue()
 }
 if(o.destinationArt){
  v.shop=new win.Image()
  v.shop.onload=draw
  v.shop.src=o.destinationArt
 }
 v.image.onload=()=>{v.ready=true;draw()}
 v.image.src=o.asset
 if(v.image.complete&&v.image.naturalWidth)v.ready=true
 win.addEventListener('resize',v.resize)
 doc.addEventListener('visibilitychange',v.visible)
 if(win.ResizeObserver){v.box=new win.ResizeObserver(v.resize);v.box.observe(host)}
 if(win.IntersectionObserver){
  v.observer=new win.IntersectionObserver(records=>{v.onscreen=records.at(-1).isIntersecting;v.visible()})
  v.observer.observe(host)
 }
 v.resize();queue()
}
function update(o){session?.change(o)}
return {mount,destroy,update,paint,motion,practice}
})()
