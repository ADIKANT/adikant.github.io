// Weekly rematches live in a different save slot. Only the weekly start
// and the finished score are copied. No progress returns to the parent.
function weekGrade(v){
 return plural(v.qty)+', прибыль '+signed(v.profit)+', '+(v.rank?'место '+v.rank:'без места')
}
function lastWeek(){
 const a=vault.records[currentSlot]?.weeks?.last
 return a&&a.state.seed===s.seed&&a.state.day+7<=s.day?a:null
}
function repeatDoor(){
 if(!D.adult(s)||s.day<8)return ''
 const a=s.rematch,b=lastWeek()
 if(a&&!a.result)return line('trophy','Повтор до дня '+(a.day+6),'В прошлый раз '+weekGrade(a.target)+'.','repeatWeek',flag('Сравнить'))
 if(b)return line('trophy','Переиграть неделю','Дни '+b.state.day+'–'+(b.state.day+6)+'. '+weekGrade(b.score)+'.','repeatWeek',flag('Копия'))
 if(s.day>=15)return line('trophy','Переиграть неделю','Первая полная неделя после обновления появится здесь. Сейчас можно попробовать испытание на чужой ферме.','cherry',flag('Реванш'))
 return ''
}
function weekComparison(){
 const a=s.rematch
 if(!a)return ''
 const b=a.result||D.weekStats(a,s)
 return card('<h3>'+(a.result?'Итоги повтора':'Промежуточный результат')+'</h3>',
  small('Дни '+a.day+'–'+(a.day+6)+'. Место по продажам продукта "'+pr(a.p).name+'".'),
  count('Первый раз',weekGrade(a.target)),count('Повтор',weekGrade(b)),
  a.result?small('Разница прибыли '+signed(b.profit-a.target.profit)+'. Можно продолжить игру на этой ферме.'):
   small('Сравниваем закрытые смены. Новые результаты появятся утром.'))
}
function repeatWeek(){
 const a=lastWeek()
 const choices=vault.records.map((v,i)=>v||i===currentSlot||vault.blocked(i)?'':btn('startRematch:'+i,'Открыть в месте № '+(i+1))).join('')
 return sheet('Переиграть неделю','trophy',weekComparison()+
  (a?card('<h3>Дни '+a.state.day+'–'+(a.state.day+6)+'</h3>',small(farmLabel(a.state)),
   small('Ваш результат за семь дней. '+weekGrade(a.score)+'. Место по продажам продукта "'+pr(D.weekBase(a.state).p).name+'".'),
   note('Начните с того же утра. Исходное хозяйство останется в месте № '+(currentSlot+1)+'. Изменения в нем не появятся.'),
   choices||whyNote('Все места заняты. Можно скачать старт этой недели и открыть его в другом браузере.'),
   btn('saveRematch','Скачать старт недели')):!s.rematch?note('Сыграйте полную неделю, чтобы сравнить два прохождения.'):''),
  btn('back','Назад'))
}
async function startRematch(i){
 const a=lastWeek()
 if(view.id!=='repeatWeek'||!a||changingFarm||!Number.isInteger(i)||i<0||i>2||i===currentSlot||vault.records[i]||vault.blocked(i))return
 const farm=s
 if((await persist())===false||farm!==s||view.id!=='repeatWeek')return
 changingFarm=true
 try{
  const copy=ValleySaves.validate(D.rematch(a.state,a.score))
  if(!vault.records[i]&&await vault.save(i,copy,false,true)){
   enterFarm(i)
   if(!root.open)show('repeatWeek')
  }else toast('Не удалось записать повтор. Исходная ферма сохранена.','journal',true)
 }finally{changingFarm=false}
}
function seasonDoor(next=false){
 const a=D.seasonPlan(s,next)
 const desc=next?'С дня '+a.start+'. Продайте '+plural(a.goal)+' за 14 дней.':
  'Продано '+a.sent+' из '+a.goal+'. '+(a.choice==='growth'?'Дополнительная цель '+plural(a.growth)+'.':a.choice?'Качество от 96 у '+a.fineCases+' из '+a.grade+' ящ.':s.day-a.start<=2?'Можно выбрать премию за рост или качество.':'Следующую премию можно выбрать в конце дня '+(a.start+13)+'.')
 return line('trophy',next?'План следующего сезона':'План на сезон',desc,'seasonGoals',flag(next?'Выбрать':'Открыть'))
}
function seasonCard(next=false){
 const a=D.seasonPlan(s,next),can=D.adult(s)&&(next||s.day-a.start<=2)
 const mark=(key,name)=>btn('pickBonus:'+key+':'+Number(next),(a.choice===key?'✓ ':'')+name,a.choice===key?'primary':'')
 return card('<h3>Дни '+a.start+'–'+(a.start+13)+'</h3>',
  count('Продать за сезон',plural(a.goal)),small('За выполнение получите '+rub(1200+20*a.goal)+'. Сверх плана еще 20 ₽ за каждый ящик.'),
  next?small('Основу плана составляют обычные продажи за два сезона. Последний день на цель не влияет.'):
   track(a.sent*100/a.goal)+small('Уже продано '+plural(a.sent)+'. '+(a.base?'Накопленная премия '+rub(a.base+a.extra)+'.':'')),
  can?small('К основной премии можно добавить '+rub(D.stretch.growth)+'. Меняйте цель до конца дня '+(a.start+2)+'.'):'',
  can?group(mark('growth','Продать '+plural(a.growth)),mark('grade','Доставить в магазины '+plural(a.grade)+' с качеством от 96'))+
    (a.choice?link('pickBonus:off:'+Number(next),'Только основной план'):''):
    a.choice==='growth'?count('За рост еще '+rub(D.stretch.growth),a.sent+' / '+a.growth):
    a.choice==='grade'?count('Качество от 96. Премия '+rub(D.stretch.grade),a.fineCases+' / '+a.grade):'')
}
function seasonRecap(){
 const a=s.seasonResult
 if(!a)return ''
 return card('<h3>Прошлый сезон</h3>',count('Продано '+a.sent+' из '+a.goal,rub(a.base)),
  a.choice?count(a.choice==='growth'?'Премия за рост':'Премия за качество',rub(a.extra)):'',
  a.festival?count(D.festivals[a.festival.key].name+'. Поставки '+a.festival.count+' из '+D.festivals[a.festival.key].goal,a.festival.prize?'Кубок и '+rub(a.festival.prize):'Без кубка'):'',
  a.key?count(D.courses[a.key].name+' ('+a.count+' из '+D.courses[a.key].goal+')',a.won?'Знак и 2 400 ₽':'Без премии'):'')
}
const courseTask=key=>key==='north'?'В три разных дня доставьте сети "Север" не меньше 3 ящиков с качеством от 90. Выполните все принятые заказы сети в срок.':
 'Поставьте в четыре разных магазина по 1–2 ящика за рейс с качеством от 94.'
function courseCard(){
 const a=s.direction
 if(!D.courseUnlocked(s)&&!a)return ''
 if(!a){
  const start=D.courseStart(s)
  return card('<h3>Специализация на сезон</h3>',
   small('До дня '+(start+13)+'. За успех получите знак и 2 400 ₽. Сменить направление можно в следующем сезоне.'),
   start>s.day?note('Первые заявки придут утром дня '+start+'.'):'',
   ...Object.entries(D.courses).map(([key,k])=>line('truck',k.name,courseTask(key),key==='north'&&s.rep<75?'':'chooseCourse:'+key,flag(key==='north'&&s.rep<75?'75 реп.':'Выбрать'))))
 }
 const k=D.courses[a.key],o=s.orders.find(o=>o.special),spots=a.key==='north'?a.marks.map(d=>'День '+d):a.marks.map(i=>stores(i).name)
 return card(count(k.name,a.marks.length+' / '+k.goal),track(a.marks.length*100/k.goal),small(courseTask(a.key)),
  small('До дня '+a.until+'. С дня '+(a.until+1)+' можно сменить направление.'),
  a.failed?whyNote('Есть просрочка. Новая попытка будет в следующем сезоне.'):
   a.marks.length===k.goal?note(a.key==='north'?'Нужный объем доставлен. Следите за сроками договоров.':'Готово. Премия придет в конце сезона.'):
    a.start>s.day?note('Старт в день '+a.start+'.'):o?btn('order:'+o.id,'К заявке от магазина '+stores(o.store).name):btn('orders','Посмотреть заказы'),
  spots.length?small('В зачете '+spots.join(', ')+'.'):'')
}
function inviteDoor(){
 const a=s.invitation
 return a?line('trophy','Приглашает '+stores(a.store).name,pr(a.p).name+', '+plural(a.q)+' по '+rub(a.unit)+'. Качество от 94. До дня '+a.until+' можно открыть заявку без обязательства.','claimInvite',flag('Открыть')):''
}
function nextVictory(){
 return inviteDoor()||(D.courseUnlocked(s)?line('truck',s.direction?'Цель сезона':'Выбрать специализацию',s.direction?courseTask(s.direction.key):'Попробуйте дальние рейсы или маленькие партии для разных магазинов.','seasonGoals'):seasonDoor())
}
function clubDoor(state=s){
 if(!D.hasClub(state))return ''
 const a=D.clubPlan(state)
 const available=Object.keys(state.regulars||{}).filter(k=>!D.regularOffer(state,k,state.recipes[0])?.why)
 const desc=available.length?'Можно выбрать продукт для заказа. '+available.map(k=>stores(D.clubRules[k].store).name).join(', ')+'.':
  a?a.name+'. Зачтено '+a.marks.length+' из '+a.goal+'. '+(a.today?'Зачтем вечером, если условия сохранятся.':a.reason):
  state.club?'Пауза до вашего решения. Отметки сохранены.':state.regulars?'Узнайте дату следующего заказа или выберите новую цель.':'Выберите цель на сезон и откройте постоянного покупателя.'
 return line('trophy','Постоянные покупатели',desc,'clubPage',flag('К целям'))
}
function clubPage({offer,product}){
 if(!D.hasClub(s))return seasonGoals()
 const a=D.clubPlan(s),p=s.recipes.includes(product)?product:defaultProduct()
 const regular=offer&&D.regularOffer(s,offer,p)
 if(regular){
  const {store,grade,unit,q,why}=regular
  return sheet(stores(store).name,'market',
   note('Выберите продукт на эту неделю. Магазин купит '+plural(q)+' с качеством от '+grade+' и прибавит '+D.regularBonus+'% к своей базовой цене.')+
   '<div class="club-products">'+s.recipes.map(i=>btn('callProduct:'+i,img('p'+i,'')+'<span>'+safe(pr(i).name)+'</span>',i===p?'primary':'quiet',false,pr(i).name+(i===p?', выбрано':''))).join('')+'</div>'+
   card(count('За ящик',rub(unit)),count('Вся партия',rub(q*unit)),
    small('Заказ доступен до 21:59 завтра. Пока вы не обещали доставку, штрафа нет. Новый заказ у этого магазина можно открыть со следующей недели.'),
    whyNote(why)),btn('clubBack','К целям')+mainBtn('callRegular:'+offer,'Открыть заказ на '+rub(q*unit),!!why))
 }
 const list=Object.entries(D.clubRules).map(([key,r])=>{
  const plan=D.clubPlan(s,key),earned=s.regulars?.[key],shop=stores(r.store).name
  const call=earned&&D.regularOffer(s,key,p)
  return card(row('<h3>'+r.name+'</h3>',flag(plan.marks.length+' из '+r.goal,plan.active?'yellow':'')),
   track(100*plan.marks.length/r.goal),small(r.rule),
   small((earned?'Магазин "':'Откроется магазин "')+shop+'". Раз в неделю выбирайте продукт для заказа. Магазин купит '+plural(r.q)+' с качеством от '+r.grade+' и доплатит '+D.regularBonus+'% к своей базовой цене.'),
   count('Дни сезона',plan.start+'–'+plan.until),
   plan.active?note(plan.today?'Пока день идет в зачет. Проверим условия при закрытии.':plan.reason):'',
   plan.marks.length?small((plan.marks.length===1?'Зачтен день ':'Зачтены дни ')+plan.marks.join(', ')+'.'):'',
   earned?line('market',shop,call.why||'Выбрать продукт для заказа',call.why?'':'clubCall:'+key,flag('Побед '+earned)):'',
   plan.next&&!plan.active&&!plan.lock?small('В этом сезоне не хватит времени. Можно начать в день '+plan.next+'.'):'',
   plan.next&&s.club?.start<=s.day?(plan.queued?btn('nextClub:off','Отменить старт в день '+plan.next):btn('nextClub:'+key,'Начать в день '+plan.next)):'',
   plan.active&&!plan.won?group(btn('selectClub:off','Пауза'),btn(key==='care'?'farm':key==='pair'?'tour':'orders',key==='care'?'К стаду':key==='pair'?'Развозка':'Заказы')):
    plan.won?'':plan.lock?small(plan.lock):btn('selectClub:'+key,plan.start>s.day?'Начать в день '+plan.start:a?'Сменить цель':'Выбрать цель'))
 })
 return sheet('Постоянные покупатели','trophy',note('Участие добровольное. Вечером проверяем одну выбранную цель. Смена цели и пауза сохраняют отметки до конца сезона. За пропуск нет штрафа. Открытые магазины останутся с вами.')+
  list.join(''),btn('back','Назад')+mainBtn('close','К игре'))
}
function clubAction(id,a){
 if(view.id!=='clubPage')return
 if(id==='nextClub'&&D.nextClub(s,a))return refresh(a==='off'?'Старт отменен.':D.clubRules[a].name+'. Начнем в день '+(s.club.until+1)+'.','trophy')
 if(id==='selectClub'&&D.chooseClub(s,a))return refresh(a==='off'?'Отметки сохранены.':D.clubRules[a].name+'. Цель выбрана.','trophy')
 if(id==='clubBack')return update({offer:null},false)
 if(id==='clubCall'&&s.regulars?.[a])return update({offer:a,product:defaultProduct()},false)
 if(id==='callProduct'&&s.recipes.includes(Number(a)))return update({product:Number(a)})
 if(id==='callRegular'&&view.offer===a&&D.callRegular(s,a,view.product)){
  persist();hud();return show('order',{orderId:s.focusOrder},true)
 }
}
function seasonGoals(){
 const a=s.souvenir
 return sheet('Цели фермы','trophy',festivalPanel()+inviteDoor()+clubDoor()+courseCard()+
  (s.day%14===0?seasonCard(true):'')+seasonCard()+seasonRecap()+
  (s.distinctions?metrics(...Object.entries(s.distinctions).map(([key,n])=>[D.courses[key].name,n])):'')+
  (a?line('trophy','Благодарности магазинов. Всего '+a.count,stores(a.store).name+', день '+a.day+'. '+pr(a.p).name+', качество '+a.grade+'.','buyers'):'')+
  weekComparison()+repeatDoor()+link('profile','Уровень и достижения'),btn('back','Назад')+mainBtn('orders','К заказам'))
}
function seasonNews(){
 if(!D.adult(s))return ''
 const first=(s.day-1)%14===0&&s.day>1
 const open=D.courseUnlocked(s)&&!s.direction
 return (s.festival||D.hasFestival(s)&&first?line('trophy','Фестиваль долины',s.festival?D.festivals[s.festival.key].name+'. Зачтено поставок '+s.festival.marks.length+'.':'Выберите одну из четырех программ для опытной фермы.','seasonGoals',flag('Показать')):'')+
  (first?seasonRecap()+seasonDoor():'')+
  (s.club||first||s.regulars&&s.day%7===1?clubDoor():'')+
  (s.invitation?.day===s.day?inviteDoor():'')+
  (open&&(first||s.day%7===1||s.masterDay===s.day-1)?line('trophy','Специализация на сезон','Дальние рейсы или свежие партии для разных магазинов.','seasonGoals',flag('Выбрать')):'')+
  (s.rematch?.day+7===s.day?weekComparison():'')+
  (s.day>=15&&(first||s.league?.start===s.day)?repeatDoor():'')
}
function goalsAction(id,a,b){
 if(id==='startRematch')return startRematch(Number(a))
 if(id==='saveRematch'&&lastWeek())return downloadFarm(currentSlot,'week',D.rematch(lastWeek().state,lastWeek().score))
 if(id==='claimInvite'&&D.claimInvite(s)){persist();hud();return show('order',{orderId:s.focusOrder})}
 if(id==='festivalChoose'&&view.id==='seasonGoals')return update({programme:a||''})
 if(id==='festivalEnter'&&view.id==='seasonGoals'&&view.programme===a&&D.enterFestival(s,a))return refresh('Взнос оплачен.','trophy')
 if(id==='festivalOrder'&&view.id==='seasonGoals'&&D.festivalOrder(s)){persist();hud();return show('order',{orderId:s.focusOrder})}
 if(id==='pickBonus'&&D.chooseBonus(s,a==='off'?'':a,b==='1'))return refresh()
 if(id==='chooseCourse'&&D.chooseCourse(s,a))return refresh()
}

// Joining a programme always takes a second, priced confirmation.
function festivalTrip(o,a){
 const r=D.festivals[o.festival],by=formatTime(r.by)
 const late=a.end>=D.showDeadline(s,o)
 const paid=a.lag?'Магазин перечислит деньги в день '+(s.day+a.lag)+'.':'Деньги поступят при приемке.'
 const timing=late?'Этим рейсом на показ не успеваем. ':a.short?'Учтите время на выпуск партии. ':''
 return note('Фестиваль. Доставьте до '+by+'. '+timing+'После показа магазин примет товар до 22:00 без штрафа. '+paid,late?'warn':'')
}
function festivalPanel(){
 if(!D.hasFestival(s))return ''
 const a=s.festival
 const cups=Object.entries(s.festivalCups||{}).map(([k,n])=>count('Кубки. '+D.festivals[k].name,n)).join('')
 const terms=r=>plural(r.q)+' за рейс, качество от '+r.grade+'. Доставьте до '+formatTime(r.by)+'. Поставок в разные дни нужно '+r.goal+'.'
 if(a){
  const r=D.festivals[a.key],w=D.festivalWindow(s),q=w?.request,o=w?.order
  const next=D.festivalMenu(s,a)[a.marks.length]
  const msg=a.marks.length===r.goal?'Условия выполнены. Утром дня '+(a.until+1)+' получите кубок и '+rub(r.prize)+'.':
   s.day<a.start?'Начало в день '+a.start+'. Первый рецепт в программе "'+pr(next).name+'".':
   w.earned?'Сегодняшнюю поставку засчитали.':
   w.job?'Рейс в пути. Прибытие в '+formatTime(w.job.end)+'. '+(w.possible?'Успеваем на показ.':'Для показа поздно. Магазин оплатит товар.'):
   w.delivered?'Поставка прибыла после показа. Магазин оплатит товар, но в зачет фестиваля она не войдет.':
   s.today.minutes>=r.by?'Сегодняшний показ закончен.':
   !q&&!o?'Освободите место в списке заказов.':
   !w.possible?'На показ сегодня уже не успеть. Магазин примет товар на продажу до 22:00.':''
  return card('<h3>Фестиваль. '+r.name+'</h3>',count('До дня '+a.until+' включительно',a.marks.length+' из '+r.goal),track(100*a.marks.length/r.goal),small(terms(r)),
   msg?note(msg):'',w&&a.marks.length+w.left<r.goal?small('Дней на кубок уже не хватит. Можно продолжить поставки без штрафа.'):'',
   q?line('p'+q.p,pr(q.p).name,stores(q.store).name+'. '+plural(q.q)+' по '+rub(q.unit)+'. Без обязательств.','festivalOrder',flag('Открыть')):'',
   o?line('truck',w.possible?'Поставка на показ':'Продажа после показа',pr(o.p).name+'. '+plural(o.q),'order:'+o.id,flag('К заказу')):'',cups)
 }
 const key=view.programme,r=key&&D.festivalQuote(s,key)
 if(r)return card('<h3>'+r.name+'</h3>',small('Дни '+r.start+'–'+r.until+'. '+terms(r)),small('Рецепты по очереди. '+D.festivalMenu(s,{start:r.start,key}).map(p=>pr(p).name).join(', ')+'.'),
  count('Взнос сейчас',rub(r.fee)),count('Останется в кассе',rub(r.after)),count('Премия при успехе',rub(r.prize)),
  note('Взнос не возвращается. До конца этой программы нельзя выбрать другую. Каждый день можно открыть одну заявку без штрафа.'),
  r.why?whyNote(r.why):'',btn('festivalEnter:'+key,'Внести '+rub(r.fee)+' и участвовать','primary',!!r.why),btn('festivalChoose','К программам','quiet'))
 return card('<h3>Фестиваль долины</h3>',small('Все рецепты открыты. Можно провести одну программу за сезон. Заявки на показ открываются здесь. Обычные заказы в зачет не идут.'),
  ...Object.entries(D.festivals).map(([k,z])=>line('trophy',z.name,terms(z),'festivalChoose:'+k,flag(rub(z.fee)))),cups)
}
