import assert from 'node:assert/strict';
import {ALL_SENIOR_RECIPES,isSeniorMealCandidate} from '../lib/senior-recipes.mjs';
import {MEAL_TYPES,rollingMealDates,fillRollingMealPlan} from '../lib/meal-plan.mjs';
import {mealRankAssessment} from '../lib/meal-ranking.mjs';
import {fillRankedMealPlan,rankedPlanStats,planSlotSource,rankedMealProfile} from '../lib/ranked-meal-plan.mjs';
const recipes=ALL_SENIOR_RECIPES.map((r,i)=>({...r,id:String(i+1),ingredients:r.ingredients.map(([qty,unit,name])=>({qty,unit,name}))}));
const byId=new Map(recipes.map(r=>[r.id,r]));
const dates=rollingMealDates(new Date(2026,11,24));
const a=fillRankedMealPlan({recipes,dates});
const b=fillRankedMealPlan({recipes:[...recipes].reverse(),dates});
assert.deepEqual(a.plan,b.plan,'Deterministic independently of catalog ordering');
const stats=rankedPlanStats(a.plan,recipes,dates);
const legacy=fillRollingMealPlan({recipes,eligible:isSeniorMealCandidate,currentDate:new Date(2026,11,24)});
const legacyStats=rankedPlanStats(legacy.plan,recipes,dates);
assert.equal(stats.count,112);assert.ok(stats.unique>=40);assert.ok(stats.topHalf>=76,JSON.stringify(stats));
assert.ok(stats.topHalf>legacyStats.topHalf,'prioritizes ranks better than alphabetical/round-robin coverage');
assert.equal(stats.fruitDays,28);assert.equal(stats.calciumDays,28);
assert.ok(stats.vegetables.length>=10);
assert.equal(new Set(dates.flatMap(d=>Object.values(a.plan[d]).map(id=>rankedMealProfile(byId.get(id))).filter(p=>p.protein==="fish").map(p=>p.source))).size,7);
for(let i=0;i<dates.length;i++){
 const day=a.plan[dates[i]],profiles=MEAL_TYPES.map(m=>rankedMealProfile(byId.get(day[m])));
 for(const meal of MEAL_TYPES){
  const r=byId.get(day[meal]);assert.ok(isSeniorMealCandidate(r));assert.equal(r.cat,meal);
  assert.ok(i===0||!Object.values(a.plan[dates[i-1]]).includes(day[meal]));
  assert.ok(mealRankAssessment(r));assert.equal(planSlotSource(a.plan,a.auto,a.manual,dates[i],meal),'ranked');
 }
 assert.ok(new Set(profiles.slice(0,3).map(p=>p.protein)).size>=2);
}
for(let i=0;i<28;i+=7){
 const week=rankedPlanStats(a.plan,recipes,dates.slice(i,i+7));
 assert.ok(week.unique>=24&&week.topHalf>=15&&week.proteinTypes.includes('fish')&&week.proteinTypes.includes('chicken')&&week.proteinTypes.includes('soy'));
}
const date=dates[3],manual={ [date]:{lunch:a.plan[date].lunch}};
const keep=fillRankedMealPlan({plan:a.plan,auto:a.auto,manual,recipes,dates,refresh:true,replaceSaved:true});
assert.equal(keep.plan[date].lunch,a.plan[date].lunch);
assert.equal(planSlotSource(keep.plan,keep.auto,keep.manual,date,'lunch'),'manual');
assert.deepEqual(fillRankedMealPlan({plan:a.plan,recipes,dates}).plan,a.plan,'legacy saved plan unchanged unless explicitly refreshed');
const saved={ [date]:{dinner:a.plan[date].dinner}};
const noReplace=fillRankedMealPlan({plan:saved,recipes,dates:[date],refresh:true});
assert.equal(noReplace.plan[date].dinner,saved[date].dinner);
const explicit=fillRankedMealPlan({plan:legacy.plan,recipes,dates,refresh:true,replaceSaved:true});
assert.ok(explicit.changes.length>0);
assert.ok(rankedPlanStats(explicit.plan,recipes,dates).topHalf>legacyStats.topHalf);
const noCal=fillRankedMealPlan({recipes:recipes.map(r=>({...r,cal:10000-r.cal})),dates});
assert.deepEqual(a.plan,noCal.plan,'no calorie-based ranking');
const archive={id:'archive',name:'Tomato pizza',cat:'dinner',ingredients:[],steps:[],tags:[]};
const reduced=fillRankedMealPlan({recipes:[archive,recipes.find(r=>r.cat==='snack'&&isSeniorMealCandidate(r))],dates:dates.slice(0,2)});
assert.equal(reduced.plan[dates[0]].dinner,undefined);assert.equal(reduced.plan[dates[1]].snack,undefined);
console.log('PASS ranked planning: '+stats.topHalf+' / 112 top-half selections vs '+legacyStats.topHalf+' prior; '+stats.unique+' distinct recipes; fruit/calcium options 28 days each, 13 vegetables; deterministic, no adjacent repeat, manual and saved choice guards, role and archive protections.');

// App boot migration checks: exact old generated defaults may be safely updated;
// an unknown or user-modified older plan cannot be classified and stays saved.
const storage=new Map(),appElement={innerHTML:""};
globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
globalThis.history={pushState(){},replaceState(){}};
globalThis.window={location:{pathname:'/planner'},matchMedia:()=>({matches:false}),addEventListener(){},scrollTo(){},confirm:()=>true};
globalThis.document={title:'',addEventListener(){},body:{classList:{add(){},remove(){}},style:{}},querySelector:s=>s==='#app'?appElement:null,querySelectorAll:()=>[],createElement:()=>({classList:{add(){},remove(){}},style:{},remove(){},click(){}})};
let serial=0;
async function load(){await import('../app.js?rank-plan-test='+serial++);return JSON.parse(storage.get('nourishplan.v2'))}
const fresh=await load();
const old={...fresh,plan:fillRollingMealPlan({recipes:fresh.recipes,eligible:isSeniorMealCandidate}).plan};
delete old.rankedPlanVersion;delete old.rankedPlanAuto;delete old.rankedPlanManual;
storage.set('nourishplan.v2',JSON.stringify(old));
const upgraded=await load(),now=new Date(),today=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
assert.ok(upgraded.rankedPlanUndo.changes.length>0);
for(const d of Object.keys(old.plan).filter(d=>d<today))assert.deepEqual(upgraded.plan[d],old.plan[d]);
assert.deepEqual(upgraded.inventory,old.inventory);
assert.deepEqual(upgraded.checked,old.checked);
const unknown=structuredClone(old);
const chosen=unknown.recipes.find(r=>r.name==='Baked Salmon Quinoa and Green Bean Salad');
unknown.plan[today].dinner=chosen.id;
storage.set('nourishplan.v2',JSON.stringify(unknown));
const protectedPlan=await load();
assert.deepEqual(protectedPlan.plan,unknown.plan);
assert.equal(planSlotSource(protectedPlan.plan,protectedPlan.rankedPlanAuto,protectedPlan.rankedPlanManual,today,'dinner'),'saved');
console.log('PASS exact legacy default upgrade, past preservation, inventory preservation and unknown saved-plan protection.');
