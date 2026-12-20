// Farm rules, activity preferences and save recovery are separate choices.
const levelNames={milk:['Спокойно','Обычно','Сложнее'],questions:['Знакомство','Практика','Задачи']}
const playName=v=>D.expert(v)?'Эксперт':plays[D.style(v)].age
const farmLabel=v=>safe(v.name)+', день '+v.day+', '+playName(v)
const levelLabel=(v,key)=>levelNames[key][D.challengeLevels.indexOf(D.difficulty(v,key))]
const activityNamesShort={milk:'Дойка',questions:'Вопросы'}
const activitySummary=v=>Object.entries(activityNamesShort).map(([k,name])=>name+' "'+levelLabel(v,k)+'"'+(v.challenge?.[k]?' (закреплено)':'')).join('. ')+'.'
function pinnedSettings(){
 return Object.keys(activityNamesShort).filter(k=>s.challenge?.[k]).map(k=>
  row('<span>'+activityNamesShort[k]+'. '+levelLabel(s,k)+' (закреплено)</span>',btn('challenge:'+k+':auto','По режиму','link',false,activityNamesShort[k]+'. Вернуть уровень по режиму'))).join('')
}
function newLevels(next){
 return Object.entries(activityNamesShort).map(([k,name])=>count(name,s.challenge?.[k]?levelLabel(s,k)+' (закреплено)':
  levelLabel(s,k)+' → '+levelLabel(next,k))).join('')
}
let changingFarm=false
function progressText(i){
 const t=vault.status(i)
 if(t.reason==='invalid')return 'Проверка не прошла. Последние изменения нельзя загрузить как ферму. Можно вернуть последнюю рабочую запись.'
 if(t.reason==='conflict')return 'Копия только в этой вкладке. Другая вкладка уже записала изменения.'
 if(t.reason==='write'&&!t.dirty)return 'Запись не удалась. Прежняя ферма сохранилась. Повторите попытку.'
 if(t.reason)return 'Копия только в этой вкладке. Скачайте файл до выхода.'
 if(t.saving)return 'Сохраняем…'
 const stamp=t.at?new Date(t.at).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):''
 const done=stamp?'Сохранено в '+stamp:'Автосохранение включено'
 return demo?'Демо. '+done+' только в этой вкладке.':vault.fallback?'Основное хранилище недоступно. '+done+' в запасном хранилище браузера.':done+'.'
}
function updateSaveIndicator(i=currentSlot){
 if(i<0)return
 const t=vault.status(i),text=progressText(i)
 if(i===currentSlot){
  const el=$('#gear')
  el.dataset.save=t.reason?'error':t.saving?'pending':vault.fallback?'local':'ok'
  el.setAttribute('aria-label','Настройки. '+text)
  el.title=text
  const banner=$('#saveWarning')
  banner.hidden=!t.reason&&!vault.fallback
  banner.textContent=t.reason?t.dirty?'Копия только в этой вкладке':'Проверьте сохранение':'Запасное хранилище'
 }
 for(const target of document.querySelectorAll('[data-save-status="'+i+'"]')){
  target.textContent=text
  target.classList.toggle('save-error',!!t.reason)
 }
}
const statusLine=i=>'<small role="status" data-save-status="'+i+'" class="'+(vault.blocked(i)?'save-error':'')+'">'+progressText(i)+'</small>'
function recoveryTools(i){
 const t=vault.status(i),free=vault.records.findIndex(v=>!v)
 if(t.reason==='invalid')return statusLine(i)+group(
  vault.committed[i]?.state?btn('checkpoint:'+i+':saved','Скачать последнюю рабочую ферму'):'',
  i===currentSlot&&s?btn('checkpoint:'+i+':raw','Данные для разбора'):'')+
  (vault.committed[i]?.state?btn('reloadSlot:'+i,'Вернуться к рабочей записи'):'')
 return statusLine(i)+(t.reason?
  group(t.reason==='conflict'?btn('reloadSlot:'+i,'Открыть записанную версию'):t.reason==='write'?btn('retrySave:'+i,t.dirty?'Повторить запись':'Вернуться к выбору'):'',
   btn('download:'+i,'Скачать мою копию'))+(free>=0&&(t.dirty||t.reason==='conflict')&&vault.records[i]?.state?btn('keepBoth:'+i,'Сохранить отдельно в месте № '+(free+1)):''):'')
}
function branchList(i){
 const variants=vault.branches[i]
 if(!variants)return ''
 return card('<h3>В месте № '+(i+1)+' две копии</h3>',small('Выберите ферму. Изменения останутся в ее хранилище. Вторая копия сохранится.'),
  variants.map((v,k)=>{
   const title=k?'Запасное хранилище':'Основное хранилище'
   return '<b>'+title+'</b>'+small(v.item.state?farmLabel(v.item.state)+', '+rub(v.item.state.cash):'Файл не читается')+
    group(v.item.state?btn('branch:'+i+':'+v.source,'Открыть'):'',btn('branchFile:'+i+':'+k,v.item.state?'Скачать ферму':'Скачать исходные данные'))
  }).join(''))
}
function farmModeButton(){
 // The current badge and the named destination share one accessible control.
 const label=D.expert(s)?'Перейти в 12+':'Перейти в "Эксперт"'
 return btn('changeMode','<span class="mode-caption"><b>Режим хозяйства</b>'+flag(playName(s))+'</span>'+
  '<span class="mode-destination">'+label+'</span>',D.expert(s)?'mode-switch expert-active':'mode-switch')
}
function difficultyPage(){
 const labels={milk:'Дойка',questions:'Вопросы и дегустация'}
 return sheet('Сложность занятий','tools',
  farmModeButton()+small('Дойку и вопросы можно настроить отдельно. Изменения действуют со следующего занятия.')+
  Object.keys(labels).map(key=>card('<h3>'+labels[key]+'</h3>',
   '<div class="activity-levels">'+D.challengeLevels.map((k,i)=>btn('challenge:'+key+':'+k,levelNames[key][i],D.difficulty(s,key)===k?'primary':'',false,labels[key]+'. '+levelNames[key][i]+(D.difficulty(s,key)===k?'. Выбрано':''),D.difficulty(s,key)===k)).join('')+'</div>',
   s.challenge?.[key]?small('Вы закрепили уровень "'+levelLabel(s,key)+'". Он сохранится при смене режима.')+link('challenge:'+key+':auto','Как в режиме фермы'):
    small('Как в режиме фермы. При смене режима уровень изменится вместе с ним.')+link('pinLevel:'+key,'Закрепить "'+levelLabel(s,key)+'"'),
   small(({milk:{easy:'Капли без таймера.',normal:'Мишени меняются от дойки к дойке.',hard:'Меняются старт, интервалы и темп. Можно отключить таймер.'},
    questions:{easy:'Знакомство с продуктом по картинкам.',normal:'Выбор по условиям магазина.',hard:'Сравнение затрат, качества и срока поставки.'}})[key][D.difficulty(s,key)]) )).join('')+
  card(toggleRow('guide','Советы Ани',s.guide),toggleRow('spotlight','Подсвечивать шаги',D.pointsOut(s)),toggleRow('narrate','Читать подсказки автоматически',D.narrates(s))),
  mainBtn('back','Готово'))
}
// Live, read-only tariff comparison on the next batch, including the
// production queue. A locked tariff is never quoted as switchable.
function nearestBatch(state){
 const o=state.orders.filter(x=>state.recipes.includes(x.p)&&D.cover(state,x).missing)
  .sort((a,b)=>Number(b.accepted)-Number(a.accepted)||a.until-b.until)[0]
 const p=o?.p??0,n=o?D.cover(state,o).missing:1
 const select=!!o&&D.plan(state,p,n).quality<D.standard(o)
 return {o,p,n,select}
}
function expertExample(state,action=false){
 if(!D.expert(state))return ''
 const {o,p,n,select}=nearestBatch(state)
 const base=D.tariffInfo(state,'flat',p,n,select),locked=state.today.made>0
 const key=state.today.grid||'flat'
 const offer=locked?D.tariffInfo(state,key,p,n,select):D.tariffs.filter(k=>k!=='flat').map(k=>D.tariffInfo(state,k,p,n,select)).filter(a=>!a.why).sort((a,b)=>a.fee-b.fee)[0]
 const diff=base.fee-offer.fee
 const desc=locked?'До вечера действует тариф "'+gridNames[key]+'". Розлив обойдется в '+rub(offer.fee)+'.':
  'Фиксированная цена '+rub(base.fee)+', по тарифу "'+gridNames[offer.key]+'" '+rub(offer.fee)+'. '+
  (diff?'Экономия по тарифу "'+gridNames[diff>0?offer.key:'flat']+'" составит '+rub(Math.abs(diff))+'.':'Цены совпадают. Проверьте другое время.')
 return card('<b>Ближайшая партия</b>',small(safe(pr(p).name)+', '+plural(n)+(o?' для магазина "'+stores(o.store).name+'"':'')+'. Расчет на '+formatTime(base.minute)+'. '+desc),
  action?btn('expertBatch','Сравнить на моей ферме'):'',action?clubDoor(state):small('В целях сезона можно открыть постоянного покупателя. Участие добровольное.'))
}
function openExpertBatch(){
 if(!D.expert(s))return
 const {o,p,n,select}=nearestBatch(s)
 return show('power',{key:s.today.grid||'flat',p,n,forOrder:o?.id,select})
}
function changeMode(){
 const mode=D.expert(s)?'classic':'expert',next=D.changeStyle(s,mode),free=vault.records.findIndex(v=>!v)
 const locked=vault.blocked(currentSlot),name=playName(next)
 return sheet(mode==='expert'?'Перейти в режим "Эксперт"?':'Вернуться в режим 12+?','shed',
  (view.saveProblem&&!locked?note(safe(view.saveProblem),'warn'):'')+
  hero('cow',farmLabel(s),plural(s.cows.length,'корова','коровы','коров')+', '+rub(s.cash),plural(s.orders.length,'заказ','заказа','заказов')+'. '+plural(s.recipes.length,'рецепт','рецепта','рецептов')+'.')+
  note('Стадо, постройки, запасы, деньги, опыт, заказы и работы сохранятся. День и время останутся прежними.')+
  card('<h3>Что изменится</h3>',small(mode==='expert'?'Вы выберете тариф и время розлива. В письмах покупателей появятся задания на сравнение рецептов.':'Для новых смен действует обычная цена. На кухне достаточно одной подходящей пробы.'),
   newLevels(next),
   s.today.made&&mode==='classic'?small('До вечера действует текущий тариф. Оплаченные партии сохранят свою цену.'):'',
   mode==='classic'&&s.nextGrid?small('Завтра действует обычная цена. Если вернетесь в режим Эксперт сегодня, вернем выбранный тариф на завтра.'):'')+
  expertExample(next)+
  (free>=0?btn('moveMode:copy:'+mode,'Начать на копии в месте № '+(free+1)):note('Все места заняты. Скачайте текущую ферму или смените режим здесь. Другие хозяйства останутся на месте.','warn'))+
  (locked?recoveryTools(currentSlot):small(vault.records[currentSlot]?.returnPoint?'В точке возврата останется день '+vault.records[currentSlot].returnPoint.day+', до первой смены режима. Ежедневный резерв сохранится.':'Перед первой сменой режима сохраним точку возврата в разделе "Мои хозяйства". Ежедневный резерв останется.'))+
  (locked?'':btn('download:'+currentSlot,'Скачать ферму до перехода')),
  btn('back','Отмена')+mainBtn('moveMode:here:'+mode,'Сменить здесь',locked||changingFarm))
}
async function applyMode(where,mode){
 if(changingFarm||view.id!=='changeMode'||!s||currentSlot<0)return
 const original=s,from=currentSlot,i=where==='copy'?vault.records.findIndex(v=>!v):from
 const next=D.changeStyle(s,mode)
 if(i<0||!next||vault.blocked(i))return
 changingFarm=true
 try{
  ValleySaves.validate(next)
  await vault.flush()
  if(original!==s||view.id!=='changeMode')return
  // Snapshot the farm including any unsaved simulation minutes. A failure
  // may not replace the active state with a partially converted one.
  if(!vault.blocked(from)&&!await vault.save(from,s))return
  if(!await vault.save(i,next,false,true))return
  storeWarning=''
  if(i!==from)enterFarm(i)
  else{s=next;hud();updateSaveIndicator(i)}
  historyStack=[]
  show('settings',{},true)
  toast('Режим хозяйства изменен. '+playName(next)+'. День '+next.day+'.','shed')
 }catch{toast('Не удалось проверить ферму. Режим остался прежним.','journal',true)}
 finally{
  changingFarm=false
  if(view.id==='changeMode')render(true)
 }
}
function sessionSummary(v){
 const promises=v.orders.filter(o=>o.accepted).sort((a,b)=>a.until-b.until)
 const job=v.jobs[0],research=v.research,c=v.contract
 const what=o=>plural(o.q,'ящик','ящика','ящиков')+' продукта "'+pr(o.p).name+'". Получатель '+stores(o.store).name
 const due=promises.filter(o=>o.until<=v.day),from=c&&Math.max(v.day+1,c.start)
 const delivery=v.jobs.find(j=>j.type==='order'&&j.order?.accepted)
 const future=[]
 if(c&&from<=c.end)future.push([from,'По договору нужно доставить '+what(c)+'.'])
 for(const promise of promises)if(promise.until>v.day)future.push([promise.until,'Заказ до 22:00. Доставьте '+what(promise)+'.'])
 future.sort((a,b)=>a[0]-b[0])
 return (due.length?due.map(o=>'Сегодня до 22:00 доставьте '+what(o)+'. ').join(''):delivery?'':'На сегодня обязательных заказов не осталось. ')+
  (delivery?'Обязательная поставка в пути. ':'')+
  future.map(([day,desc])=>'День '+day+'. '+desc+' ').join('')+
  (job?safe(job.title)+' к '+formatTime(job.end)+', день '+(1+Math.floor(job.end/840))+'. ':v.building?'Идет стройка. ':'')+
  (research?'Рецепт '+pr(research.p).name+(research.ready<=v.day?' готов к запуску.':' будет готов на '+research.ready+'-й день.'):'')
}
function resumeCard(){
 return card('<h3>Где остановились</h3>',small(sessionSummary(s)),btn(guideStep().action,guideStep().title),
  s.jobs.length?link('logistics','Все дела в пути'):'')
}
async function continuityAction(id,a,b){
 const i=Number(a)
 if(id==='pinLevel'&&s&&D.setDifficulty(s,a,D.difficulty(s,a)))return refresh()
 if(id==='challenge'&&s){
  if(b!==D.difficulty(s,a)&&D.setDifficulty(s,a,b))return refresh()
  return
 }
 if(id==='checkpoint'){
  const record=vault.records[i]
  if(b==='raw'&&i===currentSlot&&s)return downloadFarm(i,'raw',s)
  const source=b==='saved'?vault.committed[i]?.state:['returnPoint','backup'].includes(b)?record?.[b]:null
  if(source)return downloadFarm(i,b,source)
  return
 }
 if(id==='moveMode')return applyMode(a,b)
 if(id==='returnPoint'){
  pendingFarm=vault.records[i]?.returnPoint
  if(pendingFarm)return show('restore',{slot:i})
 }
 if(id==='branchFile'){
  const v=vault.branches[i]?.[Number(b)]
  if(v)return downloadFarm(i,v.item.state?'branch':'raw',v.item.state||v.raw)
 }
 if(id==='branch')return switchSafely(async()=>{
  if(await vault.select(i,b)){storeWarning='';return enterFarm(i)}
  toast('Не удалось открыть эту копию. Другая ферма осталась на месте.','journal',true)
 })
 if(id==='retrySave'&&await vault.retry(i)){storeWarning='';delete view.saveProblem;return render(true)}
 if(id==='reloadSlot')return show('reloadNotice',{slot:i})
 if(id==='openLatest'&&await vault.latest(i)){storeWarning='';return enterFarm(i)}
 if(id==='keepBoth'){
  const free=vault.records.findIndex(o=>!o)
  if(free>=0&&vault.records[i]?.state&&await vault.save(free,vault.records[i].state,false,true))return enterFarm(free)
 }
 if(root.open)render(true)
}
function reloadNotice({slot}){
 return sheet('Открыть записанную версию?','journal',vault.status(slot).reason==='invalid'?
  note('Последние изменения этой вкладки не прошли проверку. При возврате они пропадут.','warn')+btn('checkpoint:'+slot+':raw','Скачать данные для разбора'):
  note('Изменения этой вкладки пропадут. Сохраните свою копию, если хотите продолжить обе фермы.','warn')+btn('download:'+slot,'Скачать мою копию'),
  btn('back','Отмена')+mainBtn('openLatest:'+slot,'Открыть'))
}
