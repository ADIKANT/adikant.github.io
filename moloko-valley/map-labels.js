// Work entirely in viewport pixels. Reading the DOM in a camera tween
// would force layout every frame, so the caller caches text and HUD sizes.
const MapLabels=(()=>{
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
 const intersects=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom
 function arrange(labels,{width,height,top,bottom,blocks},camera){
  const {w,h,x,y}=camera,used=blocks.slice(),result={}
  const ordered=labels.slice().sort((a,b)=>b.active-a.active||a.rural-b.rural||a.empty-b.empty)
  for(const {id,X,Y,H,L,W,active,empty} of ordered){
   const pos=result[id]={hidden:true,dx:0,dy:0,pin:0}
   const anchor=x+w*X/100,target=y+h*(empty?Y:L)/100
   const extent=Math.max(H/2+12,24)
   const min=top+extent+5,max=bottom-extent-5
   const left=W/2+9,right=width-W/2-(active?18:9)
   if(min>max||left>right)continue
   if(anchor<-2||anchor>width+2||target<min-Math.max(92,h*.18)||target>max+100)continue
   const ay=clamp(target,min,max),ax=clamp(anchor,left,right)
   const valid=(u,v)=>{
    if(u<left||u>right||v<min||v>max)return false
    const box={left:u-W/2-5,right:u+W/2+(active?14:5),top:v-extent,bottom:v+extent}
    if(used.some(other=>intersects(box,other)))return false
    used.push(box)
    pos.hidden=false;pos.dx=Math.round(u-anchor);pos.dy=Math.round(v-target)
    pos.pin=Math.round(clamp(anchor-u,-W/2+17,W/2-17))
    return true
   }
   outer:for(const dy of [0,extent*2+6,-extent*2-6]){
    for(const dx of [0,-20,20,-44,44,-65,65]){
     if(valid(ax+dx,ay+dy))break outer
    }
   }
  }
  return result
 }
 return {arrange}
})()
if(typeof module!=='undefined')module.exports=MapLabels
