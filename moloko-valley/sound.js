// The sound clock never advances the simulation. Music stems share one origin.
// A tap unlocks Web Audio. Recordings are local to the game, including the offline build.
const GameAudio=(()=>{
 const presets={music:45,nature:65,fx:70,voice:90}
 let ac,master,channels={},timer,terrainUntil=0,zero=0,lastMoo=-20,moo=0,narrating=null,shortToken=0
 const decoded=new Map(),loops=new Map(),desired=new Map()
 const volume=k=>(s?.mix?.[k]??presets[k])/100
 const media=k=>window.embedded?.[k+'.m4a']||'assets/'+k+'.m4a'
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
  if(!decoded.has(k)){
   const promise=bytes(k).then(a=>new Promise((resolve,reject)=>ac.decodeAudioData(a,resolve,reject))).catch(()=>{decoded.delete(k);return null})
   decoded.set(k,promise)
  }
  return decoded.get(k)
 }
 function ramp(node,value,t=.08){
  if(node&&ac)node.gain.setTargetAtTime(value,ac.currentTime,t)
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
 function play(buf,channel,amount,repeat=false,sync=false,rate=1){
  if(!buf||!ac||document.hidden||!audioOn)return
  const source=ac.createBufferSource(),gain=ac.createGain()
  gain.gain.value=amount;gain.connect(channels[channel]);source.connect(gain)
  source.buffer=buf;source.loop=repeat;source.playbackRate.value=rate
  const marker=ac.currentTime+.015
  if(sync)source.loopEnd=Math.min(73.728,buf.duration)
  source.start(marker,sync?(marker-zero)%source.loopEnd:0)
  return {gain,source}
 }
 function stem(k,channel,amount){
  desired.set(k,amount)
  if(loops.has(k)){
   const old=loops.get(k)
   if(old)ramp(old.gain,amount,k.startsWith('tune')?1.35:.52)
   return
  }
  if(!amount||!volume(channel))return
  loops.set(k,null)
  buffer(k).then(buf=>{
   const value=desired.get(k),song=k.startsWith('tune')
   if(!buf||!value||!s||document.hidden||!audioOn){loops.delete(k);return}
   const loop=play(buf,channel,0,true,song)
   if(loop){ramp(loop.gain,value,song?1.2:.44);loops.set(k,loop)}
   else loops.delete(k)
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
 function effect(id){
  if(!audioOn||document.hidden)return
  if(!ac)unlock()
  if(!ac||!volume('fx'))return
  let sample='',amount=.41
  switch(id){
   case 'moo':
    if(ac.currentTime-lastMoo<2.1)return
    lastMoo=ac.currentTime
    moo=moo?(moo+Math.floor(Math.random()*3))%4+1:1+Math.floor(Math.random()*4)
    sample='moo-'+moo;amount=.6;break
   case 'new':case 'success':case 'sell':
    (id==='new'?[392,493.88,587.33,783.99]:id==='sell'?[698,880,1046]:[523.25,659.25,783.99]).forEach((f,i)=>{
     key(f,f,.61,.071,i*.092);key(f*2,f*2,.24,.011,i*.092)
    });break
   case 'milk':case 'chew':case 'crate':case 'pour':sample=id;break
   case 'drive':sample='start';break
   case 'tick':key(515,840,.097,.043);break
   default:key(375,280,.088,.049)
  }
  if(sample){
   const stamp=ac.currentTime
   buffer('fx-'+sample).then(b=>{
    if(ac.currentTime-stamp<2.25&&b)play(b,'fx',amount,false,false,.96+Math.random()*.08)
   })
  }
 }
 function environment(){
  clearTimeout(timer)
  if(!ac)return
  if(!audioOn||document.hidden)stopVoice()
  mix()
  const enabled=audioOn&&!document.hidden&&!!s
  // Keep the small effects and voice responsive. The longer ambience
  // and music downloads yield to the first map for up to two seconds.
  if(enabled&&!terrainUntil)terrainUntil=ac.currentTime+2
  const loading=enabled&&ac.currentTime<terrainUntil&&typeof Terrain!=='undefined'&&!Terrain.ready(s)
  const w=enabled?D.sky(s,ac.currentTime):{},dark=(w.night||0)>.29,storm=!!(w.rain||w.snow)
  const inside=['cow','farm','factory','lineView','lab','workshop','warehouse'].includes(view.id)||view.id==='mini'&&['milk','lab','load','trade'].includes(activity?.kind)
  const live=!root.open||['ride','lineView','watch'].includes(view.id)
  const engine=enabled&&(activity?.kind==='drive'||view.id==='ride'||live&&s.jobs.some(j=>j.start<=D.now(s)&&j.type!=='make'))
  desired.clear()
  if(enabled){
   const wet=w.rain||0
   const tune=dark?'stars':storm?'rain':'sun'
   if(!loading){stem('tune-bed','music',.42);stem('tune-'+tune,'music',.47)}
   if(ambienceOn&&!loading){
    stem('fx-rain','nature',wet*(inside?.065:.29))
    stem('fx-roof','nature',wet*(inside?.31:.095))
    stem('fx-birds','nature',dark||w.snow?0:(inside?.048:wet?.067:.175))
   }
   stem('fx-engine','fx',engine?(view.id==='ride'||activity?.kind==='drive'?.24:.14):0)
   stem('fx-mill','fx',view.id==='mill'||activity?.kind==='mill'?.24:0)
   stem('fx-pour','fx',view.id==='lineView'?.13:0)
   if(view.id==='cow'||view.id==='farm')for(let i=1;i<=4;i++)buffer('fx-moo-'+i)
   if(activity?.kind==='milk')buffer('fx-milk')
  }
  for(const [k,loop] of loops){
   if(!loop)continue
   if(desired.get(k)>0){loop.fading=0;continue}
   if(!loop.fading){loop.fading=ac.currentTime+.01;ramp(loop.gain,0,k.startsWith('tune')?.8:.17)}
   if(!enabled||ac.currentTime-loop.fading>(k.startsWith('tune')?4.5:1.2)){
    try{loop.source.stop()}catch{}
    loops.delete(k);decoded.delete(k)
   }
  }
  if(enabled)timer=setTimeout(environment,loading?160:1950)
 }
 function speechState(on){
  for(const b of document.querySelectorAll('button[data-act^="speak"]')){
   b.classList.toggle('speaking',on)
   b.setAttribute('aria-label',on?'Остановить голос Ани':'Послушать Аню')
   b.setAttribute('aria-pressed',String(on))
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
 async function speak(k,exact=''){
  if(narrating){stopVoice();return}
  if(!AnyaLines[k])return
  if(!audioOn||!volume('voice')){toast('Включите звук и голос в настройках.','guide');return}
  unlock()
  const id=++shortToken
  narrating={k};speechState(true)
  const end=()=>{if(id===shortToken){narrating=null;speechState(false)}}
  const fallback=()=>{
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
  if(id!==shortToken)return
  const node=play(track,'voice',1)
  decoded.delete('anya-'+k)
  if(!node){fallback();return}
  narrating.node=node
  node.source.onended=end
 }
 return {unlock,effect,environment,stopVoice,speak,localVoice,presets,mix}
})()
function sound(name){GameAudio.effect(name)}
