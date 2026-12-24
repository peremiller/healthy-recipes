// A reviewed release is an explicit source-controlled recipe definition and
// editorial rank, not a user-editable tag. New definitions are merged once;
// old deletions and custom recipes with matching names are preserved.
import {ALL_SENIOR_RECIPES, seniorRecipeSignature} from './senior-recipes.mjs';
import {MEAL_RANKING} from './meal-ranking.mjs';
import {occasionTagsFor} from './festive-occasions.mjs';
import {priceRecipe} from './new-year-prices.mjs';
import {resolveRecipeVisual} from './recipe-photos.mjs';
import {BASELINE_NAMES} from './legacy-reviewed-names.mjs';

export const catalogNameKey=name=>String(name||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
// Permanent pre-sync baseline: don't reimport older recipes a user had deleted
// before provenance was tracked. Future releases automatically add new keys.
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
 return stableRevision([5,currentReviewedManifest(definitions),ranks.map(r=>[r.name,r.rank,r.group,r.groupRank,r.category,r.categoryRank,r.benefits,r.cautions,r.provenance]),definitions.map(r=>{const v=resolveRecipeVisual(r);return [catalogNameKey(r.name),[...(r.tags||[])].sort(),occasionTagsFor(r),priceRecipe(r),v.src,v.column,v.row,v.sha256];}).sort(([a],[b])=>a.localeCompare(b))]);
}
export const REVIEWED_RELEASE_REVISION=reviewedReleaseRevision();
