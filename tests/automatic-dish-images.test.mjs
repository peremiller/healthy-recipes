import assert from 'node:assert/strict';
import {test} from 'node:test';
import {dishImageInput,dishImageKey,dishImagePrompt} from '../lib/dish-image-request.mjs';
import {createAutomaticDishImages} from '../lib/automatic-dish-images.mjs';
import productionImageAPI,{handleRecipeImage,dishImageConfig} from '../api/recipe-image.js';
import {generateDishImage} from '../server/dish-image-provider.mjs';
const item={id:'x',name:'Steamed tofu bowl',intakeDraft:true,autoDishImage:true,ingredients:[{name:'firm tofu',qty:150,unit:'g'},{name:'sayote',qty:1,unit:'cup'}],steps:['Steam tofu and sayote until tender.'],privateNote:'secret',image:''};
const newResponse=(value,status=200)=>Response.json(value,{status});
const base=()=>JSON.parse(JSON.stringify(item));
const mockImage='data:image/jpeg;base64,'+Buffer.concat([Buffer.from([255,216,255]),Buffer.alloc(1200)]).toString('base64');
const owner='abcd1234-1111-2222-3333-123456789abc';
const config={enabled:true,users:[owner],apiKey:'test-key',serviceKey:'test-service',limit:100};
const req=(input=item,token='a'.repeat(30),origin='https://example.test')=>new Request('https://example.test/api/recipe-image',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(input)});
test('recipe prompt uses only measured food and completed preparation; edits change identity',()=>{
 const input=dishImageInput(item),prompt=dishImagePrompt(input);
 assert.match(prompt,/FINISHED dish/);assert.match(prompt,/firm tofu/);assert.match(prompt,/no invented toppings/);assert.doesNotMatch(prompt,/secret|intakeDraft/);
 const modified=base();modified.steps[0]='Bake tofu and sayote';assert.notEqual(dishImageKey(input),dishImageKey(dishImageInput(modified)));
 modified.ingredients[0].qty=0;assert.equal(dishImageInput(modified),null);
});
test('default disabled even if ordinary gateway key exists, no auth/storage/provider calls',async()=>{
 assert.equal(dishImageConfig({AI_GATEWAY_API_KEY:'anything'}).enabled,false);
 let calls=0;const r=await handleRecipeImage(req(),{config:dishImageConfig({}),fetchImpl:async()=>{calls++;throw Error();},generate:async()=>{calls++;throw Error();}});
 assert.equal(r.status,503);assert.equal((await r.json()).status,'disabled');assert.equal(calls,0);
});
test('server never generates for cross-origin, missing auth, wrong account, no reservation or exhausted cap',async()=>{
 let paid=0;
 const generate=async()=>{paid++;return mockImage;};
 for(const [request,who,reservation,status] of [[req(item,'a'.repeat(30),'https://evil.test'),owner,'reserved',403],[req(item,''),owner,'reserved',401],[req(),'other','reserved',403],[req(),owner,'budget',429],[req(),owner,'pending',202],[req(),owner,'failed',422]]){
  const r=await handleRecipeImage(request,{config,generate,fetchImpl:async url=>url.endsWith('/user')?newResponse({id:who}):newResponse({status:reservation})});assert.equal(r.status,status);
 }
 assert.equal(paid,0);
});
test('server calls provider once only after reservation, persists successful cache, reuse skips generation',async()=>{
 const events=[];let ready=false;
 const fetchImpl=async(url,options)=>{
  if(url.endsWith('/user'))return newResponse({id:owner});
  const b=JSON.parse(options.body);events.push(b.p_action);
  assert.equal(b.p_owner,owner);assert.match(b.p_key,/^[a-f0-9]{64}$/);
  if(b.p_action==='reserve')return newResponse(ready?{status:'ready',image:mockImage}:{status:'reserved'});
  if(b.p_action==='finish'){assert.equal(b.p_image,mockImage);ready=true;return newResponse({status:'ready'});}
  throw Error();
 };
 const generate=async(input)=>{events.push('generate');assert.deepEqual(input,dishImageInput(item));return mockImage;};
 for(let i=0;i<2;i++){const response=await handleRecipeImage(req(),{config,fetchImpl,generate});assert.equal(response.status,200);assert.equal((await response.json()).image,mockImage);}
 assert.deepEqual(events,['reserve','generate','finish','reserve']);
});
test('provider payload is a single image and returned data must be real supported file bytes',async()=>{
 const output=await generateDishImage(dishImageInput(item),{apiKey:'mock',fetchImpl:async(url,init)=>{
  assert.match(url,/images\/generations$/);const b=JSON.parse(init.body);assert.equal(b.n,1);assert.equal(b.size,'1024x1024');assert.match(b.prompt,/Steamed tofu bowl/);
  return newResponse({data:[{b64_json:mockImage.split(',')[1]}]});
 }});
 assert.equal(output,mockImage);
 await assert.rejects(generateDishImage(dishImageInput(item),{apiKey:'mock',fetchImpl:async()=>newResponse({data:[{b64_json:Buffer.alloc(1500).toString('base64')}]})}));
});
test('client queues automatically but no paid call when disabled, can attach included image, retains on reload and invalidates edited dish',async()=>{
 let recipes=[base()],requests=[];const store=new Map();
 const cache=async(key,value)=>{if(value===undefined)return store.get(key);store.set(key,value);return true;};
 const getRecipes=()=>recipes,getToken=async()=>{throw Error('disabled must not ask for token')};
 const fetchImpl=async(url,options)=>{requests.push([url,options?.method]);return newResponse({enabled:false});};
 const controller=createAutomaticDishImages({getRecipes,getToken,cache,fetchImpl});
 assert.equal(controller.state(recipes[0]).status,'queued');await controller.refresh();
 assert.equal(controller.state(recipes[0]).status,'disabled');assert.equal(requests.length,1);
 assert.match(controller.prompt(recipes[0]),/FINISHED dish/);
 assert.ok(await controller.attach(recipes[0],mockImage));assert.equal(controller.state(recipes[0]).source,'manual');
 const reloaded=createAutomaticDishImages({getRecipes,getToken,cache,fetchImpl});await reloaded.refresh();assert.equal(reloaded.state(recipes[0]).image,mockImage);
 recipes[0].steps=['Bake instead.'];assert.equal(reloaded.state(recipes[0]).status,'queued');await reloaded.refresh();assert.equal(reloaded.state(recipes[0]).status,'disabled');
});
test('configured client posts recipe once then reuses exact signature, keeps unconfirmed food image separate from reviewed catalog',async()=>{
 const recipes=[base()];let posts=0;const store=new Map();
 const cache=async(key,value)=>{if(value===undefined)return store.get(key);store.set(key,value);return true;};
 const fetchImpl=async(url,options)=>{if(options?.method==='POST'){posts++;assert.deepEqual(JSON.parse(options.body),dishImageInput(item));return newResponse({status:'ready',image:mockImage});}return newResponse({enabled:true});};
 const controller=createAutomaticDishImages({getRecipes:()=>recipes,getToken:async()=> 'token',cache,fetchImpl});
 await controller.refresh();await controller.refresh();assert.equal(controller.state(recipes[0]).status,'ready');assert.equal(posts,1);
 recipes[0].intakeDraft=false;assert.equal(controller.state(recipes[0]),null);
});

test('included ChatGPT handoff lists exact opted-in drafts, prevents wrong/stale/duplicate imports, and persists with no paid calls',async()=>{
 const recipes=[base(),{...base(),id:'no-opt-in',autoDishImage:false}],store=new Map();let calls=0;
 const controller=createAutomaticDishImages({getRecipes:()=>recipes,getToken:async()=>{throw Error('must not sign in');},cache:async(k,v)=>{if(v===undefined)return store.get(k);store.set(k,v);return true;},fetchImpl:async(url,opts)=>{assert.notEqual(opts?.method,'POST');calls++;return newResponse({enabled:false});}});
 await controller.refresh();
 const [job]=controller.requests();assert.equal(controller.requests().length,1);assert.equal(job.recipeId,'x');assert.equal(job.status,'disabled');assert.match(job.prompt,/FINISHED dish/);
 assert.equal(await controller.acceptIncludedResult({recipeId:'no-opt-in',requestKey:job.requestKey,image:mockImage}),false);
 assert.equal(await controller.acceptIncludedResult({recipeId:job.recipeId,requestKey:'wrong key',image:mockImage}),false);
 assert.equal(await controller.acceptIncludedResult({recipeId:job.recipeId,requestKey:job.requestKey,image:'https://not-an-image.test'}),false);
 const result={recipeId:job.recipeId,requestKey:job.requestKey,image:mockImage};
 assert.equal(await controller.acceptIncludedResult(result),true);assert.equal(controller.requests().length,0);assert.equal(controller.state(recipes[0]).source,'included');
 assert.equal(await controller.acceptIncludedResult(result),false);assert.equal(calls,1);
 const other=createAutomaticDishImages({getRecipes:()=>recipes,getToken:async()=>null,cache:async(k)=>store.get(k),fetchImpl:async()=>{throw Error('cached result must not re-request');}});
 await other.refresh();assert.equal(other.state(recipes[0]).source,'included');assert.equal(other.requests().length,0);
 recipes[0].steps=['Poach until tender.'];assert.equal(other.requests().length,1);assert.notEqual(other.requests()[0].requestKey,job.requestKey);
 assert.equal(await other.acceptIncludedResult(result),false);
});

test('deployed API is hard-disabled for metered generation independent of environment flags',async()=>{
 const result=await productionImageAPI.fetch(new Request('https://example.test/api/recipe-image'));
 assert.deepEqual(await result.json(),{enabled:false});
 const post=await productionImageAPI.fetch(req());
 assert.equal(post.status,503);assert.equal((await post.json()).status,'disabled');
});
