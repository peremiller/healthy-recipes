import { isSeniorMealCandidate } from './senior-recipes.mjs';
const nameOf = i => String(Array.isArray(i)?i[2]:i?.name||'').toLowerCase();
export const hasArrozCaldo = r => /\barroz[\s-]+caldo\b/i.test(r?.name||'') || (r?.aliases||[]).some(a=>/\barroz[\s-]+caldo\b/i.test(a));
// Match all explicit animal/plant milks, and dairy-derived ingredients; do not
// confuse milkfish, cream dory or peanut butter with dairy milk.
export const hasMilkIngredient = r => (r?.ingredients||[]).some(i=>{
 const n=nameOf(i);return /\b(milk|yogurt|yoghurt|whey|casein|cheese|buttermilk|ghee|lactose)\b/.test(n)||(/\bcream\b/.test(n)&&!/\bcream dory\b/.test(n))||(/\bbutter\b/.test(n)&&!/\b(peanut|almond|nut|seed|cashew|sunflower) butter\b/.test(n));
});
export const PREFERENCE_RULES=[{key:'arroz-caldo',label:'Arroz caldo alternative',matches:hasArrozCaldo},{key:'milk',label:'Milk-free ingredient alternative',matches:hasMilkIngredient}];
export function preferenceAlternativeFor({date='',meal,currentItem,recipes=[],plan={},rule}){
 if(!currentItem||!rule?.matches(currentItem))return null;
 const days=date?[-1,0,1].map(offset=>{const d=new Date(`${date}T12:00:00`);d.setDate(d.getDate()+offset);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}):[];
 const blocked=new Set([currentItem.id,...days.flatMap(day=>Object.values(plan[day]||{}))]);
 const candidates=recipes.filter(r=>r?.id&&r.cat===meal&&isSeniorMealCandidate(r)&&!blocked.has(r.id)&&!hasArrozCaldo(r)&&!hasMilkIngredient(r));
 const protein=['vegetarian','fish','chicken'].find(tag=>currentItem.tags?.includes(tag));
 candidates.sort((a,b)=>Number(b.tags?.includes(protein))-Number(a.tags?.includes(protein))||Math.abs(a.cal-currentItem.cal)-Math.abs(b.cal-currentItem.cal)||a.name.localeCompare(b.name));
 return candidates[0]||null;
}
