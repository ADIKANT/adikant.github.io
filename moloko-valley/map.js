const Valley=(()=>{
'use strict'
const $=q=>document.querySelector(q)
const world=$('#world'),camera=$('#camera'),cv=$('#life'),ctx=cv.getContext('2d')
const places=[
 ['farm','Ферма',30.5,35,29,37,21.8],
 ['factory','Молокозавод',65,37.4,30,27,27.7],
 ['orders','Магазин',88.4,24.5,19,23,16.3],
 ['warehouse','Склад',80.2,65.5,34,24,55.5]
]
let w,h,x=0,y=0,z=1,cx=.5,cy=.5,drag,ignore=false,state,active='farm',panTimer,raf=0,previous=0
const reduce=()=>state?.reduce||matchMedia('(prefers-reduced-motion: reduce)').matches
const narrow=()=>innerWidth/innerHeight<1.15
const limit=(v,a,b)=>Math.max(a,Math.min(b,v))
function frame(soft=false){
 const W=innerWidth,H=innerHeight
 const bw=Math.max(W,Math.min(H*1.38,W*2.9)),bh=Math.max(H,Math.min(W/1.599,H*1.1))
 w=Math.round(bw*z);h=Math.round(bh*z)
 x=limit(W/2-w*cx,W-w,0);y=limit(H/2-h*cy,H-h,0)
 cx=(W/2-x)/w;cy=(H/2-y)/h
 clearTimeout(panTimer)
 world.classList.toggle('smooth',soft&&!reduce())
 if(soft)panTimer=setTimeout(()=>world.classList.remove('smooth'),480)
 Object.assign(world.style,{width:w+'px',height:h+'px',transform:'translate3d('+x+'px,'+y+'px,0)'})
 for(const el of document.querySelectorAll('.site')){
  let [id,_,X,Y,a,b,L]=places.find(p=>p[0]===el.dataset.act)
  let offset=0
  if(id==='orders'&&z===1)offset=Math.min(.247*h,Math.max(L*h/100,Math.min(86,Math.max(58,W*.05))+Math.min(34,Math.max(16,W*.0185))+24-y))-L*h/100
  el.style.setProperty('--tag-y',((L-Y)/b*100+50)+'%')
  el.querySelector('.tag').style.marginTop=offset+'px'
 }
}
function center(id,force=false){
 const dest=places.find(p=>p[0]===id)
 if(!force&&z===1&&!narrow())return
 cx=dest?dest[2]/100:.45;cy=z>1&&dest?dest[3]/100:.49
 if(id==='farm'&&z>1)cy=.47
 frame(true)
}
function adjust(factor,atX=innerWidth/2,atY=innerHeight/2,soft=true){
 const zoom=limit(z*factor,1,2.25)
 if(z===zoom)return
 cx+=(atX-innerWidth/2)*(1-z/zoom)/w
 cy+=(atY-innerHeight/2)*(1-z/zoom)/h
 z=zoom;frame(soft)
}
function reset(){z=1;cx=narrow()?(places.find(p=>p[0]===active)?.[2]||31)/100:.5;cy=.48;frame(true)}
const pointers=new Map()
let pinch=0
camera.addEventListener('pointerdown',e=>{
 if(e.button!==0)return
 pointers.set(e.pointerId,[e.clientX,e.clientY])
 if(pointers.size===2){
  const [p,q]=Array.from(pointers.values())
  pinch=Math.hypot(p[0]-q[0],p[1]-q[1]);ignore=true;drag=null
  return
 }
 ignore=false
 drag={a:e.clientX,b:e.clientY,cx,cy,id:e.pointerId}
})
camera.addEventListener('pointermove',e=>{
 if(!pointers.has(e.pointerId))return
 pointers.set(e.pointerId,[e.clientX,e.clientY])
 if(pointers.size===2){
  const [p,q]=Array.from(pointers.values()),dist=Math.hypot(p[0]-q[0],p[1]-q[1])
  if(pinch>0)adjust(dist/pinch,(p[0]+q[0])/2,(p[1]+q[1])/2,false)
  pinch=dist;return
 }
 if(!drag||drag.id!==e.pointerId)return
 const a=e.clientX-drag.a,b=e.clientY-drag.b
 if(!ignore&&Math.hypot(a,b)<6)return
 camera.classList.add('dragging');ignore=true
 camera.setPointerCapture(e.pointerId)
 cx=drag.cx-a/w;cy=drag.cy-b/h;frame()
})
function release(e){
 if(!pointers.has(e.pointerId))return
 pointers.delete(e.pointerId)
 if(!pointers.size){drag=null;pinch=0;camera.classList.remove('dragging')}
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release)
camera.addEventListener('click',e=>{if(ignore&&e.detail){e.preventDefault();e.stopPropagation();ignore=false}},true)
camera.addEventListener('wheel',e=>{
 e.preventDefault()
 if(narrow()&&Math.abs(e.deltaX)>Math.abs(e.deltaY)&&!e.ctrlKey){cx+=e.deltaX/w;frame();return}
 adjust(Math.exp(-limit(e.deltaY,-70,70)*.0028),e.clientX,e.clientY,false)
},{passive:false})
window.addEventListener('resize',()=>{frame();if(z===1&&narrow())center(active,true)})
function burst(id,label,pic){
 const p=places.find(l=>l[0]===id)||places[0]
 const el=document.createElement('div');el.className='burst'
 el.style.left=p[2]+'%';el.style.top=(p[3]+12)+'%'
 const img=new Image();img.src=asset(pic)
 el.append(img,document.createTextNode(label));$('#freight').append(el)
 setTimeout(()=>el.remove(),1850)
}
function drive(arrive){
 if(reduce())return
 const layer=document.createElement('div')
 const path=arrive?'M 583 1016 Q 640 877 778 789 Q 865 731 1015 737 L 1083 725':'M 1094 734 C 904 742 817 805 815 717 Q 769 575 888 560 C 982 526 1297 527 1352 455 Q 1365 430 1327 392 Q 1301 361 1398 314'
 layer.innerHTML='<svg class="route" viewBox="0 0 1586 992" preserveAspectRatio="none"><path stroke="#fff9df" filter="drop-shadow(0 1px 2px #70522180)" stroke-linecap="round" stroke-dasharray="10 14" stroke-width="6" fill="none" d="'+path+'"/></svg><img class="van" alt="" src="'+asset('van')+'">'
 $('#freight').append(layer)
 const road=layer.querySelector('path'),len=road.getTotalLength(),truck=layer.querySelector('.van'),start=performance.now()
 function tick(now){
  const t=Math.min(1,(now-start)/(arrive?1700:3250)),p=road.getPointAtLength(len*(t*t*(3-2*t)))
  const r=road.getPointAtLength(Math.max(0,len*(t*t*(3-2*t))-2))
  truck.style.left=p.x/15.86+'%';truck.style.top=p.y/9.92+'%'
  const s=.64+p.y/1650
  truck.style.transform='translate(-50%,-88%) scale('+(arrive||p.x-r.x>0?-s:s)+','+s+') rotate('+Math.sin(t*110)*1.6+'deg)'
  layer.style.opacity=Math.min(1,(1-t)*10,t*10)
  if(t<1)requestAnimationFrame(tick)
  else layer.remove()
 }
 tick(start)
}
const specks=Array.from({length:48},(_,i)=>[(i*701.13)%1586,(i*379.31)%992,i*3.98])
const water=[[206,182],[105,379],[188,255],[82,429],[46,487],[169,125],[48,578],[129,400],[229,220],[76,535],[170,267],[122,188]]
function draw(ms){
 raf=0
 if(reduce()||document.hidden){ctx.clearRect(0,0,1586,992);return}
 raf=requestAnimationFrame(draw)
 if(ms-previous<32)return
 previous=ms
 const t=ms/1000
 ctx.clearRect(0,0,1586,992)
 for(const [x,y,f] of specks){
  ctx.fillStyle='rgba(255,252,185,'+(.28+.25*Math.sin(t*1.68+f))+')'
  ctx.beginPath();ctx.arc(x+Math.sin(f+t*.6)*34,y+Math.cos(f+t*.77)*25,1.7,0,Math.PI*2);ctx.fill()
 }
 water.forEach(([x,y],i)=>{
  const a=Math.max(0,Math.sin(2.7*t+i*1.37))**6
  ctx.fillStyle='rgba(255,255,255,'+a*.93+')'
  const u=x+Math.sin(t+i)*18,v=y+Math.cos(t+i)*12
  ctx.beginPath();ctx.moveTo(u-11*a,v);ctx.lineTo(u-1,v-1);ctx.lineTo(u,v-8*a);ctx.lineTo(u+1,v-1);ctx.lineTo(u+11*a,v);ctx.lineTo(u+1,v+1);ctx.lineTo(u,v+8*a);ctx.lineTo(u-1,v+1);ctx.fill()
 })
 for(let j=0;j<2;j++){
  for(let i=0;i<8;i++){
   const a=(i/8+t/(4+j)+j*.28)%1
   const xx=1076+j*38+a*39+Math.sin(a*9+t)*5,yy=209+j*18-a*83
   const r=6+a*18
   const g=ctx.createRadialGradient(xx,yy,0,xx,yy,r)
   g.addColorStop(0,'rgba(255,255,255,'+((state?.today.made?.68:.38)*(1-a))+')');g.addColorStop(1,'rgba(255,255,255,0)')
   ctx.fillStyle=g;ctx.fillRect(xx-r,yy-r,2*r,2*r)
  }
 }
 for(let i=0;i<4;i++){
  const bx=[365,696,932,1487][i]+Math.sin(t*.63+i*6)*57+Math.sin(t*2)*11
  const by=[648,714,645,387][i]+Math.sin(t*1.19+i*8)*24+Math.cos(t*3)*7
  ctx.save();ctx.translate(bx,by);ctx.rotate(Math.cos(t)*.68)
  for(const d of [-1,1]){
   ctx.fillStyle=i%2?'#ffe543':'#fff9ef'
   const k=1+Math.abs(Math.sin(t*12+i*2))*4
   ctx.beginPath();ctx.ellipse(k*d,0,k,6,d*.78,0,Math.PI*2);ctx.fill()
  }
  ctx.restore()
 }
 if(Dairy.event(state).rain){
  ctx.strokeStyle='#d5effca8';ctx.lineWidth=1.35;ctx.beginPath()
  for(let i=0;i<280;i++){
   const x=((i*1747+1586-(ms*.14)%1586)%1586),y=(i*181+ms*.68)%992
   ctx.moveTo(x,y);ctx.lineTo(x-4,y+18)
  }
  ctx.stroke()
 }
}
function render(s,next){
 state=s;active=next
 $('#targets').innerHTML=places.map(([id,name,X,Y,W,H])=>'<button aria-label="'+name+'" data-act="'+id+'" class="site '+(active===id?'on':'')+'" style="left:'+X+'%;top:'+Y+'%;width:'+W+'%;height:'+H+'%"><span class="tag">'+name+(active===id?'<i>!</i>':'')+'</span></button>').join('')+'<button class="pasture" data-act="farm" aria-label="Коровы" style="left:8%;top:54%;width:37%;height:27%"></button><button class="pasture" data-act="field" aria-label="Пшеничное поле" style="left:43%;top:9%;width:20%;height:10%"></button>'
 const positions=[[23,71,5.1],[39,75,5.5],[29,62,5],[12,74,5.7],[27,81,5.9],[40.8,68.3,5.2],[18,59.5,4.9]]
 const herd=[[24.8,59.1,6.5],[14.9,64.3,6.9],[34.4,62.7,7.1],[29.8,72.3,7.4],[18.6,74.8,8.6],...positions.map(([x,y,w])=>[x,y-w*.55,w])]
 $('#targets').innerHTML+=herd.slice(0,Dairy.herd(s)).map(([x,y,w],i)=>'<button class="animal" aria-label="'+Dairy.names[i]+'" data-act="cow:'+i+'" style="left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+w*1.25+'%"><span>'+Dairy.names[i]+'</span></button>').join('')
 $('#additions').innerHTML=positions.slice(0,s.up.herd).map(([x,y,w],i)=>'<img src="'+asset('cow'+(i%2+1))+'" alt="" style="width:'+w+'%;left:'+x+'%;top:'+y+'%">').join('')
 $('#sunset').className=Dairy.event(s).rain?'wet':s.today.minutes>=490?'dusk':''
 cv.width=1586;cv.height=992
 if(!raf&&!reduce())raf=requestAnimationFrame(draw)
 frame()
}
document.addEventListener('visibilitychange',()=>{if(!raf&&state&&!document.hidden)raf=requestAnimationFrame(draw)})
return {render,center,reset,adjust,burst,drive,reduce}
})()
