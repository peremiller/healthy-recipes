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
 const page=await context.newPage(),errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(origin+"/birthday");await page.getByRole("heading",{name:"Birthday feast",exact:true}).waitFor();
 assert.equal(await page.locator("[data-ny-slot]").count(),11);
 assert.equal(await page.locator(".ny-dish-image [data-visual-kind='illustration']").count(),11);
 assert.equal(await page.locator(".ny-restaurant").count(),7);
 assert.equal(await page.locator("#ny-dinner [data-occasion-tag=birthday]").count(),8);
 if(width>900)assert.ok(await page.evaluate(()=>document.querySelector(".birthday-hero").getBoundingClientRect().top>=document.querySelector(".global-search").getBoundingClientRect().bottom),"desktop hero overlaps global search");
 assert.equal(await page.locator(".ny-shop-item .ingredient-thumb-unavailable").count(),0);
 assert.match(await page.locator("[data-ny-slot=main]").innerText(),/Chicken/);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"overflow "+width+" "+colorScheme);
 if(colorScheme==="light"&&(width===390||width===1280))await page.screenshot({path:"/tmp/birthday-"+width+".png"});
 const amount=async key=>Number(await page.locator('[data-ny-budget="'+key+'"]').getAttribute("data-ny-amount"));
 const initial=await amount("whole");
 assert.ok(initial>0);
 assert.ok(Math.abs(initial-await amount("daytime")-await amount("dinner"))<1e-7);
 assert.ok(Math.abs(initial-await amount("required"))<1e-7);
 const originalPlan=await page.evaluate(()=>JSON.parse(localStorage.getItem("nourishplan.v2")).plan);
 await page.locator("[data-ny-recipe-detail=main] summary").click();
 assert.match(await page.locator("[data-ny-recipe-detail=main]").innerText(),/skinless chicken breast/);
 await page.locator("[data-ny-guests]").fill("8");await page.locator("[data-ny-guests]").press("Tab");
 assert.ok(Math.abs(await amount("whole")-2*initial)<1e-7);
 assert.equal(await page.locator("[data-ny-batch=main]").inputValue(),"8");
 await page.locator("[data-ny-no-chicken]").check();
 assert.equal(await page.locator(".ny-restaurant").count(),6);
 assert.ok(!(await page.locator("[data-ny-recipe]").evaluateAll(els=>els.map(e=>e.dataset.nyRecipe))).some(x=>/chicken/i.test(x)));
 assert.ok((await page.locator(".ny-shop-name").allTextContents()).every(x=>!(/chicken breast|chicken broth|ground chicken/.test(x))));
 await page.locator("[data-ny-vegetarian]").check();
 assert.equal(await page.locator(".ny-restaurant").count(),4);
 assert.equal(await page.locator("[data-ny-choice=main]").inputValue(),"Mild Herb-Roasted Tofu Steaks");
 await page.locator("[data-ny-milk-free]").check();
 assert.equal(await page.locator("[data-ny-choice=dessert]").inputValue(),"Papaya Pear Banana and Silken Tofu Salad");
 await page.locator("[data-ny-choice=salad]").selectOption("Soft Potato Egg and Sayote Salad");
 await page.locator("[data-ny-scope]").selectOption("dinner");assert.ok(Math.abs(await amount("dinner")-await amount("required"))<1e-7);
 await page.locator("[data-ny-check]").first().check();assert.match(await page.locator("[data-ny-count]").innerText(),/^1 of/);
 await page.reload();await page.locator("[data-ny-check]").first().waitFor();
 assert.equal(await page.locator("[data-ny-choice=salad]").inputValue(),"Soft Potato Egg and Sayote Salad");
 assert.ok(await page.locator("[data-ny-check]").first().isChecked());
 const storedBirthday=await page.evaluate(()=>localStorage.getItem("nourishplan.birthday.v1"));
 await page.goto(origin+"/new-years-eve");await page.getByRole("heading",{name:"New Year’s Eve feast"}).waitFor();
 assert.equal(await page.locator("[data-ny-slot]").count(),10);
 assert.equal(await page.locator("[data-ny-guests]").inputValue(),"4");
 assert.equal(await page.locator("[data-ny-choice=main]").inputValue(),"Baked Cod with Kalabasa and Quinoa");
 assert.equal(await page.locator("[data-ny-ranked-recipe]").count(),53);
 await page.locator("[data-ny-guests]").fill("5");await page.locator("[data-ny-guests]").press("Tab");
 assert.equal(await page.evaluate(()=>localStorage.getItem("nourishplan.birthday.v1")),storedBirthday);
 await page.goto(origin+"/birthday");await page.locator("[data-ny-guests]").waitFor();
 assert.equal(await page.locator("[data-ny-guests]").inputValue(),"8");
 await page.locator("[data-ny-reset]").click();
 assert.equal(await page.locator("[data-ny-guests]").inputValue(),"4");
 assert.equal(await page.locator("[data-ny-choice=main]").inputValue(),"Herb-Baked Chicken and Kamote");
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem("nourishplan.v2")).plan),originalPlan);
 assert.deepEqual(errors,[]);
 console.log("PASS "+width+"px "+colorScheme+": 11 illustrated slots, costs, restaurant modes, grocery checks, persistence and separate Media Noche/weekly plan");
 await context.close();
 }
} finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
