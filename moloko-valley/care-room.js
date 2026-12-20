// Advice, highlighted cow and primary button share the same forecast.
const treatCase=id=>['сено','морковь','яблоко'][id]
function breedAdvice(i){
 return ['Удобно для первых заказов молока.','Жирное молоко пригодится для сметаны.','Подойдет для поставок в дождливую неделю.','Быстрее откроются навыки.','Хороший выбор для зимних поставок.','На то же количество корма можно держать больше коров.'][i]
}
function careLabel(a){
 return ({buy:'Купить корм',harvest:'На луг',cow:'К корове',wait:'Дождаться корма',waitMilk:'Дождаться молока',tank:'Освободить танк',late:'К итогам',funds:'Проверить кассу'})[a.kind]||'К стаду'
}
function careButton(a){
 const pic=({cow:'stroke',harvest:'tractor',buy:'ride',wait:'ride',waitMilk:'ride',tank:'plant'})[a.kind]||'star'
 const title=a.kind==='cow'?cowName(a.cow):a.kind==='buy'?'Купить '+a.offer.qty+' кг за '+rub(a.offer.cost):careLabel(a)
 return mainBtn(a.action||'farm',kidAction(pic,title))
}
function careCue(a,cue){
 const voice={harvest:'juniorGrass',cow:'juniorSelect',buy:'newFast',wait:'newFast',waitMilk:'newFast',tank:'juniorPlantVisit'}[a.kind]||'newFast'
 return cue(voice,'.bar [data-act="'+a.action+'"]')
}
function careSummary(a,team,quick){
 const animal=a.cow
 let hint=''
 if(a.shortage){
  const title='Стаду нужно еще '+a.shortage+' кг корма. '
  hint=note(title+({
   buy:'Можно купить '+a.offer?.qty+' кг за '+rub(a.offer?.cost||0)+'. Через 15 минут корм будет здесь. Подтвердите у поставщика.',
   wait:'В пути '+a.qty+' кг. Ждем к '+(a.until?eta(a.until):'вечеру')+'.',
   cow:animal?'Сейчас может позавтракать '+cowName(animal)+'. Остальных можно покормить позже.':'',
   funds:'Денег на корм пока мало. Проверьте поступления и условия займа.',
   late:'Машина уже не успеет сегодня.',harvest:'Соберите сено на поле.'
  }[a.kind]||''))
 }
 if(!team||team.why||s.cows.length<2)return hint
 const several=D.unmilked(s).length>1
 const help=D.junior(s)?several?'Аня поможет с остальными. ':'Аня поможет с последней коровой. ':''
 const volume=s.today.litres?'Еще '+team.qty+' л, за день '+(s.today.litres+team.qty)+' л. ':'Общий удой '+team.qty+' л. '
 const extra=team.helper?small(help+volume+(team.feed?'Понадобится '+team.feed+' кг корма. ':'')+'Доставка за 14 мин.'):''
 const personal=animal&&D.personalYield(s,animal.id)
 const comparison=personal&&!personal.why?cowName(animal)+'. При личном уходе до '+personal.qty+' л, в общей дойке '+team.rows.find(r=>r.id===animal.id)?.liters+' л. Можно выбрать другую корову ниже.':''
 const title=D.junior(s)?'Кому поможем сами?':'За какой коровой поухаживать лично?'
 return hint+extra+(D.careMastery(s)&&several&&!team.why?
  card('<b>'+title+'</b>',comparison?small(comparison):'',
   quick?btn('mini:milk:0','Проверить аппарат. До '+quick.qty+' л')+small('Аппарат даст минимум '+quick.guaranteed+' л. За три точных импульса получите 5 очков опыта'+(quick.qty>quick.guaranteed?' и еще '+(quick.qty-quick.guaranteed)+' л.':quick.excess?'. Для прибавки мало места в танке.':'. Литров будет столько же.')+' Молоковоз в пути 14 мин.'):''):'')
}
function milkProgress(state=s,add=0){
 if(!D.adult(state))return ''
 const tracked=state.orders.find(o=>o.id===state.focusOrder)
 const target=[tracked,D.urgentOrder(state)?.o,...state.orders].find(o=>o&&state.recipes.includes(o.p)&&D.cover(state,o).missing>0)
 const p=target?.p??0
 const total=D.raw(state)+D.sum(state.jobs,j=>j.kind==='raw'?j.qty:0)+add
 const cost=pr(p).raw,n=Math.floor(total/cost),gap=cost-total%cost
 if(!total)return ''
 const prefix=pr(p).name+'. После доставки '+total+' л. '
 const missing=target&&D.cover(state,target).missing
 if(missing&&n<missing)return prefix+'Для заказа нужно еще '+(missing*cost-total)+' л.'
 return prefix+'По объему хватит на '+plural(n)+'. До следующего ящика еще '+gap+' л.'
}
function milkRoom(c,base){
 const best=D.milkInfo(s,c.id,100,6)
 const baseline=D.milkInfo(s,c.id,100,0),row=baseline.rows[0]
 const herd=D.herdHelp(s),one=herd.rows.find(x=>x.id===c.id)
 const compare=D.adult(s)&&one&&!herd.why?'С помощником '+one.liters+' л. Вместе до '+best.qty+' л. ':''
 const reason=row?.capped?'Множитель достиг предела 1,58. ':baseline.qty===base.qty?'После округления число литров не меняется. ':''
 const mastery=D.cowLevel(c)<5?'За шестое попадание в центр корова получит еще один балл опыта.':''
 return best.excess?note(base.free===base.qty?'В танке место только для обычного удоя. Можно сначала разлить молоко.':'В танк войдет до '+best.qty+' л. Для полного бонуса нужно еще '+best.excess+' л.','warn')+small(mastery)+link('factory','К розливу'):small(compare+reason+'За ритм до '+baseline.qty+' л. '+(compare?'':'С шестью золотыми попаданиями до '+best.qty+' л. ')+mastery)
}
function walkRecap(c=s.cows.find(a=>a.nextMeal?.day===s.day)){
 const a=D.walkEffect(s,c)
 if(!a)return ''
 const facts=[a.liters?'удой выше на '+a.liters+' л':'',a.fat?'жирность выше на '+num(a.fat)+' п. п.':'',a.grade?'качество выше на '+a.grade:''].filter(Boolean)
 const result=facts.length?'Сегодня '+facts.join(', ')+'.':''
 return line('cow',cowName(c)+'. Вчера '+(['гуляла на лугу','гуляла в саду','отдыхала во дворе'][a.place]||'была на прогулке'),result+(a.quality===100?' Качество уже 100. На лугу можно увеличить удой.':''),'cow:'+c.id)
}
