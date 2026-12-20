// Only reuse a preview while its entire input is unchanged. Old and new
// farms can share a seed and a day, so neither is a sufficient cache key.
let previewKey='',planCache=new Map()
function forecastFor(id,calculate){
 const key=JSON.stringify(s)
 if(key!==previewKey){planCache.clear();previewKey=key}
 if(!planCache.has(id))planCache.set(id,calculate())
 return planCache.get(id)
}
function closingPreview(){
 return forecastFor('end',()=>{
  const end=D.dayEnd(s)
  return {end,summary:D.calendar(s,end)}
 })
}
function routePlan(buy){
 return forecastFor(!!buy,()=>Routes.suggest(s,!!buy))
}
function previewDelivery(id,buy,quick=false){
 return forecastFor('delivery/'+[id,!!buy,!!quick].join('/'),()=>{
  const a=Routes.attempt(s,id,buy,quick)
  return {why:a.why,item:a.item}
 })
}
const chosenWeek=()=>s.league&&s.planning?.week===s.league.start
function weeklyChoice(full=false){
 if(!s.league||!D.adult(s))return ''
 const goals=[['cash','Деньги сегодня'],['signed','Выполнить обещания'],['cup','Побороться за кубок'],['earn','Прибыль']]
 const key=chosenWeek()&&s.planning.goal
 if(!full&&key)return line('list','Цель недели',goals.find(a=>a[0]===key)[1],'planner',flag('Изменить'))
 return card('<h3>Что важно на этой неделе?</h3>',
  '<div class="week-choices">'+goals.map(([id,label])=>btn('weekGoal:'+id,label,id===key?'primary':'')).join('')+'</div>',
  small('Изменится только план поставок. Его можно пересчитать до отправки. Настройки сотрудников сохранятся.'),
  key?small(({cash:'Сравниваем остаток в кассе без будущих платежей.',signed:'Планируем только принятые заказы. Если их нет, можно выбрать другую цель.',cup:'Сначала стараемся избежать штрафа, затем считаем ящики на кубок. В зачете '+pr(s.league.p).name+'.',earn:'Сравниваем прибыль дня с учетом отложенной оплаты.'})[key]):'',
  key==='cup'?btn('cupPlan','Продажи на кубок'):'')
}
function dueFirst(){
 const list=s.orders.filter(o=>o.accepted).sort((a,b)=>a.until-b.until||D.penalty(b)-D.penalty(a)),o=list[0]
 if(!o)return ''
 const more=list.filter(x=>x.until===o.until).length-1
 return line('truck',dayText(o.until)+' до 22:00. '+stores(o.store).name,
  pr(o.p).name+', '+plural(o.q)+'. Штраф за срыв '+rub(D.penalty(o))+'.'+(more?' К этому сроку еще '+plural(more,'заказ','заказа','заказов')+'.':''),'order:'+o.id,flag('Принят','yellow'))
}
function returnVisit(){
 return D.adult(draft)&&vault.records.some(r=>r?.state?.total?.ship>0)
}
function startChoices(){
 if(!returnVisit())return ''
 return card('<h3>Как начнем в этот раз?</h3>',
  ...[['cream','Небольшое стадо','Начать с жирного молока и открыть сметану.'],['delivery','Два адреса','Развезти два заказа одним рейсом.'],['','Свободная игра','Выбрать цель по ходу игры.']].map(([id,label,desc])=>
   btn('startGoal:'+id,'<span><b>'+label+'</b>'+small(desc)+'</span>','trip-option '+((draft.startGoal||'')===id?'selected':''))),
  small('Изменятся советы Ани и предложенная порода. Первое задание одинаковое.'))
}
function earlyHint(){
 if(s.day<2||s.day>4||!s.startGoal||!s.total.ship)return
 if(s.startGoal==='cream'){
  const rich=s.cows.some(c=>D.breeds[c.breed].fat>=4.4)
  if(!rich)return ['Джерсейская порода','Для сметаны выгодно молоко жирностью от 4,4%. При выборе второй коровы проверьте эту цифру.',s.cows.length<D.beds(s)?'shop':'farm']
  if(!s.buildings.lab)return ['Сметана','Молоко жирностью от 4,4% повышает качество сметаны на 5 баллов. Для опыта лаборатория не нужна. Для выпуска постройте завод и лабораторию.','workshop:6']
  return ['Сметана','Сравните жирность молока и стоимость выпуска.','lab:6']
 }
 const two=new Set(s.orders.filter(o=>!o.trial).map(o=>o.store)).size>=2
 if(!two)return ['К следующей поставке','Второй адрес появится с новым заказом. Пока можно проверить запасы для первого.','orders']
 const need=s.orders.slice(0,2).reduce((n,o)=>n+D.cover(s,o).litres,0)
 if(need>D.raw(s)&&s.cows.length<2&&s.cash>=D.breeds[0].cost+980)return ['Вторая корова','На два заказа нужно '+need+' л. При выборе второй коровы сравните удой и расход корма.','shop']
 return ['Сравнить два адреса','На оба заказа нужно еще '+need+' л для розлива. В баке '+D.raw(s)+' л. Проверьте в плане, можно ли отправить одну машину.','planner']
}
function morningLesson(hint){
 if(!s.guide)return ''
 let next=earlyHint()
 if(!s.total.ship&&s.day>1)next=['Первая поставка','Проверьте, что уже готово, и продолжите с текущего шага.','guide']
 else if(!next&&s.day===3){
  const gap=Math.max(0,D.buildings.works.unlock[0]-s.total.ship)
  if(gap)next=['К заказам','До завода '+(gap===1?'осталась одна доставка.':'осталось '+plural(gap,'доставка','доставки','доставок')+'.'),'orders']
  else if(s.buildings.works)next=['К партии','Своя линия готова. Сравните доступное сырье и свободные места.','factory']
  else{
   const a=D.buildInfo(s,'works')
   next=s.building?['Ход работ','Бригада занята до '+eta(s.building.end)+'.','logistics']:a.why?['План поставок','На завод нужно еще '+rub(Math.max(0,a.cost-s.cash))+'.','planner']:['Построить завод','Своя линия сэкономит 120 ₽ на каждом ящике. Цена стройки '+rub(a.cost)+'.','build:works']
  }
 }else if(!next&&s.day===5){
  const p=learnOrder.find(i=>!s.recipes.includes(i)&&s.recipes.includes(pr(i).prev))??0,project=D.project(s,p,s.recipes.includes(p)?0:-1)
  next=s.research?['К исследованию','Работа будет готова в день '+s.research.ready+'.','lab']:
   !s.buildings.lab?['Бесплатный опыт','Для исследования нужны лаборатория, '+project.litres+' л и '+rub(project.fee)+'. Учебное задание уже доступно.','workshop:'+p]:
   [pr(p).name,project.why?project.why+'. Пока можно пройти задание бесплатно.':'Для исследования нужно '+project.litres+' л и '+rub(project.fee)+'.','lab:'+p]
 }else if(!next&&s.day===6&&s.total.ship<3)next=['К заказам','Для договора нужны три поставки. Завершено '+s.total.ship+'.','orders']
 else if(!next&&s.day===8&&s.total.ship<5)next=['К заказам','Для найма сотрудников нужны пять поставок. Завершено '+s.total.ship+'.','orders']
 else if(!next&&s.day===15)return ''
 if(!next&&hint)next=hint.slice(1)
 return next?tip(next[1]+link(next[2],next[0])):''
}
function districtReminder(){
 if(s.day<15||s.village?.active||!s.guide)return ''
 const choices=D.projects.map(p=>({...p,q:D.projectInfo(s,p.id)})).filter(p=>p.q.level<3)
 if(!choices.length)return ''
 const p=choices.sort((a,b)=>Number(!!a.q.why)-Number(!!b.q.why)||a.q.cost-b.q.cost)[0],q=p.q
 const lack=Math.max(0,q.cost-s.cash)
 return line(p.pic,p.name,(q.why&&q.why!=='Не хватает денег'?q.why+'. ':'')+
  (lack?'Не хватает '+rub(lack)+'.':!q.why?'Теперь доступно за '+rub(q.cost)+'.':'Взнос '+rub(q.cost)+'.'),'village:'+p.id,flag(q.why?'Условия':'Сравнить'))
}
function gridOrder(id){
 if(!D.expert(s)||!s.buildings.works||s.today.made||s.tips.includes('firstGrid'))return
 return s.orders.filter(o=>(!id||o.id===id)&&D.cover(s,o).missing&&s.recipes.includes(o.p))
  .sort((a,b)=>Number(b.accepted)-Number(a.accepted)||a.until-b.until||a.id-b.id)[0]
}
function expertLetter(id,p){
 const o=gridOrder(id)
 if(!o||p!==undefined&&p!==o.p)return ''
 const n=D.cover(s,o).missing
 return card(id?'':'<b>'+stores(o.store).name+'. Осталось выпустить '+plural(n)+'.</b>',
  small('Проверьте цену розлива и время доставки по трем тарифам. Это расчет на вашем заказе.'),
  group(btn('skipGrid','Пропустить'),btn('tryGrid:'+o.id,'Сравнить тарифы')))
}
function gridExample(id){
 const o=orderFor(id)
 if(!D.expert(s)||!s.buildings.works||s.tips.includes('firstGrid'))return
 s.tips.push('firstGrid');persist();hud()
 if(!o)return render(true)
 const batch=view.id==='factory'&&view.p===o.p&&(!view.forOrder||view.forOrder===id)
 const n=batch&&view.n||D.cover(s,o).missing||1
 return show('power',{key:s.today.grid||'flat',p:o.p,n,forOrder:id,select:batch?!!view.select:D.plan(s,o.p,n).quality<D.standard(o),example:!root.open})
}
