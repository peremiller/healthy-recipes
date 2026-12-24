import assert from "node:assert/strict";
import {ALL_SENIOR_RECIPES} from "../lib/senior-recipes.mjs";
import {occasionTagsFor} from "../lib/festive-occasions.mjs";
const countFor=tag=>ALL_SENIOR_RECIPES.filter(r=>tag==="salmon"?r.ingredients.some(i=>i[2]==="boneless salmon fillet"):r.tags.includes(tag)).length;
const occasionCount=tag=>ALL_SENIOR_RECIPES.filter(r=>occasionTagsFor(r).includes(tag)).length;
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
  for (const width of [320, 390, 1280]) {
    for (const scheme of ["light", "dark"]) {
      const context = await browser.newContext({ viewport: { width, height: 860 }, colorScheme: scheme });
      const page = await context.newPage();
      const pageErrors = [];
      page.on("pageerror", (error) => pageErrors.push(error.message));
      await page.goto(origin + "/recipes", { waitUntil: "domcontentloaded" });
      await page.locator("[data-new-recipe]").waitFor({ timeout: 15000 });
      assert.equal(await page.locator("#mainContent").count(), 1);
      assert.equal(await page.locator(".skip-to-content").count(), 1);
      assert.equal(await page.locator('[data-recipe-cat="all"]').getAttribute("aria-pressed"), "true");
      assert.equal(await page.locator('[data-recipe-cat="breakfast"]').getAttribute("aria-pressed"), "false");
      await page.locator('[data-recipe-collection="senior"]').click();
      assert.equal(await page.locator('.recipe-card').count(), ALL_SENIOR_RECIPES.length);
      assert.equal(await page.locator('.recipe-card [data-visual-kind="illustration"]').count(),ALL_SENIOR_RECIPES.length);
      await page.locator('[data-recipe-occasion="media-noche"]').click();
      assert.equal(await page.locator('.recipe-card').count(),occasionCount("media-noche"));
      assert.equal(await page.locator('.recipe-card [data-occasion-tag="media-noche"]').count(),occasionCount("media-noche"));
      await page.locator('[data-recipe-occasion="birthday"]').click();
      assert.equal(await page.locator('.recipe-card').count(),occasionCount("birthday"));
      await page.locator('[data-recipe-occasion="all"]').click();
      assert.equal(await page.locator('[data-recipe-collection="senior"]').getAttribute("aria-pressed"), "true");
      await page.locator('[data-recipe-collection="fish"]').click();
      assert.equal(await page.locator('.recipe-card').count(), countFor("fish"));
      await page.locator('[data-recipe-collection="salmon"]').click();
      assert.equal(await page.locator('.recipe-card').count(),countFor("salmon"));
      assert.equal(await page.locator('.recipe-card [data-visual-kind="illustration"]').count(),countFor("salmon"));
      await page.locator('[data-recipe-occasion="media-noche"]').click();
      assert.equal(await page.locator('.recipe-card').count(),countFor("salmon"));
      await page.locator('[data-recipe-occasion="birthday"]').click();
      assert.equal(await page.locator('.recipe-card').count(),countFor("salmon"));
      await page.locator('[data-recipe-occasion="all"]').click();
      await page.locator('[data-recipe-collection="chicken"]').click();
      assert.equal(await page.locator('.recipe-card').count(), countFor("chicken"));
      await page.locator('[data-recipe-collection="senior"]').click();
      await page.locator('[data-recipe-kind="dessert"]').click();
      await page.locator('[data-recipe-occasion="media-noche"]').click();
      assert.equal(await page.locator('.recipe-card').count(),ALL_SENIOR_RECIPES.filter(r=>r.tags.includes("dessert")&&occasionTagsFor(r).includes("media-noche")).length);
      await page.locator('[data-recipe-occasion="all"]').click();
      assert.equal(await page.locator('.recipe-card').count(), countFor("dessert"));
      const halo = page.getByRole("link", { name: /Healthy Halo-Halo with Ube and Soy Milk/ }).first();
      await halo.click();
      await page.getByText("Nutrition and reflux considerations", {exact:true}).waitFor();
      await page.reload({waitUntil:"domcontentloaded"});
      await page.getByText("Original NourishPlan recipe", {exact:true}).waitFor();
      assert.equal(await page.locator('.recipe-detail-visual[data-visual-kind="illustration"]').count(),1);
      await page.locator('.detail-title [data-occasion-tag="media-noche"]').waitFor();
      await page.locator('.detail-title [data-occasion-tag="birthday"]').waitFor();
      await page.locator(".detail-breadcrumbs a").click();
      await page.locator('[data-recipe-collection="archive"]').click();
      assert.equal(await page.locator('.recipe-card').count(), 152);
      assert.equal(await page.locator('.recipe-card [data-visual-kind="illustration"]').count(),152);
      assert.equal(await page.locator('.recipe-card [data-occasion-tag]').count(),0);
      await page.locator('[data-recipe-cat="breakfast"]').click();
      assert.equal(await page.locator('[data-recipe-cat="breakfast"]').getAttribute("aria-pressed"), "true");
      await page.locator(".skip-to-content").focus();
      await page.keyboard.press("Enter");
      assert.equal(new URL(page.url()).hash, "#mainContent");
      await page.locator("[data-new-recipe]").click();
      const dialog = page.locator('#modalRoot [role="dialog"]');
      assert.equal(await dialog.count(), 1);
      assert.equal(await dialog.getAttribute("aria-labelledby"), "modalTitle");
      const first = dialog.locator("[data-close-modal]");
      await first.focus();
      await page.keyboard.press("Shift+Tab");
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("data-save-recipe") !== null), true);
      await page.keyboard.press("Escape");
      assert.equal(await dialog.count(), 0);
      assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute("data-new-recipe")), true);
      const widthMeasured = await page.evaluate(() => document.documentElement.scrollWidth);
      const overflowElements = widthMeasured > width + 2 ? await page.evaluate(() => [...document.querySelectorAll("body *")]
        .map(element => ({ element: element.tagName.toLowerCase(), class: String(element.className || "").slice(0, 90),
          left: Math.round(element.getBoundingClientRect().left), right: Math.round(element.getBoundingClientRect().right) }))
        .filter(item => item.right > innerWidth + 2 && item.left >= -2).slice(0, 25)) : [];
      assert.ok(widthMeasured <= width + 2, `Unexpected horizontal overflow: ${widthMeasured} > ${width}: ${JSON.stringify(overflowElements)}`);
      await page.evaluate(() => localStorage.setItem("primeqe-qa-sentinel", "preserve"));
      await page.goto(origin + "/recipes/%E0%A4%A", { waitUntil: "domcontentloaded" });
      await page.getByText("Page not found", { exact: true }).waitFor({ timeout: 15000 });
      await page.goto(origin + "/recipes", { waitUntil: "domcontentloaded" });
      assert.equal(await page.evaluate(() => localStorage.getItem("primeqe-qa-sentinel")), "preserve");
      await page.goto(origin + "/planner", { waitUntil:"domcontentloaded" });
      await page.getByText("1,700 kcal",{exact:true}).waitFor();
      assert.ok(await page.getByText(/not a personalized calorie limit/).count());
      assert.ok(await page.getByText("100 g · 23.5%",{exact:true}).count());
      assert.deepEqual(pageErrors, [], `Uncaught browser errors at ${width}/${scheme}`);
      console.log(`PASS ${width}px ${scheme}: focus, selected, dialog, malformed route, persisted data`);
      await context.close();
    }
  }
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

