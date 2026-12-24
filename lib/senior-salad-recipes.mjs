// Original one-serving salad adaptations; cooked, soft ingredients and mild dressings.
// Energy is descriptive and approximate, never a weight-loss prescription.
const define=(name,cat,cal,time,protein,kind,ingredients,steps,note,extra=[])=>({
 name,cat,cal,time,ingredients,steps,
 source:"NourishPlan reflux-conscious salad collection",
 tags:["salad",protein,"reflux-conscious",kind,"estimated-calories",...extra],
 sourceNote:"Original recipe • One recipe serving; ingredient prices and energy are estimates. "+note,
 imageKey:null
});
const soyNote="Choose plain calcium-set tofu if available; check soy allergy and personal tolerance.";
const fishNote="Choose plain boneless fish; inspect carefully for remaining bones. Cook fish to 63°C (145°F). Keep refrigerated before cooking and avoid acidic or spicy dressing.";
export const SENIOR_SALAD_RECIPES=[
 define("Warm Kalabasa Tofu and Quinoa Salad","lunch",410,25,"vegetarian","main",
  [[1,"cup","kalabasa"],[150,"g","firm tofu"],[0.75,"cup","cooked quinoa"],[1,"tsp","olive oil"],[1,"tbsp","fresh parsley"]],
  ["Wash, peel and cube the squash; steam until fork-tender.","Cut tofu into small cubes and steam until hot. Warm fully cooked quinoa.","Gently fold tofu, quinoa and squash together with olive oil and washed finely chopped parsley. Serve warm."],
  soyNote+" Protein and grain make this a substantial salad.",["vegan"]),
 define("Soft Potato Egg and Sayote Salad","lunch",375,25,"vegetarian","main",
  [[200,"g","potato"],[2,"pc","egg"],[0.5,"cup","sayote"],[0.5,"cup","carrot"],[1,"tsp","olive oil"],[1,"tbsp","fresh parsley"]],
  ["Wash, peel and dice potato, sayote and carrot; steam until very tender.","Boil eggs until both whites and yolks are firm; cool briefly, peel and cut into small pieces.","Fold the warm vegetables and egg together with olive oil, a little reserved cooking water and finely chopped washed parsley. Serve promptly."],
  "Eggs supply protein. No mayonnaise, cream or acidic dressing; if eggs are a personal trigger choose a tolerated tofu salad."),
 define("Steamed Kamote Pechay and Tofu Salad","dinner",365,25,"vegetarian","main",
  [[200,"g","kamote"],[150,"g","firm tofu"],[1,"cup","pechay"],[1,"tsp","olive oil"],[1,"tbsp","fresh parsley"]],
  ["Peel and dice kamote; steam until fork-tender.","Wash pechay well, remove tough stems, chop and steam until soft. Steam tofu cubes until hot.","Gently toss the kamote, tofu and pechay with olive oil and finely chopped washed parsley; serve warm."],
  soyNote+" Remove tough vegetable stems; adapt texture to individual chewing needs.",["vegan"]),
 define("Warm Lentil Carrot and Zucchini Salad","snack",250,20,"vegetarian","side",
  [[0.75,"cup","cooked lentils"],[0.5,"cup","carrot"],[0.5,"pc","zucchini"],[1,"tsp","olive oil"],[1,"tbsp","fresh parsley"]],
  ["Wash and dice carrot and zucchini; steam until tender.","Heat fully cooked lentils until hot and soft; drain any excess cooking liquid.","Gently combine lentils and vegetables with olive oil and finely chopped washed parsley. Serve as a side."],
  "Lentils provide fiber and plant protein but can increase gas or bloating. Choose another salad if not tolerated; this is a side, not a meal replacement.",["vegan","accompaniment"]),
 define("Mild Whole-Wheat Macaroni and Tofu Salad","lunch",495,25,"vegetarian","main",
  [[80,"g","whole-wheat macaroni"],[120,"g","firm tofu"],[0.5,"cup","carrot"],[0.5,"cup","kalabasa"],[1,"tsp","olive oil"],[1,"tbsp","fresh basil"]],
  ["Cook macaroni in water until soft; drain, keeping a little cooking water.","Peel and dice carrot and squash; steam until soft. Steam tofu cubes until hot.","Toss pasta, soft vegetables and tofu with olive oil, a little reserved water and finely chopped washed basil. Serve warm."],
  soyNote+" Check pasta label for no chicken ingredients; no mayonnaise or rich sauce.",["vegan","pasta"]),
 define("Papaya Pear Banana and Silken Tofu Salad","snack",225,10,"vegetarian","dessert",
  [[0.5,"cup","ripe papaya"],[0.5,"cup","ripe pear"],[0.5,"pc","ripe banana"],[100,"g","silken tofu"]],
  ["Wash fruit before peeling; remove seeds and core. Use ripe, soft fruit, cut into small pieces.","Choose refrigerated ready-to-eat pasteurized or aseptically packed plain silken tofu; drain using clean utensils and cut into small cubes.","Fold fruit and tofu together gently just before serving. Keep chilled at 4°C or below until service; refrigerate leftovers within two hours (one hour above 32°C)."],
  soyNote+" Serve only if fruit and soy are tolerated. No syrup or milk ingredients; suitable as a dessert or snack.",["vegan"]),
 define("Steamed Tilapia Brown Rice and Sayote Salad","lunch",365,30,"fish","main",
  [[120,"g","boneless tilapia fillet"],[0.75,"cup","cooked brown rice"],[1,"cup","sayote"],[0.5,"cup","carrot"],[1,"tsp","olive oil"],[1,"tbsp","fresh parsley"]],
  ["Wash, peel and dice sayote and carrot; steam until very tender.","Steam tilapia until the center reaches 63°C; inspect carefully for bones and flake into small pieces.","Warm cooked brown rice, mix gently with the steamed vegetables and fish, and finish with olive oil and finely chopped washed parsley. Serve warm."],
  fishNote+" A mild fish-and-grain salad; choose a plant-protein option for fish allergy."),
 define("Poached Dory Potato and Pechay Salad","dinner",340,25,"fish","main",
  [[150,"g","boneless cream dory fillet"],[200,"g","potato"],[1,"cup","pechay"],[1,"tsp","olive oil"],[1,"tbsp","fresh parsley"]],
  ["Wash and dice potato; steam until very tender. Wash pechay, remove tough stems and steam until soft.","Gently poach plain dory in water until internal temperature reaches 63°C. Check for bones and flake.","Combine potato, wilted pechay and fish with olive oil and finely chopped washed parsley; serve warm."],
  fishNote+" Check that packaged dory contains no added salty seasonings."),
 define("Baked Salmon Quinoa and Green Bean Salad","dinner",425,30,"fish","main",
  [[100,"g","boneless salmon fillet"],[0.75,"cup","cooked quinoa"],[0.5,"cup","green beans"],[0.5,"cup","carrot"],[0.5,"tsp","olive oil"]],
  ["Preheat oven to 180°C. Bake plain salmon on a lined tray until the center reaches 63°C; inspect for bones and flake.","Wash, trim and finely chop green beans and carrots; steam until very tender.","Warm cooked quinoa and gently toss it with salmon flakes, cooked vegetables and olive oil. Serve warm."],
  fishNote+" Salmon is naturally higher in fat, and beans can cause gas; choose the tilapia or another tolerated salad if either worsens symptoms.")
];
