import assert from 'node:assert/strict';
import {ALL_SENIOR_RECIPES,isCuratedSeniorRecipe} from '../lib/senior-recipes.mjs';
import {hasChickenIngredient,occasionTagsFor} from '../lib/festive-occasions.mjs';
import {hasArrozCaldo,hasMilkIngredient} from '../lib/preference-alternatives.mjs';
import {resolveRecipeVisual} from '../lib/recipe-photos.mjs';
import {ingredientVisual} from '../lib/grocery-guidance.mjs';
import {NEW_YEAR_SLOTS,newYearMenu,newYearSettings,newYearGroceries,isNewYearRecipe,rankNewYearRecipes,NEW_YEAR_RESTAURANTS} from '../lib/new-year-plan.mjs';
const recipes=ALL_SENIOR_RECIPES.map(r=>({...r,ingredients:r.ingredients.map(([qty,unit,name])=>({qty,unit,name})),visualMode:"auto"}));
const base=newYearMenu(recipes);
assert.equal(base.length,10);
assert.equal(base.filter(s=>s.group==='day').length,3);
assert.equal(base.filter(s=>s.group==='dinner').length,7);
for(const settings of [{},{vegetarian:true},{milkFree:true},{vegetarian:true,milkFree:true}]){
 const menu=newYearMenu(recipes,settings);
 for(const slot of menu){
  assert.ok(slot.recipe);
  for(const r of slot.options){
   assert.ok(isCuratedSeniorRecipe(r));
   assert.ok(isNewYearRecipe(r));
   assert.ok(!hasChickenIngredient(r));
   assert.equal(resolveRecipeVisual(r).status,'reviewed',r.name);
   if(slot.group==='dinner')assert.ok(occasionTagsFor(r).includes('media-noche'));
   if(settings.vegetarian)assert.ok(r.tags.includes('vegetarian'));
   if(settings.milkFree)assert.ok(!hasMilkIngredient(r));
   if(hasMilkIngredient(r)||hasArrozCaldo(r))assert.ok(slot.options.some(a=>!hasMilkIngredient(a)&&!hasArrozCaldo(a)),r.name);
   const changed=newYearMenu(recipes,{...settings,choices:{[slot.id]:r.name}});
   assert.equal(changed.find(s=>s.id===slot.id).recipe.name,r.name);
  }
 }
 for(const item of newYearGroceries(menu)){assert.ok(ingredientVisual(item.name),item.name);assert.doesNotMatch(item.name,/\b(chicken|poultry|manok)\b/i);}
}
const malicious=newYearMenu(recipes,{choices:{main:'Herb-Baked Chicken and Kamote'}});
assert.equal(malicious.find(s=>s.id==='main').recipe.name,'Baked Cod with Kalabasa and Quinoa');
assert.ok(!isNewYearRecipe({...base[0].recipe,ingredients:[...base[0].recipe.ingredients,[1,'cup','chicken broth']]}));
const scaled=newYearMenu(recipes,{guests:8});assert.ok(scaled.every((s,i)=>s.servings===base[i].servings*2));
const items=newYearGroceries(base), doubled=newYearGroceries(scaled);
assert.equal(items.length,doubled.length);
items.forEach((item,i)=>assert.ok(Math.abs(item.qty*2-doubled[i].qty)<1e-9,item.name));
const dinnerOnly=newYearGroceries(base,{scope:'dinner'});
assert.ok(dinnerOnly.length<items.length);
for(const cfg of [null,{guests:0},{guests:99},{guests:"bad"},{batches:{main:1000,unknown:100}}]){const settings=newYearSettings(cfg||{});assert.ok(settings.guests>=1&&settings.guests<=20);}
const ranked=rankNewYearRecipes(recipes);
assert.equal(ranked.length,recipes.filter(r=>occasionTagsFor(r).includes("media-noche")).length);
assert.equal(new Set(ranked.map(x=>x.recipe.name)).size,ranked.length);
assert.ok(ranked.every(x=>x.score>=0&&x.score<=9&&!hasChickenIngredient(x.recipe)&&occasionTagsFor(x.recipe).includes('media-noche')));
assert.ok(ranked.every((x,i)=>i===0||ranked[i-1].score>=x.score));
const plant=rankNewYearRecipes(recipes,{vegetarian:true,milkFree:true});assert.ok(plant.length&&plant.every(x=>x.recipe.tags.includes('vegetarian')&&!hasMilkIngredient(x.recipe)));
assert.ok(NEW_YEAR_RESTAURANTS.length>=5);
assert.ok(NEW_YEAR_RESTAURANTS.every(p=>p.menu.startsWith('https://')&&p.source.startsWith('https://')&&!/\bchicken\b/i.test(p.dish)));
console.log('PASS all 10 default slots, 4 dietary modes, signature/visual protection, exact grocery scaling, 53 ranked recipes and source-linked dining leads.');
