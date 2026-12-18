// Community projects. Each investment is paid once and progress comes from actual completed jobs.
const DairyVillage=E=>{
 const projects=[
  ['Каменный мост','Дороги','truck','Соседние села предлагают вместе восстановить переправу. Проверим, как новый путь справится с потоком машин.',
   [28000,68000,159000],[3,8,14],['garage',1],n=>'Стоимость и время рейсов −'+(n*6)+'%', 'Доставить заказы в магазины','orders'],
  ['Фруктовый сад','Сад','berry','Садоводы готовы делиться урожаем. Сначала покажите, сколько покупателей найдется на продукты с фруктами.',
   [36000,75000,165000],[4,12,24],['lab',1],n=>'Каждое утро до '+n*2+' комплектов фруктов в подарок','Продать ящики продукции с фруктами','factory'],
  ['Солнечная станция','Энергия','plant','Панели на крыше будут питать линию розлива. Проведите несколько пробных смен на собственном заводе.',
   [42000,99000,210000],[2,4,7],['works',2],n=>'Базовая стоимость розлива −'+(4*n)+'%','Завершить розлив в разные дни','factory'],
  ['Крытая ярмарка','Площадь','market','Построим торговый павильон вместе с соседями. Проверьте, сколько раз получится привезти отборную продукцию.',
   [25000,62000,134000],[2,3,5],['cold',1],n=>n===3?'Торговля без платы за место и без потерь от осадков':'Место дешевле на '+130*n+' ₽, меньше потерь от осадков','Провести ярмарки','fair']
 ].map(([name,tab,pic,description,cost,target,needs,benefit,mission,action],id)=>({id,name,tab,pic,description,cost,target,needs,benefit,mission,action}))
 const district=(s,id)=>s.village?.levels[id]||0
 function projectInfo(s,id){
  const x=projects[id],level=district(s,id),running=s.village?.active
  if(!x||!Number.isInteger(id))return {why:'Неизвестный проект'}
  const cost=x.cost[level],target=x.target[level],current=running?.id===id
  const [b,need]=x.needs
  const why=level>=3?'Все этапы завершены':current?'Работа уже идет':running?'Сначала завершите текущий проект':
    s.day<15||s.total.ship<14?'С 15-го дня после 14 поставок':
    s.buildings[b]<need?'Требуется «'+E.buildings[b].name+'» уровня '+need:
    id===1&&!s.recipes.some(i=>E.products[i].needs.includes('fruit'))?'Откройте рецепт с фруктами':
    s.cash<cost?'Не хватает денег':''
  return {cost,target,level,current,done:current?running.done:0,why}
 }
 function invest(s,id){
  const a=projectInfo(s,id)
  if(a.why)return false
  const title=projects[id].name
  E.book(s,-a.cost,title,'asset')
  s.village??={levels:[0,0,0,0],active:null}
  s.village.active={id,done:0,day:s.day,last:0}
  E.note(s,'Начали проект «'+title+'»',projects[id].pic,{project:id})
  return true
 }
 function milestone(s,j){
  const a=s.village?.active
  if(!a)return
  const x=projects[a.id],limit=x.target[district(s,a.id)]
  if(a.done>=limit)return
  const shipped=j.type==='order'||j.type==='sale'
  const step=a.id===0&&j.type==='order'?1:
   a.id===1&&shipped&&E.products[j.p].needs.includes('fruit')?j.qty:
   a.id===2&&j.type==='make'&&a.last!==s.day?1:
   a.id===3&&j.mode==='stall'?1:0
  if(!step)return
  a.done=Math.min(limit,a.done+step);a.last=s.day
  if(a.done===limit)E.note(s,'«'+x.name+'» откроется завтра.','trophy',{project:a.id})
 }
 function villageMorning(s){
  const a=s.village?.active
  if(a){
   const x=projects[a.id],l=district(s,a.id)
   if(a.done>=x.target[l]){
    s.village.levels[a.id]++;s.village.active=null
    s.xp+=85
    E.inviteMaster(s)
    E.note(s,'Открытие · '+x.name+'. '+x.benefit(l+1),'trophy',{project:a.id})
   }
  }
  const fruit=s.supplies.fruit
  const qty=Math.min(2*district(s,1),240-fruit.qty-E.reserved(s,'fruit'))
  if(qty>0)fruit.qty+=qty
 }
 return {district,projectInfo,invest,milestone,villageMorning,projects}
}
if(typeof module!=='undefined')module.exports=DairyVillage
