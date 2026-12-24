import {dishImageInput,dishImageKey,dishImagePrompt,isDishImageData} from './dish-image-request.mjs';
import {resolveRecipeVisual} from './recipe-photos.mjs';
const dbName='nourishplan-dish-images-v1';
function openCache(){
 return new Promise((resolve,reject)=>{
  if(typeof indexedDB==='undefined')return reject(Error('No image cache'));
  const req=indexedDB.open(dbName,1);
  req.onupgradeneeded=()=>req.result.createObjectStore('images');
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 });
}
async function cached(key,value){
 let db;
 try{
  db=await openCache();
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction('images',value===undefined?'readonly':'readwrite'),store=tx.objectStore('images');
   const req=value===undefined?store.get(key):store.put(value,key);
   tx.oncomplete=()=>resolve(value===undefined?req.result:true);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });
 }catch{return null;}finally{db?.close();}
}
export function createAutomaticDishImages({getRecipes,getToken,notify=()=>{},fetchImpl=fetch,cache=cached,online=()=>typeof navigator==='undefined'||navigator.onLine!==false}){
 const records=new Map();let busy=false;
 function candidate(item){
  if(!item?.intakeDraft||item.autoDishImage!==true||resolveRecipeVisual(item).src)return null;
  const input=dishImageInput(item);return input?{input,key:dishImageKey(input)}:null;
 }
 function state(item){
  const c=candidate(item);if(!c)return null;
  return records.get(c.key)||{status:'queued'};
 }
 function set(key,status,image=null,retryMs=0,source='generated'){
  const prior=records.get(key);
  records.set(key,{status,image,source,nextAt:retryMs?Date.now()+retryMs:0});
  if(prior?.status!==status||prior?.image!==image)notify();
 }
 async function refresh(){
  if(busy)return;busy=true;
  try{
   const candidates=getRecipes().map(candidate).filter(Boolean);
   // Forget stale in-memory previews immediately when a recipe changes/deletes.
   const active=new Set(candidates.map(c=>c.key));
   for(const key of records.keys())if(!active.has(key))records.delete(key);
   for(const {key,input} of candidates){
    const previous=records.get(key);
    if(previous?.status==='ready'||previous?.status==='failed'||previous?.status==='invalid'||previous?.nextAt>Date.now())continue;
    if(!previous){
     const saved=await cache(key);
     if(isDishImageData(saved?.image)){set(key,'ready',saved.image,0,saved.source==='manual'?'manual':saved.source==='included'?'included':'generated');continue;}
     if(isDishImageData(saved)){set(key,'ready',saved);continue;}
    }
    if(!online()){set(key,'offline',null,0);continue;}
    let config;
    try{
     const response=await fetchImpl('/api/recipe-image',{cache:'no-store'});
     config=response.ok?await response.json():null;
    }catch{}
    if(config?.enabled!==true){set(key,config?.enabled===false?'disabled':'unavailable',null,120000);continue;}
    let token;
    try{token=await getToken();}catch{}
    if(!token){set(key,'sign-in',null,15000);continue;}
    set(key,'generating');
    try{
     const response=await fetchImpl('/api/recipe-image',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(input)});
     const result=await response.json();
     if(result.status==='ready'&&isDishImageData(result.image)){
      // Exact content key, not name alone; a changed dish never shows old imagery.
      if(records.get(key)?.status!=='ready'){await cache(key,{image:result.image,source:'generated'});if(getRecipes().some(r=>candidate(r)?.key===key)&&records.get(key)?.status!=='ready')set(key,'ready',result.image);}
     }else{
      const allowed=['pending','budget','disabled','sign-in','not-enabled','failed','invalid','unavailable'];
      const status=allowed.includes(result.status)?result.status:'unavailable';
      set(key,status,null,status==='budget'?3600000:status==='pending'?30000:120000);
     }
    }catch{set(key,'unavailable',null,120000);}
   }
  }finally{busy=false;}
 }
 function resume(){for(const r of records.values())if(r.status==='offline'||r.status==='sign-in'||r.status==='disabled'||r.status==='unavailable'||r.status==='not-enabled')r.nextAt=0;return refresh();}
 function prompt(item){const c=candidate(item);return c?dishImagePrompt(c.input):null;}
 function requests(){
  return getRecipes().flatMap(item=>{
   const c=candidate(item);
   if(!c||records.get(c.key)?.status==='ready')return [];
   const status=records.get(c.key)?.status||'queued';
   return [{recipeId:item.id,name:item.name,requestKey:c.key,prompt:dishImagePrompt(c.input),status}];
  });
 }
 // Private local-only handoff. The result must identify the exact opt-in
 // request, never publish a draft, and cannot overwrite a ready photo.
 async function acceptIncludedResult(result){
  if(!result||typeof result.recipeId!=='string'||typeof result.requestKey!=='string'||!isDishImageData(result.image))return false;
  const item=getRecipes().find(r=>r.id===result.recipeId),c=candidate(item);
  if(!c||c.key!==result.requestKey||records.get(c.key)?.status==='ready')return false;
  const existing=await cache(c.key);
  if(isDishImageData(existing?.image)||isDishImageData(existing))return false;
  const current=getRecipes().find(r=>r.id===result.recipeId);
  if(candidate(current)?.key!==c.key||records.get(c.key)?.status==='ready')return false;
  if(!await cache(c.key,{image:result.image,source:'included'}))return false;
  if(candidate(getRecipes().find(r=>r.id===result.recipeId))?.key!==c.key)return false;
  set(c.key,'ready',result.image,0,'included');return true;
 }
 async function attach(item,image){
  const c=candidate(item);if(!c||!isDishImageData(image))return false;
  if(!await cache(c.key,{image,source:'manual'}))return false;
  if(!getRecipes().some(r=>candidate(r)?.key===c.key))return false;
  set(c.key,'ready',image,0,'manual');return true;
 }
 return {state,refresh,resume,prompt,attach,requests,acceptIncludedResult};
}
export const DISH_IMAGE_STATUS=Object.freeze({
 queued:'Finished-dish image queued.',generating:'Generating a finished-dish image…',pending:'Image generation is in progress.',ready:'AI-generated finished-dish preview. Check that it matches the recipe; not a measured serving or a nutrition assessment.',
 offline:'Image generation will resume when you are online.',disabled:'Queued for included ChatGPT generation. The site cannot call the included tool directly; it can receive a matching image through the private image-request handoff. No paid generation is enabled.',
 unavailable:'Image service temporarily unavailable. Your recipe is saved; the queue will check again.',
 'sign-in':'Sign in to an authorized cloud account to generate the finished-dish image.',
 'not-enabled':'This account is not enabled for automatic image generation.',
 budget:'Image generation is paused at the monthly limit. The queue will check again.',
 failed:'Generation did not complete. A paid request is not automatically repeated; contact the site owner.',
 invalid:'Recipe details could not be used for image generation. Edit the recipe to correct them.'
});
