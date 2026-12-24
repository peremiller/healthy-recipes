import { isCuratedSeniorRecipe } from "./senior-recipes.mjs";
import { hasChickenIngredient, occasionTagsFor } from "./festive-occasions.mjs";
import {isLegacyReviewedName} from "./legacy-reviewed-names.mjs";
import {slotMatchesRecipe,ambiguousStock} from "./recipe-intake.mjs";
import { hasMilkIngredient } from "./preference-alternatives.mjs";
import { NEW_YEAR_SLOTS, NEW_YEAR_RESTAURANTS, newYearSettings } from "./new-year-plan.mjs";

const existing=id=>NEW_YEAR_SLOTS.find(slot=>slot.id===id).choices;
const unique=names=>[...new Set(names)];
const slot=(id,label,group,choices,shared=false)=>({id,label,group,shared,choices:unique(choices)});
export const BIRTHDAY_SLOTS=[
 slot("breakfast","Breakfast","day",["Soft Egg Pechay Pandesal",...existing("breakfast"),"Soft Chicken and Egg Breakfast Rice","Chicken Arroz Caldo with Carrot"]),
 slot("lunch","Lunch","day",["Steamed Tilapia Brown Rice and Sayote Salad","Baked Tortang Talong with Rice","Warm Kalabasa Tofu and Quinoa Salad","Chicken Quinoa Pechay Bowl","Chicken and Kalabasa Rice Bowl","Chicken Fresh Lumpia with Rice",...existing("lunch")]),
 slot("snack","Afternoon snack","day",["Steamed Kamote with Plain Yogurt","Simple Taho with Banana","Papaya Pear Banana and Silken Tofu Salad",...existing("snack")]),
 slot("starter","Appetizer","dinner",["Fresh Lumpiang Gulay with Tofu","Baked Tofu Oat Veggie Balls"],true),
 slot("soup","Soup","dinner",["Vegetarian Misua Patola Tofu Soup","Mild Chicken Tinola with Sayote and Rice","Chicken Kalabasa and Barley Soup",...existing("soup")],true),
 slot("main","Birthday main course","dinner",["Herb-Baked Chicken and Kamote","Poached Cream Dory with Vegetable Rice","Mild Herb-Roasted Tofu Steaks","Chicken and Vegetable Oat Patties","Chicken Quinoa Pechay Bowl","Chicken and Kalabasa Rice Bowl",...existing("main")]),
 slot("noodles","Birthday pancit or pasta","dinner",["Mild Vegetarian Pancit Bihon","Chicken Sotanghon with Patola","Chicken Mushroom Soy Milk Penne",...existing("noodles")],true),
 slot("salad","Salad","dinner",["Warm Kalabasa Tofu and Quinoa Salad","Steamed Tilapia Brown Rice and Sayote Salad","Steamed Kamote Pechay and Tofu Salad","Soft Potato Egg and Sayote Salad","Poached Dory Potato and Pechay Salad","Baked Salmon Quinoa and Green Bean Salad","Mild Whole-Wheat Macaroni and Tofu Salad","Warm Lentil Carrot and Zucchini Salad"],true),
 slot("side","Vegetable or grain side","dinner",existing("side"),true),
 slot("dessert","Birthday dessert","dinner",["Banana Oat Muffins","Papaya Pear Banana and Silken Tofu Salad",...existing("dessert")],true),
 slot("drink","Drink","dinner",["Fresh Cucumber Still Water","Mild Roasted Barley Tea","Plain Fortified Soy Milk and Banana Smoothie"])
];
export function birthdaySettings(value={}){
 return {...newYearSettings(value,BIRTHDAY_SLOTS),noChicken:value?.noChicken===true};
}
export function birthdayMenu(recipes,settings={}){
 const cfg=birthdaySettings(settings);
 const eligible=new Map((recipes||[]).filter(isCuratedSeniorRecipe).map(r=>[r.name,r]));
 return BIRTHDAY_SLOTS.map(s=>{
  const names=unique([...s.choices,...[...eligible.values()].filter(r=>!isLegacyReviewedName(r.name)&&slotMatchesRecipe(s,r)).map(r=>r.name)]);
  const options=names.map(n=>eligible.get(n)).filter(r=>r&&(s.group!=="dinner"||occasionTagsFor(r).includes("birthday"))&&(!cfg.vegetarian||r.tags.includes("vegetarian"))&&(!(cfg.noChicken||cfg.vegetarian)||!hasChickenIngredient(r)&&!ambiguousStock(r))&&(!cfg.milkFree||!hasMilkIngredient(r)));
  return {...s,occasion:"birthday",options,recipe:options.find(r=>r.name===cfg.choices[s.id])||options[0]||null,servings:cfg.batches[s.id]??(s.shared?Math.ceil(cfg.guests/2):cfg.guests)};
 });
}
export const BIRTHDAY_RESTAURANTS=[
 {name:"Conti’s · BF Homes",area:"61 President’s Avenue, BF Homes, Parañaque, Philippines",type:"Function room & catering · fish option",diet:"fish",dish:"Baked Salmon (listed; request a plain preparation)",note:"The regular dish includes a topping, salad and seasoned rice. Ask if a fresh, fully cooked boneless salmon without topping, acidic dressing or butter can be prepared with plain rice and tender vegetables. Salmon is higher in fat; decline if it is a trigger. The branch advertises function rooms and catering; confirm availability, minimum spend and accessibility.",source:"https://www.contis.ph/tools/locations/locations/conti-s-bakeshop-restaurant-bf-homes",menu:"https://www.contis.ph/collections/allergen-milk/products/contis-baked-salmon"},
 {name:"Kenny Rogers Roasters · SM Southmall",area:"SM Southmall, Alabang–Zapote Road, Las Piñas, Philippines",type:"Group roast chicken · conditional option",diet:"chicken",dish:"Classic roasted chicken and rice (request modifications)",note:"The listed four-person meal comes with sides, muffins and soda. Ask for skinless chicken with plain rice, tender non-acidic vegetables and still water; confirm marinade, salt and seasoning before ordering. If chicken is pre-marinated with personal triggers or cannot be adjusted, select another venue. Do not assume the standard meal is reflux-friendly.",source:"https://pickaroo.com/kenny-roger-roasters/products/kenny-rogers-roasters-sm-southmall",menu:"https://pickaroo.com/kenny-roger-roasters/products/kenny-rogers-roasters-sm-southmall/product-detail/211950/1161-roasted-chicken-group-meal"},
 ...NEW_YEAR_RESTAURANTS
];
export const birthdayRestaurants=settings=>{
 const cfg=birthdaySettings(settings);
 return BIRTHDAY_RESTAURANTS.filter(r=>(!cfg.vegetarian||r.diet==="vegetarian")&&(!cfg.noChicken||r.diet!=="chicken"));
};
