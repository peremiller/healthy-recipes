// End-to-end synthetic source release, isolated from the real catalog.
// A copied WebP is a file-validation fixture, NOT a real dish-photo review.
import assert from 'node:assert/strict';
import {cp,writeFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {ALL_SENIOR_RECIPES} from '../lib/senior-recipes.mjs';
const temp=await mkdtemp(join(tmpdir(),'recipe-publish-fixture-'));
try{
 for(const dir of ['lib','scripts','assets'])await cp(dir,join(temp,dir),{recursive:true});
 const salad=ALL_SENIOR_RECIPES.find(r=>r.name==='Steamed Tilapia Brown Rice and Sayote Salad');
 const chicken=ALL_SENIOR_RECIPES.find(r=>r.name==='Chicken and Kalabasa Rice Bowl');
 const additions=[{...salad,name:'Synthetic reviewed intake salad fixture',tags:salad.tags.filter(t=>!['birthday','media-noche'].includes(t))},{...chicken,name:'Synthetic reviewed chicken fixture',tags:chicken.tags.filter(t=>!['birthday','media-noche'].includes(t))}];
 await writeFile(join(temp,'lib/additional-reviewed-recipes.mjs'),'export const ADDITIONAL_REVIEWED_RECIPES='+JSON.stringify(additions)+';');
 const runner=(script,args=[])=>execFileSync(process.execPath,[join(temp,script),...args],{cwd:temp,stdio:'pipe'}).toString();
 assert.throws(()=>runner('scripts/validate-recipe-intake.mjs'),/missing matching reviewed finished-dish image/);
 for(const [index,r] of additions.entries()){
  // Synthetic WebP bytes only. Never installed into the production repository.
  runner('scripts/register-recipe-image.mjs',[r.name,join(temp,'assets/food/recipe-atlas-0'+(index+1)+'.webp'),'--confirmed']);
 }
 assert.match(runner('scripts/validate-recipe-intake.mjs'),/77 reviewed recipes/);
 const {ALL_SENIOR_RECIPES:defs}=await import(pathToFileURL(join(temp,'lib/senior-recipes.mjs')));
 const {mealRankAssessment}=await import(pathToFileURL(join(temp,'lib/meal-ranking.mjs')));
 const {saladAssessment}=await import(pathToFileURL(join(temp,'lib/salad-ranking.mjs')));
 const {occasionTagsFor}=await import(pathToFileURL(join(temp,'lib/festive-occasions.mjs')));
 const {newYearMenu}=await import(pathToFileURL(join(temp,'lib/new-year-plan.mjs')));
 const {birthdayMenu}=await import(pathToFileURL(join(temp,'lib/birthday-plan.mjs')));
 const {priceRecipe}=await import(pathToFileURL(join(temp,'lib/new-year-prices.mjs')));
 const {resolveRecipeVisual}=await import(pathToFileURL(join(temp,'lib/recipe-photos.mjs')));
 const newly=defs.filter(r=>r.name.startsWith('Synthetic reviewed'));
 for(const r of newly){
  assert.equal(mealRankAssessment(r).provenance,'automatic');
  assert.ok(priceRecipe(r)>0);
  assert.equal(resolveRecipeVisual(r).status,'reviewed');
  assert.ok(occasionTagsFor(r).includes('birthday'));
  assert.ok(birthdayMenu(defs).some(s=>s.options.includes(r)));
 }
 assert.ok(saladAssessment(newly[0]));
 assert.ok(occasionTagsFor(newly[0]).includes('media-noche'));
 assert.ok(newYearMenu(defs).some(s=>s.options.includes(newly[0])));
 assert.ok(!occasionTagsFor(newly[1]).includes('media-noche'));
 assert.ok(!newYearMenu(defs).some(s=>s.options.includes(newly[1])));
 console.log('PASS isolated source release: missing artwork blocks release; registering test images enables automatic rank, salad rank, price and correct occasion/slot coverage without hand-written rows.');
}finally{await rm(temp,{recursive:true,force:true});}
