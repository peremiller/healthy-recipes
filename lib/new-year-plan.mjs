import { isCuratedSeniorRecipe, refluxConsiderations } from "./senior-recipes.mjs";
import { hasChickenIngredient, occasionTagsFor } from "./festive-occasions.mjs";
import {isLegacyReviewedName} from "./legacy-reviewed-names.mjs";
import {slotMatchesRecipe,ambiguousStock} from "./recipe-intake.mjs";
import { hasMilkIngredient } from "./preference-alternatives.mjs";

// Menu slots specify order, not a required portion or calorie prescription.
// All choices refer to the exact signature-reviewed recipe catalog.
export const NEW_YEAR_SLOTS = [
 {id:"breakfast",label:"Breakfast",group:"day",choices:["Soft Egg Pechay Pandesal","Soft Tofu and Malunggay Breakfast Rice","Banana Chia Soy Oatmeal","Papaya Yogurt Overnight Oats","Creamy Kamote Egg Breakfast Bowl","Pear Oats with Fortified Soy Milk","Vegetarian Arroz Caldo with Tofu","Steamed Fish Rice and Malunggay Porridge"]},
 {id:"lunch",label:"Lunch",group:"day",choices:["Mild Monggo, Tofu and Malunggay Rice Bowl","Baked Tortang Talong with Rice","Steamed Tilapia with Sayote and Brown Rice","Steamed Lapu-Lapu with Patola and Rice","Poached Cream Dory with Vegetable Rice","Mild Vegetarian Kare-Kare Bowl","Golden Squash Carrot and Lentil Soup","Warm Kalabasa Tofu and Quinoa Salad","Soft Potato Egg and Sayote Salad","Steamed Kamote Pechay and Tofu Salad","Mild Whole-Wheat Macaroni and Tofu Salad","Steamed Tilapia Brown Rice and Sayote Salad","Poached Dory Potato and Pechay Salad","Baked Salmon Quinoa and Green Bean Salad","Steamed Salmon with Sayote and Brown Rice","Salmon and Kalabasa Whole-Wheat Penne"]},
 {id:"snack",label:"Afternoon snack",group:"day",choices:["Gentle Papaya Pear Yogurt Salad","Baked Tofu Oat Veggie Balls","Banana Oat Muffins","Steamed Kamote with Plain Yogurt","Kalabasa Soy Milk Puto","Baked Pear Oat Crumble","Simple Taho with Banana","Papaya Pear Banana and Silken Tofu Salad"]},
 {id:"starter",label:"Appetizer",group:"dinner",shared:true,choices:["Fresh Lumpiang Gulay with Tofu","Baked Tofu Oat Veggie Balls"]},
 {id:"soup",label:"Soup",group:"dinner",shared:true,choices:["Vegetarian Misua Patola Tofu Soup","Vegetarian Tinola with Rice","Golden Squash Carrot and Lentil Soup","Gentle Tilapia and Patola Misua Soup","Gentle Salmon Potato and Malunggay Soup"]},
 {id:"main",label:"Main course",group:"dinner",choices:["Baked Cod with Kalabasa and Quinoa","Mild Herb-Roasted Tofu Steaks","Baked Salmon with Kamote and Pechay","Poached Bangus with Pechay and Rice","Baked Hake with Soft Green Beans and Potato","Mushroom Lentil Holiday Loaf","Tofu and Quinoa Stuffed Zucchini","Steamed Egg and Tofu Custard Rice Plate","Kalabasa Sitaw and Soy Milk Tofu Stew","Steamed Tilapia with Sayote and Brown Rice","Steamed Lapu-Lapu with Patola and Rice","Poached Cream Dory with Vegetable Rice","Mild Vegetarian Kare-Kare Bowl","Baked Tortang Talong with Rice","Warm Kalabasa Tofu and Quinoa Salad","Soft Potato Egg and Sayote Salad","Steamed Kamote Pechay and Tofu Salad","Mild Whole-Wheat Macaroni and Tofu Salad","Steamed Tilapia Brown Rice and Sayote Salad","Poached Dory Potato and Pechay Salad","Baked Salmon Quinoa and Green Bean Salad","Steamed Salmon with Sayote and Brown Rice","Parchment-Baked Salmon with Kalabasa and Quinoa","Baked Salmon Oat Patties with Potato and Zucchini"]},
 {id:"noodles",label:"Pancit or pasta",group:"dinner",shared:true,choices:["Mild Vegetarian Pancit Bihon","Golden Kalabasa Mushroom Penne","Creamy Mushroom Soy Macaroni","Cauliflower Tofu White Sauce Pasta","Fish and Squash Whole-Wheat Pasta","Mild Whole-Wheat Macaroni and Tofu Salad","Salmon and Kalabasa Whole-Wheat Penne","Mild Salmon Pancit Bihon"]},
 {id:"side",label:"Vegetable or grain side",group:"dinner",shared:true,choices:["Rainbow Tender Steamed Vegetables","Herbed Quinoa Brown Rice Pilaf","Warm Lentil Carrot and Zucchini Salad"]},
 {id:"dessert",label:"Dessert",group:"dinner",shared:true,choices:["Healthy Halo-Halo with Ube and Soy Milk","Simple Taho with Banana","Baked Pear Oat Crumble","Gentle Papaya Pear Yogurt Salad","Banana Oat Muffins","Banana Chia Soy Pudding","Kalabasa Soy Milk Puto","Papaya Pear Banana and Silken Tofu Salad"]},
 {id:"drink",label:"Drink",group:"dinner",choices:["Fresh Cucumber Still Water","Mild Roasted Barley Tea"]}
];
const cleanInt=(value,fallback,max=40)=>Number.isFinite(Number(value))?Math.max(1,Math.min(max,Math.round(Number(value)))):fallback;
const ingredientName=i=>String(Array.isArray(i)?i[2]:i?.name||"");
const CHICKEN=/\b(chicken|poultry|hen|capon|manok)\b/i;
export function isNewYearRecipe(recipe) {
 return !!recipe && isCuratedSeniorRecipe(recipe) && !hasChickenIngredient(recipe) &&
 !CHICKEN.test(recipe.name) && !recipe.ingredients.some(i=>CHICKEN.test(ingredientName(i))) &&
 !recipe.tags?.includes("chicken") && !ambiguousStock(recipe);
}
export function newYearSettings(value={},slotDefinitions=NEW_YEAR_SLOTS) {
 const slots=new Set(slotDefinitions.map(s=>s.id));
 const choices=Object.fromEntries(Object.entries(value?.choices||{}).filter(([id,name])=>slots.has(id)&&typeof name==="string"));
 const batches=Object.fromEntries(Object.entries(value?.batches||{}).filter(([id,n])=>slots.has(id)&&Number.isFinite(Number(n))).map(([id,n])=>[id,cleanInt(n,1)]));
 return {guests:cleanInt(value?.guests??4,4,20),vegetarian:value?.vegetarian===true,milkFree:value?.milkFree===true,
  scope:value?.scope==="dinner"?"dinner":"day",choices,batches,checked:Array.isArray(value?.checked)?value.checked.filter(x=>typeof x==="string").slice(0,300):[]};
}
export function newYearMenu(recipes, settings={}) {
 const cfg=newYearSettings(settings);
 const eligible=new Map((recipes||[]).filter(isNewYearRecipe).map(r=>[r.name,r]));
 return NEW_YEAR_SLOTS.map(slot=>{
   const names=[...new Set([...slot.choices,...[...eligible.values()].filter(r=>!isLegacyReviewedName(r.name)&&slotMatchesRecipe(slot,r)).map(r=>r.name)])];
   const options=names.map(name=>eligible.get(name)).filter(r=>r &&
    (slot.group!=="dinner"||occasionTagsFor(r).includes("media-noche")) &&
    (!cfg.vegetarian||r.tags.includes("vegetarian")) && (!cfg.milkFree||!hasMilkIngredient(r)));
   const recipe=options.find(r=>r.name===cfg.choices[slot.id])||options[0]||null;
   return {...slot,options,recipe,servings:cfg.batches[slot.id]??(slot.shared?Math.ceil(cfg.guests/2):cfg.guests)};
 });
}
export const GROCERY_GROUPS=["Vegetables, herbs & mushrooms","Fruit","Fish, tofu, eggs & legumes","Grains, bread & noodles","Dairy & plant milk","Pantry, beverages & other"];
export function newYearGroceryCategory(name){
 const n=name.toLowerCase();
 if (/banana|papaya|pear\b|honeydew|apple/.test(n)) return GROCERY_GROUPS[1];
 if (/\b(fish|fillet|tofu|egg|lentils?|mung beans?)\b/.test(n) && !/eggplant|sauce/.test(n))return GROCERY_GROUPS[2];
 if (/yogurt|soy milk/.test(n))return GROCERY_GROUPS[4];
 if(n==="cooked barley")return GROCERY_GROUPS[3];
 if (/\b(oats|rice|quinoa|pandesal|bread|penne|macaroni|pasta|noodles|wrapper|sago|flour)\b/.test(n))return GROCERY_GROUPS[3];
 if (/\b(broccoli|cabbage|carrot|cauliflower|cucumber|eggplant|green beans|sitaw|kalabasa|kamote|malunggay|patola|pechay|sayote|potato|zucchini|mushrooms|basil|ginger|parsley|rosemary|thyme|oregano|dill|bay leaf|sage|ube)\b/.test(n))return GROCERY_GROUPS[0];
 return GROCERY_GROUPS[5];
}
export const BIRTHDAY_GROCERY_GROUPS=GROCERY_GROUPS.map((g,i)=>i===2?"Fish, chicken, tofu, eggs & legumes":g);
export function newYearGroceries(menu,{scope="day",occasion="media-noche"}={}){
 const birthday=occasion==="birthday", groups=birthday?BIRTHDAY_GROCERY_GROUPS:GROCERY_GROUPS;
 const items=new Map();
 for(const slot of menu||[]){
  if((scope==="dinner"&&slot.group!=="dinner")||!(birthday?isCuratedSeniorRecipe(slot.recipe)&&(slot.group!=="dinner"||occasionTagsFor(slot.recipe).includes("birthday")):isNewYearRecipe(slot.recipe)))continue;
  for(const raw of slot.recipe.ingredients){
   const [qty,unit,name]=Array.isArray(raw)?raw:[raw.qty,raw.unit,raw.name];
   if((!birthday&&CHICKEN.test(name))||!(Number(qty)>0))continue;
   const key=String(name).trim().toLowerCase()+"|"+String(unit).trim().toLowerCase();
   const category=birthday&&CHICKEN.test(name)?(/broth/i.test(name)?groups[5]:groups[2]):groups[GROCERY_GROUPS.indexOf(newYearGroceryCategory(name))];
   if(!items.has(key))items.set(key,{key,name,unit,qty:0,category});
   items.get(key).qty+=Number(qty)*slot.servings;
  }
 }
 return [...items.values()].sort((a,b)=>groups.indexOf(a.category)-groups.indexOf(b.category)||a.name.localeCompare(b.name));
}
// Public menus offer leads, not tested preparations. No chicken or chicken
// substitutes are suggested. Holiday hours and modifications require confirmation.
export const NEW_YEAR_RESTAURANTS=[
 {name:"Cosmic · Molito",area:"Molito Lifestyle Center, Alabang, Muntinlupa, Philippines",type:"Plant-based restaurant",diet:"vegetarian",dish:"Kare-kare with eggplant, pechay and sitaw (ask for a custom preparation)",note:"Plant-based menu. Request the vegetables and fresh tofu with plain rice, light peanut sauce separately, and no fried bagnet, onion, chili or acidic additions. Ask about availability before ordering.",source:"https://cosmic.com.ph/products/cosmic-molito-alabang",menu:"https://cosmic.com.ph/pages/cosmic-poblacion-menu"},
 {name:"SaladStop! · Alabang Town Center",area:"G/F ATC Corporate Center, Madrigal Avenue, Muntinlupa, Philippines",type:"Build-your-own meal",diet:"vegetarian",dish:"Create-your-own bowl or wrap",note:"Request plain tofu or beans, tolerated cooked vegetables and rice if available. Avoid acidic dressing, citrus, raw onion, chili and marinated protein. Ask for a vegan preparation.",source:"https://saladstop.ph/locations/",menu:"https://saladstop.ph/faq/"},
 {name:"Nonie's · Molito",area:"Molito Lifestyle Center, Alabang, Muntinlupa, Philippines",type:"Vegetarian options",diet:"vegetarian",dish:"Grain bowl or tempeh kare-kare (ask for a mild version)",note:"Request plain grains, tempeh and tender vegetables, with no meat stock, chili, vinegar or heavy sauce. Current menu and modification availability are unconfirmed.",source:"https://linktr.ee/noniesrestaurants",menu:"https://www.happycow.net/reviews/nonies-muntinlupa-400453"},
 {name:"Green Bar · Legazpi Village",area:"106 Aguirre Street, Legazpi Village, Makati, Philippines",type:"Plant-based restaurant",diet:"vegetarian",dish:"Miso Mushroom Bowl (listed menu item; availability unconfirmed)",note:"Ask for plain tofu, brown rice, quinoa and soft vegetables without creamy miso sauce, excess salt or spice. This dish may be sold out; contact the restaurant or ask about custom catering.",source:"https://greenbarmanila.com/",menu:"https://greenbarmanila.com/products/miso-mushroom-bowl"},
 {name:"The Wholesome Table · BGC",area:"Central Square, 30th Street corner 7th Avenue, Taguig, Philippines",type:"Fish option · request modifications",diet:"fish",dish:"Pan Roasted Cedar Salmon (listed menu item)",note:"Ask for fully cooked, plain roasted salmon with steamed vegetables and plain rice, no Cajun seasoning, salsa, acidic marinade, butter or meat stock. Only order if the kitchen can accommodate.",source:"https://thewholesometable.com/bgc-branch/",menu:"https://www.foodpanda.ph/restaurant/q2hf/the-wholesome-table-bgc"}
];

// Transparent planning heuristic (not a medical/reflux risk or nutrition score).
// Courses matter: a beverage is not meant to compete nutritionally with a main.
export function rankNewYearRecipes(recipes, {vegetarian=false,milkFree=false}={}) {
 const ranked=(recipes||[]).filter(r=>isNewYearRecipe(r)&&occasionTagsFor(r).includes("media-noche")&&(!vegetarian||r.tags.includes("vegetarian"))&&(!milkFree||!hasMilkIngredient(r))).map(recipe=>{
   const course=["main","pasta","noodles","soup","appetizer","side","dessert","beverage","sauce"].find(t=>recipe.tags.includes(t))||"other";
   const food=recipe.ingredients.map(ingredientName).join(" ");
   const reasons=[];
   let score=0;
   if(["main","pasta","noodles","soup"].includes(course)){score+=3;reasons.push("Centerpiece / substantial course +3");}
   if(/\b(fillet|tofu|egg|lentils?|mung beans?)\b/i.test(food)){score+=2;reasons.push("Listed protein ingredient +2");}
   if(recipe.ingredients.some(i=>["Vegetables, herbs & mushrooms","Fruit"].includes(newYearGroceryCategory(ingredientName(i))))){score++;reasons.push("Produce +1");}
   if(!hasMilkIngredient(recipe)){score++;reasons.push("No declared milk ingredients +1");}
   if(refluxConsiderations(recipe).length===0){score++;reasons.push("No flagged ingredient cautions +1");}
   if(/steam|poach|bak[eing]|roast|simmer|boil/i.test(recipe.steps.join(" "))){score++;reasons.push("Gentle cooking method +1");}
   return {recipe,course,score,reasons,cautions:refluxConsiderations(recipe)};
 }).sort((a,b)=>b.score-a.score||a.recipe.name.localeCompare(b.recipe.name));
 let lastScore=null,rank=0;
 return ranked.map((item,i)=>{if(item.score!==lastScore){rank=i+1;lastScore=item.score;}return {...item,rank};});
}
