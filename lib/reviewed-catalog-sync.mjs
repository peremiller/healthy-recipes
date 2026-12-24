// A reviewed release is an explicit source-controlled recipe definition and
// editorial rank, not a user-editable tag. New definitions are merged once;
// old deletions and custom recipes with matching names are preserved.
import {ALL_SENIOR_RECIPES, seniorRecipeSignature} from './senior-recipes.mjs';
import {MEAL_RANKING} from './meal-ranking.mjs';

export const catalogNameKey=name=>String(name||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
// Permanent pre-sync baseline: don't reimport older recipes a user had deleted
// before provenance was tracked. Future releases automatically add new keys.
const BASELINE_NAMES=
[
 "Baked Cod with Kalabasa and Quinoa",
 "Baked Hake with Soft Green Beans and Potato",
 "Baked Pear Oat Crumble",
 "Baked Salmon Oat Patties with Potato and Zucchini",
 "Baked Salmon Quinoa and Green Bean Salad",
 "Baked Salmon with Kamote and Pechay",
 "Baked Tofu Oat Veggie Balls",
 "Baked Tortang Talong with Rice",
 "Banana Chia Soy Oatmeal",
 "Banana Chia Soy Pudding",
 "Banana Oat Muffins",
 "Cauliflower Tofu White Sauce Pasta",
 "Chicken Arroz Caldo with Carrot",
 "Chicken Fresh Lumpia with Rice",
 "Chicken Kalabasa and Barley Soup",
 "Chicken Mushroom Soy Milk Penne",
 "Chicken Quinoa Pechay Bowl",
 "Chicken Sotanghon with Patola",
 "Chicken and Kalabasa Rice Bowl",
 "Chicken and Vegetable Oat Patties",
 "Creamy Kamote Egg Breakfast Bowl",
 "Creamy Mushroom Soy Macaroni",
 "Fish and Squash Whole-Wheat Pasta",
 "Fresh Cucumber Still Water",
 "Fresh Lumpiang Gulay with Tofu",
 "Gentle Papaya Pear Yogurt Salad",
 "Gentle Salmon Potato and Malunggay Soup",
 "Gentle Tilapia and Patola Misua Soup",
 "Golden Kalabasa Mushroom Penne",
 "Golden Squash Carrot and Lentil Soup",
 "Healthy Halo-Halo with Ube and Soy Milk",
 "Herb-Baked Chicken and Kamote",
 "Herbed Quinoa Brown Rice Pilaf",
 "Kalabasa Sitaw and Soy Milk Tofu Stew",
 "Kalabasa Soy Milk Puto",
 "Mild Carrot and Tofu White Sauce",
 "Mild Chicken Tinola with Sayote and Rice",
 "Mild Herb-Roasted Tofu Steaks",
 "Mild Monggo, Tofu and Malunggay Rice Bowl",
 "Mild Roasted Barley Tea",
 "Mild Salmon Pancit Bihon",
 "Mild Vegetarian Kare-Kare Bowl",
 "Mild Vegetarian Pancit Bihon",
 "Mild Whole-Wheat Macaroni and Tofu Salad",
 "Mushroom Lentil Holiday Loaf",
 "Papaya Pear Banana and Silken Tofu Salad",
 "Papaya Yogurt Overnight Oats",
 "Parchment-Baked Salmon with Kalabasa and Quinoa",
 "Pear Oats with Fortified Soy Milk",
 "Plain Fortified Soy Milk and Banana Smoothie",
 "Poached Bangus with Pechay and Rice",
 "Poached Cream Dory with Vegetable Rice",
 "Poached Dory Potato and Pechay Salad",
 "Rainbow Tender Steamed Vegetables",
 "Salmon and Kalabasa Whole-Wheat Penne",
 "Simple Taho with Banana",
 "Soft Chicken and Egg Breakfast Rice",
 "Soft Egg Pechay Pandesal",
 "Soft Potato Egg and Sayote Salad",
 "Soft Tofu and Malunggay Breakfast Rice",
 "Steamed Egg and Tofu Custard Rice Plate",
 "Steamed Fish Rice and Malunggay Porridge",
 "Steamed Kamote Pechay and Tofu Salad",
 "Steamed Kamote with Plain Yogurt",
 "Steamed Lapu-Lapu with Patola and Rice",
 "Steamed Salmon with Sayote and Brown Rice",
 "Steamed Tilapia Brown Rice and Sayote Salad",
 "Steamed Tilapia with Sayote and Brown Rice",
 "Tofu and Quinoa Stuffed Zucchini",
 "Tomato-Free Kalabasa Tofu Pasta Sauce",
 "Vegetarian Arroz Caldo with Tofu",
 "Vegetarian Misua Patola Tofu Soup",
 "Vegetarian Tinola with Rice",
 "Warm Kalabasa Tofu and Quinoa Salad",
 "Warm Lentil Carrot and Zucchini Salad"
]
;
const baseline=Object.fromEntries(BASELINE_NAMES.map(name=>[catalogNameKey(name),null]));
export const currentReviewedManifest=(definitions=ALL_SENIOR_RECIPES)=>Object.fromEntries(definitions.map(r=>[catalogNameKey(r.name),seniorRecipeSignature(r)]).sort(([a],[b])=>a.localeCompare(b)));
export function syncReviewedCatalog({recipes=[],manifest,definitions=ALL_SENIOR_RECIPES,makeRecipe}={}){
 const known=manifest&&typeof manifest==='object'&&!Array.isArray(manifest)?manifest:baseline;
 const current=currentReviewedManifest(definitions);
 const next=[...recipes],added=[],revised=[];
 const existing=new Map(next.map((r,i)=>[catalogNameKey(r.name),i]));
 for(const def of definitions){
  const key=catalogNameKey(def.name),index=existing.get(key);
  if(index===undefined&&!Object.hasOwn(known,key)){
   const candidate=makeRecipe(def);
   // IDs for newly released entries are stable on every device. Keep any
   // existing IDs for old definitions, selections, cloud and recipe links.
   const stem='reviewed-'+key.replace(/ /g,'-');let id=stem,suffix=1;
   while(next.some(r=>r.id===id))id=stem+'-'+suffix++;
   next.push({...candidate,id});existing.set(key,next.length-1);added.push(def.name);
  }else if(index!==undefined&&typeof known[key]==='string'&&known[key]!==current[key]&&seniorRecipeSignature(next[index])===known[key]){
   const old=next[index],fresh=makeRecipe(def);
   next[index]={...old,name:fresh.name,cat:fresh.cat,cal:fresh.cal,time:fresh.time,tags:fresh.tags,ingredients:fresh.ingredients,steps:fresh.steps};
   revised.push(def.name);
  }
 }
 // Preserve known retired keys so intentionally deleted recipes are never
 // resurrected by reopening/reloading the app or a later catalog revision.
 const nextManifest={...known,...current};
 return {recipes:next,manifest:nextManifest,added,revised};
}
// Deterministic change token, not a clinical score or security hash. Exact
// reviewed signatures remain the gate for eligibility and recipe migrations.
export function stableRevision(value){
 const str=JSON.stringify(value);let a=2166136261,b=5381;
 for(let i=0;i<str.length;i++){a=Math.imul(a^str.charCodeAt(i),16777619);b=Math.imul(b,33)^str.charCodeAt(i);}
 return (a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0');
}
export function reviewedReleaseRevision(definitions=ALL_SENIOR_RECIPES,ranks=MEAL_RANKING){
 return stableRevision([currentReviewedManifest(definitions),ranks.map(r=>[r.name,r.rank,r.group,r.groupRank,r.category,r.categoryRank,r.benefits,r.cautions]),definitions.map(r=>[catalogNameKey(r.name),[...(r.tags||[])].sort()]).sort(([a],[b])=>a.localeCompare(b))]);
}
export const REVIEWED_RELEASE_REVISION=reviewedReleaseRevision();
