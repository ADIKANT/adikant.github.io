// The village is a visual projection of completed jobs. No clock or random stream drives a purchase.
const DistrictArt=(()=>{
'use strict'
const {sin,cos,PI,floor,ceil,abs,min,max}=Math, TAU=2*PI
const sites=[
 [123,305,0,166,286,261],
 [1226,846,940,736,540,256],
 [1040,337,879,194,421,294],
 [1444,405,1338,289,226,237]
]
const images=new Map(),layers=new Map()
let redraw,epoch=0,frame=0,allocated=0
function discard(id){
 const a=layers.get(id)
 if(!a)return
 allocated-=a.c.width*a.c.height
 layers.delete(id)
 a.c.width=1;a.c.height=1
}
function clear(){
 epoch++;images.clear()
 for(const id of layers.keys())discard(id)
}
function retire(){
 const budget=typeof window!=='undefined'&&window.innerWidth<720?5600000:9000000
 if(allocated<=budget)return
 for(const [id,layer] of layers){
  if(layer.seen!==frame)discard(id)
  if(allocated<=budget)break
 }
}
function art(id){
 if(images.has(id))return images.get(id)
 if(typeof Image==='undefined')return null
 const gen=epoch,im=new Image()
 images.set(id,null)
 im.onload=()=>{if(gen===epoch){images.set(id,im);redraw?.()}}
 im.onerror=()=>{
  if(gen!==epoch||typeof window==='undefined')return
  window.addEventListener?.('online',()=>{
   if(gen===epoch&&images.get(id)===null){images.delete(id);redraw?.()}
  },{once:true})
 }
 im.decoding='async'
 const key=/^p\d+$/.test(id)?id:'district-'+id
 im.src=typeof asset==='function'?asset(key):'assets/'+key+'.webp'
 return null
}
// Cache only expensive static geometry. A single resolution is retained per named layer.
// Capped surfaces keep the widest scene inside a 4096px canvas on mobile.
function cache(g,id,variant,box,draw){
 const [x,y,w,h]=box,mag=g.getTransform?.()?.a||1
 if(typeof document==='undefined'||!g.canvas?.width)return draw(g)
 const z=min(mag<=1.5?2:mag<=3?3:mag<=5?5:8,id==='orchard'?6:8),key=variant+'/'+z
 let entry=layers.get(id)
 if(entry?.key!==key){
  discard(id)
  const c=document.createElement('canvas')
  if(!c?.getContext)return draw(g)
  c.width=w*z;c.height=h*z
  const b=c.getContext('2d')
  if(!b)return draw(g)
  b.setTransform(z,0,0,z,-x*z,-y*z)
  b.lineJoin='round';b.lineCap='round'
  draw(b)
  entry={key,c};layers.set(id,entry);allocated+=c.width*c.height
 }
 entry.seen=frame
 g.drawImage(entry.c,x,y,w,h)
}
const clamp=u=>max(0,min(1,u)),wave=x=>.5+.5*sin(x),mix=(a,b,p)=>a+(b-a)*p
// Fixed small surface variations. No economic RNG and no per-farm state.
function grain(i){const q=sin(i*3.4762+17)*19142.141;return q-floor(q)}
function stops(fill,colours){
 colours.forEach((c,i)=>fill.addColorStop(i/(colours.length-1),c))
 return fill
}
function grad(g,x,y,u,v,...colours){return stops(g.createLinearGradient(x,y,u,v),colours)}
function band(g,y,h,...colours){return grad(g,0,y,0,y+h,...colours)}
function bar(g,x,h,...colours){return grad(g,x,0,x+h,0,...colours)}
function rect(g,f,x,y,w,h){g.fillStyle=f;g.fillRect(x,y,w,h)}
function dot(g,f,x,y,w,h=w,r=0){
 g.fillStyle=f;g.beginPath();g.ellipse(x,y,w,h,r,0,TAU);g.fill()
}
function light(g,x,y,r,...colours){dot(g,stops(g.createRadialGradient(x,y,0,x,y,r),colours),x,y,r)}
function poly(g,f,...p){
 g.beginPath();g.moveTo(p[0],p[1])
 for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
 g.closePath()
 if(f){g.fillStyle=f;g.fill()}
}
function line(g,f,w,...p){
 g.strokeStyle=f;g.lineWidth=w
 g.beginPath();g.moveTo(p[0],p[1])
 for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
 g.stroke()
}
function glint(g,x,y,r,fade){
 if(fade<=0)return
 g.save();g.globalAlpha*=fade
 light(g,x,y,r,'#fffede','#fff2ae6b','#fff4bc00')
 poly(g,'#ffffee',x-r,y,x-r*.12,y-r*.13,x,y-r*1.27,x+r*.12,y-r*.13,x+r,y,x+r*.12,y+r*.13,x,y+r*1.27,x-r*.12,y+r*.13)
 g.restore()
}
function lamp(g,x,y,k,snow){
 g.save();g.translate(x,y);g.scale(k,k)
 rect(g,bar(g,-1.8,3.6,'#302823','#ca8c41','#3e2e25'),-1.8,6,3.6,5)
 dot(g,'#462b21',0,5.8,3.95,1.65)
 poly(g,'#432e23',-5,-5,5,-5,3.65,6,-3.65,6)
 poly(g,band(g,-4,10,'#ffa83d','#fffde0','#ffb631'),-4,-4.8,4,-4.8,2.95,5,-2.95,5)
 dot(g,'#ffffdd',-.7,-.3,1.6,3.6)
 line(g,'#70432d',.8,2.3,4,3,-4)
 poly(g,bar(g,-6,12,'#305a47','#7ba979','#14554b','#184335'),-6,-5,-5,-6,0,-11,5,-6,6,-5)
 line(g,'#f6c365',.8,-5,-5,5,-5)
 dot(g,'#8c532a',0,-11,1.9)
 dot(g,'#ffd973',-.55,-11.65,1.17)
 if(snow){
  line(g,'#d6efff',2.7,-4.7,-7,-.5,-10,4,-7)
  line(g,'#fff',1.5,-5,-7.7,-.5,-10.5,1.5,-9.7)
 }
 g.restore()
}
function halo(g,x,y,r,p){
 if(p<=.01)return
 g.save();g.globalAlpha*=p
 light(g,x,y,r,'#fffc9b','#ffaf35a3','#ffa12333','#fd831900')
 dot(g,'#fffbd1',x,y,r*.118,r*.16)
 dot(g,'#fffeec',x,y,r*.058,r*.112)
 g.restore()
}
function lamplight(g,x,y,w,h,p){
 if(p<=.02)return
 g.save();g.globalAlpha*=min(1,p);g.translate(x,y);g.scale(1,h/w)
 light(g,0,0,w,'#ffd37091','#ffb3414c','#ff8f1b00')
 g.restore()
}
function pennant(g,x,y,k,t,c,colour){
 g.save();g.translate(x,y);g.scale(k,k)
 line(g,'#533124',1.8,0,0,0,-19)
 line(g,'#e6ac63',.6,-.5,-.2,-.5,-19)
 dot(g,'#dc8f2c',0,-19,1.8);dot(g,'#fff295',-.3,-19.6,1.1)
 const dy=(.8+(c.wind||0))*sin(3.7*t+x),tip=18+2*cos(2.9*t+y)
 poly(g,colour,0,-17,7,-16-dy,tip,-17+dy,tip-4,-12+dy,tip,-7+dy,7,-6-dy,0,-7)
 poly(g,'#ffe79458',0,-17,7,-16-dy,tip,-17+dy,7,-14-dy,0,-15)
 poly(g,'#74151243',7,-16-dy,10,-16+dy*.5,10,-6+dy*.5,7,-6-dy)
 g.restore()
}
function bunting(g,x,y,w,drop,t,c,bulbs=false){
 const at=q=>y+4*drop*q*(1-q)
 g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+w/2,y+drop*2,x+w,y)
 g.lineWidth=1;g.strokeStyle='#582e1c';g.stroke()
 const n=max(3,floor(w/(bulbs?11:13)))
 for(let i=1;i<n;i++){
  const a=x+w*i/n,b=at(i/n)
  if(bulbs){
   line(g,'#654531',1,a,b,a,b+2)
   dot(g,'#ffc34b',a,b+3,2.1);dot(g,'#ffffc8',a-.35,b+2.8,1.5)
  }else{
   const dx=sin(t*4+i)*(.93+(c.wind||0)),dy=(at((i+1)/n)-b)*.27
   poly(g,['#ed4d30','#ffbb31','#079977','#65b3f2'][i%4],a-4,b-dy,a+4,b+dy,a+dx,b+9)
   line(g,'#fff1a677',.9,a-3,b-dy,a+dx,b+8)
  }
 }
}
// A low fringe hides the foundation at the edge of the grass. Petals, leaves
// and winter pillows retain the tiny painted landmarks of a larger structure.
function borderFlowers(g,x,y,k,snow,rose=false){
 g.save();g.translate(x,y);g.scale(k,k)
 dot(g,'#26301046',2,.8,14,3.94)
 for(let i=0;i<18;i++){
  const a=grain(i+x),b=grain(y-i),u=10*sin(i*3.54),v=5*a+3*cos(i*13)-4
  const f=snow?['#616c64','#778d8f','#c2d6cf']:['#3c5c13','#7c9323','#bbc944']
  dot(g,'#24281066',u,v+1,4.34,1.96,b*6)
  dot(g,f[i%3],u,v,4.4,1.84,b*6)
  dot(g,snow?'#abd1e8':'#ebf58497',u-.42,v-.72,3.51,.42,b*6)
 }
 if(snow){
  for(let i=0;i<6;i++){
   const a=(i-3)*3.8,b=3.4*cos(i*2.44)-4.5
   dot(g,'#bcd7fc',a,b,6.02,3.92)
   dot(g,'#fffefe',a,b-1.65,5.44,3.33)
  }
 }else for(let i=0;i<5;i++){
  const a=sin(x+3*i)*8,b=4.7*cos(i*1.62)-6
  for(let j=0;j<5;j++){
   const r=j*1.257+i
   dot(g,rose?(j%2?'#ee6c86':'#ffd2df'):(j%2?'#fff3d3':'#fffcf2'),a+cos(r)*1.58,b+sin(r)*1.58,1.81,1.24,r)
  }
  dot(g,'#ef932f',a,b,1.19)
  dot(g,'#ffd65e',a-.19,b-.54,.84)
 }
 g.restore()
}
function worker(g,x,y,k,t,role,colour='#278e75',winter=false){
 // Sun hat at the orchard, scarf at market, helmet and moving mallet on a construction site.
 const build=role==='build',turn=role==='serve',lift=build?max(0,sin(3.8*t)):wave(t*2.17)
 g.save();g.translate(x,y);g.scale(k,k)
 dot(g,'#3f241e63',2,0,6.3,1.7)
 for(const v of [-1,1]){
  const h=1.62*v
  line(g,'#2b4564',2.88,h,-9,h*1.4,-2)
  dot(g,'#563524',h*1.3+.64,-1.1,2.06,1.34)
 }
 g.translate(lift*.5,build?lift:lift*.4)
 poly(g,'#fdeac0',-3,-15,2,-15,4,-12,3.2,-7,-3.4,-7,-4,-11)
 poly(g,bar(g,-3.6,7.2,colour,'#ffffff4f',colour),-3,-15,3,-15,3.85,-7,-3.75,-7)
 rect(g,colour,-3.8,-13.2,7.4,6.3)
 poly(g,'#372f335e',2,-13.6,3.61,-12.84,3.62,-7,-.84,-7)
 line(g,'#fff3bc9a',.71,-3,-12,-3,-8)
 for(const Y of [-12.14,-10.7])dot(g,'#fff5c3',.68,Y,.41)
 line(g,build?'#ffcb48':'#ffffe6',.85,-3,-9.4,3,-9.4)
 line(g,'#f8c387',1.9,-3.2,-13,-4.7,-10,-3.7,-8)
 const X=7-lift*2,Y=build?-20+lift*11:-11-lift*4
 line(g,'#ffd29d',2.28,3,-13,5.5-lift,-11,X,Y)
 if(build){
  const a=lift*1.56-.3
  g.save();g.translate(X,Y);g.rotate(a)
  line(g,'#7b4625',1.44,0,1.6,0,-7)
  rect(g,'#3f5864',-2.5,-8.7,5.5,3.4)
  rect(g,'#b8ccd7',-2.5,-8.6,5.5,.9)
  g.restore()
 }else if(turn){
  rect(g,'#fff9eb',X-1.6,Y-4,3.1,5)
  rect(g,'#0a916b',X-1.1,Y-5.9,2.1,2)
 }else if(role==='pick')dot(g,'#b91c16',X+.52,Y-.73,1.83)
 else if(role==='prune'){
  line(g,'#5f4337',1.8,X-1,Y+1.1,X+2,Y-3)
  line(g,'#c1cfd6',1.4,X,Y-5.84,X+2,Y-3,X+4,Y-5.8+2*lift)
 }
 g.translate(1,-17.3);g.rotate((lift-.5)*.18)
 dot(g,'#744127',-.63,-.3,3.82,4.1);dot(g,'#ffce96',.64,.5,3.2,3.5)
 dot(g,'#f69a63',-.34,1.5,1.15,.6)
 dot(g,'#fdd4a1',-2.65,.71,.96,1.23)
 dot(g,'#4a2b13',1.88,.59,.52,.84)
 dot(g,'#fff3c2',1.74,.27,.22)
 dot(g,'#ffc18c',3.48,1,1,.61)
 line(g,'#ae572e',.43,1.51,2.33,2.48,2.63,3.09,2.16)
 const straw=build?'#ffad0c':winter?'#bc3c46':turn?colour:'#eaa341'
 if(winter&&!build){
  line(g,'#f6c15f',1.13,-3.36,2.97,1.22,4.13,3.14,3.11)
  line(g,'#de7843',1.42,-1.63,3.92,-1.19,6.14,-2.3,7.62)
  dot(g,'#fff6e5',-.92,-5.07,1.82)
 }
 dot(g,straw,0,-2.41,3.75,2.56)
 dot(g,'#fff1a1bf',-.99,-3.72,1.85,.61,-.3)
 if(!build)line(g,winter?'#f8c665':'#d94724',1,-3,-2,2,-2)
 dot(g,straw,.58,-1.22,turn||winter?4.63:build?5:6.44,.99)
 dot(g,'#ffffca94',-.8,-1.54,turn||winter?3.63:build?4.28:5.67,.33)
 g.restore()
}
function scaffold(g,x,y,w,k,e){
 const {t,p,c}=e
 const h=p<1?13+floor(p*3)*4:19
 if(e.light){
  if(p<1)halo(g,x+w*k,y-(h+15)*k,16,e.dim)
  lamplight(g,x+w*k*.5,y-h*k,w*k*.63,10,e.dim*.85)
  return
 }
 g.save();g.translate(x,y);g.scale(k,k)
 dot(g,'#4b271c51',w*.5,1,w*.63,4.4)
 for(const a of [0,w]){
  rect(g,bar(g,a-1.8,3.6,'#97522c','#efb65f','#794221'),a-1.8,-h-7,3.6,h+8)
  dot(g,'#ffdb85',a,-h-7,1.9,.86)
 }
 for(const i of [0,1]){
  const X=i?w:0
  line(g,'#834626',2.83,X,-h,w-X,-1)
  line(g,'#ffd581',.88,X,-h-.6,w-X,-1.6)
 }
 rect(g,band(g,-h,4,'#ffd697','#ac5725','#6f381b'),-3,-h,w+6,4)
 for(const a of [0,w])dot(g,'#543021',a,-h+1.62,.96)
 if(p<1){
  if(e.id!==0)lamp(g,w,-h-15,.73,e.season===3)
  const X=w*(.26+p*.16)
  rect(g,'#fff8bc',w*.55,-h-4,w*.41,4)
  for(let i=0;i<3;i++){
   const a=w*(.54+.14*i)
   poly(g,'#e4501f',a,-h,a+3,-h-4,a+6,-h-4,a+3,-h)
  }
  worker(g,X,-h,1,t,'build','#f87a27')
  const b=(t*3.8+TAU-1.32)%TAU
  if(b<1.55&&!e.reduce)for(let i=0;i<5;i++){
   const d=b/1.55
   dot(g,i%2?'#fff2b6':'#ffb434',X+12+(3*i-5)*d,-h-7-(10+2*i)*d*(1.7-d),1.42*(1-d))
  }
 }else {
  bunting(g,0,-h-4,w,2,t,c)
  line(g,'#cf2a24',3.5,0,-h+5,w,-h+5)
  pennant(g,0,-h-6,.8,t,c,'#18a783')
  glint(g,w*.64,-h+5,5,.28+.72*wave(3.1*t)**4)
 }
 g.restore()
}

// Каменный мост. All courses are built on the same parabolic deck. The arch has
// separate intrados and extrados so moving water remains visible under the span.
const crown=x=>.00205*(x-109)**2+.012*(x-109)
const bank=x=>306+crown(x)
const ridge=x=>273+crown(x-11)
const road=x=>288+crown(x-6)
const rock=['#b9a285','#c8b297','#ae9987','#b4a18c','#d1b695','#ccb195','#bba38b']
const trim=['#e6d0a7','#f0d49e','#efddbd','#e4c295','#f3d5a4','#ddbd94']
function slab(g,p,f,seed,d=.7){
 const [a,b,c,h,j,k,m,n]=p
 const top=min(b,h),bot=max(k,n),dh=bot-top
 const paint=band(g,top,dh,'#fff1cc',f,f,f,'#796455')
 poly(g,paint,a+d,b,c-d,h,c,h+d,j,k-d,j-d,k,m+d,n,m,n-d,a,b+d)
 line(g,'#4e383282',d*1.15,m+d,n-d*.25,j-d,k-d*.25,j-d*.25,k-d,c-d*.25,h+d)
 line(g,'#fff9d6b8',d*.84,m+d*.46,n-d*1.5,a+d*.46,b+d*1.22,a+d,b+d*.5,c-d,h+d*.5)
 for(let i=0;i<4;i++){
  const u=.13+.74*grain(seed+3*i),v=.23+.54*grain(seed*4+i)
  const x=mix(mix(a,c,u),mix(m,j,u),v),y=mix(mix(b,h,u),mix(n,k,u),v)
  dot(g,i%2?'#fff5db62':'#5b424234',x,y,d*(.34+grain(seed*21+i)),d*.4,i*.81)
 }
}
function stonework(g,top,a,b,n,h,palette,seed,d){
 const q=(b-a)/n
 for(let j=0;j<n;j++){
  const x=a+q*j,u=x+q-.31,Y=top(x),H=top(u)
  slab(g,[x,Y,u,H,u,H+h,x,Y+h],palette[floor(grain(j+seed)*palette.length)],seed+j,d)
 }
}
function pier(g,x,y,w,h,snow){
 rect(g,'#675145',x-w*.5,y-h,w,h+.5)
 const n=ceil(h/7)
 for(let i=0;i<n;i++){
  const X=x-w*.5,Y=y-h+i*h/n,j=1+i*x
  slab(g,[X,Y,X+w,Y,X+w,Y+h/n-.3,X,Y+h/n-.3],rock[floor(grain(j)*rock.length)],j)
  rect(g,'#5436354a',X+w*.77,Y,w*.23,h/n)
 }
 const z=w*.63
 slab(g,[x-z,y-h-2.6,x+z,y-h-2.6,x+z,y-h+1.7,x-z,y-h+1.7],'#edc995',x)
 poly(g,snow?'#fff':'#fff3cd',x-z,y-h-2,x+z,y-h-2,x+z+2,y-h-5,x-z+2,y-h-5)
 if(snow)dot(g,'#fff',x+.5,y-h-4,z+.7,2.6)
}
function coping(g,front,l,snow){
 const edge=front?bank:ridge,x=front?14:29,w=front?207:204
 // Broad cream-coloured wall with a shallow chamfered cap.
 const base=u=>edge(u)-(front?0:3),h=front?5.9:7
 g.beginPath();g.moveTo(x,base(x))
 for(let a=0;a<=w;a+=3)g.lineTo(x+a,base(x+a))
 for(let a=w;a>=0;a-=3)g.lineTo(x+a,base(x+a)-h)
 g.closePath();g.fillStyle='#725543';g.fill()
 stonework(g,u=>base(u)-h,x,x+w,13,h+.2,trim,front?82:77,.52)
 const high=[]
 for(let i=0;i<=w;i+=4)high.push(x+i,base(x+i)-h-.13)
 high.push(x+w,base(x+w)-h-.13)
 line(g,'#ffefc7',1.4,...high)
 if(snow){
  line(g,'#c2def9',3.7,...high)
  for(let a=0;a<high.length;a+=2)high[a+1]-=1.3+.45*sin(a*4)
  line(g,'#fff',3.2,...high)
 }
}
function rail(g,front,l,snow){
 const edge=front?bank:ridge,x=front?22:36,n=8,z=23.5
 const h=front?18:23
 const bottom=a=>edge(a)-(front?5:8),top=a=>edge(a)-h-(l>1?3:0)
 for(let i=0;i<n;i++){
  const a=x+z*i,b=a+z,X=(a+b)/2,y=top(X)
  const metal=l>1?'#174c3d':'#47433d'
  if(l>1){
   line(g,metal,1.45,a,bottom(a),X,bottom(X),b,bottom(b))
   for(const side of [-1,1]){
    // Bent wrought-iron scrolls, individually inset between the masonry posts.
    const d=X+side*8
    g.beginPath();g.moveTo(d,bottom(d))
    g.bezierCurveTo(d,top(d),X-side,top(X),X+side,top(X)+7)
    g.bezierCurveTo(X+2*side,top(X)+11,d-side,top(d)+7,d-side*3,top(d)+6)
    g.lineWidth=1.38;g.strokeStyle=metal;g.stroke()
   }
   poly(g,'#9e651b',X,y+2,X+3.4,y+8,X,y+14,X-3.4,y+8)
   poly(g,'#fccc51',X,y+2,X+2.2,y+8,X,y+12)
   dot(g,'#fff095',X-.9,y+6,1.16)
  }else{
   line(g,metal,1.84,a+2,bottom(a),b-2,top(b),a+2,top(a),b-2,bottom(b))
   line(g,'#ffdb955e',.54,a+2,bottom(a)-.8,b-2,top(b)-.8)
  }
  line(g,'#543821',3.31,a,top(a),X,y,b,top(b))
  line(g,l>1?'#d59938':'#9c8764',1.9,a,top(a)-.47,X,y-.47,b,top(b)-.47)
  line(g,'#ffeab8',.73,a,top(a)-1.37,X,y-1.37,b,top(b)-1.37)
  if(snow)line(g,'#fff',2.67,a,top(a)-1.8,X,y-2,b,top(b)-1.72)
 }
 for(let i=0;i<=n;i++){
  const a=x+z*i,u=edge(a)
  if(i%2===0){
   pier(g,a,u-(front?1:5),i%8?7.1:9.52,u-top(a)-(front?0:4),snow)
   if(i%8===0||l>1&&i===4)dot(g,'#deb567',a,top(a)-4.6,2.54)
  }else{
   line(g,'#393b37',2.17,a,bottom(a),a,top(a))
   dot(g,'#e7ae3c',a,top(a)-1.6,1.66)
  }
 }
}
function stoneRoad(g,l,snow){
 // A full opaque roadbed replaces old wooden rails, even on the winter atlas.
 approach(g,snow)
 const e=236
 const roadbed=band(g,269,72,snow?'#b4d3f8':'#917459',snow?'#edf6ff':'#e7bd89',snow?'#dde6f5':'#e7c086',snow?'#aec8e6':'#deb17d')
 poly(g,roadbed,0,307,30,285,72,285,97,273,175,277,225,297,237,321,221,342,202,344,132,330,0,324)
 g.beginPath();g.moveTo(24,ridge(24))
 for(let i=24;i<=e;i+=4)g.lineTo(i,ridge(i)-6)
 g.lineTo(225,bank(225)+5)
 for(let a=224;a>=12;a-=4)g.lineTo(a,bank(a)+7)
 g.closePath()
 g.fillStyle=snow?'#879ab7':'#a7896c';g.fill()
 for(let row=0;row<8;row++){
  const palette=snow?['#abc7e2','#d2e2f4','#e5f0fb','#c5cfe0']:['#e7bd85','#dfad7a','#e3b989','#ebc496','#dfbd93','#e5be8c']
  for(let i=0;i<16;i++){
   const x=23-1.42*row+13.35*i+(row%2?5:0),u=x+13.05,t=a=>ridge(a+1.45*row)+4.6*row-1
   const f=palette[floor(grain(44*row+i)*palette.length)]
   poly(g,f,x,t(x),u,t(u),u-1.44,t(u)+4.19,x-1.44,t(x)+4.19)
   line(g,'#ffefbb78',.54,x,t(x)+.39,u,t(u)+.39)
   dot(g,'#71442132',x+3+6*grain(i*9+row),t(x+5)+1.93,1.2,.36)
  }
 }
 for(let r=0;r<2;r++){
  const path=[]
  for(let j=5;j<244;j+=4)path.push(j,road(j)+r*10+1)
  line(g,snow?'#55738a66':'#986d4628',3.35,...path)
 }
 // Shadows cast by far parapet.
 const shadow=[]
 for(let a=28;a<237;a+=3)shadow.push(a,ridge(a)+2.38)
 line(g,'#3828344c',7.54,...shadow)
 for(let i=0;i<5;i++){
  const a=36+i*47
  poly(g,'#452f3734',a-4,ridge(a),a+3,ridge(a),a+17,ridge(a)+10,a+10,ridge(a)+10)
 }
 coping(g,false,l,snow);rail(g,false,l,snow)
}
function bankPlants(g,season){
 // The low stone courses disappear behind real grass, reeds and wet granite.
 for(const [x,y,w] of [[20,361,39],[205,366,43]]){
  g.save();g.translate(x,y);g.scale(1,.35)
  light(g,0,0,w,'#172022a6','#10191566','#0f140f00')
  g.restore()
 }
 const snow=season===3
 for(const [x,y,r] of [[8,349,14],[21,358,12],[40,365,7.5],[230,353,19],[213,360,17],[196,365,11],[184,374,7.4]]){
  const top=y-r*.74
  dot(g,'#2a2d259e',x+3,y+2,r*1.1,r*.5)
  dot(g,grad(g,x-r,top,x+r*.1,y+r*.42,'#fbdaac','#b39989','#766464','#423738'),x,y,r,r*.77,.19)
  poly(g,'#674f4d67',x-.28*r,y-.34*r,x+.54*r,y-.53*r,x+r,y,x+.71*r,y+.44*r,x+.37*r,y+.53*r)
  dot(g,snow?'#daecff':'#efe0bb',x-.22*r,y-.52*r,.71*r,.28*r,.13)
  dot(g,snow?'#fff':'#fffed9',x-.42*r,y-.65*r,.39*r,.126*r,-.2)
  if(snow)dot(g,'#fff',x,y-.66*r,r*.86,r*.3,.18)
 }
 for(const [x,y,w] of [[13,349,21],[25,358,14],[260,324,12],[230,360,24],[251,351,16],[214,364,14],[200,369,10],[21,374,18]]){
  for(let i=0;i<14;i++){
   const dx=grain(x+i),a=x+w*(dx-.5)*1.22,b=y+grain(21*i)*4
   const h=w*(.42+.78*grain(i+x*22)),v=(i%2?.31:-.34)*w
   const f=snow?['#454a41','#6e7470','#6d8799','#abc9dc']:season===2?['#433c21','#74702b','#97a12d','#fcd250']:['#314417','#609417','#879b28','#cbdb49']
   g.beginPath();g.moveTo(a-1.88,b);g.quadraticCurveTo(a,b-.63*h,a+v,b-h)
   g.quadraticCurveTo(a+v*.36,b-h*.79,a+1.88,b)
   g.fillStyle=grad(g,a,b,a+v,b-h,f[0],f[1],f[i%2?2:3]);g.fill()
   if(i%3===0)line(g,snow?'#edfcff':'#f8ea8e92',.55,a+v*.21,b-h*.54,a+v,b-h)
   if(i%6===1){
    line(g,'#916436',.93,a,b,a+v*.3,b-h*1.52)
    dot(g,bar(g,a+v*.3-1.4,2.8,'#ffb36b','#ab4d26','#703814'),a+v*.3,b-h*1.49,1.33,4.24,v*.04)
   }
  }
  if(snow){
   dot(g,'#c5e3ff',x,y+.51,w*.75,3.51)
   dot(g,'#fff',x-1,y-1.5,w*.72,2.86)
  }else for(let i=0;i<5;i++){
   const u=x+sin(i*4)*w*.48,b=y-cos(i*3.78)*w*.21-1
   const f=season===2?'#ffcf60':i%2?'#fff7dc':'#ffb2ae'
   for(let j=0;j<5;j++){
    const a=j*TAU/5
    dot(g,f,u+cos(a)*1.42,b+sin(a)*1.42,1.48,1,a)
   }
   dot(g,'#f59526',u,b,1)
  }
 }
}
function approach(g,snow){
 const cols=snow?['#eff7ff','#d2e7fe','#c8d5e600']:['#edc688','#d5ac74','#cea26400']
 poly(g,bar(g,221,61,...cols),208,292,240,301,284,344,279,367,223,343)
 poly(g,band(g,293,31,cols[0],cols[1]),0,295,31,279,32,322,0,328)
 for(let i=0;i<80;i++){
  const x=i%2?12+sin(i*39)*15:233+grain(i)*38,y=(i%2?305:315)+(i%2?-.56:.7)*(x-(i%2?10:225))
  dot(g,i%3===0?'#78493833':'#fff7dc66',x,y+23*grain(-i)-11,.28+grain(i)*1.5,.57,i%2?-.3:.43)
 }
}
function arch(g){
 // Cut stone voussoirs radiate from the spring of the arch. Preserve the stream below.
 const archPoint=(a,w,h)=>[114-cos(a)*w,378-h*sin(a)]
 const outline=(w,h)=>{
  for(let i=0;i<=40;i++)g.lineTo(...archPoint(PI*i/40,w,h))
 }
 g.beginPath();g.moveTo(12,318);g.lineTo(16,353);g.lineTo(48,378)
 outline(50,32)
 g.lineTo(184,377);g.lineTo(218,354)
 for(let i=221;i>=12;i-=3)g.lineTo(i,bank(i))
 g.closePath();g.fillStyle=bar(g,47,134,'#685144','#2d2330','#161f28','#57443f');g.fill()
 for(let i=0;i<19;i++){
  const a=i/19*PI
  const [x,y]=archPoint(a,55,42),[u,v]=archPoint(a+.07,50,32)
  line(g,'#0c172268',1.32,x,y,u,v)
 }
 g.save();g.beginPath();g.moveTo(12,bank(12));g.lineTo(14,352);g.lineTo(49,377)
 outline(55,42)
 g.lineTo(176,377);g.lineTo(221,354)
 for(let i=221;i>=12;i-=3)g.lineTo(i,bank(i))
 g.closePath();g.fillStyle='#614e41';g.fill();g.clip()
 for(let j=0;j<8;j++){
  const dy=j*8.1-3
  stonework(g,a=>bank(a)+dy,j%2?3:9,226,13,7.9,rock,102*j,.72)
 }
 const shade=[]
 for(let a=12;a<225;a+=4)shade.push(a,bank(a)+4)
 line(g,'#3926334c',13,...shade);line(g,'#35233567',5,...shade)
 // Reflect cooler light near the water.
 rect(g,band(g,334,43,'#13336700','#102a506e'),5,334,228,44)
 g.restore()
 for(let i=0;i<17;i++){
  const a=i/17*PI,b=(i+1)/17*PI-.005
  const key=i===8
  const [x,y]=archPoint(a,66,key?55:52),[u,v]=archPoint(b,66,key?55:52)
  const [r,q]=archPoint(b,55,key?40:42),[m,n]=archPoint(a,55,key?40:42)
  const p=[x,y,u,v,r,q,m,n]
  poly(g,'#644631',...p)
  slab(g,p,key?'#fff1c9':trim[floor(grain(i+76)*6)],832+i,.85)
  line(g,'#ffecbc',.89,x,y,u,v)
 }
}
function ivy(g,x,y,h,season,seed){
 for(let j=0;j<4;j++){
  const a=x+4*j-5,w=(j%3?1:.58)*h
  for(let i=0;i<w/2;i++){
   const f=i*4.22+seed+j,u=a+sin(f)*2,v=y+2*i+sin(j+f)*2
   const size=2.45*(1-.43*i*2/w)
   if(season===3){
    if(i<2)dot(g,'#f6fdff',u,v,3,1.95)
    if(i===1)poly(g,'#cde9ffee',u-1,v+1,u,v+6+j*2,u+1,v+1)
   }else{
    const d=sin(f)*.84
    dot(g,'#292d1972',u+.62,v+1.56,size*1.6,size*.88,d)
    const f0=season===2?['#923019','#e7791d','#c44817','#ffd154']:['#356111','#87a212','#567409','#bdcc2a']
    dot(g,f0[(j+i)%4],u,v,size*1.36,size*.85,d)
    dot(g,'#fff78088',u-.46,v-.7,size*.83,size*.28,d)
    if(i%4===2&&season===0)dot(g,'#ffc7c3',u,v,1.64)
   }
  }
 }
}
function turret(g,x,y,snow){
 pier(g,x,y,18,41,snow)
 rect(g,bar(g,x-7,14,'#faf3be','#8a5f3e','#a07d58','#3f3429'),x-7,y-42,14,18)
 dot(g,'#493a2d',x,y-35.7,5.21,6)
 rect(g,'#493a2d',x-5.2,y-36,10.4,10)
 dot(g,'#ffc145',x,y-35,4.27,5.68)
 rect(g,band(g,y-36,9,'#ffc145','#ffe783','#fffbdd'),x-4.2,y-36,8.4,8.2)
 line(g,'#724526',1.25,x,y-40,x,y-28)
 line(g,'#724526',1.25,x-4,y-34,x+4,y-34)
 for(const a of [-9,7])rect(g,bar(g,x+a,3.8,'#ffe9b5','#d3985a','#765643'),x+a,y-44,3.82,22)
 for(const d of [-45,-24])slab(g,[x-12,y+d-2,x+12,y+d-2,x+12,y+d+1.35,x-12,y+d+1.35],'#e6bd89',d)
 poly(g,'#2d3d2d',x-15,y-48,x,y-70,x+15,y-48,x+10,y-44,x-12,y-44)
 for(let j=0;j<4;j++){
  const w=6+j*3.02,Y=y-60+j*4
  poly(g,bar(g,x-w,2*w,'#34785a','#8ab761','#4c9b76','#1d604d','#183c39'),x-w,Y,x,Y-11,x+w,Y,x+w-3,Y+1.6,x-w+3,Y+1.6)
  line(g,'#183c32cc',.9,x-w,Y,x-w+3,Y+1.6,x+w-3,Y+1.6,x+w,Y)
 }
 line(g,'#ffc253',1.2,x-14,y-47,x,y-71,x+14,y-47)
 dot(g,'#bb7424',x,y-70,2.4);dot(g,'#ffdf68',x-.65,y-71,1.54)
 if(snow){
  line(g,'#c9e6ff',3.6,x-14,y-49,x,y-70,x+10,y-55)
  line(g,'#fff',2.55,x-14,y-50,x,y-71,x+4,y-65)
  line(g,'#fff',2.3,x-11,y-26,x+11,y-26)
 }
}
function bridgeLamps(l){
 const base=l===3?[]:[[36,ridge(36)-36],[224,ridge(224)-36]]
 if(l===1)return base
 base.push([83,ridge(83)-36],[177,ridge(177)-36])
 if(l===2)base.push([22,bank(22)-34],[210,bank(210)-34])
 base.push([69,bank(69)-35],[163,bank(163)-35])
 return base
}
function facade(g,l,season){
 const snow=season===3
 arch(g)
 stonework(g,bank,11,223,17,5.9,trim,207,.88)
 coping(g,true,l,snow)
 rail(g,true,l,snow)
 for(const [a,w] of [[51,1],[177,-1]]){
  const h=376-bank(a),u=a+w*.5
  pier(g,u,373,l>1?18:13,h-2,snow)
  pier(g,u,378,l>1?23:18,8,snow)
  ivy(g,u-w*4,bank(a)-3,l>1?38:23,season,a)
  if(l>1)ivy(g,a-w*14,bank(a-w*14)-4,24,season,a)
 }
 if(l>1)for(const a of [86,143])ivy(g,a,bank(a)-3,13,season,a)
 if(l===3){
  for(const a of [29,203]){
   turret(g,a,bank(a)+12,snow)
   ivy(g,a-6,bank(a)+3,18,season,a)
  }
  // Milk-drop crest, cast in brass.
  dot(g,'#503625',114,312.75,9.7,10.45)
  dot(g,bar(g,104,19,'#a46127','#fff384','#f29b23','#9c682d'),114,312,9.3,9.77)
  dot(g,'#145946',114,312,7.02,7.43)
  dot(g,'#fffdde',114,313.61,3.38,3.29)
  poly(g,'#fffde3',110.65,313.61,114,306.15,117.35,313.61)
 }
 if(snow)for(const a of [18,71,115,164,216])dot(g,'#fff',a,bank(a)-5,6,2.27)
 for(const [a,b] of bridgeLamps(l))if(b>=bank(a)-37)lamp(g,a,b,.97,snow)
 bankPlants(g,season)
}

function bicycle(g,e){
 if(e.busy||e.s.story?.id===12||e.c.rain>.72||e.c.night>.8||e.c.snow>.6||e.reduce)return
 // A local on a bicycle, distinct from the real coloured cargo fleet and route labels.
 const t=e.t,lap=(t+4)%23
 if(lap>9)return
 const v=lap/9,dir=(floor((t+4)/23)+e.s.day)%2?1:-1
 const x=dir===1?v*246:246-v*246,angle=v*246/5.25
 g.save();g.translate(x,road(x)+4)
 g.globalAlpha*=clamp(min(v,1-v)*9)
 g.scale(dir,1);g.rotate(dir*(x-110)*.00381)
 dot(g,'#3728274d',3,0,18,2.18)
 for(const a of [-8,8]){
  dot(g,'#abdad23a',a,-5,5.1)
  for(let j=0;j<4;j++){
   const r=angle+j*PI/4,u=cos(r)*5,q=sin(r)*5
   line(g,'#f2e5c6',.48,a-u,-5-q,a+u,-5+q)
  }
  g.beginPath();g.arc(a,-5,5,0,TAU);g.strokeStyle='#463234';g.lineWidth=1.42;g.stroke()
  dot(g,'#706a52',a,-5,1.08)
 }
 line(g,'#cf4723',1.57,-8,-5,-2,-13,5,-13,-8,-5,0,-5,6,-11)
 line(g,'#78523b',1.32,-1,-6,-3,-14)
 line(g,'#523933',1,8,-5,4,-17,7,-18)
 dot(g,'#6f422c',-3,-14,3,1)
 for(const a of [-1,1]){
  const u=cos(angle)*a,y=-6+sin(angle)*3*a
  line(g,a>0?'#31537a':'#313650',2.24,-2,-15,3+u,-11,3*u,y)
  line(g,'#452827',1.75,3*u,y,3*u+2,y+.6)
 }
 const b=wave(angle*2)*.6
 line(g,bar(g,-4,8,'#096e50','#218e65','#52b569'),6.2,-2,-17,1,-22+b)
 line(g,'#ffe29a',.88,-4.14,-17.5,0,-15.24)
 const scarf=sin(4.65*t)
 poly(g,'#ff9729',0,-23,-6,-24+scarf,-12,-21-scarf,-11,-23-scarf,-13,-25-scarf,-6,-26+scarf,1,-24.51)
 line(g,'#ffbf39',.56,-1,-23.88,-6,-25+scarf,-10,-24-scarf)
 line(g,'#efab6e',1.91,1,-21+b,4,-17,6,-17.63)
 line(g,'#37b087',2.52,1,-21+b,2.04,-19.57+b)
 dot(g,'#ffd991',6.11,-17.83,1.03)
 dot(g,'#834a28',1,-26+b,3.7)
 dot(g,'#ffd59c',2,-25.6+b,3.28)
 dot(g,'#ffd089',-.76,-25.13+b,.94,1.15)
 dot(g,'#ffbe7c',5.04,-24.75+b,.79,.66)
 dot(g,'#ee935f',2.39,-24.62+b,.86,.42)
 dot(g,'#492d23',3.7,-25.6+b,.46,.73)
 dot(g,'#fff8e6',3.52,-25.92+b,.16)
 line(g,'#915024',.34,3.15,-23.64+b,4.04,-23.33+b,4.56,-23.84+b)
 dot(g,'#ffc045',1,-28+b,3.8,2.5)
 line(g,'#ae471b',.72,-2.47,-27.97+b,4.36,-27.97+b)
 dot(g,'#ffd260',1.45,-27.03+b,5.65,.71)
 dot(g,'#fff4ad',1.27,-27.31+b,4.96,.26)
 poly(g,'#c58442',6,-16.71,13,-16.71,12,-11.37,7,-11.37)
 for(let j=0;j<3;j++)line(g,'#81411f',.56,6.7,-16+j*1.71,12.42,-16+j*1.71)
 dot(g,'#b31f16',9,-17.23,1.68);dot(g,'#d6c542',11.4,-17.26,1.22)
 dot(g,'#ffb282',8.28,-17.91,.47)
 dot(g,'#86a235',9.78,-19.15,1.17,.48,-.36)
 g.restore()
}
function current(g,e){
 const {t}=e
 g.save();g.scale(1,.37)
 light(g,112,365/.37,70,'#051729d7','#07345091','#094c6700')
 g.restore()
 for(let i=0;i<19;i++){
  const u=(i*.213+t*.34)%1,side=i%2?1:-1
  const x=113+side*(19+grain(i)*33)-u*16,y=354+u*48+grain(i)*4
  if(y<373&&abs(x-114)>29)continue
  g.save();g.globalAlpha*=.6*sin(PI*u)
  line(g,i%2?'#9ae7ef':'#d5eafa',.35+.51*u,x-6*u,y,x,y-.65,x+u*7,y+.24)
  g.restore()
 }
}
function bridgeMotion(g,e,l){
 const {t,c,s,runs}=e
 for(const a of [52,177]){
  for(let j=0;j<3;j++){
   const u=(t*.63+j/3)%1
   g.save();g.globalAlpha*=.86*(1-u)
   g.beginPath();g.ellipse(a-4*u,376+u*8,13+u*9,3.1+u*2,.03,.32,PI*.88)
   g.lineWidth=.71+.6*(1-u);g.strokeStyle='#daffff';g.stroke();g.restore()
  }
 }
 if(l===3){
  for(const a of [29,203])pennant(g,a,bank(a)-59,1.07,t,c,'#15935d')
  bunting(g,29,bank(29)-45,174,12,t,c,true)
 }
 if(c.rain>.1){
  for(let i=0;i<14;i++){
   const a=grain(i)*198+20,b=road(a)+8*grain(-i),p=(i*.33+t*1.35)%1
   dot(g,'#ffefd979',a,b,.5+4*p,.46*(1-p))
  }
 }
 if(s.story?.id===12){
  // The village closure remains legible in front of the new stonework.
  g.save();g.translate(186,336);g.rotate(.14)
  for(const a of [-17,17]){
   rect(g,bar(g,a,4,'#ac6c30','#653718'),a,-21,4,25)
   dot(g,'#dc3315',a+2,-20,2.75)
   dot(g,wave(t*5)>.55?'#ffe491':'#982515',a+1.72,-20.3,1.94)
  }
  rect(g,'#864c26',-23,-18,49,12)
  rect(g,'#fcffe0',-23,-18,49,10)
  for(let i=0;i<4;i++){
   const x=-22+i*12
   poly(g,'#d43b20',x,-8,x+5,-18,x+11,-18,x+6,-8)
  }
  g.restore()
 }else if(runs.some(j=>j.type==='order'))pennant(g,222,ridge(222)-47,.88,t,c,'#ffa917')
}
function bridgeLight(g,e,l){
  const {t,dim}=e
  for(const [x,y] of bridgeLamps(l))halo(g,x,y,19,dim*(.9+.1*sin(x+3*t)))
  if(l===3){
   for(const a of [29,203])halo(g,a,bank(a)-22,25,dim)
   for(let i=1;i<15;i++)halo(g,29+174*i/15,bank(29)-42+48*i/15*(1-i/15),8,dim)
  }
  for(const a of l===1?[47,203]:[45,85,166,212])lamplight(g,a,road(a),25,7,dim*.55)
  if(dim>.1){
   g.save();g.globalAlpha*=dim*.72
   for(let i=0;i<12;i++){
    const u=grain(i),x=74+sin(i*4.9+t*3)*4-i*1.1,y=378+i*3.2
    dot(g,i%2?'#ffd56f':'#ffed99',x,y,(.5+7*u)*wave(t*4+i)+1,.43+u*.42)
    if(l>1)dot(g,'#f4bf52',x+63,y+4,1+4*wave(2*t+i),.67)
   }
   g.restore()
  }
}
function bridgeStage(g,e,l){
 if(!l)return
 if(e.light)return bridgeLight(g,e,l)
 const {season}=e,key=l+'-'+season
 current(g,e)
 cache(g,'deck'+l,key,[0,213,285,160],a=>{
  stoneRoad(a,l,season===3)
  for(const [x,y] of bridgeLamps(l))if(y<bank(x)-37)lamp(a,x,y,.85,season===3)
 })
 bicycle(g,e)
 cache(g,'arch'+l,key,[0,219,280,168],a=>facade(a,l,season))
 bridgeMotion(g,e,l)
}
function bridge(g,e){
 const {level,p,busy}=e
 if(!busy)return bridgeStage(g,e,level)
 // Both approaches grow with real deliveries. No time-based completion.
 const span=(p===1?0:1-p)*(level===2?64:79)
 if(level&&span){
  g.save();g.beginPath();g.rect(114-span,188,span*2,240);g.clip()
  bridgeStage(g,e,level);g.restore()
 }
 g.save();g.beginPath();g.rect(0,188,114-span+.38,240);g.rect(114+span-.38,188,168-span,240);g.clip()
 bridgeStage(g,e,level+1);g.restore()
 if(p<1)for(const dir of [-1,1]){
  const x=114+dir*span,y=ridge(x)
  if(e.light){
   halo(g,x,bank(x)-40,16,e.dim*(.9+.1*sin(3*e.t+x)))
   continue
  }
  const post=(a,start,end)=>{
   rect(g,bar(g,a-2.52,5.04,'#8c4d27','#efbd6a','#88441e'),a-2.52,start,5.04,end-start)
   dot(g,'#ffe197',a,start,2.57,1.14)
   for(let j=0;j<2;j++)rect(g,'#725c4f',a-2.54,start+4+1.7*j,5.08,1)
  }
  post(x,y-27,y+21)
  {
   const top=bank(x)+7,tip=top+3.7
   poly(g,bar(g,x-dir*18,dir*20,'#ae6b36','#fad583'),x+dir*2,y+3,x-dir*14,y+20,x-dir*14,tip+11,x+dir*2,top)
   for(let j=0;j<4;j++){
    const a=x-dir*(j*4-1)
    line(g,'#64371f',.71,a,y+3+j*4,a,top+j*3.85)
   }
  }
  post(x,bank(x)-31,361)
  post(x+dir*19,bank(x)-25,358)
  line(g,'#904d25',3,x,bank(x)-29,x+dir*19,bank(x)-20)
  line(g,'#f2b758',1.4,x,bank(x)-30,x+dir*19,bank(x)-21)
  const a=x+dir*10
  lamp(g,x,bank(x)-40,.72,false)
  scaffold(g,a-20,364,44,.91,{...e,t:e.t+dir*1.09})
 }else if(!e.light)scaffold(g,94,361,44,.92,e)
}


// Фруктовый сад. The fruit crates, stacked winter stores and hinged ventilator
// follow this farm's stock and current jobs. The small trees use articulated cutouts.
function crate(g,x,y,k,full,snow=false,shadow=true){
 g.save();g.translate(x,y);g.scale(k,k)
 if(shadow)dot(g,'#34231667',3,.7,16,3.3)
 poly(g,'#7b3c20',-13,-11,-8,-16,14,-16,10,-11)
 poly(g,'#59341f',-11,-11,-8,-14,11,-14,9,-11)
 poly(g,bar(g,10,5,'#a05627','#693018'),10,-11,14,-16,14,-4,10,0)
 if(full)for(let i=0;i<15;i++){
  const X=(i%5)*3.8-8+sin(i*2.3),Y=-14.8+floor(i/5)*2.2-cos(i*4)*.72
  dot(g,i%2?'#af1522':'#8f091f',X,Y,2.7)
  dot(g,'#e62919',X-.56,Y-.71,1.96)
  dot(g,'#fff4b5',X-1.1,Y-1.27,.69)
  if(i%4===0){
   line(g,'#493417',.44,X,Y-1,X+.66,Y-4.33)
   dot(g,'#74991d',X+2,Y-4,1.66,.88,-.33)
  }
 }
 for(let i=0;i<3;i++){
  const Y=-3.73*(i+1)
  rect(g,band(g,Y,3.76,'#ffe3a1','#c88241','#803a20'),-13,Y,23,3.76)
  rect(g,'#d29852',-12,Y+.4,1.8,3.72)
  rect(g,'#ba793a',6.85,Y+.4,1.8,3.72)
  for(const X of [-11,7.64])dot(g,'#5d2918',X,Y+1.55,.55)
 }
 if(snow&&!full)line(g,'#f3fbff',2.73,-12,-11,9,-11,13,-15)
 g.restore()
}
function fruitCrest(g,x,y,k){
 g.save();g.translate(x,y);g.scale(k,k)
 dot(g,'#5b3a20',0,1.5,14.6)
 dot(g,bar(g,-14,28,'#fae5a2','#ffc85a','#db8a2b'),0,0,14.3)
 dot(g,'#fff4ce',0,0,12.5)
 for(const a of [-1,1]){
  line(g,'#663814',1.16,a*5.36,2,1.5,-8.4)
  dot(g,'#ab1423',a*5,4,4.43)
  dot(g,'#ef331b',a*5-.47,3,3.36)
  dot(g,'#ffeecf',a*5-1.34,2,1.1)
 }
 dot(g,'#327b30',-2.36,-7.86,5.61,2.12,.13)
 dot(g,'#86ba34',-2.27,-8.73,4.85,1.1,.15)
 g.restore()
}
function fence(g,left,right,y,dy,snow,half=false){
 const n=max(2,floor((right-left)/29))
 const yAt=i=>y+dy*i/n+2*sin(PI*i/n)
 const xAt=i=>left+(right-left)*i/n
 for(let i=0;i<n;i++){
  const x=xAt(i),a=yAt(i),u=xAt(i+1),b=yAt(i+1)
  line(g,'#3e392137',4.32,x+1,a+1.4,u+2,b+1.4)
  if(half&&i%2===0)continue
  for(const h of [5,13]){
   const A=a-h,B=b-h
   line(g,'#634627',3.92,x,A,u,B)
   line(g,'#ecc889',2.67,x,A-.42,u,B-.42)
   line(g,'#fff2c7',.92,x,A-1.27,u,B-1.27)
   if(snow)line(g,'#fff',2.57,x,A-2,u,B-2)
  }
 }
 for(let i=0;i<=n;i++){
  const x=xAt(i),a=yAt(i),h=i===0||i===n?21:18
  dot(g,'#32271359',x+3,a+.33,6.42,2.11)
  rect(g,bar(g,x-2.75,5.5,'#ad713d','#f8cf89','#81522a'),x-2.75,a-h,5.5,h)
  dot(g,snow?'#fff':'#ffdfad',x,a-h,2.87,snow?2.08:1.39)
  for(const d of [5,13])dot(g,'#87613b',x,a-d,.74)
 }
}
function greenHouse(g,p,snow){
 g.save();g.translate(1225,848)
 dot(g,'#26331958',9,0,63,11)
 // Stone plinth and slim, enamelled iron frame of a fruit conservatory.
 for(let j=0;j<2;j++)stonework(g,()=>-12+6*j,-50,50,11-j,6,rock,130+j)
 const h=45
 for(const a of [-48,-30,-12,12,30,48]){
  const H=-12-h*clamp(p*2.82)
  line(g,'#28452b',3.62,a,H,a,-11)
  line(g,'#8bd698',1.21,a-.7,H,a-.7,-11)
 }
 if(p>=.24){
  rect(g,band(g,-58,49,'#386556','#487838','#b5ac44'),-48,-57,96,46)
  for(let j=0;j<28;j++){
   const x=-44+grain(j)*87,y=-20-grain(-j)*21
   dot(g,j%2?'#497012':'#96b82f',x,y,4,2.28,j)
   dot(g,j%2?'#ed6422':'#ffc43c',x+2,y+1,2.4)
  }
  for(const a of [-41,-23,24,42])crate(g,a,-12,.53,true)
  rect(g,grad(g,-44,-55,13,-11,'#ceffffbb','#87e0ee55','#3988b15c','#cbfbfc78'),-48,-57,96,46)
  for(const a of [-48,-30,-12,12,30,48]){
   line(g,'#1c5347',3.21,a,-56,a,-11)
   line(g,'#aff0c9',1.08,a-.71,-56,a-.71,-11)
  }
  line(g,'#1a5b4c',2.22,-48,-35,48,-35)
  line(g,'#aff0c9',.88,-48,-36,48,-36)
  rect(g,'#174135',-9,-42,18,42)
  for(const a of [-7.5,.75]){
   rect(g,band(g,-40,40,'#90d6bf','#256557','#14714d'),a,-40,6.75,39)
   rect(g,'#b9f4e6',a+1,-39,4.55,18)
  }
  dot(g,'#ffd972',-1.88,-17,1)
 }
 if(p>=.44){
  poly(g,'#307954',-56,-54,-36,-79,36,-79,56,-54)
  for(let i=0;i<6;i++){
   const x=-55+110/6*i,a=-36+i*12
   poly(g,grad(g,a,-78,x+14,-56,'#5d9ca3','#d7f7ef','#65afbd','#399289'),x,-55,a,-78,a+11,-78,x+17,-55)
   line(g,'#175f46',1.75,x,-55,a,-78);line(g,'#bce0bc',.69,x+.74,-55,a+.74,-78)
  }
  line(g,'#114e37',4.11,-55,-55,55,-55)
  line(g,'#8ac89c',1.29,-55,-56,55,-56)
  line(g,'#135337',3.27,-36,-78,36,-78)
  if(snow){
   line(g,'#caedff',5.18,-54,-57,54,-57)
   line(g,'#fff',4.88,-54,-58,18,-58)
   line(g,'#f6fcff',5.28,-36,-79,36,-79)
  }
  for(const a of [-36,36]){
   dot(g,'#ca8d28',a,-80,2.51)
   dot(g,'#ffe091',a-.63,-81,1.68)
  }
 }
 if(p>=.74){
  poly(g,'#216a45',-19,-47,0,-70,19,-47)
  line(g,'#f7ebb7',2.7,-18,-49,0,-71,18,-49)
  fruitCrest(g,0,-53,.66)
  for(const a of [-20,20])lamp(g,a,-30,.64,snow)
  if(!snow)for(const a of [-45,40])ivy(g,a,-53,18,1,a)
 }
 g.restore()
}
function harvestCart(g,x,y,snow,full,roll=0){
 g.save();g.translate(x,y)
 dot(g,'#46252059',1,0,21,4.2)
 line(g,'#694623',2.19,-18,-9,29,-12)
 crate(g,0,-7,1.32,full,snow,false)
 for(const a of [-11,9]){
  dot(g,'#6d4524',a,-5.6,6.62);dot(g,'#f9cd80',a,-5.6,5.1)
  dot(g,'#c18141',a,-5.6,3.7)
  for(let j=0;j<3;j++){
   const x=cos(j*PI/3+roll)*4,y=sin(j*PI/3+roll)*4
   line(g,'#874920',.77,a-x,-5.6-y,a+x,-5.6+y)
  }
  dot(g,'#44331e',a,-5.6,1.27)
 }
 g.restore()
}
function cherryTree(g,im,x,y,w,season,small=false){
 g.save();g.translate(x,y)
 g.save();g.scale(1,.28)
 light(g,w*.117,0,w*.47,'#1f2b1aae','#2033155a','#213e1c00')
 g.restore()
 dot(g,'#592e1a66',1,0,w*.24,w*.043)
 if(im){
  const cw=im.width/2,ch=im.height/2,cut=season===0||season===2?1:4
  const u=cw*(season%2)+cut,v=season>=2?ch-10:0
  g.drawImage(im,u,v,cw-2*cut,ch-28,-w*.459,-w*.895,w,w*.952)
 }else{
  // Show a local silhouette on the first cold-cache frame or if an image cannot load.
  const f=[['#f59dba','#fff4ec'],['#3e710c','#c4df4d'],['#a32f12','#ffc533'],['#6696b0','#fff']][season]
  line(g,'#875127',w*.065,0,0,0,-w*.62)
  for(let i=0;i<11;i++){
   const a=TAU*i/11,x=cos(a)*w*.23,y=(-.55+sin(a)*.16)*w
   dot(g,band(g,y-w*.14,w*.35,f[1],f[0]),x,y,w*.22,w*.19)
  }
 }
 if(!small&&season!==3)for(let j=0;j<13;j++){
  const u=sin(j*7)*w*.169,b=cos(j*4)*w*.039
  dot(g,season===0?'#ffc9db':season===1?'#95b732':'#ea8529',u,b,1.84,1,j)
 }
 g.restore()
}

function gate(g,snow){
 for(const a of [1159,1216]){
  dot(g,'#41321e61',a+3,951,8.41,2.76)
  rect(g,bar(g,a-3,6,'#754427','#deb66d','#834620'),a-3,901,6,49)
  lamp(g,a,894,.87,snow)
 }
 for(let j=0;j<2;j++){
  const y=905+6*j
  line(g,'#733e24',4.47,1153,y,1222,y)
  line(g,'#f0c580',2.22,1153,y-1,1222,y-1)
  if(snow)line(g,'#f3feff',3,1153,y-3,1222,y-3)
 }
 fruitCrest(g,1187.5,908,1)
}
function hive(g,x,y,snow){
 g.save();g.translate(x,y)
 dot(g,'#3a241943',3,.28,16,3.7)
 rect(g,'#764224',-9,-10,3,9);rect(g,'#764224',6,-10,3,9)
 for(let i=0;i<4;i++)rect(g,band(g,-6-5*i,5,'#ffdd6d','#c87124','#8b3e17'),-11,-6-5*i,22,5)
 rect(g,'#694427',-5,-8,10,2)
 poly(g,'#17664b',-14,-20,0,-30,14,-20,14,-18,-14,-18)
 line(g,snow?'#fff':'#87b850',2.13,-14,-21,0,-30,14,-21)
 g.restore()
}
function orchardLayer(g,season,n,p,im,ground){
 const snow=season===3
 if(ground){
  const h=ground.height/2
  g.drawImage(ground,0,snow?h:0,ground.width,h,949,745,523,271)
 }else dot(g,snow?'#c5d9e8':'#8aad2b',1214,905,217,103)
 const first=n>0?1:.31+p*.69,second=n>1?1:n===1?p:0,third=n>2?1:n===2?p:0
 if(second){
  cherryTree(g,im,1049,875,104*second,season,true)
  cherryTree(g,im,1370,855,104*second,season,true)
  if(third<.45)cherryTree(g,im,1212,841,(83-54*third)*second,season,true)
 }
 if(third>0)greenHouse(g,third,snow)
 cherryTree(g,im,1129,908,143*first,season)
 cherryTree(g,im,1305,900,146*first,season)
 if(second>.6){
  hive(g,1089,918,snow)
  // A ladder leans into the branches at harvest.
  if(!snow){
   line(g,'#81502c',3.8,1303,907,1273,839)
   line(g,'#81502c',3.8,1320,909,1290,839)
   for(let j=0;j<9;j++){
    const a=1301-j*3.37,b=900-7.4*j
    line(g,'#754222',2.9,a,b,a+16,b+1)
    line(g,'#edba6b',1.87,a,b-.86,a+16,b+.18)
   }
   line(g,'#ffd088',1.49,1302,906,1272,839)
   line(g,'#ffd088',1.49,1319,908,1289,839)
  }
 }
 const left=second>.55?1010:1067,right=second>.55?1402:1342
 fence(g,left,1159,932,18,snow,first<.6)
 fence(g,1216,right,950,-17,snow,first<.6)
 for(const [x,y] of [[left+6,936],[left+28,941],[1132,952],[1370-Number(!second)*54,945],[right-6,939],[1238,954]])borderFlowers(g,x,y,.84,snow,x%3===0)
 if(first>.8)gate(g,snow)
 if(third>0){
  cherryTree(g,im,1009,959,114*third,season)
  cherryTree(g,im,1412,955,119*third,season)
 }
 else if(first>.56){
  cherryTree(g,im,1010,920,57,season,true)
  cherryTree(g,im,1413,919,64,season,true)
 }
}
function cherryBoughs(g,e){
 const {season,t,c}=e
 if(season===1){
  const wind=.19+.11*(c.wind||0)
  for(const [x,y] of [[1087,848],[1151,844],[1181,836],[1259,842],[1313,833],[1350,838]]){
   const swing=wind*sin(2.76*t+x)+.09*sin(t*1.33)
   g.save();g.translate(x,y);g.rotate(swing)
   dot(g,'#5d930d',-2,-1,3.89,1.42,-.21)
   dot(g,'#a9cb1b',2.43,-.41,3.01,1.32,.33)
   for(const a of [-1,1]){
    const u=a*2.31,v=a+7.43
    line(g,'#4b661c',.68,0,0,u,v)
    dot(g,'#7a0a16',u,v,2.64,2.88)
    dot(g,'#ce2012',u-.64,v-.5,2.08,2.24)
    dot(g,'#ff6746',u-.92,v-1.19,1.26,.91)
    dot(g,'#fffccb',u-1.03,v-1.33,.72,.61)
   }
   g.restore()
  }
 }else if(season===3&&!e.reduce){
  // A few clumps shake loose from the snow-laden branches.
  const u=(t%13)/2.7
  if(u>=1)return
  g.save();g.globalAlpha*=(1-u)*.8
  for(let i=0;i<7;i++){
   const x=1270+u*(i*4-7),y=833+(44+i*7)*u*u
   dot(g,'#f2ffff',x,y,2.3*(1-u)+.8,1.53+u)
  }
  g.restore()
 }
}
function pollinators(g,e){
 const {t,season,c}=e
 if(c.night>.77||c.snow>.23||c.rain>.45)return
 if(season===0||season===2)for(let i=0;i<15;i++){
  const x=i%2?1134:1306,u=(grain(i)+t*.178)%1
  const X=x+49*sin(i*34)+13*sin(t*2+i*11)+u*17*(c.wind||0),Y=817+102*u+grain(i)*11
  g.save();g.globalAlpha*=min(1,5*sin(PI*u))
  dot(g,season===0?'#fff6fc':'#ffce59',X,Y,2.3,.7+wave(t*3.4+i),i+2*t)
  g.restore()
 }
 if(season>1)return
 for(let i=0;i<(e.level>1?6:2);i++){
  const a=i*6.8+.83*t,u=i%2?1306:1117
  const x=u+52*sin(a)+5*sin(a*7.1),y=839+34*cos(2.19*a)+5*cos(4*a)
  g.save();g.translate(x,y);g.rotate(.47*cos(a))
  if(cos(a)<0)g.scale(-1,1)
  dot(g,'#4d2813',0,0,3.35,1.91);dot(g,'#ffbc22',.2,0,2.25,1.86)
  line(g,'#542917',.77,-.65,-1.47,-.65,1.47)
  dot(g,'#432417',2.52,-.4,1.38,1.5)
  dot(g,'#fff',2.85,-.89,.36)
  for(const d of [-1,1])dot(g,'#fffef2cf',d,-1.17-1.49*wave(28*t+i),1.18,1.66,d*.47)
  g.restore()
 }
}
function orchard(g,e){
 const {s,t,busy,level,c,p,season,runs,dim}=e,snow=season===3
 const first=level>0||p===1
 const processing=runs.some(j=>j.type==='make'&&Dairy.products[j.lot?.p??j.p]?.needs.includes('fruit'))
 const shipped=runs.find(j=>(j.type==='order'||j.type==='sale')&&Dairy.products[j.p]?.needs.includes('fruit'))
 const house=level===3||level===2&&p>=.74
 if(e.light){
  if(first){
   for(const x of [1159,1216])halo(g,x,894,22,dim)
   lamplight(g,1188,949,42,16,dim*.82)
  }
  if(house){
   for(const a of [-20,20])halo(g,1225+a,818,15,dim)
   lamplight(g,1224,850,41,12,dim*.68)
   g.save();g.globalAlpha*=dim*.82
   for(const a of [-38,-21,21,38])rect(g,band(g,792,44,'#ffe88030','#ffbc4284','#ffd16942'),1217+a,792,15,44)
   g.restore()
  }
  return
 }
 const im=art('orchard'),ground=art('ground')
 // The grass and the separate crowns are reusable at the current camera density.
 const phase=busy ? .15+.85*p : 0
 cache(g,'orchard',[season,level,phase,!!im,!!ground].join('.'),[946,741,531,252],
  b=>orchardLayer(b,season,level,phase,im,ground))
 if(first){
  const qty=min(6,Math.ceil((s.supplies?.fruit?.qty||0)/2))
  for(let i=0;i<min(level*2,max(2,qty+1));i++){
   const x=1242+i%2*21-2*floor(i/2),y=927-floor(i/2)*13
   crate(g,x,y,1.11,i<qty,snow,i<2)
  }
  if(c.night<.71&&c.rain<.7){
   const role=season===1?'pick':'prune'
   worker(g,1280,899,1.26,t,role,snow?'#da482b':'#faae35',snow)
   if(level>=2){
    g.save();g.translate(1145,895);g.scale(-1,1)
    worker(g,0,0,1,t+.91,role,'#5780ad',snow)
    g.restore()
   }
  }
  if(shipped){
   const f=clamp((Dairy.now(s)-shipped.start)/max(1,shipped.end-shipped.start))
   harvestCart(g,1239-44*f,868+20*f+.57*sin(t*8),snow,true,-8.61*f)
  }else if(level===3)harvestCart(g,1214,878,snow,qty>0)
  cherryBoughs(g,e)
  pollinators(g,e)
 }
 if(house){
  const d=processing?5+3*wave(t*2):!snow&&c.rain<.1?3:0
  if(d){
   poly(g,'#24584d',1239,774,1250,774,1257,783,1246,783)
   poly(g,'#bce8ec',1239,774,1250,774,1257,783-d,1246,783-d)
  }
  if(processing&&!e.reduce)for(let i=0;i<4;i++){
   const f=(t*.47+i*.25)%1
   g.save();g.globalAlpha*=.58*sin(PI*f)
   light(g,1251+f*10*(c.wind||0),780-f*17,1.5+7*f,'#fffffa','#fcfcf900')
   g.restore()
  }
  glint(g,1199,784,4.6,(1-(c.clouds||0))*(1-dim)*wave(t*1.73)**9)
 }
}

// Солнечная станция. The corners follow each of the two eligible factory rooflines.
// Perspective is bilinear. Wires, mullions, highlights and precipitation share the grid.
function arrays(works,hour){
 const a=works===2?
  [[986,339,1068,334,1079,374,1007,379],[1156,313,1206,309,1233,365,1193,366]]:
  [[979,356,1086,353,1092,391,990,393],[1179,343,1224,342,1245,384,1213,384]]
 const u=clamp((hour-8)/11),yaw=sin((u-.5)*PI)*12,tilt=8*sin(u*PI)
 a.push([916+yaw*.6,212+tilt,995+yaw*.6,212+tilt,1001,261,907,261])
 return a
}
function onPanel(a,u,v){
 return [mix(mix(a[0],a[2],u),mix(a[6],a[4],u),v),mix(mix(a[1],a[3],u),mix(a[7],a[5],u),v)]
}
function rack(g,a,columns,p,snow){
 const at=(u,v)=>onPanel(a,u,v)
 const [x,y,b,c,j,k,m,n]=a
 poly(g,'#11183075',x,y+11,b,c+12,j+3,k+7,m+3,n+7)
 for(const q of [.09,.91]){
  const [x,y]=at(q,1)
  line(g,'#1e2939',3.7,x,y-5,x,y+6)
  line(g,'#c2cbcd',.93,x-.67,y-4,x-.67,y+5)
 }
 poly(g,band(g,k-6,11,'#7189a4','#405170','#0b2434'),m,n,j,k,j,k+3.75,m,n+3.75)
 line(g,'#101f34',3.88,x,y,b,c,j,k,m,n,x,y)
 line(g,'#9ba9b9',2.48,x,y,b,c,j,k,m,n,x,y)
 for(let i=0;i<columns;i++){
  const u=i/columns,z=(i+1)/columns,d=.007
  line(g,'#38505e',2.76,...at(u,0),...at(u,1))
  if(z>p+.001){
   line(g,'#f4b833',1.37,...at(u,0),...at(z,1))
   line(g,'#8c6142',1.57,...at(z,0),...at(u,1))
   continue
  }
  const glass=grad(g,...at(u,-.18),...at(z,1.2),'#092343','#163c84','#245d9e','#0d3673','#142655')
  poly(g,glass,...at(u,0),...at(z,0),...at(z,1),...at(u,1))
  for(let r=1;r<6;r++)line(g,'#bed1ee93',.43,...at(u,r/6),...at(z,r/6))
  for(let r=1;r<4;r++){
   const q=u+(z-u)*r/4
   line(g,'#bee2fc99',.41,...at(q,0),...at(q,1))
   for(let j=1;j<6;j++){
    const [X,Y]=at(q,j/6)
    dot(g,'#defdff',X,Y,.45)
   }
  }
  line(g,'#6385b0',.87,...at(u+d,0),...at(u+d,1))
  line(g,'#dee8fc',1.11,...at(u,1),...at(u,0),...at(z,0))
  line(g,'#b4cde6',.86,...at(z,0),...at(z,1),...at(u,1))
 }
 g.save()
 poly(g,null,...at(0,0),...at(p,0),...at(p,1),...at(0,1));g.clip()
 for(const u of [.12,.29,.82]){
  const h=u<.23?.14:.054
  const f=band(g,y,n-y,'#88c7ff78','#b3eaff2a','#95e6ff00')
  poly(g,f,...at(u,0),...at(u+h,0),...at(u+h-.32,1),...at(u-.32,1))
 }
 g.restore()
 line(g,'#eefcff',1.17,x,y,b,c)
 for(const u of [0,.5,1]){
  const [X,Y]=at(u,1)
  dot(g,'#41546b',X,Y+1.65,1.27)
  dot(g,'#d4efff',X-.27,Y+1.28,.7)
 }
 if(snow){
  line(g,'#cce7ff',3.63,m,n,j,k)
  line(g,'#fff',2.56,m,n-1.17,j,k-1.17)
  for(const q of [.18,.267,.63,.96]){
   const [X,Y]=at(q,1)
   dot(g,'#fff',X,Y-1.48,3.61,1.33)
   poly(g,'#d2eeff',X-1,Y+1,X+1,Y+1,X-.41,Y+5.4)
  }
  line(g,'#f8fdff',2.27,...at(.14,0),...at(.69,0))
 }
}
function accumulator(g,level,snow){
 const x=904,y=307
 g.save();g.translate(x,y)
 dot(g,'#192a1e57',26,-1,34,6.22)
 poly(g,bar(g,0,60,'#727792','#e2dbcf','#cdbeb3','#736658'),-2,0,-2,-4,14,-7,51,-7,51,-2,38,2)
 poly(g,bar(g,38,12,'#bfa784','#9f7e63','#ded3b7'),38,0,50,-5,50,-42,38,-37)
 rect(g,bar(g,0,38,'#f0d8a9','#fff6d9','#f4e8c4'),0,-37,38,37)
 for(const a of [0,35])rect(g,'#226255',a,-37,3,37)
 poly(g,grad(g,14,-49,36,-36,'#1a785c','#72b661','#1a6e54'),-3,-38,10,-49,53,-49,39,-38)
 for(let i=0;i<6;i++)line(g,'#214127b3',.91,i*6-1,-38,i*6+13,-49)
 line(g,'#164235',3.5,-3,-37,39,-37,53,-48)
 line(g,'#94c780',1.08,-3,-38.7,39,-38.7,53,-49.7)
 rect(g,bar(g,4,30,'#768f95','#ccd2cb','#617e7b'),4,-34,30,32)
 rect(g,'#27504d',6,-32,26,30)
 for(let j=0;j<5;j++)line(g,'#514f42',.81,41,-20+j*2.44,47,-22+j*2.44)
 // Electrical service emblem, kept inside the station surface.
 dot(g,'#e29427',19,-22,8.5);dot(g,'#ffd253',19,-23,7.85)
 poly(g,'#626427',19.4,-29,15,-21.44,18,-21.44,17,-16.55,23,-24.56,19.5,-24.56,22,-29)
 if(level===3){
  line(g,'#445658',1.97,29,-43,29,-52)
  dot(g,'#f4a931',29,-52,2.72)
  dot(g,'#fff6ad',28.44,-52.64,1.36)
 }
 if(snow){
  line(g,'#cae8ff',4.13,-3,-39,39,-39,52,-49)
  line(g,'#fff',3.36,-3,-40,39,-40,52,-50)
  dot(g,'#f7ffff',4,.5,9.12,2.43)
 }
 g.restore()
}
const columns=[5,3,5]
function solarBase(g,level,p,snow,panelList){
 const next=p>0?level+1:level
 if(next>=3){
  for(const a of [922,982]){
   g.save();g.translate(a,276);g.scale(1,.21)
   light(g,4,0,44,'#213115a7','#1b3d145a','#202b1500');g.restore()
   rect(g,bar(g,a-8,16,'#7c7e7d','#ddd8ca','#72727a'),a-8,270,16,7)
   rect(g,bar(g,a-4,8,'#4a6177','#f7f8ff','#6d7d97'),a-4,233,8,38)
   line(g,'#3e5168',3.1,a,265,a+16,241)
   line(g,'#3e5168',3.1,a,265,a-17,241)
  }
  line(g,'#354434',2.6,982,263,982,277,948,281)
 }
 if(next===3){
  borderFlowers(g,970,283,.73,snow)
  borderFlowers(g,991,277,.71,snow,true)
 }
 for(let i=0;i<next;i++){
  const c=columns[i],fraction=i<level?1:Math.round(p*c)/c
  rack(g,panelList[i],c,fraction,snow)
 }
 if(next>=2){
  accumulator(g,next,snow)
  borderFlowers(g,911,309,.71,snow)
 }
}
function panelMotion(g,panel,f,idx,e,powered){
 const {c,t}=e
 if(f===0)return
 const [x,y]=onPanel(panel,.91,.93)
 const sun=(1-(c.clouds||0)*.84)*(1-e.dim)
 const dt=(t*.139+idx*.25+.17)%1
 const ray=sin(dt*PI)**3
 const at=(u,v)=>onPanel(panel,u,v)
 if(sun>.2&&ray>.1){
  g.save();g.globalAlpha*=ray*sun
  poly(g,null,...at(0,0),...at(f,0),...at(f,1),...at(0,1));g.clip()
  const x=dt*f
  const sheen=grad(g,...at(x-.18,0),...at(x+.18,.16),'#bde2ff00','#f4faff37','#c2edff00')
  poly(g,sheen,...at(x-.25,0),...at(x+.24,0),...at(x+.1,1),...at(x-.47,1))
  g.restore()
 }
 glint(g,...at(dt*f,.04),idx===2?6.44:4.7,max(0,sun*ray))
 if(c.rain>.1){
  for(let i=0;i<7;i++){
   const u=grain(i)*f,v=(i*.47+t*.74)%1
   line(g,'#c4ecffb2',.75,...onPanel(panel,u,v),...onPanel(panel,u,max(0,v-.067)))
  }
 }
 if(idx!==1){
  rect(g,'#173737',x-8.51,y+2,14.31,3.87)
  for(let i=0;i<4;i++)dot(g,powered&&((t*2.47-i/4)%1)>.35?'#e7ff64':powered?'#36d57a':'#3e8974',x-6.88+i*3.56,y+3.81,.91)
 }
}
function solar(g,e){
 const {s,c,p,level,season,busy,runs,t,dim}=e
 const works=s.buildings?.works
 if(!(works>=2))return
 const phase=busy?max(.01,p):0,n=busy?level+1:level
 const active=runs.some(j=>j.type==='make')
 const hour=Math.round((c.hour||12)*4)/4,rows=arrays(works,hour)
 if(e.light){
  if(n===3)halo(g,933,255,7,dim*(.64+.36*wave(t*1.47)))
  if(n>1){
   g.save();g.globalAlpha*=dim*(active?.88:.48)
   light(g,916,297,9,'#68ffc2','#45e5a146','#c9ff8800')
   g.restore()
  }
  return
 }
 const snow=season===3
 // The solar glass sits above the permanent roof. The tracker
 // only changes orientation on quarter hours of game time.
 const key=[works,snow,level,phase,n===3?hour:0].join('.')
 cache(g,'solar',key,[880,200,377,206],b=>solarBase(b,level,phase,snow,rows))
 for(let i=0;i<n;i++)panelMotion(g,rows[i],i<level?1:Math.round(phase*columns[i])/columns[i],i,e,active)
 if(n>1){
  const units=max(1,ceil(5*(1-dim*.69)*(1-(c.clouds||0)*.41)))
  for(let i=0;i<5;i++){
   const q=active?wave(5*t-.8*i):.4
   rect(g,i<units?q>.62?'#fff784':'#5cda84':'#406454',912+4.67*i,295,3.22,5.91)
  }
 }
}

// Крытая ярмарка. The clock follows the in-game hour. A signed-up local fair
// puts the selected product on the counter only after the stall trip arrives.
function marketPose(level){
 const w=[120,120,152,176][level],x=1451-w*.5,y=449-w*.6
 return {x,y,w,X:u=>x+w*u/1536,Y:v=>y+w*v/1536}
}
function plaza(g,l,snow){
 const left=1362+(3-l)*14,right=1527-(3-l)*10
 g.save()
 g.translate(1450,457);g.scale(1,.535)
 light(g,3,0,(right-left)*.657,'#3e251b96','#28180eb0','#26130960','#22140900')
 g.restore()
 g.save()
 g.beginPath();g.moveTo(left,438)
 g.quadraticCurveTo(left+6,408,1447,408)
 g.quadraticCurveTo(right,408,right,446)
 g.quadraticCurveTo(right,480,1482,485)
 g.quadraticCurveTo(1440,497,left+29,468)
 g.quadraticCurveTo(left-3,456,left,438)
 g.lineWidth=5.24;g.strokeStyle=snow?'#a6c1db':'#896044';g.stroke()
 g.lineWidth=2.61;g.strokeStyle=snow?'#e8f8fe':'#f7d8a4';g.stroke()
 g.fillStyle=snow?'#c7dfee':'#c9a77b';g.fill()
 g.clip()
 for(let j=0;j<11;j++){
  for(let i=0;i<15;i++){
   const a=1342+i*13.8+6*(j%2),y=406+j*8+sin(i)*.63
   const f=snow?['#ecf6fd','#dbeefe','#d7e1e8','#cfdff3']:['#e2be8d','#e5c89b','#e2c099','#d1ac7c']
   const u=grain(i*99+j)
   poly(g,f[floor(4*u)],a,y,a+13.29,y,a+12.15,y+7.6,a-.64,y+7.6)
   line(g,'#fff8e85e',.64,a+1,y+.43,a+12.85,y+.43)
   dot(g,'#79462325',a+u*8,y+4,1.06,.53)
  }
 }
 if(snow){
  for(let i=0;i<12;i++)dot(g,'#536d8d53',1447+sin(i*1.5)*4+i*.7,482-i*3.3,1.64,2.55,-.2)
 }
 g.restore()
 g.save();g.translate(1454,442);g.scale(1,.27)
 light(g,0,0,l===1?70:93,'#39190ec9','#391c10ae','#2d1b0c56','#39250d00')
 g.restore()
}
function marketClock(g,X,Y,snow){
 g.save();g.translate(X,Y)
 rect(g,bar(g,-11,22,'#72351b','#dfa352','#8a3819'),-11,-21,22,23)
 for(const a of [-10,9])rect(g,'#ffda93',a,-20,2,20)
 poly(g,bar(g,-14,28,'#114939','#56b46c','#2a876b','#164b47'),-15,-18,0,-36,15,-18,12,-17,-12,-17)
 line(g,'#f9c663',1.16,-14,-18,0,-35,14,-18)
 line(g,'#825023',1.28,-14,-17,14,-17)
 if(snow){
  line(g,'#d5ecff',3.29,-14,-19,0,-35,10,-25)
  line(g,'#fff',2.12,-14,-20,0,-36,6,-30)
 }
 dot(g,'#995221',0,-8,10.7)
 dot(g,band(g,-17,19,'#fff6cf','#f0b342','#f6d67f'),0,-8,9.6)
 dot(g,'#fff1c1',0,-8,8.56)
 for(let i=0;i<12;i++){
  const a=TAU*i/12
  dot(g,'#914b27',sin(a)*7,-8-cos(a)*7,i%3===0?.94:.55)
 }
 g.restore()
}
function snowOnRoof(g,a){
 const {X,Y,w}=a,k=w/1536
 const snowLine=(weight,...p)=>{
  const q=p.map((v,i)=>i%2?Y(v):X(v))
  line(g,'#b4daf8',weight*k,...q)
  line(g,'#f6fcff',weight*k*.78,...q.map((v,i)=>i%2?v-k*weight*.28:v))
 }
 snowLine(48,47,447,558,141,946,217,1467,505)
 snowLine(32,72,444,283,546,940,234)
 snowLine(24,341,620,620,610)
 snowLine(25,1232,565,1430,567)
 for(const [x,y,r] of [[135,408,73],[345,350,122],[547,233,93],[1057,309,92],[1200,381,78],[828,262,68]]){
  dot(g,'#d6eeff',X(x),Y(y),k*r,k*22,x<800?-.45:.37)
  dot(g,'#f5fdff',X(x),Y(y-12),k*r*.92,k*19,x<800?-.45:.37)
 }
 for(const [x,y] of [[132,489],[332,525],[404,496],[1284,414],[1370,460]]){
  poly(g,'#dfedfa',X(x-9),Y(y),X(x+9),Y(y),X(x),Y(y+45))
 }
}
function stall(g,x,y,k,colour,snow){
 g.save();g.translate(x,y);g.scale(k,k)
 dot(g,'#613a275d',0,0,24,3.7)
 rect(g,'#743313',-21,-20,42,14)
 for(let j=-3;j<4;j++)rect(g,bar(g,j*6-2.91,5.82,'#eca558','#b45625'),j*6-2.87,-19.5,5.74,13)
 for(const a of [-18,18]){
  rect(g,bar(g,a-1.5,3,'#743515','#dba164','#84391a'),a-1.5,-46,3,29)
  dot(g,'#572d1c',a,-5.3,5.15);dot(g,'#d49353',a,-5.3,3.54)
  dot(g,'#613114',a,-5.3,1.64)
 }
 line(g,'#7b3413',3.14,-22,-20,22,-20)
 line(g,'#ffd79b',1.44,-22,-21,22,-21)
 // Alternating canvas stripes, scalloped edges and individually modelled dairy wares.
 for(let i=0;i<8;i++){
  const a=-22+5.5*i,b=-18+4.5*i
  const fill=i%2?'#fff1be':colour
  poly(g,i%2?band(g,-52,14,'#fffde6','#fff6d5','#ffdba7'):fill,b,-52,b+4.52,-52,a+5.6,-39,a,-39)
  rect(g,fill,a,-39,5.54,3.11);dot(g,fill,a+2.75,-36.61,2.76,2.81)
  line(g,'#ffe2b39c',.48,b,-52,a,-39)
 }
 line(g,'#a55523',1.52,-18,-52,18,-52)
 if(snow){
  line(g,'#e2f3ff',2.65,-18,-52,18,-52)
  line(g,'#f9feff',2.09,-21,-39,21,-39)
 }
 for(let i=0;i<3;i++){
  const a=-14+4.52*i
  rect(g,bar(g,a,4,'#dcc6b4','#fffef2','#ead6b0'),a,-29,4,7.58)
  dot(g,'#f8f0d8',a+2,-29,2,1.71)
  rect(g,'#f7ebcc',a+.78,-32.18,2.4,3.88)
  rect(g,colour,a+.61,-32.52,2.78,1.3)
  line(g,colour,.79,a+.34,-25.33,a+3.69,-25.33)
 }
 for(let i=0;i<2;i++){
  const a=7+i*2,y=-24-i*3.84
  rect(g,bar(g,a-6,12,'#d68419','#ffde62','#db7b1a'),a-6,y,12,3.4)
  dot(g,'#fff386',a,y,6,1.82)
  dot(g,'#bc6b1e',a-1.4,y+1.76,.54)
 }
 g.restore()
}
function visitor(g,t,served,winter,reduce){
 // A neighbour turns at the counter. Goods and payments stay in the dispatch module.
 const sec=reduce?4.8:(t+3.7)%12
 if(sec>9.8)return
 const arrival=clamp(sec/3.4),exit=clamp((sec-6.25)/3.55),move=1-arrival+exit
 const pace=sec*7.8,lean=wave(sec*3)
 const x=1444+26*move,y=464+5*move
 const walking=arrival<1||exit>0,dy=walking?abs(sin(pace))*.83:0
 g.save()
 g.globalAlpha*=clamp(min(sec,9.8-sec))
 g.translate(x,y)
 g.scale(exit>.08?1:-1,1)
 dot(g,'#5b2b1166',1,0,6.45,1.88)
 for(const dir of [-1,1]){
  const dx=walking?dir*3.36*sin(pace):dir*1.59,up=walking?max(0,dir*cos(pace))*2.28:0
  line(g,'#77432e',2.42,dir*1.56,-8,dx,-2-up)
  dot(g,'#662a1a',dx+.69,-1.23-up,2.21,1.31)
 }
 g.translate(0,-dy)
 const reach=walking?.26:wave(t*2)
 line(g,'#844241',2.47,2,-14,5,-11,6.68,-11-4.8*reach)
 dot(g,'#ffc894',6.7,-11-4.8*reach,1.32)
 if(served&&sec>5){
  rect(g,'#fff7d3',5.39,-17-4.8*reach,2.52,5.67)
  rect(g,'#259c61',5.84,-18-4.8*reach,1.62,1.51)
 }
 const f=winter?['#2e5191','#5f95ce','#1c4885']:['#983b42','#ee8277','#ad343e']
 poly(g,bar(g,-6,12,...f),-3,-16,3,-16,6,-5,-6,-5)
 line(g,'#ffdda2',1.23,-5.65,-6,5.74,-6)
 const arm=walking?1.7*sin(pace):.5*lean
 line(g,f[0],2.49,-3,-14,-5+arm,-9)
 dot(g,'#ffcd97',-5+arm,-9,1.42)
 line(g,'#73411f',.83,-9+arm,-6,-5+arm,-10,-1+arm,-6)
 poly(g,band(g,-6,5,'#ffc96c','#a25724'),-10+arm,-7,arm,-7,-1.5+arm,-2,-8.5+arm,-2)
 line(g,'#fbd189',.73,-9+arm,-5,-1+arm,-5)
 dot(g,'#713629',-.83,-19.52,4.43,4.74)
 dot(g,'#ffc495',.68,-18.48,3.48,3.11)
 dot(g,'#fff0b9',3.57,-18.08,.78,.55)
 dot(g,'#482416',2.14,-18.78,.55,.82)
 line(g,'#a65439',.47,1.44,-17,2.6,-16.68,3.11,-17.25)
 dot(g,'#a44c2c',-3.34,-16.39,2.13,3.8,-.43)
 const hat=winter?'#bc3c48':'#f9b64e'
 dot(g,hat,-.5,-21.63,4.38,3.23)
 dot(g,hat,-.29,-20.79,winter?5.08:6.64,1.12)
 line(g,winter?'#fff7ea':'#17897a',1,-4,-21.5,3.2,-21.5)
 if(winter)dot(g,'#fffcf5',-1.8,-24.86,1.93)
 g.restore()
}
function vendorSign(g,x,y,pack,n){
 g.save();g.translate(x,y)
 dot(g,'#54211466',3,1,13,2.93)
 for(const a of [-9,9])line(g,'#744525',2.65,a,0,a*.77,-24)
 rect(g,bar(g,-13,26,'#6c3619','#d28d45','#683317'),-13,-30,26,27)
 rect(g,'#fff5cd',-11,-28,22,23)
 if(pack){
  const k=min(19/pack.width,20/pack.height),w=k*pack.width,h=k*pack.height
  g.drawImage(pack,-w/2,-16.5-h/2,w,h)
 }else{
  rect(g,'#ffdc56',-4,-19,8,11)
  dot(g,'#b22d18',0,-21,4.52)
 }
 for(let i=0;i<min(n,3);i++)dot(g,'#ffce62',-4*(min(n,3)-1)+8*i,-3,1.52)
 g.restore()
}
function marketFrame(g,p,x,y,w,snow){
 for(let i=0;i<4;i++){
  const a=x+w*i/3
  dot(g,'#6c462b',a,y,5.31,1.75)
  rect(g,bar(g,a-2.8,5.6,'#693014','#e69d4c','#7b381b'),a-2.8,y-34-p*21,5.6,34+p*21)
  dot(g,'#ffe6b1',a,y-34-p*21,2.76,1.14)
 }
 if(p>.21)for(let i=0;i<3;i++){
  const a=x+i*w/3,u=x+(i+1)*w/3
  line(g,'#723f1d',3.12,a,y-1,u,y-33-21*p)
  line(g,'#ffd28a',.93,a,y-2,u,y-34-21*p)
 }
 if(p>.41){
  const H=y-34-p*21
  line(g,'#79421d',4.26,x-4,H,x+w*.5,H-28,x+w+4,H)
  line(g,'#d57f29',2,x-4,H-.72,x+w*.5,H-28.72,x+w+4,H-.72)
  for(let i=0;i<=4;i++){
   const a=x+w*i/4
   line(g,'#774729',2.4,a,H,a,H-26*(1-abs(i-2)/2))
  }
  line(g,snow?'#fff':'#f0ac4f',3.65,x-4,H,x+w+4,H)
 }
}
function marketLayer(g,l,snow,im,pose,build,p){
 const {x,y,w,X,Y}=pose
 plaza(g,l,snow)
 if(l){
  if(im){
   g.drawImage(im,x,y,w,w*2/3)
   if(snow)snowOnRoof(g,pose)
  }else{
   stall(g,1452,445,1.53,'#41814a',snow)
  }
  if(l>1){
   stall(g,1390,458,1.08,'#18774a',snow)
   for(const a of [1370,l>2?1527:1504]){
    const b=a===1370?457:471
    rect(g,bar(g,a-1.51,3.02,'#2c482e','#977344','#234433'),a-1.51,b-38,3.02,38)
    lamp(g,a,b-41,.91,snow)
    dot(g,'#5c482d',a,b,4.58,1.72)
   }
  }
  if(l>2){
   marketClock(g,X(937),Y(297),snow)
   stall(g,1511,468,.93,'#347b9d',snow)
   crate(g,1486,476,.92,true)
  }
 }
 if(build){
   if(!l)marketFrame(g,p,1402,446,94,snow)
  else if(l===1)marketFrame(g,p,1370,457,43,snow)
  else marketFrame(g,p,1489,469,37,snow)
 }
 const gap=(3-l)*14
 borderFlowers(g,1372+gap,458,.84,snow)
 borderFlowers(g,1389+gap*.79,470,.96,snow,true)
 borderFlowers(g,1405+gap*.56,476,.66,snow)
 borderFlowers(g,1513-gap*.48,480,.71,snow)
 if(l>=2)borderFlowers(g,1423,481,.63,snow,true)
 if(l===3)borderFlowers(g,1527,471,.81,snow,true)
}
function market(g,e){
 const {s,c,t,season,p,busy,level,runs,dim}=e
 const l=busy&&p===1?level+1:level,build=busy&&p<1,pose=marketPose(l),{X,Y}=pose
 const fair=s.today.fair,coming=runs.some(j=>j.mode==='stall')
 const snow=season===3
 if(e.light){
  if(!l)return
  for(const [x,y] of [[658,548],[921,533],[1182,526]])halo(g,X(x),Y(y),16,dim*.76)
  lamplight(g,X(848),Y(736),pose.w*.38,pose.w*.15,dim)
  lamplight(g,1452,466,pose.w*.43,13,dim*.72)
  for(const x of [450,605,1230,1380])lamplight(g,X(x),Y(715),13,10,dim*.72)
  if(l>1){
   halo(g,1370,416,18,dim)
   halo(g,l>2?1527:1504,430,18,dim)
   if(!fair)for(let i=1;i<9;i++){
    const q=i/9
    halo(g,1391+104*q,402+32*q*(1-q),6,dim*.72)
   }
  }
  if(l===3)halo(g,X(937),Y(297)-8,14,dim*.27)
  if(fair&&!coming)lamplight(g,1457,472,15,23,dim*.53)
  if(c.rain>.21)for(let i=0;i<12;i++){
   const a=i%2?1419:1474
   g.save();g.globalAlpha*=dim*.5
   dot(g,'#ffe18b',a+sin(t+i)*2.6,455+i*1.84,3+cos(t*3.4+i),.77)
   g.restore()
  }
  return
 }
 const im=art('market')
 cache(g,'market',[l,snow,!!im,build,p].join('.'),[1340,293,221,227],b=>marketLayer(b,l,snow,im,pose,build,p))
 if(l){
  if(l===3){
   const h=c.hour||8,x=X(937),y=Y(297)-8
   for(const [a,r] of [[h*TAU/12,4.11],[(h%1)*TAU,6.61]])line(g,'#542717',1.22,x,y,x+sin(a)*r,y-cos(a)*r)
   dot(g,'#b57a22',x,y,1.35)
   pennant(g,x,Y(297)-35,.72,t,c,'#ed5841')
  }
  if(fair){
   if(coming)crate(g,1453,480,.94,false,snow)
   const left=l===1?1402:1391,right=l===1?1500:1497
   for(const x of [left,right]){
    line(g,'#78451c',1.8,x,411,x,390)
    line(g,'#fad381',.66,x-.55,411,x-.55,390)
    dot(g,'#ffcc65',x,390,1.72)
   }
   pennant(g,left,391,.87,t,c,coming?'#ffb934':'#16ab68')
   bunting(g,left,391,right-left,12,t,c)
  }
  if((fair||l>1)&&dim<.81&&!build){
   const x=1427+1.32*sin(t*.61)
   worker(g,x,464+.84*sin(t*.89),1.19,t,'serve','#cf532e',snow)
   if(!coming&&(fair||l>2))visitor(g,t,!!fair,snow,e.reduce)
  }
  if(fair&&!coming)vendorSign(g,1457,488,art('p'+fair.p),fair.n)
  if(l>1&&!fair)bunting(g,1391,399,104,8,t,c,true)
 }
}
function workSite(g,e){
 const {id,level,p}=e
 if(id===1){
  const pos=[[1164,883],[1025,889],[1197,856]][level]
  scaffold(g,...pos,51,1,e)
 }else if(id===2){
  const roof=e.s.buildings?.works
  if(roof!==2&&roof!==3)return
  const pos=[roof===2?[1013,393]:[1033,403],roof===2?[1188,378]:[1206,397],[955,297]][level]
  scaffold(g,...pos,45,.91,e)
 }else if(id===3){
  const pos=p===1?[1429,469]:[[1422,449],[1369,462],[1480,473]][level]
  scaffold(g,...pos,43,.94,e)
 }
}
const scenes=[bridge,orchard,solar,market]
function visit(g,s,t,c,see,reduce,lightPass){
 const village=s.village
 if(!village?.levels)return
 const a=village.active,season=c.season??1
 let runs
 for(let id=0;id<sites.length;id++){
  const level=village.levels[id]||0,busy=a?.id===id&&level<3
  if(!level&&!busy)continue
  const [,,x,y,w,h]=sites[id]
  if(see&&!see(x,y,w,h))continue
  const target=busy?Dairy.projects[id].target[level]:1,p=busy?clamp(a.done/target):0
  if(!runs){
   const now=Dairy.now(s)
   runs=s.jobs?.filter(j=>j.start<=now&&now<j.end)||[]
  }
  const dim=clamp((c.night||0)*1.25+(c.rain||0)*.15+(c.fog||0)*.11)
  if(lightPass&&!dim)continue
  g.save();g.lineJoin='round';g.lineCap='round'
  const scene={id,s,c,level,busy,p,season,runs,dim,reduce,t:reduce?0:t,light:lightPass}
  scenes[id](g,scene)
  if(busy&&id!==0)workSite(g,scene)
  g.restore()
 }
}
function paint(g,s,t,c,see,reduce){frame++;visit(g,s,t,c,see,reduce,false);retire()}
function lightPass(g,s,t,c,see,reduce){visit(g,s,t,c,see,reduce,true)}
function focus(id){const a=sites[id];return a?{x:a[0],y:a[1]}:null}
return {paint,light:lightPass,focus,clear,ready(fn){redraw=fn}}
})()
