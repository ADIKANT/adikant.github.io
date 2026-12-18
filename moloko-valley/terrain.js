// Static terrain, seasonal illustrations and owned buildings. All drawing uses the
// original map coordinates. The image cache and tile generator are visual only.
const Terrain=(()=>{
'use strict'
const W=1585,H=992,TAU=Math.PI*2
const {min,max,round,sin,cos,floor,ceil,abs}=Math
const seasons=['land-spring','land-meadow','land-autumn','land-winter']
const tiles=new Map(), images=new Map(), downloads=new Map()
let canvas,context,refresh,revision=0,last='',waiting=false,needed=[],tileLimit=32,visible
const art={
 // frame coordinates in the original atlases. Hitting a transparent margin in
 // one sprite must never expose part of a neighbouring building.
 shed:['land-starter',23,1,589,442], barn1:['land-shelter',0,0,1402,1122],
 barn2:['land-dairy',134,15,528,492], barn3:['land-dairy',815,2,697,502],
 coop:['land-cooperative',0,0,1536,1024], tent:['land-starter',638,17,585,416],
 works1:['land-dairy',102,555,565,437], works2:['land-dairy',798,518,695,485],
 works3:['land-industrial',17,0,1218,600],
 cold1:['land-services',32,52,509,344], cold2:['land-services',569,27,663,363],
 cold3:['land-industrial',11,695,1230,538],
 garage1:['land-services',34,454,480,355],garage2:['land-services',554,392,685,411],
 lab1:['land-services',41,845,445,384],lab2:['land-services',528,824,700,418],
 silo:['land-starter',618,440,625,416],tractor:['land-starter',1,866,608,363],
 tools:['land-starter',628,873,618,358]
}
const plots={
 barn:  {x:493,y:533,w:[250,287,365,473],a:'farm'},
 works: {x:1091,y:500,w:[226,271,342,413],a:'factory'},
 cold:  {x:1294,y:704,w:[185,240,322,390],a:'warehouse'},
 garage:{x:967,y:704,w:[122,153,179,192],a:'garage'},
 lab:   {x:790,y:378,w:[138,144,183,201],a:'lab'},
 mill:  {x:718,y:177,w:[69,78,88,102],a:'mill'},
 field: {x:970,y:144,w:[130,144,166,187],a:'field'}
}
function stage(s,id) {
 const level=s.buildings?.[id]??(id==='lab'||id==='garage'?0:3)
 const p=plots[id],k=max(0,min(3,level))
 let key=id+k
 if(!k)key=id==='works'?'coop':id==='cold'?'tent':null
 if(k===3&&(id==='garage'||id==='lab'))key=id+'2'
 const tile=art[key],w=p.w[k],h=tile?w*tile[4]/tile[3]:w*.5
 return {id,x:p.x,y:p.y,w,h,key,level:k,a:p.a}
}
function attach(element,onChange) {
 if(canvas)return
 canvas=document.createElement('canvas')
 canvas.setAttribute('aria-hidden','true')
 context=canvas.getContext('2d')
 element.replaceChildren(canvas)
 element.classList.add('landscape')
 refresh=onChange
}
const compactFiles={'land-cooperative':'cooperative-small','land-shelter':'shelter-small','land-starter':'starter-small'}
function getImage(id,priority='auto'){
 if(images.has(id))return images.get(id)
 const img=new Image()
 images.set(id,null);downloads.set(id,img)
 img.alt='';img.draggable=false;img.decoding='async';img.fetchPriority=priority
 const done=value=>{
  if(downloads.get(id)!==img)return
  downloads.delete(id)
  if(!images.has(id))return
  images.set(id,value)
  revision++
  refresh?.()
 }
 img.onload=()=>done(img)
 img.onerror=()=>done(false)
 img.src=asset(id.endsWith('-full')?id.slice(0,-5):compactFiles[id]||id)
 return images.get(id)
}
// A failed illustration counts as settled. Reconnect or reopening a farm
// starts a fresh attempt. HD tiles never keep the player waiting.
function backdrop(index){
 const base=typeof document!=='undefined'?document.querySelector?.('#valley'):null
 if(base&&base.loading==='lazy')base.loading='eager'
 if(base&&base.dataset?.season!==String(index)){
  base.dataset.season=String(index)
  base.fetchPriority='high'
  base.src=asset(seasons[index]+'-quick')
 }
 return base
}
function ready(s){
 const id=s&&seasons[Dairy.climate(s).season]
 return !!id&&images.has(id)&&images.get(id)!==null
}
function warm(s,full=false){
 const index=s?Dairy.climate(s).season:0,season=seasons[index]
 backdrop(index)
 const next=new Set([season])
 if(full){
  if(!s){next.add('land-starter');next.add('land-shelter');next.add('land-cooperative')}
  else{
   for(const id of ['barn','works','cold','lab','garage']){
    const sheet=art[stage(s,id).key]?.[0]
    if(sheet)next.add(sheet)
   }
   if(s.building){
    const {id,to}=s.building
    const work=art[stage({...s,buildings:{...s.buildings,[id]:to}},id).key]?.[0]
    if(work)next.add(work)
   }
   if(!s.buildings.barn||s.buildings.mill||s.buildings.field)next.add('land-starter')
  }
 }
 for(const id of next)getImage(id,full?'high':'low')
 return [...next]
}
function progress(ids){
 return ids.filter(id=>images.get(id)!==null).length/ids.length
}
function reconnect(){
 for(const [id,img] of images)if(img===false){images.delete(id);getImage(id)}
}
function intersects(v,x,y,w,h){
 return v.left<x+w&&v.top<y+h&&v.right>x&&v.bottom>y
}
function sprite(g,id,x,y,w,alpha=1){
 if(!art[id]||alpha<=0)return false
 const [sheet,sx,sy,sw,sh]=art[id]
 // Keep each late-game building in a separate file. Only a visible large
 // building gets its own 1,254–1,484 px texture. Retain the atlas until
 // the replacement decodes, including if the network drops mid-zoom.
 const detail=sheet==='land-dairy'?'land-'+id:null
 const close=visible?.pixelWidth>3300||visible?.pixelWidth>1980&&visible?.zoom>1.16
 const high=detail&&(images.get(detail)||(close&&!visible.moving&&getImage(detail,'low')))
 const original=compactFiles[sheet]&&(images.get(sheet+'-full')||(close&&!visible.moving&&getImage(sheet+'-full','low')))
 const img=high||original||getImage(sheet)
 if(!img)return false
 const h=w*sh/sw
 g.save()
 g.globalAlpha*=alpha
 // The painted sprites already have turf and stones at their base. Keep
 // occlusion within their footprint, off the road and between the posts.
 g.translate(x,y)
 if(!['tractor','tools'].includes(id)){
  const base=(u,v,a,b,alpha)=>{
   g.save();g.translate(u*w,v*h);g.scale(a*w,b*w)
   const dark=g.createRadialGradient(0,0,0,0,0,1)
   dark.addColorStop(0,'#39270c'+alpha);dark.addColorStop(.57,'#49320f48');dark.addColorStop(1,'#36280800')
   ellipse(g,dark,0,0,1,1);g.restore()
  }
  if(id==='barn1'||id==='shed'){
   base(-.20,-.092,.30,.079,'a3')
   base(.015,-.032,.32,.044,'8c')
   base(.27,-.066,.22,.051,'86')
  }else{
   base(.005,-.058,.505,.069,'aa')
   base(-.15,-.047,.36,.038,'92')
  }
 }
 if(high)g.drawImage(img,-w/2,-h,w,h)
 else{
  const scale=original?1:sheet==='land-cooperative'?444/1536:sheet==='land-starter'?774/1254:sheet==='land-shelter'?428/1402:1
  g.drawImage(img,sx*scale,sy*scale,sw*scale,sh*scale,-w/2,-h,w,h)
 }
 g.restore()
 return true
}
// Geometric detail is anchored to integer world cells. Nearby tiles sample
// identical features in the overlap, so the camera never drags a seam along.
function hash(a,b){
 let x=Math.imul(a,0x45d9f3b)^Math.imul(b,0x27d4eb2f)
 x=Math.imul((x^(x>>>16))>>>0,0x45d9f3b)
 x=Math.imul((x^(x>>>16))>>>0,0x45d9f3b)
 return ((x^(x>>>16))>>>0)/4294967296
}
const meadowZones=[
 [383,680,266,94],[464,615,131,54],[369,756,160,35],
 [463,419,158,69],[750,437,248,58],[1068,348,101,84],[1114,435,171,47],
 [1260,657,230,71],[1467,592,116,62]
]
function grass(x,y){
 for(const [cx,cy,rx,ry] of meadowZones)if(((x-cx)/rx)**2+((y-cy)/ry)**2<1)return true
 return false
}
function meadowDetail(g,box,season,level){
 const winter=season===3,autumn=season===2,spring=season===0
 const tones=winter?['#def2feab','#a6bddc66','#ffffffca']:autumn?['#a0aa3b8c','#7485278a','#fae9949e']:['#80a8276e','#6582186e','#e4f58e9c']
 const paths=tones.map(()=>new Path2D()),stems=new Path2D()
 const blooms=[]
 for(let i=floor(box.left/4)-2;i<=ceil(box.right/4)+2;i++){
  for(let j=floor(box.top/3)-3;j<=ceil(box.bottom/3)+3;j++){
   const k=hash(i,j),p=hash(j*37,i+71)
   const x=(i+k)*4,y=(j+p)*3
   if(!grass(x,y))continue
   if(winter){
    if(k<.7)continue
    const line=paths[floor(p*3)]
    line.moveTo(x,y);line.lineTo(x+1.3+k,y-.2)
    continue
   }
   const h=(.78+2.4*p)*(.7+.3*sin(x*.07+y*.05))
   const q=paths[floor((k*47%1)*3)]
   // A clump has pale blade edges and darker stems.
   q.moveTo(x-.23,y);q.quadraticCurveTo(x-.34,y-h*.85,x+1.8*k-.85,y-h)
   q.quadraticCurveTo(x-.02,y-h*.69,x+.25,y)
   if(level>=8){
    const wind=cos(x*.11-y*.025)*.8
    stems.moveTo(x,y)
    stems.quadraticCurveTo(x+.5,y-h*.9,x+wind+1.4,y-h*1.03)
    stems.moveTo(x,y);stems.quadraticCurveTo(x-1,y-h*.83,x+wind-1.8,y-h*.72)
   }
   if(k<(spring?.011:.005))blooms.push([x,y,p])
  }
 }
 for(let i=0;i<3;i++){
  if(winter){g.strokeStyle=tones[i];g.lineWidth=.3;g.stroke(paths[i])}
  else{g.fillStyle=tones[i];g.fill(paths[i])}
 }
 g.strokeStyle='#edf8a765';g.lineWidth=.2;g.stroke(stems)
 for(const [x,y,p] of blooms){
  g.fillStyle=autumn?'#f29b21':p<.29?'#ffdb4b':p<.52&&spring?'#ffbddb':'#fffde4'
  g.beginPath()
  for(let n=0;n<5;n++){
   const a=n*TAU/5,r=.77+p*.24
   g.ellipse(x+r*cos(a),y+r*.61*sin(a),.64,.43,a*.56,0,TAU)
  }
  g.fill()
  g.fillStyle='#cf7b16';g.beginPath();g.ellipse(x,y,.49,.33,0,0,TAU);g.fill()
 }
}
// Painted details of the old HD map still match these areas. Mask everything
// carrying buildings so the background stays clear even on a new save.
const riverMeadow='M-20 73L257 69L260 195L204 289L207 435L234 479L251 497L311 536L332 575L379 595L552 574L570 552L699 619L752 728L757 793L645 856L531 831L441 814L100 791L-21 710Z'
const hdCuts=[
 riverMeadow,
 'M631 45H808V182H631Z',
 'M1274 120Q1383 93 1553 128L1554 317Q1460 342 1317 318L1274 279Z',
 riverMeadow,
 riverMeadow,
 'M1057 867L1586 770V992H1057Z'
]
function grid(v){
 const n=v.pixelWidth>=6550||v.zoom>=2.7?16:v.pixelWidth>=3330?8:4
 // Keep 768px wide detail tiles, including for a 12,288px-equivalent map.
 const rows=round(n*H/W),tw=W/n,th=H/rows,result=[]
 const left=max(0,floor(v.left/tw)),right=min(n,ceil(v.right/tw))
 const top=max(0,floor(v.top/th)),bottom=min(rows,ceil(v.bottom/th))
 for(let i=left;i<right;i++)for(let j=top;j<bottom;j++){
  const box={left:i*tw,top:j*th,right:(i+1)*tw,bottom:(j+1)*th}
  result.push({n,rows,i,j,tw,th,box})
 }
 return result
}
function hdAreas(v,season){
 if(v.pixelWidth<2000||season===3||v.zoom<=1.13&&v.pixelWidth<3400)return []
 const candidates=[
  [0,0,266,496],[635,43,171,140],[1273,120,282,212],
  [0,496,529,362],[528,496,279,371],[1057,770,528,222]
 ]
 return candidates.flatMap(([x,y,w,h],i)=>{
  if(!intersects(v,x,y,w,h))return []
  if(i===1&&season===0||i===5&&season!==1)return []
  const img=images.get('hd'+i)||(!v.moving&&getImage('hd'+i,'low'))
  return img?[{id:i,img,mask:new Path2D(hdCuts[i]),x,y,w,h}]:[]
 })
}
function paintHD(g,layers,season,box){
 const edges=new Set()
 for(const a of layers){
  if(!intersects(box,a.x,a.y,a.w,a.h))continue
  g.save();g.clip(a.mask)
  g.globalAlpha=season===1?.98:season===2&&[0,3,4].includes(a.id)?.48:a.id===0?.71:.87
  g.drawImage(a.img,(a.id%3)*W/3,floor(a.id/3)*H/2,W/3+.08,H/2+.08)
  g.restore()
  edges.add(hdCuts[a.id])
 }
 if(!edges.size)return
 // Feather only the outside of each painted layer. The river and pasture
 // share a single outline, so no fading seam appears where files meet.
 g.save()
 g.globalCompositeOperation='destination-out';g.lineJoin='round'
 for(const d of edges){
  const p=new Path2D(d)
  for(const [w,a] of [[43,.12],[32,.16],[24,.24],[16,.37],[10,.5],[4,.8]]){
   g.strokeStyle='rgba(0,0,0,'+a+')';g.lineWidth=w;g.stroke(p)
  }
 }
 g.restore()
}
// Draw into the cached world tiles. A small colour guide selects the kind of
// mark at each point, so grass never grows on a painted road or in the river.
// This is sampled only when a new tile is built, never on the animation loop.
let guide
function stipple(g,box,season,n){
 const img=images.get(seasons[season])
 if(!img||n<8||!img.naturalWidth)return
 const x0=max(0,floor(box.left)-8),y0=max(0,floor(box.top)-8)
 const w=min(W-x0,ceil(box.right)-x0+8),h=min(H-y0,ceil(box.bottom)-y0+8)
 if(!guide){
  const sample=document.createElement('canvas')
  sample.width=sample.height=224
  guide=sample.getContext('2d',{willReadFrequently:true})
 }
 if(!guide?.getImageData)return
 let pixels
 try{
  guide.drawImage(img,x0*img.naturalWidth/W,y0*img.naturalHeight/H,w*img.naturalWidth/W,h*img.naturalHeight/H,0,0,w,h)
  pixels=guide.getImageData(0,0,w,h).data
 }catch{return}
 const winter=season===3,autumn=season===2
 const inks=['#fff0bd82','#a05a2b49','#81452275','#fff7dfc4','#bdc6da7b','#e9f8ffb5','#bbb7ff73',
  '#fff1baad','#6849068a','#ffd2588f','#f0751c86','#feffe87a','#c5ee56a1','#3968109e','#23420d75',
  '#ffdca6a4','#fffbdcc7','#ff95a996','#ffd120ca','#76f5f960','#fbfff8c2']
 const layer=inks.map(()=>new Path2D())
 const fleck=(i,x,y,u,v,r=0)=>{
  const p=layer[i]
  p.moveTo(x+u*cos(r),y+u*sin(r));p.ellipse(x,y,u,v,r,0,TAU)
 }
 const leaf=(i,x,y,u,v)=>{
  const p=layer[i]
  p.moveTo(x,y)
  p.quadraticCurveTo(x+u*.25-v*.27,y+v*.74+u*.16,x+u,y+v)
  p.quadraticCurveTo(x+u*.69+v*.25,y+v*.4-u*.17,x,y)
 }
 // The integer grid and sub-cell offsets are shared by neighbouring tiles.
 // Samples extend beyond each crop by more than the longest blade.
 for(let i=floor((box.left-5)/2);i<=ceil((box.right+5)/2);i++){
  for(let j=floor((box.top-5)/2);j<=ceil((box.bottom+5)/2);j++){
   const a=hash(i-91,j+765),b=hash(j*5+23,i+72)
   const x=i*2+a*2,y=j*2+b*2
   if(x<x0||y<y0||x>=x0+w||y>=y0+h)continue
   const k=((floor(y)-y0)*w+floor(x)-x0)*4
   const r=pixels[k],v=pixels[k+1],blue=pixels[k+2]
   const q=hash(198-j,i),u=hash(i,j*5+97)
   if(blue>v&&v>r+23&&blue-r>65&&!winter){
    if(q<.17)fleck(q<.04?20:19,x,y,.42+u*1.4,.11+b*.12,(a-.5)*.27)
   }else if(winter&&blue>r-8&&v>r-15&&r>98){
    if(q>.6)continue
    const s=.22+u*.64
    fleck(4,x,y+.2,s,.25*s,(b-.5)*.7)
    fleck(v>202&&q<.05?20:5,x-.18,y,s,.22*s,(b-.5)*.7)
    if(q<.022)fleck(20,x-.18,y,.08,s*.59)
   }else if(r>v+17&&r>141&&blue+24<v&&r-v<78&&blue>90){
    if(q>.37)continue
    const s=.18+u*.51
    fleck(q<.095?2:1,x,y+.1,s,.41*s,(b-.5)*.69)
    fleck(q<.09?3:0,x-.11,y-.12,s*.79,.28*s,(b-.5)*.69)
   }else if((autumn&&r>142&&r>v&&blue<v-24)||v>blue+43&&v>r*.94&&v>59){
    if(q>.64||!autumn&&grass(x,y)&&v>140&&q>.22)continue
    const gold=autumn&&r>v
    const s=.43+u*(n===16?1.76:1.3)
    const bright=gold?9:v>169?11:12,dark=gold?8:v>117?13:14
    const tilt=(a-.46)*1.59+.37*sin(y*.18+x*.12)
    leaf(dark,x,y,tilt*s,-s)
    leaf(bright,x-.19,y-.21,(tilt-.26)*s,-s*.9)
    if(q<.18){
     leaf(gold?10:12,x,y+.14,-1.39*s,-s*.64)
     leaf(bright,x,y,1.12*s,-s*.81)
    }
   }else if(!winter&&r>185&&blue>125&&(blue>v+6||v>184)&&q<.46){
    // High-value paint in the blossom clusters gets individually lit petals.
    const s=.45+u*.64
    for(let p=0;p<4;p++){
     const o=p*TAU/4+b
     fleck(p<2?16:r>v+21?17:15,x+cos(o)*s*.63,y+sin(o)*s*.45,s*.56,s*.34,o)
    }
    fleck(18,x,y,.25,.19)
   }
  }
 }
 g.save();g.globalAlpha=.69
 for(let i=0;i<inks.length;i++){g.fillStyle=inks[i];g.fill(layer[i])}
 g.restore()
}
function bake(item){
 const {n,box,tw,th,layers,season}=item,tile=document.createElement('canvas')
 const b=2,twpx=768,thpx=round(th/tw*twpx)
 tile.width=twpx+2*b;tile.height=thpx+2*b
 const g=tile.getContext('2d')
 if(!g)return null
 g.setTransform(twpx/tw,0,0,thpx/th,b-box.left*twpx/tw,b-box.top*thpx/th)
 paintHD(g,layers,season,box)
 stipple(g,box,season,n)
 meadowDetail(g,box,season,n)
 if(typeof Cropland!=='undefined'&&n>=8&&intersects(box,572,15,703,185))Cropland.grain(g,box,season,hash)
 return tile
}
function requestBake(){
 if(waiting||!needed.length)return
 waiting=true
 // Split the initial work over several frames; panning always replaces the
 // pending queue with the visible files instead of chasing obsolete tiles.
 requestAnimationFrame(()=>{
  waiting=false
  if(!needed.length)return
  const task=needed.shift()
  if(!tiles.has(task.key)){
   const tile=bake(task)
   if(tile){
    tiles.set(task.key,tile)
    while(tiles.size>tileLimit){
     const key=tiles.keys().next().value,evicted=tiles.get(key)
     tiles.delete(key)
     evicted.width=evicted.height=0
    }
    last=''
    refresh?.()
   }
  }
  requestBake()
 })
}
function surface(g,v,season){
 const layers=hdAreas(v,season)
 const list=grid(v)
 tileLimit=max(list.length+2,min(36,window.innerWidth<700?15:29))
 needed=[]
 for(const item of list){
  const {i,j,tw,th,n,box}=item
  if(n<8&&!meadowZones.some(([x,y,w,h])=>intersects(box,x-w,y-h,w*2,h*2))&&
     !layers.some(l=>intersects(box,l.x,l.y,l.w,l.h)))continue
  const key=[season,n,i,j,n>=8&&!!images.get(seasons[season]),...layers.filter(l=>intersects(box,l.x,l.y,l.w,l.h)).map(l=>l.id)].join('/')
  const bitmap=tiles.get(key)
  if(!bitmap){
   if(!v.moving)needed.push({...item,layers,key,season})
   continue
  }
  tiles.delete(key);tiles.set(key,bitmap)
  // Align adjacent tile edges to physical pixels even during fractional pinch.
  const sx=v.pixelWidth/W,sy=v.pixelHeight/H
  const x0=(round(i*tw*sx+v.offsetX)-v.offsetX)/sx
  const y0=(round(j*th*sy+v.offsetY)-v.offsetY)/sy
  const x1=(round((i+1)*tw*sx+v.offsetX)-v.offsetX)/sx
  const y1=(round((j+1)*th*sy+v.offsetY)-v.offsetY)/sy
  g.drawImage(bitmap,2,2,bitmap.width-4,bitmap.height-4,x0,y0,x1-x0,y1-y0)
 }
 if(needed.length){
  const distance=a=>Math.abs(a.box.left+a.tw/2-(v.left+v.right)/2)+Math.abs(a.box.top+a.th/2-(v.top+v.bottom)/2)
  needed.sort((a,b)=>distance(a)-distance(b))
  requestBake()
 }
}
// Shared threshing and loading aprons. Fan the compacted dirt out into
// the wheel tracks. A hard line across the main road looks like a speed bump.
function loadingBay(g,cx,cy,width,depth,winter,stone){
 g.save()
 g.translate(cx,cy);g.scale(width/124,depth/42)
 const earth=new Path2D('M-64 -7Q-48 0 -42 14C-37 29 -65 33 -85 41L-54 44Q-5 36 63 36C51 29 40 26 39 11Q42 1 58 -10Z')
 const wash=g.createLinearGradient(0,-12,3,38)
 const tint=winter?['#beb9a5','#e7d5b7','#e1ccad']:['#c8864f','#e4a468','#ffcc85']
 wash.addColorStop(0,tint[0]);wash.addColorStop(.37,tint[1])
 wash.addColorStop(.7,tint[2]+'ed');wash.addColorStop(1,tint[2]+'00')
 g.fillStyle=wash;g.fill(earth)
 g.save();g.clip(earth)
 for(const dx of [-1,1]){
  const d=new Path2D('M'+(23*dx)+' -6C'+(23*dx)+' 19 '+(17*dx)+' 30 '+(14*dx-51)+' '+(39+dx*4))
  for(const [color,thick] of [['#b9672e',9],['#fff2ca',6],['#f0aa5d',3]]){
   const z=g.createLinearGradient(0,-2,0,39)
   z.addColorStop(0,color+'46');z.addColorStop(.55,color+'82');z.addColorStop(1,color+'00')
   g.strokeStyle=z;g.lineWidth=thick;g.stroke(d)
  }
 }
 for(let j=0;j<197;j++){
  const y=hash(j,219)*42-4,x=(hash(27,j)-.5)*102
  g.globalAlpha=(.38+.46*hash(j,48))*min(1,(39-y)/21)
  ellipse(g,hash(j,118)>.49?'#ffe6b2':'#b47239',x,y,.3+hash(j,609)*1.27,.21+hash(146,j)*.45)
 }
 g.restore()
 if(stone){
  for(let row=0;row<3;row++){
   for(let j=-3;j<=2;j++){
    const seed=hash(j+13,row+15),x=j*17.8+(row%2?5:-2),y=row*6.1-8
    g.fillStyle='#96693c';g.beginPath();g.roundRect(x,y+.7,17.8,6.3,1.6);g.fill()
    g.fillStyle=['#e3bf8e','#efcea4','#dfb98a','#efc795'][floor(seed*4)]
    g.beginPath();g.roundRect(x+.22,y,17.39,5.84,1.46);g.fill()
    g.fillStyle='#ffedcfa6';g.fillRect(x+1,y+.83,14.25,.81)
    ellipse(g,'#af73414a',x+4+seed*9,y+3.6,seed*1.7+.35,.53)
   }
  }
 }
 // Grass clumps, stones and edge flowers interrupt the artificial symmetry.
 for(const side of [-1,1])for(let i=0;i<22;i++){
  const h=hash(i+56,32+side),y=i*1.25+1,x=side*((stone&&i<9?57:42)+h*16+max(0,y-17)*.82)
  if(winter){
   ellipse(g,'#a0b5c9',x,y,5.1,2.2);ellipse(g,'#fafdff',x,y-.8,4.7,2.1)
  }else{
   ellipse(g,'#614d1573',x,y,4.4,1.15)
   for(let k=0;k<4;k++)ellipse(g,['#758c16','#92af15','#c9db33','#e5ed58'][k],x+k-1,y-1.5,.89,1.5+hash(k,i)*2.65,.34*(k-1))
   if(h>.8){
    for(let k=0;k<5;k++)ellipse(g,'#fffce8',x+cos(k*1.26)*1.56,y-4+sin(k*1.26)*1.45,1.08,1.14)
    ellipse(g,'#eda128',x,y-4,1.1,1.02)
   }
  }
 }
 g.restore()
}
function serviceYard(g,s){
 const b=s.buildings,fast=s.total?.ship||s.jobs?.some(j=>j.route==='fast')
 const field=b.field||s.jobs?.some(j=>j.origin==='field')
 g.save();g.lineCap='round'
 // Faded junctions blend into the hand-painted main road. The side roads
 // use the very same control points as the simulated vehicle routes.
 function path(points,w,ends=false){
  if(visible){
   const xx=points.map(p=>p[0]),yy=points.map(p=>p[1])
   const left=min(...xx),top=min(...yy)
   if(!intersects(visible,left-w,top-w,max(...xx)-left+2*w,max(...yy)-top+2*w))return
  }
  const d=new Path2D()
  const a=points[0],z=points.at(-1)
  d.moveTo(...a)
  for(const [x,y] of points.slice(1))d.lineTo(x,y)
  const shades=[['#8d5b2c',1.13,.39],['#ce8c49',1.07,.94],['#f9bd79',1,.98],['#ffdda8',.83,.78],['#ebb375',.52,.55],['#ffe5b4',.435,.4],['#f1b366',.31,.48]]
  for(const [color,r,k] of shades){
   const shade=g.createLinearGradient(...a,...z)
   shade.addColorStop(0,color+'00')
   shade.addColorStop(.12,color);shade.addColorStop(.88,color)
   shade.addColorStop(1,ends?color+'00':color)
   g.strokeStyle=shade;g.globalAlpha=k;g.lineWidth=w*r;g.stroke(d)
  }
  // The road surface is stable across zoom, pan and a save/load.
  for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],[xx,yy]=points[i]
   const length=Math.hypot(xx-x,yy-y)
   const n=round(length*.76)
   for(let j=0;j<n;j++){
    const v=hash(i*311,j)*.98,k=hash(281+i,j)
    const px=x+(xx-x)*v,py=y+(yy-y)*v
    const side=(k-.5)*w
    const dx=(yy-y)/length,dy=(x-xx)/length
    g.globalAlpha=.2+hash(i+27,j+44)*.41
    ellipse(g,k>.46?'#fbdf9c':'#c97c39',px+side*dx,py+side*dy,.4+k*1.15,.42+k*.31,Math.atan2(yy-y,xx-x))
   }
  }
 }
 path([[989,778],[1043,768],[1103,760],[1157,754],[1221,751],[1295,743],[1336,735]],32,true)
 g.globalAlpha=1
 const winter=Dairy.climate(s).season===3
 // The warehouse pad tucks under the actual building, leaving the thru lane open.
 loadingBay(g,1291,700,108,50,winter,!!b.cold)
 loadingBay(g,b.works?1106:1128,493,b.works?143:111,35,winter,true)
  if(b.garage)path([[971,776],[965,752],[962,732],[963,711],[969,690]],25)
 if(b.lab)path([[798,578],[804,554],[800,517],[790,482],[788,442],[792,401],[799,362]],19)
 if(typeof Landscape!=='undefined'){
  if(fast)path(Landscape.routes.fast.points.filter(p=>p.y>=446).map(p=>[p.x,p.y]),29,true)
  if(field)path(Landscape.routes.field.points.filter(p=>p.x>798).map(p=>[p.x,p.y]),22,true)
 }
 g.restore()
}
function flag(g,x,y,k=1,t=0,color='#ea6448'){
 g.save();g.translate(x,y);g.scale(k,k)
 g.lineCap='round';g.lineWidth=2.4;g.strokeStyle='#785028'
 g.beginPath();g.moveTo(0,0);g.lineTo(0,-31);g.stroke()
 g.fillStyle='#fff8de';g.beginPath();g.arc(0,-32,2.2,0,TAU);g.fill()
 g.fillStyle=color;g.beginPath();g.moveTo(1,-30)
 g.bezierCurveTo(7,-33,13,-24+sin(t)*2,20,-28+sin(t+.3)*3)
 g.lineTo(15,-22+sin(t+.3)*3);g.lineTo(19,-16+sin(t+.3)*3)
 g.bezierCurveTo(12,-14+sin(t)*2,8,-21,1,-18)
 g.fill();g.restore()
}
function ellipse(g,c,x,y,w,h,ang=0){
 g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,ang,0,TAU);g.fill()
}
// Short roofs carry visible loads of snow even on clear winter days. These
// eaves follow the painted perspective of each building's sprite.
const eaves={
 barn1:[[363,397,425,397],[389,380,447,375],[418,359,492,349],[444,344,597,309]],
 barn2:[[383,387,444,399],[425,299,497,312],[436,278,516,291],[455,239,519,239],[385,377,449,389]],
 barn3:[[339,397,394,409],[355,388,414,399],[401,310,449,318],[394,285,463,295],[606,395,706,383],[619,382,690,372]],
 coop:[[992,414,1058,409],[1062,409,1131,357],[1131,357,1192,407],[1082,417,1179,417]],
 works1:[[1014,326,1043,326],[1073,326,1109,324],[1130,325,1173,321],[1044,376,1071,375],[1168,370,1204,369]],
 works2:[[989,354,1072,347],[1013,383,1081,379],[1079,286,1114,298],[1158,338,1204,334],[1193,373,1233,372]],
 works3:[[975,396,1090,396],[999,378,1083,377],[1122,325,1159,336],[1188,364,1227,365],[1218,389,1245,387]],
 tent:[[1216,658,1348,657],[1243,637,1320,636]],
 cold1:[[1189,643,1263,611],[1262,610,1329,593],[1340,656,1391,635],[1326,640,1375,622]],
 cold2:[[1128,637,1260,600],[1157,620,1264,591],[1268,601,1374,649],[1377,647,1431,620],[1354,601,1402,622]],
 cold3:[[1075,638,1184,580],[1185,579,1252,561],[1184,582,1266,626],[1279,622,1360,578],[1364,575,1469,638],[1378,567,1459,614]],
 garage1:[[911,632,950,609],[953,607,992,599],[993,636,1029,629]],
 garage2:[[889,648,911,626],[919,625,952,625],[981,625,1025,625],[1028,625,1046,645]],
 lab1:[[731,313,757,313],[777,282,809,272],[810,313,830,314],[827,294,850,306]],
 lab2:[[709,314,751,315],[722,300,756,300],[818,318,860,318],[819,303,845,305]]
}
function snowOnRoof(g,key){
 const bis=eaves[key]
 if(!bis)return
 g.save();g.lineCap='round'
 for(const [a,b,x,y] of bis){
  const angle=Math.atan2(y-b,x-a),n=Math.ceil(Math.hypot(y-b,x-a)/4)
  g.beginPath();g.moveTo(a,b);g.lineTo(x,y)
  g.strokeStyle='#6e82ae9e';g.lineWidth=6.4;g.stroke()
  g.strokeStyle='#d9e9ff';g.lineWidth=4.4;g.stroke()
  for(let j=0;j<=n;j++){
   const i=j/n,xx=a+(x-a)*i,yy=b+(y-b)*i
   const k=hash(a,j)
   ellipse(g,'#e2edffda',xx,yy-2,3+k*2.1,2+k*2.7,angle)
   ellipse(g,'#fffefa',xx,yy-1.9,2.3+k*1.81,1.28+k*2.12,angle)
   if(k>.92)ellipse(g,'#c9e9ff',xx,yy+3.2,.74,4,.02)
  }
 }
 g.restore()
}
function site(g,s,id,v,season){
 const p=stage(s,id)
 const {key,x,y,w,h,level}=p
 if(!intersects(v,x-w*.7,y-h-32,w*1.4,h+65))return
 if(!key){
  if(id==='barn'&&!s.building){
   sprite(g,'tools',x,y,154)
   flag(g,x-92,y-16,1.7)
  }
  return
 }
 if(!sprite(g,key,x,y,w)){
  if(id==='barn')sprite(g,'shed',x,y,w)
  return
 }
 if(season===3){
  g.save()
  if(id==='cold'){
   const r=w/[195,250,345,440][level]
   g.translate(x,y);g.scale(r,r);g.translate(-1279,-749)
  }
  snowOnRoof(g,key);g.restore()
 }
 // A fully equipped laboratory has two outdoor buffer tanks. The largest
 // garage has a solar canopy and exterior pump. Each level has a silhouette.
 if(level===3&&id==='lab'){
  for(const [dx,d] of [[-87,8],[-67,1]]){
   const grad=g.createLinearGradient(x+dx-11,y,x+dx+11,y)
   for(const [l,c] of [[0,'#4f716b'],[.15,'#c3d6cb'],[.3,'#ffffff'],[.6,'#a9c8cd'],[1,'#577477']])grad.addColorStop(l,c)
   const a=x+dx,b=y-10-d
   ellipse(g,'#263d2c66',a,b+2,14,5);ellipse(g,grad,a,b,11,4)
   g.fillStyle=grad;g.fillRect(a-11,b-36,22,36)
   ellipse(g,'#e6f2f1',a,b-36,11,5);ellipse(g,'#238487',a,b-37,8,3)
   g.fillStyle='#309b95';g.fillRect(a-11,b-27,22,4)
  }
 }
 if(level===3&&id==='garage'){
  g.save();g.translate(x-20,y-90);g.transform(1,0,-.84,.55,0,0)
  g.fillStyle='#6b392b';g.fillRect(-1,3,83,28)
  g.fillStyle='#ffe1bd';g.fillRect(0,0,82,27)
  const glass=g.createLinearGradient(0,0,0,27)
  glass.addColorStop(0,'#143757');glass.addColorStop(1,'#3996af')
  g.fillStyle=glass
  for(let j=0;j<2;j++)for(let i=0;i<5;i++)g.fillRect(1+i*16,1+j*13,15,12)
  g.restore()
 }
}
function surroundings(g,s,v,season){
 serviceYard(g,s)
 if(v.pixelWidth>1700&&intersects(v,564,0,695,324)){
  g.save()
  g.globalAlpha*=Math.min(1,(v.pixelWidth-1700)/1150)
  if(typeof Cropland!=='undefined')Cropland.fence(g,season)
  if(typeof Outskirts!=='undefined')Outskirts.orchard(g,season)
  g.restore()
 }
 if(typeof Cropland!=='undefined'&&v.pixelWidth>1700&&intersects(v,631,45,185,144))Cropland.mill(g,season,hash)
 const {field,mill}=s.buildings
 if(mill&&intersects(v,537,68,171,154)){
  if(mill===3)sprite(g,'silo',586,190,78)
  sprite(g,'silo',630,192,[0,67,91,108][mill])
 }
 if(field&&intersects(v,798,30,437,171)){
  for(let i=0;i<field;i++)flag(g,838+i*82,169+i*5,.79,i,'#ec803e')
  if(field===3)sprite(g,'silo',1188,192,69)
 }
 for(const id of ['lab','barn','works','garage','cold'])site(g,s,id,v,season)
}
// Cache the illustrated ground separately. Only the small live layer needs
// a frame, and the dialog closes its loop on every exit or view change.
let postcardBase=null
function postcard(el,s,c,still=false,kind='morning',moment){
 if(!el)return
 const g=el.getContext('2d')
 if(!g)return
 // Never rasterize a 1110-pixel-wide scene on a narrow, low-DPI display.
 // Retain the most recent static backdrop across openings on this farm.
 if(el.clientWidth){
  const width=Math.ceil(el.clientWidth*Math.min(2,window.devicePixelRatio||1))
  if(width<el.width){el.height=Math.ceil(el.height*width/el.width);el.width=width}
 }
 const season=c.season
 const baseKey=[season,el.width,...Object.keys(plots).map(k=>s.buildings[k]),!!s.building,
  !!s.total?.ship||!!s.jobs?.some(j=>j.route==='fast'),!!s.jobs?.some(j=>j.origin==='field')].join(',')
 if(postcardBase?.key!==baseKey){
  if(postcardBase)postcardBase.ground.width=postcardBase.ground.height=0
  const ground=document.createElement('canvas')
  ground.width=el.width;ground.height=Math.ceil(820*el.width/W)
  postcardBase={key:baseKey,ground,version:-1}
 }
 const base=postcardBase,ground=base.ground,ctx=ground.getContext('2d')
 const scene=typeof Landscape==='undefined'?null:Landscape.morningScene()
 const box={left:0,top:0,right:W,bottom:820,pixelWidth:el.width}
 const rim=typeof Outskirts!=='undefined'?Outskirts:null
 const view={...box,top:-447}
 const scale=el.width/W
 const started=performance.now()
 const copy={...s,today:{...s.today}}
 // A preview uses its own time of day. Orders and animal state stay exactly
 // where they were, including if the player closes the card mid-transition.
 function lightAt(ms,t){
  const preview=moment?.()
  const elapsed=still?100:Math.max(0,(ms-started)*.001)
  let minute=preview??s.today.minutes
  if(kind==='end'&&preview===undefined){
   const u=Math.min(1,elapsed/8)
   minute=minute+(838-minute)*u*u*(3-2*u)
  }
  copy.today.minutes=Math.round(minute)
  const a=Dairy.sky(copy,t)
  if(kind==='morning'&&!still&&elapsed<4.7&&Dairy.sunlight){
   const u=elapsed/4.7,hr=a.sunrise-.42+Math.max(0,a.hour-a.sunrise+.42)*(1-(1-u)**2)
   return {...a,...Dairy.sunlight(hr,a.season,a.clouds,a.rain,a.snow,a.fog),hour:hr}
  }
  return a
 }
 const backdrop=document.querySelector('#valley')
 let closed=false,frameId=0,prior=-500,inView=true,observer
 const queue=()=>{if(!closed&&inView&&!frameId&&!document.hidden)frameId=requestAnimationFrame(render)}
 const bake=()=>{
  const source=getImage(seasons[season])||(backdrop?.complete&&backdrop.naturalWidth&&backdrop.dataset.season===String(season)?backdrop:null)
  if(!source)return false
  ctx.setTransform(scale,0,0,scale,0,0)
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
  ctx.drawImage(source,0,0,W,H)
  surroundings(ctx,s,box,season)
  base.version=revision
  return true
 }
 function render(ms){
  frameId=0
  if(closed||document.hidden||!el.isConnected)return
  if(!still)queue()
  if(ms-prior<70&&!still)return
  if(base!==postcardBase||base.version!==revision&&!bake())return
  prior=ms
  // The first RAF timestamp can predate the click that opened this card
  // when the landscape finishes decoding between two tasks in one frame.
  const t=still?0:Math.max(0,(ms-started)*.001)
  const climate=lightAt(ms,t)
  g.setTransform(scale,0,0,scale,0,Math.round(447*scale))
  g.drawImage(ground,0,0,W,820)
  if(rim)rim.paint(g,{s,c:climate,t,reduce:still,bounds:view})
  if(scene)scene(g,s,climate,t,still)
  if(kind==='end'&&climate.night>.98&&frameId){cancelAnimationFrame(frameId);frameId=0}
 }
 getImage(seasons[season])
 // Give priority to the text and live controls. Until the initial frame
 // the canvas shows its seasonal CSS image. Closing cancels pending work.
 queue()
 if(typeof IntersectionObserver!=='undefined'&&!still){
  observer=new IntersectionObserver(([entry])=>{
   inView=!!entry?.isIntersecting
   if(!inView&&frameId){cancelAnimationFrame(frameId);frameId=0}
   else if(inView)queue()
  })
  observer.observe(el)
 }
 const images=[...downloads.values(),backdrop].filter(Boolean)
 if(still)for(const image of images)image.addEventListener?.('load',queue)
 document.addEventListener('visibilitychange',queue)
 el.repaint=queue
 return ()=>{
  el.repaint=null
  observer?.disconnect()
  closed=true
  if(frameId)cancelAnimationFrame(frameId)
  for(const image of images)image.removeEventListener?.('load',queue)
  document.removeEventListener('visibilitychange',queue)
 }
}
function paint(s,v){
 if(!canvas||!s?.buildings||!context)return
 visible=v
 const season=Dairy.climate(s).season??1,fieldJob=s.jobs?.some(j=>j.type==='feed'&&j.origin==='field')
 const key=[v.w,v.h,v.pixelWidth,v.pixelHeight,v.offsetX,v.offsetY,v.moving,season,revision,
   ...Object.keys(plots).map(k=>s.buildings[k]),!!s.building,fieldJob,!!s.total?.ship||!!s.jobs?.some(j=>j.route==='fast')].join(',')
 if(key===last)return
 last=key
 canvas.style.width=v.w+'px';canvas.style.height=v.h+'px'
 canvas.style.left=-v.x+'px';canvas.style.top=-v.y+'px'
 if(canvas.width!==v.pw||canvas.height!==v.ph){
  canvas.width=v.pw;canvas.height=v.ph
 }
 const g=context
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality=v.moving?'medium':'high'
 g.setTransform(1,0,0,1,0,0)
 g.clearRect(0,0,v.pw,v.ph)
 g.setTransform(v.pixelWidth/W,0,0,v.pixelHeight/H,v.offsetX,v.offsetY)
 // Release art for other seasons and retired levels after a transition.
 for(const id of images.keys()){
  if(seasons.includes(id)&&id!==seasons[season]||
     id.startsWith('hd')&&season===3||
     id==='land-shelter'&&s.buildings.barn>1||
     /^land-(barn|works)[12]$/.test(id)&&s.buildings[id.slice(5,-1)]>Number(id.at(-1)))images.delete(id)
 }
 backdrop(season)
 const source=getImage(seasons[season])
 if(source)g.drawImage(source,0,0,W,H)
 surface(g,v,season)
 surroundings(g,s,v,season)
 // After starting the visible scenery, warm up the current building atlases
 // for a first pan across the valley. Extra detail remains viewport-only.
 for(const id of ['barn','works','cold','lab','garage']){
  const sheet=art[stage(s,id).key]?.[0]
  if(sheet&&!images.has(sheet))getImage(sheet)
 }
}
// Render frame, masonry, crew and the finished structure progressively. No
// simulation state lives in this layer, including while a save is reloaded.
function worker(g,x,y,k,t,dir=1){
 g.save();g.translate(x,y);g.scale(k*dir,k)
 const stroke=(c,r,x1,y1,x2,y2)=>{
  g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.strokeStyle=c;g.lineWidth=r;g.stroke()
 }
 const box=(c,x,y,w,h,r)=>{
  g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()
 }
 const swing=(.5+.5*sin(t))**2
 // Stack the boards immediately beneath the striking face of the hammer.
 for(let i=0;i<3;i++){
  box('#8b502e',12,-(i+1)*3.7,15,3.8,.45)
  box('#d89d59',12.5,-(i+1)*3.7,12+i%2,2.95,.45)
  box('#ffce82',13,-(i+1)*3.7,10+i%2,1,.4)
 }
 stroke('#4c4d54',.85,20,-13.2,20,-10)
 stroke('#737781',1,18.95,-13.4,21.05,-13.4)
 ellipse(g,'#3828166a',1,0,9,2.2)
 g.lineCap='round'
 for(const d of [-1,1]){
  stroke('#174166',5.4,1.2*d,-12,3.8*d,-3)
  stroke('#2d74a0',2.3,1.6*d,-11,3.8*d,-3)
  box('#48291e',d*3.8-2.4,-4,6.5,4,1.7)
  box('#895233',d*3.8-2.4,-4,6.5,2.4,1.6)
 }
 g.translate(0,-11);g.rotate(-.03+.1*swing);g.translate(0,11)
 stroke('#4a2d1e',3.4,4,-13,9,-15)
 ellipse(g,'#e49329',9,-15,2.1,2.2)
 ellipse(g,'#15625f',0,-16,6,8)
 ellipse(g,'#2e9c89',1,-16,5,7.2)
 box('#215682',-5.8,-16,12,7.7,2)
 stroke('#4b92ad',1.8,-3,-20,-1,-14)
 stroke('#503c2a',2,-5.5,-11,5.8,-11)
 box('#f4bb5c',1,-12.2,3.3,2.4,.5)
 // Head, cheek, hard hat and a short blink on a different cycle from the mallet.
 ellipse(g,'#8a4927',-.2,-25.3,6.1,6.9)
 ellipse(g,'#efaf76',1,-25.1,6,6)
 ellipse(g,'#ffd4a3',2.1,-25.1,4.95,5.3)
 ellipse(g,'#ad5831',-3.65,-24.6,2.5,2.9)
 ellipse(g,'#f4b57d',-3.8,-23.8,1.65,2)
 ellipse(g,'#fff6e7',4.1,-24.8,1.6,1.8)
 ellipse(g,'#453326',4.4,-24.8,1.1,cos(t*.31)>.996?.23:1.45)
 ellipse(g,'#fff',4.5,-25.4,.36,.44)
 ellipse(g,'#ffae78',6.85,-22.9,1.28,1.08)
 ellipse(g,'#ef8c65',2.2,-22.6,1.25,.67)
 g.beginPath();g.moveTo(3.4,-21.56);g.quadraticCurveTo(4.5,-20.53,5.66,-21.63)
 g.strokeStyle='#773a33';g.lineWidth=.61;g.stroke()
 ellipse(g,'#bf691d',0,-29,7.1,5.6)
 ellipse(g,'#fbad09',.2,-29.6,6.8,5.44)
 ellipse(g,'#ffe369',1,-30.2,5.4,4.3)
 stroke('#f2ad09',1.2,1.3,-34.9,2.1,-29.5)
 ellipse(g,'#cb6611',1.6,-27.7,8.7,1.86)
 ellipse(g,'#ffc629',1.6,-28.4,8.7,1.74)
 ellipse(g,'#fff2af',2.5,-28.82,5.71,.48)
 // A hinged forearm and a second pivot give the hammer a sharp contact
 // followed by a longer backswing. The tool stays in the hand throughout.
 const hx=8+swing*2.72,hy=-22+swing*7.5
 stroke('#8d4929',3.86,-3.1,-16,1.2,-13.8)
 stroke('#b3d9bc',3.8,-3.5,-16.4,1.3,-14.1)
 stroke('#f9ca8d',3.2,1.3,-14.1,hx,hy)
 g.save();g.translate(hx,hy);g.rotate(.03+swing*1.42)
 stroke('#844524',2.2,0,2.6,0,-9)
 stroke('#da994e',1,0,2.4,0,-8)
 box('#2c4053',-4.4,-10.4,9.2,4.1,.7)
 box('#738995',-3.8,-10.25,7.8,1.76,.5)
 box('#adbbc3',3.95,-10.4,1.8,4.3,.68)
 g.restore()
 ellipse(g,'#ad5527',hx,hy+.3,2.5,2.46)
 ellipse(g,'#f6a42f',hx,hy,2.23,2.16)
 ellipse(g,'#ffc259',hx+.7,hy-.5,1.46,1.07)
 if(swing>.91)for(let i=0;i<4;i++){
  const q=(swing-.91)/.09
  ellipse(g,'#ffe99b',20+q*(i-1.2)*3,-11-q*(i+1)*1.85,.68,.96,i*.51)
 }
 g.restore()
}
function working(g,s,now,t){
 const q=s.building
 if(!q||!plots[q.id])return
 const p=stage({...s,buildings:{...s.buildings,[q.id]:q.to}},q.id)
 const {x,y}=p
 if(visible&&!intersects(visible,x-p.w*.73,y-p.h-43,p.w*1.46,p.h+88))return
 const k=Math.max(0,Math.min(1,(now-q.start)/Math.max(1,q.end-q.start)))
 const w=p.w*.91,h=Math.min(p.h*.9,195)
 g.save()
 if(p.key){
  g.save()
  const hh=(.16+.84*k)*p.h
  g.beginPath();g.rect(x-p.w*.52,y-hh,p.w*1.04,hh+14);g.clip()
  sprite(g,p.key,x,y,p.w,.46+.54*k)
  g.restore()
 }
 g.translate(x-w/2,y)
 const n=Math.max(2,Math.floor(w/63)),m=Math.max(1,Math.round(h/54))
 const u=max(0,min(1,k*1.72)),height=min(h,min(58,h)+(h-min(58,h))*u*u*(3-2*u))
 const joist=(x1,y1,x2,y2,size)=>{
  g.lineCap='round'
  for(const [c,off,r] of [['#663c1e',.85,size+1.7],['#bc7636',0,size],['#f6b962',-.35,size*.55],['#ffe39d',-.75,.9]]){
   g.beginPath();g.moveTo(x1,y1+off);g.lineTo(x2,y2+off);g.strokeStyle=c;g.lineWidth=r;g.stroke()
  }
 }
 const row=h/m
 g.globalAlpha=1-.96*max(0,(k-.81)/.19)
 for(let i=0;i<=n;i++){
  const X=w*i/n
  ellipse(g,'#3c271d5c',X,2,9,3.2)
  joist(X,1,X,-height-4,4.2)
  if(i===n)break
  for(let j=0;j<m&&j*row<height;j++){
   const Y=-row*j,top=max(-height,Y-row)
   if((j+i)%2)joist(X,Y,w*(i+1)/n,top,2.3)
   else joist(X,top,w*(i+1)/n,Y,2.3)
  }
 }
 for(let j=0;j<=m&&j*row<height+row;j++){
  const y=-min(height,j*row)
  joist(-3,y,w+3,y,4.7)
  for(let i=0;i<=n;i++){
   ellipse(g,'#6e4831',w*i/n,y+.43,1.7,1.8)
   ellipse(g,'#c7c8ad',w*i/n,y,1.24,1.34)
   ellipse(g,'#fff9ee',w*i/n-.45,y-.55,.52,.5)
  }
 }
 flag(g,0,-height,1,t*4)
 if(height>55){
  g.save();g.translate(w-34,5);g.rotate(.14)
  for(const x of [0,13])joist(x,0,x,-height-9,2.6)
  for(let y=7;y<height+10;y+=10)joist(0,-y,13,-y,2.1)
  g.restore()
 }
 sprite(g,'tools',w*.24,14,min(120,w*.66))
 worker(g,w*.68,9,min(w/99,1.53),t*4.3,-1)
 if(h>80)worker(g,w*.35,-height,min(w/102,1.17),t*3.8+2)
 if(w>121){
  g.beginPath();g.roundRect(w*.5-45,12,90,7,3.5);g.fillStyle='#133e32';g.fill()
  g.beginPath();g.roundRect(w*.5-43,14,max(2,86*k),3,1.5);g.fillStyle='#ffe277';g.fill()
 }
 g.restore()
}
function packageAt(g,item,x,y,size){
 const aspect=(item.naturalWidth||item.width||1)/(item.naturalHeight||item.height||1)
 const w=size*min(1,aspect),h=size*min(1,1/aspect)
 g.drawImage(item,x-w*.5,y-h,w,h)
}
function stream(g,s,t,job,now){
 const p=stage(s,'works')
 if(visible&&!intersects(visible,p.x-90,p.y-75,183,110))return
 const f=max(0,min(1,(now-job.start)/max(1,job.end-job.start)))
 const bottle=Number.isInteger(job.lot?.p)?getImage('p'+job.lot.p):null
 g.save();g.translate(p.x+18,p.y+1)
 const box=(x,y,w,h,r,c)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()}
 ellipse(g,'#391f0e55',0,-2,72,7)
 for(const x of [-48,42]){
  box(x,-22,6,20,1,'#315565');box(x+1,-22,2,20,1,'#dff1eb')
 }
 box(-58,-21,116,12,6,'#183e50');box(-57,-19,114,9,4,'#427e92')
 for(let i=0;i<11;i++){
  const x=-51+i*10.3,a=-t*6
  ellipse(g,'#bccacc',x,-15,3.2,3.2)
  ellipse(g,'#647b80',x+cos(a)*1.58,-15+sin(a)*1.58,1.2,1.2)
 }
 box(-58,-24,116,4,2,'#f6c14b')
 for(let i=0;i<5;i++){
  const u=(i/5+t*.28)%1,x=(u-.5)*102
  g.save();g.globalAlpha=min(1,min(u,1-u)*11)
  if(bottle)packageAt(g,bottle,x,-23,26)
  else{
   box(x-5,-42,10,18,3,'#fffdf2');box(x-6,-36,12,9,1,'#78bdca');box(x-3,-46,6,5,1,'#1e639d')
  }
  g.restore()
 }
 box(-48,0,96,7.5,3.75,'#174f39');box(-46,1.75,max(2,92*f),4,2,'#fff5b4')
 g.restore()
}
function stock(g,s){
 // Show only finished stock, with the package of the real lot visible on
 // top. Raw milk and goods that have not reached the depot are excluded.
 if(!s.lots?.length)return
 const p=stage(s,'cold')
 const x=p.x-.41*p.w,y=p.y-7
 if(visible&&!intersects(visible,x-60,y-82,125,97))return
 const lots=s.lots.filter(a=>a.p>=0&&a.qty>0).sort((a,b)=>a.end-b.end).slice(0,3)
 if(!lots.length)return
 g.save();g.translate(x,y)
 ellipse(g,'#36250e76',4,0,45,7)
 for(const [i,lot] of lots.entries()){
  const h=14*min(3,lot.qty)
  g.save();g.translate((i-(lots.length-1)*.5)*25,0)
  for(let j=0;j<h;j+=14){
   g.fillStyle='#854620';g.fillRect(-12,-j-16,24,16)
   g.fillStyle='#d68b32';g.fillRect(-11,-j-15,22,14)
   g.fillStyle='#ffc35f';g.fillRect(-11,-j-14,18,13)
   g.fillStyle='#fff2ad';g.fillRect(-4,-j-15,4,13)
   g.fillStyle='#e49132';g.fillRect(-11,-j-6,18,1)
  }
  const item=getImage('p'+lot.p)
  if(item)packageAt(g,item,0,-h-2,26)
  g.restore()
 }
 g.restore()
}
function eventDecor(g,s,t,c){
 const e=s.story||{id:-1}
 if(e.id===-1&&!s.today?.fair)return
 function festoon(x,y,w,hang){
  const cord=u=>y+hang*4*u*(1-u)
  g.save();g.lineCap='round'
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+w*.5,y+hang*2,x+w,y)
  g.strokeStyle='#604226';g.lineWidth=1.42;g.stroke()
  const n=floor(w/15)
  for(let i=1;i<n;i++){
   const u=i/n,X=x+u*w,Y=cord(u),r=sin(t*3+i*.25)*.13*c.wind
   g.save();g.translate(X,Y);g.rotate(r)
   g.fillStyle=['#f46f47','#fbd054','#44b781','#65bcdf'][i%4]
   g.beginPath();g.moveTo(-6,0);g.lineTo(6,0);g.lineTo(1,16);g.fill()
   g.restore()
  }
  g.restore()
 }
 if(e.id===7||e.id===29)festoon(238,505,323,27)
 if([18,20,21,22,23,27].includes(e.id)||s.today?.fair)festoon(1291,205,212,15)
 if(e.id===0&&e.chosen===1){
  // Heat-wave mitigation is visible directly at the water trough.
  g.save();g.translate(132,664)
  ellipse(g,'#38562673',-3,2,47,12)
  g.fillStyle='#79522f';g.fillRect(-30,-65,4,68)
  g.fillRect(19,-67,4,55)
  for(let i=0;i<7;i++){
   const x=-41+i*12
   g.fillStyle=i%2?'#fff5dd':'#34954f'
   g.beginPath();g.moveTo(x+10,-78);g.lineTo(x+22,-78);g.lineTo(x+12,-58)
   g.quadraticCurveTo(x+6,-49+sin(t+i)*1.4,x,-58);g.fill()
  }
  g.restore()
 }
 if(e.id===12){
  g.save();g.translate(191,333);g.rotate(.22)
  g.fillStyle='#673e1a'
  for(const x of [-16,12])g.fillRect(x,-14,4,15)
  g.fillStyle='#fffcdf';g.fillRect(-22,-18,44,9)
  for(let i=-2;i<=1;i++){
   const x=i*10+2
   g.beginPath();g.moveTo(x,-9);g.lineTo(x+4,-18);g.lineTo(x+9,-18);g.lineTo(x+5,-9)
   g.fillStyle='#de4b30';g.fill()
  }
  g.restore()
 }
}
function ambient(g,s,t,now,c){
 const b=s.buildings
 if(!b)return
 if(s.building)working(g,s,now,t)
 const make=s.jobs?.find(j=>j.type==='make'&&j.start<=now&&j.end>now)
 if(make)stream(g,s,t,make,now)
 if(s.building?.id!=='cold')stock(g,s)
 eventDecor(g,s,t,c)
 if(s.league&&b.barn>0){
  const medal=s.league.cups.findIndex(n=>n>0)
  if(medal>=0){
   const x=stage(s,'barn').x-stage(s,'barn').w*.44
   flag(g,x,530,1.65,t*3*c.wind,['#ffb417','#b2d9eb','#ce7234'][medal])
   ellipse(g,'#fff6d5',x+10,490,3,3)
  }
 }
 if(b.mill)flag(g,677,182,1.06,t*3*c.wind,'#c84630')
 if(b.field>1&&!s.jobs?.some(j=>j.origin==='field'&&j.type==='feed')&&
    (!visible||intersects(visible,776,60,290,124))){
  const a=c.night>.69?.8:sin(t*.23),turn=cos(t*.23)
  g.save()
  g.translate(913+a*75,137+a*8+sin(t*15)*.53)
  g.scale((c.night>.69?1:turn<0?-1:1)*(.62+.38*min(1,abs(turn)*4)),1)
  sprite(g,'tractor',0,0,b.field>2?101:78)
  g.restore()
 }
 if(b.cold>=2){
  const cold=stage(s,'cold'),scale=cold.w/[195,250,345,440][b.cold]
  g.save();g.translate(cold.x,cold.y);g.scale(scale,scale);g.translate(-1279,-749)
  const fans=b.cold===3?[[1255,578,13],[1318,578,13]]:[[1290,582,9],[1318,582,9]]
  for(const [x,y,r] of fans){
   g.save();g.translate(x,y);g.scale(1,b.cold===3?.47:.88)
   g.rotate(t*(2.3+c.wind))
   for(let j=0;j<6;j++){
    g.rotate(TAU/6)
    ellipse(g,'#aabfc99e',r*.5,0,r*.44,r*.1,-.24)
   }
   ellipse(g,'#e6eeef',0,0,1.5,1.5);g.restore()
  }
  g.restore()
 }
 if(b.lab>=2&&s.research){
  const p=stage(s,'lab')
  ellipse(g,'#ecfff8',p.x+26,p.y-p.h+6,1.4+Math.max(0,sin(t*4)),1.8)
 }
}
function suspend(){
 if(postcardBase)postcardBase.ground.width=postcardBase.ground.height=0
 postcardBase=null
 needed=[];last='';visible=null
 for(const tile of tiles.values())tile.width=tile.height=0
 tiles.clear();images.clear();downloads.clear()
 if(guide){guide.canvas.width=guide.canvas.height=0;guide=null}
 if(canvas)canvas.width=canvas.height=0
}
// HD paintings have their own proportions. Keep the light mask on the same
// source as sprite(), even on the frame the higher resolution finishes loading.
function lightKey(key){
 const sheet=art[key]?.[0]
 if(sheet==='land-dairy'&&images.get('land-'+key))return key+'HD'
 return images.get(sheet)?key:null
}
return {paint,postcard,attach,ambient,plots,stage,grid,sprite,suspend,lightKey,warm,progress,reconnect,ready}
})()
