// Production quality gate: every exact reviewed public meal has all four
// attributes before a build can be published. No runtime credentials or charges.
import {readFile,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {ALL_SENIOR_RECIPES} from '../lib/senior-recipes.mjs';
import {mealRankAssessment} from '../lib/meal-ranking.mjs';
import {saladAssessment} from '../lib/salad-ranking.mjs';
import {isLegacyReviewedName} from '../lib/legacy-reviewed-names.mjs';
import {occasionTagsFor,hasChickenIngredient} from '../lib/festive-occasions.mjs';
import {recipePriceBreakdown} from '../lib/new-year-prices.mjs';
import {resolveRecipeVisual} from '../lib/recipe-photos.mjs';
import {preliminaryRecipeAssessment,isSaladLike,ambiguousStock,suggestedCelebrationTags} from '../lib/recipe-intake.mjs';
import {newYearMenu} from '../lib/new-year-plan.mjs';
import {birthdayMenu} from '../lib/birthday-plan.mjs';
export async function validateRecipeIntake(recipes=ALL_SENIOR_RECIPES){
 const issues=[],seen=new Set(),images=new Set(),assets=new Map(),ranks=new Set();
 for(const recipe of recipes){
  const prefix=recipe.name+': ';
  if(!recipe.name||seen.has(recipe.name.toLowerCase()))issues.push(prefix+'missing/duplicate recipe name');
  seen.add(recipe.name.toLowerCase());
  const assessment=mealRankAssessment(recipe),screen=preliminaryRecipeAssessment(recipe),price=recipePriceBreakdown(recipe),visual=resolveRecipeVisual(recipe),tags=occasionTagsFor(recipe);
  if(!assessment||ranks.has(assessment.rank))issues.push(prefix+'missing or duplicate meal rank');else ranks.add(assessment.rank);
  if(isSaladLike(recipe)&&!saladAssessment(recipe))issues.push(prefix+'missing salad rank');
  if(!screen.valid)issues.push(prefix+'missing measured ingredients or method');
  if(!isLegacyReviewedName(recipe.name)&&screen.major)issues.push(prefix+'potential trigger, ambiguous stock or unsafe preparation needs recipe review');
  if(!price.complete||!(price.total>=0))issues.push(prefix+'missing ingredient prices: '+price.unpriced.map(i=>i.name+' ('+i.unit+')').join(', '));
  if(tags.includes('media-noche')&&(hasChickenIngredient(recipe)||ambiguousStock(recipe)))issues.push(prefix+'chicken/uncertain stock in New Year tag');
  if(!isLegacyReviewedName(recipe.name)&&suggestedCelebrationTags(recipe).some(t=>!tags.includes(t)))issues.push(prefix+'missing applicable celebration tag');
  if(visual.status!=='reviewed'||!/^\/assets\/food\/[a-z0-9/.-]+\.webp$/i.test(visual.src||'')||visual.src.includes('..')){
   issues.push(prefix+'missing matching reviewed finished-dish image; register a visually checked local WebP');continue;
  }
  const cell=visual.src+'|'+visual.column+'|'+visual.row;
  if(images.has(cell))issues.push(prefix+'dish image cell is reused');
  images.add(cell);
  try{
   if(!assets.has(visual.src)){
    const file=new URL('..'+visual.src,import.meta.url),bytes=await readFile(file);
    if((await stat(file)).size<1000||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')throw Error('invalid WebP');
    assets.set(visual.src,createHash('sha256').update(bytes).digest('hex'));
   }
   if(visual.sha256&&assets.get(visual.src)!==visual.sha256)throw Error('image bytes differ from reviewed record');
  }catch(error){issues.push(prefix+'image asset invalid/missing: '+error.message);}
 }
 const nyNames=new Set(newYearMenu(recipes).flatMap(s=>s.options.map(r=>r.name)));
 const bdNames=new Set(birthdayMenu(recipes).flatMap(s=>s.options.map(r=>r.name)));
 for(const recipe of recipes.filter(r=>!isLegacyReviewedName(r.name))){
  const tags=occasionTagsFor(recipe);
  // Sauces are tagged accompaniments but neither feast has a standalone sauce slot.
  if(recipe.tags?.includes('sauce'))continue;
  if(tags.includes('media-noche')&&!nyNames.has(recipe.name))issues.push(recipe.name+': applicable New Year recipe is not selectable');
  if(tags.includes('birthday')&&!bdNames.has(recipe.name))issues.push(recipe.name+': applicable birthday recipe is not selectable');
 }
 return issues;
}
if(process.argv[1]&&new URL(import.meta.url).pathname===process.argv[1]){
 const issues=await validateRecipeIntake();
 if(issues.length)throw Error('Recipe publication checks failed:\n'+issues.join('\n'));
 console.log('Recipe intake gate passed:',ALL_SENIOR_RECIPES.length,'reviewed recipes have ranks, matching images, prices and applicable tags.');
}
