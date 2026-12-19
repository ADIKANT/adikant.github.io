// The paddock is a close-up, not another clock. Every cow is the real
// animal in the save. Its location is a pure function of its slot and time.
const YardArt=(()=>{
 'use strict'
 const {PI,sin,cos,min,max,floor,round,abs}=Math,W=768,H=512,T=PI*2
 const clamp=x=>max(0,min(1,x))
 const frac=x=>x-floor(x)
 const smooth=x=>clamp(x)**2*(3-2*clamp(x))
 const seed=i=>frac(sin(i*3.712+7.31)*31732.233)
 function layout(n){
  if(n<=2)return [n]
  return ({3:[1,2],4:[2,2],5:[3,2],6:[3,3],7:[4,3],8:[3,2,3],9:[3,3,3],
   10:[4,3,3],11:[4,3,4],12:[4,4,4]})[n]||[4,4,4]
 }
 function pose(i,n,id,t,night=0){
  const lines=layout(n)
  let row=0,col=i
  while(row<lines.length-1&&col>=lines[row])col-=lines[row++]
  const width=lines[row],count=lines.length,back=count-row-1
  const depth=(count===1?.86:count===2?.71+.207*row:.578+.175*row)
  const k=(count===1?n===1?2.32:1.83:count===2?n<5?1.68:1.48:1.17)*(1-.102*back)
  const fade=smooth((night-.56)*2.4)*Number(seed(id)>.33)
  const rhythm=t/(9+seed(id+231)*5)+seed(id*33+17),part=frac(rhythm)
  const side=floor(rhythm)%2===0?1:-1
  // Walk, turn on the planted hoof, nibble, rest. The length, not a
  // secondary timer, drives the leg phase. Turning uses the front view.
  const half=(W-42)/(2*width),slot=half*(col*2+1)+21
  const amp=max(6,half-67*k-3)
  const u=smooth(part/.39),turn=smooth((part-.39)/.16)
  const d=2*amp*u
  const step=clamp(amp/58)*sin(PI*clamp(part/.39))
  const angle=side>0?.29+(PI-.58)*turn:PI-.29-(PI-.58)*turn
  const heading=angle+.115*sin(T*part)
  const graze=smooth((part-.56)*10)*(1-smooth((part-.83)*7.15))
  const awake=1-fade,still=seed(id+21)
  return {x:slot+side*(d-amp)*awake+(still-.5)*amp*fade,
   y:depth*H+sin(id*9.718)*6+sin(part*T)*min(8,amp*.22)*awake,
   k,heading:heading*awake+(still<.5?.33:PI-.33)*fade,walk:step*(1-fade),graze:graze*(1-fade),rest:fade,
   stride:d/(9.6*k),row}
 }
 function paint(g,color,x,y,w,h,r=0){
  g.fillStyle=color
  if(!r){g.fillRect(x,y,w,h);return}
  g.beginPath();g.roundRect(x,y,w,h,r);g.fill()
 }
 function disc(g,color,x,y,w,h,a=0){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,a,0,T);g.fill()
 }
 function line(g,color,size,x,y,...points){
  g.strokeStyle=color;g.lineWidth=size;g.beginPath();g.moveTo(x,y)
  for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1])
  g.stroke()
 }
 function ramp(g,y,h,...inks){
  const fill=g.createLinearGradient(0,y,0,y+h)
  inks.forEach((v,i)=>fill.addColorStop(i/(inks.length-1),v));return fill
 }
 function glow(g,x,y,r,alpha){
  if(alpha<.001)return
  g.save();g.globalAlpha=alpha
  const sun=g.createRadialGradient(x,y,0,x,y,r)
  sun.addColorStop(0,'#fffbd8');sun.addColorStop(.21,'#ffdc6bcb');sun.addColorStop(1,'#f38a2600')
  disc(g,sun,x,y,r,r)
  g.restore()
 }
 function background(g,image,w){
  if(image?.width){
   const season=w.season||0,width=image.width/2,height=image.height/2
   g.drawImage(image,season%2*width+2,floor(season/2)*height+2,width-4,height-4,0,0,W,H)
  }else{
   const season=w.season||0
   const [ridge,meadow,near]=[
    ['#79a962','#cfe581','#7eae2e'],['#398156','#b6dc54','#5b9d28'],
    ['#c77834','#edce65','#a57836'],['#94b6c8','#e3f7ff','#b6d7ef']
   ][season]
   paint(g,ramp(g,0,261,'#78bbf4','#eaf6fa','#f2df91'),0,0,W,H)
   disc(g,'#7ba5ac',530,255,618,140)
   disc(g,ridge,90,270,538,121)
   paint(g,ramp(g,210,302,meadow,near),0,210,W,H)
   for(let i=0;i<25;i++)paint(g,'#fdf7e8',i*34,190,5,26,2)
   for(const y of [192,203])paint(g,'#fffcf2',0,y,W,4)
  }
 }
 // Veil the bright summer sky first, so the pasture and cows stay legible.
 function overcast(g,w,t){
  const cloud=clamp((w.clouds||0)*.23+(w.fog||0)*.64+Math.sqrt(w.rain||0)*.86+(w.snow||0)*.5)
  if(!cloud)return
  const wet=!!w.rain
  g.save()
  g.globalAlpha=cloud
  paint(g,ramp(g,0,162,wet?'#596e8ce3':'#90aed1cf',wet?'#93a3b9ac':'#b3c9df9f','#d8dec900'),0,0,W,166)
  for(let i=0;i<5;i++){
   const x=frac(seed(i+8)+t*(w.wind||1)*.004)*1260-230,y=29+seed(i+16)*70
   const veil=g.createRadialGradient(x,y,0,x,y,190)
   veil.addColorStop(0,wet?'#edf4ff68':'#ffffff74');veil.addColorStop(1,'#eef5fc00')
   g.save();g.translate(0,y*.83);g.scale(1,.17);disc(g,veil,x,y,190,190);g.restore()
  }
  g.restore()
 }
 function shade(g,w,actors=false){
  const storm=clamp((w.rain||0)*.36+(w.snow||0)*.18+(w.fog||0)*.18+(w.clouds||0)*.071),night=w.night||0
  const warm=clamp(1-abs(w.hour-w.sunset+.1)/1.2)*(1-storm)
  g.save()
  if(storm){g.globalAlpha=storm*(actors?.26:.91);paint(g,ramp(g,0,450,'#394b71','#647c86','#23405e'),0,0,W,H)}
  if(warm){g.globalAlpha=warm*(actors?.13:.41);paint(g,ramp(g,0,450,'#9c435f','#ffb24b','#cf732c12'),0,0,W,H)}
  if(night){g.globalAlpha=night*(actors?.36:.51);paint(g,ramp(g,0,500,'#020930','#102053','#1c3559'),0,0,W,H)}
  g.restore()
 }
 function ripple(g,x,y,r,t,ink='#d8effe'){
  g.save();g.globalAlpha*=.67*(1-t)
  g.beginPath();g.ellipse(x,y,1+t*r,1+t*r*.29,0,0,T)
  g.strokeStyle=ink;g.lineWidth=1.4;g.stroke();g.restore()
 }
 function pond(g,w,t){
  const wet=clamp(w.wet)
  if(wet<.02)return
  g.save();g.globalAlpha=wet*.88
  for(const [x,y,r]of [[279,273,33],[118,437,68],[642,359,47],[538,481,41],[205,443,17]]){
   const v=r*(.47+wet*.53)
   disc(g,'#505f423e',x,y+2,v+5,v*.28+.9)
   disc(g,ramp(g,y-.27*v,.54*v,'#6893ad','#a2c4d0','#dbe6ce'),x,y,v,v*.26)
   disc(g,'#e0f2fd94',x-v*.39,y-3,v*.32,1.5)
   if(w.rain)for(let i=0;i<3;i++){
    const u=frac(t*(.6+w.rain)+seed(i+y))
    ripple(g,x+(seed(i+x)-.5)*r,y+2*sin(i+y),r*.26,u)
   }
  }
  g.restore()
 }
 function shelter(g,w,t){
  const snowy=w.season===3
  g.save();g.translate(108,241)
  disc(g,'#112e3645',7,0,100,15)
  const wood=ramp(g,-79,76,'#532a26','#a96433','#df9145')
  paint(g,'#88452c',-72,-72,135,58,3)
  for(let i=0;i<10;i++)paint(g,i%2?'#85362a':'#973b2a',-70+i*13,-71,12,56)
  for(const x of [-65,14]){
   paint(g,'#9e5f2c',x,-44,45,25,6);paint(g,'#f7ba40',x+1,-45,44,23,6)
   for(let j=0;j<6;j++)disc(g,'#ffe376',x+4+j*6,-41,2.4,3)
   for(let j=0;j<2;j++)paint(g,'#c57b37',x+9+j*23,-45,2,23)
  }
  for(const x of [-77,64]){
   paint(g,wood,x,-80,11,82,3);paint(g,'#f9c77b',x+1,-75,3,75)
   line(g,'#734227',9,x+5,-44,x+(x>0?-20:30),-72)
   line(g,'#dca15d',4,x+5,-45,x+(x>0?-20:30),-72)
   paint(g,'#8e7665',x-2,-8,15,10,2)
  }
  paint(g,'#552424',-88,-79,172,11,4)
  g.beginPath();g.moveTo(-94,-77);g.lineTo(-64,-109);g.lineTo(67,-109);g.lineTo(94,-77);g.closePath()
  g.fillStyle=ramp(g,-110,36,'#84271e','#d0502d','#b73224');g.fill()
  for(let i=-7;i<=7;i++)line(g,'#ef8050',2,i*8.9,-108,i*12.7,-79)
  line(g,'#f9d5a4',5,-92,-76,92,-76)
  if(snowy){
   paint(g,'#dfedff',-69,-113,141,9,5);paint(g,'#f1f8ff',-92,-81,185,9,4)
   for(let i=0;i<8;i++)disc(g,'#c4e2ff',-85+24*i,-78,10,4+4*seed(i))
  }
  const sway=sin(t*1.94)*w.wind*.065
  g.save();g.translate(0,-70);g.rotate(sway)
  paint(g,'#4a3730',-1,0,2,8);paint(g,'#5f3823',-9,7,18,17,4)
  paint(g,'#ffcf65',-6,10,12,11,3);paint(g,'#fff1b4',-4,10,5,10,1)
  g.restore();g.restore()
 }
 function drink(g,t){
  g.save();g.translate(319,234)
  disc(g,'#1d593946',0,4,65,13)
  line(g,'#364d50',8,34,-18,34,-44,12,-44,12,-38)
  line(g,'#c1d5ca',3,32,-20,32,-46,11,-46,11,-42)
  paint(g,ramp(g,-26,28,'#588990','#305b64','#254153'),-57,-22,114,23,9)
  disc(g,'#294652',0,-4,56,10)
  disc(g,'#44727c',0,-8,57,9);disc(g,'#6f9da3',0,-23,57,12)
  disc(g,'#253e51',0,-23,50,9)
  disc(g,ramp(g,-28,19,'#2391b8','#87e6ef','#eef5dc'),0,-21,48,7.8)
  for(let i=0;i<3;i++)ripple(g,12,-21,18,frac(t*1.36+i/3))
  line(g,'#98e0f5',3.4,12,-38,11+sin(t*9)*.8,-21)
  disc(g,'#f5ffff',12,-36+frac(t*3.1)*15,1,2.6)
  for(const x of [-38,-22,31])line(g,'#e1f8ee',1,x,-22,x+6,-22)
  g.restore()
 }

 function air(g,w,t){
  const rain=w.rain,snow=w.snow
  if(w.fog){
   g.save();g.globalAlpha=w.fog*.5
   paint(g,ramp(g,65,220,'#d7e0e600','#ebf1f4','#dcefff00'),0,0,W,H);g.restore()
  }
  if(rain>.03){
   g.save();g.globalAlpha=.25+.3*rain;g.beginPath()
   for(let i=0;i<240*rain;i++){
    const speed=433+seed(i)*388
    const y=frac(t*speed/552+seed(i+18))*552-25
    const x=frac(seed(i+4)+t*.019*w.wind-y*.00016*w.wind)*788-10
    g.moveTo(x,y);g.lineTo(x-2*w.wind,y+speed*.022)
   }
   g.strokeStyle='#eff8ff';g.lineWidth=1.34;g.stroke();g.restore()
  }
  if(snow)for(let i=0;i<snow*157;i++){
   const r=seed(i)*2.65+1.3,u=frac(t*.03+seed(i+1))
   disc(g,'#fffcf5d6',-13+u*790+sin(t+i)*12,frac(t*r*.064+seed(i))*540-10,r,r)
  }
  if(w.night>.1||rain||snow)return
  const leaf=w.season===2,summer=w.season===1
  if(w.season===3)return
  for(let i=0;i<(summer?3:10);i++){
   const u=frac(t*.068+seed(i+16)),x=seed(9*i)*W+sin(u*11+i)*34+u*120-67
   const y=summer?331+sin(i+t)*78+45*sin(i*2-t*.7):u*550
   if(summer){
    for(const side of [-1,1])disc(g,i===1?'#ffd34c':'#fff3de',x+side*3,y,1.3+3.2*abs(cos(t*9+i)),5,side*.47)
    disc(g,'#642a19',x,y,1,3)
   }else disc(g,leaf?i%2?'#eda121':'#c95716':i%2?'#fff4eb':'#ffbbd0',x,y,leaf?6:3.2,2.3,u*18)
  }
 }
 const center=(a)=>({x:a.x,y:a.y-43*a.k})
 function position(b,a){
  const width=max(104,127*a.k),height=max(98,91*a.k)
  const rect=center(a)
  b.style.left=rect.x*100/W+'%';b.style.top=rect.y*100/H+'%'
  b.style.width=width*100/W+'%';b.style.height=height*100/H+'%'
  const tag=b.nextElementSibling
  if(tag){
   tag.style.left='clamp(25%, '+rect.x*100/W+'%, 75%)'
   tag.style.top='max(3px, calc('+(rect.y-height*.42)*100/H+'% - 30px))'
  }
 }
 function draw(g,image,o,ms,actors=[],love=null){
  const t=o.reduce?0:ms/1000,w=o.sky(t)
  const animals=o.cows.map((c,i)=>{
   const u=o.reduce?0:t
   return {...pose(i,o.cows.length,c.id,u,w.night),c,i}
  })
  g.save();g.setTransform(g.canvas.width/W,0,0,g.canvas.height/H,0,0);g.lineCap='round';g.lineJoin='round'
  background(g,image,w)
  overcast(g,w,t)
  pond(g,w,t)
  if(o.level>=3)shelter(g,w,t)
  if(o.level>=2)drink(g,t)
  shade(g,w)
  for(const a of animals.sort((a,b)=>a.y-b.y)){
   const {x,y,k,c,i}=a,liked=love?.id===c.id&&ms-love.at<2250
   disc(g,w.season===3?'#324b8362':'#1834084d',x+6*k,y+2*k,63*k,9.4*k)
   disc(g,'#1f211926',x,y,27*k,6*k)
   const phase=t*.5+i
   if(o.calf&&i===0){
    const v=1.3+.12*sin(phase)
    PastureArt.cow(g,15,467,235,.53,t,1,0,.36+.3*cos(t),0,0,{id:13,breed:3,coat:0,calf:true},'idle',null,v)
   }
   const poseCue=a.rest>.02&&!liked?{sleep:a.rest}:null
   PastureArt.cow(g,i,x,y,k,t,1,a.walk,a.graze,a.stride,liked?1:0,c,liked?'happy':a.graze>.5?'graze':'idle',poseCue,a.heading)
   if(w.temp<=2){
    g.save();g.globalAlpha=.24*clamp((4-w.temp)/9)
    const z=cos(a.heading),u=frac(t*.58+c.id*.32)
    disc(g,'#ffffff',x+z*k*(54+20*u),y+k*(-42+a.graze*30-25*u),k*(6+u*10),k*(3+5*u));g.restore()
   }
   // A small mint check stays with each cared-for animal. Keep the cue
   // close to the shoulder, clear of the cow in the next row.
   if(o.day&&c.lastCare===o.day&&animals.length>1&&!liked){
    const h=clamp(k*.38+.43),u=x-34*k*cos(a.heading),v=y-65*k
    disc(g,'#fff5d8',u,v,h*14,h*14)
    disc(g,'#118455',u,v,h*11.5,h*11.5)
    line(g,'#fff',h*3.4,u-h*5,v,u-h,v+h*4,u+h*6,v-h*5)
   }
   if(actors[i])position(actors[i],a)
  }
  shade(g,w,true)
  if(w.night>.01){
   for(const x of [630,658,688])glow(g,x,181,24,.83*w.night)
   glow(g,586,149,34,.9*w.night)
   if(o.level>=3)glow(g,108,187,75,w.night)
   if(!w.rain&&!w.snow&&w.season!==3)for(let i=0;i<12;i++){
    glow(g,seed(i*92+14)*W+13*sin(t+i),180+seed(i+44)*220+11*sin(i*.3+t*.8),10,w.night*(.5+.47*cos(t*1.2+i)))
   }
  }
  air(g,w,t);g.restore()
 }
 let close
 function destroy(){if(close)close();close=null}
 function mount(host,o){
  destroy()
  if(!host)return
  const canvas=host.querySelector('canvas'),g=canvas.getContext('2d'),actors=[...host.querySelectorAll('.yard-animal')]
  const image=new Image()
  let frame=0,closed=false,previous=-500,love=null,touch=null,painted=false,settled=0
  let marking=0
  function locate(id){
   clearTimeout(marking)
   const i=o.cows.findIndex(c=>id===c.id)
   actors.forEach((b,j)=>b.classList.toggle('located',i===j))
   if(actors[i])marking=setTimeout(()=>actors[i].classList.remove('located'),3200)
  }
  if(o.focus!=null)locate(o.focus)
  let drawing=false,skipTouch=false,rate=o.cows.length>8?48:38,heavy=0
  const ask=()=>{if(!closed&&!frame&&!document.hidden)frame=requestAnimationFrame(render)}
  function render(ms){
   frame=0
   if(closed||document.hidden||!canvas.isConnected)return
   if(love&&ms-love.at>=2250)love=null
   if(!o.reduce)ask()
   if(ms-previous<rate&&!o.reduce)return
   previous=ms
   const k=min(3,window.devicePixelRatio||1,1728/max(1,canvas.clientWidth))
   const width=round(canvas.clientWidth*k),height=round(canvas.clientHeight*k)
   if(!width||!height)return
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
   const start=performance.now()
   draw(g,painted?image:null,o,ms,actors,love)
   heavy=min(20,max(0,heavy+(performance.now()-start>22?2:-1)))
   if(heavy>16)rate=64
   else if(heavy<4)rate=o.cows.length>8?48:38
  }
  function over(e){
   if(!touch||e.pointerId!==touch.pointer)return
   const {x,y,rect}=touch
   if(e.clientX<rect.left-5||e.clientX>rect.right+5||e.clientY<rect.top-5||e.clientY>rect.bottom+5)return
   touch.distance+=Math.min(24,Math.hypot(x-e.clientX,y-e.clientY))
   touch.x=e.clientX;touch.y=e.clientY
   if(touch.distance>max(18,rect.width*.28)&&!drawing){
    drawing=true;skipTouch=true
    love={at:performance.now(),id:touch.id}
    locate(touch.id);o.pet(touch.id);ask()
    if(o.reduce){clearTimeout(settled);settled=setTimeout(ask,2290)}
   }
  }
  function down(e){
   const b=e.target.closest('.yard-animal')
   if(!b||e.button!==0||!e.isPrimary)return
   const rect=b.getBoundingClientRect()
   touch={x:e.clientX,y:e.clientY,pointer:e.pointerId,rect,distance:0,id:+b.dataset.act.split(':')[1]}
   drawing=false;skipTouch=false
   b.setPointerCapture?.(e.pointerId)
  }
  const up=()=>{touch=null;drawing=false}
  const clicked=e=>{if(skipTouch&&e.detail){e.stopPropagation();e.preventDefault();skipTouch=false}}
  const handlers={pointerdown:down,pointermove:over,pointerup:up,pointercancel:up}
  for(const k in handlers)host.addEventListener(k,handlers[k])
  host.addEventListener('click',clicked,true)
  const wake=()=>{if(!document.hidden)ask()}
  window.addEventListener('resize',wake);document.addEventListener('visibilitychange',wake)
  image.onload=()=>{painted=true;previous=-500;ask()}
  image.src=o.src
  ask()
  close=()=>{
   closed=true;cancelAnimationFrame(frame);clearTimeout(settled);clearTimeout(marking)
   window.removeEventListener('resize',wake);document.removeEventListener('visibilitychange',wake)
   for(const k in handlers)host.removeEventListener(k,handlers[k])
   host.removeEventListener('click',clicked,true)
   image.onload=null
  }
 }
 return {destroy,mount,pose,layout,draw}
})()
if(typeof module!=='undefined')module.exports=YardArt
