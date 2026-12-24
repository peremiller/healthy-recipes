// Recipe-specific culinary revisions. Each entry was selected for the dish,
// not for purported medical benefits. Quantities are per original serving.
// Dried herbs are measured in grams (a small pinch); fresh leaves are minced.
import { herbSeasoning } from './herb-seasonings.mjs';

const parsley=[2,'g','fresh parsley'], basil=[2,'g','fresh basil'], rosemary=[1,'g','fresh rosemary'];
const thyme=[0.3,'g','thyme'], oregano=[0.3,'g','oregano'], dill=[2,'g','dill'], sage=[0.2,'g','sage'], bay=[0.2,'g','bay leaf'];
// A bay leaf weighs approximately 0.2 g; add one small whole leaf and remove before serving.
// Patches are explicit changes to the exact original recipe's step at the stated index.
const revisions = {
 'Soft Egg Pechay Pandesal': {add:parsley, steps:{1:'Beat eggs with finely chopped washed parsley and scramble with pechay until completely set.'}},
 'Creamy Kamote Egg Breakfast Bowl': {add:parsley, steps:{1:'Boil eggs until whites and yolks are firm; peel, slice and sprinkle the eggs with finely chopped washed parsley.'}},
 'Baked Tortang Talong with Rice': {add:parsley, steps:{1:'Mix eggs with grated carrot and finely chopped washed parsley, coat eggplant, and bake in an oiled dish at 180°C until eggs are fully set.'}},
 'Kalabasa Sitaw and Soy Milk Tofu Stew': {add:sage, steps:{1:'Add tofu, soy milk and a small pinch of rubbed sage; warm gently without boiling.'}},
 'Mild Vegetarian Kare-Kare Bowl': {add:parsley, steps:{2:'Add tofu and vegetables and warm thoroughly. Finish with finely chopped washed parsley and serve with rice; omit bagoong.'}},
 'Steamed Egg and Tofu Custard Rice Plate': {add:thyme, steps:{0:'Whisk eggs with unsalted broth and a small pinch of dried thyme; gently fold in tofu and minced carrot.'}},
 'Creamy Mushroom Soy Macaroni': {add:oregano, steps:{2:'Add sauce and a small pinch of plain dried oregano to mushrooms; simmer gently, stirring until thickened and hot. Toss with pasta.'}},
 'Mild Vegetarian Pancit Bihon': {add:parsley, steps:{2:'Add noodles, stir until soft and finish with oil and finely chopped washed parsley. No soy sauce or acidic dipping sauce is needed.'}},
 'Vegetarian Misua Patola Tofu Soup': {add:bay, steps:{1:'Simmer peeled patola, carrot, tofu and one small whole bay leaf in unsalted broth until soft.',2:'Add misua and cook according to package directions; remove the bay leaf before serving and finish with oil.'}},
 'Vegetarian Tinola with Rice': {remove:'fresh ginger',add:bay, steps:{0:'Bring unsalted broth to a gentle simmer; add cubed sayote, tofu and one small whole bay leaf instead of ginger.',2:'Remove the bay leaf before serving with rice and olive oil.'}},
 'Golden Squash Carrot and Lentil Soup': {add:thyme, steps:{0:'Simmer squash, carrot, cooked lentils and a small pinch of dried thyme in unsalted broth until very soft.'}},
 'Fresh Lumpiang Gulay with Tofu': {add:basil, steps:{2:'Wrap cooled vegetables and tofu with finely chopped washed basil; serve without raw garlic or vinegar.'}},
 'Rainbow Tender Steamed Vegetables': {add:dill, steps:{1:'Steam until tender enough for easy chewing; drizzle with oil and finely chopped washed dill.'}},
 'Poached Bangus with Pechay and Rice': {steps:{2:'Stir in pechay until tender; serve drained fish and vegetables with rice and finely chopped washed parsley.'}},
 'Steamed Lapu-Lapu with Patola and Rice': {add:dill, steps:{2:'Serve with vegetables, cooked rice, a little oil and finely chopped washed dill.'}},
 'Baked Salmon with Kamote and Pechay': {steps:{2:'Steam pechay; serve salmon with kamote, carrot and finely chopped washed parsley.'}},
 'Poached Cream Dory with Vegetable Rice': {add:thyme, steps:{0:'Simmer vegetables and a small pinch of dried thyme in unsalted broth until tender.'}},
 'Baked Hake with Soft Green Beans and Potato': {add:rosemary, steps:{1:'Bake hake with finely chopped washed rosemary in a lined covered dish at 190°C to 63°C; discard tough rosemary stems.'}},
 'Gentle Tilapia and Patola Misua Soup': {add:bay, steps:{0:'Simmer chopped patola, carrot and one small whole bay leaf in unsalted broth.',2:'Add misua and cook until soft; remove the bay leaf before serving.'}},
 'Chicken Sotanghon with Patola': {add:bay, steps:{0:'Simmer chicken, vegetables and one small whole bay leaf in unsalted broth until chicken reaches 74°C.',2:'Add noodles and cook until soft, then return shredded chicken; remove the bay leaf before serving.'}},
 'Chicken Mushroom Soy Milk Penne': {add:basil, steps:{2:'Whisk cornstarch into soy milk and simmer until thickened; stir in cooked chicken, pasta and finely chopped washed basil.'}},
 'Chicken Quinoa Pechay Bowl': {add:thyme, steps:{2:'Combine with warmed quinoa, olive oil and a small pinch of dried thyme; heat through.'}},
 'Chicken Fresh Lumpia with Rice': {add:parsley, steps:{2:'Fill wrappers with chicken, vegetables and finely chopped washed parsley; serve with warm rice and a little oil, no dipping sauce.'}},
 'Chicken and Vegetable Oat Patties': {add:sage, steps:{0:'Combine ground chicken with oats, grated carrot and a small pinch of rubbed sage; form small patties.'}},
 'Chicken Kalabasa and Barley Soup': {add:bay, steps:{0:'Simmer squash, carrot and one small whole bay leaf in unsalted broth until tender.',2:'Stir in cooked barley until hot, remove the bay leaf before serving and finish with oil.'}},
 'Soft Chicken and Egg Breakfast Rice': {add:parsley, steps:{1:'Scramble egg in oil with finely chopped washed parsley until completely set.'}},
 'Mild Salmon Pancit Bihon': {add:parsley, steps:{2:'Add noodles to the broth and cook until soft; fold in flaked salmon after checking for bones, then add finely chopped washed parsley. Serve without acidic seasonings or dipping sauce.'}},
 'Baked Salmon Quinoa and Green Bean Salad': {add:dill, steps:{2:'Warm cooked quinoa and gently toss it with salmon flakes, cooked vegetables, olive oil and finely chopped washed dill. Serve warm.'}}
};
export const SEASONING_REVISED_NAMES = Object.freeze(Object.keys(revisions));
export const SEASONING_GUIDANCE = Object.freeze({
 mild:'Use the measured mild herbs for flavor, not as a remedy. Wash fresh leaves, chop finely, remove woody stems and whole bay leaves before serving. Omit any herb that worsens personal symptoms. Do not add chili, mint, citrus, vinegar, garlic salt, salty sauces or seasoning sachets.',
 plain:'Keep the natural flavor of the fruit, grains, dairy or plain drink; no extra spice, mint, syrup, citrus, or salt is necessary. Optional spices are not required, especially while reflux is active.',
 archived:'This original recipe is archived, not approved for the senior planner. Changing its seasonings alone cannot resolve all reflux, nutrition or food-safety concerns. Choose a reviewed recipe instead.',
 sodium:'https://www.heart.org/en/healthy-living/healthy-eating/eat-smart/sodium/how-to-reduce-sodium',
 reflux:'https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults/eating-diet-nutrition'
});
const nameOf=i=>String(Array.isArray(i)?i[2]:i?.name||'');
export function applyRecipeSeasoningRevision(recipe){
 const change=revisions[recipe.name];
 if(!change)return recipe;
 const ingredients=recipe.ingredients.filter(i=>nameOf(i)!==change.remove).map(i=>[...i]);
 if(change.add)ingredients.push([...change.add]);
 return {...recipe,ingredients,steps:recipe.steps.map((step,i)=>change.steps[i]??step)};
}
export function recipeSeasoningProfile(recipe,reviewed){
 const herbs=(recipe?.ingredients||[]).map(i=>herbSeasoning(nameOf(i))).filter(Boolean);
 const preferred=[...new Set(herbs.filter(h=>h.tier==='preferred').map(h=>h.name))];
 const caution=[...new Set((recipe?.ingredients||[]).map(nameOf).filter(n=>herbSeasoning(n)?.tier!=='preferred' && (herbSeasoning(n)||/\b(salt|sodium|soy sauce|fish sauce|oyster sauce|patis|bagoong|bouillon|chili|chilli|cayenne|pepper|mint|vinegar|citrus|garlic|onion|seasoning|pesto)\b/i.test(n))))];
 if(!reviewed)return {status:'archived',preferred,caution,note:SEASONING_GUIDANCE.archived};
 return {status:preferred.length?'mild':'plain',preferred,caution:[],note:preferred.length?SEASONING_GUIDANCE.mild:SEASONING_GUIDANCE.plain};
}
