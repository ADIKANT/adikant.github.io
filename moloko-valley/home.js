// Cover, farm selection and first visit.
const vault=FarmStore.create(window,demo,message=>{
 storeWarning=message
 if(changingFarm&&['changeMode','restore'].includes(view.id))view.saveProblem=message
 else toast(message,'journal',true)
},i=>updateSaveIndicator(i))
const versionLabel='Версия 3.11.1'
let lastOpened=-1
let audioOn=true,ambienceOn=true,coverOverride=null
const newest=()=>vault.records[lastOpened]?.state?lastOpened:vault.records.map((v,i)=>[i,v?.at||0]).filter(([i])=>vault.records[i]?.state).sort((a,b)=>b[1]-a[1])[0]?.[0]??-1
function cover(){
 const last=newest(),farm=vault.records[last]?.state
 if(!s)GameAudio.setMenuMix(farm?.mix)
 if(!s&&farm&&!farm.booklet&&!window.navigator?.connection?.saveData)Terrain.warm(farm)
 const greeting=audioOn?btn('speak:startMenu',img('guide','friend')+'<i>'+icon('sound')+'</i>','glass greet',false,'Послушать Аню'):''
 $('#coverVoice').hidden=true
 $('#coverTools').innerHTML=greeting+btn('audio',icon(audioOn?'sound':'muted'),'glass',false,audioOn?'Выключить звук':'Включить звук')+btn('about',icon('info'),'glass',false,'Об игре')
 $('#startButtons').innerHTML=(farm?btn('enter:'+last,icon('play')+'<span class="resume-label">Продолжить'+small('<span>'+safe(farm.name)+'</span>, день '+farm.day)+'</span>','sun-btn',false,'Продолжить. '+safe(farm.name)+', день '+farm.day):'')+
 btn('newgame',icon(farm?'plus':'play')+'Новая ферма',farm?'cream-btn':'sun-btn')+
 btn('slots',icon('save')+'Мои хозяйства'+(storeWarning?'<strong class="storage-alert" aria-label="Есть сообщение о сохранении">!</strong>':''),farm?'under-btn':'cream-btn')
 $('#coverInfo').innerHTML=btn('about','Об игре','info-foot')+(demo?'<span>Демоверсия</span>':'')
}
let breeze=0
function butterflies(){
 cancelAnimationFrame(breeze)
 const cv=$('#flights'),g=cv.getContext('2d')
 let last=0
 function fly(ms){
  if(home.hidden)return
  if(!mediaMotion.matches)breeze=requestAnimationFrame(fly)
  if(document.hidden||root.open||ms-last<35)return
  last=ms
  const k=Math.min(1.8,devicePixelRatio||1),w=cv.clientWidth,h=cv.clientHeight
  if(cv.width!==Math.round(w*k)||cv.height!==Math.round(h*k)){cv.width=Math.round(w*k);cv.height=Math.round(h*k)}
  g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,w,h)
  const t=ms*.001
  for(let i=0;i<54;i++){
   const x=((w+120)*(i*.758%1)+t*(9+i%8))%(w+120)-60
   const y=h*(.54+(i*.651%1)*.5)+Math.sin(t*.79+i*8.2)*24
   const a=.44+.42*Math.sin(t*1.2+i*21)
   g.fillStyle='rgba(255,250,169,'+a+')';g.beginPath();g.arc(x,y,(i%3+1)*.75,0,7);g.fill()
  }
  for(let i=0;i<4;i++){
   const x=w*[.08,.49,.89,.27][i]+Math.cos(t*.58+i*9.5)*53+Math.sin(t*.97)*12
   const y=h*[.68,.61,.79,.84][i]+Math.cos(t*1.08+i*4)*21+Math.sin(t*2.9+i)*6
   g.save();g.translate(x,y);g.rotate(Math.cos(t*.69+i*7)*.7)
   for(const d of [-1,1]){
    const a=1+Math.abs(Math.sin(11*t+i))*5
    g.fillStyle=['#ffd655','#fffdd8','#fda33a','#fbffca'][i]
    g.beginPath();g.ellipse(a*d,0,a,8,.67*d,0,6.29);g.fill();g.strokeStyle='#7131076b';g.lineWidth=.8;g.stroke()
   }
   g.restore()
  }
  for(let i=0;i<5;i++){
   const x=((t*18+w*.47+i*19)%(w+140))-70,y=h*.18+Math.sin(t*.44+i)*6+i*3
   const a=Math.sin(t*4.2+i)*4
   g.beginPath();g.moveTo(x-6,y-a);g.quadraticCurveTo(x-2,y-a,x,y+1);g.quadraticCurveTo(x+2,y-a,x+6,y-a)
   g.strokeStyle='#39657596';g.lineWidth=1.45;g.stroke()
  }
 }
 breeze=requestAnimationFrame(fly)
}
function about(){
 return sheet('Молочная долина','cow',
  strip('pasture')+'<h2>От первой коровы до своего завода</h2><p>Ухаживайте за стадом, создавайте новые вкусы и везите свежие продукты в магазины. У каждого покупателя свои привычки, а у каждой коровы свой характер.</p>'+
  tip('Я Аня, ваша соседка. Помогу обустроить ферму и выполнить первый заказ.')+
  btn('replayIntro',icon('play')+' Путь молока')+small('Неофициальная игра по мотивам брендов "Логики молока". Персонажи, цены, поставщики и условия договоров вымышлены. Хозяйства хранятся в этом браузере. '+versionLabel+'.'),
  btn('river','Испытание "Ливень"')+mainBtn('close','Понятно'))
}
function slots({replaceMode}){
 const mode=replaceMode||''
 return sheet(mode?'Выберите место':'Мои хозяйства','journal', (storeWarning?note(safe(storeWarning),'warn'):'')+(vault.fallback?note('Браузер не открыл основное хранилище. В этом сеансе видны только запасные копии. Можно обновить страницу или скачать файл.','warn'):'')+
 vault.records.map((item,i)=>{
  const v=currentSlot===i&&s&&vault.status(i).reason!=='invalid'?s:item?.state
  if(item?.diverged)return branchList(i)
  if(item?.broken)return card(note('Хозяйство № '+(i+1)+' не удалось прочитать. Исходные данные защищены от замены.','warn'),vault.damaged[i]?btn('salvage:'+i,'Скачать исходные данные'):'')
  if(!v)return line('shed','Здесь будет ваша ферма','Хозяйство '+(i+1),mode==='import'?'restore:'+i:'newgame:'+i,flag(mode==='import'?'Выбрать':'Создать'))
  const desc=(vault.status(i).dirty&&vault.blocked(i)?'Только в памяти вкладки, ':'')+playName(v)+', день '+v.day+', '+(v.booklet?plural(D.sum(v.booklet.delivered,n=>n),'доставка','доставки','доставок'):plural(v.cows.length,'корова','коровы','коров')+', '+rub(v.cash))
  return card(`<div class="slot">${pictureCow({...v.cows[0],id:-1})}<div class="flex">${small('Хозяйство '+(i+1)+(i===currentSlot?', Открыто':''))}<h2>${safe(v.name)}</h2>${small(desc)}</div></div>`,
   !mode?recoveryTools(i)+(v.booklet?'':details('Где остановились',small(sessionSummary(v)))):'',
   !mode&&item.returnPoint?group(link('returnPoint:'+i,'До смены режима, день '+item.returnPoint.day),link('checkpoint:'+i+':returnPoint','Скачать до смены режима')):'',
   !mode?branchList(i):'',
   mode?btn(mode==='import'?'restore:'+i:'newgame:'+i,'Заменить это хозяйство','',vault.blocked(i)):group(mainBtn('enter:'+i,i===currentSlot?'К игре':'Продолжить'),btn('download:'+i,icon('save'),'plain',vault.status(i).reason==='invalid','Скачать ферму № '+(i+1)+' без резервов')),
   !mode&&vault.originals[i]?row(link('original:'+i,'До обновления, день '+vault.originals[i].day),link('oldfile:'+i,'Скачать копию')):'',
   !mode&&vault.damaged[i]?link('salvage:'+i,'Скачать данные до восстановления'):'',
   !mode?row(vault.status(i).reason==='invalid'?'':link('textFarm:'+i,'Текст копии'),link('newgame:'+i,'Начать заново')):'',!mode&&item.backup?group(link('backup:'+i,'Вернуть день '+item.backup.day),link('checkpoint:'+i+':backup','Скачать резерв за день '+item.backup.day)):'')
 }).join('')+(!mode?btn('textFarm','Вставить текст сохранения')+line('trophy','Испытание "Реванш"','Вернуть "Черемуху" на пьедестал','cherry',flag('День 22','yellow'))+line('truck','Испытание "Ливень"','Попробовать развитую ферму','river',flag('День '+RiverFarm().day)):'')+small((vault.failed?'Скачивайте копию перед выходом. ':demo?'Демоверсия сохраняется только в этой вкладке. ':'Прогресс сохраняется после каждого действия. ')+'Файл и текст переносят текущую ферму без резервов и истории повторов. Резерв и точку до смены режима можно скачать отдельно.'),
 mode?btn('back','Отмена'):btn('import',icon('save')+'Загрузить файл')+(s&&vault.status(currentSlot).reason!=='invalid'?btn('download:'+currentSlot,'Скачать ферму без резервов'):''))
}
function confirmSlot({slot}){
 const old=vault.records[slot]
 return sheet('Заменить хозяйство?','journal',note((old?.broken?'В этом месте находится поврежденная копия.':farmLabel(old.state)+'. После выбора новой фермы эта перейдет в резерв. Предыдущий резерв будет заменен.')+' До подтверждения все останется как есть.','warn')+
  (old?.state?link('download:'+slot,'Скачать текущую ферму'):''),btn('back','Отмена')+mainBtn('setup:'+slot,'Новая ферма'))
}
function startOrConfirm(slot,farm){
 if(!vault.records[slot])return switchSafely(()=>enterFarm(slot,farm,true,true))
 if(!vault.records[slot].state||vault.blocked(slot))return show('slots')
 pendingFarm=farm
 return show('restore',{slot,creating:true})
}
function restore({slot,creating,saveProblem}){
 const a=pendingFarm,b=vault.records[slot]?.state
 return sheet(creating?'Начать новую ферму?':'Восстановить хозяйство','journal',hero('shed','День '+a.day+', '+playName(a),safe(a.name),plural(a.cows.length,'корова','коровы','коров')+', '+rub(a.cash))+
 (vault.blocked(slot)?recoveryTools(slot):saveProblem?note(safe(saveProblem),'warn'):'')+
 (b?note('Место № '+(slot+1)+'. Ферма '+farmLabel(b)+' станет резервной копией. Предыдущий резерв и точка возврата этого места будут заменены.','warn')+link('download:'+slot,'Скачать прежнюю ферму'):note('Сохранение займет место № '+(slot+1)+'. Остальные фермы не изменятся.')),
 btn('back','Отмена')+mainBtn('apply:'+slot,creating?'Заменить и начать':'Восстановить',vault.blocked(slot)))
}
// Keep the previous game, its checkpoint and the file preview alive until
// a replacement has passed validation and the storage transaction commits.
async function replaceFarm(i,farm,creating){
 if(changingFarm||!vault.records[i]?.state||vault.blocked(i))return
 changingFarm=true
 const next=JSON.parse(JSON.stringify(farm))
 try{
  if(creating){next.sound=audioOn;next.ambient=ambienceOn}
  if(coverOverride!==null)next.sound=coverOverride
  await vault.flush()
  if(vault.blocked(i)||view.id!=='restore'||view.slot!==i)return
  if(s&&currentSlot>=0&&(vault.blocked(currentSlot)||!await vault.save(currentSlot,s))){
   view.saveProblem='Сначала сохраните открытую ферму. Проверьте запись в разделе "Мои хозяйства".'
   return
  }
  if(!await vault.save(i,next,true,true))return
  changingFarm=false
  storeWarning=''
  return enterFarm(i,null,false,creating)
 }finally{
  changingFarm=false
  if(view.id==='restore')render(true)
 }
}
function setup(){
 if(!s)Terrain.warm(null,true)
 warmIcons()
 return sheet('Ваш участок','shed','<div class="strip new-plot" style="background-image:url('+asset('land-spring')+'),url('+asset('land-spring-quick')+')"><div class="plot-preview">'+img('shelter-small','')+'</div></div>'+
 fieldInput('farmname','Как назовем ферму?',draft.name)+startChoices()+tip('Добро пожаловать! Я привезла доски и корм. Давайте поставим коровник на два места и выберем первую буренку.')+
 metrics(['На старте','2 400 ₽'],['Сено','80 кг'],['Стройка','В подарок']),mainBtn('firstBarn',draft.play==='junior'?showPicture('shed','Поставить коровник'):'Поставить коровник'),'Шаг 1 из 2')
}
function chooseBreed(b,coat,available,prefix){
 const r=D.breeds[b],c=makePortrait(b,coat)
 return `<div class="cow-window" style="background-image:url('${asset('barn-small')}'),url('${asset('land-spring-quick')}')">${pictureCow(c)}${btn('coat','Сменить окрас','coat')}</div>`+
  '<div class="breed-list">'+available.map(i=>btn(prefix+':'+i,pictureCow(makePortrait(i,coat))+'<b>'+D.breeds[i].name+'</b>','breed '+(i===b?'chosen':''))).join('')+'</div>'+
   '<p class="breed-info">'+breedAdvice(b)+'</p>'+candidateTaste(b,{seed:draft.seed,cows:[],nextCow:1})+metrics(['Удой',r.yieldL+' л'],['Жирность',num(r.fat)+'%'],['Корм',r.feed+' кг'])
}
function firstCow(){
 if(draft.play==='junior')previewArt('stickers')
 return sheet('Кто поселится на ферме?','cow',chooseBreed(draft.breed,draft.coat,[0,1,2],'choose')+
 nicknameInput(draft.cow)+(draft.play==='junior'?details('Моя ферма',fieldInput('farmname','Как назовем ферму?',draft.name),small('Коровник в подарок. Уже есть 80 кг сена и 2 400 ₽.')):''),
 mainBtn('startFarm',draft.play==='junior'?icon('heart')+' Заселить бесплатно':'Заселить бесплатно'),draft.play==='junior'?'Коровник в подарок':'Шаг 2 из 2')
}
// Snapshot the live clock even between the half-hour autosaves. Both
// export paths use the same round-trip check as a file import.
function portableFarm(i,source){
 const farm=source||(i===currentSlot&&s?s:vault.records[i]?.state)
 if(!farm)return null
 try{
  const data=ValleySaves.pack(farm)
  if(new Blob([data]).size>2000000)throw Error('size')
  ValleySaves.read(data)
  return {farm,data}
 }catch{
  toast('Копия не прошла проверку. Откройте "Мои хозяйства" и выберите рабочую запись.','journal',true)
  return null
 }
}
function switchSafely(next){
 if(!s||currentSlot<0)return next()
 const previous=s,index=currentSlot
 if(!vault.blocked(index)&&!vault.status(index).saving&&JSON.stringify(s)===JSON.stringify(vault.records[index]?.state))return next()
 const writing=persist()
 changingFarm=true
 return Promise.resolve(writing).then(async ok=>{
  await vault.flush()
  if(previous!==s||currentSlot!==index)return
  if(ok===false||vault.blocked(index)){
   show('slots',{},true)
   toast('Не удалось сохранить последние изменения. Открытая ферма осталась в этой вкладке.','journal',true)
   return
  }
  changingFarm=false
  return next()
 }).finally(()=>{changingFarm=false})
}
function downloadFarm(i,source='current',override){
 const a=override|| (source==='original'?vault.originals[i]:source==='raw'?vault.damaged[i]:source==='current'&&currentSlot===i&&s?s:vault.records[i]?.state)
 if(!a)return
 const data=source==='raw'?(typeof a==='string'?a:JSON.stringify(a)):portableFarm(i,a)?.data
 if(!data)return
 const url=URL.createObjectURL(new Blob([data],{type:'application/json'}))
 const el=document.createElement('a');el.href=url;el.download='Moloko_'+(i+1)+'_'+source+(a.day?'_day_'+a.day:'')+'.json'
 document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
$('#importFarm').addEventListener('change',async e=>{
 const f=e.target.files?.[0];e.target.value=''
 if(!f)return
 try{
  if(f.size>2000000)throw Error('size')
  pendingFarm=ValleySaves.read(await f.text())
  show('slots',{replaceMode:'import'})
 }catch{toast('Не удалось открыть сохранение. Выберите JSON-файл игры.','journal',true)}
})
function enterFarm(i,initial=null,replace=false,creating=false){
 journey=null;locatedCow=null
 const v=initial||vault.records[i]?.state
 if(!v)return
 closePanel(true)
 resetCues()
 if(s)Valley.suspend?.()
 mapScreen.classList.remove('scenic');lastOpened=currentSlot=i;s=JSON.parse(JSON.stringify(v));draft=pendingFarm=null
 document.body.classList.toggle('story-open',!!s.booklet)
 home.hidden=true;mapScreen.hidden=false;cancelAnimationFrame(breeze)
 const audioChanged=coverOverride!==null
 if(audioChanged){s.sound=coverOverride;coverOverride=null}
 else if(creating){s.sound=audioOn;s.ambient=ambienceOn}
 audioOn=s.sound;ambienceOn=s.ambient
 $('#freight').replaceChildren()
 if(s.booklet){
  mapScreen.hidden=true
  document.body.classList.toggle('reduce',reduced());if(initial||audioChanged)persist(replace);updateSaveIndicator()
  sound('new')
  return s.pathsBook?.run?resumePath():show('book')
 }
 hud();Valley.reset();if(initial||audioChanged)persist(replace);updateSaveIndicator();sound('new');GameAudio.environment()
 if(s.pathsBook?.run)return resumePath()
 if(creating)toast('Ваша ферма "'+s.name+'"!','shed')
 else if(s.migrated&&!s.tips.includes('legacy')){s.tips.push('legacy');show('legacy');persist()}
 else if(s.story?.chosen===null)show('event')
 else if(!initial)toast('С возвращением! '+guideStep().title+'. Сводка в профиле фермы.','shed')
}
function leaveFarm(){
 journey=null
 closePanel(true);resetCues();Valley.suspend?.();mapScreen.hidden=true;home.hidden=false
 audioOn=s.sound;ambienceOn=s.ambient
 document.body.classList.remove('reduce','story-open');s=null;currentSlot=-1;cover();butterflies();GameAudio.environment()
}

function textFarm({slot}){
 const snapshot=Number.isInteger(slot)?portableFarm(slot):null,source=snapshot?.farm
 return sheet(source?'Текст копии':'Перенос фермы','journal',
  (source?line('shed',safe(source.name),'День '+source.day+', '+rub(source.cash))+small('Текст переносит текущую ферму без резервов. На другом устройстве откройте "Мои хозяйства" и выберите "Вставить текст сохранения".'):
   small('Вставьте сюда текст сохранения целиком. После проверки можно будет выбрать место для фермы.'))+
  '<textarea id="farmText" dir="ltr" aria-label="Текст сохранения" maxlength="2000000" autocomplete="off" autocorrect="off" spellcheck="false" '+(source?'readonly':'')+'>'+escapeValue(snapshot?.data||'')+'</textarea>',
  btn('back','Назад')+(source?mainBtn('copyText','Скопировать'):mainBtn('readText','Проверить')))
}
async function copyFarmText(){
 const input=$('#farmText')
 input.focus();input.select()
 try{
  await window.navigator.clipboard.writeText(input.value)
  if(view.id==='textFarm')toast('Текст сохранения скопирован.','journal')
 }catch{if(view.id==='textFarm')toast('Текст выделен. Выберите "Копировать" в меню устройства.','journal')}
}
function readFarmText(){
 try{
  const imported=ValleySaves.read($('#farmText').value.trim())
  pendingFarm=imported
  show('slots',{replaceMode:'import'})
 }catch{toast('Не удалось прочитать копию. Проверьте, что вставили текст целиком.','journal',true)}
}
