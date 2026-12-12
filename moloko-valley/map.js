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
let w,h,x=0,y=0,z=1,cx=.5,cy=.5,drag,ignore=false,state,active='farm',raf=0,previous=0,animals=[],motion=null
const graphics=typeof ctx.setTransform==='function'
const reduce=()=>state?.reduce||(!state?.animationChoice&&matchMedia('(prefers-reduced-motion: reduce)').matches)
const narrow=()=>innerWidth/innerHeight<1.15
const limit=(v,a,b)=>Math.max(a,Math.min(b,v))
function frame(soft=false){
 const W=innerWidth,H=innerHeight
 const bw=Math.max(W,H*1.585),bh=Math.max(H,Math.min(W/1.598,H*1.105))
 const width=Math.round(bw*z),height=Math.round(bh*z)
 const left=limit(W/2-width*cx,W-width,0),top=limit(H/2-height*cy,H-height,0)
 cx=(W/2-left)/width;cy=(H/2-top)/height
 if(soft&&w&&graphics&&!reduce()){
  motion={from:[w,h,x,y],to:[width,height,left,top],start:performance.now()}
  return
 }
 motion=null
 place(width,height,left,top)
 if(graphics&&reduce())paint(performance.now())
}
function place(width,height,left,top){
 const W=innerWidth
 w=width;h=height;x=left;y=top
 Object.assign(world.style,{width:w+'px',height:h+'px',transform:'translate3d('+x+'px,'+y+'px,0)'})
 cv.style.left=(-x)+'px';cv.style.top=(-y)+'px'
 for(const el of document.querySelectorAll('.site')){
  let [id,_,X,Y,a,b,L]=places.find(p=>p[0]===el.dataset.act)
  let offset=0
  if(id==='orders'&&z===1)offset=Math.min(.247*h,Math.max(L*h/100,Math.min(86,Math.max(58,W*.05))+Math.min(34,Math.max(16,W*.0185))+24-y))-L*h/100
  el.style.setProperty('--tag-y',((L-Y)/b*100+50)+'%')
  el.querySelector('.tag').style.marginTop=offset+'px'
 }
}
function center(id,force=false){
 Landscape.release()
 const dest=places.find(p=>p[0]===id)
 if(!force&&z===1&&!narrow())return
 cx=dest?dest[2]/100:.45;cy=z>1&&dest?dest[3]/100:.49
 if(id==='farm'&&z>1)cy=.47
 frame(true)
}
function adjust(factor,atX=innerWidth/2,atY=innerHeight/2,soft=true){
 Landscape.release()
 const zoom=limit(z*factor,1,2.6)
 if(z===zoom)return
 cx+=(atX-innerWidth/2)*(1-z/zoom)/w
 cy+=(atY-innerHeight/2)*(1-z/zoom)/h
 z=zoom;frame(soft)
}
function reset(){Landscape.release();z=1;cx=narrow()?(places.find(p=>p[0]===active)?.[2]||29)/100:.5;cy=.4;frame(true)}
const pointers=new Map()
let pinch=0
camera.addEventListener('pointerdown',e=>{
 Landscape.release()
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
 Landscape.release()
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
function drive(type,label){
 if(!reduce()){motion=null;Landscape.dispatch(type,label)}
}
function paint(ms){
 if(!state||!graphics)return
 const W=innerWidth,H=innerHeight
 const ratio=Math.min(window.devicePixelRatio||1,2.5,Math.sqrt(6200000/W/H))
 const pw=Math.round(W*ratio),ph=Math.round(H*ratio)
 if(cv.width!==pw||cv.height!==ph){
  cv.width=pw;cv.height=ph;cv.style.width=W+'px';cv.style.height=H+'px'
 }
 if(motion){
  const k=1-(1-limit((ms-motion.start)/360,0,1))**3
  place(...motion.from.map((v,i)=>v+k*(motion.to[i]-v)))
  if(k===1)motion=null
 }else{
  const point=Landscape.focus()
  if(point&&!drag&&!reduce()&&(w>W*1.05||h>H*1.15)){
   const dx=limit(W*.5-w*point.x/1585,W-w,0)
   const dy=limit(H*.55-h*point.y/992,H-h,0)
   const u=x+(dx-x)*.13,v=y+(dy-y)*.13
   cx=(W/2-u)/w;cy=(H/2-v)/h;place(w,h,u,v)
  }
 }
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,pw,ph)
 ctx.setTransform(pw/W*w/1585,0,0,ph/H*h/992,pw/W*x,ph/H*y)
 Landscape.draw(ctx,state,animals,ms,reduce())
}
function draw(ms){
 raf=0
 if(document.hidden||reduce())return
 raf=requestAnimationFrame(draw)
 if(ms-previous<(document.querySelector('#modal').open?85:21))return
 previous=ms;paint(ms)
}
function installTextures(){
 const host=$('#additions')
 if(host.childElementCount||!graphics)return
 const layers=Array.from({length:6},(_,i)=>{
  const node=new Image()
  node.alt='';node.draggable=false;node.decoding='async';node.src=asset('hd'+i)
  return node
 })
 Promise.all(layers.map(img=>img.decode())).then(()=>{
  host.replaceChildren(...layers)
  host.classList.add('ready')
 }).catch(()=>host.classList.remove('ready'))
}
function render(s,next){
 if(state!==s||s.day!==shownDay||s.reduce)Landscape.reset()
 state=s;active=next;shownDay=s.day
 installTextures()
 $('#targets').innerHTML=places.map(([id,name,X,Y,W,H])=>'<button aria-label="'+name+'" data-act="'+id+'" class="site '+(active===id?'on':'')+'" style="left:'+X+'%;top:'+Y+'%;width:'+W+'%;height:'+H+'%"><span class="tag">'+name+(active===id?'<i>!</i>':'')+'</span></button>').join('')+
 '<button class="pasture" data-act="farm" aria-label="Коровы" style="left:8%;top:54%;width:37%;height:27%"></button>'+
 '<button class="pasture" data-act="mill" aria-label="Мельница" style="left:41%;top:1%;width:10%;height:18%"></button>'+
 '<button class="pasture" data-act="field" aria-label="Пшеничное поле" style="left:51%;top:8%;width:24%;height:10%"></button>'+
 Dairy.names.slice(0,Dairy.herd(s)).map((name,i)=>'<button class="animal" aria-label="'+name+'" data-act="cow:'+i+'"><span>'+name+'</span></button>').join('')
 animals=document.querySelectorAll('#targets .animal')
 frame()
 if(graphics&&!raf&&!reduce())raf=requestAnimationFrame(draw)
}
let shownDay=0
document.addEventListener('visibilitychange',()=>{if(graphics&&!raf&&state&&!document.hidden&&!reduce())raf=requestAnimationFrame(draw)})
return {render,center,reset,adjust,burst,drive,reduce,paint}
})()
