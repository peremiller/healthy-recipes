import assert from 'node:assert/strict';
import { SALMON_RECIPES,ALL_SENIOR_RECIPES,isSeniorMealCandidate,refluxConsiderations } from '../lib/senior-recipes.mjs';
import { occasionTagsFor,hasChickenIngredient } from '../lib/festive-occasions.mjs';
import { newYearMenu,rankNewYearRecipes } from '../lib/new-year-plan.mjs';
import { birthdayMenu } from '../lib/birthday-plan.mjs';
import { newYearBudget,priceRecipe } from '../lib/new-year-prices.mjs';
import { hasMilkIngredient } from '../lib/preference-alternatives.mjs';
import { resolveRecipeVisual } from '../lib/recipe-photos.mjs';
import { ingredientVisual,ingredientGuidance } from '../lib/grocery-guidance.mjs';
assert.equal(SALMON_RECIPES.length,6);
const all=ALL_SENIOR_RECIPES.filter(r=>r.ingredients.some(i=>i[2]==='boneless salmon fillet'));
assert.equal(all.length,8);
for(const r of all){
 assert.ok(isSeniorMealCandidate(r));
 assert.ok(!hasChickenIngredient(r)&&!hasMilkIngredient(r));
 assert.deepEqual(occasionTagsFor(r),['media-noche','birthday']);
 assert.ok(refluxConsiderations(r).some(c=>c.includes('Salmon is naturally higher in fat')));
 assert.ok(r.steps.join(' ').includes('63°C'));
 assert.ok(!refluxConsiderations(r).some(c=>/Acidic|Coffee|Spicy|Mint|Alcohol/.test(c)));
 assert.ok(priceRecipe(r)>0);
 assert.ok(r.ingredients.every(i=>ingredientVisual(i[2])&&ingredientGuidance(i[2]).status==='reviewed'));
 assert.equal(resolveRecipeVisual({...r,ingredients:r.ingredients.map(([qty,unit,name])=>({qty,unit,name}))}).status,'reviewed');
 for(const [make,occasion] of [[newYearMenu,'media-noche'],[birthdayMenu,'birthday']]){
   const slot=make(ALL_SENIOR_RECIPES).find(s=>s.options.some(o=>o.name===r.name));
   assert.ok(slot,r.name);
   const selection=make(ALL_SENIOR_RECIPES,{choices:{[slot.id]:r.name},guests:4});
   assert.equal(selection.find(s=>s.id===slot.id).recipe.name,r.name);
   const budget=newYearBudget(selection,{occasion});
   assert.ok(budget.complete&&budget.items.some(i=>i.name==='boneless salmon fillet'));
   assert.ok(make(ALL_SENIOR_RECIPES,{vegetarian:true}).every(s=>s.options.every(o=>!o.tags.includes('fish'))));
 }
 assert.ok(rankNewYearRecipes(ALL_SENIOR_RECIPES).some(x=>x.recipe.name===r.name));
}
console.log('PASS 8 reviewed salmon recipes, all images, source-linked prices, reflux cautions, both celebration menus and grocery integration.');
