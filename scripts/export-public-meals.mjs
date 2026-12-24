// Build-time export: boot the same public seed catalog as a fresh anonymous
// instance. No browser/account storage, cloud requests, calendar history, or
// runtime user records are read. Never publish the complete app state.
import { mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolveRecipeVisual } from '../lib/recipe-photos.mjs';
import { occasionTagsFor, hasChickenIngredient } from '../lib/festive-occasions.mjs';
import { isCuratedSeniorRecipe } from '../lib/senior-recipes.mjs';
import { priceRecipe } from '../lib/new-year-prices.mjs';
const memory=new Map(), app={innerHTML:''};
globalThis.localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,String(v)),removeItem:k=>memory.delete(k)};
globalThis.history={pushState(){},replaceState(){}};
globalThis.window={location:{pathname:'/recipes'},matchMedia:()=>({matches:false}),addEventListener(){},scrollTo(){},confirm:()=>true};
globalThis.document={title:'',addEventListener(){},body:{classList:{add(){},remove(){}},style:{}},querySelector:s=>s==='#app'?app:null,querySelectorAll:()=>[],createElement:()=>({classList:{add(){},remove(){}},remove(){},click(){},style:{}})};
await import('../app.js');
const data=JSON.parse(memory.get('nourishplan.v2'));
const slug=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const recipes=data.recipes.filter(r=>r.source!=='Google Calendar').map(r=>{
 const v=resolveRecipeVisual(r), reviewed=isCuratedSeniorRecipe(r);
 const occasions=occasionTagsFor(r).filter(t=>t==='birthday'||(t==='media-noche'&&!hasChickenIngredient(r)));
 const price=reviewed?priceRecipe(r):null;
 return {id:slug(r.name),name:r.name,category:r.cat,time:Number(r.time)||null,
  ingredients:r.ingredients.map(({name,qty,unit})=>({name,qty,unit})),
  tags:[...new Set([...r.tags.filter(t=>['vegetarian','vegan','fish','chicken','salad','salmon','soup','pasta','noodles','main','side','dessert','drink','accompaniment'].includes(t)),...occasions])],
  reviewed,ingredientEstimatePHP:Number.isFinite(price)?Math.round(price):null,
  image:v.status==='reviewed'&&v.src?.startsWith('/assets/food/')?{path:v.src,column:v.column,row:v.row,columns:v.columns,rows:v.rows}:null,
  path:'/recipes/'+slug(r.name)};
});
if(recipes.length<1||recipes.some(r=>!r.id||!r.name)||new Set(recipes.map(r=>r.id)).size!==recipes.length)throw Error('Public catalog contains empty or duplicate recipe IDs');
const revision=createHash('sha256').update(JSON.stringify(recipes)).digest('hex');
const out=process.argv[2]||'dist';await mkdir(out,{recursive:true});
await writeFile(out+'/public-meals.json',JSON.stringify({schema:1,revision,count:recipes.length,recipes}));
console.log('Public meal catalog:',recipes.length,'recipes, revision',revision.slice(0,12));
