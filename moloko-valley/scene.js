// World units are tied to the map layout. All paths, touch targets, and actors
// use this space. Rendering covers just the viewport, even at maximum zoom.
const Landscape=(()=>{
'use strict'
const {sin,cos,PI,hypot,abs,max,min,round}=Math,TAU=PI*2
const clamp=x=>min(1,max(0,x)),smooth=v=>clamp(v)**2*(3-2*clamp(v))
const lanes=[
 [364,477,602,.96],[187,321,684,1],[487,600,684,1],[450,526,771,1.035],[206,301,773,1.035]
]
const crowded=[
 [338,368,607,.74],[151,180,681,.74],[528,564,689,.75],[404,426,762,.73],[165,193,746,.71],
 [276,308,681,.74],[401,433,685,.74],[522,544,751,.70],[211,242,617,.70],[463,489,616,.73],[285,307,764,.73],[581,608,628,.69]
]
function pose(i,t,count,night=0){
 const [a,b,y,k]=(count>5?crowded:lanes)[i]
 const speed=19+i%4*2,walking=(b-a)/speed+1.1,period=walking+3.5+i%3
 const u=t+i*5.91+1,phase=u%period,way=(Math.floor(u/period)+i)%2?-1:1
 const f=clamp(phase/walking),dist=f<.14?f*f/.28:f>.86?.86-(1-f)**2/.28:f-.07
 const offset=(b-a)*dist/.86
 const x=way>0?a+offset:b-offset
 const walk=smooth(f/.14)*smooth((1-f)/.14)
 const graze=smooth((phase-walking)/.85)*smooth((period-phase)/.8)
 const turn=smooth((phase-period+.27)/.27)+smooth((.27-phase)/.27)
 return {i,x,y:y+sin(x*.032+i)*2.8,k,dir:way*(1-turn*.35),walk,
  graze:graze*(.96+.035*cos(t*5+i)),stride:offset*.275+i,night}
}
// Smooth bends, then resample by arc length for constant road speed.
function road(points){
 const samples=[{x:points[0][0],y:points[0][1],d:0}]
 let len=0
 for(let j=0;j<points.length-1;j++){
  const a=points[j-1]||points[j],b=points[j],c=points[j+1],d=points[j+2]||c
  for(let i=1;i<=28;i++){
   const q=i/28
   const [x,y]=[0,1].map(k=>.5*(2*b[k]+(c[k]-a[k])*q+(2*a[k]-5*b[k]+4*c[k]-d[k])*q*q+(3*(b[k]-c[k])+d[k]-a[k])*q*q*q))
   const last=samples.at(-1)
   len+=hypot(x-last.x,y-last.y);samples.push({x,y,d:len})
  }
 }
 function point(f){
  const d=clamp(f)*len
  let i=1
  while(i<samples.length-1&&samples[i].d<d)i++
  const a=samples[i-1],b=samples[i],u=(d-a.d)/(b.d-a.d||1)
  return {x:a.x+u*(b.x-a.x),y:a.y+u*(b.y-a.y),dx:b.x-a.x,dy:b.y-a.y}
 }
 return {point,len,points:samples}
}
const inbound=[[535,1040],[641,889],[749,801],[818,738],[811,646],[794,593]]
const barn=[[794,593],[681,551],[598,519]]
const plant=[[794,593],[912,551],[1057,526],[1117,501]]
const depot=[[794,593],[809,672],[836,757],[959,766],[1116,743],[1174,730]]
const town=[[794,593],[877,557],[1144,513],[1344,461],[1316,382],[1375,325]]
const join=(a,b)=>a.concat(b.slice(1)),rev=a=>a.slice().reverse()
const routes={
 feed:road(join(inbound,barn)),
 raw:road(join(inbound,plant)),
 milk:road(join(rev(barn),plant)),
 boxes:road(join(rev(plant),depot)),
 order:road(join(rev(depot),town)),
 sale:road([[1174,730],[1020,770],[845,775],[716,825],[625,920],[542,1040]]),
 empty:road([[542,1040],[625,920],[716,825],[845,775],[1020,770],[1174,730]])
}
const jobs=[]
let time=0,angle=.7,parked=0,last=0,follow=false
function dispatch(type,title){
 if(!routes[type])return
 const route=routes[type]
 const prior=jobs.at(-1)
 const start=prior?max(time,prior.start+1.35):time
 const job={route,type,title,duration:route.len/155+.7,dir:type==='order'||type==='sale'?-1:1,
 start,travel:type==='raw'?'milk':type}
 jobs.push(job)
 if(jobs.length>7)jobs.shift()
 follow=true
}
function reset(){jobs.length=0;follow=false;parked=time}
function release(){follow=false}
function tick(ms,climate,freeze=false){
 const dt=last?min(.1,(ms-last)*.001):0
 last=ms
 if(freeze)return
 time+=dt;angle=(angle+dt*climate.wind*.87)%TAU
 for(let i=jobs.length-1;i>=0;i--)if(time-jobs[i].start>jobs[i].duration){
  jobs.splice(i,1);parked=time
 }
}
function placement(job){
 const f=clamp((time-job.start)/job.duration)
 const p=job.route.point(f<.1?f*f/.18:f>.9?1-(1-f)**2/.18:(f-.05)/.9)
 if(abs(p.dx)>.39*abs(p.dy))job.dir=p.dx<0?-1:1
 return {...p,f}
}
function focus(){const active=follow&&jobs.findLast(j=>j.start<=time);return active?placement(active):null}
function convoy(g,t,c,still){
 const draw=(job,active)=>{
  const {x,y,f,dx,dy}=placement(job),dir=job.dir
  const k=.44+y/1560,turn=abs(dx)/hypot(dx,dy)
  const speed=clamp(min(f,1-f)*10)
  g.save()
  if(active){
   g.beginPath()
   for(const p of job.route.points)g.lineTo(p.x,p.y)
   g.strokeStyle='#fffbe1cc';g.setLineDash([6,12]);g.lineDashOffset=-t*33;g.lineWidth=4;g.stroke()
   g.setLineDash([])
   g.globalAlpha=clamp(min(f,1-f)*18)
  }
  if(c.night>.2){
   const light=g.createRadialGradient(x+dir*49*k,y,0,x+dir*49*k,y,87*k)
   light.addColorStop(0,'#fff4acde');light.addColorStop(1,'#ffde7e00')
   g.beginPath();g.moveTo(x+dir*36*k,y-14*k);g.lineTo(x+dir*136*k,y-34*k);g.lineTo(x+dir*136*k,y+28*k);g.fillStyle=light;g.fill()
  }
  for(let j=0;j<7&&speed>0;j++){
   const u=(t*1.7+j/7)%1
   g.beginPath();g.ellipse(x-dir*(44+u*32)*k,y-(u*19+sin(j)*4)*k,3+8*u,3+5*u,0,0,TAU)
   g.fillStyle='rgba(255,235,199,'+((1-u)*.42*speed)+')';g.fill()
  }
  g.save();g.translate(x,y);g.scale(.69+.31*turn,1);g.rotate(.19*dy*dir/hypot(dx,dy))
  PastureArt.truck(g,0,0,k,dir,job.travel,f*job.route.len/9,speed)
  g.restore()
  if(active){
   g.font='bold 15px system-ui';g.textAlign='center';g.textBaseline='middle'
   const w=g.measureText(job.title).width+23,top=y-80*k
   g.beginPath();g.roundRect(x-w/2,top-14,w,28,14);g.fillStyle='#173c31ea';g.fill()
   g.fillStyle='#fffef3';g.fillText(job.title,x,top)
  }
  g.restore()
 }
 if(jobs.length)jobs.forEach(j=>{if(j.start<=time)draw(j,true)})
 else{
  // The empty van shuttles to the warehouse and waits at the ramp.
  const m=still?6:(t-parked+1.4)%23,back=m>12
  draw({route:back?routes.sale:routes.empty,dir:back?-1:1,start:t-(back?m-12:m),duration:5.8,travel:'empty'},false)
 }
}
function river(g,t,c){
 const sections=[
  [[166,107,7],[191,119,18],[227,136,23],[239,159,16],[218,190,33],[194,217,37],[178,248,32],[142,283,53]],
  [[118,342,17],[114,373,45],[102,400,68],[114,423,45],[124,448,31],[72,483,44],[26,507,26],[25,542,30],[69,571,20],[25,628,22],[10,672,10]]
 ]
 g.save();g.lineCap='round'
 const exposed=(x,y)=>!(x<104&&y>419&&y<447||x<70&&y>544&&y<597)
 for(const [part,knots] of sections.entries()){
  // Broken ribbons of foam drift around boulders and underneath the bridge.
  const flow=(p,side)=>{
   const v=clamp(p)*(knots.length-1),i=min(knots.length-2,Math.floor(v))
   const [mid,y,w]=knots[i].map((n,j)=>n+(knots[i+1][j]-n)*(v-i))
   return [mid+w*side+3*sin(y*.16-t*2),y]
  }
  for(let j=0;j<26;j++){
   const f=(j*.576+t*(part?.095:.139)*(1+c.rain*.22))%1
   const side=sin(j*5.21+t*.36)*.7,fade=sin(PI*f)
   g.beginPath()
   let start=true
   for(let n=0;n<10;n++){
    const p=f-n*.0065
    if(p<0)break
    const [x,y]=flow(p,side+sin(j+n*.48)*.07)
    if(!exposed(x,y)){start=true;continue}
    if(start)g.moveTo(x,y)
    else g.lineTo(x,y)
    start=false
   }
   g.strokeStyle='rgba(38,210,241,'+(.29*fade)+')';g.lineWidth=4.5;g.stroke()
   g.strokeStyle='rgba(225,255,255,'+(.65*fade)+')';g.lineWidth=.92;g.stroke()
  }
  for(let j=0;j<3;j++){
   const f=(j*.451+t*(part?.075:.113))%1
   const [x,y]=flow(f,cos(j+t*.43)*.52)
   if(!exposed(x,y))continue
   g.save();g.translate(x,y);g.rotate(j+t*1.35);g.globalAlpha=sin(PI*f)
   g.beginPath();g.ellipse(0,0,5,2.6,0,0,TAU);g.fillStyle=j===0?'#e7ba47':'#a7ce49';g.fill()
   g.beginPath();g.moveTo(-5,0);g.lineTo(3,0);g.lineWidth=.9;g.strokeStyle='#757c31';g.stroke()
   g.restore()
  }
  const count=part?160:115
  for(let j=0;j<count;j++){
   const prog=(j*.61803+t*(.11+.015*(j%6))*(part?.68:1)*(1+.3*c.rain))%1
   const q=prog*(knots.length-1),l=Math.floor(q),u=q-l
   const [mid,y,w]=knots[l].map((v,i)=>v+(knots[l+1][i]-v)*u)
   const x=mid+sin(j*71.7+sin(t*1.2+j)*.21)*w*.93
   if(!exposed(x,y))continue
   const a=sin(PI*prog)*(.55+.45*sin(j+t*3.1)),r=(j%6)*1.4+2
   g.beginPath();g.moveTo(x-r,y-1);g.quadraticCurveTo(x-2,y+1.8,x+r,y-.6)
   g.lineWidth=j%5===0?2:1.05;g.strokeStyle='rgba(213,255,255,'+(.75*a)+')';g.stroke()
   if(a>.81&&j%4===1){
    g.beginPath();g.moveTo(x,y-4);g.lineTo(x,y+4);g.strokeStyle='white';g.stroke()
   }
  }
 }
 for(const [x,y,r] of [[171,111,15],[238,186,20],[114,355,27],[80,513,12],[52,571,22],[58,434,20]]){
  for(let i=0;i<3;i++){
   const u=(t*.57+i/3)%1
   g.strokeStyle='rgba(208,255,255,'+(.76*(1-u))+')';g.lineWidth=1.2
   g.beginPath();g.ellipse(x,y+u*4,r*(.63+u),r*(.12+.26*u),0,.28,PI-.6);g.stroke()
  }
 }
 for(let i=0;i<20;i++){
  const x=160+i*1.03,y=94+((t*1.9+i*.36)%1)*16
  g.strokeStyle='#d2f9ff9a';g.beginPath();g.moveTo(x,y);g.lineTo(x+1,y+4);g.stroke()
 }
 g.restore()
}

function glow(g,x,y,r,inner,outer){
 const fill=g.createRadialGradient(x,y,0,x,y,r)
 fill.addColorStop(0,inner);fill.addColorStop(1,outer)
 g.fillStyle=fill;g.fillRect(x-r,y-r,r*2,r*2)
}
function weather(g,t,c){
 const sky=g.createLinearGradient(0,0,320,992)
 const dusk=clamp(1-abs(c.hour-18)/2.3),dawn=clamp((10.5-c.hour)/2.5)
 sky.addColorStop(0,'rgba(255,182,80,'+(.32*dusk+.15*dawn)+')')
 sky.addColorStop(1,'rgba(160,58,84,'+(.23*dusk)+')')
 g.fillStyle=sky;g.fillRect(0,0,1585,992)
 if(c.clouds||c.rain){
  g.fillStyle='rgba(29,57,97,'+(.1*c.clouds+.17*c.rain)+')';g.fillRect(0,0,1585,992)
  for(let i=0;i<4;i++)glow(g,(i*579+t*19)%2600-420,200+i*216,436,'#192b4a34','#1d3b6200')
 }
 if(c.night){
  const sky=g.createLinearGradient(0,0,0,992)
  sky.addColorStop(0,'rgba(13,22,72,'+c.night*.75+')')
  sky.addColorStop(1,'rgba(10,32,76,'+c.night*.61+')')
  g.fillStyle=sky;g.fillRect(0,0,1585,992)
 }
 const lights=max(c.night,dusk*.52,c.rain*.38)
 if(lights>0){
  g.save();g.globalAlpha=lights;g.globalCompositeOperation='lighter'
  for(const [x,y,r] of [[477,420,57],[664,397,66],[582,440,70],[1052,438,58],[1176,426,56],[1244,577,65],[1296,245,64],[1472,251,66],[1390,272,75],[984,431,67],[1081,53,19],[718,129,23],[389,460,28],[350,452,26],[482,220,27],[1092,634,42],[1364,672,46]]){
   glow(g,x,y,r,'#ff9a3275','#fe701100')
   glow(g,x,y,r*.24,'#ffcc5167','#ffb22900')
  }
  for(const [x,y,w,h] of [[945,405,79,53],[1312,245,49,35],[1419,245,44,35],[343,433,19,35],[380,446,19,32],[1349,641,42,57],[1070,602,70,42]]){
   const columns=w>50?4:w>24?3:2
   g.fillStyle='#ffa62d8a'
   for(let i=0;i<columns;i++)for(let j=0;j<3;j++){
    g.fillRect(x+i*w/columns+2,y+j*h/3+2,w/columns-4,h/3-4)
   }
  }
  for(const [x,y,r] of [[583,517,99],[1112,491,97],[1236,717,110],[1380,317,76]])glow(g,x,y,r,'#ffb34144','#ffb34100')
  g.restore()
 }
 if(c.rain){
  g.strokeStyle='#e3f6ff94';g.lineWidth=1.05;g.beginPath()
  for(let i=0;i<800*c.rain;i++){
   const u=(i*.61731+t*(.59+i%3*.065))%1
   const x=(i*357.774+1810-u*230)%1810,y=u*1020-24
   g.moveTo(x,y);g.lineTo(x-4,y+18)
  }
  g.stroke()
  for(let i=0;i<42*c.rain;i++){
   const u=(i*.135+t*2.2)%1
   g.beginPath();g.ellipse(((i*711)%1585),500+i*91.245%489,u*7,u*2.5,0,0,TAU)
   g.strokeStyle='rgba(220,249,255,'+.75*(1-u)+')';g.stroke()
  }
 }else{
  for(let i=0;i<56;i++){
   const x=30+i*353%1520+sin(t*.65+i*77)*33,y=102+i*147%843+cos(t*.66+i)*22
   const pulse=.5+.46*sin(t*1.6+i*1.384)
   if(c.night)glow(g,x,y,8*pulse+2,'#ffff85c9','#ffda1700')
   g.fillStyle='rgba(255,249,192,'+pulse+')';g.beginPath();g.arc(x,y,1.53,0,TAU);g.fill()
  }
  if(c.night<.6)for(let i=0;i<6;i++){
   const x=[337,657,936,1497,272,1174][i]+sin(t*.48+i*6)*53+sin(t*1.7)*14
   const y=[647,709,630,387,187,263][i]+sin(t*1.19+i*8)*21+cos(t*2)*9
   g.save();g.translate(x,y);g.rotate(cos(t*.95)*.79)
   for(const d of [-1,1]){
    g.fillStyle=i%3===0?'#ffd344':i%3===1?'#ffae52':'#fff9ef'
    const k=.5+abs(sin(t*11+i*2))*4.8
    g.beginPath();g.ellipse(k*d,0,k,6,d*.78,0,TAU);g.fill()
    g.strokeStyle='#71310780';g.lineWidth=.8;g.stroke()
   }
   g.restore()
  }
 }
}
function draw(g,s,nodes,ms,still=false) {
 const c=Dairy.climate(s)
 tick(ms,c,still)
 const t=time
 if(g.canvas?.width>0&&g.getTransform){const m=g.getTransform();if(m.e<g.canvas.width&&m.e+m.a*265>0)river(g,t,c)}
 else river(g,t,c)
 PastureArt.mill(g,730,79,73,angle)
 for(let i=0;i<2;i++)for(let j=0;j<10;j++){
  const f=(t*.26+j*.1+.29*i)%1
  const x=1074+i*39+f*42*c.wind+sin(t*2+f*12)*3
  glow(g,x,209+i*20-f*89,7+f*19,'rgba(255,255,255,'+(s.today.made?.59:.25)*(1-f)+')','#ffffff00')
 }
 const count=Dairy.herd(s)
 const animals=Array.from({length:count},(_,i)=>pose(i,t,count,c.night)).sort((a,b)=>a.y-b.y)
 for(const a of animals){
  const {i,x,y,k,walk,dir,graze,stride}=a
  PastureArt.cow(g,i,x,y,k,t,dir,walk,graze,stride,s.today.cared?.includes(i)&&!s.today.milked)
  const node=nodes[i]
  if(node){
   node.style.left=(x+dir*4*k)/15.85+'%';node.style.top=(y-39*k)/9.92+'%'
   node.style.width=106*k/15.85+'%';node.style.height=82*k/9.92+'%'
   node.style.zIndex=String(round(y))
  }
 }
 convoy(g,t,c,still)
 weather(g,t,c)
}
return {draw,dispatch,reset,focus,release,pose,routes}
})()
