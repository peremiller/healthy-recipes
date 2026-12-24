import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
import { REVIEWED_INGREDIENTS, ingredientGuidance, ingredientVisual, brandExample } from '../lib/grocery-guidance.mjs';
import { locationFromPosition, locationIsUsable, EMPTY_LOCATION, validPosition, STORE_AREAS } from '../lib/store-location.mjs';
assert.equal(REVIEWED_INGREDIENTS.size,77);
for(const name of REVIEWED_INGREDIENTS){
 assert.equal(ingredientGuidance(name).status,'reviewed',name);
 const visual=ingredientVisual(name);assert.ok(visual,name);
 assert.ok((await stat(new URL('..'+visual.path,import.meta.url))).size>0,name);
 const brand=brandExample(name);if(brand) assert.match(brand[1],/^https:\/\//);
}
for (const name of ['tomato sauce','coffee','chocolate','mint','chili','salted egg','sparkling water']) assert.equal(ingredientGuidance(name).status,'trigger',name);
assert.equal(ingredientGuidance('custom snack').status,'unreviewed');assert.equal(ingredientVisual('custom snack'),null);
const now=Date.now();const p={coords:{latitude:14.4333,longitude:121.0106,accuracy:15},timestamp:now};
assert.ok(validPosition(p,now));assert.equal(locationFromPosition(p,now).source,'browser');
assert.ok(!locationFromPosition({...p,coords:{...p.coords,accuracy:500}},now));
assert.ok(!locationFromPosition({...p,coords:{...p.coords,latitude:91}},now));
assert.ok(!locationFromPosition({...p,coords:{...p.coords,accuracy:-1}},now));
assert.ok(!locationFromPosition({...p,timestamp:now-121000},now));
assert.ok(!locationFromPosition({...p,timestamp:now+10000},now));
assert.ok(!locationIsUsable(EMPTY_LOCATION,now));assert.ok(locationIsUsable(locationFromPosition(p,now),now));
assert.ok(!locationIsUsable(locationFromPosition(p,now),now+121000));
assert.ok(locationIsUsable({...STORE_AREAS[0],source:'area'},now));
console.log('PASS 77 reviewed ingredient illustrations, source-linked examples, separate trigger classification, stale/invalid/coarse GPS rejection');
