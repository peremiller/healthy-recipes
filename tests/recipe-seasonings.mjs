import assert from 'node:assert/strict';
import {ALL_SENIOR_RECIPES as recipes, LEGACY_SENIOR_RECIPES as originals, migrateRecipeSeasoning, isCuratedSeniorRecipe, isSeniorMealCandidate} from '../lib/senior-recipes.mjs';
import {recipeSeasoningProfile,SEASONING_REVISED_NAMES} from '../lib/recipe-seasonings.mjs';
import {ingredientVisual,ingredientGuidance} from '../lib/grocery-guidance.mjs';
import {herbSeasoning} from '../lib/herb-seasonings.mjs';
import {resolveRecipeVisual} from '../lib/recipe-photos.mjs';
import {priceIngredient,priceRecipe,PRICE_SOURCES,newYearBudget} from '../lib/new-year-prices.mjs';
import {newYearMenu,newYearGroceries} from '../lib/new-year-plan.mjs';
import {birthdayMenu} from '../lib/birthday-plan.mjs';
const asObject=r=>({...r,ingredients:r.ingredients.map(([qty,unit,name])=>({qty,unit,name}))});
assert.equal(recipes.length,75);assert.equal(SEASONING_REVISED_NAMES.length,28);
let seasoned=0,plain=0;
const allHerbs=new Set();
for(const r of recipes){
 const p=recipeSeasoningProfile(r,true);
 assert.ok(isCuratedSeniorRecipe(r));assert.ok(p.note);
 if(p.status==='mild'){seasoned++;p.preferred.forEach(x=>allHerbs.add(x));}else plain++;
 assert.equal(p.caution.length,0,r.name);
 for(const [qty,unit,name] of r.ingredients){
  if(herbSeasoning(name))assert.equal(herbSeasoning(name).tier,'preferred',r.name+' '+name);
  assert.ok(ingredientVisual(name)&&ingredientGuidance(name).status==='reviewed');
  assert.ok(priceIngredient({qty,unit,name})>0);
 }
 assert.ok(priceRecipe(r)>0);assert.equal(resolveRecipeVisual(asObject(r)).status,'reviewed',r.name);
 if(p.preferred.includes('bay leaf'))assert.match(r.steps.join(' '),/remove the bay leaf before serving/i);
 const original=originals.find(o=>o.name===r.name);
 const old={...asObject(original), id:'keep-'+r.name, userNote:'keep notes', tags:[...original.tags,'favorite']};
 const updated=migrateRecipeSeasoning(old);
 assert.deepEqual(updated.ingredients,asObject(r).ingredients);
 assert.deepEqual(updated.steps,r.steps);
 assert.equal(updated.id,old.id);assert.deepEqual(updated.tags,old.tags);assert.equal(updated.userNote,old.userNote);
 assert.equal(migrateRecipeSeasoning(updated),updated);
 const edited={...old,steps:[...old.steps,'My own preparation.']};
 assert.equal(migrateRecipeSeasoning(edited),edited);assert.ok(!isCuratedSeniorRecipe(edited));
 if(SEASONING_REVISED_NAMES.includes(r.name))assert.equal(resolveRecipeVisual({...asObject(r),steps:['unapproved change']}).status,'modified-recipe');
}
assert.equal(seasoned,60);assert.equal(plain,15);assert.equal(allHerbs.size,9);
for(const mode of ['media-noche','birthday']){
 const menu=mode==='media-noche'?newYearMenu(recipes):birthdayMenu(recipes);
 const b=newYearBudget(menu,{occasion:mode});assert.ok(b.complete);
 assert.ok(b.items.some(i=>herbSeasoning(i.name)?.tier==='preferred'));
 assert.ok(b.items.every(i=>PRICE_SOURCES[i.source]));
 assert.ok(newYearGroceries(menu,{occasion:mode}).filter(i=>herbSeasoning(i.name)).every(i=>i.category==='Vegetables, herbs & mushrooms'));
}
const archived=recipeSeasoningProfile({ingredients:[{name:'garlic'},{name:'soy sauce'}]},false);
assert.equal(archived.status,'archived');assert.deepEqual(archived.caution,['garlic','soy sauce']);
console.log('PASS 75 recipes: 60 mild-herb dishes, 15 naturally flavored, 28 exact revisions, 9 herbs, prices/images, old signature migration and archive protection');
