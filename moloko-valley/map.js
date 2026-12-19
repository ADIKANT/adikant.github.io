// The camera and both canvases share one transform. DOM targets remain native
// buttons, with labels and animal names that stay legible at every zoom.
const Valley=(()=>{
'use strict'
const $=q=>document.querySelector(q),world=$('#world'),camera=$('#camera')
const cv=$('#life'),ctx=cv.getContext('2d'),targets=$('#targets'),modal=$('#modal')
const graphics=!!ctx&&typeof ctx.setTransform==='function'
const media=matchMedia('(prefers-reduced-motion: reduce)')
const reduce=()=>!!(state?.reduce||(!state?.animationChoice&&media.matches))
const narrow=()=>innerWidth/innerHeight<1.15
const limit=(v,a,b)=>Math.max(a,Math.min(b,v))
const MW=1585,MH=992
const pct=(x,d)=>Math.round(100000*x/d)/1000
const esc=s=>String(s).replaceAll('\u0451','е').replaceAll('\u0401','Е').replace(/[<>&"']/g,k=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[k]))
const legacy=[
 ['farm','Ферма',30.5,35,29,37,21.8],
 ['factory','Молокозавод',65,37.4,30,27,27.7],
 ['orders','Магазин',88.4,24.5,19,23,16.3],
 ['warehouse','Склад',80.2,65.5,34,24,55.5]
]
function sites(s){
 if(!s.buildings||typeof Terrain==='undefined')return legacy
 const b=s.buildings
 const stage=id=>Terrain.stage(s,id)
 function lot(id,name){
  const u=stage(id),q=s.building
  const building=q?.id===id
  const p=building?Terrain.stage({...s,buildings:{...b,[id]:q.to}},id):u
  const x=p.x,y=p.y-p.h/2,w=p.w,h=p.h
  const trigger=!building&&!p.key?'build':p.a
  return [p.a,building?'Стройка':name,pct(x,MW),pct(y,MH),pct(w,MW),pct(h,MH),pct(p.y-h-15,MH),trigger,id,u.level]
 }
 const p=[
  lot('barn','Ферма'),lot('works',b.works?'Молокозавод':'Кооператив'),
  ['orders','Магазин',88.4,23.1,18,21,12.4],lot('cold',b.cold?'Холодильник':'Склад'),
  ['mill','Мельница',45.3,10.2,10.3,17.4,18.2,'mill','mill',b.mill],
  ['field','Поле',61.3,12.2,21.2,10.3,16.8,'field','field',b.field]
 ]
 for(const id of ['garage','lab']){
  const open=s.total?.ship>=(Dairy.buildings?.[id]?.unlock?.[0]??(id==='garage'?3:5))
  if(b[id]||s.building?.id===id||shownPlot===id||(open&&(id!=='lab'||b.works)))p.push(lot(id,id==='garage'?'Автопарк':'Лаборатория'))
 }
 return p
}
let w=0,h=0,x=0,y=0,z=1,cx=.5,cy=.5,drag,ignore=false,state,active='farm',raf=0,previous=0
let blockers=[],labelCache=null,animals=[],sitesOnScreen=[],places=legacy,motion=null,markup='',view=null,terrainFrame=0
let quality=1,slow=0,busy=false,following=null,knownJobs=new Set(),shownPlot=null
let arrival=null,deadline=null,overview=false,safeArea=null,compact=false,lightFrames=0
function usable(){
 if(safeArea)return safeArea
 const rect=q=>$(q)?.getBoundingClientRect?.()||{}
 const hd=rect('#hud header'),ft=rect('#hud footer'),rail=rect('#hud .rail')
 const w=Math.min(innerWidth,window.visualViewport?.width||innerWidth)
 const h=Math.min(innerHeight,window.visualViewport?.height||innerHeight)
 return safeArea=MapLabels.viewport(w,h,hd.bottom||0,ft.top||h,rail,hd.left>34?hd.left:10,w-hd.right>34?w-hd.right:10)
}
function reveal(){
 if(!arrival)return
 arrival=null
 if(deadline!==null){clearTimeout(deadline);deadline=null}
 camera.classList.remove('arriving')
}
function progress(){
 if(!arrival)return
 const base=$('#valley')
 const small=base?.complete&&base.naturalWidth&&base.dataset.season===String(Dairy.climate(state).season)
 const fraction=Terrain.progress(small&&arrival.length>1?arrival.slice(1):arrival)
 if(fraction===1)reveal()
 else $('#journeyBar').style.width=Math.round(fraction*100)+'%'
}
function approach(s){
 reveal()
 const first=Terrain.warm(s,true)
 if(Terrain.progress(first)===1)return
 const cover=$('#welcome .vista img'),scene=$('#journeyArt')
 if(cover?.currentSrc&&scene.src!==cover.currentSrc)scene.src=cover.currentSrc
 arrival=first
 camera.classList.add('arriving')
 progress()
 // A stalled remote image cannot freeze a farm. The fallback meadow and
 // every menu remain available while missing layers continue downloading.
 deadline=setTimeout(reveal,1600)
}
window.addEventListener('online',()=>{if(state&&graphics&&typeof Terrain!=='undefined')Terrain.reconnect()})
const lookup=id=>places.find(p=>p[0]===id||p[8]===id)
function siteMarkup([id,name,X,Y,W,H,L,action=id,lot='',level=0]){
 const muted=id==='mill'||id==='field',empty=action==='build'&&id!=='farm'
 const on=active===id||!!lot&&active===lot
 const css=['site',on?'on':'',muted?'rural':'',empty?'vacant':'',lot&&state.building?.id===lot?'building':''].join(' ')
 const tagY=empty?50:((L-Y)*100/H+50)
 const display=id==='orders'&&state.breakfastDisplay
 const title=display?name+'. На витрине '+Dairy.products[display.p].name:empty?'Построить '+name:id==='farm'?'Ферма на карте':name
 const pic=display?'p'+display.p:{farm:'cow',mill:'mill',field:'hay',factory:'plant',warehouse:'case',orders:'market',lab:'lab',garage:'truck'}[id]||'tools'
 const text=empty?'<b>+</b><span>'+name+'</span>':'<img class="pin-image" alt="" src="'+asset(pic)+'"><span class="pin-title">'+name+'</span>'+(muted&&!level?'<em aria-hidden="true">+</em>':'')
 const rank=level>1&&!empty?'<span aria-hidden="true" class="levels">'+'<b></b>'.repeat(level)+'</span>':''
 const point=on&&!empty?'<i aria-hidden="true">!</i>':''
 return '<button aria-label="'+esc(title)+'" data-act="'+action+'" data-landmark="'+id+'" data-building="'+lot+'" class="'+css+'" style="left:'+X+'%;top:'+Y+'%;width:'+W+'%;height:'+H+'%;--tag-y:'+tagY+'%"><span class="leader" aria-hidden="true"></span><span class="tag">'+text+rank+point+'</span></button>'
}
function controls(s){
 const cows=s.cows||Dairy.names.slice(0,Dairy.herd(s)).map((name,id)=>({name,id}))
 let html=places.map(siteMarkup).join('')+
  '<button class="pasture" data-act="farm" aria-label="Коровы" style="left:8%;top:54%;width:37%;height:27%"></button>'
 if(!s.buildings)html+='<button class="pasture" data-act="mill" aria-label="Мельница" style="left:41%;top:1%;width:10%;height:18%"></button>'+
  '<button class="pasture" data-act="field" aria-label="Пшеничное поле" style="left:51%;top:8%;width:24%;height:10%"></button>'
 html+=cows.map(({id,name})=>'<button class="animal" aria-label="'+esc(name)+'" data-act="cow:'+id+'"><span>'+esc(name)+'</span></button>').join('')
 if(markup===html)return
 markup=html;targets.innerHTML=html;labelCache=null
 animals=document.querySelectorAll('#targets .animal')
 sitesOnScreen=Array.from(document.querySelectorAll('#targets .site'),el=>({
  data:lookup(el.dataset.landmark),el,tag:el.querySelector('.tag'),leader:el.querySelector('.leader')
 }))
 for(const el of animals)el.classList.toggle('following',el.dataset.act==='cow:'+following)
}
function labelMetrics(){
 const rect=q=>$(q)?.getBoundingClientRect?.()||{}
 const header=rect('#hud header'),footer=rect('#hud footer')
 const frame={width:innerWidth,height:innerHeight,insetL:header.left>34?header.left:0,insetR:innerWidth-header.right>34?innerWidth-header.right:0,top:header.bottom||0,bottom:footer.top||innerHeight,
  blocks:[rect('#hud .rail'),rect('#enroute')].filter(r=>r.width&&r.height)}
 const items=sitesOnScreen.filter(v=>v.data&&v.tag).map(({data,el,tag})=>{
  const [id,,X,Y,,,L]=data
  return {id,X,Y,L,W:tag.offsetWidth,H:tag.offsetHeight,active:+el.classList.contains('on'),
   empty:+el.classList.contains('vacant'),rural:+el.classList.contains('rural')}
 })
 return {frame,items}
}
function layoutTags(){
 if(!sitesOnScreen.length)return
 if(!labelCache)labelCache=labelMetrics()
 const {items,frame:f}=labelCache
 const positions=MapLabels.arrange(items,f,{w,h,x,y,compact})
 blockers=[...f.blocks,{left:0,right:f.width,top:0,bottom:f.top+6},{left:0,right:f.width,top:f.bottom-6,bottom:f.height}]
 for(const v of Object.values(positions))if(v.box)blockers.push(v.box)
 for(const {tag,data,el,leader} of sitesOnScreen){
  const p=data&&positions[data[0]]
  if(!p)continue
  el.classList.toggle('tag-below',!!p.below)
  el.classList.toggle('with-line',!!p.length)
  if(leader&&(p.length||compact)){
   leader.style.width=(p.length>25?p.length-17:0)+'px'
   leader.style.transform='rotate('+(p.angle||0)+'rad)'
  }
  tag.style.marginLeft=p.dx+'px'
  tag.style.marginTop=p.dy+'px'
  tag.style.setProperty('--tip-x',p.pin+'px')
  el.classList.toggle('outside',p.hidden)
 }
}
function frame(soft=false){
 const f=usable()
 z=overview?f.fit:limit(z,f.fit,3.5)
 const width=Math.round(f.base*z),height=Math.round(width*MH/MW)
 const p=MapLabels.bounds(f,width,height,overview?.5:cx,overview?.47:cy)
 const left=p.x,top=p.y
 cx=(f.x-left)/width;cy=(f.y-top)/height
 const next=width<850
 if(next!==compact){compact=next;targets.classList.toggle('compact',compact);labelCache=null}
 const fit=$('[data-act="whole"]')
 fit?.setAttribute?.('aria-pressed',String(overview));fit?.setAttribute?.('aria-label',overview?'Ближе к ферме':'Вся долина')
 if(soft&&w&&graphics&&!reduce()&&Math.abs(w-width)+Math.abs(h-height)+Math.abs(x-left)+Math.abs(y-top)>.3){
  motion={from:[w,h,x,y],to:[width,height,left,top],start:performance.now()}
  return
 }
 motion=null
 place(width,height,left,top)
 if(graphics&&reduce())paint(performance.now())
}
function place(width,height,left,top){
 w=width;h=height;x=left;y=top
 Object.assign(world.style,{width:w+'px',height:h+'px',transform:'translate3d('+x+'px,'+y+'px,0)'})
 cv.style.left=(-x)+'px';cv.style.top=(-y)+'px'
 layoutTags()
}
function detach(){
 Landscape.release()
 if(following===null)return
 following=null
 for(const el of animals)el.classList.remove('following')
}
// At phone scale the first cow used to vanish behind the left edge on
// her way to drink. Frame the entire walk between the trough and the gate
// in the measured space between the safe margins and the control rail.
function pastureFrame(home=false){
 if(narrow()&&(home||z<=1.01)){
  const f=usable()
  z=limit(f.available*MW/(576*f.base),f.fit,1)
  cx=383/MW;cy=.492
 }else if(z>1.01){
  const p=state?.cows?.length===1&&Landscape.animal(state.cows[0].id)
  cx=(p?(p.x+429)/2:411)/MW
  cy=(p?(p.y+480)/2:550)/MH
 }else{cx=.273;cy=.5}
}
function center(id,force=false){
 detach()
 if(state?.buildings&&force&&['lab','garage'].includes(id)&&!lookup(id)){
  shownPlot=id;places=sites(state);controls(state)
 }
 const dest=lookup(id)
 if(!force&&z===1&&!narrow()&&h<=innerHeight*1.13)return
 if(overview||z<.95){overview=false;z=1}
 cx=dest?dest[2]/100:.45
 cy=dest?dest[3]/100:.46
 if(id==='farm')pastureFrame()
 frame(true)
}
function focusProject(id){
 overview=false
 if(!state||typeof DistrictArt==='undefined')return
 const loc=DistrictArt.focus(id)
 if(!loc)return
 detach()
 z=narrow()?(id===0?limit(innerWidth/(innerHeight*.296),1.22,2):1.77):2.25
 cx=loc.x/MW;cy=loc.y/MH
 frame(true)
}
function focusCow(id){
 overview=false
 if(!state?.cows?.some(c=>c.id===id))return
 detach();following=id;Landscape.watch(id)
 for(const el of animals)el.classList.toggle('following',el.dataset.act==='cow:'+id)
 const p=Landscape.animal(id)||{x:395,y:641}
 cx=p.x/MW;cy=p.y/MH
 z=Math.max(z,narrow()?1.68:2.08)
 frame(true)
}
function snapshot(){return {z,cx,cy,overview,following,shownPlot}}
function restore(point){
 if(!state||!point)return
 detach()
 if(shownPlot!==point.shownPlot){
  shownPlot=point.shownPlot;places=sites(state);controls(state)
 }
 if(point.following!=null)focusCow(point.following)
 z=point.z;cx=point.cx;cy=point.cy;overview=point.overview
 frame(true)
}
function watchJob(id){
 overview=false
 if(!state)return
 const at=Dairy.now(state)
 const activeJobs=state.jobs.filter(j=>j.start<=at&&at<j.end)
 const requested=activeJobs.find(j=>j.id===id)
 const job=requested||activeJobs.find(j=>Landscape.routes[j.type])||activeJobs[0]
 const build=state.building
 if(build&&(id===build.id||id==null&&(!job||build.end<=job.end))){
  z=Math.max(z,narrow()?1.23:1.66)
  center(build.id,true);return
 }
 if(!job){reset();return}
 if(job.type==='make'){
  z=Math.max(z,narrow()?1.26:1.72)
  center('factory',true);return
 }
 detach()
 if(!Landscape.track(job,at))return
 const p=Landscape.focus()
 if(!p)return
 cx=p.x/MW;cy=(p.y-31)/MH
 z=narrow()?1.14:1.25
 frame(true)
}
function adjust(factor,atX=innerWidth/2,atY=innerHeight/2,soft=true){
 detach()
 const f=usable(),zoom=limit(z*factor,f.fit,3.5)
 if(z===zoom||!w)return
 const wx=(atX-x)/w,wy=(atY-y)/h
 cx=wx+(f.x-atX)/(f.base*zoom)
 cy=wy+(f.y-atY)/(f.base*zoom*MH/MW)
 overview=zoom===f.fit;z=zoom;frame(soft)
}
function whole(){
 if(overview)return reset()
 detach();overview=true;cx=.5;cy=.47;frame(true)
}
function reset(){
 if(shownPlot&&state){shownPlot=null;places=sites(state);controls(state)}
 detach();overview=false;z=1;cx=narrow()?(lookup(active)?.[2]||27)/100:.5
 cy=.452
 if(narrow()&&(active==='farm'||!lookup(active)))pastureFrame(true)
 frame(true)
}

const pointers=new Map()
let pinch=0
camera.addEventListener('pointerdown',e=>{
 detach()
 if(e.button!==0||!state)return
 if(motion){
  const f=usable()
  motion=null;cx=(f.x-x)/w;cy=(f.y-y)/h
  z=w/f.base;overview=false
 }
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
 if(overview){overview=false;const f=usable();drag.cx=(f.x-x)/w;drag.cy=(f.y-y)/h}
 camera.classList.add('dragging');ignore=true
 if(!camera.hasPointerCapture?.(e.pointerId))camera.setPointerCapture(e.pointerId)
 cx=drag.cx-a/w;cy=drag.cy-b/h;frame()
})
function release(e){
 if(!pointers.has(e.pointerId))return
 pointers.delete(e.pointerId)
 if(!pointers.size){drag=null;pinch=0;camera.classList.remove('dragging')}
}
window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release)
camera.addEventListener('click',e=>{if(ignore&&e.detail){e.preventDefault();e.stopPropagation();ignore=false}},true)
camera.addEventListener('dblclick',e=>{
 if(!state||e.target.closest?.('button'))return
 e.preventDefault()
 adjust(1.64,e.clientX,e.clientY)
})
camera.addEventListener('wheel',e=>{
 detach()
 e.preventDefault()
 if(narrow()&&Math.abs(e.deltaX)>Math.abs(e.deltaY)&&!e.ctrlKey){cx+=e.deltaX/w;frame();return}
 adjust(Math.exp(-limit(e.deltaY,-70,70)*.0028),e.clientX,e.clientY,false)
},{passive:false})
document.fonts?.ready.then(()=>{if(state){labelCache=null;layoutTags()}})
function refit(){
 safeArea=labelCache=null
 if(state){quality=1;frame()}
}
window.addEventListener('resize',refit)
window.visualViewport?.addEventListener('resize',refit)
if(window.ResizeObserver){
 const observer=new ResizeObserver(refit)
 for(const selector of ['#hud header','#hud footer','#hud .rail','#enroute'])if($(selector))observer.observe($(selector))
}
function burst(id,label,pic){
 const p=lookup(id)||places[0]
 const el=document.createElement('div');el.className='burst'
 el.style.left=p[2]+'%';el.style.top=(p[3]+12)+'%'
 const img=new Image();img.src=asset(pic)
 el.append(img,document.createTextNode(label));$('#freight').append(el)
 setTimeout(()=>el.remove(),1850)
}

function drive(type,label){
 detach()
 if(!reduce()){motion=null;Landscape.dispatch(type,label)}
 else paint(performance.now())
}
function refreshTerrain(){
 if(terrainFrame||!state||!view)return
 terrainFrame=requestAnimationFrame(()=>{
  terrainFrame=0
  if(!state||!view||document.hidden)return
  if(reduce()||arrival)paint(performance.now())
  else Terrain.paint(state,view)
 })
}
function paint(ms=performance.now()){
 if(!state||!graphics)return
 const W=innerWidth,H=innerHeight
 if(!W||!H)return
 // A moving valley redraws two full-screen layers. At 3x this can stall
 // a zoom step in WebKit. Keep text, buttons and hit areas at native
 // resolution and keep the same backing stores throughout a gesture.
 const density=Math.min(window.devicePixelRatio||1,reduce()?3:2)
 const ratio=Math.min(Math.max(1,quality*density),Math.sqrt(6800000/W/H))
 const pw=Math.round(W*ratio),ph=Math.round(H*ratio)
 if(cv.width!==pw||cv.height!==ph){cv.width=pw;cv.height=ph}
 cv.style.width=W+'px';cv.style.height=H+'px'
 if(motion){
  const f=limit((ms-motion.start)/430,0,1)
  const k=f*f*(3-2*f)
  place(...motion.from.map((v,i)=>v+k*(motion.to[i]-v)))
  if(k===1)motion=null
 }else{
  const point=Landscape.focus()
  if(point&&!drag&&!reduce()&&(w>W*1.05||h>H*1.12)){
   const f=usable(),goal=MapLabels.bounds(f,w,h,point.x/MW,(point.y-28)/MH)
   const dx=goal.x,dy=goal.y
   const u=x+(dx-x)*.16,v=y+(dy-y)*.16
   if(Math.abs(u-x)+Math.abs(v-y)>.15){
    cx=(f.x-u)/w;cy=(f.y-v)/h;place(w,h,u,v)
   }
  }
 }
 view={x,y,hud:compact||$('#screen')?.classList?.contains?.('scenic')?null:blockers,compact,zoom:z,moving:!reduce()&&(!!drag||!!motion||pointers.size>=2),w:W,h:H,pw,ph,pixelWidth:w*pw/W,pixelHeight:h*ph/H,offsetX:x*pw/W,offsetY:y*ph/H,
  left:-x/w*MW,right:(W-x)/w*MW,top:-y/h*MH,bottom:(H-y)/h*MH}
 if(state.buildings&&typeof Terrain!=='undefined')Terrain.paint(state,view)
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,pw,ph)
 ctx.setTransform(view.pixelWidth/MW,0,0,view.pixelHeight/MH,view.offsetX,view.offsetY)
 Landscape.draw(ctx,state,animals,ms,reduce(),view)
 progress()
}
function draw(ms){
 raf=0
 if(!state||document.hidden||reduce())return
 raf=requestAnimationFrame(draw)
 const spare=modal?.open&&!motion
 // The focused scene has its own animation and sound. Keep a slow
 // backdrop under the frosted sheet and reserve frames for that scene.
 if(ms-previous<(spare?(arrival?50:180):busy?31:15))return
 previous=ms
 const start=performance.now();paint(ms)
 if(spare||motion||drag)return
 // Adapt after sustained expensive frames, never on the first image decode.
 // The world and hit testing stay in logical coordinates at any resolution.
 const elapsed=performance.now()-start
 slow=limit(slow+(elapsed>22?2:-1),0,45)
 if(slow>38){
  if(quality*Math.min(2,window.devicePixelRatio||1)>1.12)quality=Math.max(.62,quality*.87)
  busy=true;slow=8
 }
 if(!slow&&elapsed<13){
  busy=false
  if(++lightFrames>75&&quality<1){quality=Math.min(1,quality+.075);lightFrames=0}
 }else lightFrames=0
}
function animate(){
 if(!graphics||!state||document.hidden)return
 if(reduce())paint(performance.now())
 else if(!raf)raf=requestAnimationFrame(draw)
}
function render(s,next){
 const changed=state!==s
 if(changed){
  Landscape.reset();shownPlot=null;quality=1;busy=false;slow=previous=0;following=null
  motion=null;overview=false;z=1;cx=narrow()?383/MW:.5;cy=.452
 }
 state=s;active=next??'farm';places=sites(s)
 if(graphics&&s.buildings&&typeof Terrain!=='undefined'){
  Terrain.attach($('#additions'),refreshTerrain)
  if(changed)approach(s)
 }
 safeArea=labelCache=null;controls(s)
 if(changed&&narrow())pastureFrame(true)
 if(!motion||reduce())frame()
 else layoutTags()
 const fresh=s.jobs?.find(j=>!knownJobs.has(j.id)&&Landscape.routes[j.type]&&j.start<=Dairy.now(s))
 knownJobs=new Set(s.jobs?.map(j=>j.id))
 if(!reduce()){
  if(!changed&&fresh&&!drag&&narrow()&&!overview)watchJob(fresh.id)
  if(changed)paint(performance.now())
  animate()
 }
}
function suspend(){
 reveal()
 state=null;view=null;motion=null
 if(graphics)cv.height=cv.width=0
 if(raf)cancelAnimationFrame(raf)
 if(terrainFrame)cancelAnimationFrame(terrainFrame)
 raf=terrainFrame=0
 pointers.clear();drag=null;knownJobs.clear()
 detach();Landscape.reset()
 if(typeof Terrain!=='undefined')Terrain.suspend?.()
 if(typeof DistrictArt!=='undefined')DistrictArt.clear()
 if(typeof Outskirts!=='undefined')Outskirts.clear()
}
if(typeof DistrictArt!=='undefined')DistrictArt.ready(()=>{if(state&&graphics&&reduce())paint()})
document.addEventListener('visibilitychange',animate)
media.addEventListener?.('change',()=>{if(state&&reduce())frame();else animate()})
return {render,center,snapshot,restore,reset,whole,adjust,burst,drive,reduce,paint,focusCow,focusProject,watchJob,suspend,arriving:()=>!!arrival}
})()
