import assert from 'node:assert/strict';
import http from 'node:http';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
const root=path.resolve('dist'),mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.woff2':'font/woff2'};
const server=http.createServer(async(req,res)=>{const p=new URL(req.url,'http://localhost').pathname,ext=path.extname(p),file=path.resolve(root,ext?p.slice(1):'index.html');if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}try{res.setHeader('Content-Type',mime[ext]||'text/html');res.end(await readFile(file));}catch{res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:880}}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  let providerPosts=0;await page.route('**/api/recipe-image',async route=>{if(route.request().method()==='POST')providerPosts++;await route.fulfill({json:{enabled:false}});});
  await page.goto('http://127.0.0.1:'+server.address().port+'/recipes');
  await page.locator('[data-cloud-dish-queue]').waitFor();
  await page.locator('[data-cloud-dish-account]').click();
  await page.locator('#queueEmail').waitFor();
  await page.locator('#queuePassword').waitFor();
  await page.locator('[data-close-modal-secondary]').click();

  await page.locator('[data-new-recipe]').click();
  await page.locator('#recipeName').fill('Test private tofu and sayote bowl');
  await page.locator('#recipeCategory').selectOption('lunch');
  await page.locator('#recipeTags').fill('main, vegetarian, birthday, media-noche');
  await page.locator('#recipeIngredients').fill('150 g firm tofu\n1 cup sayote\n1 cup cooked brown rice');
  await page.locator('#recipeSteps').fill('Steam tofu and sayote until tender.\nServe with cooked brown rice.');
  const summary=page.locator('#recipeIntakePreview');
  assert.match(await summary.innerText(),/Higher preliminary priority/);
  assert.match(await summary.innerText(),/Birthday celebrations.*New Year's Eve/s);
  await page.locator('[data-save-recipe]').click();
  await page.getByRole('heading',{name:'Test private tofu and sayote bowl',exact:true}).waitFor();
  const detail=page.locator('[data-recipe-intake]');
  assert.match(await detail.innerText(),/Draft planning rank #1 of 1/);
  assert.equal(await page.locator('.recipe-detail-visual[data-visual-kind="ingredient-board"]').count(),1);
  assert.equal(await page.locator('.intake-image-cell').count(),3);
  await page.locator('[data-dish-image-status="disabled"]').waitFor();
  assert.equal(await page.locator('[data-dish-prompt]').count(),1);
  // A temporary test-only bitmap exercises decode/storage/reload; not a catalog asset.
  const fixture=await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=300;canvas.height=300;const ctx=canvas.getContext('2d');ctx.fillStyle='#ede3ba';ctx.fillRect(0,0,300,300);return canvas.toDataURL('image/png').split(',')[1];});
  page.once('dialog',d=>d.accept());
  await page.locator('[data-dish-upload]').setInputFiles({name:'test-only.png',mimeType:'image/png',buffer:Buffer.from(fixture,'base64')});
  await page.locator('.recipe-detail-visual[data-visual-kind="attached-preview"]').waitFor();
  assert.equal(providerPosts,0);

  assert.equal(await page.locator('.detail-title [data-occasion-tag]').count(),0);
  const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('nourishplan.v2')));
  const draft=before.recipes.find(r=>r.name==='Test private tofu and sayote bowl');
  assert.equal(draft.intakeDraft,true);
  assert.ok(!Object.values(before.plan).some(d=>Object.values(d).includes(draft.id)));
  await page.reload();await page.locator('[data-recipe-intake]').waitFor();
  await page.locator('.recipe-detail-visual[data-visual-kind="attached-preview"]').waitFor();
  await page.locator('[data-edit-recipe]').click();
  await page.locator('#recipeIngredients').fill('150 g skinless chicken breast\n1 cup sayote\n1 cup cooked brown rice\n1 cup unknown stock');
  assert.match(await page.locator('#recipeIntakePreview').innerText(),/Review needed/);
  assert.match(await page.locator('#recipeIntakePreview').innerText(),/missing unknown stock/);
  assert.doesNotMatch(await page.locator('#recipeIntakePreview').innerText(),/New Year's Eve/);
  await page.locator('[data-save-recipe]').click();
  await page.locator('[data-recipe-intake]').waitFor();
  assert.match(await page.locator('[data-recipe-intake]').innerText(),/missing unknown stock/);
  assert.equal(await page.locator('.recipe-detail-visual[data-visual-kind="attached-preview"]').count(),0);
  assert.equal(providerPosts,0);
  await page.goto('http://127.0.0.1:'+server.address().port+'/recipes');
  await page.locator('[data-dish-queue-count="1"]').waitFor();
  const request=JSON.parse(await page.locator('[data-dish-request-json]').inputValue());
  assert.match(request.prompt,/skinless chicken breast/);
  await page.locator('[data-dish-import]').click();
  await page.locator('#includedDishResult').fill(JSON.stringify({recipeId:request.recipeId,requestKey:request.requestKey,image:'data:image/png;base64,'+fixture}));
  await page.locator('#includedDishConfirmed').check();
  await page.locator('[data-import-included-result]').click();
  await page.locator('[data-dish-queue-count="0"]').waitFor();
  assert.equal(providerPosts,0);
  await page.reload();
  await page.locator('[data-dish-queue-count="0"]').waitFor();

  assert.equal(await page.locator('.detail-title [data-occasion-tag]').count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  assert.deepEqual(errors,[]);
  await context.close();
 }
 console.log('PASS draft creation, image board, preliminary rank, price, suggested tags, edit recalculation, save/reload, archive protection on mobile and desktop.');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
