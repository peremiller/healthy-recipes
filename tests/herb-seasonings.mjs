import assert from 'node:assert/strict';
import {stat} from 'node:fs/promises';
import {HERB_SEASONINGS,HERB_GROUPS,herbSeasoning,isOptionalHerb} from '../lib/herb-seasonings.mjs';
import {ingredientVisual,ingredientGuidance,brandExample} from '../lib/grocery-guidance.mjs';
assert.equal(HERB_SEASONINGS.length,22);
assert.equal(new Set(HERB_SEASONINGS.map(h=>h.name)).size,22);
assert.deepEqual(HERB_GROUPS.map(g=>HERB_SEASONINGS.filter(h=>h.tier===g.id).length),[9,8,5]);
for (const h of HERB_SEASONINGS) {
 assert.ok(h.price>0 && h.qty>0 && ['g','ml'].includes(h.unit),h.name);
 assert.match(h.source,/^https:\/\//);
 assert.deepEqual(brandExample(h.name),[h.brand,h.source]);
 assert.equal(isOptionalHerb(h.name),h.tier!=='preferred');
 assert.ok(ingredientGuidance(h.name).note,h.name);
 if(h.tier==='preferred')assert.equal(ingredientGuidance(h.name).status,'reviewed');
 if(h.tier==='limit')assert.equal(ingredientGuidance(h.name).status,'trigger');
 const v=ingredientVisual(h.name);assert.ok(v,h.name);
 assert.ok(await stat(new URL('..'+v.path,import.meta.url)),h.name);
}
assert.equal(herbSeasoning('tanglad').name,'lemongrass');
assert.equal(herbSeasoning('bay leaves').name,'bay leaf');
assert.equal(isOptionalHerb('ginger'),true);
console.log('PASS 22 herbs: image, reference price/pack, brand/vendor, source, alias and tier');
