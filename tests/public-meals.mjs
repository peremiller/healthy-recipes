import assert from 'node:assert/strict';
import {ALL_SENIOR_RECIPES} from '../lib/senior-recipes.mjs';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
const dir=await mkdtemp(join(tmpdir(),'public-meals-'));
try{
 execFileSync(process.execPath,['scripts/export-public-meals.mjs',dir]);
 const first=await readFile(join(dir,'public-meals.json'),'utf8'),feed=JSON.parse(first);
 execFileSync(process.execPath,['scripts/export-public-meals.mjs',dir]);
 assert.equal(await readFile(join(dir,'public-meals.json'),'utf8'),first);
 assert.equal(feed.schema,1);assert.equal(feed.count,feed.recipes.length);
 assert.ok(feed.count>=198);assert.equal(new Set(feed.recipes.map(r=>r.id)).size,feed.count);
 assert.equal(feed.recipes.filter(r=>r.reviewed).length,ALL_SENIOR_RECIPES.length);
 assert.ok(feed.recipes.every(r=>!('sourceCalendar' in r)&&!('sourceNote' in r)&&!('steps' in r)&&!('cal' in r)));
 assert.ok(!/Google Calendar|Ghost Protocol|Accelerated 11% Cut|V-Taper|T-Boost/.test(first));
 assert.ok(feed.recipes.filter(r=>r.tags.includes('media-noche')).every(r=>!r.ingredients.some(i=>/\b(chicken|poultry|manok)\b/i.test(i.name))));
 assert.ok(feed.recipes.filter(r=>r.reviewed).every(r=>r.image?.path.startsWith('/assets/food/')));
 console.log('PASS public catalog completeness, stable revision, privacy exclusions, tags and illustrations');
}finally{await rm(dir,{recursive:true,force:true});}
