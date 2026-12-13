// Work entirely in viewport pixels. Reading the DOM in a camera tween
// would force layout every frame, so the caller caches text and HUD sizes.
const MapLabels=(()=>{
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
 // In the overview the land occupies only a strip of a portrait screen.
 // Give the small pins a deliberate order, then resolve actual HUD collisions.
 const markers={farm:[.135,.42,0],factory:[.736,.28,0],garage:[.535,.89,0],warehouse:[.815,.89,0],
  lab:[.485,.24,0],field:[.577,0,-42],mill:[.325,0,-27],orders:[.86,0,-20]}
 // Keep all eight stops tappable when the entire valley is only 240–340 pixels across.
 const smallMap={mill:[.29,0],field:[.568,0],orders:[.86,0],farm:[.12,1],lab:[.42,1],factory:[.741,1],garage:[.52,2],warehouse:[.81,2]}
 const intersects=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom
 // s is the measured safe rectangle, including the two strips of HUD controls.
 function viewport(width,height,top=0,bottom=height,rail,start=10,end=10){
  const left=clamp(start,10,width*.2)
  let lo=clamp(top+8,0,height*.4),hi=clamp(bottom-8,height*.6,height),right=width-clamp(end,10,width*.2)
  if(rail?.height>0&&rail.width>0){
   if(rail.height>rail.width)right=clamp(rail.left-6,width*.68,right)
   else if(rail.top>lo+95)hi=Math.min(hi,rail.top-4)
  }
  const span=Math.max(96,hi-lo),available=Math.max(96,right-left)
  const fit=Math.min(available,span*1585/992)
  const wide=width/height>1.22
  const base=Math.max(fit,span*1585/992*(wide?1.17:1.1),Math.min(width,1.42*span*1585/992))
  return {lo,hi,left,right,span,available,base,fit:fit/base,x:(left+right)*.5,y:(lo+hi)*.5}
 }
 function bounds(s,w,h,cx,cy){
  const left=s.right-w*(1+260/1585),right=(s.left??10)+w*(260/1585)
  const top=s.hi-h*(1+208/992),bottom=s.lo+h*(400/992)
  return {
    x:left>right?s.x-w/2:clamp(s.x-w*cx,left,right),
    y:top>bottom?clamp(s.y-h*cy,s.lo+6,s.hi-h-6):clamp(s.y-h*cy,top,bottom)
  }
 }
 function arrange(labels,{width,height,top,bottom,blocks,insetL=0,insetR=0},camera){
  const {w,h,x,y}=camera,used=blocks.slice(),result={}
  const ordered=labels.slice().sort((a,b)=>b.active-a.active||a.rural-b.rural||a.empty-b.empty)
  for(const {id,X,Y,H,L,W,active,empty,rural} of ordered){
   const pos=result[id]={hidden:true,dx:0,dy:0,pin:0}
   const anchor=x+w*X/100,target=y+h*(empty?Y:L)/100
   const tight=camera.compact&&h<220&&smallMap[id]
   const extent=Math.max(H/2+(tight?4:12),24)
   const min=top+extent+5,max=bottom-extent-5
   const left=W/2+9+insetL,right=width-insetR-W/2-(active?18:9)
   if(min>max||left>right)continue
   if(anchor<-2||anchor>width+2||target<min-Math.max(92,h*.18)||target>max+100)continue
   const pin=camera.compact&&markers[id]
   let ax=clamp(pin?x+w*pin[0]:anchor,left,right)
   let ay=clamp(pin?y+h*pin[1]+pin[2]:target,min,max)
   if(pin&&tight){
    const [across,row]=tight,portrait=height>width
    const step=clamp((max-min)/2,56,Math.max(76,h*(portrait?.52:.4)))
    const mid=clamp(y+h*(portrait?.22:.39),min+step,max-step)
    ax=clamp(x+w*across,left,right)
    ay=clamp(row===2&&portrait?y+h*.94:mid+(row-1)*step,min,max)
   }
   const spot=y+h*Y/100
   // A label moved across a whole building looks attached to its neighbor.
   // Away from the overview leave off-screen sites to the map directory.
   const absent=(u,v)=>{
    const dx=Math.abs(anchor-u),dy=Math.abs(target-v)
    if(!rural&&(dx>W*.48+14||dy>Math.max(80,h*.097)))return true
    return dx>W*.5+29||dy>Math.max(121,h*.143)
   }
   const valid=(u,v)=>{
    if(!pin&&!active&&absent(u,v))return false
    if(u<left||u>right||v<min||v>max)return false
    const box={left:u-W/2-5,right:u+W/2+(active?14:5),top:v-extent,bottom:v+extent}
    if(used.some(other=>intersects(box,other)))return false
    used.push(box)
    pos.hidden=false;pos.dx=Math.round(u-anchor);pos.dy=Math.round(v-target)
    pos.pin=Math.round(clamp(anchor-u,-W/2+17,W/2-17))
    pos.box=box
    pos.below=v>spot
    if(pin||Math.abs(u-anchor+pos.pin)>7||!empty&&Math.abs(v-target)>44||empty&&(Math.abs(v-target)>23||Math.abs(u-anchor)>18)){
     const dx=u-anchor,dy=v-spot
     pos.length=Math.round(Math.hypot(dx,dy))
     pos.angle=Math.atan2(dy,dx)
    }
    return true
   }
   outer:for(const dy of [0,extent*2+6,-extent*2-6,extent*4+12,-extent*4-12,extent*6+18,-extent*6-18]){
    for(const dx of [0,-20,20,-44,44,-65,65,-89,89,-111,111]){
     if(valid(ax+dx,ay+dy))break outer
    }
   }
  }
  return result
 }
 return {arrange,viewport,bounds}
})()
if(typeof module!=='undefined')module.exports=MapLabels
