// Attach a visually checked local WebP to a newly reviewed recipe in one step.
// This does not generate or inspect the semantic content of the picture.
// Usage: node scripts/register-recipe-image.mjs "Exact recipe name" /path/to/dish.webp --confirmed
import {readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {ALL_SENIOR_RECIPES} from '../lib/senior-recipes.mjs';
import {recipeVisualIngredientSignature,recipeVisualMethodSignature,RECIPE_VISUAL_MANIFEST} from '../lib/recipe-photos.mjs';
import {ADDITIONAL_RECIPE_IMAGES} from '../lib/additional-recipe-images.mjs';
const [name,file,flag]=process.argv.slice(2);
const recipe=ALL_SENIOR_RECIPES.find(r=>r.name===name);
if(!recipe||!file||flag!=='--confirmed')throw Error('Provide exact reviewed recipe name, a WebP dish illustration, and --confirmed after matching it visually to recipe ingredients/method.');
const data=await readFile(file);
if(data.toString('ascii',0,4)!=='RIFF'||data.toString('ascii',8,12)!=='WEBP'||data.length<1000)throw Error('Provide a valid nonempty WebP image.');
if(data.length>2_000_000)throw Error('Keep the image under 2 MB for offline use.');
// Extract WebP native dimensions without a network or image processing service.
let width,height;
for(let offset=12;offset+8<data.length;){
 const type=data.toString('ascii',offset,offset+4),size=data.readUInt32LE(offset+4),p=offset+8;
 if(p+size>data.length)throw Error('Invalid WebP chunk.');
 if(type==='VP8X'&&size>=10){width=data.readUIntLE(p+4,3)+1;height=data.readUIntLE(p+7,3)+1;break;}
 if(type==='VP8L'&&size>=5&&data[p]===47){const bits=data.readUInt32LE(p+1);width=(bits&16383)+1;height=((bits>>>14)&16383)+1;break;}
 if(type==='VP8 '&&size>=10){width=data.readUInt16LE(p+6)&16383;height=data.readUInt16LE(p+8)&16383;break;}
 offset=p+size+(size%2);
}
if(!(width>=200&&height>=200))throw Error('Provide a dish image at least 200×200 pixels.');
const slug=name.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const src='/assets/food/individual/'+slug+'.webp',dest=new URL('..'+src,import.meta.url);
const old=ADDITIONAL_RECIPE_IMAGES.find(r=>r.name===name);
if(RECIPE_VISUAL_MANIFEST.some(r=>r.src===src&&r.name!==name))throw Error('Image path belongs to another recipe.');
const entry={name,aliases:[],ingredientSignature:recipeVisualIngredientSignature(recipe),methodSignature:recipeVisualMethodSignature(recipe),recipeIndex:old?.recipeIndex??Math.max(0,...RECIPE_VISUAL_MANIFEST.map(r=>r.recipeIndex))+1,src,columns:1,rows:1,column:0,row:0,width,height,sha256:createHash('sha256').update(data).digest('hex')};
await mkdir(new URL('../assets/food/individual/',import.meta.url),{recursive:true});
await writeFile(dest,data);
await writeFile(new URL('../lib/additional-recipe-images.mjs',import.meta.url),'// Source-controlled reviewed recipe illustrations.\nexport const ADDITIONAL_RECIPE_IMAGES = '+JSON.stringify([...ADDITIONAL_RECIPE_IMAGES.filter(r=>r.name!==name),entry],null,2)+';\n');
console.log('Registered matching illustration for',name);
