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
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin+'/new-years-eve');await page.getByRole('heading',{name:'New Year’s Eve feast'}).waitFor();
    assert.equal(await page.locator('[data-ny-slot]').count(),10);
    assert.equal(await page.locator('.ny-dish-image [data-visual-kind="illustration"]').count(),10);
    assert.equal(await page.locator('[data-ny-ranked-recipe]').count(),47);
    assert.ok((await page.locator('[data-ny-ranked-recipe]').allTextContents()).every(t=>!/\bchicken\b/i.test(t)));
    assert.equal(await page.locator('.ny-restaurant').count(),5);
    const amount=async key=>Number(await page.locator('[data-ny-budget="'+key+'"]').getAttribute('data-ny-amount'));
    const initial=await amount('whole');assert.ok(initial>0);
    assert.ok(Math.abs(initial-(await amount('daytime'))-(await amount('dinner')))<0.000001);
    assert.ok(Math.abs(initial-(await amount('required')))<0.000001);
    assert.ok(Math.abs(initial-(await page.locator('[data-ny-dish-cost]').evaluateAll(els=>els.reduce((v,e)=>v+Number(e.dataset.nyDishCost),0))))<0.000001);
    assert.ok((await amount('basket'))>=(await amount('missing')));
    const initialRestaurant=Number(await page.locator('[data-ny-restaurant-cost]').first().getAttribute('data-ny-restaurant-cost'));
    assert.equal(await page.locator('.ny-shop-item .ingredient-thumb-unavailable').count(),0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow '+width);
    const planBefore=await page.evaluate(()=>JSON.parse(localStorage.getItem('nourishplan.v2')).plan);
    await page.locator('[data-ny-recipe-detail="main"] summary').click();
    assert.ok(await page.getByRole('heading',{name:'Ingredients for 4 recipe servings'}).count());
    assert.ok(await page.locator('[data-ny-recipe-detail="main"]').getByText('boneless cod fillet').count());
    await page.locator('[data-ny-guests]').fill('8');await page.locator('[data-ny-guests]').press('Tab');
    assert.equal(await page.locator('[data-ny-batch="main"]').inputValue(),'8');
    assert.ok(Math.abs((await amount('whole'))-initial*2)<0.000001);
    assert.equal(Number(await page.locator('[data-ny-restaurant-cost]').first().getAttribute('data-ny-restaurant-cost')),initialRestaurant*2);
    assert.ok(await page.locator('[data-ny-recipe-detail="main"]').getByText('1,200 g',{exact:true}).count());
    await page.locator('[data-ny-vegetarian]').check();
    assert.equal(await page.locator('[data-ny-choice="main"]').inputValue(),'Mild Herb-Roasted Tofu Steaks');
    assert.equal(await page.locator('.ny-restaurant').count(),4);
    await page.locator('[data-ny-milk-free]').check();
    assert.equal(await page.locator('[data-ny-choice="dessert"]').inputValue(),'Simple Taho with Banana');
    const menu=await page.locator('[data-ny-recipe]').evaluateAll(els=>els.map(x=>x.dataset.nyRecipe));
    assert.ok(menu.every(x=>!(/milk|yogurt|chicken/i.test(x))));
    await page.locator('[data-ny-scope]').selectOption('dinner');assert.ok(Math.abs((await amount('required'))-(await amount('dinner')))<0.000001);assert.ok(await page.locator('[data-ny-count]').innerText());
    await page.locator('[data-ny-check]').first().check();assert.match(await page.locator('[data-ny-count]').innerText(),/^1 of/);
    await page.reload();await page.locator('[data-ny-check]').first().waitFor();
    assert.equal(await page.locator('[data-ny-guests]').inputValue(),'8');
    assert.ok(await page.locator('[data-ny-check]').first().isChecked());
    assert.equal(await page.locator('[data-ny-scope]').inputValue(),'dinner');
    await page.locator('[data-ny-reset]').click();
    assert.equal(await page.locator('[data-ny-ranked-recipe]').count(),47);
    await page.locator('[data-ny-ranking-course]').selectOption('beverage');
    assert.equal(await page.locator('[data-ny-ranked-recipe]').count(),2);
    await page.locator('[data-ny-ranking-course]').selectOption('salad');
    assert.equal(await page.locator('[data-ny-ranked-recipe]').count(),10);
    assert.match(await page.locator('[data-ny-ranked-recipe]').allTextContents().then(t=>t.join(' ')),/Papaya Pear Yogurt Salad/);
    await page.locator('[data-ny-ranking-course]').selectOption('all');
    await page.locator('[data-ny-choice="main"]').selectOption('Warm Kalabasa Tofu and Quinoa Salad');
    assert.ok((await amount('whole'))<initial);
    assert.equal(await page.locator('[data-ny-slot="main"] [data-visual-kind="illustration"]').count(),1);
    assert.ok((await page.locator('.ny-shop-item').allTextContents()).some(x=>x.includes('cooked quinoa')));
    await page.locator('[data-ny-swap="dessert"]').click();
    assert.equal(await page.locator('[data-ny-choice="dessert"]').inputValue(),'Simple Taho with Banana');
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('nourishplan.v2')).plan),planBefore,'separate plan must not change weekly calendar');
    assert.deepEqual(errors,[]);
    await page.locator('[data-ny-reset]').click();await page.evaluate(()=>scrollTo(0,0));
    if(width===390||width===1280)await page.screenshot({path:'/tmp/new-year-'+width+'.png'});
    await page.goto(origin+'/recipes');await page.locator('[data-recipe-kind="salad"]').click();
    assert.equal(await page.locator('.recipe-entry').count(),10);
    assert.match((await page.locator('.recipe-entry').allTextContents()).join(' '),/Papaya Pear Yogurt Salad/);
    assert.ok((await page.locator('.recipe-entry .tag').allTextContents()).includes('salad'));
    await page.locator('[data-recipe-occasion="media-noche"]').click();
    assert.equal(await page.locator('.recipe-entry').count(),10);
    assert.equal(await page.locator('.recipe-card-price').count(),10);
    const salad = page.locator('.recipe-entry').filter({hasText:'Warm Kalabasa Tofu and Quinoa Salad'});
    await salad.locator('.recipe-card').click();
    assert.equal(await page.locator('.recipe-detail-visual[data-visual-kind="illustration"]').count(),1);
    assert.match(await page.locator('.ny-dish-price').innerText(),/₱55.68/);
    assert.equal(await page.locator('.recipe-ingredient-amount small').count(),5);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'salad detail overflow');
    await page.goto(origin+'/recipes');await page.locator('[data-recipe-collection="archive"]').click();
    await page.locator('[data-recipe-kind="salad"]').click();
    assert.ok(await page.locator('.recipe-entry').count()>=2);
    console.log('PASS '+width+'px: route, illustrations, ranking, recipe scaling, preference modes, shopping scope/checks, persistence, alternative and unchanged weekly calendar');
    await context.close();
  }
} finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
