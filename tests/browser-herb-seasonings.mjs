import assert from "node:assert/strict";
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
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin+'/inventory');await page.locator('[data-herb-name="thyme"]').waitFor();
    const catalog=page.locator('#herbs-seasonings');
    assert.equal(await catalog.locator('[data-herb-name]').count(),22);
    assert.equal(await catalog.locator('.ingredient-price').count(),22);
    assert.equal(await catalog.locator('.ingredient-brand').count(),22);
    assert.equal(await catalog.locator('.ingredient-thumb-unavailable').count(),0);
    assert.equal(await catalog.locator('a.herb-source').count(),22);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'inventory overflow');
    await page.locator('[data-track-herb="thyme"]').click();
    assert.equal(await page.locator('#inventoryName').inputValue(),'thyme');
    assert.equal(await page.locator('#inventoryQuantity').inputValue(),'0');
    await page.locator('#inventoryQuantity').fill('14');await page.locator('[data-save-inventory]').click();
    assert.match(await catalog.locator('[data-herb-name="thyme"]').innerText(),/On hand: 14 g/);
    await page.goto(origin+'/grocery');await page.locator('[data-herb-name="thyme"]').waitFor();
    assert.equal(await catalog.locator('[data-herb-name]').count(),22);
    assert.equal(await catalog.locator('.ingredient-price').count(),22);
    assert.equal(await catalog.locator('.ingredient-thumb-unavailable').count(),0);
    assert.match(await catalog.locator('[data-herb-name="thyme"]').innerText(),/On hand: 14 g/);
    await page.locator('[data-shop-herb="thyme"]').click();
    assert.equal(await page.locator('#extraQuantity').inputValue(),'14');assert.equal(await page.locator('#extraUnit').inputValue(),'g');
    await page.locator('[data-save-extra]').click();
    assert.equal(await page.locator('[aria-label="Mark thyme as in cart"]').count(),1);
    await page.locator('[data-shop-herb="low-sodium soy sauce"]').click();
    await page.locator('[data-save-extra]').click();
    assert.equal(await page.locator('[aria-label="Mark low-sodium soy sauce as in cart"]').count(),0);
    assert.ok(await page.getByText('Extras requiring review · not in recommended cart',{exact:true}).count());
    assert.equal(await page.locator('[data-shop-herb="low-sodium soy sauce"]').isDisabled(),true);
    await page.reload();await page.locator('[data-herb-name="thyme"]').waitFor();
    assert.equal(await page.locator('[data-shop-herb="thyme"]').isDisabled(),true);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'grocery overflow');
    assert.equal((await page.request.get(origin+'/assets/food/grocery-herb-atlas.webp')).status(),200);
    if(width===390){await catalog.scrollIntoViewIfNeeded();await page.locator('[data-herb-name="thyme"]').screenshot({path:'/tmp/herb-card-mobile.png'});}
    assert.deepEqual(errors,[]);console.log('PASS '+width+'px: both catalogs; price, brand, image, stock update, optional cart exclusion, reload, responsive');await context.close();
  }
} finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
