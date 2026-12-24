import {isCuratedSeniorRecipe, refluxConsiderations, ALL_SENIOR_RECIPES} from "./senior-recipes.mjs";

import {extendEditorialRows,recipeRole,preliminaryRecipeAssessment,isSaladLike} from "./recipe-intake.mjs";

// Editorial meal-selection order for this specific set of original recipes.
// Not a validated GERD risk score, nutrient analysis, or medical recommendation.
// Rank favors mild cooking, lean protein and balanced main dishes. Side dishes
// and desserts are not less healthy simply because they serve a different role.
const baseRows = [
 ["Steamed Tilapia Brown Rice and Sayote Salad","Main","Lean fish protein, whole-grain rice and tender sayote and carrot. Steaming and a small amount of oil avoid a rich dressing.","Check for bones; use tender rice and vegetables. Fish allergy or individual intolerance changes the choice."],
 ["Warm Kalabasa Tofu and Quinoa Salad","Main","Plant protein, fiber-rich quinoa and soft squash; mild herbs and a small amount of olive oil.","Choose plain calcium-set tofu when available. Soy or fiber may not agree with everyone."],
 ["Steamed Kamote Pechay and Tofu Salad","Main","Tofu, sweet potato and leafy greens provide protein, fiber and a variety of nutrients with gentle steaming.","Remove tough pechay stems and cook until tender; check soy tolerance."],
 ["Poached Dory Potato and Pechay Salad","Main","Poached white fish, tender potato and leafy vegetables provide protein and energy with no acidic sauce.","Check fish for bones and packaged fillets for added salt or seasoning. Fish allergy requires an alternative."],
 ["Soft Potato Egg and Sayote Salad","Main","Fully cooked eggs provide protein; soft potato, sayote and carrot make a nourishing salad without mayonnaise.","If eggs or their fat content trigger symptoms, choose a tolerated tofu or white-fish salad."],
 ["Mild Whole-Wheat Macaroni and Tofu Salad","Main","Whole-wheat pasta, tofu and cooked vegetables combine grain fiber, protein and energy with no creamy dressing.","Cook pasta until soft; a substantial portion or extra fiber may be uncomfortable for some people."],
 ["Baked Salmon Quinoa and Green Bean Salad","Main","Salmon supplies protein and omega-3 fats; quinoa and cooked vegetables add fiber.","Salmon is naturally higher in fat, which may trigger reflux for some; green beans may cause gas. Check for bones."],
 ["Warm Lentil Carrot and Zucchini Salad","Side","Soft lentils supply plant protein and fiber alongside tender vegetables.","Lentils may cause gas or bloating. Serve alongside a tolerated main, rather than replacing a full meal."],
 ["Papaya Pear Banana and Silken Tofu Salad","Dessert or snack","Soft fruit provides fiber and micronutrients; silken tofu adds some protein without a dairy dressing.","Use ripe fruit and plain ready-to-eat tofu; check individual fruit and soy tolerance. Keep chilled until served."],
 ["Gentle Papaya Pear Yogurt Salad","Dessert or snack","Soft fruit and plain yogurt contribute fiber, protein and calcium.","Choose plain pasteurized lower-fat yogurt if tolerated. Dairy, yogurt acidity or lactose may cause symptoms for some; choose the tofu fruit salad if needed."]
];
const saladDefinitions=ALL_SENIOR_RECIPES.filter(isSaladLike);
const oldCourses=new Map(baseRows.map(([n,c])=>[n,c]));
const saladRole=r=>{const role=recipeRole(r);return role==="meal"?"meal":role==="side"?"snack":"side";};
export const SALAD_RANKING = Object.freeze(extendEditorialRows(baseRows.map(([name,course,b,c])=>[name,b,c]),saladDefinitions,saladRole).map(([name,benefits,cautions,provenance],index)=>Object.freeze({name,course:oldCourses.get(name)||(recipeRole(saladDefinitions.find(r=>r.name===name))==="meal"?"Main":recipeRole(saladDefinitions.find(r=>r.name===name))==="side"?"Side":"Dessert or snack"),benefits,cautions,provenance:provenance||"editorial",rank:index+1})));
const assessments=new Map(SALAD_RANKING.map(r=>[r.name.toLowerCase(),r]));
export const isSaladRecipe = recipe => /\bsalads?\b/i.test(recipe?.name||"") || (recipe?.tags||[]).some(t=>/^salads?$/i.test(t));
export function saladAssessment(recipe) {
 if(!isSaladRecipe(recipe)||!isCuratedSeniorRecipe(recipe))return null;
 return assessments.get(recipe.name.trim().toLowerCase())||null;
}
export function rankSalads(recipes) {
 return recipes.filter(isSaladRecipe).map(recipe=>({recipe,assessment:saladAssessment(recipe),flags:refluxConsiderations(recipe)}))
 .sort((a,b)=>(a.assessment?.rank??Infinity)-(b.assessment?.rank??Infinity)||a.recipe.name.localeCompare(b.recipe.name));
}
