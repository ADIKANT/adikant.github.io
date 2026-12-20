// The weather slider is a forecast, deliberately separate from advancing time.
const gridNames={flat:'Фиксированный',market:'По часам',roof:'Солнце'}
const clockHour=h=>new Date(Math.round(h*60)*60000).toISOString().slice(11,16)
function hourCaption(m){
 const c=D.climate(s,m)
 return formatTime(m)+' · '+c.name+' · '+c.temp+'°'+(D.expert(s)?' · Свет '+c.light+'%':'')
}
function skyPanel(c){
 const m=view.minute??s.today.minutes
 return '<div class="weather-window">'+morningArt(c)+'<div id="hourRead">'+hourCaption(m)+'</div></div>'+
  '<div class="sunrise">'+row('<span>Восход · '+clockHour(c.sunrise)+'</span> ','<span>Закат · '+clockHour(c.sunset)+'</span>')+
  '<input aria-label="Посмотреть погоду по часам" id="lookHour" type="range" min="0" max="839" value="'+m+'" aria-valuetext="'+hourCaption(m)+'">'+
  small('Потяните ползунок и посмотрите, как меняется долина. Время на ферме стоит.')+'</div>'+
  (D.expert(s)?gridDoor():'')
}
function exploreHour(slider){
 if(view.id!=='weather')return
 const v=Number(slider.value)
 if(!Number.isInteger(v)||v<0||v>839)return
 view.minute=v
 $('#hourRead').textContent=hourCaption(v)
 slider.setAttribute('aria-valuetext',hourCaption(v))
 const cv=$('#farmPostcard')
 cv.setAttribute('aria-label','Ваша ферма · '+hourCaption(v))
 cv.repaint?.()
}
function hayWeather(a){
 if(s.today.cut||!s.buildings.field||D.climate(s).season===3||a.why)return ''
 const q=D.dryHayInfo(s)
 if(q.why)return line('sun','Сушка на солнце',q.why+'. Обычный сбор доступен сразу.','weather',flag('Прогноз'))
 return card(row('<b>Солнечная сушка</b>',flag('Качество '+q.quality+'/100')),
  small('Оставим траву на солнце еще на час. Получим '+a.qty+' кг без помола, с качеством '+q.quality+' вместо 94. Коровам понравится.'),
  btn('dryHay','Высушить · '+q.time+' мин · '+rub(a.cost)))
}
function gridDelta(delta){
 if(!delta)return 'Базовая цена'
 return delta<0?'Экономия '+rub(-delta):'Доплата '+rub(delta)
}
function gridDoor(a,p,n,select=false){
 if(!D.expert(s))return ''
 const t=s.today
 const flexible=t.made&&t.grid&&t.grid!=='flat'&&D.capacity(s)>t.made
 if(a?.grid&&!t.made){
  const choices=D.tariffs.map(key=>D.tariffInfo(s,key,p,n,select)).filter(x=>!x.why).sort((x,y)=>x.fee-y.fee)
  const best=choices[0],save=a.grid.fee-best.fee
  const lead=gridNames[t.grid||'flat']+' · '+rub(a.grid.fee)
  const hint=save>0?'«'+gridNames[best.key]+'» на '+rub(save)+' дешевле.':'Можно сравнить по часам.'
  return line('sun',lead,'Розлив · '+plural(n)+'. '+hint,'power',flag('Тарифы'))
 }
 const tail=t.made?'Сегодня · '+gridDelta(t.energyDelta||0)+'. '+(flexible?'Сравните время следующего розлива.':'Можно выбрать тариф на завтра.'):
  a?.grid?'За '+plural(n)+' · '+gridDelta(a.grid.delta)+'. Изменить можно до первого розлива.':'Утверждаем до первого розлива.'
 return line('sun','Тариф · '+gridNames[t.grid||'flat'],tail,t.made&&!flexible?'power:next':'power',flag(t.made?flexible?'По часам':'На завтра':'Выбрать'))
}
function gridReceipt(){
 if(!D.expert(s))return ''
 return line('sun',s.today.made?'Тариф · '+gridNames[s.today.grid||'flat']:'Сегодня без розлива',
  (s.today.made?gridDelta(s.today.energyDelta||0)+' за день. ':'')+'Завтра · '+gridNames[s.nextGrid||'flat'],'power:next',flag('Выбрать'))
}
function powerAction(id,value){
 if(!D.expert(s))return
 if(id==='power'){
  const later=value==='next'
  return show('power',{later,key:(later?s.nextGrid:s.today.grid)||'flat',p:view.p??0,n:view.n||1,select:!!view.select,forOrder:view.forOrder})
 }
 if(view.id!=='power')return
 if(id==='tariff'&&D.tariffs.includes(value))return update({key:value,wait:undefined})
 if(id==='gridTime'){
  const later=value==='next'
  return update({later,wait:undefined,key:(later?s.nextGrid:s.today.grid)||'flat'})
 }
 if(id==='gridOffer'&&!view.later){
  const [k,m]=value.split('-')
  if(!D.tariffs.includes(k)||s.today.made&&k!==(s.today.grid||'flat')||D.tariffQuote(s,k).why)return
  update({key:k,wait:m?Number(m):undefined})
  panel.querySelector('#time-quote')?.scrollIntoView?.({block:'nearest',behavior:reduced()?'instant':'smooth'})
  return
 }
 if(id==='gridSelect'&&!view.later){
  const m=Number(value)
  if(!Number.isInteger(m)||m<s.today.minutes||m>839)return
  const wait=m===s.today.minutes||m===view.wait?undefined:m
  update({wait})
  if(wait)panel.querySelector('#time-quote')?.scrollIntoView?.({block:'nearest',behavior:reduced()?'instant':'smooth'})
  return
 }
 if(id==='waitGrid'&&view.wait&&!view.later){
  const {key,p,n,select,wait}=view
  if(!D.waitGrid(s,key,p,n,select,wait))return update({wait:undefined})
  if(!s.tips.includes('firstGrid'))s.tips.push('firstGrid')
  persist();hud();sound('bell');back()
  toast('Уже '+formatTime(s.today.minutes)+'. Проверьте партию перед розливом.','sun')
  return
 }
 if(id==='saveGrid'&&D.setGrid(s,view.key,view.later)){
  if(!s.tips.includes('firstGrid'))s.tips.push('firstGrid')
  const msg=(view.later?'Завтра':'Сегодня')+' · '+gridNames[view.key]
  persist();sound('bell');back()
  toast(msg,'sun')
 }
}
function deadlineNote(w){
 if(!w)return ''
 const f=w.show
 if(f?.breakfast){
  const title='<b>'+stores(w.store).name+'. Завтрак до 12:00.</b> '
  if(f.onTime)return note(title+'Приедем в '+eta(f.actual)+'. Успеем на витрину.')
  if(f.actual!==null)return note(title+'Приедем в '+eta(f.actual)+'. До 22:00 кафе примет заказ по обычной цене без витрины.','warn')
  return note(title+(w.slack<0?'К закрытию в 22:00 уже не успеть.':w.why||'Проверьте партию и доставку. До 22:00 можно привезти заказ без витрины.'),'warn')
 }
 const extra=!f?'':note('<b>Показ до '+eta(f.deadline)+'.</b> '+(f.onTime?'По подходящему маршруту приедем в '+eta(f.actual)+'.':
  f.earliest>=f.deadline?'Даже с быстрой погрузкой приедем не раньше '+eta(f.earliest)+'. Отметки за показ не будет.':
  f.actual?'Сейчас приедем в '+eta(f.actual)+'. Попробуйте ускорить погрузку или начать розлив раньше.':'Пока нет подходящего рейса. Проверьте партию и время выезда.'),f.onTime?'':'warn')
 const line=w.needed?'Начать розлив не позже '+eta(w.latest)+'. ':'Повторный выпуск не нужен. '
 const arrival=w.slack<0?'Опоздание на '+(-w.slack)+' мин.':'После рейса в запасе '+w.slack+' мин.'
 return extra+note('<b>'+stores(w.store).name+', '+dayText(w.until).toLowerCase()+' до 22:00.</b> '+line+
  (w.trial?'Самовывоз. ':'Наемная машина по шоссе. ')+arrival+
  (w.why?' Расчет по времени. '+w.why:'')+(w.until>s.day?' На завтра это прогноз.':''),w.slack<0?'warn':'')
}
function gridWarning(q,title=''){
 if(!q)return ''
 const missing=q.missing?'После розлива на счете '+rub(q.free)+'. '+(q.joint?'На два адреса нужно ':'Доставка в магазин "'+stores(q.store).name+'" стоит ')+rub(q.freight)+'. Не хватает '+rub(q.missing)+'. '+(q.joint?'Начните с одного адреса.':'Сравните с обычной партией или уменьшите выпуск.'):''
 const time=q.late?'Рейс прибудет в '+eta(q.arrival)+'. Для отметки клуба нужна поставка до 12:00.':q.club?'Уже не успеть к открытию. Привезите заказ до 12:00, чтобы получить отметку клуба.':q.show?'Показ на фестивале закончится до прибытия.':''
 return note(title+[missing,time].filter(Boolean).join(' '),'warn')
}
function powerPage({later=false,key,p,n,select,wait,forOrder,example}){
 const day=s.day+Number(later),locked=!!s.today.made
 const a=D.tariffInfo(s,key,p,n,select),morning=later?0:a.minute
 const now=D.tariffQuote(s,key,morning,day)
 const explain={
  flat:'Стоимость розлива уже включает свет. Она одинакова весь день.',
  market:'Заказ на розлив дешевле в часы низкого спроса. Вечером возможна наценка. Цену фиксируем по времени начала партии.',
  roof:'Аренда панелей стоит 92 ₽ один раз в день, при первом розливе. Чем ярче солнце, тем дешевле каждый ящик. Если нет выпуска, нет и платы.'
 }
 const chooser=D.tariffs.map(k=>{
  const x=D.tariffQuote(s,k,morning,day)
  const delta=D.tariffInfo(s,k,p,n,select).delta
  const summary=x.why||(later?gridDelta(x.change+x.rent):gridDelta(delta))
  return btn('tariff:'+k,'<span><b>'+gridNames[k]+'</b>'+small(summary)+'</span>'+
   (key===k?icon('check'):x.why?icon('lock'):''),'trip-option '+(key===k?'selected':''),!!x.why)
 }).join('')
 const times=later?[0,180,300,480,600,765]:D.gridTimes(s)
 const waiting=wait&&!later&&D.gridAhead(s,key,p,n,select,wait,forOrder)
 const compare=!later&&D.tariffComparison(s,p,n,select,forOrder)
 const best=compare?.now
 const cheap=compare?.later
 const saving=best&&cheap?best.fee-cheap.fee:null
 const label=q=>'"'+gridNames[q.key]+'"'
 const issues=compare?.warnings||[]
 const lowest=issues.filter(w=>w.fee<Math.min(best?.fee??Infinity,cheap?.fee??Infinity)).sort((a,b)=>a.fee-b.fee||a.minute-b.minute)[0]
 const caution=issues.find(w=>w.now&&w.key===key)||lowest
 const warning=caution&&!waiting?gridWarning(caution.risk,label(caution)+(caution.now?' сейчас':' в '+formatTime(caution.minute))+' за '+rub(caution.fee)+'. '):''
 const offer=later||waiting||!best&&!cheap?'':cheap&&(!best||saving>0)?
  line('sun',label(cheap)+' в '+formatTime(cheap.minute)+' за '+rub(cheap.fee),
   (best?'Сейчас '+label(best)+' за '+rub(best.fee)+'. Ожидание сэкономит '+rub(saving)+'. ':'')+'На складе к '+eta(cheap.finish)+'.'+(cheap.show?.onTime?(cheap.show.breakfast?' К завтраку':' К показу')+' приедем в '+eta(cheap.show.actual)+'.':''),
   cheap.key===key?'gridSelect:'+cheap.minute:'gridOffer:'+cheap.key+'-'+cheap.minute,flag('Сравнить'),'power-offer'):
  line('sun',label(best)+' сейчас за '+rub(best.fee),cheap?
   'Позже выгоднее всего '+label(cheap)+' в '+formatTime(cheap.minute)+' за '+rub(cheap.fee)+'. '+(saving?'Сейчас дешевле на '+rub(-saving)+'.':'Ожидание не даст скидки.'):'Выгоднее начать сейчас.',
   best.key===key?'':'gridOffer:'+best.key,flag(best.key===key?'Выбран':'Сравнить'),'power-offer')
 const chosen=compare?.laterChoices?.find(x=>x.key===key)
 const sameRate=chosen&&best&&chosen.fee>best.fee&&chosen.fee<a.fee?
  small(label(chosen)+' в '+formatTime(chosen.minute)+' за '+rub(chosen.fee)+'. '+label(best)+' сейчас дешевле на '+rub(chosen.fee-best.fee)+'.'):''
 const current=!!locked&&!later
 const extra=waiting&&best?waiting.grid.fee-best.fee:0
 const preview=waiting?'<div class="card" id="time-quote">'+
  row('<b>Начать в '+formatTime(waiting.grid.minute)+'</b>',flag(rub(waiting.grid.fee)))+
  (best&&!waiting.risk&&!waiting.changes.missedClub&&!waiting.changes.missedShow&&(!waiting.window?.show||waiting.window.show.onTime)?small(label(best)+' сейчас за '+rub(best.fee)+'. '+(extra<0?'Ожидание сэкономит '+rub(-extra)+'.':extra?'Сейчас дешевле на '+rub(extra)+'.':'Цена та же.')):'')+
  (waiting.why?note(waiting.why,'warn'):small('Партия будет на складе к '+eta(waiting.finish)+'.'+(waiting.finish>=s.day*840?' Сегодня отправить не успеете.':waiting.window||waiting.risk?'':' До вечера останется '+(s.day*840-waiting.finish)+' мин. Проверьте, хватит ли на рейс.')))+
  gridWarning(waiting.risk)+deadlineNote(waiting.window)+waitSummary(waiting.changes,true)+small('Нажмите "Дождаться", чтобы перевести часы. '+(waiting.pending?'Начатые дела продолжатся. ':'')+
    (waiting.auto?'Помощники запустят еще '+plural(waiting.auto)+'. ':'')+'Розлив этой партии подтвердите отдельно.')+'</div>':''
 const schedule=times.map(m=>{
  const z=D.tariffQuote(s,key,m,day),w=D.climate(s,m,day)
  const body=small(formatTime(m))+weatherIcon(w)+'<b>'+signed(z.change)+'</b>'
  if(later||key==='flat')return '<div class="energy-time">'+body+'</div>'
  const active=m===(wait??s.today.minutes)
  return btn('gridSelect:'+m,body,'energy-time '+(active?'chosen':''),m< morning&&m!==s.today.minutes,
    formatTime(m)+', '+w.name+', '+signed(z.change)+' за ящик')
 }).join('')
 return sheet('Энергия цеха','sun',
  tabs([['gridTime:now','Сегодня'],['gridTime:next','Завтра']],'gridTime:'+(later?'next':'now'))+
  (current?small('Первая партия закрепила тариф до вечера. Можно выбрать время или тариф на завтра.'):'')+
  (later?small('Пример для одного ящика в 08:00. После события погода и цены могут измениться.'):row('<b>'+plural(n)+' · '+pr(p).name+'</b>',flag(formatTime(morning))))+
  (current?row('<b>Тариф · '+gridNames[key]+'</b>',flag('До вечера')):'<div class="grid-choices">'+chooser+'</div>')+
  (!later&&!waiting?deadlineNote(D.launchWindow({...s,today:{...s.today,grid:key}},p,n,select,forOrder)):'')+warning+offer+sameRate+details('Как считаем цену',small(explain[key]))+
  (!later?card(count('Базовый розлив',rub(a.regular)),count('С тарифом',rub(a.fee)),small('Включая ваши запасы сырья для цеха. Цена розлива не опустится ниже 35 ₽ за ящик.')):'')+
  (key==='flat'?'':'<h2>Разница в цене за ящик</h2>'+
   small((later?'':'Выберите время для сравнения. ')+ 'Минус означает скидку. Аренда в таблицу не входит.')+
   '<div class="energy-slots">'+schedule+'</div>'+preview)+
  link('weather','Посмотреть солнце и облака'),
  btn('back',example?'Пропустить':'Назад')+(waiting?mainBtn('waitGrid','Дождаться '+formatTime(wait),!!waiting.why):current?
   mainBtn('gridTime:next','На завтра'):mainBtn('saveGrid',later?'На завтра':'Выбрать тариф',!!now.why)),'Эксперт · день '+day)
}
