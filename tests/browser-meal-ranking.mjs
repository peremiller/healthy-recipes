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
 for(const width of [320,390,1280]) for(const colorScheme of ["light","dark"]){
 const context=await browser.newContext({viewport:{width,height:850},colorScheme});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(origin+'/meal-ranking');await page.getByRole('heading',{name:"Meal rankings",exact:true}).waitFor();
 assert.equal(await page.locator('[data-meal-rank]').count(),75);
 assert.deepEqual(await page.locator('[data-meal-rank]').evaluateAll(els=>els.map(x=>Number(x.dataset.mealRank))),Array.from({length:75},(_,i)=>i+1));
 assert.equal(await page.locator('.meal-rank-card [data-visual-kind="illustration"]').count(),75);
 assert.equal(await page.locator('.meal-rank-archive-list li').count(),152);
 assert.equal(await page.locator('.meal-rank-archive-list [data-visual-kind="illustration"]').count(),152);
 assert.equal(await page.locator('[data-meal-rank-group="meal"] [data-meal-rank]').count(),56);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow '+width);
 if(width===390&&colorScheme==="light")await page.screenshot({path:'/tmp/meal-ranking-mobile.png'});
 if(width===1280&&colorScheme==="light")await page.screenshot({path:'/tmp/meal-ranking-desktop.png'});
 await page.locator('#mealRank-role').selectOption('meal');
 assert.equal(await page.locator('[data-meal-rank]').count(),56);
 await page.locator('#mealRank-diet').selectOption('fish');
 assert.ok(await page.locator('[data-meal-rank]').count()>0);
 assert.match(await page.locator('[data-meal-rank]').first().innerText(),/Steamed Tilapia with Sayote and Brown Rice/);
 await page.locator('#mealRank-occasion').selectOption('media-noche');
 assert.ok(await page.locator('[data-meal-rank]').count()>0);
 await page.locator('[data-reset-meal-rank]').click();
 await page.locator('#mealRankSearch').fill('salmon');
 assert.ok(await page.locator('[data-meal-rank]').count()>0);
 assert.ok(await page.locator('[data-meal-rank]').count()<75);
 assert.equal(await page.locator('[data-meal-rank-archive]').evaluate(el=>el.open),true);
 await page.locator('[data-reset-meal-rank]').click();
 await page.locator('.meal-rank-card .salad-rank-link').first().click();
 assert.match(await page.locator('.meal-detail-rank').innerText(),/Meal ranking · #1/);
 await page.locator('[data-meal-rank-all]').click();
 assert.equal(await page.locator('[data-meal-rank]').count(),75);
 assert.deepEqual(errors,[]);
 console.log('PASS '+width+'px '+colorScheme+': 75 reviewed illustrated ranks, 152 archives, stable filters and detail links');
 await context.close();
 }
} finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
