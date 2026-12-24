// Independent authentication and account-private free queue. Never stores the
// pairing secret, a service key, or any planner/account data in queue jobs.
import {isDishImageData} from './dish-image-request.mjs';
const sessionKey='nourishplan.included-image-queue.auth.v1',table='nourishplan_included_image_queue';
const normalizeSession=v=>v?.access_token&&v?.refresh_token&&v?.user?.id?{access_token:v.access_token,refresh_token:v.refresh_token,user:{id:v.user.id,email:v.user.email||''},expires_at:Number(v.expires_at)||Math.floor(Date.now()/1000)+Number(v.expires_in||3600)}:null;
export function createIncludedImageCloudQueue({url,publishableKey,storage=window.localStorage,fetchImpl=fetch,getRequests,acceptResult,notify=()=>{}}){
 let session=null;try{session=normalizeSession(JSON.parse(storage.getItem(sessionKey)||'null'));}catch{}
 let paired=false,rows=[],busy=false,refreshing=null;let cancellations=new Set();try{cancellations=new Set(JSON.parse(storage.getItem(sessionKey+'.cancel')||'[]'));}catch{}let phase=session?'connecting':'local',message=session?'Checking image queue account…':'Connect your image queue account to process requests with the browser closed.';
 let snapshotText='';
 function snapshot(){return {signedIn:!!session,paired,phase,message,email:session?.user?.email||'',rows:rows.map(r=>({...r})),pending:rows.filter(r=>r.status==='pending'||r.status==='processing').length};}
 function emit(p,m){phase=p;message=m;const s=snapshot(),key=JSON.stringify(s);if(key!==snapshotText){snapshotText=key;notify(s);}}
 function persist(data){session=normalizeSession(data);try{if(session)storage.setItem(sessionKey,JSON.stringify(session));else storage.removeItem(sessionKey);}catch{}}
 async function request(path,{method='GET',body,token}={}){
  const headers={apikey:publishableKey,Accept:'application/json'};
  if(token)headers.Authorization='Bearer '+token;
  if(body!==undefined)headers['Content-Type']='application/json';
  const r=await fetchImpl(url+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
  const t=await r.text();let v;try{v=t?JSON.parse(t):null;}catch{v=null;}
  if(!r.ok){const e=Error(v?.msg||v?.message||v?.error_description||'Could not connect to the image queue');e.status=r.status;throw e;}
  return v;
 }
 async function validSession(){
  if(!session)return null;
  if(session.expires_at>Math.floor(Date.now()/1000)+90)return session;
  if(!refreshing)refreshing=(async()=>{try{persist(await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token}}));return session;}catch(e){if(e.status===400||e.status===401){persist(null);paired=false;rows=[];emit('local','Image queue session expired; sign in again.');}throw e;}finally{refreshing=null;}})();
  return refreshing;
 }
 async function rpc(name,body={}){
  const s=await validSession();if(!s)throw Error('Sign in to the image queue first');
  return request('/rest/v1/rpc/'+name,{method:'POST',body,token:s.access_token});
 }
 async function signIn(email,password){
  persist(await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}}));paired=false;rows=[];if(!session)throw Error('Sign-in did not return a session');
  await sync();return snapshot();
 }
 async function signUp(email,password){
  const result=await request('/auth/v1/signup',{method:'POST',body:{email,password}});persist(result);paired=false;rows=[];
  if(!session){emit('local','Confirm your email, then return and sign in to the image queue.');return {confirmationRequired:true};}
  await sync();return {confirmationRequired:false};
 }
 async function pair(code){
  const ok=await rpc('nourishplan_image_pair',{p_code:String(code||'').trim().toLowerCase()});
  if(ok!==true)throw Error('Pairing code is invalid, used, or assigned to another account.');
  paired=true;await sync();return true;
 }
 async function getImage(hash){
  if(!paired||!/^[0-9a-f]{64}$/.test(hash))return null;
  const s=await validSession();if(!s)return null;
  const result=await request('/rest/v1/'+table+'?select=image,status&request_hash=eq.'+hash+'&limit=1',{token:s.access_token});
  const image=result?.[0]?.status==='ready'?result[0].image:null;return isDishImageData(image)?image:null;
 }
 async function list(){
  const s=await validSession();if(!s)return [];
  const result=await request('/rest/v1/'+table+'?select=request_hash,recipe_id,recipe_name,request_key,status,updated_at&order=created_at.desc&limit=100',{token:s.access_token});
  return Array.isArray(result)?result:[];
 }
 async function sync(){
  if(busy||!session)return;busy=true;
  try{
   const s=await validSession();if(!s)return;
   paired=await rpc('nourishplan_image_paired')===true;
   if(!paired){rows=[];emit('pair','Enter your one-time account-pairing code.');return;}
   const currentOwner=s.user.id;const fetched=await list();if(session?.user?.id!==currentOwner)return;rows=fetched;const known=new Map(rows.map(r=>[r.request_key,r]));let capacity=false,changed=false;
   for(const key of [...cancellations]){const row=known.get(key);if(row&&['pending','processing'].includes(row.status)){await rpc('nourishplan_image_cancel',{p_request_hash:row.request_hash});changed=true;}cancellations.delete(key);}
   try{storage.setItem(sessionKey+'.cancel',JSON.stringify([...cancellations]));}catch{}
   for(const job of getRequests()){
    if(session?.user?.id!==currentOwner)return;
    let row=known.get(job.requestKey);
    if(!row){
     const result=await rpc('nourishplan_image_enqueue',{p_recipe_id:job.recipeId,p_request_key:job.requestKey});
     if(result?.status==='capacity'){capacity=true;continue;}
     if(['pending','processing','ready','cancelled'].includes(result?.status)){
      row={request_hash:result.request_hash,request_key:job.requestKey,recipe_id:job.recipeId,recipe_name:job.name,status:result.status};known.set(job.requestKey,row);changed=true;
     }
    }
    if(row?.status==='ready'){
     const image=await getImage(row.request_hash);
     if(image)await acceptResult({recipeId:job.recipeId,requestKey:job.requestKey,image});
    }
   }
   if(changed){const next=await list();if(session?.user?.id!==currentOwner)return;rows=next;}
   if(session?.user?.id!==currentOwner)return;
   emit(capacity?'capacity':'synced',capacity?'Free queue capacity reached. Remove completed or cancelled requests to free space. Local unsynced requests are retained.':'Cloud queue synced. Server-confirmed requests can be processed with the browser closed.');
  }catch(e){emit('error','Image queue temporarily unavailable; unsynced requests stay on this device.');}
  finally{busy=false;}
 }
 async function cancel(hash){if(!paired)return false;const ok=await rpc('nourishplan_image_cancel',{p_request_hash:hash});await sync();return ok===true;}
 async function remove(hash){if(!paired)return false;const ok=await rpc('nourishplan_image_remove',{p_request_hash:hash});await sync();return ok===true;}
 async function cancelExact(requestKey){if(!session||!paired)return;cancellations.add(requestKey);try{storage.setItem(sessionKey+'.cancel',JSON.stringify([...cancellations]));}catch{}await sync();}
 async function signOut(){const token=session?.access_token;persist(null);paired=false;rows=[];cancellations.clear();try{storage.removeItem(sessionKey+'.cancel');}catch{}emit('local','Signed out of image queue. Your local recipes remain on this device.');try{if(token)await request('/auth/v1/logout',{method:'POST',token});}catch{}}
 return {snapshot,signIn,signUp,pair,signOut,sync,getImage,cancel,remove,cancelExact};
}
