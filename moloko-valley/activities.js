// A minigame is an optional, cancellable view. Only completion commits the real transaction.
const activityNames={feed:'Завтрак',milk:'Доение',mill:'Мельница',load:'Погрузка',drive:'За рулем',trade:'Переговоры',lab:'Новый вкус'}
const activityPics={feed:'hay',milk:'milk',mill:'mill',load:'cargo',drive:'truck',trade:'market',lab:'lab'}
function beginRound(kind,id,easy=false,repeatTaste=null){
 if(!Object.hasOwn(activityNames,kind))return
 const check=kind==='milk'&&id===0
 if(check&&!D.calibration(s))return
 const cow=check?D.careNext(s):['milk','feed'].includes(kind)?D.cow(s,id):null
 const o=['drive','load'].includes(kind)?orderFor(id):null,v=view
 const p=o?.p??v.p??s.research?.p??learnOrder.find(i=>!s.recipes.includes(i))??0
 const tech=!s.recipes.includes(p)?-1:Math.max(0,v.track??0),bid=kind==='trade'?D.bidInfo(s,p):{store:0,q:1,price:0}
 const trip=o?D.delivery(s,o,v.mode,v.route):null
 const buyer=stores(o?.store??bid.store),route=trip?.route||'short',mode=trip?.mode
 const rates=o?Object.fromEntries(Object.keys(D.paths).map(r=>[r,D.shipInfo(s,o,mode,r)])):{}
 const product=article(p)
 const costTable=kind==='trade'?Array.from({length:bid.q+1},(_,n)=>n?D.bidQuote(s,p,n,!!v.select,bid):null):null
 const machine=s.buildings.barn>=2
 const tour=kind==='load'&&v.id==='tour'?D.loadingTask(s,v.ids,v.route):null
 const goal=o?D.showDeadline(s,o):Infinity
 const special=Number.isFinite(goal)&&D.now(s)<goal
 if(kind==='trade'&&easy&&costTable[bid.q].forecast.withBuy<bid.q)return toast('Сначала проверьте объем заявки.','market')
 const context={expert:D.expert(s),machine,check,tour,select:!!v.select,priority:buyer.priority,fine:(unit,q)=>D.penalty({unit,q}),tastes:s.practice?.tastes,blend:s.practice?.blend,questionLevel:D.difficulty(s,'questions'),milkLevel:D.difficulty(s,'milk'),requested:cow?D.treatToday(s,cow):null,adult:D.adult(s),
   recentRhythm:kind==='milk'?(check?s.checkRhythm:s.recentRhythm):undefined,
   fullTank:kind==='milk'&&!check&&D.milkInfo(s,id,100,6).excess>0,
   untimed:D.difficulty(s,'milk')==='easy',helper:D.junior(s)&&s.guide,picture:showPicture,washing:cleanHands,point:D.pointsOut(s),guideVoice:roundVoice,teachMilk:s.guide&&!s.lessons.includes(machine?'milkMachine':'milkHand'),seed:s.seed,day:s.day,weather:D.sky(s),sky:t=>D.sky(s,t),yard:asset('yard-seasons'),journey:asset(TripArt.routeFile(D.sky(s),!!window.navigator?.connection?.saveData)),cow,reduced:reduced(),sound,
   dispatchTurn:kind==='drive'?s.today.done.length+s.jobs.filter(j=>j.order).length:0,
   standard:o?D.standard(o):0,deadline:o?(special?o.festival?'Показ':'Завтрак':buyer.name):'',
   timeLeft:o?Math.max(0,(special?goal:o.until*840)-1-D.now(s)):undefined,
   price:bid.price,minUnit:bid.minUnit,quantity:o?.q??bid.q,costTable,limitBids:kind==='trade',reserveText:D.reserveText,product,buyer:buyer.name,
   roadIcon:r=>roadPic(r,D.roadImpact(s)>1.005),motor:motion=>GameAudio.motor(motion),route,routeLocked:false,rates,mode,bridge:D.district(s,0),intro:s.day===1,quickFeed:!!cow?.breakfast}
 if(kind==='lab'&&repeatTaste)Object.assign(context,repeatTaste)
 activity={kind,id,p,mode,route,tech,context,sample:v.id==='workshop'?v.sample:undefined,workshop:v.id==='workshop'?v:null}
 if(easy)return finishRound(activity,kind==='trade'?D.openingBid(s,p,context.select,bid):{score:0,unit:bid.price,qty:bid.q,route},true)
 show('mini')
}
function miniPage(){
 const {kind,context}=activity
 const cap=context.tour?'Развозка по адресам':context.check?'Настройка аппарата':kind==='feed'||kind==='milk'?cowName(context.cow):kind==='trade'||kind==='load'||kind==='drive'?context.buyer:kind==='lab'?context.product:'На поле'
 return sheet(activityNames[kind],activityPics[kind],'<div id="playScene"></div>', '',cap)
}
// The same control follows the current task inside a round. Changing
// steps may request a new cue once. A repeated click never restarts it.
function roundVoice(key,step,repeat=false){
 if(view.id!=='mini'||!activity||!Object.hasOwn(AnyaLines,key))return
 const speaker=panel.querySelector('.head .voice-control')
 if(!speaker)return
 const change=speaker.dataset.act!=='speak:'+key
 if(change){
  stopCompanion();GameAudio.stopVoice()
  speaker.dataset.act='speak:'+key
 }
 if(!D.narrates(s))return
 const spoken=activity.cues||(activity.cues=new Set())
 // Identical next foods can follow each other. Request a cue per real step,
 // with a gentle replay after a miss, never once per animation frame.
 if(step!==undefined){
  const before=activity.lastStep
  activity.lastStep=step
  if(before!==step||repeat&&!GameAudio.reading()){
   stopCompanion()
   const at=performance.now()
   const swift=before!==undefined&&at-activity.lastPrompt<1600&&!repeat
   activity.lastPrompt=at
   spoken.add(key)
   // Keep the speaker available on demand after the first pair.
   if(!repeat&&(step.startsWith('hand-')&&!['hand-0','hand-1'].includes(step)||step.startsWith('pulse-')&&activity.beganPulse))return
   if(step.startsWith('pulse-')||step==='begin-pulse')activity.beganPulse=true
   const wait=repeat?600:swift?1150:step.startsWith('hand-')&&step!=='hand-0'?790:250
   afterStory(()=>autoRead(key),wait)
  }
 }else if(change&&!spoken.has(key)){spoken.add(key);autoRead(key)}
}
function playRound(){
 const a=activity
 if(a.kind==='feed')previewArt('stickers')
 if(a.kind==='milk'&&D.junior(s)&&s.day===1){
  prefetchScene('journey');prefetchScene('creamery')
 }
 MiniScenes.mount($('#playScene'),a.kind,{...a.context,setInstruction:(text,step,clip)=>updateInstruction(a,text,step,clip)},(result,ending)=>{
  if(activity===a&&root.open&&view.id==='mini')finishRound(a,result,false,ending)
 })
}
function finishRound(a,r,easy=false,ending=null){
 if(!a||activity!==a)return
 activity=null
 const {kind,id,p,tech,mode,route}=a
 const c=D.cow(s,id),o=orderFor(id)
 let ok=false,detail='',next='watch',label='На карту',pic=activityPics[kind],where='',float='',title=activityNames[kind],go=null
 let score=D.clamp(Math.round(r.score||0),0,100)
 switch(kind){
 case 'feed':{
  const prev=c.trust,initial=D.milkInfo(s,id).qty
  if(a.drill){
   currentResult={...currentResult,score,summary:safe(r.summary),breakfast:null,title:'Тренировка завершена',detail:'Корм, доверие и опыт остались прежними.',ending,drill:r.mistake?a.context:null}
   historyStack.pop()
   return show('result',{},true)
  }
  if(!easy&&r.mistake)a.drillContext={...a.context,cow:JSON.parse(JSON.stringify(c))}
  ok=D.feedCow(s,id,score,r.meal)
  if(ok&&score>=85)c.breakfast=true
  const current=D.milkFactors(s,c).liters
  detail=(prev===100?'Полное доверие':'Доверие +'+(c.trust-prev))+'. Ожидаем '+current+' л'+(current>initial?' вместо '+initial+' л':'')+'.'
  a.breakfast={trust:c.trust-prev,current,initial,missing:0}
  title=cowName(c)+' позавтракала'
  const tank=D.milkInfo(s,id),missing=tank.qty-tank.free
  next='cow:'+id;label='К доению'
  if(missing>0){
   a.breakfast.missing=missing
   detail+=' Для дойки освободите еще '+missing+' л в танке.'
   next=D.raw(s)?'factory':milkReady()?'fast':'warehouse'
   label=next==='factory'?'К розливу':next==='fast'?'К молоковозу':'К танку'
  }
  if(ok&&easy)D.rememberCow(s,id)
  if(ok&&easy)return refresh(missing>0?'Завтрак готов. Для дойки освободите еще '+missing+' л в танке.':'Завтрак готов. Можно доить.','hay')
  break
 }
 case 'milk':{
  if(a.context?.check){
   const z=D.calibration(s,score)
   ok=!!z&&D.calibrate(s,score,r.rhythm)
   if(ok){
    title='Аппарат проверен'
    const gain=z.qty-z.guaranteed
    const milk=gain>0?'За точность еще '+gain+' л сверх базовых '+z.guaranteed+' л. ':
     !z.mastery?'Аппарат сохранил базовый удой. ':z.excess?'':'После округления удой остался прежним. '
    const mastery=z.mastery?'За настройку +'+plural(z.mastery,'очко','очка','очков')+' опыта. ':'Чтобы получить опыт, ловите каплю в зеленой полоске. '
    detail='Собрали '+z.qty+' л. Качество '+z.quality+' из 100. '+milk+mastery+
     (z.excess?'Танк заполнен. Для всей прибавки нужно еще '+z.excess+' л. ':'')+'Доставка через 14 минут.'
    label='К молоковозу'
   }
   break
  }
  const xp=s.xp,skill=c.xp
  const gold=r.gold??0,basic=D.milkInfo(s,id),yieldInfo=D.milkInfo(s,id,score,gold)
  const goldLitres=yieldInfo.qty-D.milkInfo(s,id,score,0).qty
  a.goldLitres=goldLitres
  ok=D.milk(s,id,score,gold,r.rhythm);const own=c.lastYield
  if(ok&&!easy&&activity===null){const key=s.buildings.barn>=2?'milkMachine':'milkHand';if(!s.lessons.includes(key))s.lessons.push(key)}
  title=(D.junior(s)?'Собрали ':'Надоили ')+own+' л'
  const extra=own-basic.qty
  const rhythm=extra-goldLitres
  const bonus=[rhythm>0?'за ритм +'+rhythm+' л':'',goldLitres>0?'за золото +'+goldLitres+' л':''].filter(Boolean).join(', ')
  const row=yieldInfo.rows[0]
  const golden=(row.capped?' Прибавка к удою уже максимальная.':'')+
   (gold&&!goldLitres&&!yieldInfo.excess?' После округления золотые попадания пока не добавили целого литра.':'')+
   (gold===6?' За шесть попаданий в центр корова получила еще один балл опыта.':'')
  const yieldNote=(bonus?'Без мини-игры '+basic.qty+' л, '+bonus+'.':'')+golden
  const stock=milkStockPreview()
  stock.poured=own;stock.waiting=stock.total-own;stock.stored=D.raw(s)
  const loss=yieldInfo.excess?'В танке не хватило места для '+yieldInfo.excess+' л.':''
  const skillNote='Опыт фермы +'+(s.xp-xp)+', опыт коровы +'+(c.xp-skill)+'.'
  if(D.adult(s))a.milkRecap={stock,skillNote,loss,grade:c.quality,hits:r.hits,beats:r.beats,hands:r.hands,gold,base:basic.qty,rhythm,goldLitres}
  detail='Качество '+c.quality+' из 100. '+skillNote+' '+yieldNote+' '+loss
  label='К молоковозу';where='farm';float='+'+own+' л'
  if(D.herdHelp(s).helper&&D.unmilked(s).length){next='farm';label='К остальным коровам'}
  break
 }
 case 'mill':{
  const a=D.harvestBalance(s,score),base=D.harvestBalance(s)
  ok=D.harvest(s,score);title='Заготовили '+a.qty+' кг'
  const balance=n=>n>=0?'останется '+n+' кг':'не хватит '+(-n)+' кг'
  detail='Мельница добавила '+(a.qty-base.qty)+' кг. '+(a.today?
   'После доставки и завтрака '+balance(a.left)+'. Без помола '+balance(base.left)+'.':
   'Сено привезут завтра. Сегодня '+balance(a.left)+'.')
  label='К трактору';where='field';float='+'+a.qty+' кг'
  break
 }
 case 'load':case 'drive':{
  if(kind==='load'&&a.context.tour){
   const t=a.context.tour
   ok=D.prepareTour(s,t.ids,t.route,score)
   const after=D.tourInfo(s,t.ids,t.route)
   title='Фургон загружен'
   detail='Остановок в рейсе '+t.ids.length+'. Экономия '+rub(t.freight-after.freight)+' и '+(t.minutes-after.minutes)+' мин. Груз еще на складе.'
   go={id:'tour',ids:t.ids,route:t.route}
   label='Проверить рейс';break
  }
  const road=r.route||route,before=D.freight(s,o,mode,road)
  ok=D.prepare(s,id,kind,score,road)
  const after=D.freight(s,o,mode,road)
  title=kind==='load'?'Кузов готов':'Маршрут подготовлен'
  const saved=before.freight-after.freight
  detail=(saved?'Экономия за '+(kind==='load'?'погрузку':'решения в пути')+' составила '+rub(saved)+'. ':'На этот раз рейс по обычной цене. ')+
   (kind==='drive'&&saved?'Скидка действует на дороге "'+D.paths[road][0]+'".' : (before.minutes>after.minutes?'Сэкономили еще '+(before.minutes-after.minutes)+' мин. ':'')+'Можно отправлять машину.')
  label=kind==='drive'?'Условия':'К маршруту';next='order:'+id
  go={id:'order',orderId:id,mode,route:road}
  break
 }
 case 'lab':{
  if(easy)return confirmStudy({p,track:tech,score:0})
  const old=a.workshop
  const best=Math.max(score,old?.best||0)
  if(old){
   const prior=historyStack.pop()
   view={...prior,...old,best,taste:r.taste,lastRating:score,lastMix:r.summary,tasteContext:{tastes:a.context.tastes?.slice(),blend:a.context.blend,questionLevel:a.context.questionLevel},blendReview:{cost:r.cost,base:r.base,fits:r.fits,minimum:r.minimum,budget:r.budget},tasteSaved:D.finishTasting(s,r.taste,r.blend)}
   if(view.lesson)D.reviewLesson(s,view,view.lesson.question,studyScore(view,view.lesson.question))
   vault.save(currentSlot,s);return render()
  }
  return show('labReceipt',{p,track:tech,score:best,taste:r.taste,blend:r.blend,lastMix:r.summary},true)
 }
 case 'trade':{
  ok=D.negotiate(s,p,r.unit,r.qty,score,a.context.select)
  const b=s.today.bid
  pic='p'+p
  ending=null
  if(ok)score=b.score
  title=b?.won?'Заказ принят':!r.qty?'Без сделки':b?.open?'Магазин отложил заказ':'Выбрали другого поставщика'
  detail=b?.won?'Доставьте заказ до завтрашнего вечера. За срыв удержат '+rub(D.penalty({q:b.qty,unit:b.unit}))+'.':!r.qty?'Сегодня без заявки. Завтра можно снова провести переговоры.':bidReason(b)
  next='orders';label='К заказам';break
 }
 }
 if(!ok){
  if(view.id==='mini')back()
  toast('Проверьте запас и условия действия.','list',true);return
 }
 const companion=c&&!a.context?.check&&['feed','milk'].includes(kind)?id:null
 if(companion)D.rememberCow(s,companion)
 if(easy&&kind!=='trade')return success(true,kind==='lab'?'Исследование запущено':title,pic,where,float)
 currentResult={kind,score,title,companion,breakfast:a.breakfast,offer:kind==='trade'?{...s.today.bid}:null,drill:a.drillContext,milkRecap:a.milkRecap,goldLitres:a.goldLitres,ending,turns:r.turns,fixes:r.fixes,detail,next,label,pic,where,float,go,easy,summary:safe(r.summary||'')}
 const played=kind!=='trade'||r.qty>0&&(r.unit!==a.context.price||r.qty!==a.context.quantity)
 if(!easy&&played)s.minis={...s.minis,[kind]:Math.max(score,s.minis?.[kind]||0)}
 persist();hud();sound(kind==='milk'?'milk':kind==='feed'?'chew':'success')
 // Replace the round and its caller. Returning to a completed round cannot replay it.
 if(view.id==='mini')historyStack.pop()
 show('result',{},true)
}
function practiceBreakfast(){
 const a=currentResult
 if(view.id!=='result'||a?.kind!=='feed'||!a.drill||a.drill.day!==s.day)return
 activity={kind:'feed',context:a.drill,id:a.companion,drill:true}
 show('mini')
}
function mealReceipt(a){
 const {trust,current,initial,missing}=a.breakfast
 return '<div class="meal-receipt">'+metrics(['Завтрак',a.score+' из 100'],['Доверие',trust?'+'+trust:'Полное'],['Ожидаем',current+' л'])+'</div>'+
  (missing?whyNote('Освободите еще '+missing+' л в танке.'):'')+
  (a.score<100&&a.summary?small(a.summary):'')
}
function stockFigure(r){
 const {p,total,n,gap,short,cost,poured,waiting}=r.stock
 const upcoming=n?'До следующего ящика':'До первого ящика'
 const tip=short&&short!==gap?'Для заказа нужно еще '+short+' л':upcoming+' еще '+gap+' л'
 const progress=short&&short!==gap?total/(total+short):(total%cost)/cost
 const stored=r.stock.stored||0,road=waiting-stored
 const breakdown=[stored?'В танке '+stored+' л':'',road>0?(stored?'в пути ':'В пути ')+road+' л':'','новый удой '+poured+' л']
 const supply=waiting>0?small(breakdown.filter(Boolean).join(', ')):''
 const bonus=[['С помощником',r.base],['За ритм',r.rhythm],['За точность',r.goldLitres]]
 const gain=r.rhythm||r.goldLitres
 return '<section class="receipt-supply">'+
   '<div class="receipt-art"><span>'+sticker('bucket')+'<b>'+total+' л</b>'+small('Всего после доставки')+'</span>'+
   '<span>'+img('p'+p,'')+'<b>'+plural(n)+'</b>'+small(pr(p).name)+'</span></div>'+
   supply+track(100*progress)+small(tip)+'</section>'+
   (gain?'<div class="bonus-line">'+bonus.filter(([a,v])=>v).map(([a,v],i)=>'<span>'+small(a)+'<b>'+(i?'+':'')+v+' л</b></span>').join('')+'</div>':'')
}
function personalMilkRecap(r,summary,team,score,cowId){
 const need=D.feedNeed(s),plan=need&&D.carePlan(s)
 const shortage=plan?.shortage>0
 const button=shortage&&['harvest','buy'].includes(plan.kind)?btn(plan.action,careLabel(plan)):''
 const supply=need&&team?.why?small(shortage?
  'Стаду нужно еще '+plan.shortage+' кг корма.'+(plan.kind==='wait'?' Машина приедет в '+eta(plan.until)+'.':''):
  'На остальных коров понадобится '+need+' кг корма. В запасе '+s.feed+' кг.'):''
 const hits=r.beats?'<div class="catch-line">'+
  '<span>'+(r.hands?'Удачных тактов':'Попаданий')+' <b>'+r.hits+' из '+r.beats+'</b></span><span>Золотых <b>'+r.gold+'</b></span></div>':small(summary)
 return hits+stockFigure(r)+(r.loss?note(r.loss,'warn'):'')+supply+button+
  details('Качество '+r.grade+' из 100. Опыт и баллы',count('За дойку',score+' из 100'),
   small(r.skillNote)+(r.gold===6?small('За шесть точных попаданий корова получила еще одно очко опыта.'):'')+
   (cowId?link('cow:'+cowId,'К корове'):''))
}
function resultPage(){
 const a=currentResult,trip=a.go&&orderFor(a.go.orderId),q=trip?D.shipInfo(s,trip,a.go.mode,a.go.route):null
 const young=D.junior(s)&&s.guide
 if(D.junior(s)&&a.kind==='milk'&&a.companion)return juniorMilkResult(a)
 const team=a.kind==='milk'&&a.companion&&D.adult(s)&&D.unmilked(s).length?D.herdHelp(s):null
 const after=(a.kind==='feed'?'bucket':a.kind==='milk'?a.next==='farm'?'bucket':'ride':a.kind==='mill'?'tractor':null)
 const label=young&&after?showPicture(after,a.label):a.label
 return sheet(a.title,a.pic,
  (a.offer?hero(a.pic,D.products[a.offer.p].name,stores(a.offer.store).name,a.offer.qty?flag(plural(a.offer.qty)+' по '+rub(a.offer.unit)):''):
   a.ending&&canDrawScenes()?'<div class="result-cow"><div id="playEnding"></div>'+img(a.score===100?'trophy':a.pic,'round-medal')+'</div>':'<div class="resultBurst">'+img(a.score===100?'trophy':a.pic,'')+'</div>')+
  (a.milkRecap||a.breakfast?'':a.kind==='trade'?s.today.bid?.qty?row('<b>Оценка торга</b>',flag(a.score+' из 100'))+
    track(a.score)+small('Оценка учитывает цену и затраты на партию до рейса. Магазин сравнивает сами заявки.'):''
   :a.easy?'':row('<b>Результат</b>',flag(a.score+' из 100')))+
  (a.breakfast?mealReceipt(a):a.milkRecap?personalMilkRecap(a.milkRecap,a.summary,team,a.score,a.companion):(a.summary&&!a.offer?small(a.summary):'')+note(a.detail.replaceAll(' ₽',' ₽')))+
  (a.fixes?.length?details('Исправлено грузов '+a.fixes.length,...a.fixes.map(x=>small('№ '+x.stop+'. '+
    (x.from!==x.to?'Отсек +'+x.from+' °C → +'+x.to+' °C. ':'')+(x.old!==x.position?'Место '+x.old+' → '+x.position+'.':''))),
    small('Баллы и скидку посчитали по вашему варианту.')):'')+
  (a.kind==='feed'&&young?storyDoor('Hay'):'')+
  (a.drill?btn('practiceBreakfast','Повторить без расхода корма')+small('Потренируйтесь на той же порции. Доверие и опыт не изменятся.'):'')+
  (team&&!team.why?card(btn('herdMilk','Поручить остальных. Еще '+team.qty+' л'),small('На остальных коров уйдет '+team.feed+' кг корма.')):'')+
  (a.turns?.some(r=>!r.ok)?details('Решения в пути',
   small('Результат складывается из четырех оценок. Тренировка меняет скидку, время в пути остается прежним.'),
   ...a.turns.map(r=>row('<div class="flex"><b>'+safe(r.name)+'</b>'+small(r.ok?safe(r.you)+', верно':safe(r.you)+' → <b>'+safe(r.ideal)+'</b>')+(!r.ok&&r.why?small(safe(r.why)):'')+'</div>',flag(r.score+' / 100',r.ok?'':'subtle')))):'')+
  (q?card(row('<b>'+stores(trip.store).name+'</b>',flag(eta(q.end))),small(transport[q.mode]+' рейс, '+D.paths[q.route][0]+', '+plural(trip.q)),count('Цена рейса',rub(q.freight)),count('В пути',q.minutes+' мин'),count('Качество по прибытии',q.quality+' из 100'),count('Прибыль с учетом рейса',priceText(q.net)),whyNote(q.why)):''),
  q?btn('resultNext',a.label)+mainBtn('confirmTrip',young?showPicture('ride','Отправить за '+rub(q.freight)):'Отправить за '+rub(q.freight),!!q.why):
   a.next==='watch'?mainBtn('resultNext',label):btn('close','На карту')+mainBtn('resultNext',label))
}
function resultNext(){
 const a=currentResult
 currentResult=null
 if(a.go)return show(a.go.id,a.go,true)
 if(a.kind==='feed'&&D.junior(s)&&s.guide){
  const cowId=Number(a.next.split(':')[1])
  if(D.cow(s,cowId)&&!D.milkInfo(s,cowId).why){
   // Back from the lesson still leads to the cow, without flashing a
   // second bucket prompt or repeating the completed breakfast.
   view={id:'cow',cowId}
   return beginRound('milk',cowId)
  }
 }
 closePanel()
 if(a.where&&!reduced())Valley.burst(a.where,a.float,a.pic)
 act(a.next)
}

function milkBalance(total){
 const cost=D.products[0].raw,after=total-cost
 const words=after<0?'До ящика не хватает '+(-after)+' л.':after===0?'Хватит ровно на один ящик.':
  'На один ящик уйдет '+cost+' л. Останется '+after+' л.'
 return {after,cost,words}
}
function juniorMilkResult(a){
 const {tank,road,total}=childTank(),{after,cost,words}=milkBalance(total)
 const sum='Сейчас в танке '+tank+' л.'+(road?' В пути '+road+' л.':'')
 const label=showPicture(a.next==='farm'?'bucket':'ride',a.label)
 const extra=(a.summary?small(a.summary):'')+small(a.detail)
 return sheet(a.title,'milk',
  '<div class="milk-result">'+(road?'<strong>После доставки</strong>':'')+pictureSum('bucket',total+' л','pack',Math.min(total,cost)+' из '+cost+' л')+
   track(100*total/cost)+'<b>'+words.replaceAll(' л',' л')+'</b>'+small(sum)+'</div>'+
  (after<0&&a.next!=='farm'?small('Молоко можно получить у остальных коров или купить для цеха.'):'')+
  storyDoor('Pail')+details('Баллы и опыт',count('За дойку',a.score+' из 100'),extra),
  mainBtn('resultNext',label))
}
