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

// Visual pasture simulation. A destination stays reserved until an animal
// reaches it. This permits free movement in both axes and a real gait without
// tunnelling or two cows simultaneously occupying the drinking trough.
const paddocks=[
 {size:1.13, spots:[
  [395,607,'eat'],[183,675,'drink'],[510,700],[305,769],[520,617],
  [333,686],[452,766],[202,763],[588,672],[438,681],[284,659]
 ]},
 {size:.865,spots:[
  [386,604,'eat'],[168,665,'drink'],[534,687],[321,765],[500,616],[192,749],[437,762],
  [407,683],[289,680],[593,654],[558,758],[249,763],[356,612],[444,695],[251,650],[183,710],[216,657],[346,690],[472,685],[498,743],[525,611],[610,658],[141,701]
 ]},
 {size:.693,spots:[
  [379,597,'eat'],[161,662,'drink'],[553,678],[330,764],[473,604],[214,751],[446,759],
  [355,678],[257,665],[576,609],[545,745],[455,680],
  [300,607],[556,613],[156,730],[352,729],[247,719],[625,665],[396,689],[304,719],
  [508,745],[113,700],[179,615],[425,625],[391,767],[582,721],[194,630],[228,643],[217,700],[245,735],[274,767],[362,769],[462,760],[554,668],[530,728]
 ]}
]
function blendStep(f) {
 // Constant velocity through the middle of the path, eased only at the ends.
 const a=.13
 return (f<a?f*f/(2*a):f>1-a?1-a-(1-f)**2/(2*a):f-a/2)/(1-a)
}
function sample(a,t){
 if(!a.path)return {...a.at,moving:0,distance:0}
 const p=a.path,f=clamp((t-p.start)/p.duration),u=blendStep(f)
 return {x:a.at.x+(p.to.x-a.at.x)*u,y:a.at.y+(p.to.y-a.at.y)*u,
  moving:smooth(f/.13)*smooth((1-f)/.13),distance:u*p.length}
}
function clearPath(a,path,others,t){
 const dx=a.k*124,dy=a.k*87
 // Compare in space AND time. A crossing can open up as soon as the other
 // cow has left. Include the other endpoint so idle animals are protected.
 const candidate={at:a.at,path}
 for(const b of others){
  if(a===b||b.home)continue
  const finish=Math.max(path.start+path.duration,b.path?b.path.start+b.path.duration:0)
  // For two straight walks relative speed is bounded. A small margin covers
  // the distance between samples, including when a cow changes direction.
  const steps=Math.ceil((finish-t)/.26)
  for(let j=0;j<=steps;j++){
   const at=t+(finish-t)*(j/steps),v=sample(candidate,at),u=sample(b,at)
   if(((u.x-v.x)/dx)**2+((u.y-v.y)/dy)**2<1.015)return false
  }
 }
 return true
}
const entrance=p=>p.y<=629&&p.x>=345&&p.x<=607
function makeHerd(){
 let walkers=[],shape='',config,places=[],selected=null,lastDay
 function reset(){walkers=[];shape='';selected=null;lastDay=null}
 function rebuild(s,t){
  config=paddocks[s.cows.length<=4?0:s.cows.length<=7?1:2]
  places=config.spots.map(([x,y,activity],id)=>({x,y,id,activity}))
  walkers=[]
  // Validate initial positions as well as destinations, including for saves
  // that start directly with a large herd.
  for(const [i,cow] of s.cows.entries()){
   const k=config.size*(s.cows.length===1?1.11:1)
   const safe=p=>walkers.every(a=>((p.x-a.at.x)/(124*k))**2+((p.y-a.at.y)/(87*k))**2>=1.015)
   const start=s.cows.length===1?places[9]:places.find(safe)
   if(!start)throw Error('Пастбище переполнено')
   walkers.push({id:cow.id,i,k,at:start,dir:start.activity?-1:i%2?1:-1,
    wait:t+.08+i*.32,step:i*2.3,visits:0,last:0,path:null,home:false,
    pet:cow.lastCare,food:cow.lastFeed,milk:cow.lastMilk,rest:cow.lastRest,heart:-10,acted:t-3})
  }
 }
 function choose(a,cow,t,c){
  const age=t-a.acted
  const cycle=(a.visits+a.i+Math.floor((cow.trust??50)/25))%5
  const wish=c.night>.57?'eat':a.want||(!a.at.activity&&cycle===1?'drink':!a.at.activity&&cycle===3?'eat':null)
  const opts=places.filter(p=>p.id!==a.at.id).map(p=>{
   const length=hypot(p.x-a.at.x,p.y-a.at.y)
   const speed=(25+((a.id*7+a.visits)%9))*(.78+.22*(cow.mood??75)/100)*(.98-.18*c.night)
   const score=(c.night>.57&&entrance(p)?2250:wish&&p.activity===wish?2000:0)+(p.id===a.last?-115:0)+(c.night>.57?-p.y*.37:0)
     +sin(cow.id*33+a.visits*41+p.id*7.25)*95+min(130,length)*.41-max(0,length-245)*.75
   return {to:p,length,start:t+.36,duration:max(1.1,length/speed+.25),score}
  }).sort((a,b)=>b.score-a.score)
  for(const path of opts){
   if(path.length<41||!clearPath(a,path,walkers,t))continue
   const dir=path.to.x>a.at.x?1:-1
   if(dir!==a.dir){a.turn=t;a.dir=dir}
   a.path=path;a.last=a.at.id
   if(a.want&&path.to.activity===a.want||age>15)a.want=null
   return true
  }
  a.wait=t+.38+(a.id%4)*.07
  return false
 }
 function next(s,t,c) {
  const pattern=s.cows.map(a=>a.id).join('/')
  if(pattern!==shape||lastDay!==s.day){shape=pattern;lastDay=s.day;rebuild(s,t)}
  return walkers.map(a=>{
   const cow=s.cows[a.i],dusk=c.night>.57,hero=selected===cow.id
   if(a.pet!==cow.lastCare&&cow.lastCare===s.day){
    a.heart=t;a.acted=t
   }
   if(a.food!==cow.lastFeed&&cow.lastFeed===s.day){
    a.want='eat';a.acted=t;a.wait=t
   }
   if(a.milk!==cow.lastMilk&&cow.lastMilk===s.day){
    a.want='drink';a.acted=t;a.wait=t+2.1;a.milkUntil=a.wait
   }
   if(a.rest!==cow.lastRest&&cow.lastRest===s.day){
    a.nap=true
    if(!a.path)a.wait=t+5.8
   }
   a.rest=cow.lastRest
   a.pet=cow.lastCare;a.food=cow.lastFeed;a.milk=cow.lastMilk
   if(a.path&&t>=a.path.start+a.path.duration){
    a.step+=a.path.length*.217/a.k;a.at=a.path.to;a.path=null;a.visits++
    a.wait=t+(a.at.activity?3.4:1.8)+((a.id+a.visits)%6)*.33
    a.arrived=t
    if(a.nap)a.wait=t+5.8
    if(a.at.activity&&a.dir>0){a.turn=t;a.dir=-1}
    if(dusk&&entrance(a.at)&&!hero)a.bedtime=t
   }
   // At night the animals approach the barn opening one by one. Spent
   // animals rest until morning, except when the player requests a close-up.
   if(a.bedtime!=null&&t>a.bedtime+1.75)a.home=true
   if(!a.path&&!a.home&&t>=a.wait&&a.bedtime==null){
    if(dusk&&entrance(a.at)&&!hero)a.bedtime=t
    else{a.nap=false;choose(a,cow,t,c)}
   }
   const q=hero&&a.home?{x:492,y:536,distance:0,moving:0}:sample(a,t)
   const sleep=a.bedtime==null?0:smooth((t-a.bedtime)/1.75)
   const atDoor=(a.home||a.bedtime!=null)&&!hero
   const doorX=a.at.x<430?450:a.at.x<535?505:570
   const k=a.k*(atDoor?1-.18*sleep:1)
   const still=!a.path,activity=still?(a.at.activity||'graze'):'walk'
   const graze=still&&activity!=='rest'?smooth((t-(a.arrived??-2))/.71)*smooth((a.wait-t)/.62):0
   const turn=a.turn==null?1:(t-a.turn<.36?-1:1)*(.65+.35*smooth(abs(t-a.turn-.36)/.36))
   const reaction=t-a.heart<2.9
   const wanted=atDoor?Math.atan2(516-q.y,doorX-q.x):a.path?Math.atan2(a.path.to.y-a.at.y,a.path.to.x-a.at.x):a.dir===-1?PI:0
   if(a.heading==null)a.heading=a.dir===-1?PI:0
   const delta=Math.atan2(sin(wanted-a.heading),cos(wanted-a.heading))
   a.heading+=delta*clamp((t-(a.headingTime??t-.05))*7)
   a.headingTime=t
   const mood=atDoor?'walk':(dusk||a.nap)&&still?'rest':still&&t<a.milkUntil?'milk':reaction&&still?'happy':activity
   return {i:a.i,id:cow.id,heading:a.heading,x:atDoor?q.x+(doorX-q.x)*sleep:q.x,y:atDoor?q.y+(516-q.y)*sleep:q.y,
    k,dir:(atDoor?(doorX<q.x?-1:1):a.dir)*turn,walk:atDoor?1:q.moving,graze:atDoor?0:graze,
    stride:a.step+q.distance*.217/k+(atDoor?sleep*30:0),state:mood,
    affection:reaction,night:c.night,opacity:atDoor?1-smooth((sleep-.5)*2):1}
  })
 }
 return {reset,next,select:id=>{selected=id}}
}
const pasture=makeHerd()

const inbound=[[412,1232],[450,1140],[535,1040],[628,910],[745,809],[814,737],[809,652],[794,593]]
const barn=[[794,593],[681,555],[558,522]]
const plant=[[794,593],[912,551],[1057,526],[1100,519],[1120,511],[1127,501]]
const depot=[[794,593],[810,672],[841,757],[970,774],[1146,755],[1235,748]]
const town=[[794,593],[877,558],[1108,526],[1285,491],[1346,453],[1316,384],[1375,326]]
const field=[[862,157],[876,229],[879,327],[869,421],[851,512],[799,579],[681,555],[558,522]]
const bypass=[[1235,748],[1116,760],[1009,775],[903,777],[850,758],[830,727],[823,626],[848,580],[907,553],[1215,511],[1304,478],[1338,453],[1310,384],[1375,326]]
const shortcut=[[1235,748],[1477,744],[1523,694],[1517,578],[1456,520],[1346,453],[1316,384],[1375,326]]
const join=(a,b)=>a.concat(b.slice(1)),rev=a=>a.slice().reverse()
const routes={
 feed:road(join(inbound,barn)),raw:road(join(inbound,plant)),
 milk:road(join(rev(barn),plant)),boxes:road(join(rev(plant),depot)),
 order:road(join(rev(depot),town)),fast:road(shortcut),safe:road(bypass),field:road(field),
 sale:road([[1235,748],[1108,761],[961,776],[842,783],[716,825],[625,920],[542,1040],[450,1140],[412,1232]]),
 empty:road([[412,1232],[450,1140],[542,1040],[625,920],[716,825],[842,783],[961,776],[1108,761],[1235,748]])
}
// Optional legacy dispatch is retained for the old renderer and tests. V2
// always derives its trucks from the actual job queue, including after load.
const jobs=[]
let time=0,angle=.7,parked=0,last=0,follow=false,focusPoint=null
let currentTime=0,priorClock=null,baseClock=0,tickAt=0,cadence=.25
let currentActors=[],targetCow=null,followType='',followID=null
let prints=[],printDay=0
function dispatch(type,title){
 if(!routes[type])return
 const route=routes[type],prior=jobs.at(-1)
 const start=prior?max(time,prior.start+1.35):time
 jobs.push({route,type,title,duration:route.len/155+.7,start,travel:type==='raw'?'milk':type})
 if(jobs.length>7)jobs.shift()
 follow=true;followType=type;followID=null
}
function reset(){
 jobs.length=0;parked=time;priorClock=null;last=0;currentActors=[];prints=[]
 pasture.reset();release()
}
function release(){
 follow=false;focusPoint=null;targetCow=null;pasture.select(null);followType='';followID=null
}
function watch(id){
 targetCow=id;pasture.select(id);follow=false
}
function track(job,clock){
 release()
 if(!job||!routes[job.type])return false
 follow=true;followID=job.id;followType=job.type
 focusPoint=placement(vehicle(job),clock)
 return true
}
function tick(ms,c,freeze,s){
 const dt=last?min(.12,max(0,ms-last)*.001):0
 last=ms
 if(!freeze){time+=dt;angle=(angle+dt*c.wind*.87*(s.buildings?.mill?1.28:1))%TAU}
 // The clock may jump, pause or speed up independently of the animation
 // frame. Interpolate only between two committed timestamps.
 const now=Dairy.now?Dairy.now(s):(s.day-1)*840+s.today.minutes
 if(priorClock===null||freeze||now<priorClock||now-priorClock>4){
  priorClock=baseClock=currentTime=now;tickAt=time
 }else if(now!==priorClock){
  cadence=min(.4,max(.04,time-tickAt));tickAt=time
  baseClock=max(priorClock,currentTime);priorClock=now
 }
 currentTime=baseClock+(now-baseClock)*clamp((time-tickAt)/cadence)
 if(s.jobs){jobs.length=0;return}
 for(let i=jobs.length-1;i>=0;i--)if(time-jobs[i].start>jobs[i].duration){
  jobs.splice(i,1);parked=time
 }
}
function placement(job,clock=currentTime){
 const f=clamp((clock-job.start)/max(.001,job.end-job.start))
 const p=job.route.point(blendStep(f))
 return {...p,f,dir:p.dx<0?-1:1}
}
function vehicle(j){
 const materials=j.type==='feed'&&j.kind&&j.kind!=='feed'
 const travel=materials?'boxes':j.type==='raw'?'milk':j.type
 const id=j.type==='feed'&&j.origin==='field'?'field':materials?'raw':
  j.type==='order'&&['fast','safe'].includes(j.route)?j.route:j.type
 const route=routes[id]
 const span=j.tour?{start:j.tour.start,end:j.tour.end}:{}
 return {...j,...span,route,travel:id==='field'?'tractor':travel}
}
function convoyJobs(s,clock=Dairy.now?Dairy.now(s):currentTime){
 if(!s.jobs)return jobs.map(j=>({...j,end:j.start+j.duration})).filter(j=>j.start<=time)
 return s.jobs.filter(j=>routes[j.type]&&j.start<=clock&&j.end>clock).map(vehicle)
}
function animal(id){
 const a=currentActors.find(x=>x.id===id)
 return a?{x:a.x,y:a.y-44*a.k}:null
}
function focus(){
 if(targetCow!==null)return animal(targetCow)
 return follow&&focusPoint||null
}
function convoy(g,t,c,still,s,see){
 const labels=[]
 const real=!!s.jobs,clock=real?currentTime:time
 const moving=convoyJobs(s,clock)
 const chosen=follow&&(followID!==null?moving.find(j=>j.id===followID||j.tour?.id===followID):moving.find(j=>j.type===followType)||moving[0])
 if(chosen)focusPoint=placement(chosen,clock)
 else if(!s.jobs?.some(j=>j.id===followID)){follow=false;focusPoint=null;followID=null}
 if(!moving.length&&real&&follow&&!s.jobs.some(j=>routes[j.type]))follow=false
 const draw=(job,active,lane=0,count=1)=>{
  const {x,y,f,dx,dy,dir}=placement(job,clock)
  const len=hypot(dx,dy)||1,ux=dx/len,uy=dy/len
  const k=.83+min(890,y)/1700
  const stopped=active&&real&&(still||s.speed===0||time-tickAt>cadence+.15)
  const speed=stopped?0:clamp(min(f,1-f)*10)
  g.save()
  if(active){
   g.beginPath()
   for(const p of job.route.points)g.lineTo(p.x,p.y)
   g.strokeStyle='#fffbe1cf';g.setLineDash([5,10]);g.lineDashOffset=-t*31;g.lineWidth=3.6;g.stroke()
   g.setLineDash([])
  }
  if(!see(x-169*k,y-112*k,338*k,166*k)){g.restore();return}
  g.translate(-uy*lane,ux*lane)
  if(c.night>.2||c.fog){
   g.save();g.translate(x+ux*31*k,y-14*k+uy*9*k)
   g.rotate(Math.atan2(uy,ux))
   const light=g.createRadialGradient(0,0,0,0,0,106*k)
   light.addColorStop(0,'#fff4b2e6');light.addColorStop(1,'#ffde7e00')
   g.beginPath();g.moveTo(0,-5*k);g.lineTo(111*k,-33*k);g.lineTo(111*k,37*k);g.lineTo(0,5*k)
   g.fillStyle=light;g.fill();g.restore()
  }
  for(let j=0;j<7&&speed>0;j++){
   const u=(t*1.7+j/7)%1
   g.beginPath();g.ellipse(x-ux*(44+u*32)*k+uy*sin(j)*8*k,y-(uy*(17+u*29)+u*16+sin(j)*4)*k,3+8*u,3+5*u,0,0,TAU)
   g.fillStyle=(c.rain||c.snow?'rgba(234,245,255,':'rgba(255,226,179,')+((1-u)*.44*speed)+')';g.fill()
  }
  g.save();g.translate(x,y)
  PastureArt.truck(g,0,0,k,dir,job.travel,f*job.route.len/9,speed,Math.atan2(uy,ux))
  g.restore()
  if(active){
   const text=count===1?job.title:'Машин в пути · '+count
   labels.push({text,x,y,scale:k,f})
  }
  g.restore()
 }
 const groups=[]
 for(const j of moving){
  const near=groups.find(a=>a.job.route===j.route&&Math.abs(a.job.start-j.start)<1&&Math.abs(a.job.end-j.end)<1)
  if(near)near.count++
  else groups.push({job:j,count:1})
 }
 if(groups.length){
  const used=[]
  for(const {job,count} of groups){
   const p=placement(job,clock)
   const lane=used.some(q=>hypot(p.x-q.x,p.y-q.y)<100)?21:0
   draw(job,true,lane,count)
   used.push(p)
  }
  parked=time
 }else if(!real||s.buildings?.garage){
  // Ambient trips carry no visible cargo and never reserve a game vehicle.
  const m=still||c.night>.7?6:(t-parked+1.4)%29,back=m>17
  const route=back?routes.sale:routes.empty
  const start=clock-(back?m-17:m)
  if(!back||m<23)draw({route,start,end:start+5.9,travel:'empty'},false)
 }
 return labels
}
function nameplates(g,labels,v){
 if(!labels.length||v?.compact)return
 const left=v?.left??0,right=v?.right??1585
 const top=v?.top??0,bottom=v?.bottom??992
 const zoom=v?.w/(v?.right-v?.left)||1
 const k=min(1.58,max(.37,1/zoom))
 const placed=[]
 g.save();g.textAlign='center';g.textBaseline='middle'
 g.font='800 '+(14*k)+'px Nunito, system-ui, sans-serif'
 for(const p of labels){
  if(p.x<left-30||p.x>right+30||p.y<top||p.y>bottom+32)continue
  const w=min(right-left-12*k,g.measureText(p.text).width+29*k)
  const x=max(left+6*k+w/2,min(right-6*k-w/2,p.x))
  let y=max(top+20*k,p.y-p.scale*83-k*22)
  for(const last of placed){
   if(abs(x-last.x)<(w+last.w)/2&&abs(y-last.y)<36*k)y=last.y-36*k
  }
  if(y<top+16*k)continue
  if(v?.hud){
   const l=(x-w/2-left)*zoom,r=l+w*zoom
   const blocked=cy=>{
    const u=(cy-17*k-top)*zoom,b=u+34*k*zoom
    return b>v.h||u<0||v.hud.some(p=>l<p.right&&r>p.left&&u<p.bottom&&b>p.top)
   }
   if(blocked(y)){
    const lower=p.y+p.scale*21+k*19
    if(blocked(lower))continue
    y=lower
   }
  }
  placed.push({w,x,y})
  g.beginPath();g.roundRect(x-w/2,y-15*k,w,31*k,15*k)
  g.fillStyle='#fffbe6ec';g.fill()
  g.beginPath();g.roundRect(x-w/2+1.5*k,y-13.5*k,w-3*k,28*k,14*k)
  g.fillStyle='#153c31f5';g.fill()
  g.fillStyle='#fffef6';g.fillText(p.text,x,y-1.1*k,w-14*k)
  g.beginPath();g.roundRect(x-w/2+10*k,y+9*k,w-20*k,2.2*k,k)
  g.fillStyle='#ffffff45';g.fill()
  g.beginPath();g.roundRect(x-w/2+10*k,y+9*k,max(2*k,(w-20*k)*p.f),2.2*k,k)
  g.fillStyle='#e4ed79';g.fill()
 }
 g.restore()
}
function river(g,t,c){
 t=max(0,t)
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

function trough(g,t,hungry){
 g.save()
 function tub(x,y,w,h,water){
  g.save();g.translate(x,y);g.scale(w/56,h/23)
  const band=g.createLinearGradient(-27,1,27,4)
  for(const [p,c] of [[0,'#89532a'],[.2,'#efb861'],[.58,'#dfa255'],[.85,'#cd8939'],[1,'#6f421e']])band.addColorStop(p,c)
  g.fillStyle='#3b361866';g.beginPath();g.ellipse(0,0,30,8,.03,0,TAU);g.fill()
  g.fillStyle='#643e1d'
  for(const d of [-1,1])g.fillRect(19*d-2,-8,5,10)
  g.fillStyle=band;g.beginPath();g.roundRect(-26,-19,52,18,5);g.fill()
  g.lineWidth=1.3;g.strokeStyle='#6c411d';g.stroke()
  g.fillStyle='#835226'
  for(let i=0;i<9;i++)g.fillRect(-24+i*6,-18,.5,15)
  g.beginPath();g.ellipse(0,-18,27,7,0,0,TAU);g.fillStyle='#ffdfa3';g.fill()
  g.fillStyle='#825329';g.beginPath();g.ellipse(0,-18,24.5,5.8,0,0,TAU);g.fill()
  if(water){
   g.fillStyle='#36c0e2';g.beginPath();g.ellipse(0,-16.8,22.5,4.6,0,0,TAU);g.fill()
   for(let j=0;j<3;j++){
    const f=(t*.74+j/3)%1
    g.beginPath();g.ellipse(-5,-16.8,14*f,4*f,-.02,0,TAU)
    g.strokeStyle='rgba(237,255,255,'+(1-f)+')';g.lineWidth=.92;g.stroke()
   }
   g.beginPath();g.moveTo(-19,-17);g.quadraticCurveTo(-8,-11,17,-15.8)
   g.strokeStyle='#e5fffe';g.lineWidth=1;g.stroke()
  }else{
   for(let i=0;i<39;i++){
    const f=i/38,high=(1-Math.abs(.5-f)*2)*(hungry?3:10)
    g.beginPath();g.moveTo(42*f-21,-17+sin(i*3));g.lineTo(45*f-22.5+sin(i*1.3)*6,-20-high-sin(i*37)*3)
    g.lineWidth=1.8;g.strokeStyle=['#c38e26','#f9ce46','#e1aa46','#fff18a'][i%4];g.stroke()
   }
  }
  for(const [dy,col] of [[0,'#60391b'],[-1,'#bf8350'],[-2,'#f8d782']]){
   g.beginPath();g.moveTo(-26,-10+dy);g.quadraticCurveTo(0,-5+dy,26,-10+dy);g.lineWidth=1.25;g.strokeStyle=col;g.stroke()
  }
  g.restore()
 }
 tub(129,671,58,23,true);tub(348,599,59,21,false)
 g.restore()
}
function breeze(g,t,c,see,b){
 if(c.season===3)return
 const wind=t*(.86+c.wind)
 const oats=c.season===1||c.season===2
 // Groups of grass at the pasture fence and flowering orchard. Nearby blades
 // bend in the same gust even when the camera follows a moving animal.
 const zones=[
  [341,729,210,52],[449,606,129,26],[259,652,95,42],[1420,628,111,41],
  [1011,107,207,42],[292,401,61,33],[468,753,152,29]
 ]
 g.save()
 for(const [i,[x,y,rx,ry]] of zones.entries()){
  if(i===5&&b?.barn>=2||i===3&&b?.cold||!see(x-rx-8,y-ry-17,2*rx+16,2*ry+28))continue
  for(let k=0;k<3;k++){
   const cereal=i===4&&oats
   g.strokeStyle=(cereal?['#ca863c92','#fbdb8095','#fff4add9']:['#679625a7','#bade4597','#edfc8dc8'])[k]
   g.lineWidth=cereal?.9:.64
   g.beginPath()
   for(let j=0;j<43;j++){
    const seed=i*43+j,side=seed*14.32,rad=.08+.9*(seed*.536895%1)
    const xx=x+rad*rx*cos(side),yy=y+rad*ry*sin(side)
    const sway=sin(wind+xx*.043+yy*.018)*(.65+.35*sin(wind*1.71-yy*.02))*2*c.wind
    const h=2+abs(sin(seed*51))*(cereal?7:4)
    const base=xx+k*.54,end=xx+(k-1)*2.3+sway
    g.moveTo(base,yy);g.quadraticCurveTo(base,yy-h*.51,end,yy-h)
    if(cereal){g.moveTo(end,yy-h);g.lineTo(end+sway*.5,yy-h-2)}
   }
   g.stroke()
  }
 }
 if(c.season===0||c.season===2){
  const autumn=c.season===2
  for(const [x,y,rad] of [[447,296,70],[641,265,61],[259,159,63],[957,191,46],[1502,459,72],[294,875,102],[1160,858,137]]){
   if(!see(x-rad-13,y-47,2*rad+44,131))continue
   for(let i=0;i<7;i++){
    const u=(t*(.15+i*.015)+i*.198+x*.39)%1
    const xx=x+sin(i*1.49+x)*rad+u*24*c.wind+sin(t*2+i)*7,yy=y+u*92-42
    const k=autumn?2.3:1.58
    g.globalAlpha=.91*sin(PI*u)
    g.beginPath();g.ellipse(xx,yy,k,.85+cos(t*2+i)*.29,t+i,0,TAU)
    g.fillStyle=autumn?['#e58223','#eca931','#e76a23'][i%3]:i%3?'#fff8f1':'#ffbddb'
    g.fill()
   }
  }
 }
 g.restore()
}
function swallows(g,t,c){
 if(c.night>.41||c.rain>.48||c.season===3)return
 const u=(t+9)%53
 if(u>37)return
 g.save();g.lineCap='round'
 for(let i=0;i<4;i++){
  const x=u*51-100-i*19,y=223+sin(t*.39)*58+i%2*21+sin(t*2.3+i)*6+cos(t*.7+i)*8
  const flap=sin(t*8+i*1.7)*4
  g.strokeStyle='#44311f97';g.lineWidth=1.44
  g.beginPath();g.moveTo(x-6,y-1-flap);g.quadraticCurveTo(x-1,y-2-flap,x,y)
  g.quadraticCurveTo(x+2,y-4-flap,x+7,y-1-flap);g.stroke()
 }
 g.restore()
}

// Positions measured on the actual sprite bounds, independent of image resolution.
// Each pane describes its centre, width, height and the vertical slope of the sill.
// Each bulb is attached to a specific fixture on the selected building level.
const windows={
 barn1:{bulbs:[[.37,.52,1.25]],entry:[.61,.65,.36]},
 barn2:{panes:[[.202,.707,.032,.074,.28],[.284,.735,.034,.074,.28],[.632,.345,.044,.043],[.394,.18,.031,.034],[.469,.18,.045,.038]],bulbs:[[.445,.634,1.2],[.834,.589,1.24],[.56,.618,.68],[.616,.62,.65],[.67,.629,.62]],entry:[.616,.849,.224]},
 barn3:{panes:[[.1935,.762,.026,.068,.26],[.746,.731,.031,.070,-.11],[.8165,.72,.031,.073,-.11],[.746,.465,.029,.057],[.474,.395,.035,.04],[.375,.232,.03,.039],[.323,.23,.023,.038,.2]],bulbs:[[.31,.688,1.18],[.636,.653,1.2],[.475,.684,.68],[.53,.706,.67],[.563,.713,.64]],entry:[.475,.908,.179]},
 barn2HD:{panes:[[.445,.19,.031,.032],[.524,.188,.04,.035],[.689,.347,.046,.038],[.24,.7,.03,.069,.26],[.314,.72,.032,.064,.26]],bulbs:[[.499,.647,1.2],[.904,.61,1.24],[.645,.62,.68],[.73,.63,.65],[.786,.645,.62]],entry:[.701,.901,.22]},
 barn3HD:{panes:[[.216,.72,.019,.07,.24],[.268,.749,.019,.062,.24],[.775,.714,.028,.07,-.12],[.842,.697,.03,.073,-.12],[.794,.445,.031,.048],[.445,.221,.034,.029],[.387,.219,.021,.031,.17],[.534,.376,.036,.042]],bulbs:[[.383,.664,1.48],[.683,.635,1.48],[.505,.657,.68],[.56,.663,.64],[.605,.675,.66]],entry:[.548,.901,.179]},
 coop:{panes:[[.337,.652,.09,.119]],bulbs:[[.422,.55,1.05]],entry:[.674,.708,.23]},
 works1:{panes:[[.276,.649,.069,.219,.29],[.393,.661,.111,.206,-.07],[.618,.67,.09,.172,-.043],[.848,.616,.122,.205,-.066]],bulbs:[[.516,.627,1.16],[.753,.61,1.16]],entry:[.62,.884,.134]},
 works2:{panes:[[.192,.68,.04,.165,.39],[.36,.704,.146,.185,-.055],[.812,.573,.043,.042],[.556,.285,.042,.045]],bulbs:[[.489,.702,1.3],[.763,.676,1.28]],entry:[.621,.903,.193]},
 works1HD:{panes:[[.271,.646,.061,.225,.282],[.386,.656,.111,.231,-.08],[.605,.673,.092,.191,-.045],[.842,.614,.128,.222,-.071]],bulbs:[[.502,.633,1.16],[.736,.619,1.16]],entry:[.612,.919,.13]},
 works2HD:{panes:[[.194,.675,.045,.168,.407],[.371,.699,.158,.192,-.056],[.854,.569,.042,.041],[.583,.28,.044,.045]],bulbs:[[.51,.699,1.3],[.803,.675,1.28]],entry:[.64,.919,.205]},
 works3:{panes:[[.237,.602,.009,.052,.31],[.387,.688,.184,.203,-.017],[.628,.299,.038,.047],[.828,.575,.024,.056],[.918,.741,.028,.064]],bulbs:[[.535,.704,1.33],[.792,.689,1.35],[.632,.675,.8],[.697,.667,.78]],entry:[.655,.938,.2]},
 cold1:{panes:[[.24,.6,.074,.14,.038],[.645,.645,.071,.12,.027],[.791,.602,.038,.127,-.34],[.862,.562,.037,.124,-.33]],bulbs:[[.43,.46,1.01]],entry:[.44,.916,.266]},
 cold2:{panes:[[.169,.559,.099,.11,.035],[.666,.602,.04,.071],[.786,.575,.038,.115,-.41],[.838,.536,.037,.119,-.41],[.886,.498,.034,.117,-.41]],bulbs:[[.248,.48,1.04],[.642,.522,1.04]],entry:[.457,.867,.273]},
 cold3:{panes:[[.119,.593,.065,.18],[.864,.595,.067,.18]],bulbs:[[.284,.39,1.7],[.669,.39,1.7],[.35,.496,.82],[.7,.493,.82]],entry:[.31,.93,.24],entry2:[.655,.93,.25]},
 garage1:{panes:[[.748,.571,.048,.13,-.23],[.82,.545,.042,.127,-.23]],bulbs:[[.354,.421,1.04]],entry:[.412,.926,.35]},
 garage2:{panes:[[.469,.211,.021,.045],[.51,.211,.024,.045],[.859,.697,.031,.102,-.25],[.899,.68,.027,.102,-.25]],bulbs:[[.32,.489,1.03],[.67,.494,1.04]],entry:[.336,.917,.23],entry2:[.678,.931,.24]},
 lab1:{panes:[[.19,.646,.112,.176],[.442,.665,.161,.249],[.694,.658,.109,.174]],bulbs:[[.298,.594,.9],[.565,.602,.9]],cool:true},
 lab2:{panes:[[.194,.643,.215,.206,.032],[.464,.669,.158,.29],[.739,.683,.203,.223,.051]],bulbs:[[.343,.604,1.04],[.576,.61,1.04]],cool:true}
}
function villageLights(s,see){
 const panes=[],bulbs=[],entries=[]
 // The countryside shop, private homes and windmill are painted into the terrain.
 for(const a of [[1335,257,39,27,.025],[1389,263,29,32,0],[1443,263,31,23,.049],[1388,185,30,13,0],[718,96,6,8,0],[719,132,6,7,0],[1096,46,5,7,0],[1147,61,5,7,0]])if(see(a[0]-a[2],a[1]-a[3],2*a[2],2*a[3]))panes.push(a)
 for(const a of [[1298,243,2.5],[1473,252,2.55],[1094,49,1.4],[1163,56,1.3],[718,155,1.7]])if(see(a[0]-25,a[1]-25,50,50))bulbs.push(a)
 if(see(1329,292,124,80))entries.push([1389,304,42])
 if(typeof Terrain!=='undefined'&&s.buildings){
  for(const id of ['works','barn','garage','lab','cold']){
   if(s.building?.id===id)continue
   const b=Terrain.stage(s,id),a=windows[Terrain.lightKey(b.key)],x=b.x-b.w*.5,y=b.y-b.h
   if(!a||!see(x-35,y-22,b.w+70,b.h+100))continue
   for(const [u,v,w,h,angle=0] of a.panes||[]){
    if(b.level===3&&(id==='lab'&&u<.3||id==='garage'&&v<.3))continue
    panes.push([x+b.w*u,y+b.h*v,w*b.w,h*b.h,angle,a.cool])
   }
   const factor=max(1.26,b.w*.00625)
   for(const [u,v,k] of a.bulbs)bulbs.push([x+b.w*u,y+b.h*v,k*factor])
   for(const item of [a.entry,a.entry2])if(item)entries.push([x+b.w*item[0],y+b.h*item[1],b.w*item[2]])
  }
 }
 return {panes,bulbs,entries}
}
function glazing(g,[x,y,w,h,k]){
 const v=k*w*.5
 g.moveTo(x-w/2,y-h/2-v);g.lineTo(x+w/2,y-h/2+v)
 g.lineTo(x+w/2,y+h/2+v);g.lineTo(x-w/2,y+h/2-v);g.closePath()
}
function lightVillage(g,s,c,t,see,dusk){
 const amount=max(c.night,dusk*.64,c.rain*.37)
 if(!amount)return
 const {panes,bulbs,entries}=villageLights(s,see)
 if(c.night){
  const shade=g.createLinearGradient(0,0,0,992)
  shade.addColorStop(0,'rgba(10,22,71,'+c.night*.754+')')
  shade.addColorStop(1,'rgba(11,35,82,'+c.night*.61+')')
  // Cut the painted windows out of the shade. Their original frames, shelves
  // and bottles remain visible. Never clear the foreground or the whole sprite.
  g.save();g.beginPath();g.rect(-8200,-8200,18000,18000)
  for(const a of panes)glazing(g,a)
  g.clip('evenodd')
  g.fillStyle=shade;g.fillRect(-8200,-8200,18000,18000)
  g.restore()
 }
 g.save()
 for(const a of panes){
  const [x,y,w,h,,cool]=a
  g.globalAlpha=amount
  const tint=g.createLinearGradient(0,y-h*.5,0,y+h*.5)
  tint.addColorStop(0,cool?'#bcfff879':'#fff6a18a')
  tint.addColorStop(1,cool?'#7ee9fe29':'#ff970e39')
  g.beginPath();glazing(g,a);g.fillStyle=tint;g.fill()
  g.save();g.translate(x,y);g.scale(w*.98,h*.99)
  glow(g,0,0,1.01,cool?'#6bf7ff34':'#ffc9603c',cool?'#8af9ff00':'#ffb05d00');g.restore()
 }
 for(const [x,y,w] of entries){
  const l=w*.54
  g.save();g.translate(x,y)
  g.globalAlpha=amount
  const light=g.createLinearGradient(0,-l*.08,0,l)
  light.addColorStop(0,'#ffc3606b');light.addColorStop(.5,'#ffb84631');light.addColorStop(1,'#ffb84100')
  g.beginPath();g.moveTo(-w*.46,0);g.lineTo(w*.46,-w*.042);g.lineTo(w*.66,l);g.lineTo(-w*.89,l)
  g.closePath();g.fillStyle=light;g.fill()
  if(c.rain){
   g.strokeStyle='#ffdd89b0';g.lineWidth=.68;g.beginPath()
   for(let i=1;i<8;i++){
    const f=(sin(i*17+x)*.45+.46)*l,xx=sin(i*11.3+y)*w*.44
    g.moveTo(xx,f);g.lineTo(xx+4+1.6*sin(t*4+i),f)
   }
   g.stroke()
  }
  g.restore()
 }
 for(const [x,y,r] of bulbs){
  const pulse=1+.037*sin(2*t+x*.23)+.017*cos(t*5+y)
  g.globalAlpha=amount
  glow(g,x,y,r*10*pulse,'#ff9d396c','#ff9d3900')
  glow(g,x,y,r*4.5*pulse,'#ffe078d1','#ffbe4300')
  g.fillStyle='#fff4b2';g.beginPath();g.ellipse(x,y,r*.95,r*1.14,0,0,TAU);g.fill()
 }
 g.restore()
}
// Stable, independently seeded streaks avoid diagonal rows of identical drops.
// They are purely visual and consume no state from the simulation.
const drops=(()=>{
 let state=689001
 const sample=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)
 return [648,312,133].map((count,d)=>Array.from({length:count},()=>({
  u:sample(),x:sample()*1870,rate:.44+.12*d+sample()*.21,lean:.125+sample()*.074,
  length:4+4*d+sample()*(5+d*2),side:sample()*TAU
 })))
})()
function rainfall(g,t,c,see){
 g.save();g.lineCap='round'
 for(let d=0;d<drops.length;d++){
  g.strokeStyle=['#dff1ff50','#dfedff83','#f6fcff8f'][d]
  g.lineWidth=[.75,.89,1.05][d];g.beginPath()
  const list=drops[d]
  for(let i=0;i<c.rain*list.length;i++){
   const a=list[i],v=(a.u+t*a.rate)%1
   const y=v*1656-423,k=a.lean+.014*c.wind+.012*sin(t*.41)
   const x=(a.x*1.22+2220-k*v*1656+2*sin(t+a.side))%2220-311
   if(!see(x-7,y,12,25))continue
   g.moveTo(x,y);g.lineTo(x-a.length*k,y+a.length)
  }
  g.stroke()
 }
 for(let i=0;i<84*c.rain;i++){
  const a=drops[0][i],u=(a.u+t*(1.85+a.rate))%1
  const x=a.x%1585,y=493+drops[1][i].u*484
  if(!see(x-9,y-4,18,8))continue
  g.globalAlpha=.53*(1-u);g.strokeStyle='#dcfaff';g.lineWidth=.82
  g.beginPath();g.ellipse(x,y,1+u*6,.32+u*1.88,0,0,TAU);g.stroke()
 }
 g.restore()
}
function weather(g,t,c,s,see){
 const sky=g.createLinearGradient(0,0,320,992)
 const dusk=clamp(1-abs(c.hour-([18,19.1,17,16][c.season]??18))/2.3),dawn=clamp((10.5-c.hour)/2.5)
 sky.addColorStop(0,'rgba(255,182,80,'+(.32*dusk+.15*dawn)+')')
 sky.addColorStop(1,'rgba(160,58,84,'+(.23*dusk)+')')
 g.fillStyle=sky;g.fillRect(-8200,-8200,18000,18000)
 if(c.clouds||c.rain){
  g.fillStyle='rgba(29,57,97,'+(.1*c.clouds+.17*c.rain)+')';g.fillRect(-8200,-8200,18000,18000)
  for(let i=0;i<4;i++)glow(g,(i*579+t*19)%2600-420,200+i*216,436,'#192b4a34','#1d3b6200')
 }
 lightVillage(g,s,c,t,see,dusk)
 if(c.fog){
  g.save();g.globalAlpha=c.fog
  const bank=g.createLinearGradient(0,0,0,992)
  bank.addColorStop(0,'#f7ffffb5');bank.addColorStop(.47,'#e5f0f555');bank.addColorStop(1,'#b8e1ff14')
  g.fillStyle=bank;g.fillRect(-8200,-8200,18000,18000)
  g.scale(1,.17)
  for(let i=0;i<10;i++)glow(g,(i*346+t*14)%2470-396,365+i*504,427,'#f4fffd55','#e7f7ff00')
  g.restore()
 }
 if(c.snow){
  for(let d=0;d<3;d++){
   g.beginPath()
   for(let i=0;i<127*c.snow+12;i++){
    const v=(i*.61803+t*(.049+d*.018+i%4*.004))%1
    const x=(i*514.71+d*231+1790+v*122*c.wind+sin(i+d+t*1.5)*11)%2170-286
    const y=v*1650-426
    const r=.65+d*.65
    if(!see(x-r,y-r,2*r,2*r))continue
    g.moveTo(x+r,y);g.arc(x,y,r,0,TAU)
   }
   g.fillStyle=['#e7f5ffad','#f7faffda','#ffffffed'][d];g.fill()
  }
 }else if(c.rain){
  rainfall(g,t,c,see)
 }else if(c.season!==3){
  for(let i=0;i<56;i++){
   const x=30+i*353%1520+sin(t*.65+i*77)*33,y=102+i*147%843+cos(t*.66+i)*22
   const pulse=.5+.46*sin(t*1.6+i*1.384)
   if(c.night&&see(x-11,y-11,22,22))glow(g,x,y,8*pulse+2,'#ffff85c9','#ffda1700')
   g.fillStyle='rgba(255,249,192,'+pulse+')';g.beginPath();g.arc(x,y,1.53,0,TAU);g.fill()
  }
  if(c.night<.6&&c.season!==3)for(let i=0;i<6;i++){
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

function footprints(g,s,c,t,see){
 if(printDay!==s.day){printDay=s.day;prints=[]}
 if(!s.cows||!c.rain&&c.season!==3)return
 prints=prints.filter(q=>t-q.start<6.6)
 for(const a of currentActors){
  if(a.walk<.85||a.opacity<1)continue
  const n=Math.floor(a.stride/PI)
  if(prints.some(p=>p.id===a.id&&p.n===n))continue
  const side=n%2?1:-1
  prints.push({n,start:t,id:a.id,x:a.x-24*a.k*a.dir,y:a.y+a.k*side*3,k:a.k})
 }
 if(!see(70,475,620,330))return
 const frost=c.season===3
 g.save()
 for(const p of prints){
  const age=t-p.start
  const {x,y,k}=p
  if(!see(x-7,y-4,14,8))continue
  g.globalAlpha=(1-age/6.6)*(frost?.58:.29)
  for(const side of [-1,1]){
   g.beginPath();g.ellipse(x+side*.4*k,y+side*1.04*k,2.56*k,.88*k,-.16*side,0,TAU)
   g.fillStyle=frost?'#7993ba':'#776043';g.fill()
  }
  if(c.rain&&age<.43){
   g.globalAlpha=.65*(1-age/.43)
   g.beginPath();g.ellipse(x,y,3+age*18,1.5+age*7,0,0,TAU)
   g.strokeStyle='#defff5';g.lineWidth=.85;g.stroke()
  }
 }
 g.restore()
}
// A second, close layer reads even on a postcard 280 CSS pixels wide.
// Reuse the seeded field of drops. Its offsets are independent of view size.
function closeWeather(g,t,c){
 if(c.fog){
  g.save()
  // The postcard includes 447 units of sky above the map. Extend the
  // fog through the horizon instead of a hard edge at the top of the farm.
  const bank=g.createLinearGradient(0,-447,0,815)
  bank.addColorStop(0,'#deeefa00');bank.addColorStop(.35,'#deeefaa6');bank.addColorStop(.6,'#dfeef779');bank.addColorStop(.87,'#cee7f624');bank.addColorStop(1,'#bdd7e900')
  g.globalAlpha=c.fog
  g.fillStyle=bank;g.fillRect(0,-447,1585,1267)
  g.scale(1,.225)
  for(let i=0;i<7;i++)glow(g,(i*757+17*t)%2750-550,400+(i*397)%2630,564,'#ffffffcc','#ebf6ff00')
  g.restore()
 }
 if(!c.rain&&!c.snow)return
 g.save()
 const n=24+104*(c.snow||c.rain)
 for(let layer=0;layer<2;layer++){
  g.beginPath()
  for(let i=0;i<n*.5;i++){
   const a=drops[layer][i]
   const v=(a.u+t*a.rate*(c.snow?.109:.907))%1
   const y=v*1382-507
   const x=(a.x+1890-220*a.lean*v*c.wind*4+(c.snow?sin(a.side+t*.93)*43:0))%1750-90
   if(c.snow){
    const r=2.2+a.length*.21+layer
    g.moveTo(x+r,y);g.arc(x,y,r,0,TAU)
   }else{
    const length=10+a.length*1.7
    g.moveTo(x,y);g.lineTo(x-length*(a.lean+.023*c.wind),y+length)
   }
  }
  if(c.snow){g.fillStyle=layer?'#ffffffed':'#e6f8ffa6';g.fill()}
  else{g.lineWidth=2.4+layer*.9;g.strokeStyle=layer?'#f2fcff99':'#ddf5ff6b';g.stroke()}
 }
 g.restore()
}

// The morning illustration has its own herd and clock. A tiny camera can
// reuse the valley painters without moving the actual map or its hit areas.
function morningScene(){
 const animals=makeHerd(),see=(x,y,w,h)=>x<1585&&y<820&&x+w>=0&&y+h>=0
 let angle=.7,last=0
 return (g,s,c,t,still)=>{
  if(!still&&last)angle+=min(.22,max(0,t-last))*c.wind*.87*(s.buildings.mill?1.28:1)
  last=t
  g.save();g.lineJoin='round';g.lineCap='round'
  river(g,t,c)
  PastureArt.mill(g,724,79,73,angle)
  if(typeof Terrain!=='undefined')Terrain.ambient(g,s,t,Dairy.now(s),c)
  if(typeof DistrictArt!=='undefined')DistrictArt.paint(g,s,t,c,see,still)
  if(s.buildings.barn){
   trough(g,t,s.feed===0)
   for(const a of animals.next(s,t,c).sort((a,b)=>a.y-b.y)){
    if(a.opacity<.01)continue
    g.globalAlpha=a.opacity??1
    PastureArt.cow(g,a.i,a.x,a.y,a.k,t,a.dir,a.walk,a.graze,a.stride,0,s.cows[a.i],a.state,null,a.heading)
   }
   g.globalAlpha=1
  }
  for(const j of convoyJobs(s)){
   const q=placement(j,Dairy.now(s))
   if(see(q.x-90,q.y-76,182,91))PastureArt.truck(g,q.x,q.y,.93,q.dir,j.travel,0,0,Math.atan2(q.dy,q.dx))
  }
  swallows(g,t,c)
  weather(g,t,c,s,see)
  if(typeof DistrictArt!=='undefined')DistrictArt.light(g,s,t,c,see,still)
  closeWeather(g,t,c)
  g.restore()
 }
}
function draw(g,s,nodes,ms,still=false,v) {
 const c=Dairy.sky?Dairy.sky(s,still?0:ms*.001):Dairy.climate(s)
 tick(ms,c,still,s)
 const t=time
 const m=g.canvas?.width>0&&g.getTransform?g.getTransform():null
 const see=m?(x,y,w,h)=>m.e+x*m.a<g.canvas.width&&m.e+(x+w)*m.a>0&&m.f+y*m.d<g.canvas.height&&m.f+(y+h)*m.d>0:()=>true
 const rim=typeof Outskirts==='undefined'?null:Outskirts
 const env={s,c,t,see,wet:c.wet||0,reduce:still,bounds:v}
 if(rim)rim.paint(g,env)
 if(see(0,70,280,641))river(g,t,c)
 breeze(g,t,c,see,s.buildings)
 if(see(641,0,166,170))PastureArt.mill(g,s.buildings?724:730,79,73,angle)
 if(see(862,101,448,290)&&(!s.buildings||s.buildings.works)){
  const level=s.buildings?.works||0
  const pipes=[[[1074,209],[1113,229]],[[1060,300]],[[1105,270],[1138,289]],[[1166,303],[1194,318]]][level]
  for(const [a,b] of pipes)for(let j=0;j<9;j++){
   const f=(t*.26+j/9+a*.05)%1
   const x=a+f*42*c.wind+sin(t*2+f*12)*3
   const strong=s.jobs?s.jobs.some(j=>j.type==='make'&&j.start<=currentTime):s.today.made
   glow(g,x,b-f*89,6+f*19,'rgba(255,255,255,'+(strong?.64:.26)*(1-f)+')','#ffffff00')
  }
 }
 if(typeof Terrain!=='undefined')Terrain.ambient(g,s,t,currentTime,c)
 if(rim)rim.wet(g,env)
 if(typeof DistrictArt!=='undefined')DistrictArt.paint(g,s,t,c,see,still)
 if(see(82,565,318,124)&&s.cows)trough(g,t,s.feed===0)
 if(s.calf&&see(302,477,132,94)){
  const v=t*.61,face=cos(v)
  PastureArt.cow(g,13,386+31*sin(v),548+2*cos(v),.57,t,face<0?-1:1,abs(face),0,
   t*5.46,true,{id:99,breed:3,coat:0,calf:true},'walk')
 }
 currentActors=s.cows?pasture.next(s,t,c):Array.from({length:Dairy.herd(s)},(_,i)=>pose(i,t,Dairy.herd(s),c.night))
 footprints(g,s,c,t,see)
 const actors=currentActors.slice().sort((a,b)=>a.y-b.y)
 for(const a of actors){
  const {i,x,y,k,walk,dir,graze,stride,opacity=1}=a
  if(opacity>0&&see(x-78*k,y-112*k,156*k,123*k)){
   if(opacity<1){g.save();g.globalAlpha=opacity}
   const affectionate=a.affection??(s.today.cared?.includes(i)&&!s.today.milked)
   PastureArt.cow(g,i,x,y,k,t,dir,walk,graze,stride,affectionate,s.cows?.[i],a.state,null,a.heading)
   if(opacity<1)g.restore()
  }
  const node=nodes[i]
  if(node){
   node.style.left=(x+dir*4*k)/15.85+'%';node.style.top=(y-39*k)/9.92+'%'
   node.style.width=106*k/15.85+'%';node.style.height=82*k/9.92+'%'
   node.style.zIndex=String(round(y))
   node.style.visibility=opacity<.34?'hidden':''
  }
 }
 const labels=convoy(g,t,c,still,s,see)
 if(rim)rim.front(g,env)
 swallows(g,t,c)
 weather(g,t,c,s,see)
 if(typeof DistrictArt!=='undefined')DistrictArt.light(g,s,t,c,see,still)
 nameplates(g,labels,v)
}
return {draw,dispatch,reset,focus,release,pose,routes,watch,track,animal,makeHerd,convoyJobs,placement,morningScene}
})()
