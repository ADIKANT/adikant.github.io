// Small synthesizer. Audio starts only with an explicit gesture and goes quiet on blur.
const GameAudio=(()=>{
 let ac,bus,hiss,loop,wind,air
 function unlock(){
  if(!audioOn)return
  try{
   if(!ac){
    const Engine=window.AudioContext||window.webkitAudioContext
    if(!Engine)return
    ac=new Engine()
    bus=ac.createGain();bus.gain.value=.58;bus.connect(ac.destination)
    const buf=ac.createBuffer(1,Math.floor(ac.sampleRate*2.3),ac.sampleRate)
    const data=buf.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    hiss=ac.createBufferSource();hiss.buffer=buf;hiss.loop=true
    wind=ac.createBiquadFilter();wind.type='lowpass';wind.frequency.value=380
    air=ac.createGain();air.gain.value=0
    hiss.connect(wind).connect(air).connect(bus);hiss.start()
    environment()
   }
   if(ac.state==='suspended')ac.resume().catch(()=>{})
  }catch{}
 }
 function key(f,to,dur,volume,delay=0,type='sine'){
  if(!ac||!bus||!audioOn||document.hidden)return
  const g=ac.createGain(),o=ac.createOscillator(),t=ac.currentTime+delay
  o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(to,t+dur)
  g.gain.setValueAtTime(.00001,t);g.gain.exponentialRampToValueAtTime(volume,t+Math.min(.055,dur*.2))
  g.gain.exponentialRampToValueAtTime(.00001,t+dur)
  o.connect(g).connect(bus);o.start(t);o.stop(t+dur+.01)
 }
 function effect(id){
  if(!audioOn||document.hidden)return
  if(!ac)unlock()
  switch(id){
   case 'moo':
    for(const f of [1,2,3,4])key(129*f,166*f,1.43,.092/f,.05,'triangle')
    key(167,105,.95,.068,.47,'triangle');break
   case 'new':case 'success':case 'sell':
    (id==='new'?[392,493.88,587.33,783.99]:id==='sell'?[698,880,1046]:[523.25,659.25,783.99]).forEach((f,i)=>{
     key(f,f,.64,.089,i*.092);key(f*2,f*2,.24,.016,i*.092)
    });break
   case 'milk':key(316,984,.17,.092);key(390,600,.12,.049,.06);break
   case 'tick':key(515,840,.097,.051);break
   case 'drive':key(148,80,.76,.052,0,'triangle');key(672,481,.21,.05,.19);break
   default:key(375,280,.088,.082)
  }
 }
 function environment(){
  clearTimeout(loop)
  if(!ac||!air)return
  const active=audioOn&&ambienceOn&&!document.hidden,w=s?D.climate(s):{},rain=w.rain||0
  bus.gain.setTargetAtTime(audioOn&&!document.hidden?.58:0,ac.currentTime,.03)
  air.gain.setTargetAtTime(active?(rain?.083:.031):0,ac.currentTime,.4)
  wind.frequency.setTargetAtTime(rain?2600:420,ac.currentTime,.5)
  if(!active)return
  loop=setTimeout(()=>{
   if(!audioOn||!ambienceOn||document.hidden)return
   if(!root.open){
    if(w.night>.35)for(let i=0;i<4;i++)key(2900,3250,.11,.011,i*.15)
    else if(!rain){
     const f=1480+Math.random()*580
     key(f,f*1.44,.24,.022);key(f*1.23,f*.9,.196,.016,.185);key(f,f*1.3,.12,.02,.43)
    }
   }
   environment()
  },6300+Math.random()*8500)
 }
 return {unlock,effect,environment}
})()
function sound(name){GameAudio.effect(name)}
