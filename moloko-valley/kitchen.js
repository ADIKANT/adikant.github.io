// The test kitchen encodes a blend as three base-3 digits. Drafts cannot spend
// stock, advance a random stream or reprice boxes that have left the line.
function DairyKitchen(D){
 'use strict'
 const briefShops=['У дома','Семейное кафе','Дальняя лавка']
 // The writer buys one case. Its offer is fixed when the player funds
 // the recipe, including when the lab still needs a few days to finish.
 function briefPrice(s,p){
  const {aim}=shopBrief(s,p)
  return Math.round(D.quote(s,p)*[1.04,1.12,1.09][aim]/10)*10
 }
 const validBlend=code=>Number.isInteger(code)&&code>=0&&code<27
 function blendParts(code){return [code%3,Math.floor(code/3)%3,Math.floor(code/9)]}
 function mixPart(code,i,v){
  if(!validBlend(code)||![0,1,2].includes(i)||![0,1,2].includes(v))return code
  return code+(v-blendParts(code)[i])*3**i
 }
 // Every invitation can be satisfied exactly. Varying only the date and
 // product is deliberate. Leaving the lab cannot reroll a hard brief.
 function shopBrief(s,p,day=s.day){
  const pick=n=>Math.floor(D.roll(s.seed,day,p,n,90615)*3)
  const aim=pick(2),target=pick(0)+3*pick(1)+9*aim
  return {aim,target,parts:blendParts(target),day}
 }
 function blendStats(s,p,code,day=s.day){
  if(!D.products[p]||!validBlend(code))return null
  const b=shopBrief(s,p,day),parts=blendParts(code),[x,y,z]=parts
  const diff=parts.map((v,i)=>v-b.parts[i])
  const exact=diff.every(n=>n===0)
  const rating=100-Math.abs(diff[0])*17-Math.abs(diff[1])*14-Number(!!diff[2])*34
  const quality=(z===1?2:0)+Number(exact)*2,life=Number(z===2)
  // A lighter pack saves on material. Rich mixes cost more. Protective
  // packs extend the simulation's lifetime only for newly produced lots.
  const change=x*12+y*8+[-38,22,57][z]
  const acceptable=exact||!D.expert(s)&&rating>=80&&(b.aim!==0||change<=b.parts[0]*12+b.parts[1]*8-38)
  return {...b,parts,diff,rating,quality,life,change,exact,acceptable}
 }
 function recipeNotes(s,p){
  const data=s.bench?.[p]
  return data?.day===s.day?data.codes:[]
 }
 function saveSample(s,p,code,index){
  if(!Number.isInteger(p)||!D.products[p]||!validBlend(code)||s.booklet)return false
  const codes=recipeNotes(s,p).slice()
  if(codes.includes(code)||![0,1].includes(index)||index>codes.length)return false
  codes[index]=code
  ;(s.bench??={})[p]={day:s.day,codes}
  return true
 }
 function edition(s,p){
  const e=s.editions?.[p]
  if(!e)return null
  return {...e,...blendStats(s,p,e.code,e.request),until:e.first+3,current:s.day<=e.first+3}
 }
 function activeBlend(s,p){
  const e=s.editions?.[p]
  if(!e||!e.enabled||e.first+3<s.day)return null
  return blendStats(s,p,e.code,e.request)
 }
 function chooseSeries(s,p,active){
  const e=edition(s,p)
  if(!e?.current||typeof active!=='boolean'||active===e.enabled)return false
  s.editions[p].enabled=active
  return true
 }
 // The first letter teaches mixing. Keep existing notes editable, even
 // after upgrading an old farm or changing the mode in the middle of a day.
 // Compare the same one-case production plan with the normal recipe.
 // If a recipe is about to be funded, consume its actual FEFO milk in the
 // preview first. The next lot may have a very different quality.
 function blendPlan(s,p,code,request=s.day,litres=0){
  if(!D.products[p]||!validBlend(code))return null
  const v={...s,editions:{...s.editions}}
  delete v.editions[p]
  if(litres){
   v.lots=s.lots.map(l=>({...l}))
   D.take(v,-1,litres,true)
  }
  const base=D.plan(v,p)
  v.editions[p]={enabled:true,first:s.day,request,code}
  const q=D.plan(v,p)
  return {code,fee:q.fee,life:q.life,quality:q.quality,missing:q.litres>D.raw(v),regular:base.fee,
   qualityGain:q.quality-base.quality,lifeGain:q.life-base.life}
 }
 function kitchenPair(s,p,guided=false){
  if(!D.expert(s)||!D.products[p]||!Object.keys(s.editions||{}).length||!guided&&recipeNotes(s,p).length)return null
  const {aim,target,parts}=shopBrief(s,p)
  // A repeat letter can value a nearby sale, tomorrow's delivery,
  // the actual batch grade or the recipe. The shop alone is not the answer.
  const draw=n=>D.roll(s.seed,s.day,p,n,8121)
  let criterion=['cost','life','taste','quality'][Math.floor(draw(1)*4)]
  const component=Number(draw(2)<.5)
  const alternate=mixPart(target,component,(parts[component]+1+Number(draw(3)<.5))%3)
  const changed=criterion==='life'?mixPart(alternate,2,aim===2?0:2):
   criterion==='cost'?mixPart(alternate,2,aim===0?1:0):alternate
  const codes=[target,changed]
  if(draw(4)<.5)codes.reverse()
  const litres=s.recipes.includes(p)?2+D.products[p].lab:D.project(s,p,-1).litres
  const offers=codes.map(code=>({...blendPlan(s,p,code,s.day,litres),taste:blendStats(s,p,code).rating}))
  const [a,b]=offers
  if(criterion==='cost'&&a.fee===b.fee||criterion==='quality'&&(a.quality===b.quality||a.missing||b.missing))criterion='taste'
  const best=Number(criterion==='cost'?b.fee<a.fee:b[criterion]>a[criterion])
  const brief={
   cost:'Ящики заберут сегодня. Магазин согласен на любой вкус. За какой вариант заплатим цеху меньше?',
   life:'Доставка завтра. Покупатель выбирает самый долгий срок хранения. Цена согласована для обеих серий.',
   quality:'Покупатель готов заплатить за лучший результат проверки. Какой ящик получит более высокую оценку качества?',
   taste:'Магазин сравнивает вкус с образцом. Какая проба точнее совпадает с письмом по составу и упаковке?'
  }[criterion]
  return {aim,codes,offers,criterion,best,brief}
 }
 function seriesOffer(s,p,code,release=false,argument){
  const b=blendStats(s,p,code)
  if(!b||!Number.isInteger(p)||s.booklet)return {why:'Выберите образец'}
  const t=D.products[p],open=s.recipes.includes(p),record=recipeNotes(s,p)
  const a=D.project(s,p,-1),pair=kitchenPair(s,p,!!argument)
  const fee=open?120+t.lab*60:a.fee,litres=open?2+t.lab:a.litres
  const time=open?0:Math.max(1,a.days-1)
  const reserve=D.rawHold(s)
  const why=pair&&(pair.codes[pair.best]!==code||argument!==pair.criterion)?'Проверьте выбранную серию и причину выбора по письму':
   !pair&&!record.includes(code)?'Сначала сохраните образец':
   !pair&&D.expert(s)&&record.length<2?'Сравните два разных образца':
   !pair&&!b.acceptable?'Магазин просит изменить рецепт':
   edition(s,p)?.current?'Такая серия уже идет':
   !open?a.why:s.research?'Лаборатория занята':
   s.buildings.lab<Math.max(1,t.lab)?'Нужна лаборатория уровня '+Math.max(1,t.lab):
   s.cash<fee?'Не хватает '+(fee-s.cash)+' ₽':
   D.raw(s)<litres?'Для пробы нужно '+litres+' л молока':''
  return {...b,open,fee,litres,time,bid:briefPrice(s,p),why:why||(!release&&D.raw(s)-litres<reserve?'Оставьте '+reserve+' л для заказов. Купите молоко или сначала подготовьте ящики.':'')}
 }
 function addEdition(s,p,pilot){
  ;(s.editions??={})[p]={...pilot,first:s.day,enabled:true,made:0}
  D.note(s,'Новая серия · '+D.products[p].name+'. Четыре дня можно выпускать по своему рецепту.','p'+p)
 }
 function fundBlend(s,p,code,release=false,argument){
  const a=seriesOffer(s,p,code,release,argument)
  if(a.why)return false
  const pilot={code,request:s.day,bid:a.bid}
  if(!a.open){
   if(!D.research(s,p,-1,a.rating))return false
   s.research.pilot=pilot
  }else{
   const cost=D.take(s,-1,a.litres,true).cost
   D.book(s,-a.fee,'Пробная кухня · '+D.products[p].name)
   s.today.extra+=cost+a.fee
   addEdition(s,p,pilot)
  }
  if(s.bench)delete s.bench[p]
  return true
 }
 function tasteSeries(s,p,batch){
  const e=s.editions?.[p]
  if(!e||e.review||batch.edition!==e.first)return
  const a=blendStats(s,p,e.code,e.request)
  const quality=batch.seriesGrade===undefined?batch.quality:Math.max(0,batch.seriesGrade-(batch.loss||0))
  const gain=(a.exact?5:2)+(quality>=92?3:0)
  const old=s.taste[p]
  s.taste[p]=Math.min(1.35,old+gain/100)
  const boost=Math.round((s.taste[p]-old)*100)
  e.review={day:s.day,quality,boost}
  D.note(s,'Пробная кухня · '+D.products[p].name+'. '+(a.exact?'Вкус точно по заказу! ':'Удачная проба. ')+(boost?'Интерес +'+boost+' п.':'Интерес уже на высоте.'),'p'+p)
 }
 return {briefShops,briefPrice,validBlend,blendParts,mixPart,shopBrief,blendStats,recipeNotes,saveSample,edition,activeBlend,chooseSeries,blendPlan,kitchenPair,seriesOffer,addEdition,fundBlend,tasteSeries}
}
if(typeof module!=='undefined')module.exports=DairyKitchen
