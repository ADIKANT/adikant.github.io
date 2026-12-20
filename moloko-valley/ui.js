'use strict'
const D=Dairy,$=q=>document.querySelector(q),root=$('#modal'),panel=$('#panel'),home=$('#welcome'),mapScreen=$('#screen')
const demo=new URLSearchParams(location.search).get('demo')==='1'
const mediaMotion=matchMedia('(prefers-reduced-motion: reduce)')
let s=null,currentSlot=-1,historyStack=[],view={id:''},draft=null,pendingFarm=null,noticeTimer=0,activity=null,storeWarning='',currentResult=null
const fmt=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2})
const num=n=>fmt.format(n===0?0:n)
const rub=n=>num(n)+'\u00a0₽'
const signed=n=>(n>0?'+':'')+rub(n)
const escapeValue=str=>String(str??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
// Old ledgers keep their original wording in storage. Format them only for display.
const readable=str=>String(str??'').replaceAll('\u0451','е').replaceAll('\u0401','Е')
 .replace(/\s*[\u00b7\u2022]\s*/g,', ').replace(/[\u00ab\u00bb\u201c\u201d]/g,'"').replace(/\s*\u2014\s*/g,', ')
const safe=str=>escapeValue(readable(str))
const plural=(n,a='ящик',b='ящика',c='ящиков')=>num(n)+' '+(n%10===1&&n%100!==11?a:n%10>1&&n%10<5&&(n%100<12||n%100>14)?b:c)
// High-DPI thumbnails for the HUD. Large scene paintings use their own file.
const smallIcons=new Set('guide coin milk hay sun star map cow tools market plant truck case mill shed'.split(' '))
function asset(id){
 if(id==='hay')id='dried-grass'
 return window.embedded?.[id]||'assets/'+(smallIcons.has(id)?'icon-':'')+id+'.webp'
}
let iconsWarm=false
function warmIcons(){
 if(iconsWarm||window.embedded||window.navigator?.connection?.saveData)return
 iconsWarm=true
 for(const id of smallIcons){
  const child=new Image()
  child.decoding='async';child.fetchPriority='low';child.src=asset(id)
 }
}
const img=(n,cls='thumb')=>'<img class="'+cls+'" src="'+asset(n)+'" alt="" draggable="false"'+(/^p\d+$/.test(n)?' data-pack="'+n.slice(1)+'"':'')+'>'
// No extra requests. These silhouettes are a last resort for a failed product image.
function sparePack(p){
 const tint=['#237ab8','#c73754','#c92556','#864c9e','#3365ba','#50a148','#3290ae','#3b79a8','#b86c30','#e38219','#ee8042','#a02b66'][p]
 if(!tint)return ''
 const box=[4,9].includes(p),cup=[1,3,6,10,11].includes(p)
 const outline=box?'M17 7H47V14L55 23V68H9V23L17 14Z':
  cup?'M6 20H58L51 59Q51 64 45 64H19Q13 64 13 59Z':
  p===7?'M6 17L12 20H52L58 17V61L52 58H12L6 61Z':
  'M21 9H43V18Q43 21 48 26Q51 29 51 36V60Q51 68 43 68H21Q13 68 13 60V36Q13 29 16 26Q21 21 21 18Z'
 const cap=box?'<path d="M9 23H55L47 14H17ZM17 7H47V14H17Z"/>':
  cup?'<rect x="3" y="14" width="58" height="10" rx="5"/>':
  p===7?'<path d="M6 18L12 20H52L58 18V27H6Z"/>':
  '<rect x="19" y="4" width="26" height="9" rx="3"/>'
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 76" width="64" height="76">'+
  '<ellipse cx="32" cy="68" rx="23" ry="4" fill="#402a0b" opacity=".14"/>'+
  '<defs><clipPath id="b"><path d="'+outline+'"/></clipPath></defs>'+
  '<path fill="#fffef5" stroke="#879c95" stroke-width="2" stroke-linejoin="round" d="'+outline+'"/>'+
  '<g fill="'+tint+'">'+cap+'<g clip-path="url(#b)"><path d="M4 31Q20 24 38 31T60 30V53Q42 59 26 54T4 57Z"/>'+
  '<path fill="#25425c" opacity=".14" d="M42 12H66V69H25Q50 56 42 12Z"/>'+
  '<path fill="white" opacity=".4" d="M14 28H21L23 59H19Z"/></g></g>'+
  '<path fill="white" d="M32 32Q17 51 32 51Q47 51 32 32Z"/><path d="M28 44Q28 47 31 47" fill="none" stroke="'+tint+'" stroke-width="2" stroke-linecap="round"/></svg>'
 return 'data:image/svg+xml,'+encodeURIComponent(svg)
}
document.addEventListener('error',e=>{
 const el=e.target,p=el.dataset?.pack
 if(el.tagName!=='IMG'||p===undefined)return
 delete el.dataset.pack
 const src=sparePack(+p)
 if(src)el.src=src
},true)
const paths={
 shuffle:'<path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c1.7 0 3-1.4 4-3m4-6c1.3-1.8 2.5-3 4-3h3m-3-3 3 3-3 3"/>',
 settings:'<path d="m10 2-.64 2.42-1.78 1.02-2.4-.62-2.1 3.62 1.73 1.76v3.61l-1.73 1.76 2.1 3.62 2.4-.62 1.78 1.02L10 22h4l.65-2.41 1.77-1.02 2.4.62 2.1-3.62-1.73-1.76V10.2l1.73-1.76-2.1-3.62-2.4.62-1.77-1.02L14 2Z"/><circle cx="12" cy="12" r="3.4"/>',
 plus:'<path d="M5 12H19M12 5V19"/>',minus:'<path d="M5 12H19"/>',
 center:'<circle cx="12" cy="12" r="7.45"/><circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
 next:'<path fill="currentColor" stroke-width="1.6" d="M2 5q0-1.4 1.2-.5l8.5 6.7q.8.8 0 1.6l-8.5 6.7q-1.2.9-1.2-.5ZM12.5 5q0-1.4 1.2-.5l8.5 6.7q.8.8 0 1.6l-8.5 6.7q-1.2.9-1.2-.5Z"/>',
 star:'<path d="m12 2 3.1 6.45 7 .99-5.1 4.97 1.2 7L12 18.1l-6.2 3.31 1.2-7L1.9 9.44l7-.99Z"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',check:'<path d="m4 13 5 5L20 6"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>',
 rain:'<path d="M6 16a5 5 0 1 1 1.4-9.8A6 6 0 0 1 19 9a3.5 3.5 0 0 1-.5 7H6Z" fill="#d7ebec"/><path d="m8 19-1 2m5-2-1 2m5-2-1 2" stroke="#468ec5"/>',
 money:'<path d="M3 20h18M5 16V9m7 7V4m7 12v-5"/>',
 back:'<path d="m15 6-6 6 6 6"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7v.4"/>'
}
function icon(name){return '<svg aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">'+paths[name]+'</svg>'}
function btn(action,label,cls='quiet',disabled=false,title='',pressed){
 return '<button type="button" data-act="'+action+'" class="'+cls+'" '+(disabled?'disabled ':'')+(title?'aria-label="'+safe(title)+'"':'')+(typeof pressed==='boolean'?' aria-pressed="'+pressed+'"':'')+'>'+label+'</button>'
}
const mainBtn=(a,t,d=false)=>btn(a,t,'primary',d)
const link=(a,t)=>btn(a,t,'link')
const upToBoxes=n=>'до '+num(n)+' '+(n%10===1&&n%100!==11?'ящика':'ящиков')
const tripCapacity=(n,seats)=>'На сегодня '+plural(n,'рейс','рейса','рейсов')+'. За рейс '+upToBoxes(seats)+'.'
const track=p=>'<div class="track"><i style="width:'+D.clamp(p,0,100)+'%"></i></div>'
const note=(t,cls='')=>'<p class="note '+cls+'">'+t+'</p>'
const flag=(t,c='')=>'<span class="flag '+c+'">'+t+'</span>'
const small=t=>'<small>'+t+'</small>'
const count=(label,v)=>'<div class="pair"><span>'+label+'</span><b>'+v+'</b></div>'
const metrics=(...items)=>'<div class="metrics">'+items.map(([a,b])=>'<div><small>'+a+'</small><b>'+b+'</b></div>').join('')+'</div>'
function line(pic,name,other,action='',right='',extra=''){
 const t=action?'button':'div'
 return '<'+t+' class="line '+(action?'action ':'')+extra+'" '+(action?'data-act="'+action+'"':'')+'>'+(pic?img(pic):'')+'<div class="flex"><b>'+name+'</b>'+(other?small(other):'')+'</div>'+right+'</'+t+'>'
}
function tabs(options,selected){return '<div class="tabs">'+options.map(([a,l])=>btn(a,l,'tab '+(a===selected?'selected':''),false,'',a===selected)).join('')+'</div>'}
const priceText=n=>'<b class="'+(n<0?'neg':'pos')+'">'+signed(n)+'</b>'

Object.assign(paths,{
 play:'<path fill="currentColor" stroke="none" d="M6 4c0-1.5 1.5-2.2 2.8-1.5l12 7.6q2 1.8 0 3.6l-12 7.8C7.5 22.3 6 21.5 6 20Z"/>',
 pause:'<path stroke-width="5" d="M7 5V19M17 5V19"/>',
 music:'<path d="M10 17V5l10-2v12M10 8l10-2"/><ellipse cx="7" cy="17.5" rx="3" ry="2.5" fill="currentColor"/><ellipse cx="17" cy="15.5" rx="3" ry="2.5" fill="currentColor"/>',
 muted:'<path d="M2 9h4l6-5v16l-6-5H2ZM16 10l5 5m-5 0l5-5"/>',
 sound:'<path d="M2 9h4l6-5v16l-6-5H2ZM16 8q5 4 0 8m3-11q7 7 0 14"/>',
 heart:'<path fill="currentColor" stroke="none" d="M12 22C9 19 1 14 1 8C1 1 9 0 12 6C15 0 23 1 23 8C23 14 15 19 12 22Z"/>',
 save:'<path d="M4 3h13l4 4v14H3V3h1M8 3v6h8V3M7 21v-7h10v7"/>',
 home:'<path d="M2 11l10-8 10 8M5 9v12h5v-7h4v7h5V9"/>',
 night:'<path fill="#4974aa" stroke="none" d="M19 17A10 10 0 0 1 7 3a10 10 0 1 0 14 14Z"/><path stroke="#f5980c" d="M16 4v5m-2-2h5"/>',
 snow:'<path stroke="#639aca" d="M12 2v20M3 7l18 10M3 17L21 7M9 4l3 3 3-3M9 20l3-3 3 3"/>',
 cloud:'<path fill="#b4d7ea" stroke="#739eb6" d="M6 19a5 5 0 1 1 1.4-9.8A6 6 0 0 1 19 12a3.5 3.5 0 1 1-.2 7Z"/>',
 down:'<path d="m5 9 7 7 7-7"/>'
})
const card=(...x)=>'<div class="card">'+x.join('')+'</div>'
const row=(a,b='')=>'<div class="row">'+a+b+'</div>'
const tip=t=>'<div class="tip">'+friendPortrait()+'<span>'+t+'</span></div>'
const disclosure=(open,name,...body)=>'<details'+(open?' open':'')+'><summary>'+name+'</summary>'+body.join('')+'</details>'
const details=(name,...body)=>disclosure(false,name,...body)
const group=(...x)=>'<div class="group">'+x.join('')+'</div>'
const hero=(pic,caption,title,body,cls='')=>`<div class="hero ${cls}">${img(pic,'showcase')}<div>${small(caption)}<h2>${title}</h2>${body}</div></div>`
const cameo=i=>`<i class="cameo" style="background-image:url('${asset('villagers')}');background-position:${(i%4)*100/3}% ${i>=4?100:0}%"></i>`
const person=(i,h,t,tail='')=>`<div class="person">${cameo(i)}<div class="flex"><b>${h}</b>${small(t)}</div>${tail}</div>`
const strip=(key,body='')=>`<div class="strip" style="${MiniScenes.backdrop(key)}">${body}</div>`
const formatTime=m=>{const v=Math.max(0,Math.floor(m)%840)+480;return String(Math.floor(v/60)).padStart(2,'0')+':'+String(v%60).padStart(2,'0')}
const eta=time=>{
 const day=Math.floor(time/840)+1
 return formatTime(time)+(day>s.day+1?' (день '+day+')':day>s.day?' завтра':'')
}
const heartBar=n=>'<span class="heartbar" role="img" aria-label="Доверие '+n+' из 100">'+[0,20,40,60,80].map(a=>{
 const pct=D.clamp((n-a)*5,0,100)
 return '<span aria-hidden="true" class="heart-piece">'+icon('heart')+(pct?'<i class="loved" style="clip-path:inset(0 '+(100-pct)+'% 0 0)">'+icon('heart')+'</i>':'')+'</span>'
}).join('')+'</span>'
const pr=p=>D.products[p]
const weatherIcon=c=>c.snow?icon('snow'):c.rain?icon('rain'):c.night>.55?icon('night'):c.clouds||c.fog?icon('cloud'):img('sun','')
function picker(n,max=30,unit='ящ.'){
 return `<div class="amount">${btn('less',icon('minus'),'square',n<=1,'Уменьшить количество')}<b>${n} ${unit}</b>${btn('more',icon('plus'),'square',n>=max,'Увеличить количество')}${btn('max:'+max,'Все','link',max<1)}</div>`
}
// A visible short label stays useful even while artwork is arriving or offline.
const shelfNames=['Молоко','Клубника','Актимуно','Десерт','Сливки','Кефир','Сметана','Творог','Ряженка','Актуаль','Персик','Вишня']
const shelfPack=i=>img('p'+i,'')+'<strong class="pack-name">'+safe(shelfNames[i]||pr(i).name)+'</strong>'
function shelf(ids,p,action,locked=false){
 return '<div class="shelf inventory">'+ids.map(i=>btn(action+':'+i,shelfPack(i)+(locked&&!s.recipes.includes(i)?'<span>'+icon('lock')+'</span>':D.stock(s,i)?'<span>'+D.stock(s,i)+'</span>':''),'product '+(p===i?'selected ':'')+(!s.recipes.includes(i)?'closed':''),false,pr(i).name+', '+pr(i).brand)).join('')+'</div>'
}
const fieldInput=(id,label,value,len=28)=>`<label>${label}<input type="text" autocomplete="off" id="${id}" value="${escapeValue(value)}" data-name-limit="${len}" maxlength="256" placeholder="${safe(value)}"></label>`
const pictureCow=(c,state='idle',className='')=>`<canvas class="portrait-cow ${className}" data-cow="${c.id}" data-breed="${c.breed}" data-coat="${c.coat}" data-state="${state}" aria-hidden="true"></canvas>`
const makePortrait=(breed,coat=0)=>({id:-breed-1,breed,coat,name:D.breeds[breed].name,trust:40,mood:80})
const reduced=()=>s?.animationChoice?s.reduce:s?.reduce||mediaMotion.matches
let previewFrame=0
function portraits(){
 cancelAnimationFrame(previewFrame)
 const canvases=Array.from(panel.querySelectorAll('canvas[data-cow]'))
 if(!canvases.length)return
 let last=-60
 function draw(ms){
  if(!root.open||!canvases[0].isConnected)return
  if(!reduced())previewFrame=requestAnimationFrame(draw)
  if(document.hidden||ms-last<38)return
  last=ms
  for(const cv of canvases){
   const d=cv.dataset,id=+d.cow,c=(id>0&&s?D.cow(s,id):null)||makePortrait(+d.breed,+d.coat)
   const r=Math.min(2.75,devicePixelRatio||1),width=Math.round(cv.clientWidth*r),height=Math.round(cv.clientHeight*r)
   if(!height||!width)continue
   if(cv.width!==width||cv.height!==height){cv.width=width;cv.height=height}
   const g=cv.getContext('2d'),t=reduced()?0:ms*.001
   g.clearRect(0,0,width,height)
   const happy=d.state==='happy',k=Math.min(width/137,height/(happy?119:104))
   PastureArt.cow(g,c.breed,width*.46,height*.94,k,t,1,d.state==='walk'?.68:0,d.state==='eat'?.9:0,t*5,happy?1:0,c,d.state)
  }
 }
 draw(performance.now())
}
function toast(message,pic='',isWarning=false){
 clearTimeout(noticeTimer)
 const parent=root.open?$('#flash'):$('#notice')
 for(const n of [$('#notice'),$('#flash')])n.replaceChildren()
 parent.innerHTML=`<div class="toast ${isWarning?'alert':''}">${pic?img(pic):''}<span>${safe(message)}</span></div>`
 noticeTimer=setTimeout(()=>parent.replaceChildren(),isWarning?5500:3150)
}
function voiceKey(id=view.id,ref){
 if(id===view.id){
  const k=openingVoice()||pageCue()?.voice
  if(k)return k
 }
 if(id==='mini'){
  const a=activity
  if(a?.kind==='lab')return 'work'
  if(a?.kind==='milk')return a.context.teachMilk?'cleanMilk':a.context.machine?'machine':a.context.untimed?'handsLeft':reduced()?'easyRhythm':'rhythm'
  return a?.kind
 }
 if(id==='kitchen'&&id===view.id)return kitchenVoice()
 if(id==='sampleOffer'&&view.id===id)return letters[D.edition(s,view.p)?.aim]?.[2]
 if(id==='lab'&&s?.buildings.lab&&!s.research&&!D.edition(s,view.p)?.current&&id===view.id)return 'labBrief'
 if(id==='power')return view.key==='roof'?'lightShift':'solarChoice'
 if(id==='yard'&&!s.buildings.barn)return s.building?.id==='barn'?'newBarn':'newLand'
 if(id==='yard'&&!D.litter(s).some(a=>!a.found))return 'yardClean'
 if(id==='tasting')return 'tasting'
 if(id==='reviewPlan'&&view.hasDelay)return 'later'
 if(id==='cupPlan'&&D.missingOrders(s).length)return 'dueFirst'
 if(id==='garage'&&!s.buildings.garage)return 'upgrade'
 if(id==='factory'&&s){
  const p=id===view.id?view.p||0:Number(ref)||0
  const cur=id===view.id?view:{}
  const a=D.plan(s,p,cur.n||1,!!cur.select)
  if(a.queue&&s.jobs.some(j=>j.type==='make'&&j.lot?.p===p))return 'queue'
  if(!a.line)return 'limit'
  if(a.why||a.queue)return 'dairyLine'
  if(a.blend&&!D.edition(s,p).made)return 'labLaunch'
  if(!p&&!s.buildings.works&&a.max>=2&&(cur.n||1)===1&&!cur.forOrder)return 'coopTwo'
  if(p||s.buildings.works)return 'dairyLine'
 }
 if(id==='order'||id==='orderRoute'||id==='cookFor'){
  const o=orderFor(ref===undefined?view.orderId:+ref)
  if(!o)return 'orders'
  const c=D.cover(s,o)
  if(c.waiting&&!c.missing)return 'queue'
  if(o.trial)return 'trial'
  if(o.id===s.focusOrder&&id===view.id)return 'marked'
  if(c.missing)return 'missing'
  if(D.payment(o))return 'later'
  if(id===view.id&&view.expanded)return 'road'
  if(id===view.id&&!isFirst()&&!o.accepted&&s.guide&&s.day<=5)return 'pin'
  return 'order'
 }
 if((id==='fair'||id==='spot')&&view.id===id&&!view.release&&D.promises(s,view.p||0).some(r=>r.ready))return 'surplusGuard'
 if(id==='morning'&&s?.day===2&&!s.total.ship)return 'morning'
 if(id==='cow'&&s){
  const cow=D.cow(s,ref===undefined?view.cowId:+ref)
  if(cow?.lastMilk===s.day)return D.points(cow)?'skills':'cow'
  if(cow?.lastFeed===s.day)return s.buildings.barn>=2?'machine':'milk'
 }
 if(id==='event'&&s?.story)return 'event'+s.story.id
 if(id==='morning'&&[2,3].includes(s?.day))return 'day'+s.day
 if(id==='workshop')return D.junior(s)?workshopCue(view,voice=>voice):
  ['testing','stage','materials','testing','outcome'][view.part]
 return ({setup:'welcome',about:'startMenu',guide:'morning',build:'upgrade',upgrades:'upgrade',roadmap:'upgrade',lab:'lab',
  slots:'storage',textFarm:'storage',lineView:'watch',logistics:'watch',cup:'week',weekResult:'week',ride:'watch',eveChoice:'evening',
  cherry:'replay',river:'rain',buy:'ingredients',buyPlan:'planner',negotiate:'trade',loan:'finance',lot:'warehouse'})[id]||id
}
function speechButton(){
 const key=voiceKey()
 return Object.hasOwn(AnyaLines,key)?btn('speak:'+key,icon('sound'),'voice-control',false,D.adult(s)&&['mini','workshop','kitchen'].includes(view.id)?'Послушать инструкцию Ани':'Послушать Аню'):''
}
function sheet(title,pic,body,buttons='',caption=''){
 return `<div class="head">${historyStack.length?btn('back',icon('back'),'plain',false,'Назад'):''}${pic?img(pic,'headpic'):''}<div class="flex"><h1 id="title">${title}</h1>${caption?small(caption):''}<small id="voiceStatus" role="status" hidden></small></div>${speechButton()}${closeSign()}</div><div class="content">${voiceDetails()}${coachCard(view.id)}${body}</div>${buttons?'<div class="bar">'+buttons+'</div>':''}`
}
let focusReturn=null
function render(keep=false){
 stopCompanion()
 if(!keep||view.id==='mini')GameAudio.stopVoice()
 const scroll=keep?panel.querySelector('.content')?.scrollTop||0:0
 const current=keep?document.activeElement?.dataset?.act:null
 stopScenes()
 const fn=pages[view.id]
 if(!fn)throw Error('Unknown view '+view.id)
 root.dataset.view=view.id
 panel.innerHTML=fn(view)
 if(keep)GameAudio.syncVoice(panel.querySelector('.head .voice-control')?.dataset.act)
 panel.classList.toggle('transit',!keep)
 if(!root.open)root.showModal()
 panel.querySelector('.content').scrollTop=scroll
 if(current)restoreControl(current)
 else if(!keep){
  // WebKit draws a focus ring around the close button on touch. Announce
  // the heading instead, keeping the keyboard path through every button.
  const title=panel.querySelector('#title')
  if(title){title.tabIndex=-1;title.focus({preventScroll:true})}
 }
 startScenes()
 portraits()
 if(view.id==='mini')playRound()
 GameAudio.environment()
 markSheet(keep)
}
function show(id,args={},replace=false){
 if(typeof journey!=='undefined'&&journey)pauseJourney()
 if(!root.open){historyStack=[];focusReturn=document.activeElement}
 else if(!replace&&view.id!==id){historyStack.push({...view});if(historyStack.length>16)historyStack.shift()}
 $('#flash').replaceChildren();$('#notice').replaceChildren()
 view={id,...args};render()
}
function back(){
 if(view.id==='mini')activity=null
 if(!historyStack.length)return closePanel()
 const story=['milkStory','milkStories'].includes(view.id)
 view=historyStack.pop()
 if(story)view.fromStory=true
 if(s&&!newVisit())audioOn=s.sound
 render()
}
function closePanel(force=false){
 if(changingFarm&&!force)return
 if(!force&&view.id==='milkStory'&&historyStack.length)return back()
 if(!force&&['excursion','fieldBook'].includes(view.id))return leavePath()
 stopCompanion()
 if(!force&&s&&newVisit())audioOn=s.sound
 if(!force&&s?.booklet)return returnToBook()
 GameAudio.stopVoice()
 stopScenes();cancelAnimationFrame(previewFrame)
 if(root.open)root.close()
 $('#flash').replaceChildren()
 view={id:''};historyStack=[];activity=null;GameAudio.environment()
 if(focusReturn?.isConnected)focusReturn.focus({preventScroll:true})
 if(!force&&s&&!s.booklet)markMap()
}
function persist(replace=false){
 if(!s||currentSlot<0||changingFarm)return
 if(!replace&&JSON.stringify(vault.records[currentSlot]?.state)===JSON.stringify(s))return vault.flush()
 D.collectHonors(s)
 return vault.save(currentSlot,s,replace)
}
function refresh(message='',pic=''){
 persist();hud()
 if(root.open)render(true)
 if(message)toast(message,pic)
}
function success(ok,message,pic='star',where='',floating=''){
 if(!ok){if(root.open)render(true);toast('Проверьте условия действия.','list',true);return false}
 closePanel();persist();hud();sound(pic==='coin'?'sell':'success')
 if(where&&floating&&!reduced())Valley.burst(where,floating,pic)
 if(message)toast(message,pic)
 return true
}
function jobLink(){
 const target=s.jobs[0],build=s.building
 if(!target&&!build)return ''
 const j=build&&(!target||target.end>build.end)?{title:'Строим '+D.buildings[build.id].name,...build}:target
 return line(j.type?'truck':'tools',safe(j.title),j.type?'В пути или на линии':'Стройка','logistics',flag(eta(j.end)))
}

// Quantity controls keep the same DOM buttons during a long press. Update
// values and availability in place. Preserve the focus, scroll, open details,
// animation surfaces and speech session when unrelated values change.
function restoreControl(name){
 const buttons=Array.from(panel.querySelectorAll('button[data-act]')).filter(b=>!b.disabled)
 const fallback=['less','more'].includes(name)?buttons.find(b=>b.dataset.act===(name==='more'?'less':'more')):null
 const target=buttons.find(b=>b.dataset.act===name)||fallback||panel.querySelector('.bar button:not(:disabled)')||panel.querySelector('#title')
 if(target){if(target.id==='title')target.tabIndex=-1;target.focus({preventScroll:true})}
}
function applyNumbers(current,next){
 if(current.isEqualNode(next))return
 if(current.nodeType!==next.nodeType||current.nodeName!==next.nodeName){
  current.replaceWith(next.cloneNode(true))
  return
 }
 if(current.nodeType===3){current.data=next.data;return}
 if(current.nodeType!==1)return
 // The live factory canvas is owned by LineArt, not by the empty template host.
 if(current.matches('.head,canvas')||current.id==='liveLine'&&next.id==='liveLine')return
 for(const name of current.getAttributeNames()){
  if(name==='open'&&current.tagName==='DETAILS'||name.startsWith('data-stage'))continue
  if(!next.hasAttribute(name))current.removeAttribute(name)
 }
 for(const name of next.getAttributeNames()){
  const value=next.getAttribute(name)
  if(current.getAttribute(name)!==value)current.setAttribute(name,value)
 }
 while(current.childNodes.length>next.childNodes.length)current.lastChild.remove()
 next.childNodes.forEach((node,i)=>{
  if(current.childNodes[i])applyNumbers(current.childNodes[i],node)
  else current.append(node.cloneNode(true))
 })
}
function changeQuantity(n){
 if(!Number.isInteger(n)||n<1||n===view.n)return
 const holder=document.createElement('template')
 if(!holder.content||!['factory','buy','fair'].includes(view.id))return update({n})
 const focused=document.activeElement?.dataset?.act
 const scroll=panel.querySelector('.content').scrollTop
 view.n=n
 holder.innerHTML=pages[view.id](view)
 for(const sel of ['.content','.bar']){
  const a=panel.querySelector(sel),b=holder.content.querySelector(sel)
  if(!a||!b)return render(true)
  applyNumbers(a,b)
 }
 panel.querySelector('.content').scrollTop=scroll
 if(view.id==='factory'&&canDrawScenes())syncLineScene()
 if(focused&&(!panel.contains(document.activeElement)||document.activeElement.disabled))restoreControl(focused)
 if(D.junior(s))markSheet(true)
}
const quantityHold={timer:0,ignore:null}
function stopCounting(){
 clearTimeout(quantityHold.timer)
 if(quantityHold.ignore)setTimeout(()=>{quantityHold.ignore=null},250)
}
root.addEventListener('pointerdown',e=>{
 const button=e.target.closest?.('.amount button')
 if(!button||button.disabled||!['more','less'].includes(button.dataset.act)||e.button!==0||e.isPrimary===false)return
 stopCounting()
 const page=view
 const tick=()=>{
  if(!root.open||page!==view||button.disabled||!button.isConnected)return
  if(document.activeElement!==button)button.focus({preventScroll:true})
  quantityHold.ignore=button
  act(button.dataset.act)
  quantityHold.timer=setTimeout(tick,110)
 }
 quantityHold.timer=setTimeout(tick,420)
 button.addEventListener('pointerleave',stopCounting,{once:true})
})
for(const event of ['pointerup','pointercancel','visibilitychange'])document.addEventListener(event,stopCounting)
