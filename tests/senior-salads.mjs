import assert from "node:assert/strict";
import {SENIOR_SALAD_RECIPES,ALL_SENIOR_RECIPES,isCuratedSeniorRecipe,isSeniorMealCandidate,refluxConsiderations} from "../lib/senior-recipes.mjs";
import {occasionTagsFor,hasChickenIngredient} from "../lib/festive-occasions.mjs";
import {hasMilkIngredient} from "../lib/preference-alternatives.mjs";
import {resolveRecipeVisual} from "../lib/recipe-photos.mjs";
import {ingredientVisual,ingredientGuidance} from "../lib/grocery-guidance.mjs";
import {newYearMenu,rankNewYearRecipes,newYearGroceries} from "../lib/new-year-plan.mjs";
import {priceRecipe,priceIngredient,newYearBudget} from "../lib/new-year-prices.mjs";

assert.equal(SENIOR_SALAD_RECIPES.length,9);
assert.equal(SENIOR_SALAD_RECIPES.filter(r=>r.tags.includes("vegetarian")).length,6);
assert.equal(SENIOR_SALAD_RECIPES.filter(r=>r.tags.includes("fish")).length,3);
const cells=new Set();
for(const r of SENIOR_SALAD_RECIPES){
 assert.ok(isCuratedSeniorRecipe(r));
 assert.ok(r.tags.includes("salad"));
 assert.ok(occasionTagsFor(r).includes("media-noche")&&occasionTagsFor(r).includes("birthday"));
 assert.ok(!hasChickenIngredient(r)&&!hasMilkIngredient(r));
 assert.ok(!refluxConsiderations(r).some(x=>/Acidic|Coffee|Mint|Spicy|Alcohol|Onion/.test(x)),r.name);
 const ing=r.ingredients.map(([qty,unit,name])=>({qty,unit,name}));
 assert.ok(ing.every(i=>i.qty>0&&!!ingredientVisual(i.name)&&ingredientGuidance(i.name).status==="reviewed"&&priceIngredient(i)>0),r.name);
 assert.ok(priceRecipe(r)>0);
 const visual=resolveRecipeVisual({...r,ingredients:ing});assert.equal(visual.status,"reviewed",r.name);
 assert.equal(resolveRecipeVisual({...r,ingredients:ing,steps:["modified"]}).status,"modified-recipe");
 cells.add(visual.src+"|"+visual.column+"|"+visual.row);
 if(r.tags.includes("fish")) assert.match(r.steps.join(" "),/63°C/);
 if(r.ingredients.some(i=>i[2]==="egg")) assert.match(r.steps.join(" "),/whites and yolks are firm/);
 if(r.tags.includes("accompaniment")) assert.ok(!isSeniorMealCandidate(r));
 const slot=newYearMenu(ALL_SENIOR_RECIPES).filter(s=>s.group==="dinner").find(s=>s.options.includes(r));assert.ok(slot,r.name);
 const menu=newYearMenu(ALL_SENIOR_RECIPES,{choices:{[slot.id]:r.name},guests:5});
 assert.equal(menu.find(s=>s.id===slot.id).recipe.name,r.name);
 assert.ok(newYearBudget(menu,{scope:"dinner"}).complete);
 assert.ok(newYearGroceries(menu).every(i=>ingredientVisual(i.name)));
}
assert.equal(cells.size,9);
const rankings=rankNewYearRecipes(ALL_SENIOR_RECIPES);
assert.equal(rankings.filter(x=>x.recipe.tags.includes("salad")||/\bsalad\b/i.test(x.recipe.name)).length,10);
assert.ok(rankNewYearRecipes(ALL_SENIOR_RECIPES,{vegetarian:true,milkFree:true}).filter(x=>SENIOR_SALAD_RECIPES.includes(x.recipe)).length===6);
console.log("PASS 9 unique festive salads: curated, chicken and milk ingredient exclusions, recipe illustrations, grocery coverage, pricing, dinner options and preparation checks.");
