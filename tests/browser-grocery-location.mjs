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
const browser = await chromium.launch({ headless: true });

try {
  for(const width of [320,390,1280]){
    const context=await browser.newContext({viewport:{width,height:850}});
    const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin+'/inventory');await page.locator('[data-inventory-scope="reviewed"]').waitFor();
    const inventoryRows=await page.locator('.inventory-row').count();assert.ok(inventoryRows>73);assert.equal(await page.locator('.inventory-row .ingredient-thumb-unavailable').count(),0);
    assert.ok(await page.locator('.ingredient-brand').count()>0);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true,'inventory horizontal overflow '+width);
    await page.locator('[data-inventory-scope="review"]').click();assert.ok(await page.locator('.inventory-row .ingredient-status-trigger').count()>0);assert.equal(await page.locator('.inventory-row .ingredient-status-reviewed').count(),0);
    await page.locator('[data-inventory-scope="reviewed"]').click();
    await page.locator('.inventory-row').filter({hasText:'rolled oats'}).first().locator('[data-inventory-brand]').click();
    await page.locator('#inventoryBrandEdit').fill('Test label brand');await page.locator('[data-save-brand]').click();
    assert.ok(await page.getByText('Recorded brand: Test label brand · verify label',{exact:true}).count());
    await page.goto(origin+'/grocery');await page.locator('.recipe-ingredient-status-row').first().waitFor();
    assert.equal(await page.locator('.recipe-ingredient-status-row .ingredient-thumb-unavailable').count(),0);
    assert.ok(await page.locator('[data-recipe-grocery-status="not-planned"]').count()>0);
    await page.locator('[data-new-extra]').click();await page.locator('#extraName').fill('coffee');await page.locator('[data-save-extra]').click();
    assert.ok(await page.getByText('Extras requiring review · not in recommended cart').count());
    assert.equal(await page.locator('[data-grocery-check][aria-label="Mark coffee as in cart"]').count(),0);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true,'grocery horizontal overflow '+width);
    const assetURLs=await page.locator('.ingredient-thumb:not(.ingredient-thumb-unavailable)').evaluateAll(els=>[...new Set(els.map(e=>getComputedStyle(e).backgroundImage.match(/url\("(.+)"\)/)?.[1]).filter(Boolean))]);
    assert.equal(assetURLs.length,6);for(const url of assetURLs)assert.equal((await page.request.get(url)).status(),200);
    if(width===390)await page.screenshot({path:'/tmp/nourish-grocery-mobile.png'});
    await page.goto(origin+'/stores');await page.getByText('Location not confirmed',{exact:true}).waitFor();
    assert.ok(await page.getByText('Distance unavailable',{exact:true}).count()>0);
    await page.locator('[data-location-area]').selectOption('southmall');await page.getByText('Selected landmark',{exact:true}).waitFor();
    assert.match(await page.locator('.store-card').first().innerText(),/Southmall/);
    await page.locator('[data-clear-store-location]').click();await page.getByText('Location not confirmed',{exact:true}).waitFor();
    await context.grantPermissions(['geolocation']);await context.setGeolocation({latitude:14.44361,longitude:120.99861,accuracy:12});
    await page.locator('[data-use-location]').click();await page.getByText('Precise device fix',{exact:true}).waitFor();
    assert.match(await page.locator('.store-card').first().innerText(),/Robinsons Supermarket — Las Piñas/);
    assert.match(await page.locator('.location-copy').innerText(),/±12 m/);
    await page.locator('.store-card').first().click();const link=page.getByRole('link',{name:/Get directions/});assert.ok((await link.getAttribute('href')).includes('origin=14.44361%2C120.99861'));
    await page.locator('[data-clear-store-location]').click();assert.ok(!(await link.getAttribute('href')).includes('origin='));
    assert.deepEqual(errors,[]);console.log('PASS '+width+'px: reviewed and review inventory, brand edit, cart exclusion, image assets, manual and device location, directions origin, clear');await context.close();
  }
  // Explicitly simulate denied permission and unreliable readings without using real location.
  const context=await browser.newContext();await context.addInitScript(()=>{Object.defineProperty(navigator,'geolocation',{configurable:true,value:{watchPosition(success,fail){setTimeout(()=>fail({code:1}),10);return 1;},clearWatch(){}}});});
  const page=await context.newPage();await page.goto(origin+'/stores');await page.locator('[data-use-location]').click();await page.getByText(/Location permission denied/).waitFor();assert.ok(await page.getByText('Distance unavailable',{exact:true}).count()>0);await context.close();console.log('PASS denied GPS: no default or stale distance');
} finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
