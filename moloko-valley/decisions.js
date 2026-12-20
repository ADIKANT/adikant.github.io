// Price, impact and decision are calculated from a single farm state.
// An explicit release is consumed by one matching action on this screen.
function riskText(risks){
 return risks.map(({before:b,after:a})=>{
  const milk=a.gap>b.gap?'Не хватит '+a.gap+' л вместо '+b.gap+' л. ':''
  const boxes=a.boxes>b.boxes?'Нужно заново выпустить '+plural(a.boxes-b.boxes)+'. ':''
  const line=a.slots>b.slots?'Сегодня на линии не поместится '+plural(a.slots)+'. ':''
  return note('<b>'+stores(a.store).name+', '+dayText(a.until).toLowerCase()+' до 22:00.</b> '+milk+boxes+line+'Если пропустить срок, штраф '+rub(a.fine)+'.','warn')
 }).join('')
}
function spendSummary(q,split){
 if(!q)return ''
 return card(count('В танке останется',q.raw+' л'),(split?count('Сейчас на складе',plural(q.stock))+count('К '+eta(split.finish)+' на складе',plural(split.stock)):count('Ящиков на складе',q.stock)),count('В кассе останется',rub(q.cash)),
  q.delta?count(q.delta<0?'Плата':'Поступление',rub(Math.abs(q.delta))):'',q.loss?count('Списание',rub(q.loss)):'')+riskText(q.risks)
}
function checkReserve(action,params,resume){
 if(!s.orders.some(o=>o.accepted))return false
 const q=D.previewUse(s,action,params)
 if(!q?.risks.length)return false
 show('reassign',{q,state:JSON.stringify(s),resume})
 return true
}
function reassign({q}){
 return sheet('Взять из резерва?','journal',spendSummary(q)+small('Заказы останутся обязательными. До подтверждения деньги, сырье и ящики на месте.'),
  btn('back','Отмена')+mainBtn('releaseOnce','Использовать'))
}
function releaseOnce(){
 if(view.id!=='reassign')return
 const {resume,state}=view
 if(!historyStack.length||JSON.stringify(s)!==state){back();return toast('Условия изменились. Проверьте расчет еще раз.','journal',true)}
 view=historyStack.pop()
 resume()
}
function batchBudget(p,n,select,id,prices){
 if(!D.adult(s)||isFirst()||(!id&&s.editions?.[p]&&prices.standard.blend))return ''
 const target=id||(followed()?.p===p?followed().id:0)
 const q=D.batchTrip(s,p,n,select,target)
 if(!q)return ''
 const risk=q.missing||q.joint?.missing
 const low=risk&&select&&!prices.standard.why?D.batchTrip(s,p,n,false,target):null
 const covered=trip=>trip&&trip.id===q.id&&!trip.missing&&(!q.joint||trip.joint&&!trip.joint.missing&&q.joint.ids.every(id=>trip.joint.ids.includes(id)))
 let alternative=''
 if(covered(low))alternative=btn('ordinary','Выбрать обычный')
 else if(risk&&!s.buildings.works&&n>1&&n<=3){
  // The cooperative has three slots. Keep the same destinations and tariff.
  // An alert changes only the selection; it never commits the batch.
  for(let count=n-1;count>0;count--){
   const smaller=D.batchTrip(s,p,count,select,q.id)
   if(covered(smaller)&&D.protects(s,p,count,select)){
    alternative=btn('max:'+count,'Выбрать '+plural(count)+' и оставить деньги на рейс')
    break
   }
  }
 }
 const text='После розлива '+rub(q.left)+'. '+(q.left===q.free?'':'К рейсу '+rub(q.free)+'. ')+
  stores(q.store).name+' за '+rub(q.freight)+(q.missing?', не хватает '+rub(q.missing):'')+'.'+
  (q.joint?' Два адреса за '+rub(q.joint.fee)+(q.joint.missing?', не хватает '+rub(q.joint.missing):'')+'.':'')
 return '<div class="next-trip'+(risk?' tight':'')+'" role="status">'+text+
  alternative+'</div>'
}
function premiumLine(p,n,select,fromStudy,a=D.compareBatch(s,p,n)){
 const q=a.standard
 const source=fromStudy===p?'Из лаборатории перенесен выбор образца. Стоимость пересчитана на эту партию. ':''
 const quality=q.after<0?'Для точной оценки пока мало молока.':a.quality?'Качество вырастет с '+q.quality+' до '+a.special.quality+'.':'Качество уже '+q.quality+' из 100.'
 const trial=s.orders.some(o=>o.trial&&o.p===p&&D.standard(o)<=q.quality)
 if(q.after>=0&&!a.quality&&a.life>0)return small(source+'Качество одинаковое, '+q.quality+' из 100. Обычная партия хранится '+days(q.life)+', отборная хранится '+days(a.special.life)+'. Доплата за партию '+rub(a.extra)+'. Для продажи сегодня подойдет обычный вариант.')
 return small(source+'Отборный вариант дороже на '+rub(a.extra)+' за '+plural(n)+'. '+quality+' Срок хранения '+days(q.life)+' или '+days(a.special.life)+' с проверкой.'+
  (trial&&q.after>=0?' Для самовывоза сегодня хватит обычного ящика. Для золота нужно качество от 92.':''))
}
function splitPage({p,other,select}){
 const a=D.twoProducts(s,p,other,select)
 const rest=s.recipes.filter(k=>k!==p)
 const q=!a.why?D.previewUse(s,'mixedBatch',[p,other,select]):null
 return sheet('Два продукта из одного запаса','plant',line('p'+p,'Сначала '+pr(p).name.toLowerCase(),'Один ящик, '+pr(p).raw+' л'+(select?', отборный':''))+
  '<h3>Затем один обычный ящик</h3>'+shelf(rest,other,'otherProduct')+
  (p===9||other===9?small('На ящик напитка из сыворотки уйдет '+pr(9).raw+' л молока. Остаток сыворотки в игре отдельно не учитывается.'):'')+
  (a.why?whyNote(a.why):card(row('<b>'+pr(other).name+'</b>',flag(pr(other).raw+' л')),count('Общий расход',a.litres+' л'),count('Первый ящик на складе',eta(a.first.finish)),count('Второй ящик на складе',eta(a.finish)))+spendSummary(q,a)),
  btn('back','Отмена')+mainBtn('makeBoth',a.why?'Проверьте условия':'Выпустить оба за '+rub(a.fee),!!a.why))
}
function executeSpend(kind,p,n,select,approved=false){
 const params=kind==='produce'?[p,n,select]:kind==='mixedBatch'?[p,view.other,select]:kind==='sellRaw'?[n,!!view.release]:[]
 if(!approved&&checkReserve(kind,params,()=>executeSpend(kind,p,n,select,true)))return
 switch(kind){
  case 'produce':
   if(success(D.produce(s,...params),'','p'+p))Valley.center('factory',true)
   return
  case 'mixedBatch':return success(D.mixedBatch(s,...params),'Два ящика в очереди.','plant')
  case 'sellRaw':{
   const q=D.rawQuote(s,...params)
   return success(D.sellRaw(s,...params),'Сыроварня приняла '+n+' л за '+rub(q.value)+'.','coin','warehouse','+'+rub(q.value))
  }
  case 'acceptVisit':
   if(D.acceptVisit(s)){
    if(s.visit.type==='raw'){hud();persist();return show('surplus')}
    refresh('Договорились!','barn')
   }
 }
}
