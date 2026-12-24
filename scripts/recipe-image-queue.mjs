// Free/included generation authoring queue. Does not invoke a paid service.
import {ALL_SENIOR_RECIPES} from '../lib/senior-recipes.mjs';
import {resolveRecipeVisual} from '../lib/recipe-photos.mjs';
import {dishImageInput,dishImagePrompt} from '../lib/dish-image-request.mjs';
const pending=ALL_SENIOR_RECIPES.filter(r=>!resolveRecipeVisual(r).src).map(r=>{
 const input=dishImageInput(r);
 return {name:r.name,prompt:input?dishImagePrompt(input):null};
});
console.log(JSON.stringify({pending:pending.length,recipes:pending},null,2));
