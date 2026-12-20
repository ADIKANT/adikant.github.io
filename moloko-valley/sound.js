// The sound clock never advances the simulation. Music stems share one origin.
// A tap unlocks Web Audio. Recordings are local to the game, including the offline build.
const GameAudio=(()=>{
 const presets={music:45,nature:65,fx:70,voice:90}
 let ac,master,channels={},timer,terrainUntil=0,zero=0,lastMoo=-20,moo=0,narrating=null,shortToken=0
 const decoded=new Map(),loops=new Map(),desired=new Map(),recent=new Map(),retryAfter=new Map()
 let generation=0,beatIndex=-1,priorCow=null,resume=false,playing=false
 // Returning to the cover discards s. Keep just the displayed farm's
 // channel levels until another farm is entered. Never write them back.
 let menuMix=null
 function setMenuMix(levels){menuMix=levels?{...levels}:null;mix()}
 const volume=k=>((s?s.mix:menuMix)?.[k]??presets[k])/100
 // Only new takes of existing instructions need to bypass the audio cache.
 const newTakes=new Set('choosePlay tinyHay tinyApple tinyCarrot tinyWash tinyMilk tinyBottle tinyCup tinyTruck tinyGo tinyShop tinyThanks tinyStrawberry tinyPeach tinyCherry tinyShelf tinyWrong tinyStar juniorYes newFriend newLand newBottle newMilk newBreakfast newNight newShip'.split(' ').map(k=>'anya-'+k))
 const familyTakes=new Set('tinyPick newFriend juniorPet tinyHay tinyApple tinyCarrot tinyWash tinyMilk tinyBottle tinyTruck tinyGo tinyShop juniorClean juniorDemo juniorFed juniorLeft juniorRight juniorLeftAgain juniorRightAgain juniorYes juniorHay juniorApple juniorCarrot juniorMilked juniorCrate juniorMany juniorMachine materials'.split(' ').map(k=>'anya-'+k))
 const storyTakes=new Set('moreMoo momentPail morePail mooReply'.split(' ').map(k=>'anya-'+k))
 const media=k=>window.embedded?.[k+'.m4a']||'assets/'+k+'.m4a'+(storyTakes.has(k)?'?v=3.10.1':familyTakes.has(k)?'?v=3.10.0':newTakes.has(k)?'?v=3.5.0':['anya-day2','anya-week'].includes(k)?'?v=3.3.0':'')
 function bytes(key){
  const url=media(key)
  if(url.startsWith('data:'))return Promise.resolve(Uint8Array.from(atob(url.slice(url.indexOf(',')+1)),c=>c.charCodeAt(0)).buffer)
  return new Promise((resolve,reject)=>{
   const req=new XMLHttpRequest()
   req.open('GET',url);req.responseType='arraybuffer';req.timeout=18000
   req.onload=()=>req.status>=200&&req.status<300?resolve(req.response):reject()
   req.onabort=req.ontimeout=req.onerror=reject;req.send()
  })
 }
 function buffer(k){
  if((retryAfter.get(k)||0)>Date.now())return Promise.resolve(null)
  if(!decoded.has(k)){
   const promise=bytes(k).then(data=>{
    // Some WebKit builds can play AAC in the native player but cannot
    // decode it in Web Audio. Keep only the current sentence until decoded.
    const clip=k.startsWith('anya-')&&typeof Blob!=='undefined'?new Blob([data],{type:'audio/mp4'}):null
    return new Promise((resolve,reject)=>{ac.decodeAudioData(data,resolve,reject)?.catch(reject)})
     .catch(e=>{if(clip)return {clip};throw e})
   }).catch(()=>{decoded.delete(k);retryAfter.set(k,Date.now()+18000);return null})
   decoded.set(k,promise)
  }
  return decoded.get(k)
 }
 function target(param,value,t=.08){
  if(param&&ac)param.setTargetAtTime(value,ac.currentTime,t)
 }
 function ramp(node,value,t=.08){
  if(node&&node.to!==value){target(node.gain,value,t);node.to=value}
 }
 function mix(){
  if(!ac)return
  ramp(master,!audioOn||document.hidden?0:.91,.025)
  for(const [k,node] of Object.entries(channels)){
   const quiet=narrating&&k!=='voice'?.25:1
   ramp(node,volume(k)*quiet*(k==='nature'&&!ambienceOn?0:1),.12)
  }
 }
 function unlock(){
  if(!audioOn)return
  try{
   if(!ac){
    const Engine=window.AudioContext||window.webkitAudioContext
    if(!Engine)return
    ac=new Engine()
    master=ac.createGain();master.connect(ac.destination)
    for(const k in presets){
     const node=channels[k]=ac.createGain();node.gain.value=volume(k);node.connect(master)
    }
    zero=ac.currentTime;environment()
   }
   if(ac.state!=='running')ac.resume().catch(()=>{})
  }catch{}
 }
 function play(buf,channel,amount,repeat=false,sync=false,rate=1,pan=0){
  if(!buf||!ac||document.hidden||!audioOn||!volume(channel))return
  const source=ac.createBufferSource(),gain=ac.createGain()
  const stereo=ac.createStereoPanner?.()
  gain.gain.value=amount;gain.connect(channels[channel])
  if(stereo){stereo.pan.value=pan;source.connect(stereo);stereo.connect(gain)}
  else source.connect(gain)
  source.buffer=buf;source.loop=repeat;source.playbackRate.value=rate
  const marker=ac.currentTime+.015
  if(sync)source.loopEnd=Math.min(73.728,buf.duration)
  const offset=channel==='voice'?voiceStart(buf):0
  source.start(marker,sync?(marker-zero)%source.loopEnd:offset)
  return {gain,source,stereo,delay:channel==='voice'?Math.min(.15,Math.max(0,buf.duration/3))+.015:0}
 }
 function stem(k,channel,amount,rate=1,pan=0){
  if(!volume(channel))return
  if(!amount)return
  desired.set(k,{amount,rate,pan})
  if(loops.has(k)){
   const old=loops.get(k)
   if(old){
    ramp(old.gain,amount,k.startsWith('tune')?1.35:.4)
    if(old.rate!==rate){target(old.source.playbackRate,rate,.52);old.rate=rate}
    if(old.pan!==pan){target(old.stereo?.pan,pan,1.12);old.pan=pan}
   }
   return
  }
  const stamp=generation
  loops.set(k,null)
  buffer(k).then(buf=>{
   if(generation!==stamp)return
   const req=desired.get(k),song=k.startsWith('tune')
   if(!buf||!req||!s||document.hidden||!audioOn){
    loops.delete(k)
    if(buf)decoded.delete(k)
    return
   }
   const loop=play(buf,channel,0,true,song,req.rate,req.pan)
   if(loop){
    ramp(loop.gain,req.amount,song?1.2:.44)
    loops.set(k,{...loop,rate:req.rate,pan:req.pan})
   }else loops.delete(k)
  })
 }
 function key(f,to,dur,volume,delay=0,type='sine'){
  if(!ac||!audioOn||document.hidden)return
  const g=ac.createGain(),o=ac.createOscillator(),t=ac.currentTime+delay
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+dur)
  g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(volume,t+Math.min(.025,dur*.2))
  g.gain.exponentialRampToValueAtTime(.00001,t+dur)
  o.connect(g).connect(channels.fx);o.start(t);o.stop(t+dur+.01)
 }
 // Short foley uses one reusable grain, resonant filters and gently detuned
 // partials. No extra audio file, game state or gameplay RNG is involved.
 let grain=null
 function rustle(start,end,length,amount,delay=0,pan=0,resonance=1.35){
  if(!ac.createBuffer||!ac.createBiquadFilter)return
  if(!grain){
   grain=ac.createBuffer(1,Math.ceil(ac.sampleRate*.58),ac.sampleRate)
   const a=grain.getChannelData(0)
   for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  const t=ac.currentTime+.003+delay,source=ac.createBufferSource(),filter=ac.createBiquadFilter(),g=ac.createGain()
  const pos=ac.createStereoPanner?.()
  source.buffer=grain;filter.type='bandpass'
  filter.frequency.setValueAtTime(start,t);filter.frequency.exponentialRampToValueAtTime(end,t+length)
  filter.Q.value=resonance
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amount,t+Math.min(.058,length*.29))
  g.gain.exponentialRampToValueAtTime(.0001,t+length)
  source.connect(filter);filter.connect(g)
  if(pos){pos.pan.value=pan;g.connect(pos);pos.connect(channels.fx)}
  else g.connect(channels.fx)
  source.start(t,Math.random()*.041,length)
 }
 function clink(hz,level=.061,at=0,dur=.57){
  for(const [ratio,amount,decay] of [[1,1,1],[2.012,.29,.55],[3.78,.076,.24]]){
   key(hz*ratio,hz*ratio*.999,dur*decay,level*amount,at)
  }
 }
 function glug(hz,level,offset){
  key(hz,hz*2.36,.131,level,offset)
  key(hz*1.91,hz*3.52,.091,level*.27,offset)
 }
 function foley(id){
  const r=.94+Math.random()*.12
  switch(id){
   case 'page':
    rustle(1140,3840,.182,.108,0,-.23)
    rustle(2480,615,.282,.136,.095,.26)
    key(228,141,.127,.036,.178,'triangle');break
   case 'wash':
    rustle(3650,2410,.506,.107,0,-.19,.63);rustle(1800,3614,.373,.083,.21,.19,.64)
    for(let i=0;i<6;i++)glug((275+Math.random()*330)*r,.026,i*.097)
    break
   case 'bubble':glug(348*r,.074,0);glug(503*r,.048,.084);break
   case 'pop':glug(296*r,.074,0);break
   case 'gold':clink(1318,.044,0,.62);clink(1760,.034,.067,.51);break
   case 'bell':clink(880*r,.069,.02,.88);clink(884*r,.022,.018,.86);break
   case 'chime':
    ;[587,740,880,1175].forEach((n,i)=>clink(n,.063,i*.092,.84));break
   case 'try':key(392,348,.21,.063);key(330,392,.29,.053,.104);break
   case 'bottle':
    glug(235*r,.066,0);rustle(1536,880,.24,.115,.022,.13)
    clink(1035*r,.042,.123,.54);clink(1540*r,.024,.154,.47);break
   case 'shop':clink(1046.5,.062,0,.62);clink(783.99,.064,.187,.89);break
   case 'turn':
    for(let i=0;i<3;i++){
     rustle(515,740,.235,.113,.18*i,-.24+.22*i)
     key(175+8*i,96,.21,.048,i*.18,'triangle')
    }
    break
   case 'beep':
    for(const offset of [0,.183])for(const hz of [392,493.88])key(hz*.976,hz,.27,.044,offset,'triangle')
    break
   case 'brush':
    rustle(1300,543,.32,.123,.03,-.12)
    rustle(910,1360,.212,.082,.18,.21);break
   case 'tap':case 'click':key(463*r,252*r,.081,.042);break
   case 'wood':
    for(const i of [0,1,2]){
     key(232+i*42,131,.125,.067,.161*i,'triangle');rustle(940,620,.103,.211,.161*i)
    }
    break
   default:return false
  }
  return true
 }
 function effect(id,cow=0,unavailable=null){
  if(!audioOn||document.hidden)return
  if(!ac)unlock()
  if(!ac||!volume('fx'))return unavailable?.()
  if(/^note[0-3]$/.test(id)){
   const hz=[392,493.88,587.33,783.99][+id[4]]
   clink(hz,.072,.012,.54)
   key(hz*.5,hz*.5,.38,.018,.018)
   return
  }
  if(id==='pollen'||id==='postcard'){
   const bloom=id==='pollen'
   ;(bloom?[659.25,880]:[523.25,659.25,783.99,1046.5]).forEach((hz,i)=>{
    const t=bloom?i*.086:.14+i*.105
    clink(hz,.037,t,bloom?.29:.54)
    if(!bloom)key(hz/2,hz/2,.47,.024,t)
   })
   return
  }
  if(id==='count'){
   const notes=Array.isArray(cow)?cow:[cow]
   notes.forEach((n,i)=>{
    const hz=[0,523.25,659.25,783.99][n]
    if(hz)clink(hz,.058,.066+.098*i,.46)
   })
   return
  }
  if(foley(id))return
  let sample='',amount=.41
  switch(id){
   case 'clueMoo':case 'moo':
    if(id==='moo'&&ac.currentTime-lastMoo<(priorCow===cow?2.1:.72))return
    lastMoo=ac.currentTime;priorCow=cow;if(id==='moo')foley('brush')
    moo=moo?(moo+Math.floor(Math.random()*3))%4+1:1+Math.floor(Math.random()*4)
    sample='moo-'+moo;amount=moo===3?.49:.56;break
   case 'new':case 'success':case 'sell':
    (id==='new'?[392,493.88,587.33,783.99]:id==='sell'?[698,880,1046]:[523.25,659.25,783.99]).forEach((f,i)=>{
     key(f,f,.61,.071,i*.092);key(f*2,f*2,.24,.011,i*.092)
    });break
   case 'milk':case 'chew':case 'crate':case 'pour':sample=id;amount=({chew:.34,crate:.32,milk:.39,pour:.45})[id];break
   case 'drive':sample='start';break
   case 'tick':key(515,840,.097,.043);break
   default:key(375,280,.088,.049)
  }
  if(sample){
   const stamp=ac.currentTime,epoch=generation
   const pitch=id==='moo'?.926+.109*((cow*.618)%1)+Math.random()*.037:.955+Math.random()*.085
   const pan=id==='milk'?(recent.get(id)?.pan>0?-.16:.16):(Math.random()-.5)*.23
   const batch={stamp,pan}
   const previous=recent.get(id)
   if(id==='milk'&&previous&&stamp-previous.stamp<.105)return
   if(previous?.node){
    ramp(previous.node.gain,0,.044)
    try{previous.node.source.stop(ac.currentTime+.16)}catch{}
   }
   recent.set(id,batch)
   buffer('fx-'+sample).then(b=>{
    if(epoch!==generation||recent.get(id)!==batch)return
    if(ac.currentTime-stamp>2.1||!b)return unavailable?.()
    const node=batch.node=play(b,'fx',amount,false,false,pitch,pan)
    if(node)node.source.onended=()=>{batch.node=null}
    else unavailable?.()
   })
  }
 }
 // Answer the 32 bars of scripts/music.py in the same three-beat metre.
 // Pitches are chord tones. Sparse replies alternate with rests for an
 // eight-cycle form. The oscillator tails cost no extra asset download.
 const voicing=[
  [66,69,76],[64,69,73],[62,69,74],[59,66,71],[67,71,74],[66,69,74],[59,66,69],[61,64,71],
  [64,66,73],[69,73,76],[62,66,73],[61,69,76],[59,66,71],[57,62,69],[67,71,74],[64,69,71],
  [62,66,73],[64,69,73],[59,66,71],[62,69,76],[67,71,74],[62,66,74],[59,66,69],[61,64,71],
  [66,69,76],[64,69,73],[62,66,74],[61,69,76],[59,66,71],[67,71,74],[64,69,74],[61,64,71]]
 const timbre=[
  [[1,1,1],[2,.21,.55],[3.01,.034,.34]], // soft, breathy reed
  [[1,1,1],[2,.28,.7],[3,.16,.37],[4,.047,.25]], // plucked strings
  [[1,1,1],[.997,.54,1],[2,.13,.61]], // warm, bowed octave
  [[1,1,1],[2.003,.18,.68],[3.021,.08,.42],[5.12,.041,.24]] // celesta
 ]
 function phrase(w,storm,dark){
  if(!volume('music')||!loops.get('tune-bed'))return
  const beat=.768,elapsed=ac.currentTime-zero,now=Math.ceil((elapsed+.02)/beat)
  if(beatIndex<now)beatIndex=now
  for(;beatIndex<=now+1;beatIndex++){
   const bar=Math.floor(beatIndex/3),i=bar%32,b=beatIndex%3,season=w.season
   const v=(Math.floor(bar/32)+s.day+season)%8,side=bar%8
   if((side+v)%4===0||b===0&&side%2===0||b!==((v+i)%3)&&!(side===7&&b===2))continue
   const k=dark?3:season
   const pitch=voicing[i][(i+v*2+b)%3]+(dark||season===3?12:k===2?-12:0)
   const hz=440*2**((pitch-69)/12)
   const at=zero+beatIndex*beat+(b===1?.065:.019),duration=[1.32,1.12,2.35,2.04][k]
   const level=[.041,.055,.032,.025][k]*(storm?.72:1)*(dark?.68:1)
   const stereo=ac.createStereoPanner?.()
   if(stereo){stereo.pan.value=.27*Math.sin(bar*.5+v);stereo.connect(channels.music)}
   for(const [ratio,amplitude,length] of timbre[k]){
    const o=ac.createOscillator(),g=ac.createGain(),end=at+duration*length
    o.frequency.value=hz*ratio
    g.gain.setValueAtTime(.00001,at)
    g.gain.linearRampToValueAtTime(level*amplitude,at+[.085,.019,.23,.016][k]*length)
    g.gain.exponentialRampToValueAtTime(.00001,end)
    o.connect(g);g.connect(stereo||channels.music)
    o.start(at);o.stop(end+.008)
   }
  }
 }
 // Isolated impacts in the two field recordings, in seconds. Draw a
 // handful forward in the stereo field when water hits the eaves. Both
 // the bed and the impacts still obey the nature fader and voice ducking.
 const taps={roof:[5.84,11.11,7.67,4.73,2.81,17.77,21.17],rain:[3.50,11.61,8.28,.43,8.87,2.68,10.06]}
 const drops=new Set()
 let nextDrip=0,lastTap=-1
 function dripping(wet,inside,gust){
  if(!volume('nature')||!wet||ac.currentTime<nextDrip||drops.size>1)return
  const roof=inside||Math.random()<.36,id=roof?'roof':'rain'
  const buf=loops.get('fx-'+id)?.source?.buffer
  if(!buf)return
  const n=taps[id].length,i=(lastTap+1+Math.floor(Math.random()*(n-1)))%n
  lastTap=i
  const at=ac.currentTime+.018,rate=.764+Math.random()*.376
  const end=at+.149/rate,pan=(Math.random()-.5)*1.28
  const node=ac.createBufferSource(),gain=ac.createGain(),pos=ac.createStereoPanner?.()
  node.buffer=buf;node.playbackRate.value=rate
  const peak=wet*(roof?.258:.364)*(.77+Math.random()*.47)
  gain.gain.setValueAtTime(.00001,at)
  gain.gain.linearRampToValueAtTime(peak,at+.017/rate)
  gain.gain.exponentialRampToValueAtTime(.0001,end)
  node.connect(gain)
  if(pos){pos.pan.value=pan;gain.connect(pos);pos.connect(channels.nature)}
  else gain.connect(channels.nature)
  node.onended=()=>drops.delete(node)
  drops.add(node)
  node.start(at,taps[id][i]-.022,.157)
  nextDrip=at+(.22+Math.random()**2*2.52)/Math.max(.27,wet*(1+gust))
 }
 function silence(){
  if(!playing&&!recent.size&&!loops.size)return
  for(const d of drops)try{d.stop()}catch{}
  drops.clear();nextDrip=0
  playing=false;generation++;beatIndex=-1;terrainUntil=0;lastMoo=-20
  for(const {node} of recent.values())if(node)try{node.source.stop()}catch{}
  recent.clear()
  for(const [k,loop] of loops){
   if(loop)try{loop.source.stop()}catch{}
   decoded.delete(k)
  }
  loops.clear();desired.clear()
 }
 // The practice drive has its own clock. Only a rolling truck makes
 // engine noise, including the last stretch on the result card.
 let roll=null,bookDrive=null,bookStart=0
 function motor({from,to,duration}){
  if(!ac||!audioOn||document.hidden)return
  roll={from,to,duration,at:performance.now()*.001}
  environment()
 }
 function environment(){
  clearTimeout(timer)
  const audible=audioOn&&!document.hidden
  if(!audible||!volume('voice'))stopVoice()
  if(!ac)return
  mix()
  if(document.hidden&&ac.state==='running'&&!resume){
   resume=true
   ac.suspend?.().catch(()=>{})
  }else if(!document.hidden&&resume){
   resume=false
   if(audioOn)ac.resume().catch(()=>{})
  }
  if(!audible||!s){silence();return}
  if(!playing){
   playing=true;zero=ac.currentTime;terrainUntil=zero+2
  }
  // Prioritise small effects and speech until the first landscape arrives.
  const loading=!s.booklet&&ac.currentTime<terrainUntil&&typeof Terrain!=='undefined'&&!Terrain.ready(s)
  const t=performance.now()*.001
  const w=D.sky(s,t)
  const wardrobe=view.id==='excursion'&&s.pathsBook?.run
  if(wardrobe?.id===6&&wardrobe.stage==='play'){
   const item=D.pathPlan(s,wardrobe).steps[wardrobe.i]?.key
   Object.assign(w,{rain:item==='boots'||item==='umbrella'?.64:0,snow:item==='mittens'?.66:0,night:0})
  }
  const dark=w.night>.29,storm=!!(w.rain||w.snow)
  const page=view.id==='book'?s.booklet?.page:''
  const inside=['wash','milk','fill','berry','pack'].includes(page)||['cow','farm','factory','lineView','lab','kitchen','workshop','warehouse'].includes(view.id)||view.id==='mini'&&['milk','lab','load','trade'].includes(activity?.kind)
  const p=view.job,openJob=p&&!view.hold&&D.now(s)>=p.start&&D.now(s)<p.end&&s.today.minutes<839
  const live=!root.open&&s.today.minutes<839&&s.speed!==0
  const truck=live&&s.jobs.find(j=>j.start<=D.now(s)&&j.end>D.now(s)&&j.type!=='make')
  const traveling=view.id==='excursion'&&s.pathsBook?.run?.stage==='drive'
  if(roll&&(t>=roll.at+roll.duration||!traveling&&view.id!=='mini'&&view.id!=='result'))roll=null
  const rolling=roll&&(traveling||view.id==='mini'&&activity?.kind==='drive'||view.id==='result'&&currentResult?.kind==='drive')
  const inWindow=!root.open&&!!smallJob
  const story=(page==='shop'||inWindow&&!smallJob.line)&&!reduced()
  const tripView=inWindow?smallJob:view
  if(!story)bookDrive=null
  else if(bookDrive!==tripView){bookDrive=tripView;bookStart=t}
  const seconds=inWindow?5:4,onRoad=story&&t-bookStart<seconds
  const engine=onRoad||rolling||view.id==='ride'&&openJob||truck
  const job=view.id==='ride'?p:truck
  const u=rolling?Math.min(1,Math.max(0,(t-roll.at)/roll.duration)):0
  const position=onRoad?(t-bookStart)/seconds:rolling?(roll.from+(roll.to-roll.from)*u*u*(3-2*u))/540:job?(D.now(s)-job.start)/Math.max(1,job.end-job.start):.5
  desired.clear()
  if(!loading){
   const wet=w.rain||0
   const tune=dark?'stars':storm?'rain':'sun'
   const cycle=Math.floor((ac.currentTime-zero)/73.728)
   stem('tune-bed','music',.42)
   stem('tune-'+tune,'music',cycle%2?.34:.47)
   phrase(w,storm,dark)
   if(ambienceOn){
    const gust=Math.sin(t*.217+s.day)*.16+.12*Math.sin(t*.56)+.064*Math.sin(t*1.396+s.seed%73)
    const shower=wet*(.62+.54*wet)
    stem('fx-rain','nature',shower*(inside?.068:.327)*(1+gust),.937+.08*wet,-.21+gust)
    stem('fx-roof','nature',shower*(inside?.34:.119)*(1-.76*gust),1.003+.035*gust,.28+gust)
    dripping(wet,inside,gust)
    const birds=dark||w.snow?0:(inside?.045:wet?.055:.163)*(w.season===3?.36:1)
    stem('fx-birds','nature',birds*(.94+.24*Math.sin(t*.107)),.971+w.season*.018,.31*Math.sin(t*.095))
   }
  }
  const near=onRoad||view.id==='ride'||rolling
  const speed=onRoad?.82+.223*Math.sin(Math.PI*position):rolling?.81+.31*Math.sin(u*Math.PI)/roll.duration:(job?.route==='fast'?1.055:job?.origin==='field'?.855:.946)+.06*Math.sin(position*Math.PI)
  stem('fx-engine','fx',engine?(rolling?.14+.086*Math.sin(u*Math.PI):near?.183:.124):0,speed,near?(position-.5)*.45:.14)
  stem('fx-mill','fx',view.id==='mill'||activity?.kind==='mill'?.22:0,.89+.077*w.wind)
  stem('fx-pour','fx',view.id==='lineView'&&openJob?.135:inWindow&&smallJob.line?.085:0)
  if(volume('fx')){
   if(['cow','farm','yard'].includes(view.id)||page==='stroke')for(let i=1;i<=4;i++)buffer('fx-moo-'+i)
   if(activity?.kind==='milk'||['wash','milk'].includes(page))buffer('fx-milk')
   if(page==='ride'){buffer('fx-start');buffer('fx-engine')}
  }
  for(const [k,loop] of loops){
   if(!loop)continue
   if(desired.has(k)){loop.fading=0;continue}
   if(!loop.fading){loop.fading=ac.currentTime+.01;ramp(loop.gain,0,k.startsWith('tune')?.8:.17)}
   if(ac.currentTime-loop.fading>(k.startsWith('tune')?4.5:1.2)){
    try{loop.source.stop()}catch{}
    loops.delete(k);decoded.delete(k)
   }
  }
  timer=setTimeout(environment,rolling||onRoad?105:loading?160:w.rain&&ambienceOn&&volume('nature')?288:volume('music')?835:1750)
 }
 // Only trim a contiguous, very quiet lead. Keep at least 110 ms
 // before the first sample above -56 dBFS on ANY decoded channel.
 function voiceStart(buf){
  if(!buf?.sampleRate||!buf.numberOfChannels||!buf.getChannelData)return 0
  let first=Math.min(buf.length,Math.floor(.6*buf.sampleRate))
  for(let channel=0;channel<buf.numberOfChannels;channel++){
   const samples=buf.getChannelData(channel)
   for(let i=0;i<first;i++)if(Math.abs(samples[i])>.00158){first=i;break}
  }
  if(first>=buf.length)return 0
  return Math.min(.4,Math.max(0,first/buf.sampleRate-.11))
 }
 function speechState(on){
  for(const b of document.querySelectorAll('button[data-act^="speak"],button[data-act^="readDevice"]')){
   const active=on&&b.dataset.act===narrating?.target
   b.classList.toggle('speaking',active)
   if(!b.dataset.voiceLabel)b.dataset.voiceLabel=b.getAttribute('aria-label')||b.textContent.trim()||'Послушать Аню'
   b.setAttribute('aria-label',active?(narrating.os?'Остановить чтение':'Остановить голос Ани'):b.dataset.voiceLabel)
   b.setAttribute('aria-pressed',String(!!active))
  }
  mix()
 }
 function stopVoice(){
  shortToken++
  if(!narrating)return
  const last=narrating;narrating=null
  if(last.node)try{last.node.source.stop()}catch{}
  clearTimeout(last.timer);clearTimeout(last.ready)
  if(last.os)try{window.speechSynthesis?.cancel()}catch{}
  speechState(false);voiceHint()
 }
 function localVoice(){
  try{return window.speechSynthesis?.getVoices().find(v=>v.localService&&/^ru(?:-|_)/i.test(v.lang))}catch{}
 }
 function audible(id){
  if(id===shortToken&&narrating){
   if(typeof rememberCue==='function')rememberCue(narrating.target)
   narrating.loading=false
   voiceHint(narrating.os?'device':'')
  }
 }
 function playSentence(clip,id,end){
  if(!window.Audio||!ac?.createMediaElementSource||!window.URL?.createObjectURL)return end()
  const player=new Audio()
  let url,source,stall,closed=false
  const stop=()=>{
   if(closed)return
   closed=true;clearTimeout(stall)
   player.onerror=player.onended=player.onplaying=null
   player.pause()
   source?.disconnect()
   player.removeAttribute('src')
   if(url)URL.revokeObjectURL(url)
  }
  const fail=()=>{if(!closed){stop();end()}}
  try{
   narrating.node={source:{stop}}
   url=URL.createObjectURL(clip)
   player.onended=()=>{stop();end(true)}
   player.onerror=fail
   player.onplaying=()=>{clearTimeout(stall);audible(id)}
   stall=setTimeout(fail,6000)
   player.src=url
   source=ac.createMediaElementSource(player)
   source.connect(channels.voice)
   player.play()?.catch(fail)
  }catch{fail()}
 }
 async function speak(k,exact='',target='speak:'+k,finished=null,replace=false,unavailable=null,dynamic=false,device=false){
  if(narrating){
   const same=narrating.target===target&&narrating.k===k&&!replace
   stopVoice()
   if(same)return
  }
  if(document.hidden||!Object.hasOwn(AnyaLines,k))return
  if(!audioOn||!volume('voice')){voiceHint('muted');return}
  const clip=dynamic?instructionRecording(k):k
  if(!device&&!clip){
   if(!replace)showVoiceText()
   return
  }
  const id=++shortToken
  narrating={k,target,revision:voiceRevision(target),os:device,loading:true}
  speechState(true);voiceHint('loading')
  const end=(played=false)=>{
   if(id!==shortToken||!narrating)return
   clearTimeout(narrating.timer);clearTimeout(narrating.ready)
   narrating=null;speechState(false)
   if(audioOn&&!document.hidden){
    voiceHint(played?'':'unavailable')
    ;(played?finished:unavailable)?.()
   }
  }
  // The OS is reached only by the separate one-shot control. Never
  // fall back to it on missing audio, a slow request or a local voice.
  if(device){
   const v=localVoice()
   if(!exact||!v||!window.SpeechSynthesisUtterance||replace||!target.startsWith('readDevice'))return end()
   try{
    const msg=new window.SpeechSynthesisUtterance(exact)
    msg.lang='ru-RU';msg.voice=v;msg.volume=volume('voice');msg.rate=1
    msg.onstart=()=>audible(id)
    msg.onend=()=>end(true);msg.onerror=()=>end(false)
    narrating.timer=setTimeout(()=>{
     if(id===shortToken&&narrating?.os){stopVoice();voiceHint('unavailable')}
    },Math.max(6500,msg.text.length*155))
    window.speechSynthesis.speak(msg)
   }catch{end()}
   return
  }
  unlock()
  if(!ac)return end()
  const key='anya-'+clip
  if(!replace)retryAfter.delete(key)
  const pending=buffer(key),track=await pending
  if(decoded.get(key)===pending)decoded.delete(key)
  if(id!==shortToken||!narrating)return
  if(document.hidden||!audioOn||!volume('voice')||voiceRevision(target)!==narrating.revision){stopVoice();return}
  if(track?.clip)return playSentence(track.clip,id,end)
  try{
   const node=play(track,'voice',1)
   if(!node)return end()
   narrating.node=node
   narrating.ready=setTimeout(()=>audible(id),Math.round(1000*(node.delay||0)))
   node.source.onended=()=>end(true)
  }catch{end()}
 }
 function syncVoice(target){
  if(!narrating)return
  if((!narrating.os&&target!==narrating.target)||narrating.revision!==voiceRevision(narrating.target))stopVoice()
  else{speechState(true);if(narrating.loading)voiceHint('loading')}
 }

 return {setMenuMix,voiceStart,unlock,effect,motor,environment,stopVoice,speak,localVoice,presets,mix,syncVoice,speakingTo:key=>!!narrating&&narrating.target===key,reading:()=>narrating?.k,canPlay:()=>!!ac&&ac.state!=='closed'&&!!volume('fx')}
})()
function sound(name,id){GameAudio.effect(name,id)}
