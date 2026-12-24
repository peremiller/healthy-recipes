// Local synthetic second release. Never publishes or recommends fixture recipes.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile,writeFile,mkdtemp,cp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {chromium} from 'playwright';

const original=path.resolve('dist'),temp=await mkdtemp(path.join(tmpdir(),'ranked-release-test-'));
const second=path.join(temp,'dist');
let served=original;
const MIME={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.woff2':'font/woff2','.webp':'image/webp'};
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost'),ext=path.extname(url.pathname);
 const file=path.resolve(served,ext?decodeURIComponent(url.pathname.slice(1)):'index.html');
 if(!file.startsWith(served+path.sep)){res.writeHead(403);res.end();return;}
 try{const body=await readFile(file);res.writeHead(200,{'Content-Type':MIME[ext]||(!ext?'text/html; charset=utf-8':'application/octet-stream'),'Cache-Control':'no-cache'});res.end(body);}
 catch{res.writeHead(404);res.end();}
});
let browser;
try{
 await cp(original,second,{recursive:true});
 const newName='Synthetic reviewed release fixture';
 const extension=path.join(second,'lib','additional-reviewed-recipes.mjs');
 const {ALL_SENIOR_RECIPES}=await import('../lib/senior-recipes.mjs');
 const example={...ALL_SENIOR_RECIPES.find(r=>r.name==="Steamed Tilapia with Sayote and Brown Rice"),name:newName};
 await writeFile(extension,'export const ADDITIONAL_REVIEWED_RECIPES='+JSON.stringify([example])+';');
 // Change one existing editorial ranking as well; the new fixture receives
 // its own automatically derived rank without a hand-written row.
 const rankingPath=path.join(second,'lib','meal-ranking.mjs');
 let ranking=await readFile(rankingPath,'utf8');
 const lines=ranking.split('\n');const a=lines.findIndex(l=>l.includes('["Steamed Tilapia with Sayote and Brown Rice"')||l.includes("['Steamed Tilapia with Sayote and Brown Rice'")),b=lines.findIndex(l=>l.includes("['Mild Chicken Tinola with Sayote and Rice'"));
 assert.ok(a>=0&&b>=0);[lines[a],lines[b]]=[lines[b],lines[a]];await writeFile(rankingPath,lines.join('\n'));
 const {REVIEWED_RELEASE_REVISION:newRevision}=await import(pathToFileURL(path.join(second,'lib','reviewed-catalog-sync.mjs')).href);
 const firstRevision=JSON.parse(await readFile(path.join(original,'plan-revision.json'),'utf8')).revision;
 assert.notEqual(firstRevision,newRevision);
 await writeFile(path.join(second,'plan-revision.json'),JSON.stringify({revision:newRevision})+'\n');
 execFileSync(process.execPath,['scripts/offline/build.mjs','--dir',second,'--name','NourishPlan','--spa','--limits','Local test'],{stdio:'ignore'});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:1280,height:850}});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{const interval=window.setInterval.bind(window);window.setInterval=(fn,ms,...args)=>interval(fn,ms===30000?1200:ms,...args);});
 await page.goto(origin+'/planner');
 await page.locator('[data-ranked-auto-sync]').waitFor();
 await page.getByRole('status').filter({hasText:/Saved automatically/}).waitFor({timeout:60000});
 const originalState=await page.evaluate(()=>JSON.parse(localStorage.getItem('nourishplan.v2')));
 const dates=Object.keys(originalState.plan).sort();
 const date=await page.evaluate(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');});
 assert.equal(originalState.reviewedCatalogRelease,firstRevision);
 // Establish manual and legacy saved choices, then leave a modal open while new
 // release installs. The old page must not reload in the middle of editing.
 await page.evaluate(date=>{
  const s=JSON.parse(localStorage.getItem('nourishplan.v2'));
  s.rankedPlanManual[date] ||= {};s.rankedPlanManual[date].breakfast=s.plan[date].breakfast;
  delete s.rankedPlanAuto[date].breakfast;delete s.rankedPlanAuto[date].dinner;
  localStorage.setItem('nourishplan.v2',JSON.stringify(s));
 },date);
 await page.reload();await page.locator('[data-ranked-auto-sync]').waitFor();
 await page.getByRole('button',{name:'Add Meal',exact:true}).click();
 await page.getByRole('dialog').waitFor();
 served=second;
 await page.locator('[data-ranked-release-status]').filter({hasText:'New reviewed release ready'}).waitFor({state:'visible',timeout:90000});
 assert.equal(await page.getByRole('dialog').count(),1);
 const whileEditing=await page.evaluate(()=>JSON.parse(localStorage.getItem('nourishplan.v2')).reviewedCatalogRelease);
 assert.equal(whileEditing,firstRevision);
 await page.getByRole('button',{name:'Cancel',exact:true}).click();
 await page.waitForFunction(rev=>JSON.parse(localStorage.getItem('nourishplan.v2')||'{}').reviewedCatalogRelease===rev,newRevision,{timeout:90000});
 await page.locator('[data-ranked-auto-sync]').waitFor();
 const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('nourishplan.v2')));
 const newRecipe=after.recipes.find(r=>r.name===newName);
 assert.ok(newRecipe.tags.includes('birthday')&&newRecipe.tags.includes('media-noche'));
 assert.ok(newRecipe?.id.startsWith('reviewed-'));
 assert.notEqual(after.rankedPlanRevision,originalState.rankedPlanRevision);
 assert.ok(after.rankedPlanAutoUpdate.replaced>0);
 assert.ok(Object.keys(after.plan).filter(d=>d>=date).some(d=>after.plan[d].lunch===newRecipe.id),'newly reviewed top-ranked lunch appears');
 assert.equal(after.plan[date].breakfast,originalState.plan[date].breakfast);
 assert.equal(after.plan[date].dinner,originalState.plan[date].dinner);
 for(const d of dates.filter(d=>d<date))assert.deepEqual(after.plan[d],originalState.plan[d]);
 const stable=JSON.stringify(after.plan);
 await page.reload();await page.locator('[data-ranked-auto-sync]').waitFor();
 assert.equal(await page.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('nourishplan.v2')).plan)),stable);
 await page.getByRole('button',{name:'Day',exact:true}).click();
 assert.equal(await page.locator('[data-planned-rank]').count(),4);
 await page.goto(origin+'/daily-wellness');await page.locator('[data-ranked-auto-sync]').waitFor();
 assert.equal(await page.locator('[data-planned-rank]').count(),28);
 assert.deepEqual(errors,[]);
 console.log('PASS browser release A→B: live SW deployment discovery, deferred reload while dialog open, new reviewed meal, changed rank, automatic future refresh, stable reload, manual/saved/past protection; day/week/wellness share updated plan.');
 await context.close();
}finally{if(browser)await browser.close();if(server.listening)await new Promise(resolve=>server.close(resolve));await rm(temp,{recursive:true,force:true});}
