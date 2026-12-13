// The sound clock never advances the simulation. Music stems share one origin.
// A tap unlocks Web Audio. Recordings are local to the game, including the offline build.
const GameAudio=(()=>{
 const presets={music:45,nature:65,fx:70,voice:90}
 let ac,master,channels={},timer,terrainUntil=0,zero=0,lastMoo=-20,moo=0,narrating=null,shortToken=0
 const decoded=new Map(),loops=new Map(),desired=new Map(),recent=new Map(),retryAfter=new Map()
 let generation=0,beatIndex=-1,priorCow=null,resume=false,playing=false
 const volume=k=>(s?.mix?.[k]??presets[k])/100
 // The two existing lessons were recorded again. Preserve cached music
 // and effects while requesting the matching speech for this version.
 const media=k=>window.embedded?.[k+'.m4a']||'assets/'+k+'.m4a'+(['anya-day2','anya-week'].includes(k)?'?v=3.3.0':'')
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
   const promise=bytes(k).then(a=>new Promise((resolve,reject)=>ac.decodeAudioData(a,resolve,reject))).catch(()=>{decoded.delete(k);retryAfter.set(k,Date.now()+18000);return null})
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
  source.start(marker,sync?(marker-zero)%source.loopEnd:0)
  return {gain,source,stereo}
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
 function effect(id,cow=0){
  if(!audioOn||document.hidden)return
  if(!ac)unlock()
  if(!ac||!volume('fx'))return
  let sample='',amount=.41
  switch(id){
   case 'moo':
    if(ac.currentTime-lastMoo<(priorCow===cow?2.1:.72))return
    lastMoo=ac.currentTime;priorCow=cow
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
   if(previous?.node){
    ramp(previous.node.gain,0,.044)
    try{previous.node.source.stop(ac.currentTime+.16)}catch{}
   }
   recent.set(id,batch)
   buffer('fx-'+sample).then(b=>{
    if(epoch!==generation||recent.get(id)!==batch||ac.currentTime-stamp>2.1||!b)return
    const node=batch.node=play(b,'fx',amount,false,false,pitch,pan)
    if(node)node.source.onended=()=>{batch.node=null}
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
 let roll=null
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
  const loading=ac.currentTime<terrainUntil&&typeof Terrain!=='undefined'&&!Terrain.ready(s)
  const t=performance.now()*.001
  const w=D.sky(s,t),dark=w.night>.29,storm=!!(w.rain||w.snow)
  const inside=['cow','farm','factory','lineView','lab','workshop','warehouse'].includes(view.id)||view.id==='mini'&&['milk','lab','load','trade'].includes(activity?.kind)
  const p=view.job,openJob=p&&!view.hold&&D.now(s)>=p.start&&D.now(s)<p.end&&s.today.minutes<839
  const live=!root.open&&s.today.minutes<839&&s.speed!==0
  const truck=live&&s.jobs.find(j=>j.start<=D.now(s)&&j.end>D.now(s)&&j.type!=='make')
  if(roll&&(t>=roll.at+roll.duration||view.id!=='mini'&&view.id!=='result'))roll=null
  const rolling=roll&&(view.id==='mini'&&activity?.kind==='drive'||view.id==='result'&&currentResult?.kind==='drive')
  const engine=rolling||view.id==='ride'&&openJob||truck
  const job=view.id==='ride'?p:truck
  const u=rolling?Math.min(1,Math.max(0,(t-roll.at)/roll.duration)):0
  const position=rolling?(roll.from+(roll.to-roll.from)*u*u*(3-2*u))/540:job?(D.now(s)-job.start)/Math.max(1,job.end-job.start):.5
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
  const near=view.id==='ride'||rolling
  const speed=rolling?.81+.31*Math.sin(u*Math.PI)/roll.duration:(job?.route==='fast'?1.055:job?.origin==='field'?.855:.946)+.06*Math.sin(position*Math.PI)
  stem('fx-engine','fx',engine?(rolling?.14+.086*Math.sin(u*Math.PI):near?.183:.124):0,speed,near?(position-.5)*.45:.14)
  stem('fx-mill','fx',view.id==='mill'||activity?.kind==='mill'?.22:0,.89+.077*w.wind)
  stem('fx-pour','fx',view.id==='lineView'&&openJob?.135:0)
  if(volume('fx')){
   if(['cow','farm','yard'].includes(view.id))for(let i=1;i<=4;i++)buffer('fx-moo-'+i)
   if(activity?.kind==='milk')buffer('fx-milk')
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
  timer=setTimeout(environment,rolling?105:loading?160:w.rain&&ambienceOn&&volume('nature')?288:volume('music')?835:1750)
 }
 function speechState(on){
  for(const b of document.querySelectorAll('button[data-act^="speak"]')){
   const active=on&&b.dataset.act===narrating?.target
   b.classList.toggle('speaking',active)
   b.setAttribute('aria-label',active?'Остановить голос Ани':'Послушать Аню')
   b.setAttribute('aria-pressed',String(active))
  }
  mix()
 }
 function stopVoice(){
  shortToken++
  if(!narrating)return
  const last=narrating;narrating=null
  if(last.node)try{last.node.source.stop()}catch{}
  if(last.os)window.speechSynthesis?.cancel()
  speechState(false)
 }
 function localVoice(){
  try{return window.speechSynthesis?.getVoices().find(v=>v.localService&&/^ru(?:-|_)/i.test(v.lang))}catch{}
 }
 async function speak(k,exact='',target='speak:'+k){
  if(narrating){
   const same=narrating.target===target
   stopVoice()
   if(same)return
  }
  if(!AnyaLines[k])return
  if(!audioOn||!volume('voice')){toast('Включите звук и голос в настройках.','guide');return}
  unlock()
  const id=++shortToken
  narrating={k,target};speechState(true)
  const end=()=>{if(id===shortToken){narrating=null;speechState(false)}}
  const fallback=()=>{
   if(id!==shortToken||!audioOn||document.hidden||!volume('voice')){end();return}
   const v=localVoice()
   if(v&&window.SpeechSynthesisUtterance){
    const msg=new window.SpeechSynthesisUtterance(exact||AnyaLines[k])
    msg.lang='ru-RU';msg.voice=v;msg.volume=volume('voice');msg.rate=.92
    msg.onend=msg.onerror=end;narrating.os=true
    window.speechSynthesis.speak(msg)
   }else{end();toast(AnyaLines[k],'guide',true)}
  }
  if(!ac||exact&&localVoice()){fallback();return}
  const track=await buffer('anya-'+k)
  decoded.delete('anya-'+k)
  if(id!==shortToken)return
  const node=play(track,'voice',1)
  if(!node){fallback();return}
  narrating.node=node
  node.source.onended=end
 }
 return {unlock,effect,motor,environment,stopVoice,speak,localVoice,presets,mix}
})()
function sound(name,id){GameAudio.effect(name,id)}
