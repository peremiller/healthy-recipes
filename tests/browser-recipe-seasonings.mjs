import assert from "node:assert/strict";
import { LEGACY_SENIOR_RECIPES } from "../lib/senior-recipes.mjs";
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";

const root = path.resolve("dist");
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2", ".json": "application/json" };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const pathname = url.pathname;
  const ext = path.extname(pathname).toLowerCase();
  const relative = ext ? pathname.slice(1) : "index.html";
  const filename = path.resolve(root, relative);
  if (!filename.startsWith(root + path.sep)) { res.writeHead(403); res.end(); return; }
  try {
    const body = await readFile(filename);
    res.setHeader("Content-Type", mime[ext] || (ext ? "application/octet-stream" : "text/html; charset=utf-8"));
    res.end(body);
  } catch {
    res.writeHead(404); res.end("Not found");
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({headless:true});

try {
  for(const width of [320,390,1280]){
    const context=await browser.newContext({viewport:{width,height:850}});
    const page=await context.newPage(), errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin+'/recipes/vegetarian-tinola-with-rice');
    await page.locator('[data-recipe-seasoning="mild"]').waitFor();
    assert.match(await page.locator('[data-recipe-seasoning="mild"]').innerText(),/bay leaf/);
    assert.ok(await page.getByText('bay leaf',{exact:true}).count()>0);
    assert.equal(await page.getByText('fresh ginger',{exact:true}).count(),0);
    assert.ok(await page.getByText(/Remove the bay leaf before serving/).count());
    assert.equal(await page.locator('.recipe-detail-visual[data-visual-kind="illustration"],.recipe-detail-visual [data-visual-kind="illustration"]').count(),1);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'recipe overflow');
    // Simulate a real v24 saved recipe and check exact migration in place.
    const old=LEGACY_SENIOR_RECIPES.find(r=>r.name==='Vegetarian Tinola with Rice');
    const snapshot=await page.evaluate(old=>{
      const s=JSON.parse(localStorage.getItem('nourishplan.v2'));
      const r=s.recipes.find(r=>r.name===old.name);const id=r.id;
      r.ingredients=old.ingredients.map(([qty,unit,name])=>({qty,unit,name}));r.steps=old.steps;s.contentVersion=24;
      s.inventory.push({id:'seasoning-test-stock',name:'fresh ginger',qty:7,unit:'g'});
      localStorage.setItem('nourishplan.v2',JSON.stringify(s));
      return {id,plan:s.plan};
    },old);
    await page.reload();await page.locator('[data-recipe-seasoning="mild"]').waitFor();
    const migrated=await page.evaluate(()=>JSON.parse(localStorage.getItem('nourishplan.v2')));
    assert.equal(migrated.contentVersion,25);assert.deepEqual(migrated.plan,snapshot.plan);
    assert.equal(migrated.recipes.find(r=>r.name===old.name).id,snapshot.id);
    assert.equal(migrated.inventory.find(i=>i.id==='seasoning-test-stock').qty,7);
    await page.goto(origin+'/recipes/banana-chia-soy-oatmeal');
    await page.locator('[data-recipe-seasoning="plain"]').waitFor();
    assert.match(await page.locator('[data-recipe-seasoning="plain"]').innerText(),/Natural flavor/);
    await page.goto(origin+'/recipes/veggie-egg-scramble');await page.locator('[data-recipe-seasoning="archived"]').waitFor();
    assert.match(await page.locator('[data-recipe-seasoning="archived"]').innerText(),/onion/);
    assert.match(await page.locator('[data-recipe-seasoning="archived"]').innerText(),/Reviewed alternative/);
    await page.goto(origin+'/new-years-eve');await page.locator('[data-ny-slot]').first().waitFor();
    assert.equal(await page.locator('[data-recipe-seasoning]').count(),10);
    assert.equal(await page.locator('.ny-dish-image [data-visual-kind="illustration"]').count(),10);
    await page.goto(origin+'/birthday');await page.locator('[data-ny-slot]').first().waitFor();
    assert.equal(await page.locator('[data-recipe-seasoning]').count(),11);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'birthday overflow');
    await page.goto(origin+'/grocery');await page.locator('#herbs-seasonings').waitFor();
    assert.ok(await page.locator('[data-herb-name="bay leaf"] .ingredient-price').count());
    assert.deepEqual(errors,[]);console.log('PASS '+width+'px: recipe herb/ingredient/method, exact saved migration, stock preservation, natural flavor, archive alternative, both celebration plans and grocery');
    await context.close();
  }
} finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
