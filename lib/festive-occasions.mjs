// Curated menu suitability tags, not health guarantees or meal-plan prescriptions.
// Explicit dish names avoid tagging unrelated breakfast foods or historical recipes.
import { SENIOR_SALAD_RECIPES, SALMON_RECIPES, isCuratedSeniorRecipe, reviewedDefinitionFor } from "./senior-recipes.mjs";
import {isLegacyReviewedName} from './legacy-reviewed-names.mjs';
import {hasDeclaredChicken,ambiguousStock,suggestedCelebrationTags} from './recipe-intake.mjs';
export const OCCASIONS=Object.freeze([
  {key:"media-noche",label:"New Year's Eve · Media Noche"},
  {key:"birthday",label:"Birthday celebrations"}
]);
const byOccasion = new Map([
  ["media-noche",new Set([
  ...SENIOR_SALAD_RECIPES.map(r=>r.name),
  ...SALMON_RECIPES.map(r=>r.name),
  "Mild Herb-Roasted Tofu Steaks",
  "Mushroom Lentil Holiday Loaf",
  "Baked Tortang Talong with Rice",
  "Tofu and Quinoa Stuffed Zucchini",
  "Kalabasa Sitaw and Soy Milk Tofu Stew",
  "Mild Vegetarian Kare-Kare Bowl",
  "Steamed Egg and Tofu Custard Rice Plate",
  "Golden Kalabasa Mushroom Penne",
  "Creamy Mushroom Soy Macaroni",
  "Cauliflower Tofu White Sauce Pasta",
  "Mild Vegetarian Pancit Bihon",
  "Vegetarian Misua Patola Tofu Soup",
  "Vegetarian Tinola with Rice",
  "Golden Squash Carrot and Lentil Soup",
  "Fresh Lumpiang Gulay with Tofu",
  "Baked Tofu Oat Veggie Balls",
  "Herbed Quinoa Brown Rice Pilaf",
  "Rainbow Tender Steamed Vegetables",
  "Healthy Halo-Halo with Ube and Soy Milk",
  "Gentle Papaya Pear Yogurt Salad",
  "Banana Oat Muffins",
  "Baked Pear Oat Crumble",
  "Banana Chia Soy Pudding",
  "Simple Taho with Banana",
  "Kalabasa Soy Milk Puto",
  "Fresh Cucumber Still Water",
  "Mild Roasted Barley Tea",
  "Tomato-Free Kalabasa Tofu Pasta Sauce",
  "Mild Carrot and Tofu White Sauce",
  "Steamed Tilapia with Sayote and Brown Rice",
  "Poached Bangus with Pechay and Rice",
  "Baked Cod with Kalabasa and Quinoa",
  "Steamed Lapu-Lapu with Patola and Rice",
  "Baked Salmon with Kamote and Pechay",
  "Poached Cream Dory with Vegetable Rice",
  "Baked Hake with Soft Green Beans and Potato",
  "Gentle Tilapia and Patola Misua Soup",
  "Fish and Squash Whole-Wheat Pasta",
  "Mild Chicken Tinola with Sayote and Rice",
  "Chicken and Kalabasa Rice Bowl",
  "Chicken Sotanghon with Patola",
  "Chicken Mushroom Soy Milk Penne",
  "Herb-Baked Chicken and Kamote",
  "Chicken Fresh Lumpia with Rice",
  "Chicken and Vegetable Oat Patties",
  "Chicken Kalabasa and Barley Soup"
])],
  ["birthday",new Set([
  ...SENIOR_SALAD_RECIPES.map(r=>r.name),
  ...SALMON_RECIPES.map(r=>r.name),
  "Mild Herb-Roasted Tofu Steaks",
  "Mushroom Lentil Holiday Loaf",
  "Baked Tortang Talong with Rice",
  "Tofu and Quinoa Stuffed Zucchini",
  "Mild Monggo, Tofu and Malunggay Rice Bowl",
  "Kalabasa Sitaw and Soy Milk Tofu Stew",
  "Mild Vegetarian Kare-Kare Bowl",
  "Steamed Egg and Tofu Custard Rice Plate",
  "Golden Kalabasa Mushroom Penne",
  "Creamy Mushroom Soy Macaroni",
  "Cauliflower Tofu White Sauce Pasta",
  "Mild Vegetarian Pancit Bihon",
  "Vegetarian Misua Patola Tofu Soup",
  "Vegetarian Tinola with Rice",
  "Golden Squash Carrot and Lentil Soup",
  "Fresh Lumpiang Gulay with Tofu",
  "Baked Tofu Oat Veggie Balls",
  "Herbed Quinoa Brown Rice Pilaf",
  "Rainbow Tender Steamed Vegetables",
  "Healthy Halo-Halo with Ube and Soy Milk",
  "Gentle Papaya Pear Yogurt Salad",
  "Banana Oat Muffins",
  "Baked Pear Oat Crumble",
  "Banana Chia Soy Pudding",
  "Simple Taho with Banana",
  "Kalabasa Soy Milk Puto",
  "Plain Fortified Soy Milk and Banana Smoothie",
  "Fresh Cucumber Still Water",
  "Mild Roasted Barley Tea",
  "Tomato-Free Kalabasa Tofu Pasta Sauce",
  "Mild Carrot and Tofu White Sauce",
  "Steamed Tilapia with Sayote and Brown Rice",
  "Poached Bangus with Pechay and Rice",
  "Baked Cod with Kalabasa and Quinoa",
  "Steamed Lapu-Lapu with Patola and Rice",
  "Baked Salmon with Kamote and Pechay",
  "Poached Cream Dory with Vegetable Rice",
  "Baked Hake with Soft Green Beans and Potato",
  "Gentle Tilapia and Patola Misua Soup",
  "Fish and Squash Whole-Wheat Pasta",
  "Mild Chicken Tinola with Sayote and Rice",
  "Chicken and Kalabasa Rice Bowl",
  "Chicken Sotanghon with Patola",
  "Chicken Mushroom Soy Milk Penne",
  "Herb-Baked Chicken and Kamote",
  "Chicken Quinoa Pechay Bowl",
  "Chicken Fresh Lumpia with Rice",
  "Chicken and Vegetable Oat Patties",
  "Chicken Kalabasa and Barley Soup",
  "Steamed Kamote with Plain Yogurt"
])]
]);
// Exclude any explicit chicken ingredient (including chicken stock/broth) from
// Media Noche while preserving birthday and other tags. Chickpeas are not chicken.
export const hasChickenIngredient = recipe => Boolean(hasDeclaredChicken(recipe));
export function occasionTagsFor(recipe){
 const def=reviewedDefinitionFor(recipe);if(!def)return [];
 const eligible=isLegacyReviewedName(def.name)?OCCASIONS.filter(o=>byOccasion.get(o.key).has(def.name)).map(o=>o.key):suggestedCelebrationTags(def);
 return OCCASIONS.filter(o=>eligible.includes(o.key)&&(o.key!=="media-noche"||!hasChickenIngredient(def)&&!ambiguousStock(def)&&!hasChickenIngredient(recipe))).map(o=>o.key);
}
export function refreshOccasionTags(recipe) {
  const managed=new Set(OCCASIONS.map(o=>o.key));
  recipe.tags=[...new Set([...(recipe.tags||[]).filter(t=>!managed.has(t)),...occasionTagsFor(recipe)])];
  return recipe;
}
export function occasionLabel(tag) { return OCCASIONS.find(o=>o.key===tag)?.label || tag; }
