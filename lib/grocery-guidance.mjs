import { ALL_SENIOR_RECIPES } from './senior-recipes.mjs';
import { herbSeasoning, herbGroup } from './herb-seasonings.mjs';
import { containsCitrus } from './citrus-free.mjs';

const key = name => String(name || '').trim().toLowerCase();
export const REVIEWED_INGREDIENTS = new Set(ALL_SENIOR_RECIPES.flatMap(r => r.ingredients.map(i => key(i[2]))));
export const GROCERY_HEALTH_SOURCE = 'https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults/eating-diet-nutrition';
const examples = {
  'brown rice': ["Harvester's Brown Rice", 'https://www.landers.ph/food-cupboard/harvesters-brown-rice-5kg-151742-47568'],
  'cooked brown rice': ["Harvester's Brown Rice (buy dry, then cook)", 'https://www.landers.ph/food-cupboard/harvesters-brown-rice-5kg-151742-47568'],
  'olive oil': ['Bertolli Dress & Drizz Extra Virgin Olive Oil', 'https://www.landers.ph/food-cupboard/bertolli-dress-and-drizz-extra-virgin-olive-oil-458m-l-158190-71951'],
  'whole-wheat bread': ['Gardenia High Fiber Whole Wheat Bread (contains honey; check sodium and sugars)', 'https://www.gardenia.com.ph/products/high-fiber-whole-wheat-bread-600g/'],
  'rolled oats': ['Quaker Whole Grain Rolled Oats', 'https://www.landers.ph/food-cupboard/quaker-whole-grain-rolled-oats-1-2kg-115517-31109'],
  'chia seeds': ['Healthy Options Whole Chia Seeds', 'https://shop.healthyoptions.com.ph/products/healthy-options-whole-chia-seeds-397g'],
  'unsweetened calcium-fortified soy milk': ['Pure Harvest Organic Unsweetened Soy Milk', 'https://shop.healthyoptions.com.ph/products/pure-harvest-organic-unsweetened-soy-milk-1l'],
  'plain low-fat pasteurized yogurt': ['Emmi Plain Yogurt (1.5% fat)', 'https://www.landers.ph/dairy-chilled/emmi-plain-yogurt-100g-148762-42694'],
  'plain pasteurized yogurt': ['Emmi Plain Yogurt (1.5% fat)', 'https://www.landers.ph/dairy-chilled/emmi-plain-yogurt-100g-148762-42694'],
  'whole-wheat penne': ['Divella Whole Wheat Penne', 'https://www.realfoodph.com/products/divella-wholewheat-penne'],
  'whole-wheat pasta': ['Barilla Whole Wheat Spaghetti', 'https://www.makropro.ph/en/p/zknLXrX9-540089894823715'],
  'unsalted peanut butter': ['Gourmet Healthy Unsalted Peanut Butter', 'https://pickaroo.com/real-food/products/select-store/707328/1205-gourmet-healthy-unsalted-peanut-butter'],
};
const atlas = [
 ['rolled oats','brown rice','cooked brown rice','cooked barley','cooked quinoa','cooked lentils','cooked red lentils','cooked mung beans','chia seeds','ground walnuts','whole-wheat bread','whole-wheat pandesal','whole-wheat pasta','whole-wheat penne','whole-wheat macaroni','rice flour'],
 ['broccoli','cabbage','carrot','cauliflower','cucumber','eggplant','green beans','sitaw','kalabasa','kamote','malunggay','patola','pechay','sayote','potato','zucchini'],
 ['boneless bangus fillet','boneless cod fillet','boneless cream dory fillet','boneless hake fillet','boneless lapu-lapu fillet','boneless salmon fillet','boneless tilapia fillet','skinless chicken breast','lean ground chicken','egg','firm tofu','silken tofu','plain pasteurized yogurt','unsweetened calcium-fortified soy milk','unsalted chicken broth','unsalted vegetable broth'],
 ['ripe banana','ripe papaya','ripe pear','honeydew melon','button mushrooms','fresh basil','fresh ginger','fresh parsley','fresh rosemary','steamed kalabasa','steamed ube','bihon noodles','misua noodles','sotanghon noodles','fresh lumpia wrapper','cooked sago'],
 ['baking powder','cornstarch','olive oil','plain agar jelly','unsalted peanut butter','drinking water','roasted barley tea','shaved ice','whole-wheat elbow macaroni','plain low-fat pasteurized yogurt','dry lentils','fresh apple']
];
const visualMap = new Map(atlas.flatMap((names, i) => names.map((name, j) => [name, { path:`/assets/food/grocery-atlas-${i+1}.webp`, x:(j%4)/3*100, y:Math.floor(j/4)/(names.length/4-1)*100, rows:names.length/4 }])));
// Exact aliases only: they do not imply eligibility or verified packaging.
for (const [a,b] of Object.entries({'eggs':'egg','banana':'ripe banana','papaya':'ripe papaya','pear':'ripe pear','apple':'fresh apple','carrots':'carrot','chicken breast':'skinless chicken breast','salmon fillet':'boneless salmon fillet','tilapia fillet':'boneless tilapia fillet','ginger':'fresh ginger','basil':'fresh basil','parsley':'fresh parsley','lentils':'dry lentils','tofu':'firm tofu','sweet potato':'kamote','squash':'kalabasa','chayote':'sayote','bok choy':'pechay','water':'drinking water'})) visualMap.set(a,visualMap.get(b));
export const ingredientVisual = name => {
  const herb=herbSeasoning(name);
  if (herb && Number.isInteger(herb.cell)) return {path:'/assets/food/grocery-herb-atlas.webp',x:(herb.cell%4)/3*100,y:Math.floor(herb.cell/4)/4*100,rows:5};
  return visualMap.get(herb?.name || key(name)) || null;
};
export const brandExample = name => {const herb=herbSeasoning(name);return herb?[herb.brand,herb.source]:Object.hasOwn(examples,key(name))?examples[key(name)]:null;};
export function ingredientGuidance(name) {
  const n = key(name);
  const reviewed = REVIEWED_INGREDIENTS.has(n);
  const herb=herbSeasoning(n);
  if(herb) return {status:herb.tier==='preferred'||reviewed?'reviewed':herb.tier==='limit'?'trigger':'conditional',label:herbGroup(herb.tier).label,note:herb.note,packaged:true};
  const trigger = containsCitrus(n) || /\b(tomato(?:es)?|chocolate|cocoa|coffee|caffeine|mint|peppermint|chili|chilli|hot sauce|vinegar|alcohol|wine|beer|soda|carbonated|sparkling|fried|bacon|sausage|salted egg|processed meat)\b/.test(n);
  if (!reviewed) return { status:trigger?'trigger':'unreviewed', label:trigger?'Potential reflux trigger':'Not reviewed', note:trigger?'Keep separate from recommended shopping; check personal tolerance.':'Saved separately, not recommended for the reviewed meal plan.' };
  const packaged = /\b(oats|rice|bread|pandesal|pasta|penne|macaroni|noodles|flour|starch|powder|broth|soy milk|yogurt|tofu|peanut butter|seeds|walnuts|tea|jelly|wrapper|oil)\b/.test(n);
  let note = 'Choose fresh, plain and unseasoned; prepare gently.';
  if (/fish|fillet|chicken/.test(n)) note = 'Choose boneless, plain and unseasoned; keep chilled and cook thoroughly.';
  if (n === 'boneless salmon fillet') note = 'Choose plain fresh or frozen skinless, boneless salmon; check for remaining bones and cook to 63°C. Naturally higher in fat; select a tolerated portion or lean fish instead.';
  if (/broth/.test(n)) note = 'Use unsalted homemade broth; avoid spicy, acidic or salty additives.';
  if (/yogurt/.test(n)) note = 'Plain, pasteurized, lower-fat and no added sugar; only if tolerated.';
  if (/soy milk/.test(n)) note = 'Unsweetened and calcium-fortified; check the exact carton label.';
  if (/chia/.test(n)) note = 'Choose plain seeds; soak fully before eating.';
  if (/walnuts|peanut butter|olive oil/.test(n)) note = 'Plain and unsalted where applicable; use recipe amounts, as fat may trigger reflux.';
  if (/lentil|mung bean|cabbage|broccoli|cauliflower/.test(n)) note = 'Cook until soft; adjust for personal tolerance if gas or bloating occurs.';
  if (/noodles|bread|pandesal|pasta|penne|macaroni/.test(n)) note = 'Plain, no seasoning sachets or rich sauces; compare sodium.';
  if (/sago|jelly/.test(n)) note = 'Plain and unsweetened; avoid syrup.';
  if (/tea/.test(n)) note = 'Plain roasted barley tea without caffeine or added sugar.';
  if (/^cooked |^steamed /.test(n)) note = 'Recipe uses prepared quantity. Buy the plain raw ingredient and cook it; yield varies. Refrigerate leftovers promptly.';
  if (/water|ice/.test(n)) note = 'Use safe potable water and ice.';
  return {status:'reviewed',label:'Reviewed ingredient',note,packaged};
}
