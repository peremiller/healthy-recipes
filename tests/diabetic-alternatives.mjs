import assert from "node:assert/strict";
import { diabeticAlternativeFor, isDiabeticFriendlyRecipe } from "../lib/diabetic-alternatives.mjs";
import { containsCitrus } from "../lib/citrus-free.mjs";
import { mealDiningKeys } from "../lib/restaurant-menu-matches.mjs";
import { mealMapsUrl } from "../lib/nearby-dining.mjs";

const currentItem = { id: "dessert", name: "Dessert", cat: "snack", tags: ["healthy", "no-added-sugar"], cal: 50 };
const friendly = (id, cat = "snack") => ({ id, name: id, cat, tags: ["steady-blood-sugar"] });
assert.equal(isDiabeticFriendlyRecipe(currentItem), false, "calories and no-added-sugar must not imply suitability");
assert.equal(isDiabeticFriendlyRecipe(null), false);
assert.equal(isDiabeticFriendlyRecipe({ tags: "steady-blood-sugar" }), false);
assert.equal(isDiabeticFriendlyRecipe({ tags: [" Diabetes-Friendly "] }), true);
const options = {
  date: "2026-12-31", meal: "snack", currentItem,
  recipes: [currentItem, friendly("previous"), friendly("next"), friendly("same-day"), friendly("eligible"), friendly("wrong-type", "dinner"), { ...friendly("pancake"), name: "Oat Pancake" }],
  plan: { "2026-12-30": { snack: "previous" }, "2026-12-31": { snack: "dessert", breakfast: "same-day" }, "2027-01-01": { dinner: "next" } }
};
const original = structuredClone(options);
assert.equal(diabeticAlternativeFor(options)?.id, "eligible");
assert.deepEqual(options, original, "rendering suggestions must not mutate recipes or plans");
assert.equal(diabeticAlternativeFor({ ...options, currentItem: friendly("already-friendly") }), null);
assert.equal(diabeticAlternativeFor({ ...options, currentItem: null }), null);
assert.equal(diabeticAlternativeFor({ ...options, recipes: [friendly("wrong-type", "dinner")] }), null, "never substitute another meal type");
assert.equal(diabeticAlternativeFor({ ...options, recipes: [friendly("previous"), currentItem] }), null, "never fall back to an untagged or adjacent-day recipe");
assert.equal(diabeticAlternativeFor(options)?.id, diabeticAlternativeFor(options)?.id, "suggestions must stay stable across renders");

// Exercise the actual seeded app, both planner views, and its normal save handler.
const storage = new Map();
const appElement = { innerHTML: "" };
const handlers = new Map();
let mobile = false;
let diningRequests = 0;
let fixtureMealKeys = [];
globalThis.fetch = async (url, options) => {
  assert.equal(url, "/api/restaurants");
  assert.deepEqual(JSON.parse(options.body), { lat: 14.5343064, lng: 121.0505976, radius: 5000 });
  const request = ++diningRequests;
  return { ok: true, json: async () => ({
    places: [{ name: `Synthetic refreshed restaurant ${request}`, lat: 14.535, lng: 121.05, distanceKm: 0.1, openNow: true, menuItems: [{ name: "Synthetic menu option", mealKeys: fixtureMealKeys, sourceUrl: "https://example.com/menu" }] }],
    checkedAt: new Date().toISOString(), validUntil: new Date(Date.now() + 300000).toISOString(), source: "Official restaurant directories"
  }) };
};
const element = () => ({ classList: { add() {}, remove() {} }, style: {}, remove() {}, appendChild() {} });
const modal = { ...element(), innerHTML: "" };
globalThis.localStorage = { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value)), removeItem: (key) => storage.delete(key) };
globalThis.history = { pushState() {}, replaceState() {} };
globalThis.requestAnimationFrame = (callback) => callback();
globalThis.window = { location: { pathname: "/planner" }, matchMedia: () => ({ matches: mobile }), addEventListener() {}, scrollTo() {}, confirm: () => true };
globalThis.document = {
  title: "", addEventListener() {}, body: element(), createElement: element,
  querySelector: (selector) => selector === "#app" ? appElement : selector === "#modalRoot" ? modal : selector === "#toastRoot" ? element() : null,
  querySelectorAll: (selector) => {
    if (selector === "[data-dining-area]") return [{ value: "mckinley", addEventListener: (_event, callback) => handlers.set("dining-area", callback) }];
    const attribute = selector === "[data-use-meal-alternative]" ? "use-meal-alternative" : selector === "[data-planner-mode]" ? "planner-mode" : null;
    if (!attribute) return [];
    const key = attribute.replace(/-([a-z])/g, (_, character) => character.toUpperCase());
    return [...appElement.innerHTML.matchAll(new RegExp(`data-${attribute}="([^"]+)"`, "g"))].map((match) => ({
      dataset: { [key]: match[1] }, addEventListener: (_event, callback) => handlers.set(match[1], callback)
    }));
  }
};
await import("../app.js?test=diabetic-alternatives");
const readState = () => JSON.parse(storage.get("nourishplan.v2"));
const state = readState();
const beforePlan = structuredClone(state.plan);
const {isSeniorMealCandidate} = await import("../lib/senior-recipes.mjs");
assert.ok(Object.values(state.plan).flatMap(Object.values).every(id=>isSeniorMealCandidate(state.recipes.find(r=>r.id===id))));
assert.doesNotMatch(appElement.innerHTML, /data-alternative-kind="diabetes"/, "no reviewed senior recipes carry verified diabetes-specific tags");
assert.match(appElement.innerHTML, /No diabetic-friendly/);
handlers.get("day")();
assert.match(appElement.innerHTML, /day-timeline/);
assert.doesNotMatch(appElement.innerHTML, /data-alternative-kind="diabetes"/);
assert.deepEqual(readState().plan, beforePlan);
mobile = true;
await import("../app.js?test=diabetic-mobile");
assert.match(appElement.innerHTML, /day-timeline/);
console.log("Diabetic alternatives: unit rules pass; unreviewed alternatives excluded from senior planner in both views.");
