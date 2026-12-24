import {ADDITIONAL_REVIEWED_RECIPES} from "./additional-reviewed-recipes.mjs";
import { applyRecipeSeasoningRevision, SEASONING_REVISED_NAMES } from "./recipe-seasonings.mjs";
import { SENIOR_SALAD_RECIPES as ORIGINAL_SALAD_RECIPES } from "./senior-salad-recipes.mjs";
import { SENIOR_PROTEIN_RECIPES as ORIGINAL_PROTEIN_RECIPES, SALMON_RECIPES as ORIGINAL_SALMON_RECIPES } from "./senior-protein-recipes.mjs";
// Original NourishPlan home recipes. Quantities are for one recipe serving;
// calorie values are approximate ingredient-based estimates, not prescribed targets.
export const SENIOR_COLLECTION = "NourishPlan reflux-conscious vegetarian collection";
export const SENIOR_GUIDANCE = Object.freeze({
  reflux: "https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults/eating-diet-nutrition",
  nutrition: "https://www.nia.nih.gov/health/healthy-eating-nutrition-and-diet/healthy-meal-planning-tips-older-adults",
  foodSafety: "https://www.foodsafety.gov/people-at-risk/older-adults"
});
const define = (name, cat, cal, time, kind, ingredients, steps, note, extra = []) => ({
  name, cat, cal, time, ingredients, steps, source: SENIOR_COLLECTION,
  tags: ["vegetarian", "reflux-conscious", kind, "estimated-calories", ...extra],
  sourceNote: "Original recipe • One serving. Ingredients and energy are estimates for cooking, not a prescribed portion or weight-loss target. " + note,
  imageKey: null
});

const ORIGINAL_SENIOR_DEFINITIONS = [
  define("Banana Chia Soy Oatmeal", "breakfast", 430, 15, "breakfast",
    [[0.5,"cup","rolled oats"],[1,"cup","unsweetened calcium-fortified soy milk"],[1,"pc","ripe banana"],[1,"tbsp","chia seeds"],[1,"tbsp","ground walnuts"]],
    ["Simmer oats in soy milk until soft.","Soak chia separately in water until gelled; stir into oats with sliced banana.","Finish with finely ground walnuts."],
    "Soy supplies protein and fortified calcium; use fully hydrated chia and omit nuts if allergy or reflux symptoms occur.",["vegan","whole-grain"]),
  define("Papaya Yogurt Overnight Oats", "breakfast", 375, 10, "breakfast",
    [[0.5,"cup","rolled oats"],[0.75,"cup","plain pasteurized yogurt"],[0.5,"cup","ripe papaya"],[0.5,"cup","unsweetened calcium-fortified soy milk"]],
    ["Combine oats, yogurt and soy milk in a covered container.","Refrigerate at 4°C or below overnight; add washed, diced papaya just before serving."],
    "Use tolerated dairy or fortified soy yogurt. Keep refrigerated."),
  define("Soft Egg Pechay Pandesal", "breakfast", 420, 15, "breakfast",
    [[2,"pc","egg"],[2,"pc","whole-wheat pandesal"],[1,"cup","pechay"],[1,"tsp","olive oil"],[0.5,"cup","ripe papaya"]],
    ["Wash and chop pechay; cook in oil until tender.","Beat eggs and scramble with pechay until completely set.","Serve with pandesal and papaya."],
    "Eggs supply protein; soften bread if chewing is difficult."),
  define("Creamy Kamote Egg Breakfast Bowl", "breakfast", 420, 20, "breakfast",
    [[200,"g","kamote"],[2,"pc","egg"],[1,"cup","unsweetened calcium-fortified soy milk"],[0.5,"cup","ripe pear"]],
    ["Steam peeled kamote until tender, then mash.","Boil eggs until whites and yolks are firm.","Serve with pear and soy milk."],
    "A complete breakfast combination; fruit and milk can be served alongside."),
  define("Vegetarian Arroz Caldo with Tofu", "breakfast", 440, 35, "breakfast",
    [[0.33,"cup","brown rice"],[150,"g","firm tofu"],[2,"cup","unsalted vegetable broth"],[0.5,"cup","carrot"],[0.5,"cup","malunggay"],[1,"tsp","olive oil"]],
    ["Rinse rice; simmer in broth until very soft, adding water as needed.","Add diced tofu and carrot and simmer until heated through.","Stir in washed malunggay until tender; season with a little olive oil."],
    "No meat broth or fish sauce; cook rice and vegetables to a soft texture.",["vegan"]),
  define("Mild Herb-Roasted Tofu Steaks", "dinner", 470, 35, "main",
    [[180,"g","firm tofu"],[1,"cup","carrot"],[1,"cup","sayote"],[0.75,"cup","cooked brown rice"],[2,"tsp","olive oil"],[1,"tsp","fresh rosemary"]],
    ["Heat oven to 190°C. Slice drained tofu into steaks and chop vegetables.","Brush with oil and rosemary; bake on a lined tray for 25–30 minutes until heated through and vegetables are tender.","Serve with cooked rice."],
    "Choose calcium-set tofu when available; remove tough herb stems.",["vegan","media-noche"]),
  define("Mushroom Lentil Holiday Loaf", "dinner", 480, 50, "main",
    [[0.75,"cup","cooked lentils"],[0.5,"cup","button mushrooms"],[0.33,"cup","rolled oats"],[1,"pc","egg"],[0.5,"cup","carrot"],[1,"tsp","olive oil"],[0.75,"cup","steamed kalabasa"],[1,"tbsp","fresh parsley"]],
    ["Heat oven to 180°C; soften chopped mushrooms and carrot in oil.","Mash lentils and mix with oats, cooked vegetables, parsley and beaten egg.","Pack into a small lined loaf pan and bake until center reaches 71°C, about 30–40 minutes.","Slice and serve with steamed kalabasa."],
    "Lentils provide fiber and protein; adjust according to bloating tolerance.",["media-noche"]),
  define("Baked Tortang Talong with Rice", "lunch", 500, 30, "main",
    [[1,"pc","eggplant"],[2,"pc","egg"],[0.5,"cup","carrot"],[1,"tsp","olive oil"],[0.75,"cup","cooked brown rice"],[1,"cup","pechay"]],
    ["Steam eggplant until soft, peel and flatten.","Mix eggs with grated carrot, coat eggplant, and bake in an oiled dish at 180°C until eggs are fully set.","Serve with rice and steamed pechay."],
    "No ketchup or spicy dipping sauce is necessary.",["media-noche"]),
  define("Tofu and Quinoa Stuffed Zucchini", "dinner", 440, 35, "main",
    [[1,"pc","zucchini"],[150,"g","firm tofu"],[0.75,"cup","cooked quinoa"],[0.5,"cup","carrot"],[2,"tsp","olive oil"],[1,"tbsp","fresh basil"]],
    ["Halve zucchini lengthwise and scoop a shallow channel.","Mix crumbled tofu, quinoa, shredded carrot, oil and basil; fill zucchini.","Bake at 190°C for 25–30 minutes until tender and hot."],
    "Remove tough zucchini skin if needed; quinoa and tofu supply protein.",["vegan","media-noche"]),
  define("Mild Monggo, Tofu and Malunggay Rice Bowl", "lunch", 520, 30, "main",
    [[0.75,"cup","cooked mung beans"],[120,"g","firm tofu"],[0.5,"cup","malunggay"],[0.75,"cup","cooked brown rice"],[1,"cup","unsalted vegetable broth"],[1,"tsp","olive oil"]],
    ["Simmer cooked mung beans and broth until creamy.","Add cubed tofu and washed malunggay; simmer until hot and tender.","Serve with rice and olive oil."],
    "No bagoong, fish sauce or meat broth. Beans can cause gas; choose a tolerated alternative if needed.",["vegan"]),
  define("Kalabasa Sitaw and Soy Milk Tofu Stew", "dinner", 490, 30, "main",
    [[1,"cup","kalabasa"],[1,"cup","sitaw"],[150,"g","firm tofu"],[0.75,"cup","unsweetened calcium-fortified soy milk"],[0.75,"cup","cooked brown rice"],[1,"tsp","olive oil"]],
    ["Simmer chopped squash and sitaw in water until soft.","Add tofu and soy milk and warm gently without boiling.","Serve with rice and olive oil."],
    "Uses soy milk instead of rich coconut cream; choose tolerated portion sizes.",["vegan"]),
  define("Mild Vegetarian Kare-Kare Bowl", "lunch", 610, 35, "main",
    [[150,"g","firm tofu"],[1,"cup","eggplant"],[1,"cup","pechay"],[0.5,"cup","sitaw"],[2,"tbsp","unsalted peanut butter"],[1,"cup","unsalted vegetable broth"],[0.75,"cup","cooked brown rice"]],
    ["Steam the vegetables until tender.","Whisk peanut butter into warm vegetable broth; simmer until smooth.","Add tofu and vegetables and warm thoroughly. Serve with rice."],
    "Contains peanuts, and rich nut sauces may trigger reflux in some people; replace with squash-tofu sauce if needed.",["vegan"]),
  define("Steamed Egg and Tofu Custard Rice Plate", "dinner", 475, 30, "main",
    [[2,"pc","egg"],[150,"g","silken tofu"],[0.5,"cup","unsalted vegetable broth"],[0.5,"cup","carrot"],[0.75,"cup","cooked brown rice"],[1,"cup","pechay"]],
    ["Whisk eggs with broth and gently fold in tofu and minced carrot.","Pour into a heatproof bowl, cover and steam until center reaches 71°C.","Serve with warm rice and soft steamed pechay."],
    "Soft texture may suit some seniors; diagnosed swallowing difficulties need individual assessment.",["media-noche"]),
  define("Golden Kalabasa Mushroom Penne", "lunch", 540, 30, "pasta",
    [[80,"g","whole-wheat penne"],[1,"cup","kalabasa"],[150,"g","silken tofu"],[0.5,"cup","unsweetened calcium-fortified soy milk"],[0.5,"cup","button mushrooms"],[1,"tsp","olive oil"],[1,"tbsp","fresh basil"]],
    ["Boil penne according to package instructions.","Steam squash; blend with tofu and soy milk until smooth.","Gently cook mushrooms in oil, stir in sauce and heat thoroughly.","Toss with pasta and basil."],
    "Tomato-free creamy sauce; canned mushrooms may be drained and rinsed to reduce sodium.",["vegan","media-noche"]),
  define("Creamy Mushroom Soy Macaroni", "dinner", 500, 25, "pasta",
    [[80,"g","whole-wheat macaroni"],[1,"cup","button mushrooms"],[150,"g","silken tofu"],[0.75,"cup","unsweetened calcium-fortified soy milk"],[1,"tsp","cornstarch"],[1,"tsp","olive oil"]],
    ["Cook macaroni until tender.","Cook sliced mushrooms in oil; blend tofu with soy milk and cornstarch.","Add sauce to mushrooms and simmer gently, stirring until thickened and hot. Toss with pasta."],
    "No heavy cream or garlic required; check mushroom and soy tolerance.",["vegan"]),
  define("Cauliflower Tofu White Sauce Pasta", "lunch", 490, 30, "pasta",
    [[80,"g","whole-wheat pasta"],[1.5,"cup","cauliflower"],[150,"g","silken tofu"],[0.5,"cup","unsweetened calcium-fortified soy milk"],[1,"tsp","olive oil"],[1,"tbsp","fresh parsley"]],
    ["Cook pasta. Steam cauliflower until soft.","Blend cauliflower, tofu, soy milk and oil. Heat gently until hot.","Toss with pasta and parsley."],
    "Cauliflower may cause bloating; substitute tender squash if it is better tolerated.",["vegan"]),
  define("Mild Vegetarian Pancit Bihon", "lunch", 510, 30, "noodles",
    [[70,"g","bihon noodles"],[150,"g","firm tofu"],[1,"cup","cabbage"],[0.5,"cup","carrot"],[0.5,"cup","green beans"],[1,"cup","unsalted vegetable broth"],[1,"tsp","olive oil"]],
    ["Soak noodles according to package directions.","Simmer thinly sliced vegetables and tofu in broth until tender and hot.","Add noodles, stir until soft and finish with oil."],
    "Uses vegetarian broth instead of oyster or fish sauce; no acidic garnish is required.",["vegan","media-noche"]),
  define("Vegetarian Misua Patola Tofu Soup", "dinner", 420, 25, "soup",
    [[65,"g","misua noodles"],[150,"g","firm tofu"],[1,"cup","patola"],[0.5,"cup","carrot"],[2,"cup","unsalted vegetable broth"],[1,"tsp","olive oil"]],
    ["Use egg-free noodles with no animal broth or fish seasoning.","Simmer peeled patola, carrot and tofu in broth until soft.","Add misua and cook according to package directions; finish with oil."],
    "Choose lower-sodium noodles or adjust broth salt; check wheat allergy.",["vegan"]),
  define("Vegetarian Tinola with Rice", "dinner", 460, 30, "soup",
    [[180,"g","firm tofu"],[1,"cup","sayote"],[0.5,"cup","malunggay"],[0.75,"cup","cooked brown rice"],[2,"cup","unsalted vegetable broth"],[1,"tsp","olive oil"],[0.5,"tsp","fresh ginger"]],
    ["Bring broth to a gentle simmer; add cubed sayote, tofu and ginger if tolerated.","Cook until everything is tender and hot; add malunggay for the final minutes.","Serve with rice and olive oil."],
    "Ginger may not suit everyone. Omit it if symptomatic; no fish sauce.",["vegan"]),
  define("Golden Squash Carrot and Lentil Soup", "lunch", 480, 35, "soup",
    [[1,"cup","kalabasa"],[0.75,"cup","carrot"],[0.75,"cup","cooked red lentils"],[1,"cup","unsweetened calcium-fortified soy milk"],[1,"cup","unsalted vegetable broth"],[1,"slice","whole-wheat bread"],[1,"tsp","olive oil"]],
    ["Simmer squash, carrot and cooked lentils in broth until very soft.","Blend carefully; stir in soy milk and oil, then heat through.","Serve with soft whole-wheat bread."],
    "A protein-containing soup with a grain accompaniment; thin to a comfortable texture.",["vegan","media-noche"]),
  define("Fresh Lumpiang Gulay with Tofu", "snack", 310, 25, "appetizer",
    [[2,"pc","fresh lumpia wrapper"],[100,"g","firm tofu"],[0.5,"cup","sayote"],[0.5,"cup","carrot"],[0.5,"cup","cabbage"],[1,"tsp","olive oil"]],
    ["Steam sliced vegetables and tofu until tender and hot.","Check wrappers are vegetarian and cook if required by the package.","Wrap with cooled vegetables and tofu; serve without raw garlic or vinegar."],
    "Use soft wrappers and eat as a snack or alongside a complete meal.",["media-noche"]),
  define("Baked Tofu Oat Veggie Balls", "snack", 345, 30, "appetizer",
    [[120,"g","firm tofu"],[0.25,"cup","rolled oats"],[1,"pc","egg"],[0.5,"cup","carrot"],[1,"tsp","olive oil"],[1,"tbsp","fresh parsley"]],
    ["Mash tofu; combine with oats, grated carrot, parsley and beaten egg.","Form small balls, place on lined tray and brush with oil.","Bake at 190°C until center reaches 71°C."],
    "Serve with squash sauce or alongside rice and vegetables for a main meal.",["media-noche"]),
  define("Herbed Quinoa Brown Rice Pilaf", "snack", 270, 20, "side",
    [[0.5,"cup","cooked quinoa"],[0.5,"cup","cooked brown rice"],[0.5,"cup","carrot"],[0.5,"cup","green beans"],[1,"tsp","olive oil"],[1,"tbsp","fresh parsley"]],
    ["Steam vegetables until tender.","Warm rice and quinoa with vegetables, oil and parsley; stir well.","Pair with tofu, egg or beans and other vegetables."],
    "A side dish, not a complete main meal.",["vegan","media-noche","accompaniment"]),
  define("Rainbow Tender Steamed Vegetables", "snack", 130, 15, "side",
    [[0.5,"cup","broccoli"],[0.5,"cup","carrot"],[0.5,"cup","green beans"],[0.5,"cup","sayote"],[1,"tsp","olive oil"]],
    ["Wash and cut vegetables into manageable pieces.","Steam until tender enough for easy chewing; drizzle with oil.","Serve alongside protein and grains."],
    "Substitute a tolerated vegetable if broccoli causes bloating.",["vegan","media-noche","accompaniment"]),
  define("Healthy Halo-Halo with Ube and Soy Milk", "snack", 370, 25, "dessert",
    [[0.25,"cup","ripe banana"],[0.25,"cup","ripe papaya"],[0.25,"cup","honeydew melon"],[0.25,"cup","steamed ube"],[0.25,"cup","cooked mung beans"],[0.25,"cup","silken tofu"],[0.25,"cup","plain agar jelly"],[0.75,"cup","unsweetened calcium-fortified soy milk"],[0.5,"cup","shaved ice"]],
    ["Steam ube until soft; chill cooked beans and tofu promptly.","Prepare plain agar jelly according to packet instructions and refrigerate.","Wash and dice ripe fruit. Layer fruit, beans, tofu, jelly and ube.","Add shaved ice and soy milk immediately before serving."],
    "Use chilled milk without ice if cold desserts cause discomfort. Choose familiar fruits; beans may cause bloating.",["vegan","media-noche"]),
  define("Gentle Papaya Pear Yogurt Salad", "snack", 225, 10, "dessert",
    [[0.5,"cup","ripe papaya"],[0.5,"cup","ripe pear"],[0.5,"cup","honeydew melon"],[0.5,"cup","plain pasteurized yogurt"]],
    ["Wash, peel if needed and dice ripe fruit.","Fold into yogurt and serve promptly or refrigerate at 4°C or below."],
    "Use plain fortified soy yogurt if dairy is not tolerated.",["media-noche"]),
  define("Banana Oat Muffins", "snack", 330, 30, "dessert",
    [[0.5,"cup","rolled oats"],[1,"pc","ripe banana"],[1,"pc","egg"],[0.25,"cup","unsweetened calcium-fortified soy milk"],[0.5,"tsp","baking powder"]],
    ["Heat oven to 175°C. Blend oats into flour; mix with mashed banana, egg, soy milk and baking powder.","Divide into two small muffin cups and bake for 20–25 minutes until centers are cooked through.","Cool before serving."],
    "One recipe makes two small muffins; store leftovers promptly."),
  define("Baked Pear Oat Crumble", "snack", 290, 25, "dessert",
    [[1,"pc","ripe pear"],[0.33,"cup","rolled oats"],[1,"tsp","olive oil"],[0.25,"cup","plain pasteurized yogurt"]],
    ["Slice ripe pear into a small baking dish.","Toss oats with oil and scatter over pears; bake at 180°C until soft, about 20 minutes.","Serve with yogurt if tolerated."],
    "Peel the pear for a softer texture; use fortified soy yogurt if desired."),
  define("Banana Chia Soy Pudding", "snack", 290, 10, "dessert",
    [[1,"cup","unsweetened calcium-fortified soy milk"],[2,"tbsp","chia seeds"],[1,"pc","ripe banana"]],
    ["Stir chia into soy milk and refrigerate covered until completely hydrated, at least two hours.","Stir again and top with mashed banana."],
    "Do not serve dry chia. If swallowing difficulty is present, seek clinician guidance about safe textures.",["vegan"]),
  define("Simple Taho with Banana", "snack", 230, 10, "dessert",
    [[200,"g","silken tofu"],[0.25,"cup","cooked sago"],[0.5,"pc","ripe banana"]],
    ["Cook sago according to the package directions; drain.","Warm silken tofu gently and top with cooked sago and mashed banana."],
    "Check individual tolerance for chewy tapioca; omit sago when a clinician recommends a modified texture.",["vegan"]),
  define("Kalabasa Soy Milk Puto", "snack", 300, 30, "dessert",
    [[0.5,"cup","rice flour"],[0.5,"cup","steamed kalabasa"],[0.5,"cup","unsweetened calcium-fortified soy milk"],[0.5,"tsp","baking powder"]],
    ["Mash squash until smooth; whisk with soy milk.","Stir in rice flour and baking powder; spoon into small molds.","Steam until the centers are set, about 15–20 minutes. Cool slightly."],
    "Choose soft texture; serve as a snack with a protein-containing beverage.",["vegan"]),
  define("Plain Fortified Soy Milk and Banana Smoothie", "snack", 210, 5, "beverage",
    [[1,"cup","unsweetened calcium-fortified soy milk"],[1,"pc","ripe banana"]],
    ["Blend pasteurized or shelf-stable soy milk with ripe banana until smooth.","Serve immediately or chill promptly."],
    "A nutritious beverage, not a meal replacement.",["vegan","accompaniment"]),
  define("Fresh Cucumber Still Water", "snack", 10, 5, "beverage",
    [[1,"cup","drinking water"],[0.25,"cup","cucumber"]],
    ["Wash cucumber and slice thinly.","Add to safe drinking water; serve chilled or at room temperature.","Keep refrigerated if preparing ahead."],
    "Hydration without caffeine, carbonation or acidic fruit juice; not a detox drink.",["vegan","accompaniment"]),
  define("Mild Roasted Barley Tea", "snack", 5, 10, "beverage",
    [[1,"tbsp","roasted barley tea"],[1,"cup","drinking water"]],
    ["Check the packet contains only roasted barley.","Steep or simmer according to its directions, then strain and cool to a comfortable temperature."],
    "Naturally caffeine-free if pure barley; contains gluten. Water is also a good choice.",["vegan","accompaniment"]),
  define("Tomato-Free Kalabasa Tofu Pasta Sauce", "snack", 150, 20, "sauce",
    [[0.5,"cup","kalabasa"],[100,"g","silken tofu"],[0.25,"cup","unsweetened calcium-fortified soy milk"],[1,"tsp","olive oil"],[1,"tbsp","fresh basil"]],
    ["Steam squash until soft.","Blend with tofu, soy milk and oil; gently heat until hot.","Stir in basil and serve with cooked pasta or vegetables."],
    "A sauce, not a stand-alone meal. Check tolerance to soy.",["vegan","accompaniment"]),
  define("Mild Carrot and Tofu White Sauce", "snack", 150, 20, "sauce",
    [[0.75,"cup","carrot"],[100,"g","silken tofu"],[0.25,"cup","unsweetened calcium-fortified soy milk"],[1,"tsp","olive oil"],[1,"tbsp","fresh parsley"]],
    ["Boil carrots until very soft.","Blend with tofu, soy milk and oil. Warm gently until hot and stir in parsley."],
    "Serve with pasta and vegetables; not a meal replacement.",["vegan","accompaniment"])
];

// A curated filter is tied to the original recipe rather than a user-editable tag.
// Edited or imported lookalikes must not inherit the curated status.
const key = input => String(input || "").trim().toLowerCase();
export function seniorRecipeSignature(item) {
  return JSON.stringify([key(item.name), item.cat, (item.ingredients || []).map(i => Array.isArray(i)
    ? [Number(i[0]), key(i[1]), key(i[2])] : [Number(i.qty), key(i.unit), key(i.name)]),
    (item.steps || []).map(key)]);
}
export const SENIOR_RECIPE_DEFINITIONS=ORIGINAL_SENIOR_DEFINITIONS.map(applyRecipeSeasoningRevision);
export const SENIOR_PROTEIN_RECIPES=ORIGINAL_PROTEIN_RECIPES.map(applyRecipeSeasoningRevision);
export const SENIOR_SALAD_RECIPES=ORIGINAL_SALAD_RECIPES.map(applyRecipeSeasoningRevision);
export const SALMON_RECIPES=SENIOR_PROTEIN_RECIPES.filter(r=>ORIGINAL_SALMON_RECIPES.some(old=>old.name===r.name));
export const LEGACY_SENIOR_RECIPES = [...ORIGINAL_SENIOR_DEFINITIONS, ...ORIGINAL_PROTEIN_RECIPES, ...ORIGINAL_SALAD_RECIPES];
export const ALL_SENIOR_RECIPES = [...SENIOR_RECIPE_DEFINITIONS, ...SENIOR_PROTEIN_RECIPES, ...SENIOR_SALAD_RECIPES, ...ADDITIONAL_REVIEWED_RECIPES];
const revisionsByName = new Map(ALL_SENIOR_RECIPES.filter(r=>SEASONING_REVISED_NAMES.includes(r.name)).map(r=>[r.name,r]));
const oldSignatures = new Map(LEGACY_SENIOR_RECIPES.filter(r=>revisionsByName.has(r.name)).map(r=>[seniorRecipeSignature(r),revisionsByName.get(r.name)]));
// Only exact known v24 definitions are migrated. Do not overwrite user-modified
// recipes, custom photos, IDs, notes, or plan references.
export function migrateRecipeSeasoning(item){
 const updated=oldSignatures.get(seniorRecipeSignature(item));
 if(!updated)return item;
 const tuple=Array.isArray(item.ingredients?.[0]);
 return {...item,ingredients:updated.ingredients.map(([qty,unit,name])=>tuple?[qty,unit,name]:{qty,unit,name}),steps:[...updated.steps]};
}
const curated = new Map(ALL_SENIOR_RECIPES.map(r => [seniorRecipeSignature(r), r]));
export const reviewedDefinitionFor = item => item ? curated.get(seniorRecipeSignature(item))||null : null;
export const isCuratedSeniorRecipe = item => Boolean(reviewedDefinitionFor(item));
export function refluxConsiderations(item) {
  const ingredientText = (item?.ingredients || []).map(i => key(Array.isArray(i) ? i[2] : i.name)).join(" | ");
  const concerns = [];
  const add = (pattern, label) => { if (pattern.test(ingredientText)) concerns.push(label); };
  add(/\b(tomato(?:es)?|citrus|orange|lemon|lime|calamansi|vinegar|pineapple)\b/, "Acidic ingredients");
  add(/\b(coffee|espresso|black tea|green tea|cacao|cocoa|chocolate)\b/, "Coffee, caffeine or chocolate");
  add(/\b(mint|peppermint|spearmint)\b/, "Mint");
  add(/\b(chili|chilli|cayenne|hot sauce|sriracha|jalapeño)\b/, "Spicy ingredients");
  add(/\b(cream|butter|coconut oil|coconut milk|cheese|bacon|sausage)\b/, "Rich or higher-fat ingredients (check amounts)");
  add(/\bsalmon\b/, "Salmon is naturally higher in fat; choose a tolerated serving or a reviewed lean-fish alternative");
  add(/\b(alcohol|wine|beer|spirits|rum)\b/, "Alcohol");
  add(/\b(garlic|onion)\b/, "Onion or garlic, if personally triggering");
  add(/\b(ginger|turmeric|cinnamon|paprika|black pepper)\b/, "Pungent or optional spices, if personally triggering");
  add(/\b(soy sauce|fish sauce|oyster sauce|patis|bagoong|bouillon|salted|iodized salt|table salt|garlic salt)\b/, "Salty condiments or seasonings (check sodium)");
  add(/\b(lentil|lentils|chickpea|chickpeas|beans|cabbage|cauliflower|broccoli)\b/, "Potential bloating from beans or vegetables");
  return concerns;
}

export const isSeniorMealCandidate = item => isCuratedSeniorRecipe(item) && !(item.tags || []).includes("accompaniment") && !curated.get(seniorRecipeSignature(item))?.tags.includes("accompaniment");
