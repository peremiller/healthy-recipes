// Rank-aware planning for exact-reviewed standalone meals. Scores are scheduling
// preferences, NOT clinical scores, macros, calorie targets or diet prescriptions.
import { MEAL_TYPES, rollingMealDates, isAutomaticMealCandidate } from './meal-plan.mjs';
import { isSeniorMealCandidate, seniorRecipeSignature } from './senior-recipes.mjs';
import { mealRankAssessment } from './meal-ranking.mjs';
import { stableRevision } from './reviewed-catalog-sync.mjs';

const shift=(iso,amount)=>{
 const [y,m,d]=iso.split('-').map(Number);
 const date=new Date(Date.UTC(y,m-1,d+amount));
 return date.toISOString().slice(0,10);
};
const monday=date=>{
 const day=new Date(date+'T12:00:00Z').getUTCDay();
 return shift(date,-((day+6)%7));
};
const inc=(map,key)=>map.set(key,(map.get(key)||0)+1);
const get=(map,key)=>map.get(key)||0;
const textOf=r=>(r.ingredients||[]).map(i=>String(Array.isArray(i)?i[2]:i.name).toLowerCase().replace(/^steamed /,'').replace(/^cooked /,''));
const vegetableNames=['sayote','patola','pechay','malunggay','carrot','kalabasa','zucchini','eggplant','green beans','sitaw','cabbage','cauliflower','button mushrooms'];
const grainNames=['brown rice','whole-wheat','quinoa','rolled oats','barley','kamote','potato','misua','bihon','sotanghon','ube','rice flour','lumpia wrapper','sago'];
export function rankedMealProfile(recipe){
 const rank=mealRankAssessment(recipe);
 if(!rank||!isSeniorMealCandidate(recipe)||!isAutomaticMealCandidate(recipe))return null;
 const ingredients=textOf(recipe);
 const has=token=>ingredients.some(n=>n.includes(token));
 const fish=ingredients.find(n=>/\b(tilapia|lapu-lapu|cream dory|cod|hake|bangus|salmon)\b/.test(n));
 const protein=fish?'fish':ingredients.some(n=>/\b(skinless chicken|lean ground chicken)\b/.test(n))?'chicken':has('tofu')?'soy':has('egg')?'egg':has('yogurt')||has('soy milk')?'dairy/soy':has('lentil')||has('mung beans')?'legume':'other';
 const source=fish?.match(/tilapia|lapu-lapu|cream dory|cod|hake|bangus|salmon/)?.[0]||protein;
 return {recipe,rank,protein,source,vegetables:vegetableNames.filter(has),starches:grainNames.filter(has),
 fruit:ingredients.some(n=>/\b(ripe banana|ripe papaya|ripe pear|honeydew melon)\b/.test(n)),
 calciumOption:ingredients.some(n=>/calcium-fortified|pasteurized yogurt/.test(n)),
 pulse:has('lentil')||has('mung beans'),salmon:source==='salmon'};
}
export const planSlotSource=(plan,auto,manual,date,meal)=>{
 const id=plan[date]?.[meal];
 if(!id)return 'empty';
 if(manual?.[date]?.[meal]===id)return 'manual';
 return auto?.[date]?.[meal]===id?'ranked':'saved';
};
export function rankedPlanStats(plan,recipes,dates){
 const byId=new Map(recipes.map(r=>[r.id,rankedMealProfile(r)]));
 const profiles=dates.flatMap(date=>MEAL_TYPES.map(meal=>byId.get(plan[date]?.[meal])).filter(Boolean));
 const maxRank=Object.fromEntries(MEAL_TYPES.map(meal=>[meal,Math.max(1,...Array.from(byId.values()).filter(r=>r?.recipe.cat===meal).map(r=>r.rank.categoryRank))]));
 return {count:profiles.length,unique:new Set(profiles.map(p=>p.recipe.id)).size,
  topHalf:profiles.filter(p=>p.rank.categoryRank<=Math.ceil(maxRank[p.recipe.cat]/2)).length,
  proteinTypes:[...new Set(profiles.filter(p=>p.rank.group==='meal').map(p=>p.protein))],
  vegetables:[...new Set(profiles.flatMap(p=>p.vegetables))],
  fruitDays:dates.filter(date=>MEAL_TYPES.some(meal=>byId.get(plan[date]?.[meal])?.fruit)).length,
  calciumDays:dates.filter(date=>MEAL_TYPES.some(meal=>byId.get(plan[date]?.[meal])?.calciumOption)).length};
}
// Default fills only gaps; an explicit refresh can replace previously generated
// assignments, or older unmarked saved assignments if the caller opts in.
// Explicit manual choices are never changed by rank refresh.
export function fillRankedMealPlan({plan={},recipes=[],auto={},manual={},dates=rollingMealDates(),refresh=false,replaceSaved=false,profileFor=rankedMealProfile}={}){
 const candidates=recipes.map(r=>r?.id?profileFor(r):null).filter(Boolean);
 const byId=new Map(candidates.map(p=>[p.recipe.id,p]));
 const categories=Object.fromEntries(MEAL_TYPES.map(meal=>[meal,candidates.filter(p=>p.recipe.cat===meal && p.rank.group===(meal==='snack'?'snack':'meal')).sort((a,b)=>a.rank.categoryRank-b.rank.categoryRank)]));
 const next=Object.fromEntries(Object.entries(plan).map(([d,slots])=>[d,{...slots}]));
 const nextAuto=Object.fromEntries(Object.entries(auto||{}).map(([d,slots])=>[d,{...slots}]));
 const nextManual=Object.fromEntries(Object.entries(manual||{}).map(([d,slots])=>[d,{...slots}]));
 const ordered=[...new Set(dates)].sort(),changes=[];
 // Remove invalid tracking markers and prepare editable slots up front. This
 // prevents next-day automatic slots from incorrectly blocking each other.
 const editable=new Set();
 for(const date of ordered){
  next[date] ||= {};nextAuto[date] ||= {};nextManual[date] ||= {};
  for(const meal of MEAL_TYPES){
   const old=next[date][meal],valid=byId.get(old)?.recipe.cat===meal;
   const source=planSlotSource(next,nextAuto,nextManual,date,meal);
   if(!valid||source!=='ranked')delete nextAuto[date][meal];
   if(!valid||source!=='manual')delete nextManual[date][meal];
   if(!valid||refresh&&(source==='ranked'||replaceSaved&&source==='saved')){
    editable.add(date+'|'+meal); delete next[date][meal];
   }
  }
 }
 const usage=new Map(),weekly=new Map(),sourceWeek=new Map(),sourceRolling=new Map(),vegetableWeek=new Map();
 const register=(date,p)=>{
  if(!p)return;
  const week=monday(date);
  inc(usage,p.recipe.id);inc(weekly,week+'|'+p.recipe.id);
  if(p.rank.group==='meal'){inc(sourceWeek,week+'|'+p.source);inc(sourceRolling,p.source);}
  for(const veg of p.vegetables)inc(vegetableWeek,week+'|'+veg);
 };
 // Include nearby saved meals so partial-day refresh also respects variety.
 if(ordered.length)for(const date of Object.keys(next)){
  if(date>=shift(ordered[0],-6)&&date<=shift(ordered.at(-1),6)){
   for(const id of Object.values(next[date]||{}))register(date,byId.get(id));
  }
 }
 for(const date of ordered){
  const week=monday(date);
  const previous=next[shift(date,-1)]||{},following=next[shift(date,1)]||{};
  const adjacentIds=new Set([...Object.values(previous),...Object.values(following)]);
  const priorProfiles=Object.values(previous).map(id=>byId.get(id)).filter(Boolean);
  // Breakfast and mains first, snack last; fruit/calcium foods are opportunities,
  // not numerical adequacy claims or requirements to consume milk.
  for(const meal of MEAL_TYPES){
   const key=date+'|'+meal;
   if(!editable.has(key))continue;
   const pool=categories[meal];
   if(!pool.length)continue;
   const current=Object.values(next[date]).map(id=>byId.get(id)).filter(Boolean);
   const currentIds=new Set(current.map(p=>p.recipe.id));
   let possible=pool.filter(p=>!adjacentIds.has(p.recipe.id)&&!currentIds.has(p.recipe.id));
   // If a deleted/customized collection is too small, prefer an empty slot
   // rather than substituting another role or silently repeating an adjacent dish.
   if(!possible.length){
    const previousId=plan[date]?.[meal],existing=byId.get(previousId);
    if(existing?.recipe.cat===meal){
     next[date][meal]=previousId;
     if(auto?.[date]?.[meal]===previousId)nextAuto[date][meal]=previousId;
     register(date,existing);
    }
    continue;
   }
   const mains=current.filter(p=>p.rank.group==='meal');
   const missingFruit=!current.some(p=>p.fruit);
   const missingCalcium=!current.some(p=>p.calciumOption);
   const allVegetables=new Set(current.flatMap(p=>p.vegetables));
   const allStarches=new Set(current.flatMap(p=>p.starches));
   const score=p=>{
    const ratio=(p.rank.categoryRank-1)/Math.max(1,pool.length-1);
    let s=(1-ratio)*42;
    // Frequent use is increasingly discouraged within each week and rolling window.
    s-=get(weekly,week+'|'+p.recipe.id)*18+get(usage,p.recipe.id)*8;
    if(p.rank.group==='meal'){
     s-=mains.filter(x=>x.protein===p.protein).length*20;
     s-=mains.filter(x=>x.source===p.source).length*12;
     s-=priorProfiles.filter(x=>x.recipe.cat===meal&&x.source===p.source).length*9;
     s-=get(sourceWeek,week+'|'+p.source)*3;
     if(p.protein==='fish'){s+=get(sourceWeek,week+'|'+p.source)===0?10:0; s+=get(sourceRolling,p.source)===0?6:0;s-=Math.min(10,get(sourceRolling,p.source)*1.6);}
     s+=p.vegetables.filter(v=>!allVegetables.has(v)).length*3;
     s+=p.starches.some(t=>!allStarches.has(t))?6:0;
     s+=p.vegetables.reduce((sum,v)=>sum+Math.max(0,4-get(vegetableWeek,week+'|'+v)),0);
     if(p.pulse) s+=3;
    }
    // Fruit and fortified-soy/pasteurized-yogurt opportunities; no nutrient
    // numbers or requirement to use foods that are individually intolerable.
    if(p.fruit&&missingFruit)s+=meal==='snack'?28:10;
    if(p.calciumOption&&missingCalcium)s+=meal==='snack'?24:12;
    return s;
   };
   possible.sort((a,b)=>score(b)-score(a)||a.rank.categoryRank-b.rank.categoryRank||a.recipe.name.localeCompare(b.recipe.name));
   const pick=possible[0],old=plan[date]?.[meal];
   next[date][meal]=pick.recipe.id;nextAuto[date][meal]=pick.recipe.id;
   register(date,pick);
   if(old!==pick.recipe.id)changes.push({date,meal,from:old||null,to:pick.recipe.id});
  }
 }
 return {plan:next,auto:nextAuto,manual:nextManual,changes,dates:ordered};
}

// Rebuild only when the actual eligible recipe pool or reviewed ranking order
// changes, not on inventory edits, rearranged input, prices, or calorie estimates.
export function rankedPlanRevision(recipes,profileFor=rankedMealProfile){
 const entries=recipes.map(r=>r?.id?profileFor(r):null).filter(Boolean).map(p=>[
  p.recipe.id,seniorRecipeSignature(p.recipe),p.rank.rank,p.rank.group,p.rank.categoryRank,p.rank.groupRank
 ]).sort((a,b)=>String(a[0]).localeCompare(String(b[0])));
 return stableRevision(entries);
}
export function rankedAutoRefreshDates({plan={},auto={},today,dates=rollingMealDates()}={}){
 return [...new Set([...dates.filter(d=>d>=today),...Object.keys(auto).filter(date=>/^\d{4}-\d{2}-\d{2}$/.test(date)&&date>=today&&MEAL_TYPES.some(meal=>plan[date]?.[meal]&&plan[date][meal]===auto[date]?.[meal]))])].sort();
}
