// Long presses, dexterity and reading are never a prerequisite. A gesture
// offers a second way to use the same buttons. It never sends an order.
function playableRow(shelf,page){
 let start,cells,found
 shelf.classList.add('play-sweep')
 return {
  begin(el){
   start=el;found=[]
   cells=Array.from(shelf.querySelectorAll('.play-object[data-act]'),b=>{
    const a=b.getBoundingClientRect()
    return {b,x:a.left+a.width/2}
   })
  },
  move(x){
   const home=cells.find(t=>t.b===start)?.x
   if(home===undefined)return
   for(const {b,x:mid} of (x<home?[...cells].reverse():cells)){
    if(mid<Math.min(x,home)-12||mid>Math.max(x,home)+12||found.includes(b))continue
    found.push(b)
    b.classList.add('picked-up')
    if(found.length===1){stopCompanion();GameAudio.stopVoice()}
    if(s.booklet.n+found.length<3)sound('count',s.booklet.n+found.length)
   }
  },
  end(){
   for(const b of found)b.classList.remove('picked-up')
   return found.map(b=>b.dataset.act.split(':')[2]).filter(k=>k.startsWith(page==='milk'?'drop':'cup'))
  }
 }
}
// A glissando should sound every crossed bell, even on a phone that
// coalesces move events. Starting on a bell still works as an ordinary tap.
function slideNotes(){
 const keys=Array.from(panel.querySelectorAll('.note-key'))
 let play=null,skip=false
 for(const [i,b] of keys.entries()){
  b.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return
   skip=false
   play={id:e.pointerId,prev:i,played:false}
   b.setPointerCapture?.(e.pointerId)
  })
  b.addEventListener('pointermove',e=>{
   if(!play||e.pointerId!==play.id||!view.band)return
   const j=keys.findIndex(k=>{
    const r=k.getBoundingClientRect()
    return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top-18&&e.clientY<=r.bottom+18
   })
   if(j<0||j===play.prev)return
   const step=Math.sign(j-play.prev)
   skip=true
   if(!play.played){GameAudio.unlock();act(keys[i].dataset.act);play.played=true}
   while(play.prev!==j){
    play.prev+=step
    act(keys[play.prev].dataset.act)
   }
  })
  const stop=e=>{if(play?.id===e.pointerId)play=null}
  for(const k of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(k,stop)
  b.addEventListener('click',e=>{
   if(skip&&e.detail){e.stopPropagation();e.preventDefault()}
   skip=false
  })
 }
}
// In a drive the child can lead the truck across the moving panorama.
// Releasing a short swipe lets it coast on. A deliberate long swipe is
// the same as pressing the illustrated truck. Cancel never chooses a stop.
function rideControl(host){
 const frame=host.closest('.frame-drive')
 if(!frame)return
 const slider=document.createElement('span')
 slider.className='road-meter'
 slider.setAttribute('aria-hidden','true')
 slider.innerHTML='<i></i><b></b>'
 frame.append(slider)
 let position=0,hand=null,skip=false
 return {
  update(f){
   position=f
   slider.style.setProperty('--trip',f)
  },
  connect(move){
   frame.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||pathLock)return
    skip=false
    hand={id:e.pointerId,x:e.clientX,y:e.clientY,w:frame.getBoundingClientRect().width,delta:0}
    frame.setPointerCapture?.(e.pointerId)
   })
   frame.addEventListener('pointermove',e=>{
    if(hand?.id!==e.pointerId)return
    const dx=e.clientX-hand.x
    if(!skip){
     if(dx<10||Math.abs(e.clientY-hand.y)>dx*1.6)return
     skip=true
     hand.base=position>.97?0:position
     frame.classList.add('steering')
     GameAudio.unlock()
     sound('drive')
    }
    hand.delta=Math.max(hand.delta,dx/hand.w)
    move(Math.min(1,hand.base+hand.delta*1.8))
   })
   function done(e){
    if(hand?.id!==e.pointerId)return
    const land=skip&&e.type==='pointerup'&&hand.delta>=.23&&(position>=.99||hand.delta>=.5)
    hand=null
    frame.classList.remove('steering')
    if(skip)move(null)
    if(land){e.preventDefault();act('pathArrive')}
   }
   for(const k of ['pointerup','pointercancel','lostpointercapture'])frame.addEventListener(k,done)
   frame.addEventListener('click',e=>{
    if(skip&&e.detail){e.preventDefault();e.stopPropagation()}
    skip=false
   })
  }
 }
}
// A child can use the illustrated tool or mimic the action on the drawing.
// Clear only the droplets under the finger until a full swipe is complete.
function clearRoadByHand(r,q){
 if(!['drops','hay','snow'].includes(q.event))return
 const frame=panel.querySelector('.frame-play.scene-roadside')
 if(!frame)return
 const layer=frame.querySelector('.road-problem'),rain=q.event==='drops'
 frame.classList.add('road-swipe')
 let hand
 frame.addEventListener('pointerdown',e=>{
  if(pathLock||!e.isPrimary||e.button!==0)return
  const rect=frame.getBoundingClientRect()
  hand={id:e.pointerId,x:e.clientX,y:e.clientY,w:rect.width,h:rect.height,
   spots:Array.from(layer.querySelectorAll('.windscreen i'),el=>({el,b:el.getBoundingClientRect()})),progress:0}
  frame.setPointerCapture?.(e.pointerId)
 })
 frame.addEventListener('pointermove',e=>{
  if(hand?.id!==e.pointerId)return
  const dx=(e.clientX-hand.x)/hand.w,dy=(e.clientY-hand.y)/hand.h
  hand.progress=Math.max(hand.progress,Math.abs(dx),rain?Math.abs(dy)*.68:0)
  if(hand.progress<.03)return
  layer.classList.add('sweeping')
  layer.style.setProperty('--sweep',Math.min(1,hand.progress*2.8))
  if(rain){
   for(const {el,b} of hand.spots){
    if(Math.abs(b.x+b.width/2-e.clientX)<hand.w*.15&&Math.abs(b.y+b.height/2-e.clientY)<hand.h*.3)el.classList.add('wiped')
   }
  }else layer.style.setProperty('--push',Math.max(-.6,Math.min(.6,dx))*hand.w+'px')
 })
 function end(e){
  if(hand?.id!==e.pointerId)return
  const clear=e.type==='pointerup'&&hand.progress>=.28
  hand=null
  layer.classList.remove('sweeping')
  if(!clear){
   for(const el of layer.querySelectorAll('.wiped'))el.classList.remove('wiped')
   return
  }
  GameAudio.unlock()
  if(playingPath()===r&&r.stage==='play'&&!pathLock)act('pathPick:'+r.i+':'+q.key)
 }
 for(const k of ['pointercancel','lostpointercapture','pointerup'])frame.addEventListener(k,end)
}
