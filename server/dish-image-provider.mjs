import {dishImagePrompt} from '../lib/dish-image-request.mjs';
export const DISH_IMAGE_MODEL='bfl/flux-3-image-klein';
export async function generateDishImage(input,{apiKey,fetchImpl=fetch}={}){
 if(!apiKey)throw Error('Image provider not configured');
 const response=await fetchImpl('https://ai-gateway.vercel.sh/v1/images/generations',{
  method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json'},
  body:JSON.stringify({model:DISH_IMAGE_MODEL,prompt:dishImagePrompt(input),size:'1024x1024',n:1,response_format:'b64_json',providerOptions:{blackForestLabs:{outputFormat:'jpeg'}}}),
  signal:AbortSignal.timeout(75000)
 });
 if(!response.ok)throw Error('Image provider unavailable');
 const data=(await response.json()).data?.[0]?.b64_json;
 if(typeof data!=='string'||data.length>2_800_000||!/^[A-Za-z0-9+/]+={0,2}$/.test(data))throw Error('Invalid image response');
 const bytes=Buffer.from(data,'base64');
 const mime=bytes[0]===255&&bytes[1]===216&&bytes[2]===255?'jpeg':bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'png':bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'?'webp':null;
 if(!mime||bytes.length<1000||bytes.length>2_000_000)throw Error('Unexpected image format or size');
 return 'data:image/'+mime+';base64,'+data;
}
