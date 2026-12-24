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
 await page.goto(origin+'/planner');await page.getByRole('heading',{name:"Planner",exact:true}).waitFor();
 await page.locator('[data-planner-mode="week"]').click();
 assert.equal(await page.locator('[data-planned-rank]').count(),28);
 assert.ok(await page.locator('[data-ranked-planner]').isVisible());
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal overflow '+width);
 const initial=await page.evaluate(()=>JSON.parse(localStorage.getItem('nourishplan.v2')));
 const today=new Date();
 const date=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
 assert.equal(initial.rankedPlanVersion,1);
 assert.ok(Object.values(initial.rankedPlanAuto).flatMap(Object.values).length>=112);
 await page.locator('[data-planner-mode="day"]').click();
 assert.equal(await page.locator('[data-planned-rank]').count(),4);
 if(width===390&&colorScheme==='light'){await page.locator('[data-ranked-planner]').scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/ranked-plan-mobile.png'});}
 if(width===1280&&colorScheme==='light'){await page.locator('[data-ranked-planner]').scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/ranked-plan-desktop.png'});}
 await page.locator('[data-pick$="|breakfast"]').first().click();
 const picker=page.locator('[data-choose-recipe]');
 const firstRank=await picker.first().locator('.tag').innerText();
 assert.match(firstRank,/#1 Breakfast/);
 // A manual choice equal to the currently selected recipe still becomes protected.
 await page.locator('[data-choose-recipe="'+initial.plan[date].breakfast+'"]').click();
 let after=await page.evaluate(()=>JSON.parse(localStorage.getItem('nourishplan.v2')));
 assert.equal(after.rankedPlanManual[date].breakfast,initial.plan[date].breakfast);
 // Simulate unmarked old saved slots and confirm user opts in before replacing.
 const savedDinner=await page.evaluate(date=>{
 const d=JSON.parse(localStorage.getItem('nourishplan.v2'));
 for(const meal of ['lunch','dinner','snack']) delete d.rankedPlanAuto[date][meal];
 const r=d.recipes.find(r=>r.name==='Baked Salmon Quinoa and Green Bean Salad');d.plan[date].dinner=r.id;
 localStorage.setItem('nourishplan.v2',JSON.stringify(d));return r.id;
 },date);
 await page.reload();await page.locator('[data-planner-mode="day"]').click();
 await page.locator('[data-ranked-refresh="day"]').click();
 assert.equal(await page.locator('[data-apply-ranked]').isDisabled(),true);
 await page.locator('[data-ranked-include-saved]').check();
 const n=await page.locator('[data-ranked-change]').count();
 assert.ok(n>0,"refresh should propose replacing an unmarked lower-ranked meal");
 if(n){
 await page.locator('[data-apply-ranked]').click();
 after=await page.evaluate(()=>JSON.parse(localStorage.getItem('nourishplan.v2')));
 assert.equal(after.plan[date].breakfast,initial.plan[date].breakfast);
 assert.ok(after.rankedPlanUndo.changes.length>0);
 await page.locator('[data-ranked-undo]').click();
 const undo=await page.evaluate(()=>JSON.parse(localStorage.getItem('nourishplan.v2')));
 assert.deepEqual(undo.plan[date],{...initial.plan[date],dinner:savedDinner});
 }else{await page.locator('[data-cancel-ranked]').click();}
 await page.goto(origin+'/daily-wellness');await page.getByRole('heading',{name:"Daily meals & exercises",exact:true}).waitFor();
 assert.equal(await page.locator('[data-planned-rank]').count(),28);
 assert.ok(await page.locator('[data-ranked-refresh="wellness"]').isVisible());
 assert.deepEqual(errors,[]);
 console.log('PASS '+width+'px '+colorScheme+': ranked week/day/wellness, picker order, explicit manual protections, saved preview and undo ('+n+' changes)');
 await context.close();
 }
} finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
