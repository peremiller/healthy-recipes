import {createHash} from 'node:crypto';
import {dishImageInput,dishImageKey,isDishImageData} from '../lib/dish-image-request.mjs';
import {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY} from '../lib/cloud-config.mjs';
import {generateDishImage} from '../server/dish-image-provider.mjs';
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export function dishImageConfig(env=process.env){
 const limit=Number(env.RECIPE_IMAGE_MONTHLY_LIMIT);
 const users=(env.RECIPE_IMAGE_USER_IDS||'').split(',').map(s=>s.trim()).filter(s=>/^[0-9a-f-]{36}$/i.test(s));
 // A dedicated gateway key must have a verified hard spending cap; the DB
 // adds a conservative atomic request count guard across users and instances.
 const enabled=env.RECIPE_IMAGE_ENABLED==='1'&&env.RECIPE_IMAGE_GATEWAY_CAPPED==='1'&&Boolean(env.RECIPE_IMAGE_GATEWAY_KEY&&env.RECIPE_IMAGE_SUPABASE_SERVICE_KEY)&&Number.isInteger(limit)&&limit>0&&limit<=100&&users.length>0;
 return {enabled,limit,users,apiKey:env.RECIPE_IMAGE_GATEWAY_KEY,serviceKey:env.RECIPE_IMAGE_SUPABASE_SERVICE_KEY};
}
export async function handleRecipeImage(request,{config=dishImageConfig(),fetchImpl=fetch,generate=generateDishImage}={}){
 const origin=request.headers.get('origin');
 if(origin&&origin!==new URL(request.url).origin)return json({status:'forbidden'},403);
 if(request.method==='GET')return json({enabled:config.enabled});
 if(request.method!=='POST')return json({status:'invalid'},405);
 if(!config.enabled)return json({status:'disabled'},503);
 const authorization=request.headers.get('authorization')||'';
 if(!/^Bearer [A-Za-z0-9._-]{20,8192}$/.test(authorization))return json({status:'sign-in'},401);
 if(!request.headers.get('content-type')?.includes('application/json')||Number(request.headers.get('content-length'))>15000)return json({status:'invalid'},400);
 let input;
 try{const raw=await request.text();if(raw.length>15000)throw Error();input=dishImageInput(JSON.parse(raw));}catch{}
 if(!input)return json({status:'invalid'},400);
 const key=createHash('sha256').update(dishImageKey(input)).digest('hex');
 let owner;
 try{
  const auth=await fetchImpl(SUPABASE_URL+'/auth/v1/user',{headers:{apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:authorization},signal:AbortSignal.timeout(8000)});
  if(!auth.ok)return json({status:auth.status===401||auth.status===403?'sign-in':'unavailable'},auth.status===401||auth.status===403?401:503);
  owner=(await auth.json()).id;
  if(!config.users.includes(owner))return json({status:'not-enabled'},403);
 }catch{return json({status:'unavailable'},503);}
 async function rpc(action,image=null){
  const response=await fetchImpl(SUPABASE_URL+'/rest/v1/rpc/nourish_dish_image',{method:'POST',headers:{apikey:config.serviceKey,Authorization:'Bearer '+config.serviceKey,'Content-Type':'application/json'},body:JSON.stringify({p_action:action,p_owner:owner,p_key:key,p_limit:config.limit,p_image:image}),signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error('Image storage unavailable');
  return response.json();
 }
 let reservation;
 try{reservation=await rpc('reserve');}catch{return json({status:'unavailable'},503);}
 if(reservation?.status==='ready'&&isDishImageData(reservation.image))return json({status:'ready',image:reservation.image,key});
 if(reservation?.status==='pending')return json({status:'pending'},202);
 if(reservation?.status==='budget')return json({status:'budget'},429);
 if(reservation?.status==='failed')return json({status:'failed'},422);
 if(reservation?.status!=='reserved')return json({status:'unavailable'},503);
 // Never call a provider unless a durable, atomic reservation succeeded.
 try{
  const image=await generate(input,{apiKey:config.apiKey,fetchImpl});
  if(!isDishImageData(image))throw Error('invalid image');
  const result=await rpc('finish',image);
  if(result?.status!=='ready')throw Error('storage failed');
  return json({status:'ready',image,key});
 }catch{
  // A failed or uncertain provider call still consumes a reservation. Do not
  // automatically retry paid calls; an operator can inspect the failed job.
  try{await rpc('fail');}catch{}
  return json({status:'failed'},502);
 }
}
// Production is intentionally free/included-only. Even a misconfigured paid
// credential or environment flag cannot activate metered generation. The
// website receives included ChatGPT results through the local handoff instead.
export default {fetch:(request)=>handleRecipeImage(request,{config:{enabled:false}})};
