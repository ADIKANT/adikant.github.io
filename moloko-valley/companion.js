// Family guidance belongs to the open screen. A recorded sentence may turn a
// story page, never pay a bill, move time on the farm or earn a reward.
let companionDelay=0,companionToken=0,mapVoiceTimer=0,coverVoiceTimer=0
function stopCompanion(){
 cancelMapPrompt()
 clearTimeout(companionDelay)
 companionToken++
}
function afterStory(f,delay=530){
 const token=companionToken,at=view
 clearTimeout(companionDelay)
 companionDelay=setTimeout(()=>{
  if(token===companionToken&&root.open&&view===at&&!document.hidden&&audioOn&&!GameAudio.reading())f()
 },delay)
}
// Keep the current condition separate from the explanation. Never read the
// recorded food explanation while the player is still solving the riddle.
function spokenWorkshop(v){
 const a=foodLibrary.notes[v.curd?12:v.p]
 if(v.hint)return v.hint
 if(!v.part)return useCase(v)?D.situation(lessonState(v),v.p).prompt:a[1]
 if(v.part===1&&v.done<3&&!v.curd&&D.adult(s)&&D.attempts(lessonState(v),v.p)>0)return 'Восстановите пропущенный шаг. Выберите действие для пропуска.'
 if(v.part===1)return v.done===3?'Все готово. Можно продолжать.':v.done?'Какой шаг следующий?':'Какой этап идет первым?'
 if(v.part===2&&v.curd)return 'Из творога можно сделать сырок, а из сыворотки напиток. В лаборатории за опыт ничего не списали.'
 if(v.part===2)return 'Для опыта ничего покупать не нужно. Перейдите к сравнению образцов.'
 const q=sampleProblem(v)
 if(v.part===3)return v.drill?.checked?q.reason:q.brief
 return q.reason+' Можно завершить без оплаты или проверить условия исследования.'
}
// Dynamic numbers stay on screen. Only an explicit one-shot action can
// pass this text to a local system voice. The farm never stores consent.
function instructionRecording(k){
 if(view.id==='workshop'){
  if(!view.part||view.part===1&&(view.done>0||D.attempts(lessonState(view),view.p)>0))return 'lab'
  return ['lab','stage','materials','testing','outcome'][view.part]
 }
 if(view.id==='kitchen')return 'work'
 if(view.id==='mini')return activity?.recording===undefined?k:activity.recording
 return k
}
function voiceRevision(target){
 if(target==='speak:startMenu')return 'cover'
 if(target==='speakTask')return s?s.day+'-'+guideStep().action:''
 const v=view
 if(v.id==='workshop')return JSON.stringify([v.id,v.p,v.part,v.done,v.found,v.mistakes,v.sample,v.revealed,v.hint,v.drill?.n,v.drill?.checked])
 if(v.id==='kitchen')return JSON.stringify([v.id,v.p,v.stage,v.index,v.code,v.feedback,v.argument,v.edited])
 if(v.id==='mini')return activity?.voiceStep||''
 if(v.id==='excursion'){
  const r=s?.pathsBook?.run
  return [r?.id,r?.visit,r?.i,r?.stage,r?.miss,r?.help].join('/')
 }
 if(v.id==='book')return [s.day,s.booklet?.page,s.booklet?.n,s.booklet?.p].join('/')
 return v.id
}
function spokenCondition(){
 if(view.id==='workshop')return spokenWorkshop(view)
 if(view.id==='kitchen')return kitchenPrompt(view)
 if(view.id==='mini')return activity?.instruction||''
 return ''
}
function voicePausedNote(){
 return '<small data-voice-pause role="status"'+(D.narrates(s)&&(!s.sound||s.mix?.voice===0)?'':' hidden')+'>Автоподсказки приостановлены, пока выключен звук или голос Ани.</small>'
}
function syncVoiceControls(){
 const muted=!audioOn||s?.mix?.voice===0
 panel.querySelectorAll('[data-voice-pause]').forEach(el=>{el.hidden=!s||!D.narrates(s)||!muted})
 panel.querySelectorAll('.device-choice').forEach(el=>{
  const preview=el.hasAttribute('data-preview')
  const button=el.querySelector('button')
  const available=!!(GameAudio.localVoice()&&window.SpeechSynthesisUtterance)
  if(available!==!!button)el.innerHTML=deviceButton(preview)
  else if(button)button.disabled=muted
 })
 if(!muted&&panel.querySelector('#voiceStatus')?.dataset?.voiceState==='muted')voiceHint()
}
// A browser can populate its local voices after the panel has opened.
try{window.speechSynthesis?.addEventListener?.('voiceschanged',()=>{if(root.open)syncVoiceControls()})}catch{}
function deviceButton(preview=false){
 if(!GameAudio.localVoice()||!window.SpeechSynthesisUtterance)return ''
 return btn(preview?'readDevice:preview':'readDevice:once',preview?'Пример системного голоса':'Прочитать устройством один раз','quiet',!audioOn||s?.mix?.voice===0)
}
function readDeviceOnce(type){
 if(!root.open||!audioOn||!GameAudio.localVoice())return
 const preview=type==='preview'&&['settings','parents'].includes(view.id)
 const line=preview?'Так звучит голос устройства. Он прочитает задание только по вашему запросу.':type==='once'?spokenCondition():''
 if(!line)return
 stopCompanion()
 return GameAudio.speak('welcome',line,'readDevice:'+type,null,false,null,false,true)
}
function voiceDetails(){
 if(!D.adult(s)||!['workshop','kitchen','mini'].includes(view.id))return ''
 const k=voiceKey(),clip=instructionRecording(k)
 const label=clip?'Инструкция Ани и текст задания':'Текст задания'
 return '<details class="voice-text"><summary>'+label+'</summary><p>'+safe(spokenCondition())+'</p><div class="device-choice">'+deviceButton()+'</div></details>'
}
function showVoiceText(){
 const block=panel.querySelector('.voice-text')
 if(!block)return voiceHint('text')
 block.open=true
 block.scrollIntoView?.({block:'nearest'})
}
function updateInstruction(a,text,step,recording){
 if(activity!==a||view.id!=='mini')return
 if(a.voiceStep&&a.voiceStep!==step){stopCompanion();if(GameAudio.reading())GameAudio.stopVoice()}
 a.instruction=text;a.voiceStep=step;a.recording=recording
 const body=panel.querySelector('.voice-text')
 if(!body)return
 const k=voiceKey(),clip=instructionRecording(k),speaker=panel.querySelector('.head .voice-control')
 const contents=body.querySelector('p')
 if(contents&&contents.textContent!==text)contents.textContent=text
 const summary=body.querySelector('summary')
 if(summary)summary.textContent=clip?'Инструкция Ани и текст задания':'Текст задания'
 if(speaker&&!GameAudio.reading()){
  speaker.dataset.act=clip?'speak:'+clip:'showVoiceText'
  speaker.dataset.voiceLabel=clip?'Послушать инструкцию Ани':'Открыть текст задания'
  speaker.setAttribute('aria-label',speaker.dataset.voiceLabel)
  speaker.innerHTML=clip?icon('sound'):img('journal','')
 }
}
function voiceHint(state=''){
 const onCover=!root.open&&!home.hidden
 const status=root.open?panel.querySelector('#voiceStatus'):onCover?$('#coverVoice'):$('#mapVoice')
 const disabled=state==='muted'
 const message={loading:'Готовлю подсказку',device:'Читает устройство',muted:'Голос выключен.',text:'Условие показано на экране.',unavailable:'Голос пока недоступен. Нажмите еще раз.'}
 let text=message[state]||''
 if(onCover&&state==='muted'&&audioOn)text='Голос выключен. Громкость можно изменить в настройках фермы.'
 if(onCover&&state==='unavailable')text='Запись не загрузилась. Нажмите на Аню еще раз. '+AnyaLines[newest()<0?'coverStart':'coverMore']
 if(onCover){
  clearTimeout(coverVoiceTimer)
  if(status)status.scrollTop=0
  if(disabled&&status)coverVoiceTimer=setTimeout(()=>{status.hidden=true},6500)
 }
 if(status){status.hidden=!text;status.textContent=text;if(status.dataset)status.dataset.voiceState=state}
 const area=root.open?panel:onCover?home:mapScreen
 area.querySelectorAll('.silent-cue').forEach(b=>b.classList.remove('silent-cue'))
 const control=root.open?panel.querySelector('.voice-control'):onCover?home.querySelector('.greet'):$('#taskAudio')
 if(control)control.title=text||control.dataset.voiceLabel||'Послушать Аню'
 if(!root.open&&!onCover){
  clearTimeout(mapVoiceTimer)
  if(text&&state!=='loading')mapVoiceTimer=setTimeout(()=>{const el=$('#mapVoice');if(el)el.hidden=true},4500)
 }
 if(!text||disabled||onCover||state!=='unavailable')return

 const kid=newVisit()?draft&&D.young(draft):s&&D.young(s)
 if(!kid)return
 const choice=view.id==='intro'?'.tale-stop.here':view.id==='workshop'&&!view.revealed&&(!view.part&&!view.found||view.part===1&&view.done<3)?'[data-act="labClue"]':
  view.id==='book'?'.tiny-target,.take-step,.book-action:not(:disabled)':'.take-step,.bar .primary:not(:disabled)'
 const target=root.open?panel.querySelector(choice):$('#task')
 target?.classList.add('silent-cue')
}
// A story may interrupt a delayed prompt before its sound reaches the mix.
function rememberCue(target){
 if(root.open&&s&&D.young(s)&&target.startsWith('speak:'))view.heardCue=target+'/'+voiceRevision(target)
}
function countCue(){
 const a=s?.booklet
 if(view.id!=='book'||!a?.n||!['milk','fill'].includes(a.page))return ''
 return (a.page==='milk'?'count':a.p?'cup':'bottle')+(a.n===1?'Next':'Last')
}
function readForKids(k,target='speak:'+k,force=false){
 if(view.id==='book'&&countCue()&&k===bookCard(s).voice)k=countCue()
 const current=view
 if(current.id==='workshop'){
  const waiting=!view.part&&!view.found||view.part===1&&view.done<3
  if(D.adult(s)||waiting&&!view.revealed)
   return GameAudio.speak(k,spokenWorkshop(view),target,null,force,null,D.adult(s))
 }
 if(current.id==='kitchen'&&D.adult(s))
  return GameAudio.speak(k,kitchenPrompt(current),target,null,force,null,true)
 if(current.id==='mini'&&activity?.instruction)
  return GameAudio.speak(k,activity.instruction,target,null,force,null,true)
 if(current.id==='excursion'||current.id==='fieldBook'&&view.band)return spokenTrail(k,target,force)
 if(current.id==='book')panel.querySelector('.puzzle-door')?.classList.remove('invite')
 if(current.id==='styles'&&k==='choosePlay'){
  const cards=panel.querySelectorAll('.mode-pick')
  const cue=i=>Array.from(cards).forEach((el,n)=>el.classList.toggle('introducing',n===i))
  const cancel=GameAudio.reading()===k&&!force
  cue(cancel?-1:0)
  return GameAudio.speak(k,'',target,()=>{
   if(current!==view||!root.open)return
   cue(1)
   GameAudio.speak('pickJunior','',target,()=>cue(-1))
  },force)
 }
 if(current.id==='event'&&D.junior(s)&&s.guide&&s.story?.chosen===null&&k.startsWith('event')){
  return GameAudio.speak(k,'',target,()=>afterStory(()=>{
   if(s.story?.chosen===null)GameAudio.speak('juniorEvent','',target)
  }),force)
 }
 if(current.id==='book'&&s?.booklet?.page==='recipe'&&s.day>=3&&s.day%4===0&&D.narrates(s)){
  return GameAudio.speak(k,'',target,()=>afterStory(()=>{
   if(s.booklet?.page==='recipe')GameAudio.speak('pathShareFood','',target)
  }),force)
 }
 if(current.id==='book'&&!current.gift&&s?.booklet?.page==='star'&&s.day>1&&D.narrates(s)){
  return GameAudio.speak(k,'',target,()=>afterStory(()=>{
   if(s.day%3===0){
    const friend=panel.querySelector('.path-to-book')
    if(friend){
     friend.classList.add('invite')
     return GameAudio.speak(s.day%6===0?'pathExtraPlay':'pathOfDay','',target,()=>friend.classList.remove('invite'))
    }
   }
   const door=panel.querySelector('.puzzle-door')
   if(!door||s.booklet.page!=='star')return
   door.classList.add('invite')
   GameAudio.speak('guessGo','',target,()=>door.classList.remove('invite'))
  }),force)
 }
 if(current.id==='intro'&&current.listen&&current.follow){
  return GameAudio.speak(k,'',target,()=>{
   if(current===view&&root.open&&view.follow&&view.listen)afterStory(()=>{
    if(view.slide<2)introAction('slide',view.slide+1)
    else if(!view.replay)introAction('introDone')
   })
  },force)
 }
 return GameAudio.speak(k,'',target,null,force)
}
function speakAgain(key){
 stopCompanion()
 if(GameAudio.speakingTo('speak:'+key)){
  rememberCue('speak:'+key)
  panel.querySelector('.introducing')?.classList.remove('introducing')
  panel.querySelector('.invite')?.classList.remove('invite')
  return GameAudio.stopVoice()
 }
 if(key==='startMenu'&&!home.hidden&&!root.open)return readForKids(newest()<0?'coverStart':'coverMore','speak:startMenu')
 if(view.id==='riddle'&&key==='soundGame')return playPuzzle(true)
 return readForKids(key)
}
function showPicture(kind,label,cls='kid-pic'){
 return '<span aria-hidden="true" class="'+cls+'">'+(kind in pantryCards?sticker(kind):img(kind,''))+'</span><span>'+label+'</span>'
}
function kidAction(pic,label){
 return D.junior(s)&&s.guide?showPicture(pic,label):label
}
function homeFriend(){
 if(home.hidden||root.open)return
 sound('moo',1)
 const b=$('#helloCow')
 if(!reduced()&&b?.animate){
  const h=document.createElement('i')
  h.innerHTML=icon('heart');b.append(h)
  h.animate([{transform:'translateY(0) scale(.6)',opacity:0},{opacity:1,offset:.25},{transform:'translateY(-76px) scale(1.2) rotate(10deg)',opacity:0}],{duration:1100}).onfinish=()=>h.remove()
 }
 if(audioOn&&!GameAudio.reading())GameAudio.speak(newest()<0?'coverStart':'coverMore','','speak:startMenu')
}

// Optional listening or picture games, reached from the earned sticker.
// The same persisted end page remains available on reload and after leaving.
const clueSounds={stroke:'clueMoo',ride:'beep',wash:'wash'}
function puzzleVoice(v){
 if(!v.done)return v.listen?'soundGame':'shapeGame'
 return v.listen?({stroke:'soundCow',ride:'soundVan',wash:'soundDrop'})[v.correct]:'shapeYes'
}
function openPuzzle(round){
 if(!s?.booklet||s.booklet.page!=='star')return
 const canHear=audioOn&&GameAudio.canPlay(),content=D.littlePuzzle(s,round,canHear)
 show('riddle',{round,canHear,...content},true)
 if((!D.narrates(s)||s.mix?.voice===0)&&content.listen)playPuzzle(false)
}
function revealPuzzle(v){
 if(v!==view||!root.open||v.id!=='riddle'||!v.listen||v.done)return
 GameAudio.stopVoice()
 show('riddle',{...v,listen:false},true)
}
function playPuzzle(say){
 const v=view
 if(v.id!=='riddle'||!v.listen||v.done)return
 const play=()=>{
  if(view!==v||!root.open||document.hidden||!audioOn)return
  const b=panel.querySelector('.listen-toy')
  GameAudio.effect(clueSounds[v.correct],1,()=>revealPuzzle(v))
  if(b&&!reduced())b.animate?.([{scale:1},{scale:1.09},{scale:1},{scale:1.07},{scale:1}],{duration:790})
 }
 if(say&&(s.mix?.voice??90)>0)GameAudio.speak('soundGame','','speak:soundGame',play,true,play)
 else{GameAudio.stopVoice();play()}
}
function puzzleAction(id,k){
 if(!s?.booklet||s.booklet.page!=='star')return
 if(id==='riddle'&&view.id==='book')return openPuzzle(s.booklet.puzzles||0)
 if(view.id!=='riddle')return
 if(id==='nextPuzzle'&&view.done)return openPuzzle(s.booklet.puzzles||0)
 if(id==='finishPuzzle'){
  view={id:'book'}
  return bookTouch('star','star')
 }
 if(id==='hearPuzzle')return playPuzzle(false)
 if(id==='showClue')return revealPuzzle(view)
 if(id!=='solve'||view.done||!view.choices.includes(k))return
 if(k!==view.correct){
  const correct=panel.querySelector('[data-act="solve:'+view.correct+'"]')
  const wrong=panel.querySelector('[data-act="solve:'+k+'"]')
  sound('try')
  wrong?.classList.add('tried')
  if(D.pointsOut(s))correct?.classList.add('pick-this')
  if(view.listen)playPuzzle(false)
  else if(D.narrates(s))autoRead('guessAgain')
  return
 }
 if(!D.solveRiddle(s,view.round,view.canHear,k))return
 persist();sound('chime')
 show('riddle',{...view,done:true},true)
}
function puzzleDoor(){
 return btn('riddle',icon('star')+'<span>Угадайка</span>','puzzle-door',false,'Поиграть в угадайку')
}
function riddlePage(v){
 const key=puzzleVoice(v)
 const slot=v.done?'<div class="riddle-win">'+sticker(v.correct)+icon('check')+'</div>':
  v.listen?btn('hearPuzzle',icon('sound'),'listen-toy',false,'Слушать еще раз')+
   btn('showClue','<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="white" stroke="currentColor" stroke-width="2.7" d="M2 16Q16 -4 30 16Q16 36 2 16Z"/><circle cx="16" cy="16" r="6" fill="currentColor"/><circle cx="18" cy="14" r="2" fill="white"/></svg>','peek-toy',false,'Показать картинку вместо звука'):
   '<div class="match-toy">'+sticker(v.correct)+'</div>'
 const row=v.done?btn('nextPuzzle',icon('star')+' Еще раз','primary',false,'Еще одна загадка'):
  v.choices.map(item=>btn('solve:'+item,sticker(item),'play-object',false,pantryCards[item][1])).join('')
 return bookHead(v.done?'Получилось!':'Угадайка',key,v.listen?'По звуку':'По картинке','returnBook')+
  '<div class="content puzzle-page"><div class="clue-stage">'+slot+'</div>'+
   '<div class="tale-text">'+friendPortrait()+'<p role="status">'+AnyaLines[key]+'</p></div>'+
   '<div class="toy-box">'+row+'</div></div>'+
  '<div class="bar">'+btn('returnBook',showPicture('stroke','К наклейке'))+
  btn('finishPuzzle',showPicture('star','Дальше'),'quiet',false,'Играть дальше')+'</div>'
}

// A single hint is tied to the current page. A child can get it immediately
// from the portrait or keep playing without waiting for the end of a line.
function bookHint(){
 const {page,key}=bookCard(s)
 if(!D.pointsOut(s))return
 const answer=panel.querySelector('.toy-box button[data-act="touch:'+page+':'+key+'"]')
 if(answer)answer.classList.add('pick-this','help-now')
 else panel.querySelectorAll('.fruit-choice').forEach(b=>b.classList.add('choose-one'))
}
function helpBook(){
 stopCompanion()
 bookHint()
 const k=bookCard(s).voice
 if(audioOn)readForKids(k,'speak:'+k,true)
}
function bookRetry(id){
 const {page,voice}=bookCard(s)
 const tile=Array.from(panel.querySelectorAll('.toy-box button')).find(b=>b.dataset.act==='touch:'+page+':'+id)
 if(!tile)return
 sound('try')
 tile.classList.add('tried')
 bookHint()
 if(!GameAudio.reading()&&D.narrates(s)){
  const before=view
  GameAudio.speak('tinyWrong','','speak:'+voice,()=>{
   if(before===view&&root.open&&s.booklet.page===page&&!document.hidden)autoRead(voice)
  })
 }
}
function countToThree(page,id){
 if(!['milk','fill'].includes(page))return
 const a=s.booklet
 const filled=panel.querySelectorAll('.toy-box .play-object')[+id.slice(-1)]
 filled?.classList.add('just-filled')
 if(!D.narrates(s)||!audioOn||s.day>1||a.n!==1)return
 const k=countCue()
 afterStory(()=>readForKids(k,'speak:'+bookCard(s).voice),4000)
}
function fruitFor(p){return ({1:'strawberry',10:'peach',11:'cherry'})[p]}
// A transparent vessel, its fill and its lid are independent. The number in
// the illustration always comes from the three touch bits, including reloads.
function tinyVessel(p,n,done){
 const label=p?fruitFor(p):'bottle'
 const c=['#208b42','#e15065'][+!!p]
 const milk=({1:'#ffb9c4',10:'#ffd088',11:'#ec98aa'})[p]||'#fffef0'
 const outline=p?'M14 24 Q50 30 86 24 L78 83 Q76 94 50 94 Q24 94 22 83 Z':'M36 13 V24 C36 34 24 34 24 50 V82 Q24 93 39 93 H61 Q76 93 76 82 V50 C76 34 64 34 64 24 V13Z'
 const id='vessel-'+n
 return '<span class="jar" aria-hidden="true">'+
  '<svg viewBox="0 0 100 100" fill="none"><defs><clipPath id="'+id+'"><path d="'+outline+'"/></clipPath>'+
  '<linearGradient id="'+id+'-light"><stop stop-color="#608893" stop-opacity=".58"/><stop offset=".2" stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".83" stop-color="#5b838c" stop-opacity=".19"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>'+
  '<ellipse cx="50" cy="92" rx="31" ry="5" fill="#6f462d" opacity=".22"/>'+
  '<path d="'+outline+'" fill="#c9edfa" fill-opacity=".6"/>'+
  (done?'<g clip-path="url(#'+id+')"><path d="M10 30 Q30 25 50 30 T92 30 V96 H10Z" fill="'+milk+'" class="jar-liquid"/></g>':'')+
  '<path d="'+outline+'" fill="url(#'+id+'-light)" stroke="#59818c" stroke-width="2"/>'+
  (done?'<rect x="'+(p?9:31)+'" y="'+(p?15:5)+'" width="'+(p?82:38)+'" height="12" rx="4" fill="'+(p?milk:c)+'" stroke="'+(p?'#9a4e44':'#236124')+'" stroke-width="2"/>'+
  '<path d="'+(p?'M15 19H73':'M35 9H55')+'" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".74"/>':
  '<ellipse cx="50" cy="'+(p?24:13)+'" rx="'+(p?36:15)+'" ry="'+(p?6:4)+'" fill="#99c4d7" stroke="#578490" stroke-width="2"/>')+
  (p?'':'<path d="M25 51Q50 55 75 51 V73 Q50 77 25 73Z" fill="#79b63a"/><path d="M50 55Q35 71 50 71 Q65 71 50 55Z" fill="#fff"/>')+
  '<path d="'+(p?'M23 35L27 64':'M38 33Q31 38 31 46')+'" stroke="white" opacity=".89" stroke-width="4" stroke-linecap="round"/></svg>'+
  (p?sticker(label):'')+'</span>'
}
function tinyFreight(p,prefix='pack'){
 if(!p)return sticker('pack')
 return '<span class="fruit-crate" aria-hidden="true">'+[0,1,2].map(i=>tinyVessel(p,prefix+i,true)).join('')+
  '<i>'+sticker(fruitFor(p))+'</i></span>'
}
function soapBubbles(){
 return '<span aria-hidden="true" class="soap-bubbles">'+Array.from({length:8},(_,i)=>'<i style="--j:'+i+'"></i>').join('')+'</span>'
}

function cleanHands(){
 return `<div class="wash-station" aria-hidden="true"><svg viewBox="0 0 360 168" fill="none" role="presentation">
  <defs>
   <linearGradient id="tiles" x2="0" y2="1"><stop stop-color="#66bebe"/><stop offset="1" stop-color="#a7ded2"/></linearGradient>
   <linearGradient id="skin"><stop stop-color="#df8353"/><stop offset=".22" stop-color="#ffb579"/><stop offset=".85" stop-color="#ffd598"/><stop offset="1" stop-color="#ffba78"/></linearGradient>
   <linearGradient id="metal"><stop stop-color="#517991"/><stop offset=".4" stop-color="#faf9e8"/><stop offset=".75" stop-color="#b5d4dc"/><stop offset="1" stop-color="#50778a"/></linearGradient>
   <linearGradient id="basin" x2="0" y2="1"><stop stop-color="#5799b1"/><stop offset=".8" stop-color="#d5f6eb"/><stop offset="1" stop-color="#faffff"/></linearGradient>
   <pattern id="tile" width="45" height="40" patternUnits="userSpaceOnUse"><rect width="45" height="40" fill="url(#tiles)"/><rect x="1" y="1" width="43" height="38" rx="5" stroke="#e7f8f0" stroke-width="2"/><path d="M6 13V8Q6 5 9 5H27" stroke="white" opacity=".46" stroke-width="3"/></pattern>
  </defs>
  <rect width="360" height="168" fill="url(#tile)"/>
  <path d="M0 76H360V168H0Z" fill="#e3b87e"/>
  <path d="M0 77H360M0 100H360M0 125H360" stroke="#b08155" stroke-width="2"/>
  <ellipse cx="180" cy="127" rx="135" ry="46" fill="#5c431e" opacity=".26"/>
  <ellipse cx="180" cy="124" rx="135" ry="46" fill="#dcf5ea" stroke="#86b5af" stroke-width="4"/>
  <ellipse cx="180" cy="119" rx="119" ry="34" fill="url(#basin)" stroke="#fcfffd" stroke-width="7"/>
  <g stroke="#48738c" stroke-linejoin="round" stroke-width="2">
   <ellipse cx="120" cy="85" rx="21" ry="6" fill="url(#metal)"/>
   <path d="M108 85V45C108 0 191 0 191 45V53H168V45C168 27 132 27 132 45V85Q120 88 108 85Z" fill="url(#metal)"/>
   <path d="M117 46Q121 18 157 23" stroke="white" stroke-linecap="round" stroke-width="5"/>
   <rect x="165" y="46" width="29" height="10" rx="4" fill="url(#metal)"/>
   <path d="M98 79H78V67H86V51H94V67H98Z" fill="url(#metal)"/>
   <rect x="72" y="47" width="36" height="10" rx="4" fill="#438ed6"/>
  </g>
  <g stroke-width="2" stroke-linejoin="round">
   <path d="M280 49V30H304" stroke="#497e80" stroke-width="6" stroke-linecap="round"/>
   <rect x="269" y="40" width="22" height="9" rx="4" fill="white" stroke="#549a9a"/>
   <rect x="262" y="48" width="36" height="37" rx="10" fill="#ffe181" stroke="#b07b45"/>
   <path d="M280 55Q262 76 280 76Q298 76 280 55Z" fill="#e6894d"/>
   <path d="M267 65V59Q267 54 272 54" stroke="#fff8ca" stroke-width="4" stroke-linecap="round"/>
  </g>
  <path d="M170 56H189L193 120H167Z" fill="#57cdf6" opacity=".88"/>
  <path class="wash-stream" d="M175 57L172 115M184 60L185 117" stroke="#c8f4ff" stroke-width="4" stroke-linecap="round"/>
  <g stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2">
   <g class="rub-one" stroke="#ab613d">
    <path d="M25 166L127 103Q132 87 146 82L162 73Q170 72 169 80L158 90L194 70C203 66 208 75 203 80L210 78C218 76 221 86 215 90L211 93Q224 91 219 102L211 108Q220 111 211 119L178 141Q166 148 148 144L95 194Z" fill="url(#skin)"/>
    <path d="M202 81L176 97M211 93L183 109M211 108L190 119" stroke="#df9256"/>
    <path d="M-10 165L77 123Q102 129 116 179L-10 193Z" fill="#52aa72" stroke="#226d54"/>
    <path d="M65 130Q90 144 97 172" stroke="#acf093" stroke-width="9"/>
   </g>
   <g class="rub-two" stroke="#b46a42">
    <path d="M328 180L230 105Q226 92 219 88L196 75Q185 69 185 80L200 95L164 74C155 70 150 79 156 84L146 81C138 78 135 88 141 92L146 95C136 94 133 104 141 108L154 116C145 116 145 125 151 128L184 146Q196 153 213 148L265 182Z" fill="url(#skin)"/>
    <path d="M156 84L188 102M146 95L181 115M154 116L175 129" stroke="#df9256"/>
    <path d="M356 178L284 127Q255 132 247 175L261 187Z" fill="#58b97c" stroke="#226d54"/>
    <path d="M294 135Q270 146 267 171" stroke="#acf093" stroke-width="9"/>
   </g>
  </g>
  <g fill="#f2fffe" stroke="#9bddea" stroke-width="2" opacity=".93">
   <circle cx="172" cy="87" r="10"/><circle cx="159" cy="93" r="7"/><circle cx="187" cy="83" r="9"/>
   <circle cx="182" cy="101" r="7"/><circle cx="194" cy="91" r="5"/><circle cx="164" cy="105" r="4"/>
  </g>
 </svg>`+soapBubbles()+'</div>'
}

function juniorShop(breed,coat,name){
 const selected=D.purchaseInfo(s,breed)
 const space=s.cows.length<D.beds(s)
 const cards=D.breeds.map((b,i)=>{
  const {price,why}=D.purchaseInfo(s,i)
  return btn('selectCow:'+i,pictureCow(makePortrait(i,coat),breed===i?'happy':'idle')+
   '<b>'+b.name+'</b><small>'+rub(price)+'</small>'+
   (why?icon('lock'):breed===i?icon('check'):''),
   'fair-cow'+(why?' locked':'')+(breed===i?' selected':''),false,
   safe(b.name+' · '+rub(price)+(why?' · '+why:'')))
 }).join('')
 const r=D.breeds[breed],left=s.cash-selected.price,food=D.feedNeed(s)+r.feed
 return sheet('Ярмарка буренок','cow',
  '<div class="fair-list">'+cards+'</div>'+
  small(breedAdvice(breed)+' Больше всего любит '+treatCase(D.purchaseInfo(s,breed).favorite)+'.')+(selected.why?whyNote(selected.why):row('<b>'+r.name+'</b>','<b>Останется '+rub(left)+'</b>'))+
  metrics(['Молоко',r.yieldL+' л'],['Жирность',num(r.fat)+'%'],['Корм',r.feed+' кг'])+
  (!selected.why?small('На все стадо нужно '+food+' кг корма. В запасе '+num(s.feed)+' кг.'):'')+
  nicknameInput(name)+row(btn('coat','Другой окрас'),link('fullDetails','Сравнить породы')),
  btn('close','К карте')+(space?mainBtn('purchase',icon('heart')+' Купить · '+rub(selected.price),!!selected.why):
   D.barnFull(s)?mainBtn('farm',showPicture('shed','К стаду')):mainBtn('build:barn',showPicture('shed','Расширить'))),
  'В кассе '+rub(s.cash))
}

function friendPortrait(){
 const image=img('guide','')
 return (newVisit()?view.id==='styles'||D.young(draft):D.young(s))&&audioOn?
  btn('askAnya',image,'ask-anya',false,'Аня, повтори!'):image
}
function askAnya(){
 if(!root.open||!audioOn)return
 const key=panel.querySelector('.head .voice-control')?.dataset.act?.split(':')[1]
 if(!key)return
 stopCompanion()
 if(view.id==='riddle'&&key==='soundGame')return playPuzzle(true)
 readForKids(key,'speak:'+key,true)
}

// Moving the price slider keeps focus on it and never submits a sale.
function syncMarketHint(quote,button){
 const step=pageCue()
 let offer=panel.querySelector('[data-act="spotBid"]')
 const show=step?.voice==='juniorPrice'
 if(show&&!offer){
  button.insertAdjacentHTML('beforebegin',btn('spotBid',icon('down')+' Найти цену'))
  offer=panel.querySelector('[data-act="spotBid"]')
 }
 if(offer)offer.hidden=!show
 const b=panel.querySelector('.head .voice-control')
 const key=step?.voice||'weekSpot'
 if(b&&b.dataset.act!=='speak:'+key){
  GameAudio.stopVoice()
  b.dataset.act='speak:'+key
 }
 if(D.pointsOut(s)){
  button.classList.toggle('take-step',!quote.why)
  offer?.classList.toggle('take-step',show)
 }
}

function onCounter(p){
 return '<div class="tale-frame delivery-counter" style="'+MiniScenes.backdrop('shop')+'">'+
  img('guide','shop-friend')+'<span class="counter-top"></span>'+
  '<div class="counter-pack">'+tinyFreight(p,'shop')+'</div>'+
  '<div class="counter-cup">'+tinyVessel(p,'last',true)+'</div>'+
  '<i></i><i></i><i></i><i></i></div>'
}

// Match each pictured action with the same operation written in the notebook.
// The position is shuffled by foodDeck; prompts refer to an object, never a slot.
const labActions=[
 ['labMilk','labHeat','labPack'],['labMilk','labCulture','labBerry'],
 ['labMilk','labCulture','labGlass'],['labCurd','labSpoon','labLayer'],
 ['labMilk','labCream','labCheck'],['labMilk','labCulture','labCool'],
 ['labCream','labCulture','labCool'],['labCulture','labWhey','labPack'],
 ['labWarm','labCool','labCulture'],['labWhey','labDrink','labCheck'],
 ['labMilk','labCulture','labPeach'],['labCurd','labSpoon','labCherry'],
 ['labSpoon','labShape','labChocolate']
]
function labSymbol(key){
 const i={labMilk:9,labBerry:2,labPeach:3,labCherry:7,labCream:0,labCurd:4,labSpoon:6,labLayer:2,labDrink:3,labShape:5}[key]
 if(i!==undefined)return ingredient(i)
 if(key==='labGlass'||key==='labPack')return sticker('pack')
 const drawing={
  labWarm:'<path d="M26 40V13a6 6 0 1 1 12 0v27a11 11 0 1 1-12 0Z" fill="#fff6e8" stroke="#506d79" stroke-width="3"/><circle cx="32" cy="48" r="7" fill="#e45235"/><path d="M32 48V21" stroke="#e45235" stroke-width="5" stroke-linecap="round"/><path d="M42 13h9m-9 8h6m-6 8h9" stroke-width="3" stroke="#46545c"/>',
  labCheck:'<path d="m39 39 16 16" stroke="#825439" stroke-width="11" stroke-linecap="round"/><circle cx="26" cy="26" r="19" stroke="#395e68" stroke-width="6" fill="#96e3f7"/><path d="M15 25q1-9 10-10" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>',
  labCulture:[ [35,16,11],[18,41,13],[46,43,9] ].map(([cx,cy,r])=>'<g><circle cx="'+cx+'" cy="'+cy+'" r="'+r+'" fill="#ace8fa" stroke="#3b8fb8" stroke-width="2.5"/><circle cx="'+(cx-3)+'" cy="'+(cy-3)+'" r="4" fill="white"/></g>').join(''),
  labWhey:'<path d="M32 5C25 19 13 30 13 40a19 19 0 1 0 38 0C51 30 39 18 32 5Z" fill="#ffdc44" stroke="#cc852a" stroke-width="3"/><path d="M22 41q-1-5 5-12" stroke="white" stroke-width="5" stroke-linecap="round" fill="none"/>',
  labChocolate:'<g transform="rotate(18 32 32)"><rect x="11" y="4" width="42" height="57" rx="5" fill="#63311e"/>'+Array.from({length:6},(_,n)=>'<g transform="translate('+(14+n%2*19)+' '+(7+Math.floor(n/2)*17)+')"><rect width="17" height="15" rx="3" fill="#a35a31"/><path d="M3 10V3h11" fill="none" stroke="#cd8957" stroke-linecap="round" stroke-width="2"/></g>').join('')+'</g>'
 }
 if(key==='labCool')return icon('snow')
 return '<svg viewBox="0 0 64 64" class="'+key+'" aria-hidden="true">'+drawing[key==='labHeat'?'labWarm':key]+'</svg>'
}
function labCompare(proto,z){
 const {aim,samples}=proto
 const [a,b]=samples.map(x=>x[aim]),value=z[aim]
 // Two lengths are a ranking for the listening task. The badges and
 // comparison table carry the actual values and the exact difference.
 const width=a===b?68:value===Math.max(a,b)?98:45
 const caption={quality:'Качество · '+value+' / 100',life:'Срок · '+days(value),cost:'Расход · '+rub(value)}
 return '<div class="taste-scale"><b>'+caption[aim]+'</b><i><i style="width:'+width+'%"></i></i></div>'
}
function workshopCue(v,cue){
 const {p,part,track:k,found,done,curd,sample}=v
 if(!v.revealed&&(!part&&!found||part===1&&done<3)){
  const start=part===0?'.food-options':'.recipe-deck'
  return cue(v.hint?'guessAgain':!part?'pathHint':done?'pathFindNext':'stage',v.hint?'.recipe-hint':start)
 }
 if(part===0)return found?cue('labNext'):cue(curd?'curd':'food'+p,'[data-act="labPick:0"]')
 if(part===1)return done===3?cue('labNext'):cue(labActions[curd?12:p][done],'[data-act="labStep:'+done+'"]')
 if(curd)return cue('juniorBack')
 if(part===2)return cue('labNext')
 const recipe=sampleProblem(v)
 if(part===3){
  if(sample===-1)return cue(recipe.expected===-1?'labTie':({cost:'labPrice',life:'labLife',quality:'labQuality'})[recipe.aim],'.samples')
  return cue('labNext')
 }
 return cue(recipe.a.why?'labNeed':'labFund')
}

const stepNames={labMilk:'Молоко',labHeat:'Нагрев',labWarm:'Нагрев',labPack:'Упаковать',labGlass:'Розлив',labBerry:'Клубника',
 labPeach:'Персик',labCherry:'Вишня',labSpoon:'Смешать',labCulture:'Закваска',labCream:'Сливки',labCool:'Охладить',labCheck:'Проверка',
 labCurd:'Творог',labWhey:'Сыворотка',labLayer:'Ягоды',labDrink:'Сок',labShape:'Форма',labChocolate:'Глазурь'}
function pictureRecipe(id,done,sequence,response){
 const signs=labActions[id]
 const icons=i=>'<span class="prep-art" aria-hidden="true">'+labSymbol(signs[i])+'</span>'
 const steps=sequence.map((label,i)=>'<span class="'+(i<done?'picked':i===done?'now':'')+'">'+
  (i<done?icons(i)+stepNames[signs[i]]:'<b>'+(i+1)+'</b>')+'</span>').join(icon('next'))
 const deck=foodDeck(sequence,1).map(({x,i})=>i<done?'':btn('labStep:'+i,icons(i)+stepNames[signs[i]],'food-card',false,x)).join('')
 return '<div class="recipe-pictures"><div class="recipe-slots">'+steps+'</div>'+
  (done===3?'<div class="lab-success">'+ingredient(foodLibrary.notes[id][0])+'<strong>Готово!</strong></div>'+tip(id===12?'Под глазурью осталась творожная начинка.':'Вспомни, с чего начинали. Теперь заглянем в цех.'):
   '<h3>'+['С чего начнем?','А что дальше?','Что осталось сделать?'][done]+'</h3><div class="recipe-deck">'+deck+'</div>')+response+'</div>'
}

function wishVoice(state,arrived=false){
 const asked=D.littleWish(state),{p}=state.booklet
 if(!arrived)return asked===null?'tinyShelf':({0:'askBottle',1:'askBerry',10:'askPeach',11:'askCherry'})[asked]
 if(state.day===1)return 'tinyStar'
 if(state.day===littleCards.length)return 'allCards'
 if(asked===p)return ({0:'loveBottle',1:'loveBerry',10:'prizePeach',11:'loveCherry'})[p]
 return ({1:'fruitDay',10:'peachDay',11:'cherryDay'})[p]||(state.day>=3?'milkAgain':'tinyThanks')
}
function littleRequest(p){
 const pic=p===0?'bottle':fruitFor(p)
 return '<div class="tale-frame shop-wish" style="'+MiniScenes.backdrop('shop')+'">'+
  btn('touch:recipe:'+p,pathPortrait(D.pathToday(s)),'friend-asks',false,'Выбрать вкус для друга')+
  btn('touch:recipe:'+p,sticker(pic),'ask-bubble',false,'Приготовить для магазина · '+safe(pr(p).name))+
  '<i></i><i></i><i></i></div>'
}

// In the second week, a visit to a contest or a construction project
// is a choice. Point at a safe exit, never a bid, fee or a new contract.
function optionalTrip(){
 if(!s||!D.junior(s)||!s.guide||historyStack.length||s.day<2)return false
 return ['showcase','village','cup','cupPlan','tasting','weekResult','showWinner','neighborsPage'].includes(view.id)
}
function closeSign(){
 return optionalTrip()?btn('close',sticker('shed'),'plain guide-exit',false,'Вернуться на ферму'):btn('close',icon('close'),'plain',false,'Закрыть')
}
