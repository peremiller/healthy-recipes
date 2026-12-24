// Automatic ingredient/role-based planning metadata. No claim of clinical
// suitability, nutrient adequacy, or measured weight-loss benefit.
import {refluxConsiderations} from './senior-recipes.mjs';
import {recipeSeasoningProfile} from './recipe-seasonings.mjs';
export const ingredientName=i=>String(Array.isArray(i)?i[2]:i?.name||'').trim();
const ingredientQty=i=>Number(Array.isArray(i)?i[0]:i?.qty);
const words=r=>(r?.ingredients||[]).map(ingredientName);
const matches=(r,p)=>words(r).some(n=>p.test(n));
export const chickenPattern=/\b(chicken|poultry|hen|capon|manok|chooks|chicken-flavou?red)\b/i;
export const hasDeclaredChicken=r=>matches(r,chickenPattern)||chickenPattern.test(r?.name||'')||r?.tags?.some(t=>chickenPattern.test(t));
export const ambiguousStock=r=>matches(r,/\b(stock|broth|bouillon|gravy|seasoning cube|seasoning sachet|meat extract)\b/i)&&words(r).some(n=>/\b(stock|broth|bouillon|gravy|seasoning cube|seasoning sachet|meat extract)\b/i.test(n)&&!/\b(vegetable|mushroom|fish|chicken|poultry|manok)\b/i.test(n));
export const recipeRole=r=>{
 const tags=(r?.tags||[]).map(t=>String(t).toLowerCase());
 if(tags.some(t=>['beverage','drink'].includes(t))||/\b(smoothie|tea|water|juice)\b/i.test(r?.name||'')&&r?.cat==='snack')return 'drink';
 if(tags.includes('sauce')||/\bsauce$/i.test(r?.name||''))return 'sauce';
 if(tags.includes('side')||tags.includes('accompaniment'))return 'side';
 return r?.cat==='snack'?'snack':'meal';
};
const PROTEIN=/\b(tofu|tokwa|tempeh|egg[s]?|chicken breast|ground chicken|fillet|fish|tilapia|salmon|hake|cod|bangus|lapu-lapu|tuna|lentils?|mung beans?|monggo|chickpeas?|yogurt|soy milk)\b/i;
const PRODUCE=/\b(sayote|chayote|patola|pechay|bok choy|malunggay|carrot[s]?|kalabasa|squash|zucchini|eggplant|green beans|sitaw|cabbage|cauliflower|broccoli|mushrooms?|spinach|cucumber|banana|papaya|pear|apple|honeydew|melon)\b/i;
const STARCH=/\b(rice|oats|oatmeal|quinoa|barley|whole[- ]wheat|kamote|sweet potato|potato|ube|pandesal|noodles|bihon|misua|sotanghon|pasta|penne|macaroni|bread)\b/i;
const WHOLE=/\b(brown rice|whole[- ]wheat|whole grain|rolled oats|quinoa|barley)\b/i;
const GENTLE=/\b(steam\w*|poach\w*|bak\w*|boil\w*|simmer\w*|roast\w*|stew\w*)\b/i;
const MAJOR=/\b(tomato(?:es)?|citrus|lime|lemon|calamansi|orange|vinegar|pineapple|coffee|caffeine|espresso|chocolate|cacao|cocoa|peppermint|spearmint|mint|chili|chilli|cayenne|hot sauce|sriracha|jalapeño|wine|beer|rum|alcohol|soda|carbonated|sparkling|bacon|sausage|butter|heavy cream|coconut cream|coconut milk)\b/i;
const RICH=/\b(salmon|bangus|walnuts?|peanut butter|chia seeds|cheese|cream|coconut oil)\b/i;
const CONDITIONAL=/\b(lentils?|mung beans?|chickpeas?|cabbage|cauliflower|broccoli|green beans|ginger|turmeric|cinnamon|black pepper|garlic|onion|yogurt)\b/i;
const ACTIVE_METHOD=/\b(deep[- ]fr(?:y|ied|ying)|shallow[- ]fr(?:y|ied|ying)|raw egg|undercooked|rare fish|serve raw|unpasteurized)\b/i;
const ALT_STOCK=/\b(broth|stock|bouillon|gravy|seasoning)\b/i;
export function preliminaryRecipeAssessment(recipe){
 const role=recipeRole(recipe), ingredients=words(recipe), method=(recipe?.steps||[]).join(' ');
 const valid=ingredients.length>0&&(recipe?.ingredients||[]).every(i=>ingredientName(i)&&Number.isFinite(ingredientQty(i))&&ingredientQty(i)>0)&&Array.isArray(recipe?.steps)&&recipe.steps.some(s=>String(s).trim());
 // Broth alone is not a meaningful protein source. Ingredient quantities and
 // methods still require expert review; the screen is deliberately limited.
 const protein=ingredients.some(n=>PROTEIN.test(n)&&!ALT_STOCK.test(n));
 const produce=ingredients.some(n=>PRODUCE.test(n)),starch=ingredients.some(n=>STARCH.test(n)),whole=ingredients.some(n=>WHOLE.test(n));
 const gentle=GENTLE.test(method), major=matches(recipe,MAJOR)||ACTIVE_METHOD.test(method)||ambiguousStock(recipe);
 const rich=matches(recipe,RICH),conditional=matches(recipe,CONDITIONAL);
 const cautions=[...new Set([...refluxConsiderations(recipe),...recipeSeasoningProfile(recipe,false).caution.map(n=>'Check seasoning: '+n),...(major?['Common trigger, uncertain stock or preparation needs review.']:[]),...(!valid?['Measured ingredients and preparation are required.']:[]),...(role==='meal'&&!(protein&&produce&&starch)?['Check protein, produce and nourishing energy; meal completeness is not established.']:[])])];
 const positives=[protein?'Listed protein ingredient':null,produce?'Listed fruit or vegetables':null,starch?'Listed grain or starchy food':null,whole?'Listed whole grain':null,gentle?'Gentle cooking method listed':null].filter(Boolean);
 const points=(protein?3:0)+(produce?2:0)+(starch?2:0)+(whole?1:0)+(gentle?2:0)-(rich?2:0)-(conditional?1:0)-(major?8:0);
 const priority=!valid?'Awaiting complete recipe':major?'Review needed':points>=8?'Higher preliminary priority':points>=4?'Moderate preliminary priority':'Complementary / lower preliminary priority';
 return {role,valid,major,priority,points,positives,cautions,benefits:positives.length?positives.join('; ')+'. Ingredient-based indicators, not measured nutrient values.':'No specific nutritional advantage established by this ingredient screen.',cautionText:cautions.length?cautions.join(' '):'Review allergy, personal tolerance, serving size and food safety; no common trigger detected is not proof of suitability.'};
}
export const isSaladLike=r=>/\bsalads?\b/i.test(r?.name||'')||r?.tags?.some(t=>/^salads?$/i.test(t));
export function recipeCourse(r){
 const tags=(r?.tags||[]).map(t=>String(t).toLowerCase());
 const role=recipeRole(r);
 if(role==='drink')return 'drink';
 if(role==='sauce')return 'sauce';
 if(role==='side')return 'side';
 if(tags.includes('salad')||isSaladLike(r))return role==='snack'?'dessert':'salad';
 if(tags.includes('appetizer'))return 'starter';
 if(tags.includes('dessert'))return 'dessert';
 if(tags.includes('soup')||/\b(soup|tinola|misua)\b/i.test(r?.name||''))return 'soup';
 if(tags.some(t=>['pasta','noodles'].includes(t))||/\b(pancit|pasta|noodles|penne|macaroni|bihon)\b/i.test(r?.name||''))return 'noodles';
 if(role==='meal'&&r?.cat!=='breakfast')return 'main';
 return role==='snack'?'snack':'breakfast';
}
export function suggestedCelebrationTags(r){
 const screen=preliminaryRecipeAssessment(r),course=recipeCourse(r);
 if(!screen.valid||screen.major||course==='breakfast'||course==='snack')return [];
 if(screen.role==='meal'&&screen.positives.length<3)return [];
 return ['birthday',...(!hasDeclaredChicken(r)&&!ambiguousStock(r)?['media-noche']:[])];
}
export function slotMatchesRecipe(slot,r){
 if(slot.group==='day')return r.cat===(slot.id==='snack'?'snack':slot.id)&&recipeRole(r)===(slot.id==='snack'?'snack':'meal');
 const course=recipeCourse(r);
 return slot.id===course||(slot.id==='main'&&['main','salad'].includes(course)&&recipeRole(r)==='meal');
}
// Existing editorial ranks stay in the same relative order. New reviewed
// recipes are inserted at a comparable ingredient-based position in their role.
export function extendEditorialRows(rows,definitions,roleFor=recipeRole){
 const defs=new Map(definitions.map(r=>[r.name,r]));
 const existing=rows.filter(row=>defs.has(row[0]));
 const known=new Set(existing.map(r=>r[0]));
 const groups=['meal','snack','side','sauce','drink'];
 return groups.flatMap(group=>{
  const base=existing.filter(row=>roleFor(defs.get(row[0]))===group);
  const added=definitions.filter(r=>!known.has(r.name)&&roleFor(r)===group).map(r=>({r,a:preliminaryRecipeAssessment(r)})).sort((a,b)=>b.a.points-a.a.points||a.r.name.localeCompare(b.r.name));
  const bins=Array.from({length:base.length+1},()=>[]);
  for(const {r,a} of added){
   const ahead=base.filter(row=>preliminaryRecipeAssessment(defs.get(row[0])).points>a.points).length;
   bins[ahead].push([r.name,a.benefits,a.cautionText,'automatic']);
  }
  return [...base.flatMap((row,i)=>[...bins[i],row]),...bins[base.length]];
 });
}
