import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createIncludedImageCloudQueue} from '../lib/included-image-cloud-queue.mjs';
import {dishImageInput,dishImageKey} from '../lib/dish-image-request.mjs';
const key=dishImageKey(dishImageInput({name:'Steamed tofu',ingredients:[{name:'tofu',qty:100,unit:'g'}],steps:['Steam.']}));
const request={recipeId:'draft-a',requestKey:key,name:'Steamed tofu',status:'disabled'};
const hash='a'.repeat(64),img='data:image/webp;base64,'+'A'.repeat(2000);
const fakeStorage=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),m};};
const response=(x,status=200)=>Response.json(x,{status});
function backend(){
 let paired=false;const rows=[],calls=[];
 const fetch=async(url,opt)=>{
  const path=new URL(url).pathname,body=opt.body?JSON.parse(opt.body):null;
  calls.push({path,body});
  if(path==='/auth/v1/token')return response({access_token:'test-session',refresh_token:'refresh',expires_at:Math.floor(Date.now()/1000)+3600,user:{id:'owner',email:'owner@example.test'}});
  if(path==='/auth/v1/logout')return response({});
  assert.equal(opt.headers.Authorization,'Bearer test-session');
  if(path.endsWith('/nourishplan_image_paired'))return response(paired);
  if(path.endsWith('/nourishplan_image_pair')){paired=body.p_code==='test-code';return response(paired);}
  if(path.endsWith('/nourishplan_image_enqueue')){assert.ok(paired);assert.deepEqual(Object.keys(body).sort(),['p_recipe_id','p_request_key']);if(!rows.length)rows.push({recipe_id:body.p_recipe_id,request_key:body.p_request_key,recipe_name:'Steamed tofu',request_hash:hash,status:'pending'});return response({status:rows[0].status,request_hash:hash});}
  if(path.endsWith('/nourishplan_image_cancel')){rows[0].status='cancelled';return response(true);}
  if(path.endsWith('/nourishplan_image_remove')){rows.length=0;return response(true);}
  if(path.endsWith('/nourishplan_included_image_queue')){assert.ok(paired);if(url.includes('select=image'))return response(rows.map(r=>({status:r.status,image:r.image})));return response(rows.map(({image,...r})=>r));}
  throw Error('Unexpected request '+url);
 };
 return {fetch,rows,calls};
}
test('paired owner submits once, cloud job survives closed device, second device retrieves included image; no paid API',async()=>{
 const b=backend(),aStore=fakeStorage(),bStore=fakeStorage(),opts={url:'https://db.test',publishableKey:'publishable',fetchImpl:b.fetch};
 const a=createIncludedImageCloudQueue({...opts,storage:aStore,getRequests:()=>[request],acceptResult:async()=>{throw Error('Not ready yet');}});
 await a.sync();assert.equal(b.calls.length,0);
 await a.signIn('owner@example.test','password');assert.equal(a.snapshot().paired,false);assert.equal(b.rows.length,0);
 await a.pair('test-code');assert.equal(a.snapshot().pending,1);assert.equal(b.rows.length,1);
 assert.ok(![...aStore.m.values()].join('').includes('test-code'));
 await a.sync();assert.equal(b.calls.filter(c=>c.path.endsWith('/nourishplan_image_enqueue')).length,1);
 // Background worker finishes without either browser being open.
 b.rows[0].status='ready';b.rows[0].image=img;
 let attached;const deviceB=createIncludedImageCloudQueue({...opts,storage:bStore,getRequests:()=>[request],acceptResult:async(r)=>{attached=r;return true;}});
 await deviceB.signIn('owner@example.test','password');assert.ok(deviceB.snapshot().paired);assert.equal(deviceB.snapshot().rows[0].status,'ready');assert.equal(attached.image,img);assert.equal(attached.requestKey,key);
 assert.equal(await deviceB.getImage(hash),img);assert.ok(b.calls.every(x=>!x.path.includes('recipe-image')));
 await deviceB.signOut();assert.equal(deviceB.snapshot().rows.length,0);assert.equal(deviceB.snapshot().paired,false);
});
test('wrong code does not submit pending requests',async()=>{
 const b=backend(),q=createIncludedImageCloudQueue({url:'https://db.test',publishableKey:'p',fetchImpl:b.fetch,storage:fakeStorage(),getRequests:()=>[request],acceptResult:async()=>false});
 await q.signIn('owner@example.test','password');await assert.rejects(q.pair('bad-code'));assert.equal(b.rows.length,0);
});
