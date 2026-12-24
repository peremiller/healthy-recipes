// Editorial meal-selection order for the exact reviewed NourishPlan recipes.
// It is neither a nutrient analysis nor a validated GERD/weight-loss score.
// Order favors adequate protein, produce, nourishing grains/root crops,
// gentle preparation and fewer foreseeable tolerance considerations. The
// overall ordering puts complete meals before their accompaniments; a lower
// position does not mean the dish is unhealthy or should be avoided.
import {isCuratedSeniorRecipe, refluxConsiderations, ALL_SENIOR_RECIPES} from './senior-recipes.mjs';
import {occasionTagsFor} from './festive-occasions.mjs';
import {recipeSeasoningProfile} from './recipe-seasonings.mjs';

export const MEAL_RANKING_SOURCES=Object.freeze({
 reflux:'https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults/eating-diet-nutrition',
 olderAdults:'https://www.nia.nih.gov/health/healthy-eating-nutrition-and-diet/healthy-meal-planning-tips-older-adults',
 weight:'https://www.niddk.nih.gov/health-information/weight-management/adult-overweight-obesity/eating-physical-activity',
 foodSafety:'https://www.foodsafety.gov/people-at-risk/older-adults'
});
export const MEAL_RANK_GROUPS=Object.freeze([
 {id:'meal',label:'Complete meals',description:'Breakfasts, lunches and dinners that include a substantial protein source, produce and a nourishing energy source.'},
 {id:'snack',label:'Snacks & desserts',description:'Complement meals and appetite; not substitutes for a balanced main meal.'},
 {id:'side',label:'Sides',description:'Pair with a tolerated protein and other foods as needed.'},
 {id:'sauce',label:'Sauces',description:'Use as part of a complete meal, not by themselves.'},
 {id:'drink',label:'Drinks',description:'Hydration and complementary nourishment; do not replace meals with beverages.'}
]);
export const MEAL_RANK_FILTERS=Object.freeze([
 ['all','All roles'],['meal','Complete meals'],['breakfast','Breakfast'],['lunch','Lunch'],['dinner','Dinner'],
 ['snack','Snacks & desserts'],['side','Sides'],['sauce','Sauces'],['drink','Drinks']
]);
// Each row explains the specific food combination and one or more relevant
// limitations. No lower-calorie bonus, invented macros or promised health outcome.
const rankedRows=[
 ['Steamed Tilapia with Sayote and Brown Rice','Steamed lean fish provides protein; soft sayote, carrot and whole-grain rice provide variety and sustained nourishment.','Check for fine bones, fish allergy and personal grain tolerance.'],
 ['Mild Chicken Tinola with Sayote and Rice','Skinless chicken, soft sayote, malunggay and brown rice make a gently simmered, balanced meal with unsalted broth.','Use the unsalted broth; serve soup and rice in comfortable amounts. Cook chicken thoroughly.'],
 ['Vegetarian Tinola with Rice','Tofu protein, malunggay, sayote and whole-grain rice make a mild, soft plant-based meal; bay leaf replaces ginger.','Choose plain tofu; remove the whole bay leaf before serving. Soy and large broth portions may not suit everyone.'],
 ['Steamed Lapu-Lapu with Patola and Rice','Lean steamed fish, patola, carrots and brown rice provide protein, cooked vegetables and fiber.','Check carefully for bones; omit dill if personally triggering.'],
 ['Chicken Quinoa Pechay Bowl','Skinless chicken supplies protein and quinoa supplies grain-like fiber; cooked greens and carrots add nutrients.','Cook greens until tender and shred chicken if needed; adjust texture to chewing ability.'],
 ['Steamed Tilapia Brown Rice and Sayote Salad','Lean fish, steamed vegetables and brown rice provide a complete warm salad without an acidic dressing.','Check for bones; use tender rice and vegetables and avoid added acidic dressing.'],
 ['Baked Cod with Kalabasa and Quinoa','Lean cod, soft squash, quinoa and carrots offer protein, fiber and a variety of nutrients without deep frying.','Avoid overbaking and check for bones; use tender quinoa.'],
 ['Soft Tofu and Malunggay Breakfast Rice','Soy protein, soft leafy greens, carrot and brown rice make a savory breakfast with a little olive oil.','Use plain tofu and finely prepared leaves; check soy and fiber tolerance.'],
 ['Chicken and Kalabasa Rice Bowl','Skinless chicken with squash, pechay and brown rice provides protein, vegetables and whole-grain energy.','Keep chicken moist and greens tender; no salty marinade is needed.'],
 ['Steamed Fish Rice and Malunggay Porridge','Lean tilapia, softened whole-grain rice and vegetables make a moist breakfast with protein.','Check fish for bones, cook rice until soft and choose a comfortable bowl size.'],
 ['Vegetarian Arroz Caldo with Tofu','Firm tofu, soft rice, carrot and malunggay supply plant protein and cooked produce in a mild broth.','Use unsalted broth and cook rice thoroughly; soy and large broth portions may trigger symptoms for some.'],
 ['Warm Kalabasa Tofu and Quinoa Salad','Soft squash, plain tofu and quinoa give plant protein, fiber and nourishing energy without acidic dressing.','Calcium-set tofu is an option if the label confirms it; check soy and fiber tolerance.'],
 ['Chicken Arroz Caldo with Carrot','Skinless chicken, cooked rice, carrot and malunggay make a protein-containing soft porridge.','Shred fully cooked chicken, avoid salty seasoning and adjust soup volume to tolerance.'],
 ['Steamed Egg and Tofu Custard Rice Plate','Eggs and silken tofu supply protein; brown rice, carrot and pechay round out the soft steamed plate.','Cook custard until set; choose tolerated egg and soy ingredients.'],
 ['Tofu and Quinoa Stuffed Zucchini','Tofu, quinoa, zucchini and carrot combine protein, cooked produce and fiber in a tender baked dish.','Bake until zucchini is soft; check soy tolerance and avoid extra oil.'],
 ['Herb-Baked Chicken and Kamote','Skinless chicken, sweet potato and sayote provide protein, nourishing starch and cooked vegetables.','Bake chicken safely without drying it out; avoid a heavy or spicy sauce.'],
 ['Soft Egg Pechay Pandesal','Fully cooked eggs, whole-wheat pandesal, pechay and papaya offer a varied breakfast.','Choose a soft, lower-sodium bread and check individual egg tolerance.'],
 ['Creamy Kamote Egg Breakfast Bowl','Steamed sweet potato, egg, fortified soy milk and pear combine protein, carbohydrate and fruit.','Check soy and egg tolerance; fortified soy milk is optional only if a suitable replacement is planned.'],
 ['Soft Chicken and Egg Breakfast Rice','Chicken and egg supply protein; brown rice and pechay make a balanced savory breakfast.','Cook egg and chicken thoroughly; keep the preparation moist and not oily.'],
 ['Chicken and Vegetable Oat Patties','Lean chicken, oats, carrots, greens and rice offer protein, whole grains and produce in baked patties.','Soften patties and cook the center fully; avoid a crispy or dry texture.'],
 ['Chicken Kalabasa and Barley Soup','Chicken, barley, squash and carrot combine protein, grain fiber and cooked produce in unsalted broth.','Barley contains gluten and may cause bloating for some; adjust soup volume.'],
 ['Gentle Tilapia and Patola Misua Soup','Lean fish, patola, carrots and tender noodles offer protein, energy and soft cooked produce.','Check fish for bones, use plain noodles and remove bay leaf. Misua may contain wheat and sodium.'],
 ['Vegetarian Misua Patola Tofu Soup','Tofu, patola, carrots and soft misua supply protein, vegetables and easy-to-chew energy.','Choose plain lower-sodium noodles and unsalted broth; remove bay leaf; check soy and wheat tolerance.'],
 ['Mild Herb-Roasted Tofu Steaks','Plain tofu, carrot, sayote and brown rice provide plant protein, produce and whole-grain fiber.','Bake until tender, remove woody herb stems and avoid extra oil.'],
 ['Chicken Fresh Lumpia with Rice','Cooked skinless chicken, soft sayote and carrot with rice and wrappers form a balanced dish.','Use plain wrappers and no acidic, garlicky or salty dipping sauce; cook chicken safely.'],
 ['Steamed Kamote Pechay and Tofu Salad','Tofu, sweet potato and soft leafy greens provide plant protein, fiber and nourishing starch.','Remove tough stems and cook vegetables until tender; check soy tolerance.'],
 ['Poached Cream Dory with Vegetable Rice','Plain white-fish fillet, vegetables and brown rice offer protein and cooked produce in a poached dish.','Cream dory is the fish name, not added cream; check fillet label for salt or additives and check for bones.'],
 ['Poached Dory Potato and Pechay Salad','Poached white fish, soft potato and greens make a moist protein-and-vegetable meal.','Use plain unseasoned fish, check for bones and avoid creamy dressing.'],
 ['Baked Tortang Talong with Rice','Baked eggplant, fully cooked eggs, brown rice and greens give protein, fiber and vegetables without frying.','Cook eggplant until soft and egg until set; some people find egg fat uncomfortable.'],
 ['Soft Potato Egg and Sayote Salad','Cooked eggs, potato, sayote and carrot provide protein, starch and vegetables without mayonnaise.','Check egg tolerance and serve soft vegetables; avoid adding rich dressing.'],
 ['Fish and Squash Whole-Wheat Pasta','Cod, squash, whole-wheat pasta and fortified soy milk give protein, fiber and a mild tomato-free sauce.','Choose plain soy milk and tender pasta; check fish, wheat and soy tolerance.'],
 ['Golden Kalabasa Mushroom Penne','Silken tofu and fortified soy milk provide plant protein; squash and whole-wheat pasta add produce and grain fiber.','Cook pasta and mushrooms fully; soy, wheat or fiber may cause symptoms in some people.'],
 ['Chicken Mushroom Soy Milk Penne','Chicken, whole-wheat pasta and soy milk provide protein and grain fiber with a tomato-free mushroom sauce.','Choose fortified unsweetened soy milk; check wheat, mushroom and soy tolerance.'],
 ['Mild Whole-Wheat Macaroni and Tofu Salad','Tofu, whole-wheat macaroni, cooked carrot and squash combine plant protein, produce and fiber.','Cook pasta until soft; check soy and whole-grain tolerance and avoid rich dressing.'],
 ['Kalabasa Sitaw and Soy Milk Tofu Stew','Tofu, fortified soy milk, squash, sitaw and brown rice offer protein, fiber and a variety of nutrients.','Cook sitaw until soft; check individual soy and vegetable tolerance.'],
 ['Creamy Mushroom Soy Macaroni','Whole-wheat macaroni, silken tofu, fortified soy milk and mushrooms form a plant-based pasta without dairy cream.','Soy, wheat or mushrooms may cause symptoms; use a comfortable amount and no rich additions.'],
 ['Chicken Sotanghon with Patola','Skinless chicken, cooked patola and carrots supply protein and produce; sotanghon adds energy.','Use plain noodles and unsalted broth; remove bay leaf. Noodles are typically not whole grain.'],
 ['Mild Vegetarian Pancit Bihon','Tofu, cabbage, carrots, green beans and rice noodles offer protein, produce and energy in a mild preparation.','Cabbage or green beans may cause gas in some people; avoid salty sauces and cook vegetables until soft.'],
 ['Baked Hake with Soft Green Beans and Potato','Lean hake, tender potato, carrots and green beans provide protein, starch and vegetables without frying.','Check for bones; green beans may cause gas for some; keep fish moist.'],
 ['Cauliflower Tofu White Sauce Pasta','Tofu and fortified soy milk with cauliflower and whole-wheat pasta add plant protein and fiber without cream.','Cauliflower and whole grains can cause gas or bloating for some; check soy tolerance.'],
 ['Golden Squash Carrot and Lentil Soup','Red lentils, fortified soy milk and soft squash with whole-wheat bread provide plant protein, fiber and energy.','Lentils and fiber can cause bloating; choose a comfortable serving and check soy and wheat tolerance.'],
 ['Mushroom Lentil Holiday Loaf','Lentils, oats and egg provide plant and egg protein; mushrooms, carrots and squash add variety.','Lentils and mushrooms may cause bloating; bake safely and keep the loaf soft.'],
 ['Mild Monggo, Tofu and Malunggay Rice Bowl','Mung beans and tofu provide plant protein; malunggay and brown rice add fiber and cooked produce.','Mung beans can cause gas; cook until soft and check tolerance before choosing this meal.'],
 ['Papaya Yogurt Overnight Oats','Oats, plain yogurt, fortified soy milk and papaya supply protein, calcium and fiber.','Use pasteurized yogurt; dairy, soy or yogurt acidity may trigger symptoms. Soak and refrigerate oats safely.'],
 ['Banana Chia Soy Oatmeal','Soft oats, banana, fortified soy milk and seeds/nuts provide fiber and some protein and unsaturated fat.','Fully soften oats and hydrate chia; walnuts and seeds add fat and fiber, which may not suit everyone.'],
 ['Pear Oats with Fortified Soy Milk','Oats, pear, fortified soy milk and ground walnuts provide fiber, plant protein and calcium when fortified.','Use ground walnuts if tolerated; their fat and pear fiber can be uncomfortable for some.'],
 ['Poached Bangus with Pechay and Rice','Milkfish supplies protein; pechay, sayote and brown rice make it a substantial poached meal.','Bangus has natural fat and many fine bones; check even a boneless fillet carefully and choose lean fish if needed.'],
 ['Steamed Salmon with Sayote and Brown Rice','Salmon provides protein and omega-3 fats; steamed vegetables and brown rice supply produce and fiber.','Higher natural fish fat may trigger reflux; choose lean tilapia or cod if needed and check for bones.'],
 ['Parchment-Baked Salmon with Kalabasa and Quinoa','Salmon, quinoa, squash and greens provide protein, omega-3 fats and cooked produce.','Salmon fat may worsen reflux for some; bake without added oil and check for bones.'],
 ['Baked Salmon with Kamote and Pechay','Salmon protein and omega-3 fats complement sweet potato, greens and carrots.','Check natural-fat tolerance and bones; avoid rich sauces.'],
 ['Gentle Salmon Potato and Malunggay Soup','Salmon protein, potato, carrot and malunggay offer a nourishing soft soup.','Salmon fat and soup volume may trigger symptoms; check for bones.'],
 ['Salmon and Kalabasa Whole-Wheat Penne','Salmon, whole-wheat pasta and squash give protein, omega-3 fats, grain fiber and a mild sauce.','Check natural-fat and wheat tolerance; flake carefully and check bones.'],
 ['Baked Salmon Oat Patties with Potato and Zucchini','Salmon and oats supply protein, omega-3 fats and fiber; soft potato and zucchini add variety.','Salmon fat may trigger reflux and patties can be dry; keep moist and fully cook. Check for bones.'],
 ['Mild Salmon Pancit Bihon','Salmon, soft greens, carrot and rice noodles provide protein, nourishing starch and cooked produce.','Natural salmon fat may trigger reflux; avoid extra oil or salty noodle sauces and check bones.'],
 ['Baked Salmon Quinoa and Green Bean Salad','Salmon supplies protein and omega-3 fats with quinoa and cooked vegetables.','Natural salmon fat and green beans may trigger symptoms or bloating for some; check bones.'],
 ['Mild Vegetarian Kare-Kare Bowl','Tofu, vegetables, unsalted peanut butter and brown rice provide protein, fiber and unsaturated fats.','The peanut sauce adds fat and may trigger reflux; avoid bagoong and choose this only if tolerated. Peanut allergy excludes it.'],
 // Complementary foods, not lower-quality replacements for complete meals.
 ['Baked Tofu Oat Veggie Balls','Tofu, egg, oats and carrots contribute protein and grain fiber in baked bites.','Keep balls tender and cook egg fully; check soy and egg tolerance.'],
 ['Fresh Lumpiang Gulay with Tofu','Tofu, tender vegetables and a plain wrapper make a protein-containing appetizer.','Cabbage may cause bloating; omit acidic, garlicky or salty dipping sauces and check soy tolerance.'],
 ['Simple Taho with Banana','Silken tofu provides plant protein and banana gives natural sweetness without syrup.','Use plain ready-to-eat tofu, handle safely and check soy tolerance; sago contributes starch.'],
 ['Papaya Pear Banana and Silken Tofu Salad','Soft ripe fruit offers fiber and micronutrients; silken tofu supplies some protein.','Choose plain ready-to-eat tofu; check fruit, soy and texture tolerance; keep chilled.'],
 ['Steamed Kamote with Plain Yogurt','Soft sweet potato and pasteurized low-fat plain yogurt provide nourishing starch, protein and calcium.','Dairy or yogurt acidity may not suit everyone; choose a tolerated alternative if needed.'],
 ['Gentle Papaya Pear Yogurt Salad','Soft fruit and plain yogurt provide fiber, calcium and protein as a dessert or snack.','Dairy or yogurt acidity may trigger symptoms; serve chilled safely.'],
 ['Banana Oat Muffins','Oats, banana, egg and fortified soy milk contribute fiber and protein without a rich frosting.','Bake until fully cooked; choose a soft texture and check egg, soy and oat tolerance.'],
 ['Baked Pear Oat Crumble','Cooked pear, oats and plain yogurt provide fruit, grain fiber and some protein.','Dairy or pear fiber may be uncomfortable for some; use a soft, not crunchy topping.'],
 ['Banana Chia Soy Pudding','Fortified soy milk, chia and banana provide plant protein, fiber and natural sweetness.','Fully hydrate chia; chia fat and fiber may cause discomfort; avoid concentrated or dry seeds.'],
 ['Kalabasa Soy Milk Puto','Steamed squash, rice flour and fortified soy milk form a soft snack with some plant protein.','Check soy tolerance; rice flour and baking powder are not whole-grain or low-sodium guarantees.'],
 ['Healthy Halo-Halo with Ube and Soy Milk','Fruit, ube, mung beans, tofu and fortified soy milk provide varied plant foods and some protein without sweet syrup.','Mung beans, volume and cold temperature may be uncomfortable for some; use tolerated amounts and serve safely.'],
 ['Rainbow Tender Steamed Vegetables','Cooked broccoli, carrot, green beans and sayote provide fiber and varied micronutrients.','Broccoli and beans may cause gas; cook until tender and pair with a protein and nourishing starch.'],
 ['Herbed Quinoa Brown Rice Pilaf','Quinoa and whole-grain rice with soft vegetables provide fiber and nourishing energy.','Green beans and grain fiber may cause gas; pair with a tolerated protein source.'],
 ['Warm Lentil Carrot and Zucchini Salad','Lentils provide plant protein and fiber; carrots and zucchini provide cooked produce.','Lentils can cause gas; use as a side alongside a complete meal as appropriate.'],
 ['Tomato-Free Kalabasa Tofu Pasta Sauce','Squash and tofu with fortified soy milk provide produce and plant protein in a mild tomato-free sauce.','Check soy tolerance and avoid adding acidic or rich seasonings; pair with grains and other appropriate foods.'],
 ['Mild Carrot and Tofu White Sauce','Carrot, silken tofu and fortified soy milk make a vegetable-based sauce with plant protein and no dairy cream.','Soy tolerance varies; use with an appropriate meal, not as a standalone meal.'],
 ['Fresh Cucumber Still Water','Still water supports hydration without carbonation or caffeine; cucumber gives mild flavor.','Choose plain water if cucumber is not tolerated; sip according to individual hydration needs. Not a meal replacement.'],
 ['Plain Fortified Soy Milk and Banana Smoothie','Fortified soy milk and banana add plant protein, calcium where fortified and nourishment to a meal.','Use unsweetened milk, check soy tolerance and avoid consuming a large volume at once if symptomatic.'],
 ['Mild Roasted Barley Tea','Plain roasted barley tea provides a caffeine-free hydration option when the product contains only barley.','Barley contains gluten and is not suitable for celiac disease; check labeling and choose water if needed.']
];
const groupFor=r=>{
 if(r.tags?.includes('beverage'))return 'drink';
 if(r.tags?.includes('sauce'))return 'sauce';
 if(r.tags?.includes('side'))return 'side';
 return r.cat==='snack'?'snack':'meal';
};
const definitions=new Map(ALL_SENIOR_RECIPES.map(r=>[r.name,r]));
const groupCounts={},categoryCounts={};
export const MEAL_RANKING=Object.freeze(rankedRows.map(([name,benefits,cautions],index)=>{
 const definition=definitions.get(name);
 if(!definition)throw Error('Unknown ranking recipe: '+name);
 const group=groupFor(definition),category=group==='meal'?definition.cat:group;
 groupCounts[group]=(groupCounts[group]||0)+1;
 categoryCounts[category]=(categoryCounts[category]||0)+1;
 return Object.freeze({name,rank:index+1,group,groupRank:groupCounts[group],category,categoryRank:categoryCounts[category],benefits,cautions});
}));
const byName=new Map(MEAL_RANKING.map(row=>[row.name,row]));
if(byName.size!==ALL_SENIOR_RECIPES.length||ALL_SENIOR_RECIPES.some(r=>!byName.has(r.name)))throw Error('Ranking must cover every exact reviewed recipe');
export const mealRankAssessment=recipe=>isCuratedSeniorRecipe(recipe)?byName.get(ALL_SENIOR_RECIPES.find(r=>r.name.trim().toLowerCase()===recipe.name.trim().toLowerCase())?.name)||null:null;
export function rankAllMeals(recipes){
 return (recipes||[]).map(recipe=>({
  recipe,assessment:mealRankAssessment(recipe),
  flags:refluxConsiderations(recipe),
  seasoningCautions:recipeSeasoningProfile(recipe,false).caution
 })).sort((a,b)=>(a.assessment?.rank??Infinity)-(b.assessment?.rank??Infinity)||a.recipe.name.localeCompare(b.recipe.name));
}
const keyword=(value)=>String(value||'').toLowerCase().trim();
const names=recipe=>(recipe.ingredients||[]).map(i=>Array.isArray(i)?i[2]:i.name);
export function filterMealRanks(rows,{query='',role='all',diet='all',occasion='all'}={}){
 const q=keyword(query);
 return rows.filter(({recipe,assessment})=>{
  const haystack=keyword([recipe.name,...names(recipe),...(recipe.tags||[])].join(' '));
  if(q&&!haystack.includes(q))return false;
  if(!assessment)return role==='all'&&diet==='all'&&occasion==='all';
  if(role!=='all'&&assessment.group!==role&&assessment.category!==role)return false;
  if(diet!=='all'&&!recipe.tags.includes(diet))return false;
  if(occasion!=='all'&&!occasionTagsFor(recipe).includes(occasion))return false;
  return true;
 });
}
