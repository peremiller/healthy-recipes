import assert from "node:assert/strict";
import {ALL_SENIOR_RECIPES,isSeniorMealCandidate} from "../lib/senior-recipes.mjs";
import {PREFERENCE_RULES,preferenceAlternativeFor,hasMilkIngredient,hasArrozCaldo} from "../lib/preference-alternatives.mjs";
import {hasChickenIngredient,occasionTagsFor} from "../lib/festive-occasions.mjs";
const recipes=ALL_SENIOR_RECIPES.map((r,i)=>({...r,id:String(i)}));
for (const rule of PREFERENCE_RULES) {
 const matching=recipes.filter(isSeniorMealCandidate).filter(rule.matches);
 assert.ok(matching.length);
 for (const r of matching) {
  const pool=recipes.filter(a=>a.cat===r.cat&&isSeniorMealCandidate(a));
  for (const left of pool) for (const right of pool) {
   const alt=preferenceAlternativeFor({date:"2026-12-24",meal:r.cat,currentItem:r,recipes,plan:{"2026-12-23":{[r.cat]:left.id},"2026-12-25":{[r.cat]:right.id}},rule});
   assert.ok(alt, r.name);
   assert.equal(alt.cat,r.cat);
   assert.ok(isSeniorMealCandidate(alt));
   assert.ok(!hasMilkIngredient(alt)&&!hasArrozCaldo(alt));
   assert.ok(![r.id,left.id,right.id].includes(alt.id));
  }
 }
 console.log(rule.key,matching.length,"eligible recipes; all adjacent-day combinations passed");
}
assert.ok(hasMilkIngredient({ingredients:[{name:"evaporated milk"}]}));
assert.ok(!hasMilkIngredient({ingredients:[{name:"milkfish"},{name:"cream dory"},{name:"peanut butter"}]}));
assert.ok(hasChickenIngredient({ingredients:[{name:"unsalted chicken broth"}]}));
assert.ok(!hasChickenIngredient({ingredients:[{name:"chickpeas"}]}));
assert.ok(recipes.filter(hasChickenIngredient).every(r=>!occasionTagsFor(r).includes("media-noche")));
assert.equal(recipes.filter(r=>occasionTagsFor(r).includes("media-noche")).length,47);
assert.equal(recipes.filter(r=>occasionTagsFor(r).includes("birthday")).length,59);
