// Advice, highlighted cow and primary button share the same forecast.
const treatCase=id=>['сено','морковь','яблоко','грушу','тыкву'][id]
function candidateTaste(b,state=s){
 const a=D.character(state,b)
 return small(D.personalities[a.temper]+', любит '+treatCase(a.favorite)+'.')
}
function cowTreats(c){
 previewArt('stickers')
 const wish=c.lastFeed!==s.day&&c.lastMilk!==s.day&&c.breakfast&&s.day>1&&D.adult(s)?D.treatToday(s,c):null
 const notice=wish===null?'':wish===c.favorite?'Сегодня просит любимое':('Сегодня просит '+treatCase(wish))
 const food=MiniScenes.foodIcon
 return '<details class="cow-snacks"><summary>'+food(c.favorite)+'<span><b>Любит '+treatCase(c.favorite)+'</b>'+(notice?small(notice):'')+'</span><span>Изменить</span></summary>'+
  '<div role="group" aria-label="Любимое угощение">'+D.snacks.map((name,i)=>btn('favorite:'+c.id+':'+i,food(i)+name,'snack-choice',false,name,i===c.favorite)).join('')+'</div></details>'
}
function skillDoor(c,points,end){
 const info=points?'Доступно '+plural(points,'очко','очка','очков'):end?c.xp+' из '+end+' опыта':'Все навыки выбраны'
 const gauge=end&&!points?track(c.xp/end*100):''
 return btn('skills:'+c.id,'<b>Навыки</b>'+gauge+small(info)+'<span aria-hidden="true" class="skill-next">'+icon('back')+'</span>','quiet skill-door',false,'Навыки. '+info)
}
function breedAdvice(i){
 return ['Больше всего молока из трех стартовых пород.','Жирное молоко для сливок и сметаны.','Дождь почти не влияет на удой.','Получает больше опыта за каждое доение.','В мороз удой не падает.','Самая экономная по расходу корма.'][i]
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
function milkStockPreview(state=s,add=0){
 const tracked=state.orders.find(o=>o.id===state.focusOrder)
 const target=[tracked,D.urgentOrder(state)?.o,...state.orders].find(o=>o&&state.recipes.includes(o.p)&&D.cover(state,o).missing>0)
 const p=target?.p??0
 const total=D.raw(state)+D.sum(state.jobs,j=>j.kind==='raw'?j.qty:0)+add
 const cost=pr(p).raw,n=Math.floor(total/cost),gap=cost-total%cost
 const missing=target&&D.cover(state,target).missing
 return {p,total,n,cost,gap,short:missing&&n<missing?missing*cost-total:0}
}
function milkProgress(state=s,add=0){
 if(!D.adult(state))return ''
 const {p,total,n,gap,short}=milkStockPreview(state,add)
 if(!total)return ''
 return 'После доставки '+total+' л. '+(short?'До заказа еще '+short+' л.':
  'Хватит на '+plural(n)+' ('+pr(p).name.toLowerCase()+'). До следующего еще '+gap+' л.')
}
function milkButtons(c,base,ask){
 const best=D.milkInfo(s,c.id,100,6)
 const auto='Поручить'+small(base.qty+' л')
 const myself=ask('bucket','Подоить')+small((best.qty>base.qty?'До ':'')+best.qty+' л')
 return btn('easy:milk:'+c.id,auto,'quiet milk-choice',false,'Поручить помощнику, '+base.qty+' л')+
  btn('mini:milk:'+c.id,myself,'primary milk-choice',false,'Подоить вручную, до '+best.qty+' л')
}
function milkRoom(c,base){
 const best=D.milkInfo(s,c.id,100,6)
 if(base.why||!best.excess)return ''
 return note('Для всей прибавки освободите в танке еще '+best.excess+' л.','warn')+link('factory','К розливу')
}
function walkRecap(c=s.cows.find(a=>a.nextMeal?.day===s.day)){
 const a=D.walkEffect(s,c)
 if(!a)return ''
 const facts=[a.liters?'удой выше на '+a.liters+' л':'',a.fat?'жирность выше на '+num(a.fat)+' п. п.':'',a.grade?'качество выше на '+a.grade:''].filter(Boolean)
 const result=facts.length?'Сегодня '+facts.join(', ')+'.':''
 return line('cow',cowName(c)+'. Вчера '+(['гуляла на лугу','гуляла в саду','отдыхала во дворе'][a.place]||'была на прогулке'),result+(a.quality===100?' Качество уже 100. На лугу можно увеличить удой.':''),'cow:'+c.id)
}
