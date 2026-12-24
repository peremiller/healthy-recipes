import assert from "node:assert/strict";
import {ALL_SENIOR_RECIPES} from "../lib/senior-recipes.mjs";
import {newYearMenu,rankNewYearRecipes,NEW_YEAR_RESTAURANTS} from "../lib/new-year-plan.mjs";
import {newYearBudget,priceRecipe,priceIngredient,restaurantEstimate,PRICE_SOURCES} from "../lib/new-year-prices.mjs";
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} vs ${b}`);
for(const settings of [{},{vegetarian:true},{milkFree:true},{vegetarian:true,milkFree:true}]){
 const menu=newYearMenu(ALL_SENIOR_RECIPES,settings);
 for(const recipe of [...menu.flatMap(s=>s.options),...rankNewYearRecipes(ALL_SENIOR_RECIPES,settings).map(x=>x.recipe)]){
  assert.ok(priceRecipe(recipe)>0,recipe.name);
  for(const [qty,unit,name] of recipe.ingredients)assert.ok(priceIngredient({qty,unit,name})>0,name);
 }
 const base=newYearBudget(menu),dinner=newYearBudget(menu,{scope:"dinner"});
 near(base.required,menu.reduce((sum,s)=>sum+priceRecipe(s.recipe)*s.servings,0));
 near(dinner.required,menu.filter(s=>s.group==="dinner").reduce((sum,s)=>sum+priceRecipe(s.recipe)*s.servings,0));
 near(base.required,base.missing);assert.ok(base.basket>=base.missing);
 assert.ok(base.items.every(i=>PRICE_SOURCES[i.source]&&i.unitPrice>0));
 const full=newYearBudget(menu,{onHand:i=>i.qty*2});near(full.required,base.required);near(full.missing,0);near(full.basket,0);
 const half=newYearBudget(menu,{onHand:i=>i.qty/2});near(half.missing,base.required/2);assert.ok(half.basket>=half.missing&&half.basket<=base.basket+1e-8);
 near(newYearBudget(newYearMenu(ALL_SENIOR_RECIPES,{...settings,guests:8})).required,base.required*2);
}
assert.equal(priceIngredient({qty:1,unit:"cup",name:"unknown"}),null);
assert.equal(priceIngredient({qty:1,unit:"bottle",name:"egg"}),null);
for(const p of NEW_YEAR_RESTAURANTS){const a=restaurantEstimate(p.name,4),b=restaurantEstimate(p.name,8);assert.ok(a.url.startsWith("https://"));assert.equal(a.groupLow,a.low*4);assert.equal(b.groupHigh,a.groupHigh*2);assert.equal(a.mealLow,a.groupLow+600);assert.equal(a.mealHigh,a.groupHigh+1200);}
console.log("PASS complete recipe price coverage, ingredient totals, scope, scaling, inventory and package estimates, restaurant estimates.");
