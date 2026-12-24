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
 await page.goto(origin+'/salad-ranking');await page.getByRole('heading',{name:"Salad rankings",exact:true}).waitFor();
 assert.equal(await page.locator('[data-salad-rank]').count(),10);
 assert.deepEqual(await page.locator('[data-salad-rank]').evaluateAll(els=>els.map(x=>Number(x.dataset.saladRank))),[1,2,3,4,5,6,7,8,9,10]);
 assert.equal(await page.locator('.salad-rank-photo [data-visual-kind="illustration"]').count(),10);
 assert.equal(await page.locator('.salad-rank-card [data-occasion-tag="media-noche"]').count(),10);
 assert.ok(await page.locator('.salad-unranked li').count()>=2);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow '+width);
 if(width===390&&colorScheme==="light")await page.screenshot({path:'/tmp/salad-ranking-mobile.png'});
 if(width===1280&&colorScheme==="light")await page.screenshot({path:'/tmp/salad-ranking-desktop.png'});
 await page.locator('.salad-rank-link').first().click();
 assert.match(await page.locator('.salad-detail-rank').innerText(),/Salad ranking · #1/);
 await page.locator('.salad-detail-rank a').click();
 assert.equal(await page.locator('[data-salad-rank]').count(),10);
 await page.goto(origin+'/recipes');await page.locator('[data-recipe-kind="salad"]').click();
 assert.equal(await page.locator('.recipe-entry').count(),10);
 assert.match(await page.locator('.recipe-entry').first().innerText(),/Steamed Tilapia Brown Rice and Sayote Salad/);
 await page.locator('[data-recipe-collection="archive"]').click();await page.locator('[data-recipe-kind="salad"]').click();
 assert.equal(await page.locator('.salad-card-rank').count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS '+width+'px '+colorScheme+': 10 illustrated ranks, archives, recipe detail and filtered sort');
 await context.close();
 }
} finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
