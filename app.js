"use strict";

import { containsCitrus, replaceCitrusInState } from "./lib/citrus-free.mjs";
import { haversineKm } from "./lib/geo.mjs";
import { recipeSeasoningProfile, SEASONING_GUIDANCE } from "./lib/recipe-seasonings.mjs";
import { HERB_SEASONINGS, HERB_GROUPS, HERB_PRICE_DATE, SODIUM_SOURCE, herbSeasoning, isOptionalHerb } from "./lib/herb-seasonings.mjs";
import { ingredientGuidance, ingredientVisual, brandExample, GROCERY_HEALTH_SOURCE } from "./lib/grocery-guidance.mjs";
import { EMPTY_LOCATION, STORE_AREAS, locationIsUsable, validPosition, locationFromPosition, LOCATION_TARGET_ACCURACY_METERS, LOCATION_MAX_AGE_MS } from "./lib/store-location.mjs";
import { fillRollingMealPlan, rollingMealDates, MEAL_TYPES } from "./lib/meal-plan.mjs";
import { fillRankedMealPlan, rankedPlanStats, planSlotSource, rankedPlanRevision, rankedAutoRefreshDates } from "./lib/ranked-meal-plan.mjs";
import { currentReviewedManifest, syncReviewedCatalog, REVIEWED_RELEASE_REVISION } from "./lib/reviewed-catalog-sync.mjs";
import { diabeticAlternativeFor, isDiabeticFriendlyRecipe } from "./lib/diabetic-alternatives.mjs";
import { PREFERENCE_RULES, preferenceAlternativeFor, hasMilkIngredient, hasArrozCaldo } from "./lib/preference-alternatives.mjs";
import { createNearbyDining } from "./lib/nearby-dining.mjs";
import { resolveRecipeVisual, recipeVisualSignature } from "./lib/recipe-photos.mjs";
import { createAutomaticDishImages, DISH_IMAGE_STATUS } from "./lib/automatic-dish-images.mjs";
import { createIncludedImageCloudQueue } from "./lib/included-image-cloud-queue.mjs";
import { INCLUDED_IMAGE_QUEUE_URL, INCLUDED_IMAGE_QUEUE_PUBLISHABLE_KEY } from "./lib/included-image-queue-config.mjs";
import { SENIOR_RECIPE_DEFINITIONS, SENIOR_PROTEIN_RECIPES, SENIOR_SALAD_RECIPES, SALMON_RECIPES, ALL_SENIOR_RECIPES, SENIOR_GUIDANCE, isCuratedSeniorRecipe, isSeniorMealCandidate, refluxConsiderations, migrateRecipeSeasoning } from "./lib/senior-recipes.mjs";
import { rankSalads, saladAssessment } from "./lib/salad-ranking.mjs";
import { MEAL_RANKING_SOURCES, MEAL_RANK_GROUPS, MEAL_RANK_FILTERS, mealRankAssessment, rankAllMeals, filterMealRanks } from "./lib/meal-ranking.mjs";
import { birthdaySettings, birthdayMenu, birthdayRestaurants } from "./lib/birthday-plan.mjs";
import { newYearSettings, newYearMenu, GROCERY_GROUPS, BIRTHDAY_GROCERY_GROUPS, NEW_YEAR_RESTAURANTS, rankNewYearRecipes } from "./lib/new-year-plan.mjs";
import { PRICE_DATE, PRICE_SOURCES, priceRecipe, recipePriceBreakdown, priceIngredient, newYearBudget, restaurantEstimate } from "./lib/new-year-prices.mjs";
import { OCCASIONS, occasionTagsFor, refreshOccasionTags, occasionLabel } from "./lib/festive-occasions.mjs";
import { preliminaryRecipeAssessment,suggestedCelebrationTags,isSaladLike } from "./lib/recipe-intake.mjs";
import { NUTRITION_REFERENCE, REFERENCE_NOTE } from "./lib/nutrition-reference.mjs";
import { IMPORTED_RECIPE_DEFINITIONS } from "./lib/imported-recipes.mjs";
import { createCloudSync } from "./lib/cloud-sync.mjs";
import { decodeRouteSegment } from "./lib/route-segments.mjs";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./lib/cloud-config.mjs";
import {
  CALENDAR_MEAL_DEFINITIONS,
  GOOGLE_CALENDAR_SOURCE,
  calendarMealNamesForDate
} from "./lib/calendar-meals.mjs";

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const nearbyDining = createNearbyDining({ onChange: () => render() });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = (value) => String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
}[char]));
const pad = (value) => String(value).padStart(2, "0");
const round1 = (value) => Math.round(value * 10) / 10;
const slugify = (value) => String(value || "")
  .toLowerCase()
  .normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-|-$/g, "");
const pesoFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0
});
const fmtPeso = (value) => pesoFormatter.format(Math.max(0, Math.round(Number(value) || 0)));

const INGREDIENT_COST_RULES = [
  { terms: ["salmon"], price: 150 },
  { terms: ["shrimp", "prawn"], price: 110 },
  { terms: ["beef"], price: 95 },
  { terms: ["tuna"], price: 85 },
  { terms: ["pork"], price: 75 },
  { terms: ["chicken", "turkey"], price: 60 },
  { terms: ["sardine", "bangus", "tilapia", "fish"], price: 55 },
  { terms: ["parmesan", "cheese"], price: 48 },
  { terms: ["avocado"], price: 45 },
  { terms: ["greek yogurt", "yogurt"], price: 38 },
  { terms: ["almond", "walnut", "cashew", "chia", "peanut"], price: 35 },
  { terms: ["tofu", "tokwa", "tempeh"], price: 28 },
  { terms: ["pasta", "spaghetti", "noodle", "bihon", "sotanghon"], price: 25 },
  { terms: ["oat", "barley", "adlai", "quinoa"], price: 22 },
  { terms: ["potato", "kamote", "sweet potato"], price: 22 },
  { terms: ["milk", "coconut milk"], price: 20 },
  { terms: ["rice", "bread", "tortilla"], price: 18 },
  { terms: ["pineapple", "mango", "apple", "banana", "berry", "papaya", "pear"], price: 18 },
  { terms: ["egg"], price: 12 },
  { terms: ["oil"], price: 10 },
  { terms: ["sauce", "vinegar", "broth", "juice"], price: 8 },
  { terms: ["garlic", "onion", "ginger", "pepper", "salt", "cinnamon", "powder"], price: 4 }
];

function ingredientCostEstimate(ingredient) {
  const name = String(ingredient?.name || "").toLowerCase();
  const unit = normUnit(ingredient?.unit);
  const quantity = Math.max(0, Number(ingredient?.qty) || 0);
  const rule = INGREDIENT_COST_RULES.find((candidate) => candidate.terms.some((term) => name.includes(term)));
  const referencePrice = rule?.price || 14;
  const factor = unit === "g"
    ? quantity / 100
    : unit === "kg"
      ? quantity * 10
      : unit === "tbsp"
        ? quantity / 6
        : unit === "tsp"
          ? quantity / 18
          : unit === "clove"
            ? quantity / 3
            : quantity;
  return referencePrice * Math.max(0.12, Math.min(3, factor || 0.12));
}

function mealCostPeso(item) {
  if (!item) return 0;
  if (isCuratedSeniorRecipe(item)) { const estimate=priceRecipe(item); if (estimate!==null) return Math.round(estimate); }
  const ingredientTotal = (item.ingredients || []).reduce((total, ingredient) => total + ingredientCostEstimate(ingredient), 0);
  return Math.max(35, Math.round((ingredientTotal + 8) / 5) * 5);
}

const isoOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const todayISO = () => isoOf(new Date());
const dateFromISO = (iso) => new Date(`${iso}T00:00:00`);
const fmtDate = (iso) => dateFromISO(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const fmtDow = (iso) => dateFromISO(iso).toLocaleDateString(undefined, { weekday: "short" });
const fmtLong = (iso) => dateFromISO(iso).toLocaleDateString(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric"
});
const fmtDateWithYear = (date = new Date()) => date.toLocaleDateString(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric"
});

function mondayOf(date) {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  value.setDate(value.getDate() - ((value.getDay() + 6) % 7));
  return value;
}

function weekDates(offset = 0) {
  const monday = mondayOf(new Date());
  monday.setDate(monday.getDate() + offset * 7);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(date.getDate() + index);
    return isoOf(date);
  });
}

function toast(message) {
  const element = document.createElement("div");
  element.className = "toast";
  element.textContent = message;
  $("#toastRoot").appendChild(element);
  requestAnimationFrame(() => element.classList.add("visible"));
  setTimeout(() => {
    element.classList.remove("visible");
    setTimeout(() => element.remove(), 220);
  }, 2400);
}

const UNIT_ALIAS = {
  cups: "cup",
  tbsps: "tbsp",
  tablespoon: "tbsp",
  tablespoons: "tbsp",
  teaspoon: "tsp",
  teaspoons: "tsp",
  tsps: "tsp",
  grams: "g",
  gram: "g",
  kilogram: "kg",
  pieces: "pc",
  piece: "pc",
  pcs: "pc",
  cans: "can",
  cloves: "clove",
  slices: "slice",
  heads: "head",
  bunches: "bunch",
  scoops: "scoop",
  liters: "l",
  liter: "l"
};
const KNOWN_UNITS = [
  "g", "kg", "ml", "l", "cup", "tbsp", "tsp", "oz", "lb", "pc", "can",
  "clove", "slice", "bunch", "head", "scoop", ...Object.keys(UNIT_ALIAS)
];
const normUnit = (unit) => {
  const normalized = String(unit || "").trim().toLowerCase();
  return UNIT_ALIAS[normalized] || normalized;
};
const normName = (name) => String(name || "").trim().toLowerCase().replace(/s$/, "");
const keyOf = (name, unit) => `${normName(name)}|${normUnit(unit)}`;

function allRecipeIngredients(recipes) {
  const catalog = new Map();
  (Array.isArray(recipes) ? recipes : []).forEach((recipeItem) => {
    const seenInRecipe = new Set();
    (Array.isArray(recipeItem.ingredients) ? recipeItem.ingredients : []).forEach((ingredient) => {
      const name = String(ingredient.name || "").trim();
      if (!name) return;
      const unit = normUnit(ingredient.unit);
      const key = keyOf(name, unit);
      if (!catalog.has(key)) {
        catalog.set(key, { key, name, unit, totalQty: 0, recipeCount: 0 });
      }
      const entry = catalog.get(key);
      entry.totalQty = round1(entry.totalQty + (Number(ingredient.qty) || 0));
      if (!seenInRecipe.has(key)) {
        entry.recipeCount += 1;
        seenInRecipe.add(key);
      }
    });
  });
  return [...catalog.values()].sort((a, b) => a.name.localeCompare(b.name) || a.unit.localeCompare(b.unit));
}

function mergeRecipeIngredientsIntoInventory(recipes, inventory) {
  const merged = Array.isArray(inventory) ? inventory : [];
  const existingKeys = new Set(merged.map((item) => keyOf(item.name, item.unit)));
  allRecipeIngredients(recipes).forEach((ingredient) => {
    if (existingKeys.has(ingredient.key)) return;
    merged.push({ id: uid(), name: ingredient.name, qty: 0, unit: ingredient.unit });
    existingKeys.add(ingredient.key);
  });
  return merged;
}

function parseIngLine(line) {
  const text = line.trim();
  if (!text) return null;
  const match = text.match(/^(\d+(?:\.\d+)?|\d+\/\d+)\s+(.+)$/);
  if (!match) return { qty: 1, unit: "", name: text };
  const qty = match[1].includes("/")
    ? match[1].split("/").map(Number).reduce((a, b) => a / b)
    : Number(match[1]);
  const rest = match[2].trim();
  const firstSpace = rest.indexOf(" ");
  if (firstSpace > 0) {
    const first = rest.slice(0, firstSpace).toLowerCase();
    if (KNOWN_UNITS.includes(first)) {
      return { qty, unit: normUnit(first), name: rest.slice(firstSpace + 1).trim() };
    }
  }
  return { qty, unit: "", name: rest };
}

const ingToLine = (ingredient) => `${ingredient.qty} ${ingredient.unit ? `${ingredient.unit} ` : ""}${ingredient.name}`.trim();

const MEALS = MEAL_TYPES;
const MEAL_LABEL = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snack"
};
const MEAL_ICON = {
  breakfast: "ph-sun-horizon",
  lunch: "ph-sun",
  dinner: "ph-moon-stars",
  snack: "ph-leaf"
};
const MEAL_VISUAL = {
  breakfast: { color: "#f2b84b", glow: "rgba(242, 184, 75, 0.35)" },
  lunch: { color: "#63c38b", glow: "rgba(99, 195, 139, 0.35)" },
  dinner: { color: "#91a5df", glow: "rgba(145, 165, 223, 0.35)" },
  snack: { color: "#e27d62", glow: "rgba(226, 125, 98, 0.35)" }
};
const CONTENT_VERSION = 25;

const PHOTOS = {
  oats: "https://images.unsplash.com/photo-1494390248081-4e521a5940db?auto=format&fit=crop&w=720&q=82",
  eggs: "https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=720&q=82",
  yogurt: "https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=720&q=82",
  salad: "https://images.unsplash.com/photo-1543362906-acfc16c67564?auto=format&fit=crop&w=720&q=82",
  wrap: "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=720&q=82",
  soup: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=720&q=82",
  salmon: "https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=720&q=82",
  tofu: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=720&q=82",
  chili: "https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=720&q=82",
  pesto: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=720&q=82",
  hummus: "https://images.unsplash.com/photo-1577805947697-89e18249d767?auto=format&fit=crop&w=720&q=82",
  apple: "https://images.unsplash.com/photo-1568702846914-96b305d2aaeb?auto=format&fit=crop&w=720&q=82",
  carbonara: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=720&q=82",
  pancakes: "https://images.unsplash.com/photo-1528207776546-365bb710ee93?auto=format&fit=crop&w=720&q=82",
  coconut: "https://images.unsplash.com/photo-1580984969071-a8da5656c2fb?auto=format&fit=crop&w=720&q=82",
  pancit: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=720&q=82",
  riceCake: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=720&q=82",
  adobo: "https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=720&q=82",
  oatmeal: "https://images.unsplash.com/photo-1497888329096-51c27beff665?auto=format&fit=crop&w=720&q=82",
  omelet: "https://images.unsplash.com/photo-1651442768184-a524a605c379?auto=format&fit=crop&w=720&q=82",
  filipinoSoup: "https://images.unsplash.com/photo-1534596382981-1974b10d4e1a?auto=format&fit=crop&w=720&q=82",
  proteinShake: "https://images.unsplash.com/photo-1775199603318-7f8a9a63b40d?auto=format&fit=crop&w=720&q=82",
  fishSalad: "https://images.unsplash.com/photo-1716816211582-ef70b1cd2e70?auto=format&fit=crop&w=720&q=82",
  salmonSweetPotato: "https://images.unsplash.com/photo-1602536959221-ebfb88533b4b?auto=format&fit=crop&w=720&q=82",
  chickenRice: "https://images.unsplash.com/photo-1670164747019-3b4d77128a71?auto=format&fit=crop&w=720&q=82",
  chiaPudding: "https://images.unsplash.com/photo-1651256785577-575d099f7223?auto=format&fit=crop&w=720&q=82",
  chickenSalad: "https://images.unsplash.com/photo-1781332149415-f420708ab98f?auto=format&fit=crop&w=720&q=82",
  salmonAvocado: "https://images.unsplash.com/photo-1777895816168-f9b6563826e5?auto=format&fit=crop&w=720&q=82",
  chickenVegetables: "https://images.unsplash.com/photo-1784902540665-f6ab6dfef921?auto=format&fit=crop&w=720&q=82",
  grilledChickenSalad: "https://images.unsplash.com/photo-1781332144017-776ef66c3ab9?auto=format&fit=crop&w=720&q=82",
  roastChickenSweetPotato: "https://images.unsplash.com/photo-1597377779407-51e50715cc7d?auto=format&fit=crop&w=720&q=82",
  herbChickenBowl: "https://images.unsplash.com/photo-1785961259195-8e3eb12a8807?auto=format&fit=crop&w=720&q=82",
  misoSalmonBowl: "https://images.unsplash.com/photo-1670944316338-40c256cb144e?auto=format&fit=crop&w=720&q=82",
  falafelEggBowl: "https://images.unsplash.com/photo-1680405531955-8b4981bb1b0c?auto=format&fit=crop&w=720&q=82",
  tea: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=720&q=82",
  pasta: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=720&q=82",
  cake: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=720&q=82",
  dessert: "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=720&q=82",
  fruit: "https://images.unsplash.com/photo-1490474418585-ba9bad8fd0ea?auto=format&fit=crop&w=720&q=82",
  rice: "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=720&q=82",
  drink: "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=720&q=82",
  greenJuice: "https://images.unsplash.com/photo-1563822249044-754f4a05c44c?auto=format&fit=crop&w=720&q=82",
  beetJuice: "https://images.unsplash.com/photo-1654160240092-4c68f4d62fda?auto=format&fit=crop&w=720&q=82",
  applePearJuice: "https://images.unsplash.com/photo-1544145945-f90425340c7e?auto=format&fit=crop&w=720&q=82",
  pineappleJuice: "https://images.unsplash.com/photo-1541085681957-a433bdafd5b9?auto=format&fit=crop&w=720&q=82",
  watermelonJuice: "https://images.unsplash.com/photo-1752245818743-0fa72ba80c57?auto=format&fit=crop&w=720&q=82",
  turmericJuice: "https://images.unsplash.com/photo-1631029098074-be99eb2b425c?auto=format&fit=crop&w=720&q=82",
  fish: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?auto=format&fit=crop&w=720&q=82",
  bangusSisig: "/assets/bangus-sisig.webp"
};
const IMAGE_BY_RECIPE = {
  "Overnight Oats with Berries": PHOTOS.oatmeal,
  "Veggie Egg Scramble": PHOTOS.omelet,
  "Greek Yogurt Parfait": PHOTOS.yogurt,
  "Quinoa Chickpea Salad": PHOTOS.salad,
  "Grilled Chicken Wrap": PHOTOS.wrap,
  "Hearty Lentil Soup": PHOTOS.soup,
  "Baked Salmon & Roasted Veggies": PHOTOS.salmon,
  "Tofu Stir-Fry with Brown Rice": PHOTOS.tofu,
  "Turkey & Bean Chili": PHOTOS.chili,
  "Zucchini Noodles with Pesto": PHOTOS.pesto,
  "Hummus & Veggie Sticks": PHOTOS.hummus,
  "Apple with Peanut Butter": PHOTOS.apple,
  "Healthy Carbonara": PHOTOS.carbonara,
  "Healthy Hot Pancakes": PHOTOS.pancakes,
  "Healthy Buko Coconut Bowl": PHOTOS.coconut,
  "Healthy Pancit Bihon": PHOTOS.pancit,
  "Healthy Rice Cake": PHOTOS.riceCake,
  "Healthy Chicken Adobo": PHOTOS.adobo,
  "Savory Oatmeal with Tofu & Pechay": PHOTOS.oatmeal,
  "Cherry Chia Yogurt Oats": PHOTOS.yogurt,
  "Malunggay Egg-White Omelet & Kamote": PHOTOS.omelet,
  "Monggo Malunggay Bowl": PHOTOS.filipinoSoup,
  "Tofu Pinakbet with Adlai": PHOTOS.tofu,
  "Lean Chicken Tinola Bowl": PHOTOS.filipinoSoup,
  "Ginger Salmon with Okra & Barley": PHOTOS.salmonSweetPotato,
  "Tokwa Mushroom Sisig Lettuce Cups": PHOTOS.tofu,
  "Vegetable Kare-Kare with Brown Rice": PHOTOS.chili,
  "Apple Oat-Bran Yogurt Cup": PHOTOS.yogurt,
  "Green Papaya Cucumber Salad": PHOTOS.salad,
  "Soy Cacao Chia Pudding": PHOTOS.chiaPudding,
  "Garlic-Herb Grilled Chicken Bowl": PHOTOS.herbChickenBowl,
  "Miso Glazed Salmon Fillet": PHOTOS.misoSalmonBowl,
  "Mediterranean Falafel & Egg Bowl": PHOTOS.falafelEggBowl,
  "Bangus Sisig": PHOTOS.bangusSisig,
  "Green Apple Cucumber Juice": PHOTOS.greenJuice,
  "Beet Carrot Apple Juice": PHOTOS.beetJuice,
  "Apple Pear Ginger Juice": PHOTOS.applePearJuice,
  "Pineapple Cucumber Mint Juice": PHOTOS.pineappleJuice,
  "Watermelon Cucumber Mint Juice": PHOTOS.watermelonJuice,
  "Carrot Turmeric Ginger Juice": PHOTOS.turmericJuice
};

const CALENDAR_PHOTO_BY_RECIPE = {
  "Breakfast (V-Taper Foundation)": PHOTOS.omelet,
  "Lunch (V-Taper Foundation)": PHOTOS.roastChickenSweetPotato,
  "Pre-Workout Snack (V-Taper Foundation)": PHOTOS.proteinShake,
  "Dinner (V-Taper Foundation)": PHOTOS.fishSalad,
  "Evening Snack (Sleep-Support)": PHOTOS.yogurt,
  "Breakfast (Recovery & Refine)": PHOTOS.omelet,
  "Lunch (Recovery & Refine)": PHOTOS.chickenSalad,
  "Mid-Afternoon Snack (Recovery & Refine)": PHOTOS.proteinShake,
  "Dinner (Sleep-Support Meal)": PHOTOS.salmonSweetPotato,
  "Evening Snack (Recovery & Refine)": PHOTOS.yogurt,
  "Breakfast: V-Taper Recovery Day": PHOTOS.omelet,
  "Lunch: V-Taper Recovery Day": PHOTOS.grilledChickenSalad,
  "Mid-Afternoon Snack: V-Taper Recovery Day": PHOTOS.proteinShake,
  "Dinner: Deep Sleep Support Meal": PHOTOS.salmon,
  "Evening Snack: V-Taper Recovery Day": PHOTOS.yogurt,
  "Breakfast: V-Taper Foundation Day": PHOTOS.omelet,
  "Breakfast (T-Boost)": PHOTOS.salmonAvocado,
  "Lunch: V-Taper Foundation Day": PHOTOS.chickenRice,
  "Lunch (T-Boost)": PHOTOS.chickenVegetables,
  "Pre-Workout Snack (T-Boost)": PHOTOS.apple,
  "Pre-Workout Snack: V-Taper Foundation Day": PHOTOS.proteinShake,
  "Dinner (T-Boost)": PHOTOS.salmonSweetPotato,
  "Dinner: V-Taper Foundation Day": PHOTOS.fishSalad,
  "Evening Snack: Sleep-Support": PHOTOS.yogurt,
  "Meal 1: The Breaking (Ghost Protocol)": PHOTOS.salmonAvocado,
  "Meal 2: The Monolith (Ghost Protocol)": PHOTOS.salmon,
  "Meal 3: The Restoration (Ghost Protocol)": PHOTOS.chickenSalad,
  "Breakfast: Accelerated 11% Cut": PHOTOS.omelet,
  "Lunch: Accelerated 11% Cut": PHOTOS.chickenVegetables,
  "Pre-Workout Snack: Accelerated 11% Cut": PHOTOS.proteinShake,
  "Dinner: Accelerated 11% Cut": PHOTOS.fishSalad,
  "Evening Snack: Accelerated 11% Cut": PHOTOS.yogurt
};

const MANAGED_PHOTO_URLS = new Set(Object.values(PHOTOS));
const MANAGED_RECIPE_NAMES = new Set([
  ...Object.keys(IMAGE_BY_RECIPE),
  ...CALENDAR_MEAL_DEFINITIONS.map((definition) => definition.name),
  ...IMPORTED_RECIPE_DEFINITIONS.map((definition) => definition.name),
  ...ALL_SENIOR_RECIPES.map((definition) => definition.name)
]);

function recipeNameKey(name) {
  return String(name || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function recipeIngredientSignature(item) {
  const ingredients = (Array.isArray(item.ingredients) ? item.ingredients : [])
    .map((ingredient) => `${recipeNameKey(ingredient.name)}:${normUnit(ingredient.unit)}:${round1(Number(ingredient.qty) || 0)}`)
    .sort();
  return ingredients.length ? `${item.cat || "dinner"}|${ingredients.join("|")}` : "";
}

function dedupeRecipes(recipes) {
  const unique = [];
  const byName = new Map();
  const calendarByIngredients = new Map();
  const redirects = new Map();

  (Array.isArray(recipes) ? recipes : []).forEach((item) => {
    if (!item || !item.id || !String(item.name || "").trim()) return;
    const nameKey = recipeNameKey(item.name);
    const signature = item.source === "Google Calendar" ? recipeIngredientSignature(item) : "";
    const duplicate = byName.get(nameKey) || (signature ? calendarByIngredients.get(signature) : null);
    if (!duplicate) {
      item.aliases = [...new Set((item.aliases || []).filter(Boolean))];
      item.sourceNotes = [...new Set([...(item.sourceNotes || []), item.sourceNote].filter(Boolean))];
      unique.push(item);
      byName.set(nameKey, item);
      if (signature) calendarByIngredients.set(signature, item);
      return;
    }

    redirects.set(item.id, duplicate.id);
    duplicate.aliases = [...new Set([...(duplicate.aliases || []), item.name, ...(item.aliases || [])].filter(Boolean))];
    duplicate.sourceNotes = [...new Set([
      ...(duplicate.sourceNotes || []),
      duplicate.sourceNote,
      ...(item.sourceNotes || []),
      item.sourceNote
    ].filter(Boolean))];
    duplicate.tags = [...new Set([...(duplicate.tags || []), ...(item.tags || [])])];
  });

  return { recipes: unique, redirects };
}

function recipeVisualMarkup(item, className = "", { mini = false } = {}) {
  const visual = resolveRecipeVisual(item);
  const generated=automaticDishImages.state(item);
  if (!visual.src && generated?.status === "ready") return `<span class="recipe-visual ${className} ${mini?"mini":""}" role="img" aria-label="${esc((generated.source==="manual"?"User-provided finished-dish image: ":"AI-generated finished-dish preview: ")+item.name)}" data-recipe-visual="${esc(item.name)}" data-visual-kind="${generated.source==="manual"?"attached-preview":"generated-preview"}"><img src="${esc(generated.image)}" alt="" loading="lazy"/><small class="visual-caption">${generated.source==="manual"?"Attached dish image":generated.source==="included"?"Included ChatGPT image":"AI dish preview"}</small></span>`;
  const label = `${visual.label}: ${item?.name || "Recipe"}`;
  const attributes = `class="recipe-visual ${className} ${mini ? "mini" : ""}" role="img" aria-label="${esc(label)}" title="${esc(label)}" data-recipe-visual="${esc(item?.name || "")}" data-visual-kind="${visual.kind}"`;
  if (!visual.src && item?.intakeDraft) {
    const foods=item.ingredients.map(i=>({name:i.name,visual:ingredientVisual(i.name)})).filter(i=>i.visual).filter((i,index,all)=>all.findIndex(x=>x.visual.path===i.visual.path&&x.visual.x===i.visual.x&&x.visual.y===i.visual.y)===index).slice(0,4);
    if(foods.length)return `<span ${attributes.replace('data-visual-kind="unavailable"','data-visual-kind="ingredient-board"').replace(esc(label),esc('Illustrated ingredients, not finished dish: '+foods.map(i=>i.name).join(', ')))}><span class="intake-image-board">${foods.map(({name,visual:v})=>`<span class="intake-image-cell" aria-hidden="true" title="${esc(name)}" style="background-image:url('${v.path}');background-size:400% ${v.rows*100}%;background-position:${v.x}% ${v.y}%"></span>`).join("")}</span><small class="visual-caption">Ingredients · not dish photo</small></span>`;
  }
  if (!visual.src) return `<span ${attributes}>${icon("ph-image")}<small class="visual-caption">Image needs review</small></span>`;
  // The SVG is a viewport over generated raster imagery, preserving each cell's
  // aspect ratio. It never draws food or substitutes a different recipe's cell.
  const picture = visual.kind === "illustration"
    ? `<svg viewBox="${visual.column} ${visual.row} 1 1" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><image href="${esc(visual.src)}" width="${visual.columns}" height="${visual.rows}" /></svg>`
    : `<img src="${esc(visual.src)}" alt="" loading="lazy" />`;
  return `<span ${attributes}>${picture}<small class="visual-caption">${visual.kind === "illustration" ? "Illustration" : "Your photo"}</small></span>`;
}

function recipe(name, cat, cal, time, tags, image, ingredients, steps) {
  return {
    id: uid(),
    name,
    cat,
    cal,
    time,
    tags,
    image,
    visualMode: "auto",
    ingredients: ingredients.map(([qty, unit, ingredientName]) => ({ qty, unit, name: ingredientName })),
    steps
  };
}

function calendarMealRecipes() {
  return CALENDAR_MEAL_DEFINITIONS.map((definition) => ({
    ...recipe(
      definition.name,
      definition.cat,
      definition.cal,
      definition.time,
      [...definition.tags, "estimated-calories"],
      PHOTOS[definition.imageKey] || PHOTOS.salad,
      definition.ingredients,
      definition.steps
    ),
    source: "Google Calendar",
    sourceCalendar: GOOGLE_CALENDAR_SOURCE,
    sourceNote: definition.calendarNote
  }));
}

function importedRecipes(definitions = IMPORTED_RECIPE_DEFINITIONS) {
  return definitions.map((definition) => ({
    ...recipe(
      definition.name,
      definition.cat,
      definition.cal,
      definition.time,
      definition.tags,
      PHOTOS[definition.imageKey] || PHOTOS.salad,
      definition.ingredients,
      definition.steps
    ),
    source: definition.source,
    sourceUrl: definition.sourceUrl,
    sourceNote: definition.sourceNote,
    aliases: [...new Set(definition.aliases || [])]
  }));
}

function newHealthyRecipes() {
  return [
    recipe("Healthy Carbonara", "dinner", 450, 25, ["whole-grain", "vegetarian", "no-cream", "high-fiber"], PHOTOS.carbonara,
      [[60, "g", "whole-wheat spaghetti"], [1, "", "egg"], [0.25, "cup", "plain Greek yogurt"], [1, "cup", "button mushrooms"], [1, "cup", "baby spinach"], [0.25, "cup", "green peas"], [2, "tbsp", "grated parmesan"], [1, "tsp", "olive oil"], [1, "clove", "garlic"], [0.25, "tsp", "black pepper"]],
      ["Cook the whole-wheat spaghetti until al dente. Reserve half a cup of pasta water, then drain.", "Whisk the egg, Greek yogurt, parmesan and black pepper until smooth. Use a pasteurized egg when available.", "Heat olive oil in a pan. Sauté garlic and mushrooms for four to five minutes, then add peas and spinach until wilted.", "Add the drained spaghetti, toss, then remove the pan from the heat.", "Whisk two tablespoons of hot pasta water into the egg mixture. Pour it over the pasta while tossing continuously.", "Return to very low heat and toss for one to two minutes until the sauce is steaming and coats the pasta. Do not boil; add pasta water as needed."]),
    recipe("Healthy Hot Pancakes", "breakfast", 320, 20, ["whole-grain", "high-fiber", "no-refined-sugar", "quick"], PHOTOS.pancakes,
      [[0.5, "cup", "rolled oats"], [0.5, "pc", "ripe banana"], [1, "", "egg"], [0.25, "cup", "low-fat milk"], [0.5, "tsp", "baking powder"], [0.25, "tsp", "cinnamon"], [1, "tsp", "olive oil"], [0.25, "cup", "mixed berries"]],
      ["Blend the rolled oats into a fine flour.", "Mash the banana, then whisk it with the egg and low-fat milk.", "Stir in the oat flour, baking powder and cinnamon. Rest the batter for five minutes.", "Lightly coat a nonstick pan with olive oil and heat it over medium-low heat.", "Cook small pancakes for two to three minutes per side until golden and cooked through.", "Serve hot with mixed berries instead of syrup."]),
    recipe("Healthy Buko Coconut Bowl", "snack", 260, 10, ["no-added-sugar", "high-fiber", "refreshing", "vegetarian"], PHOTOS.coconut,
      [[0.5, "cup", "fresh buko meat"], [0.5, "cup", "unsweetened coconut water"], [0.5, "cup", "plain Greek yogurt"], [1, "tbsp", "chia seeds"], [0.25, "cup", "diced pineapple"], [0.25, "cup", "ice"]],
      ["Chill the buko meat, coconut water and Greek yogurt before assembling.", "Slice the fresh buko meat into thin strips.", "Stir the Greek yogurt, coconut water and chia seeds together until creamy.", "Fold in the buko strips and diced pineapple.", "Serve immediately over ice, or chill for 10 minutes to let the chia seeds thicken the bowl."]),
    recipe("Healthy Pancit Bihon", "lunch", 410, 30, ["high-protein", "veggie-packed", "lower-sodium", "Filipino"], PHOTOS.pancit,
      [[60, "g", "bihon noodles"], [80, "g", "skinless chicken breast"], [1, "cup", "cabbage"], [0.5, "cup", "carrot"], [0.5, "cup", "bell pepper"], [0.5, "cup", "snap peas"], [1, "tsp", "olive oil"], [1, "clove", "garlic"], [1, "tbsp", "low-sodium soy sauce"], [1, "cup", "unsalted chicken broth"], [1, "tbsp", "rice vinegar"]],
      ["Soak the bihon noodles according to package directions, then drain.", "Slice the chicken and vegetables thinly so they cook quickly and evenly.", "Heat olive oil in a wide pan. Sauté garlic and chicken until the chicken is fully cooked.", "Add cabbage, carrot, bell pepper and snap peas. Stir-fry for three to four minutes so the vegetables stay crisp.", "Pour in the unsalted broth and low-sodium soy sauce, then add the noodles.", "Toss until the noodles absorb the liquid. Finish with rice vinegar and serve hot."]),
    recipe("Healthy Rice Cake", "snack", 290, 40, ["Filipino", "gluten-free", "no-refined-sugar", "baked"], PHOTOS.riceCake,
      [[1, "cup", "brown rice flour"], [1, "tsp", "baking powder"], [1, "", "egg"], [0.75, "cup", "unsweetened light coconut milk"], [1, "tbsp", "honey"], [1, "tsp", "coconut oil"], [0.25, "cup", "fresh buko meat"], [0.25, "tsp", "cinnamon"]],
      ["Heat the oven to 180°C and lightly grease a small baking dish or four muffin cups with coconut oil.", "Whisk the brown rice flour, baking powder and cinnamon together in a bowl.", "In a separate bowl, whisk the egg, light coconut milk and honey until smooth.", "Fold the wet mixture into the dry ingredients just until combined, then stir in the sliced fresh buko meat.", "Pour into the prepared dish and bake for 24 to 28 minutes, until the center is set and the top is lightly golden.", "Cool for 10 minutes before slicing. Serve warm without additional syrup."]),
    recipe("Healthy Chicken Adobo", "dinner", 440, 40, ["Filipino", "high-protein", "lower-sodium", "no-added-sugar"], PHOTOS.adobo,
      [[150, "g", "skinless chicken breast"], [2, "tbsp", "low-sodium soy sauce"], [2, "tbsp", "cane vinegar"], [0.5, "cup", "water"], [2, "clove", "garlic"], [1, "pc", "bay leaf"], [0.25, "tsp", "black pepper"], [1, "tsp", "olive oil"], [1, "cup", "green beans"], [0.5, "cup", "brown rice"]],
      ["Marinate the chicken in low-sodium soy sauce, cane vinegar, garlic and black pepper for 10 minutes.", "Heat the olive oil in a pan over medium heat and brown the chicken on both sides.", "Pour in the marinade and water, then add the bay leaf.", "Cover and simmer for 12 to 15 minutes, until the chicken reaches 74°C in the thickest part.", "Add the green beans for the final four to five minutes, then uncover and reduce the sauce until lightly thickened.", "Discard the bay leaf and serve the adobo with cooked brown rice."])
  ];
}

const FOUR_GOAL_TAGS = Object.freeze([
  "steady-blood-sugar",
  "heart-healthy",
  "liver-friendly",
  "cholesterol-conscious",
  "uric-acid-conscious",
  "no-added-sugar",
  "estimated-calories"
]);

function healthGoalRecipes() {
  return [
    recipe("Savory Oatmeal with Tofu & Pechay", "breakfast", 300, 20, [...FOUR_GOAL_TAGS, "high-fiber", "plant-protein", "lower-sodium"], PHOTOS.oats,
      [[0.5, "cup", "rolled oats"], [100, "g", "firm tofu"], [1, "cup", "pechay"], [0.5, "cup", "tomato"], [1, "tsp", "olive oil"], [1, "clove", "garlic"], [1, "tsp", "low-sodium soy sauce"], [0.25, "tsp", "turmeric"], [0.25, "tsp", "black pepper"]],
      ["Cook the oats with one cup of water over medium-low heat until creamy, about five minutes.", "Pat the tofu dry, crumble it, and brown it in half of the olive oil for four to five minutes.", "Add the remaining oil, garlic, tomato and turmeric. Cook until the tomato softens.", "Fold in the pechay and low-sodium soy sauce, cooking just until the leaves wilt.", "Spoon the tofu and vegetables over the oats and finish with black pepper. Do not add sugar or salty toppings."]),
    recipe("Cherry Chia Yogurt Oats", "breakfast", 350, 8, [...FOUR_GOAL_TAGS, "high-fiber", "low-fat-dairy", "make-ahead"], PHOTOS.yogurt,
      [[0.33, "cup", "rolled oats"], [0.75, "cup", "plain low-fat Greek yogurt"], [0.5, "cup", "unsweetened tart cherries"], [1, "tbsp", "chia seeds"], [1, "tbsp", "ground flaxseed"], [0.25, "tsp", "cinnamon"], [0.25, "cup", "water"]],
      ["Stir the rolled oats, chia seeds, ground flaxseed and cinnamon together in a jar.", "Add the Greek yogurt and water, then mix until evenly combined.", "Fold in half of the unsweetened cherries.", "Cover and refrigerate for at least four hours or overnight.", "Top with the remaining cherries and serve without honey, syrup or sweetened granola."]),
    recipe("Malunggay Egg-White Omelet & Kamote", "breakfast", 290, 20, [...FOUR_GOAL_TAGS, "lean-protein", "vegetable-rich", "gluten-free"], PHOTOS.eggs,
      [[3, "", "egg white"], [1, "", "egg"], [1, "cup", "malunggay leaves"], [0.5, "cup", "tomato"], [0.25, "cup", "onion"], [1, "tsp", "olive oil"], [0.5, "cup", "roasted sweet potato"], [0.25, "tsp", "black pepper"]],
      ["Whisk the egg whites and whole egg with black pepper.", "Heat half of the olive oil in a nonstick pan and sauté the onion and tomato for three minutes.", "Add the malunggay leaves and cook until just wilted.", "Pour in the egg mixture and cook over low heat until set, folding once.", "Serve with the measured roasted sweet potato; skip ketchup and sweet sauces."]),
    recipe("Monggo Malunggay Bowl", "lunch", 350, 35, [...FOUR_GOAL_TAGS, "high-fiber", "plant-protein", "Filipino"], PHOTOS.soup,
      [[0.75, "cup", "cooked mung beans"], [1, "cup", "malunggay leaves"], [0.5, "cup", "squash"], [0.5, "cup", "tomato"], [0.25, "cup", "onion"], [1, "clove", "garlic"], [1, "cup", "unsalted vegetable broth"], [1, "tsp", "olive oil"], [0.33, "cup", "brown rice"], [0.25, "tsp", "black pepper"]],
      ["Heat the olive oil and sauté the onion, garlic and tomato until softened.", "Add the squash and unsalted broth, then simmer until the squash is almost tender.", "Stir in the cooked mung beans and simmer for eight to ten minutes.", "Fold in the malunggay leaves for the final two minutes and season with black pepper.", "Serve with one-third cup cooked brown rice. Keep the dish meat-free and do not add bagoong or processed meat."]),
    recipe("Tofu Pinakbet with Adlai", "lunch", 370, 30, [...FOUR_GOAL_TAGS, "plant-protein", "vegetable-rich", "lower-sodium", "Filipino"], PHOTOS.tofu,
      [[120, "g", "firm tofu"], [1, "cup", "eggplant"], [0.75, "cup", "okra"], [0.75, "cup", "squash"], [0.5, "cup", "sitaw"], [0.5, "cup", "tomato"], [0.25, "cup", "onion"], [1, "tsp", "canola oil"], [1, "tsp", "low-sodium soy sauce"], [0.5, "cup", "cooked adlai"]],
      ["Pat the tofu dry, cube it, and brown it in half of the canola oil. Set aside.", "Add the remaining oil, onion and tomato to the pan and cook until softened.", "Add the squash with a splash of water, cover, and cook for four minutes.", "Add the eggplant, okra and sitaw. Cook until tender-crisp, then return the tofu.", "Season with one teaspoon low-sodium soy sauce and serve over the measured adlai. This version intentionally omits bagoong."]),
    recipe("Lean Chicken Tinola Bowl", "lunch", 340, 40, [...FOUR_GOAL_TAGS, "lean-protein", "vegetable-rich", "lower-sodium", "Filipino"], PHOTOS.soup,
      [[100, "g", "skinless chicken breast"], [1, "cup", "sayote"], [1, "cup", "malunggay leaves"], [1, "tsp", "ginger"], [0.25, "cup", "onion"], [1, "clove", "garlic"], [1.5, "cup", "unsalted chicken broth"], [1, "tsp", "olive oil"], [0.33, "cup", "brown rice"], [1, "tbsp", "rice vinegar"]],
      ["Heat the olive oil and sauté the ginger, onion and garlic until fragrant.", "Add the chicken breast and cook until the outside is no longer pink.", "Pour in the unsalted broth and simmer gently for 12 minutes.", "Add the sayote and cook until tender, then fold in the malunggay leaves for two minutes.", "Check that the chicken reaches 74°C, finish with rice vinegar, and serve with one-third cup cooked brown rice."]),
    recipe("Ginger Salmon with Okra & Barley", "dinner", 460, 35, [...FOUR_GOAL_TAGS, "omega-3", "high-fiber", "moderate-fish-portion"], PHOTOS.salmon,
      [[120, "g", "salmon fillet"], [0.5, "cup", "cooked pearl barley"], [1, "cup", "okra"], [1, "cup", "broccoli"], [1, "tsp", "olive oil"], [1, "tbsp", "rice vinegar"], [1, "tsp", "ginger"], [0.25, "tsp", "black pepper"]],
      ["Heat the oven to 200°C and line a tray with parchment.", "Arrange the salmon, okra and broccoli on the tray. Brush with olive oil and season with ginger and black pepper.", "Bake for 12 to 15 minutes, until the salmon flakes and reaches 63°C.", "Warm the cooked barley with a splash of water.", "Finish the salmon and vegetables with rice vinegar and serve with the measured barley. Keep the fish portion to 120 grams."]),
    recipe("Tokwa Mushroom Sisig Lettuce Cups", "dinner", 310, 30, [...FOUR_GOAL_TAGS, "plant-protein", "lower-sodium", "Filipino"], PHOTOS.tofu,
      [[150, "g", "firm tofu"], [1, "cup", "button mushrooms"], [0.5, "cup", "red bell pepper"], [0.25, "cup", "red onion"], [1, "tbsp", "rice vinegar"], [1, "tsp", "low-sodium soy sauce"], [1, "tsp", "olive oil"], [4, "pc", "lettuce leaves"], [0.33, "cup", "brown rice"], [0.25, "tsp", "black pepper"]],
      ["Pat the tofu dry, crumble it, and brown it in a nonstick pan with half of the olive oil.", "Add the remaining oil and mushrooms, cooking until their moisture evaporates.", "Stir in the bell pepper and red onion and cook for two minutes so they retain some crunch.", "Remove from heat and mix in the rice vinegar, low-sodium soy sauce and black pepper.", "Spoon into lettuce leaves and serve with one-third cup cooked brown rice. Do not add mayonnaise or processed meat."]),
    recipe("Vegetable Kare-Kare with Brown Rice", "dinner", 410, 45, [...FOUR_GOAL_TAGS, "plant-protein", "high-fiber", "lower-sodium", "Filipino"], PHOTOS.tofu,
      [[120, "g", "firm tofu"], [1, "cup", "eggplant"], [0.75, "cup", "sitaw"], [1, "cup", "pechay"], [0.75, "cup", "squash"], [1, "tbsp", "unsweetened peanut butter"], [1, "tbsp", "brown rice flour"], [1, "tsp", "canola oil"], [1, "clove", "garlic"], [0.25, "cup", "onion"], [1, "cup", "unsalted vegetable broth"], [0.33, "cup", "brown rice"]],
      ["Brown the cubed tofu in half of the canola oil and set aside.", "Sauté the garlic and onion in the remaining oil, then add the squash and unsalted broth.", "Whisk the peanut butter and brown rice flour with a little warm broth, then stir the mixture into the pot.", "Add the eggplant and sitaw and simmer until tender; return the tofu and fold in the pechay.", "Serve with one-third cup cooked brown rice. Skip bagoong to keep sodium lower."]),
    recipe("Apple Oat-Bran Yogurt Cup", "snack", 200, 5, [...FOUR_GOAL_TAGS, "high-fiber", "low-fat-dairy", "quick"], PHOTOS.apple,
      [[0.5, "pc", "apple"], [0.75, "cup", "plain low-fat Greek yogurt"], [2, "tbsp", "oat bran"], [1, "tbsp", "ground flaxseed"], [0.25, "tsp", "cinnamon"]],
      ["Dice the apple, keeping the peel for added fiber.", "Spoon the plain low-fat Greek yogurt into a bowl.", "Stir in the oat bran and ground flaxseed.", "Top with the apple and cinnamon and serve immediately without honey or syrup."]),
    recipe("Green Papaya Cucumber Salad", "snack", 120, 10, [...FOUR_GOAL_TAGS, "vegetable-rich", "lower-sodium", "refreshing"], PHOTOS.salad,
      [[1, "cup", "shredded green papaya"], [1, "cup", "cucumber"], [0.5, "cup", "tomato"], [1, "tbsp", "rice vinegar"], [1, "tbsp", "unsalted roasted peanuts"], [1, "tsp", "olive oil"], [0.25, "tsp", "black pepper"]],
      ["Combine the shredded green papaya, cucumber and tomato in a bowl.", "Whisk the rice vinegar, olive oil and black pepper.", "Toss the vegetables with the dressing and let them stand for five minutes.", "Top with unsalted roasted peanuts and serve chilled. Do not add sugar, fish sauce or bagoong."]),
    recipe("Soy Cacao Chia Pudding", "snack", 230, 5, [...FOUR_GOAL_TAGS, "plant-protein", "high-fiber", "make-ahead"], PHOTOS.yogurt,
      [[1, "cup", "unsweetened soy milk"], [2, "tbsp", "chia seeds"], [1, "tbsp", "unsweetened cocoa powder"], [0.25, "cup", "mixed berries"], [0.25, "tsp", "cinnamon"], [0.5, "tsp", "vanilla extract"]],
      ["Whisk the soy milk, chia seeds, cocoa powder, cinnamon and vanilla until no cocoa lumps remain.", "Rest for five minutes, whisk again, then cover.", "Refrigerate for at least four hours or overnight.", "Stir before serving and top with the mixed berries. Keep it unsweetened; do not add syrup or condensed milk."])
  ];
}

function requestedBowlRecipes() {
  return [
    recipe("Garlic-Herb Grilled Chicken Bowl", "lunch", 510, 35, [...FOUR_GOAL_TAGS, "high-protein", "whole-grain", "vegetable-rich", "meal-prep"], PHOTOS.herbChickenBowl,
      [[150, "g", "skinless chicken breast"], [0.5, "cup", "cooked tri-color quinoa"], [1, "cup", "broccoli"], [0.5, "cup", "cherry tomatoes"], [0.25, "cup", "red onion"], [2, "tbsp", "rice vinegar"], [1, "tbsp", "apple cider vinegar"], [2, "tsp", "olive oil"], [1, "clove", "garlic"], [1, "tbsp", "fresh parsley"], [0.5, "tsp", "dried oregano"], [0.25, "tsp", "black pepper"]],
      ["Combine the sliced red onion with the apple cider vinegar and one tablespoon of water. Set aside for at least 15 minutes to quick-pickle without added sugar.", "Coat the chicken with one tablespoon rice vinegar, half of the olive oil, oregano and black pepper. Grill over medium-high heat for five to six minutes per side, until the center reaches 74°C, then rest and slice.", "Roast the broccoli and cherry tomatoes at 210°C with a light coating of the remaining oil for 12 to 15 minutes.", "Whisk the remaining rice vinegar with the minced garlic, parsley and any remaining olive oil to make the garlic-herb vinaigrette.", "Add the cooked tri-color quinoa to a bowl, then arrange the roasted vegetables, drained pickled onion and sliced charred chicken on top.", "Drizzle with the garlic-herb vinaigrette. Brown rice may replace the quinoa in the same measured portion."]),
    recipe("Miso Glazed Salmon Fillet", "dinner", 560, 30, [...FOUR_GOAL_TAGS, "omega-3", "high-protein", "vegetable-rich", "lower-sodium"], PHOTOS.misoSalmonBowl,
      [[120, "g", "salmon fillet"], [0.5, "cup", "cooked brown rice"], [0.5, "cup", "shelled edamame"], [1, "cup", "shredded purple cabbage"], [0.5, "cup", "cucumber"], [1, "tbsp", "white miso paste"], [1, "tsp", "low-sodium soy sauce"], [1, "tsp", "rice vinegar"], [1, "tsp", "sesame oil"], [1, "tsp", "grated ginger"], [1, "tsp", "sesame seeds"]],
      ["Whisk the white miso, low-sodium soy sauce, half of the rice vinegar, sesame oil and grated ginger into a smooth sesame-ginger glaze.", "Pat the salmon dry and brush it with half of the glaze.", "Heat a nonstick skillet over medium-high heat. Cook the salmon skin-side down for four to five minutes, turn, add the remaining glaze, and cook until the center reaches 63°C.", "Steam the shelled edamame until hot. Use a vegetable peeler to cut the cucumber into ribbons.", "Season the warm brown rice with the remaining rice vinegar, add it to a bowl, and arrange the edamame, shredded purple cabbage and cucumber ribbons around it.", "Place the pan-roasted salmon fillet on top, spoon over the warm glaze, and finish with sesame seeds."]),
    recipe("Mediterranean Falafel & Egg Bowl", "lunch", 540, 40, [...FOUR_GOAL_TAGS, "vegetarian", "high-fiber", "plant-protein", "Mediterranean"], PHOTOS.falafelEggBowl,
      [[0.75, "cup", "cooked chickpeas"], [0.25, "cup", "fresh parsley"], [1, "clove", "garlic"], [0.5, "tsp", "ground cumin"], [1, "tsp", "olive oil"], [2, "", "egg"], [2, "tbsp", "homemade hummus (chickpeas, tahini, garlic, rice vinegar, water)"], [2, "cup", "mixed greens"], [4, "pc", "kalamata olives"], [0.5, "cup", "cucumber"], [1, "tbsp", "tahini"], [1, "tbsp", "rice vinegar"], [0.25, "tsp", "black pepper"]],
      ["Heat the oven to 200°C and line a small baking tray.", "Pulse the chickpeas, parsley, garlic, cumin and black pepper until crumbly. Shape into three small patties, brush with olive oil, and bake for 18 to 20 minutes, turning halfway.", "Lower the eggs into gently boiling water for seven minutes, then transfer them to ice water. Peel and halve once cool enough to handle.", "Finely grate half of the cucumber and whisk it with the tahini, rice vinegar and one to two tablespoons of water until pourable. Slice the remaining cucumber.", "Fill a bowl with the mixed greens and sliced cucumber, then add the baked falafel patties, soft-boiled eggs, homemade hummus (blend chickpeas, tahini, garlic, rice vinegar and water) and kalamata olives.", "Drizzle with the cucumber-tahini dressing and serve immediately."])
  ];
}

function sariwaTableRecipes() {
  const entries = [
    ["Garlic yogurt chicken grain bowl", "lunch", 540, 25, PHOTOS.herbChickenBowl,
      [[120,"g","cooked grilled chicken"],[150,"g","cooked brown rice"],[0.5,"cup","cucumber"],[1,"cup","lettuce"],[0.25,"cup","carrots"],[1,"tsp","rice vinegar"],[60,"g","plain yogurt"],[1,"clove","garlic"],[10,"g","Nutrilite All Plant Protein Powder"]],
      ["Grill chicken to 74°C and rest before slicing.","Plate brown rice, washed vegetables and chicken.","Whisk 10 g plant protein into cold yogurt with garlic and rice vinegar; drizzle before serving."],
      "Soy, wheat/gluten and milk."],
    ["Garden tofu rice bowl", "lunch", 490, 20, PHOTOS.tofu,
      [[150,"g","firm tofu"],[150,"g","cooked brown rice"],[0.5,"cup","cucumber"],[0.25,"cup","carrots"],[1,"cup","leafy greens"],[1,"tbsp","tahini"],[1,"tsp","rice vinegar"],[10,"g","Nutrilite All Plant Protein Powder"]],
      ["Sear tofu until golden; cook rice and wash vegetables.","Whisk tahini, rice vinegar and a little water; mix in 10 g plant protein away from heat.","Arrange in a bowl and serve the dressing cold."],
      "Soy, wheat/gluten and sesame."],
    ["Chicken & greens pita", "lunch", 430, 20, PHOTOS.wrap,
      [[1,"pc","whole wheat pita"],[100,"g","cooked chicken"],[1,"cup","lettuce"],[0.25,"cup","tomato"],[0.25,"cup","cucumber"],[60,"g","plain yogurt"],[1,"tbsp","fresh herbs"],[10,"g","Nutrilite All Plant Protein Powder"]],
      ["Cook chicken to 74°C; warm the pita separately.","Blend 10 g plant protein into chilled yogurt with herbs.","Fill pita with vegetables and chicken, then add the cold sauce."],
      "Wheat/gluten, soy and milk."],
    ["Mango vanilla overnight oats", "breakfast", 410, 10, PHOTOS.oats,
      [[40,"g","rolled oats"],[250,"ml","unsweetened soy milk"],[25,"g","Herbalife Formula 1 vanilla shake mix"],[80,"g","mango"],[1,"tbsp","pumpkin seeds"]],
      ["Use one serving of a locally available vanilla Formula 1 variant according to its Philippine label; 25 g is a planning amount.","Stir oats and shake mix into chilled soy milk.","Refrigerate at 5°C or below overnight; top with mango and seeds."],
      "Soy; check the chosen shake mix for milk and wheat."],
    ["Berry yogurt breakfast cup", "breakfast", 360, 10, PHOTOS.yogurt,
      [[180,"g","plain unsweetened yogurt"],[25,"g","Herbalife Formula 1 vanilla shake mix"],[60,"g","mixed berries"],[25,"g","rolled oats"]],
      ["Use one serving of a locally available vanilla Formula 1 variant according to its Philippine label; 25 g is a planning amount.","Whisk the mix into chilled yogurt following the selected pack directions.","Layer with washed berries and oats; keep chilled."],
      "Milk and soy; check the chosen shake mix for wheat."],
    ["Chocolate banana blend", "snack", 270, 5, PHOTOS.drink,
      [[25,"g","Herbalife Formula 1 chocolate shake mix"],[250,"ml","unsweetened soy milk"],[0.5,"pc","banana"],[4,"cubes","ice"]],
      ["Use one serving of a locally available chocolate Formula 1 variant according to its Philippine label; 25 g is a planning amount.","Add cold soy milk, banana, powder and ice to a clean blender.","Blend smooth and serve immediately."],
      "Soy; check the chosen shake mix for milk and wheat."],
    ["Mango barley cooler", "snack", 90, 5, PHOTOS.pineappleJuice,
      [[3,"g","Santé Barley no-added-sweetener powder"],[100,"g","mango"],[220,"ml","chilled water"],[4,"cubes","ice"]],
      ["Blend mango and chilled water until smooth.","Mix in 3 g barley powder following the purchased pack directions; serve cold over ice."],
      "Check the exact product pack and kitchen cross-contact; barley grass alone is not gluten-free certification."],
    ["Cucumber mint green tea", "snack", 15, 8, PHOTOS.tea,
      [[3,"g","Santé Barley no-added-sweetener powder"],[200,"ml","brewed green tea"],[0.25,"cup","cucumber"],[4,"leaf","mint"],[4,"cubes","ice"]],
      ["Brew green tea, cool rapidly and refrigerate.","Stir in 3 g barley powder according to purchased pack directions.","Add cucumber and mint; pour over ice."],
      "Check the exact product pack and kitchen cross-contact; contains caffeine from green tea."]
  ];
  return entries.map(([name, cat, cal, time, image, ingredients, steps, allergens]) => ({
    ...recipe(name, cat, cal, time, ["Sariwa Table", cat === "snack" ? "drink" : "café-meal", "estimated-calories"], image, ingredients, steps),
    source: "Sariwa Table",
    sourceUrl: "https://sariwa-table-ph.vercel.app/",
    sourceNote: "Concept recipe from sariwa-table-ph.vercel.app. Calories are rough planning estimates, not verified nutrition facts. Product availability and use in prepared food need confirmation. Allergens: " + allergens + " Follow current Philippine product directions; no therapeutic claims."
  }));
}

function bangusSisigRecipe() {
  return recipe("Bangus Sisig", "dinner", 350, 30,
    ["Filipino", "high-protein", "vegetable-rich", "lower-sodium", "moderate-fish-portion", "no-added-sugar", "estimated-calories"],
    PHOTOS.bangusSisig,
    [[120, "g", "boneless bangus fillet"], [0.33, "cup", "cooked brown rice"], [0.25, "cup", "red onion"], [0.5, "cup", "red bell pepper"], [1, "clove", "garlic"], [1, "pc", "green chili"], [1, "tbsp", "rice vinegar"], [1, "tsp", "olive oil"], [2, "pc", "lettuce leaves"], [0.25, "tsp", "black pepper"]],
    ["Check the bangus fillet for pin bones, pat dry, and season with black pepper. Heat a nonstick pan over medium heat with half the olive oil.", "Cook the bangus for about five to seven minutes per side, until the thickest part reaches 63°C. Remove from the pan and flake into bite-sized pieces, checking again for bones.", "Add the remaining oil, garlic, red onion, bell pepper and sliced green chili to the pan. Cook for two to three minutes until fragrant but still crisp.", "Return the flaked bangus to the pan and toss briefly until the edges brown. Turn off the heat and stir in the rice vinegar.", "Serve the sisig on the lettuce leaves with one-third cup cooked brown rice. Skip mayonnaise and salty seasoning; add fresh herbs to taste."]);
}

const JUICE_RECIPE_SOURCE = "Screenshot 2026-09-07 at 5.23.15 AM.png";
const JUICE_RECIPE_NOTE = "Adapted from the Diet Juice Recipes image. The original wellness labels are retained as search aliases, not medical claims. Blend without straining, keep portions small, and enjoy alongside a balanced meal or snack.";

function juiceRecipes() {
  const drink = (name, cal, image, ingredients, steps, alias, servings = 2) => ({
    ...recipe(name, "snack", cal, 8, ["no-added-sugar", "pulp-retaining", "small-serving"], image, ingredients,
      [...steps, "Pour into clean glasses and keep unused portions chilled.", "Keep the pulp and do not add sugar or syrup.", `Divide into ${servings} small serving${servings === 1 ? "" : "s"}; serve promptly and refrigerate any remainder.`]),
    aliases: [alias], source: JUICE_RECIPE_SOURCE,
    sourceNote: `${JUICE_RECIPE_NOTE} Makes ${servings} small serving${servings === 1 ? "" : "s"}; calories are estimated per serving.`
  });
  return [
    drink("Green Apple Cucumber Juice", 65, PHOTOS.greenJuice,
      [[1, "pc", "cucumber"], [1, "pc", "green apple"], [1, "pc", "celery stalk"], [1, "cup", "spinach"], [0.5, "inch", "fresh ginger"]],
      ["Wash all produce, core the apple and chop the cucumber and celery.", "Blend with the spinach and ginger, adding a splash of cold water as needed."], "Green Detox"),
    drink("Beet Carrot Apple Juice", 75, PHOTOS.beetJuice,
      [[1, "pc", "beetroot"], [1, "pc", "carrot"], [1, "pc", "apple"], [0.5, "inch", "fresh ginger"]],
      ["Wash and chop the beetroot, carrot and ginger; core the apple.", "Blend until smooth with a splash of cold water as needed."], "Beet Boost"),
    drink("Apple Pear Ginger Juice", 100, PHOTOS.applePearJuice,
      [[1, "pc", "apple"], [1, "pc", "pear"], [0.5, "inch", "fresh ginger"], [0.5, "cup", "cold water"]],
      ["Wash and core the apple and pear, then chop with the ginger.", "Blend the fruit, ginger and cold water until smooth."], "Fat Burner"),
    drink("Pineapple Cucumber Mint Juice", 35, PHOTOS.pineappleJuice,
      [[1, "slice", "pineapple"], [1, "pc", "cucumber"], [8, "pc", "mint leaves"], [0.5, "inch", "fresh ginger"]],
      ["Wash the cucumber, mint and ginger; chop the pineapple and cucumber.", "Blend all ingredients with a splash of cold water as needed."], "Tummy Cleanse"),
    drink("Watermelon Cucumber Mint Juice", 50, PHOTOS.watermelonJuice,
      [[2, "cup", "watermelon"], [0.5, "pc", "cucumber"], [8, "pc", "mint leaves"]],
      ["Wash the cucumber and mint and remove watermelon seeds.", "Chop and blend until smooth; the watermelon supplies the liquid."], "Hydration Boost"),
    drink("Carrot Turmeric Ginger Juice", 70, PHOTOS.turmericJuice,
      [[1, "pc", "carrot"], [0.5, "pc", "apple"], [0.5, "inch", "fresh turmeric"], [0.5, "inch", "fresh ginger"], [1, "pinch", "black pepper"], [0.5, "cup", "cold water"]],
      ["Wash and chop the carrot, turmeric and ginger; core the apple. Protect pale surfaces from turmeric stains.", "Blend all ingredients until smooth. One-half teaspoon ground turmeric can replace fresh turmeric."], "Immunity Boost", 1)
  ];
}

function seed() {
  const rawRecipes = [
    recipe("Overnight Oats with Berries", "breakfast", 320, 5, ["high-fiber", "make-ahead"], PHOTOS.oats,
      [[0.5, "cup", "rolled oats"], [0.75, "cup", "almond milk"], [1, "tbsp", "chia seeds"], [0.5, "cup", "mixed berries"], [1, "tsp", "honey"]],
      ["Combine oats, milk, chia seeds and honey in a jar.", "Refrigerate overnight for at least four hours.", "Top with berries before serving."]),
    recipe("Veggie Egg Scramble", "breakfast", 290, 15, ["high-protein", "vegetarian"], PHOTOS.eggs,
      [[3, "", "egg"], [0.5, "cup", "spinach"], [0.25, "cup", "bell pepper"], [0.25, "cup", "onion"], [1, "tsp", "olive oil"]],
      ["Sauté onion and pepper in olive oil for three minutes.", "Add spinach until wilted.", "Add beaten eggs and scramble until just set."]),
    recipe("Greek Yogurt Parfait", "breakfast", 280, 5, ["high-protein", "quick"], PHOTOS.yogurt,
      [[1, "cup", "greek yogurt"], [0.25, "cup", "granola"], [0.5, "cup", "mixed berries"], [1, "tsp", "honey"]],
      ["Layer yogurt, granola and berries in a glass.", "Drizzle with honey."]),
    recipe("Quinoa Chickpea Salad", "lunch", 420, 20, ["vegetarian", "meal-prep"], PHOTOS.salad,
      [[0.75, "cup", "quinoa"], [1, "can", "chickpeas"], [1, "cup", "cucumber"], [1, "cup", "cherry tomatoes"], [2, "tbsp", "olive oil"], [1, "tbsp", "rice vinegar"], [0.25, "cup", "feta cheese"]],
      ["Cook quinoa and let it cool.", "Chop cucumber and halve tomatoes.", "Toss everything with olive oil and rice vinegar."]),
    recipe("Grilled Chicken Wrap", "lunch", 450, 20, ["high-protein"], PHOTOS.wrap,
      [[150, "g", "chicken breast"], [1, "pc", "whole-wheat tortilla"], [0.5, "cup", "lettuce"], [0.25, "cup", "tomato"], [2, "tbsp", "greek yogurt"], [1, "tsp", "olive oil"]],
      ["Season and grill chicken for five to six minutes per side, then slice.", "Spread yogurt on the tortilla and add lettuce, tomato and chicken.", "Roll tightly and halve."]),
    recipe("Hearty Lentil Soup", "lunch", 380, 35, ["vegan", "high-fiber", "batch-cook"], PHOTOS.soup,
      [[1, "cup", "red lentils"], [1, "pc", "carrot"], [1, "pc", "celery stalk"], [0.5, "cup", "onion"], [2, "clove", "garlic"], [4, "cup", "vegetable broth"], [1, "tbsp", "olive oil"], [1, "tsp", "cumin"]],
      ["Sauté onion, carrot, celery and garlic in oil.", "Add lentils, cumin and broth, then simmer for 25 minutes.", "Season and serve."]),
    recipe("Baked Salmon & Roasted Veggies", "dinner", 520, 30, ["omega-3", "high-protein"], PHOTOS.salmon,
      [[180, "g", "salmon fillet"], [1, "cup", "broccoli"], [1, "pc", "zucchini"], [1, "cup", "sweet potato"], [2, "tbsp", "olive oil"], [1, "tbsp", "rice vinegar"]],
      ["Toss vegetables with oil and roast at 200°C for 15 minutes.", "Add salmon, drizzle rice vinegar over it, and bake for 12 to 14 minutes more."]),
    recipe("Tofu Stir-Fry with Brown Rice", "dinner", 470, 25, ["vegan", "high-protein"], PHOTOS.tofu,
      [[200, "g", "firm tofu"], [0.75, "cup", "brown rice"], [1, "cup", "broccoli"], [0.5, "cup", "bell pepper"], [2, "tbsp", "soy sauce"], [1, "tbsp", "sesame oil"], [1, "clove", "garlic"], [1, "tsp", "ginger"]],
      ["Cook brown rice.", "Pan-fry cubed tofu until golden.", "Stir-fry vegetables with garlic and ginger, then add tofu and soy sauce.", "Serve over rice."]),
    recipe("Turkey & Bean Chili", "dinner", 480, 40, ["high-protein", "batch-cook"], PHOTOS.chili,
      [[300, "g", "ground turkey"], [1, "can", "kidney beans"], [1, "can", "diced tomatoes"], [0.5, "cup", "onion"], [2, "clove", "garlic"], [1, "tbsp", "chili powder"], [1, "tsp", "cumin"], [1, "tbsp", "olive oil"]],
      ["Brown turkey with onion and garlic in oil.", "Add spices, beans and tomatoes.", "Simmer for 25 to 30 minutes."]),
    recipe("Zucchini Noodles with Pesto", "dinner", 390, 20, ["low-carb", "vegetarian"], PHOTOS.pesto,
      [[2, "pc", "zucchini"], [3, "tbsp", "pesto"], [1, "cup", "cherry tomatoes"], [2, "tbsp", "parmesan"], [1, "tbsp", "pine nuts"], [1, "tsp", "olive oil"]],
      ["Spiralize zucchini into noodles.", "Sauté for two minutes in olive oil.", "Toss with pesto and tomatoes, then top with parmesan and pine nuts."]),
    recipe("Hummus & Veggie Sticks", "snack", 180, 5, ["vegan", "quick"], PHOTOS.hummus,
      [[0.33, "cup", "homemade hummus (chickpeas, tahini, garlic, rice vinegar, water)"], [1, "pc", "carrot"], [1, "pc", "celery stalk"], [0.5, "cup", "bell pepper"]],
      ["Cut vegetables into sticks.", "Blend cooked chickpeas, tahini, garlic, rice vinegar and water into a plain hummus; serve with the vegetables."]),
    recipe("Apple with Peanut Butter", "snack", 210, 2, ["quick"], PHOTOS.apple,
      [[1, "pc", "apple"], [2, "tbsp", "peanut butter"]],
      ["Slice the apple.", "Serve with peanut butter for dipping."]),
    ...newHealthyRecipes(),
    ...healthGoalRecipes(),
    ...requestedBowlRecipes(),
    bangusSisigRecipe(),
    ...sariwaTableRecipes(),
    ...juiceRecipes(),
    ...importedRecipes(),
    ...calendarMealRecipes(),
    ...importedRecipes(ALL_SENIOR_RECIPES)
  ];
  const { recipes } = dedupeRecipes(rawRecipes);

  const completedPlan = fillRankedMealPlan({ recipes });

  return {
    seeded: true,
    contentVersion: CONTENT_VERSION,
    recipes,
    plan: completedPlan.plan,
    rankedPlanVersion: 1,
    rankedPlanRevision: rankedPlanRevision(recipes),
    reviewedCatalogRelease: REVIEWED_RELEASE_REVISION,
    reviewedCatalogManifest: currentReviewedManifest(),
    rankedPlanAuto: completedPlan.auto,
    rankedPlanManual: {},
    archivedPlanSelections: [],
    inventory: mergeRecipeIngredientsIntoInventory(recipes, [
      { id: uid(), name: "rolled oats", qty: 3, unit: "cup" },
      { id: uid(), name: "greek yogurt", qty: 2, unit: "cup" },
      { id: uid(), name: "olive oil", qty: 16, unit: "tbsp" },
      { id: uid(), name: "brown rice", qty: 2, unit: "cup" },
      { id: uid(), name: "egg", qty: 6, unit: "" },
      { id: uid(), name: "quinoa", qty: 1, unit: "cup" },
      { id: uid(), name: "honey", qty: 10, unit: "tsp" },
      { id: uid(), name: "soy sauce", qty: 8, unit: "tbsp" }
    ]),
    extras: [],
    checked: {}
  };
}

const LS = "nourishplan.v2";
const LEGACY_LS = "nourishplan.v1";

function normalizeSeniorPlan(data, ensureCoverage = false) {
  const recipesById = new Map(data.recipes.map(item => [item.id, item]));
  const archived = Array.isArray(data.archivedPlanSelections) ? data.archivedPlanSelections : [];
  const known = new Set(archived.map(x => JSON.stringify([x.date,x.meal,x.recipeId])));
  let changed = false;
  Object.entries(data.plan || {}).forEach(([date, day]) => {
    if (!day || typeof day !== "object") return;
    MEALS.forEach(meal => {
      const recipeId = day[meal];
      if (!recipeId || isSeniorMealCandidate(recipesById.get(recipeId))) return;
      const key = JSON.stringify([date,meal,recipeId]);
      if (!known.has(key)) {
        archived.push({date,meal,recipeId,name:recipesById.get(recipeId)?.name || "Unavailable recipe"});
        known.add(key);
      }
      // Existing dates outside the rolling view remain historical records only.
      day[meal] = null;
      changed = true;
    });
  });
  data.archivedPlanSelections = archived;
  const dates=rollingMealDates();
  data.rankedPlanAuto = data.rankedPlanAuto && typeof data.rankedPlanAuto==="object" ? data.rankedPlanAuto : {};
  data.rankedPlanManual = data.rankedPlanManual && typeof data.rankedPlanManual==="object" ? data.rankedPlanManual : {};
  // Only a complete exact match to a prior deterministic default is recognized
  // as legacy automatic data. All other older saved choices stay protected.
  if(!data.rankedPlanVersion){
    const baseline=fillRollingMealPlan({recipes:data.recipes,weeks:4,meals:MEALS,eligible:isSeniorMealCandidate}).plan;
    const same=dates.every(date=>MEALS.every(meal=>baseline[date]?.[meal] && baseline[date][meal]===data.plan[date]?.[meal]));
    if(same){
      const future=dates.filter(date=>date>=todayISO());
      const proposed=fillRankedMealPlan({plan:data.plan,recipes:data.recipes,dates:future,refresh:true,replaceSaved:true});
      applyRankedPlanResult(data,proposed);
      data.rankedPlanRevision=rankedPlanRevision(data.recipes);
    }
    data.rankedPlanVersion=1;
    changed=true;
  }
  const revision=rankedPlanRevision(data.recipes);
  if(data.rankedPlanRevision!==revision){
    const future=rankedAutoRefreshDates({plan:data.plan,auto:data.rankedPlanAuto,today:todayISO(),dates});
    const previous=data.rankedPlanRevision;
    const refreshed=fillRankedMealPlan({plan:data.plan,recipes:data.recipes,auto:data.rankedPlanAuto,manual:data.rankedPlanManual,dates:future,refresh:true});
    applyRankedPlanResult(data,refreshed);
    data.rankedPlanRevision=revision;
    data.rankedPlanAutoUpdate={at:new Date().toISOString(),replaced:refreshed.changes.filter(c=>c.from).length,added:refreshed.changes.filter(c=>!c.from).length,reason:previous?"Reviewed catalog or rankings changed":"Automatic plan tracking enabled"};
    changed=true;
  }
  const completed=fillRankedMealPlan({plan:data.plan,recipes:data.recipes,auto:data.rankedPlanAuto,manual:data.rankedPlanManual,dates});
  data.plan=completed.plan;data.rankedPlanAuto=completed.auto;data.rankedPlanManual=completed.manual;
  return changed||Boolean(completed.changes.length);
}

function normalize(data) {
  const normalized = data || {};
  normalized.recipes = Array.isArray(normalized.recipes) ? normalized.recipes : [];
  if (!normalized.recipes.length) normalized.recipes = seed().recipes;
  normalized.inventory = Array.isArray(normalized.inventory) ? normalized.inventory : [];
  normalized.extras = Array.isArray(normalized.extras) ? normalized.extras : [];
  normalized.plan = normalized.plan && typeof normalized.plan === "object" ? normalized.plan : {};
  normalized.checked = normalized.checked && typeof normalized.checked === "object" ? normalized.checked : {};
  replaceCitrusInState(normalized, seed().recipes);
  if (!normalized.recipes.length) normalized.recipes = seed().recipes;
  const previousContentVersion = Number(normalized.contentVersion) || 0;
  if (previousContentVersion < 6) {
    const existingNames = new Set(normalized.recipes.map((item) => String(item.name || "").trim().toLowerCase()));
    newHealthyRecipes().forEach((item) => {
      if (existingNames.has(item.name.toLowerCase())) return;
      normalized.recipes.push(item);
      existingNames.add(item.name.toLowerCase());
    });
  }
  if (previousContentVersion < 7) {
    const existingNames = new Set(normalized.recipes.map((item) => String(item.name || "").trim().toLowerCase()));
    calendarMealRecipes().forEach((item) => {
      if (existingNames.has(item.name.toLowerCase())) return;
      normalized.recipes.push(item);
      existingNames.add(item.name.toLowerCase());
    });
  }
  if (previousContentVersion < 9) {
    const existingNames = new Set(normalized.recipes.map((item) => recipeNameKey(item.name)));
    healthGoalRecipes().forEach((item) => {
      const nameKey = recipeNameKey(item.name);
      if (existingNames.has(nameKey)) return;
      normalized.recipes.push(item);
      existingNames.add(nameKey);
    });
  }
  if (previousContentVersion < 11) {
    const existingNames = new Set(normalized.recipes.map((item) => recipeNameKey(item.name)));
    requestedBowlRecipes().forEach((item) => {
      const nameKey = recipeNameKey(item.name);
      if (existingNames.has(nameKey)) return;
      normalized.recipes.push(item);
      existingNames.add(nameKey);
    });
  }
  if (previousContentVersion < 12) {
    const existingNames = new Set(normalized.recipes.map((item) => recipeNameKey(item.name)));
    importedRecipes().forEach((item) => {
      const nameKey = recipeNameKey(item.name);
      if (existingNames.has(nameKey)) return;
      normalized.recipes.push(item);
      existingNames.add(nameKey);
    });
  }
  if (previousContentVersion < 13) {
    const existingNames = new Set(normalized.recipes.map((item) => recipeNameKey(item.name)));
    juiceRecipes().forEach((item) => {
      const nameKey = recipeNameKey(item.name);
      if (existingNames.has(nameKey)) return;
      normalized.recipes.push(item);
      existingNames.add(nameKey);
    });
  }
  if (previousContentVersion < 14) {
    const bangusSisig = bangusSisigRecipe();
    if (!normalized.recipes.some((item) => recipeNameKey(item.name) === recipeNameKey(bangusSisig.name))) {
      normalized.recipes.push(bangusSisig);
    }
  }
  if (previousContentVersion < 15) {
    const existingNames = new Set(normalized.recipes.map((item) => recipeNameKey(item.name)));
    sariwaTableRecipes().forEach((item) => {
      const nameKey = recipeNameKey(item.name);
      if (existingNames.has(nameKey)) return;
      normalized.recipes.push(item);
      existingNames.add(nameKey);
    });
  }
  if (previousContentVersion < 16) {
    const existingNames = new Set(normalized.recipes.map((item) => recipeNameKey(item.name)));
    importedRecipes(IMPORTED_RECIPE_DEFINITIONS.filter((item) => item.source === "Body Card")).forEach((item) => {
      const nameKey = recipeNameKey(item.name);
      if (existingNames.has(nameKey)) return;
      normalized.recipes.push(item);
      existingNames.add(nameKey);
    });
  }
  if (previousContentVersion < 18) {
    const existing = new Set(normalized.recipes.map((item) => recipeNameKey(item.name)));
    importedRecipes(SENIOR_RECIPE_DEFINITIONS).forEach((item) => {
      const key = recipeNameKey(item.name);
      if (existing.has(key)) return;
      normalized.recipes.push(item);
      existing.add(key);
    });
  }
  if (previousContentVersion < 19) {
    const existing = new Set(normalized.recipes.map(item => recipeNameKey(item.name)));
    importedRecipes(SENIOR_PROTEIN_RECIPES).forEach(item => {
      const key = recipeNameKey(item.name);
      if (!existing.has(key)) { normalized.recipes.push(item); existing.add(key); }
    });
  }
  if (previousContentVersion < 23) {
    const existing = new Set(normalized.recipes.map(item => recipeNameKey(item.name)));
    importedRecipes(SENIOR_SALAD_RECIPES).forEach(item => {
      const key = recipeNameKey(item.name);
      if (!existing.has(key)) { normalized.recipes.push(item); existing.add(key); }
    });
  }
  if (previousContentVersion < 24) {
    const existing = new Set(normalized.recipes.map(item => recipeNameKey(item.name)));
    importedRecipes(SALMON_RECIPES).forEach(item => {
      const key = recipeNameKey(item.name);
      if (!existing.has(key)) { normalized.recipes.push(item); existing.add(key); }
    });
  }
  normalized.contentVersion = CONTENT_VERSION;
  normalized.recipes.forEach((item) => {
    item.ingredients = Array.isArray(item.ingredients) ? item.ingredients : [];
    item.steps = Array.isArray(item.steps) ? item.steps : [];
    item.tags = Array.isArray(item.tags) ? item.tags : [];
    item.cat = item.cat || "dinner";
    const fallbackImage = IMAGE_BY_RECIPE[item.name]
      || PHOTOS[item.cat === "breakfast" ? "oats" : item.cat === "lunch" ? "salad" : item.cat === "dinner" ? "tofu" : "apple"];
    item.image = !item.image || item.image.includes("photo-1467003909585-2f8a7270028?") ? fallbackImage : item.image;
    if (!item.visualMode || (previousContentVersion < 8 && (MANAGED_RECIPE_NAMES.has(item.name) || MANAGED_PHOTO_URLS.has(item.image)))) {
      item.visualMode = MANAGED_RECIPE_NAMES.has(item.name) || MANAGED_PHOTO_URLS.has(item.image) ? "auto" : "custom";
    }
  });
  normalized.recipes = normalized.recipes.map(migrateRecipeSeasoning);
  const catalog=syncReviewedCatalog({recipes:normalized.recipes,manifest:normalized.reviewedCatalogManifest,makeRecipe:definition=>importedRecipes([definition])[0]});
  normalized.recipes=catalog.recipes;
  normalized.reviewedCatalogManifest=catalog.manifest;
  normalized.reviewedCatalogRelease=REVIEWED_RELEASE_REVISION;
  const deduped = dedupeRecipes(normalized.recipes);
  normalized.recipes = deduped.recipes.map(refreshRecipeTags);
  [normalized.plan,normalized.rankedPlanAuto||{},normalized.rankedPlanManual||{}].flatMap(map=>Object.values(map)).forEach((dayPlan) => {
    if (!dayPlan || typeof dayPlan !== "object") return;
    MEALS.forEach((meal) => {
      if (deduped.redirects.has(dayPlan[meal])) dayPlan[meal] = deduped.redirects.get(dayPlan[meal]);
    });
  });
  normalized.inventory = mergeRecipeIngredientsIntoInventory(normalized.recipes, normalized.inventory);
  normalizeSeniorPlan(normalized, previousContentVersion < 19);
  return normalized;
}

function boot() {
  try {
    const raw = localStorage.getItem(LS) || localStorage.getItem(LEGACY_LS);
    if (raw) return normalize(JSON.parse(raw));
  } catch {}
  return normalize(seed());
}

let state = boot();
localStorage.setItem(LS, JSON.stringify(state));
let cloudStatus = {
  phase: "local",
  message: "Saved on this device",
  email: "",
  signedIn: false,
  lastSyncedAt: null
};
let cloudSync;

function persistLocalState() {
  localStorage.setItem(LS, JSON.stringify(state));
}

function plannerSyncPresentation() {
  if (!cloudStatus.signedIn) {
    return {
      stateClass: "is-local",
      title: "Not synced on this device",
      detail: "This phone is using a separate local meal plan. Connect the same account on every device to share one plan.",
      action: "Connect this device",
      actionIcon: "ph-device-mobile-camera",
      secondary: false
    };
  }
  const synced = cloudStatus.phase === "synced";
  return {
    stateClass: synced ? "is-synced" : "is-connecting",
    title: synced ? "Synced across devices" : "Checking cloud sync",
    detail: `${cloudStatus.email} · ${cloudStatus.message}`,
    action: "Manage sync",
    actionIcon: "ph-gear-six",
    secondary: true
  };
}

function updateCloudStatusUI() {
  $$('[data-cloud-status]').forEach((element) => {
    element.textContent = cloudStatus.message;
  });
  $$('[data-cloud-email]').forEach((element) => {
    element.textContent = cloudStatus.email || "Sign in to sync";
  });
  $$('[data-cloud-indicator]').forEach((element) => {
    element.className = `cloud-indicator ${cloudStatus.phase}`;
  });
  const plannerSync = plannerSyncPresentation();
  $$('[data-planner-sync-banner]').forEach((element) => {
    element.className = `planner-sync-banner ${plannerSync.stateClass}`;
  });
  $$('[data-planner-sync-title]').forEach((element) => {
    element.textContent = plannerSync.title;
  });
  $$('[data-planner-sync-detail]').forEach((element) => {
    element.textContent = plannerSync.detail;
  });
  $$('[data-planner-sync-action]').forEach((element) => {
    element.className = `button ${plannerSync.secondary ? "secondary" : ""}`;
    element.innerHTML = `${icon(plannerSync.actionIcon)} ${plannerSync.action}`;
  });
}

function plannerSyncStamp(data){
  const ordered=record=>Object.entries(record||{}).sort(([a],[b])=>a.localeCompare(b)).map(([date,slots])=>[date,MEALS.map(meal=>slots?.[meal]||null)]);
  return JSON.stringify([data?.reviewedCatalogRelease||null,data?.rankedPlanRevision||null,ordered(data?.plan),ordered(data?.rankedPlanAuto),ordered(data?.rankedPlanManual)]);
}
cloudSync = createCloudSync({
  url: SUPABASE_URL,
  publishableKey: SUPABASE_PUBLISHABLE_KEY,
  storage: localStorage,
  getLocalState: () => state,
  applyRemoteState: (payload) => {
    const before=plannerSyncStamp(payload);
    state = normalize(payload);
    persistLocalState();
    render();
    return before!==plannerSyncStamp(state);
  },
  onStatus: (nextStatus) => {
    cloudStatus = nextStatus;
    updateCloudStatusUI();
    // The next planner refresh resumes queued images after authentication.
  }
});

let pendingDishRender=false;
const automaticDishImages=createAutomaticDishImages({
 getRecipes:()=>state.recipes,
 getToken:()=>cloudSync.imageAuthorization(),
 notify:()=>{if(pendingDishRender)return;pendingDishRender=true;queueMicrotask(()=>{pendingDishRender=false;if(!$("#modalRoot .modal"))render();});}
});
// Separate queue account; does not change or reuse the paused planner backend.
const includedCloudQueue=createIncludedImageCloudQueue({
 url:INCLUDED_IMAGE_QUEUE_URL,publishableKey:INCLUDED_IMAGE_QUEUE_PUBLISHABLE_KEY,
 getRequests:()=>automaticDishImages.requests(),
 acceptResult:result=>automaticDishImages.acceptIncludedResult(result),
 notify:()=>{if(pendingDishRender)return;pendingDishRender=true;queueMicrotask(()=>{pendingDishRender=false;if(!$("#modalRoot .modal"))render();});}
});
async function syncIncludedDishQueue(){await automaticDishImages.refresh();await includedCloudQueue.sync();}
function cloudDishQueueMarkup(){
 const q=includedCloudQueue.snapshot();
 const labels={pending:"Queued in cloud",processing:"Processing in ChatGPT",ready:"Finished image ready",cancelled:"Cancelled"};
 return `<section class="surface dish-cloud-queue" data-cloud-dish-queue><div class="dish-cloud-head"><div><h2>Cross-device image queue</h2><p role="status" data-cloud-dish-status="${esc(q.phase)}">${esc(q.message)}</p></div><button type="button" class="button secondary" data-cloud-dish-account>${q.signedIn?(q.paired?"Manage queue account":"Pair queue account"):"Connect queue account"}</button></div>
 ${q.paired?`<div class="dish-cloud-count" data-cloud-dish-count="${q.pending}"><strong>${q.pending} cloud pending</strong><span>${q.rows.filter(x=>x.status==="ready").length} finished · ${esc(q.email)}</span><button class="button secondary" type="button" data-cloud-dish-refresh>Check now</button></div>
 <div class="dish-cloud-list">${q.rows.length?q.rows.map(row=>`<article class="dish-cloud-row" data-cloud-request="${esc(row.request_hash)}"><div><strong>${esc(row.recipe_name)}</strong><p>${esc(labels[row.status]||row.status)}</p></div>${row.status==="ready"?`<button class="button secondary" type="button" data-cloud-dish-view="${esc(row.request_hash)}">View image</button>`:["pending","processing"].includes(row.status)?`<button class="button secondary" type="button" data-cloud-dish-cancel="${esc(row.request_hash)}">Cancel request</button>`:""}${["ready","cancelled"].includes(row.status)?`<button class="button secondary" type="button" data-cloud-dish-remove="${esc(row.request_hash)}">Remove from cloud</button>`:""}</article>`).join(""):"<p>No image requests in your cloud queue.</p>"}</div>`:"<p>Sign in once on each device with the same paired account. Only opted-in draft recipe names, ingredients and cooking instructions are queued; no meal plan, health profile or account password is sent to the image generator. Requests uploaded successfully remain available when the browser closes. No paid fallback.</p>"}</section>`;
}
function openCloudDishAccount(){
 const q=includedCloudQueue.snapshot();
 if(q.paired){
  openModal(`<h2>Image queue account</h2><p>${esc(q.email)} · paired for free/included generation.</p><p>Use this same account on your other devices. Signing out does not cancel server-confirmed requests.</p><div class="modal-actions"><button class="button secondary" type="button" data-queue-signout>Sign out</button><button class="button" type="button" data-close-modal-secondary>Done</button></div>`);
  $("[data-close-modal-secondary]").onclick=closeModal;$("[data-queue-signout]").onclick=async()=>{await includedCloudQueue.signOut();closeModal();render();};return;
 }
 openModal(`<h2>Connect private image queue</h2><p>Free-plan cloud storage only. This account is separate from the paused meal-plan sync account. ${q.signedIn?"Pair this signed-in account once using your private code.":"Sign in with your existing queue project email and password, or create an account and confirm your email."}</p>${q.signedIn?`<label class="form-field">One-time pairing code<input id="queuePairCode" type="password" autocomplete="off" placeholder="48-character pairing code"/></label>`:`<label class="form-field">Email<input id="queueEmail" type="email" autocomplete="email"/></label><label class="form-field">Password<input id="queuePassword" type="password" autocomplete="current-password"/></label>`}<p id="queueFeedback" role="status" class="muted"></p><div class="modal-actions"><button type="button" class="button secondary" data-close-modal-secondary>Cancel</button>${q.signedIn?`<button class="button secondary" type="button" data-queue-signout>Sign out</button><button type="button" class="button" data-queue-pair>Pair account</button>`:`<button type="button" class="button secondary" data-queue-signup>Create account</button><button type="button" class="button" data-queue-signin>Sign in</button>`}</div>`);
 $("[data-close-modal-secondary]").onclick=closeModal;
 async function run(action,button){
  const feedback=$("#queueFeedback");button.disabled=true;
  try{
   const result=await action();
   if(result?.confirmationRequired){feedback.textContent="Check your email, confirm the account, then return and sign in.";return;}
   closeModal();render();if(!includedCloudQueue.snapshot().paired&&includedCloudQueue.snapshot().signedIn)openCloudDishAccount();else void syncIncludedDishQueue();
  }catch(e){feedback.textContent=e.message||"Could not connect; try again.";}finally{if(button.isConnected)button.disabled=false;}
 }
 const signIn=$("[data-queue-signin]"),signUp=$("[data-queue-signup]"),pair=$("[data-queue-pair]"),signOut=$("[data-queue-signout]");
 if(signIn)signIn.onclick=()=>run(()=>includedCloudQueue.signIn($("#queueEmail").value.trim(),$("#queuePassword").value),signIn);
 if(signUp)signUp.onclick=()=>run(()=>includedCloudQueue.signUp($("#queueEmail").value.trim(),$("#queuePassword").value),signUp);
 if(pair)pair.onclick=()=>run(()=>includedCloudQueue.pair($("#queuePairCode").value),pair);
 if(signOut)signOut.onclick=async()=>{await includedCloudQueue.signOut();closeModal();render();openCloudDishAccount();};
}
function automaticDishImageMarkup(item){
 const job=automaticDishImages.state(item);
 if(!job)return "";
 const message=job.status==="ready"&&job.source==="manual"?"Attached finished-dish image · saved on this device.":job.status==="ready"&&job.source==="included"?"Included ChatGPT finished-dish preview · visually checked; saved on this device.":DISH_IMAGE_STATUS[job.status];
 return `<div class="dish-image-tools"><p class="dish-image-status" data-dish-image-status="${esc(job.status)}" role="status">${esc(message)}</p>${job.status!=="ready"?`<button type="button" class="button secondary" data-dish-prompt="${esc(item.id)}">Copy image prompt</button><label class="form-field dish-image-upload">Attach matching finished-dish image<input type="file" accept="image/jpeg,image/png,image/webp" data-dish-upload="${esc(item.id)}" /><small>Use an image you created or have permission to use. Confirm visually that it shows the listed cooked dish; it stays on this device.</small></label>`:""}</div>`;
}

function dishImageQueueMarkup(){
 const jobs=automaticDishImages.requests();
 return `<details class="surface dish-image-queue" ${jobs.length?"open":""} data-dish-queue>
  <summary><strong>Finished-dish image requests</strong> <span data-dish-queue-count="${jobs.length}">${jobs.length} pending on this device</span></summary>
  <p>Local opt-in requests on this device. Connect the cross-device queue above to upload them securely for browser-independent ChatGPT processing; wait for cloud confirmation before closing the browser. No paid generation is enabled.</p>
  ${jobs.length?jobs.map(job=>`<article class="dish-image-queue-row" data-dish-queue-job="${esc(job.recipeId)}"><h3>${esc(job.name)}</h3><p>${esc(DISH_IMAGE_STATUS[job.status]||DISH_IMAGE_STATUS.queued)}</p><label class="form-field">Exact image request<textarea readonly rows="3" data-dish-request-json="${esc(job.recipeId)}">${esc(JSON.stringify({recipeId:job.recipeId,requestKey:job.requestKey,prompt:job.prompt}))}</textarea></label><button class="button secondary" type="button" data-dish-import="${esc(job.recipeId)}">Import included ChatGPT image</button></article>`).join(""):'<p data-dish-queue-empty>No opted-in draft image requests are pending in this device’s current recipe collection.</p>'}
 </details>`;
}
async function normalizeIncludedImage(data){
 if(typeof data!=="string"||data.length>2_800_000)throw Error("Image too large");
 const matched=data.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/);if(!matched)throw Error("Invalid image");
 const bytes=Uint8Array.from(atob(matched[2]),c=>c.charCodeAt(0));
 const bitmap=await createImageBitmap(new Blob([bytes],{type:"image/"+matched[1]}));
 try{
  if(bitmap.width<200||bitmap.height<200)throw Error("Image too small");
  const scale=Math.min(1,900/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement("canvas");
  canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
  canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);
  return canvas.toDataURL("image/webp",0.82);
 }finally{bitmap.close();}
}
function openIncludedImageImport(id){
 const job=automaticDishImages.requests().find(r=>r.recipeId===id);
 if(!job){toast("This image request is no longer pending");return;}
 openModal(`<h2>Import included ChatGPT image</h2><p>${esc(job.name)} · private local preview</p><p>Paste the generated result JSON containing recipeId, requestKey and an image data URL. Only a completed image that visually matches this exact dish should be attached.</p><label class="form-field">Generated result JSON<textarea id="includedDishResult" rows="5" placeholder="Paste result JSON"></textarea></label><label class="form-field dish-image-optin"><span><input type="checkbox" id="includedDishConfirmed"/> I checked the finished image against the listed ingredients and cooking method.</span></label><div class="modal-actions"><button type="button" class="button secondary" data-close-modal-secondary>Cancel</button><button type="button" class="button" data-import-included-result>Attach included image</button></div>`);
 $("[data-close-modal-secondary]").onclick=closeModal;
 $("[data-import-included-result]").onclick=async()=>{
  const button=$("[data-import-included-result]");
  if(!$("#includedDishConfirmed").checked){toast("Confirm the visual match first");return;}
  button.disabled=true;
  try{
   const raw=$("#includedDishResult").value;if(raw.length>2_850_000)throw Error();
   const result=JSON.parse(raw);
   if(result.recipeId!==job.recipeId||result.requestKey!==job.requestKey)throw Error();
   result.image=await normalizeIncludedImage(result.image);
   if(!await automaticDishImages.acceptIncludedResult(result))throw Error();
   closeModal();render();toast("Included ChatGPT image attached to the exact recipe");
  }catch{toast("This result is invalid, stale, already processed, or could not be saved. Check the exact request and image.");}
  finally{if(button.isConnected)button.disabled=false;}
 };
}

const save = () => {
  persistLocalState();
  cloudSync.scheduleSave();
};

function keepRollingMealPlanComplete() {
  if (!normalizeSeniorPlan(state)) return false;
  save();
  return true;
}

const STORE_SOURCES = {
  marketplace: "https://themarketplace.com.ph/our-stores",
  sm: "https://smmarkets.ph/store-hours",
  landers: "https://www.landers.ph/store",
  robinsons: "https://www.robinsonssupermarket.com.ph/"
};

const SOUTH_STAPLES = ["rolled oats","brown rice","egg","broccoli","cabbage","carrot","cauliflower","cucumber","eggplant","green beans","sitaw","kalabasa","kamote","patola","pechay","sayote","potato","zucchini","ripe banana","ripe papaya","ripe pear","button mushrooms","fresh ginger","firm tofu","skinless chicken breast","lean ground chicken","boneless tilapia fillet","boneless bangus fillet","olive oil","bihon noodles","misua noodles","sotanghon noodles","rice flour","cornstarch","drinking water"];
const STORES = [
  {id:"sm-southmall",name:"SM Supermarket — Southmall",address:"SM Southmall, Alabang-Zapote Road, Las Piñas",lat:14.4333,lng:121.0106,hours:"Confirm holiday and store hours",source:"https://smmarkets.ph/store-hours",items:SOUTH_STAPLES},
  {id:"robinsons-las-pinas",name:"Robinsons Supermarket — Las Piñas",address:"Robinsons Place Las Piñas, Alabang-Zapote Road, Talon Tres",lat:14.44361,lng:120.99861,hours:"Confirm holiday and store hours",source:"https://www.robinsonssupermarket.com.ph/find-a-store",items:SOUTH_STAPLES},
  {id:"landers-alabang-west",name:"Landers Superstore — Alabang West",address:"Daang Hari Road, Las Piñas",lat:14.41482,lng:121.01687,hours:"Membership required · confirm hours",source:"https://www.landers.ph/store",items:SOUTH_STAPLES},
  {
    id: "marketplace-central-square",
    name: "The Marketplace — Central Square",
    address: "Basement 1, Central Square, Bonifacio High Street, Taguig",
    lat: 14.5509,
    lng: 121.0512,
    hours: "9:00 AM–10:00 PM",
    source: STORE_SOURCES.marketplace,
    items: ["rolled oats", "almond milk", "chia seeds", "mixed berries", "honey", "greek yogurt", "granola", "quinoa", "chickpeas", "cucumber", "cherry tomatoes", "olive oil", "rice vinegar", "feta cheese", "red lentils", "carrot", "celery stalk", "onion", "garlic", "vegetable broth", "cumin", "salmon fillet", "broccoli", "zucchini", "sweet potato", "fresh parsley", "firm tofu", "brown rice", "bell pepper", "soy sauce", "sesame oil", "ginger", "apple", "peanut butter", "hummus"]
  },
  {
    id: "sm-supermarket-aura",
    name: "SM Supermarket — Aura",
    address: "SM Aura Premier, 26th Street, Bonifacio Global City, Taguig",
    lat: 14.5467,
    lng: 121.0548,
    hours: "9:00 AM–9:00 PM",
    source: STORE_SOURCES.sm,
    items: ["rolled oats", "almond milk", "chia seeds", "mixed berries", "honey", "egg", "spinach", "bell pepper", "onion", "olive oil", "greek yogurt", "granola", "quinoa", "chickpeas", "cucumber", "cherry tomatoes", "rice vinegar", "feta cheese", "chicken breast", "whole-wheat tortilla", "lettuce", "tomato", "red lentils", "carrot", "celery stalk", "garlic", "vegetable broth", "cumin", "salmon fillet", "broccoli", "zucchini", "sweet potato", "fresh parsley", "firm tofu", "brown rice", "soy sauce", "ginger", "apple", "peanut butter", "hummus"]
  },
  {
    id: "marketplace-uptown",
    name: "The Marketplace — Uptown Mall",
    address: "Lower Ground Floor, Uptown Mall, 36th Street, BGC, Taguig",
    lat: 14.5568,
    lng: 121.0535,
    hours: "10:00 AM–10:00 PM weekdays",
    source: STORE_SOURCES.marketplace,
    items: ["rolled oats", "almond milk", "chia seeds", "mixed berries", "honey", "greek yogurt", "granola", "quinoa", "chickpeas", "cucumber", "cherry tomatoes", "olive oil", "rice vinegar", "feta cheese", "chicken breast", "whole-wheat tortilla", "lettuce", "tomato", "red lentils", "carrot", "celery stalk", "onion", "garlic", "vegetable broth", "cumin", "salmon fillet", "broccoli", "zucchini", "sweet potato", "fresh parsley", "firm tofu", "brown rice", "bell pepper", "soy sauce", "sesame oil", "ginger", "apple", "peanut butter", "hummus"]
  },
  {
    id: "landers-bgc",
    name: "Landers Superstore — BGC",
    address: "Uptown Palazzo, 9th Avenue corner 36th Street, BGC, Taguig",
    lat: 14.5575,
    lng: 121.0542,
    hours: "9:00 AM–9:00 PM",
    source: STORE_SOURCES.landers,
    items: ["rolled oats", "almond milk", "chia seeds", "mixed berries", "honey", "egg", "spinach", "bell pepper", "onion", "olive oil", "greek yogurt", "granola", "quinoa", "chickpeas", "cucumber", "cherry tomatoes", "rice vinegar", "feta cheese", "chicken breast", "whole-wheat tortilla", "lettuce", "tomato", "red lentils", "carrot", "celery stalk", "garlic", "vegetable broth", "cumin", "salmon fillet", "broccoli", "zucchini", "sweet potato", "fresh parsley", "firm tofu", "brown rice", "soy sauce", "sesame oil", "ginger", "apple", "peanut butter", "hummus", "pine nuts", "parmesan", "pesto"]
  },
  {
    id: "marketplace-venice",
    name: "The Marketplace — Venice Grand Canal",
    address: "Ground Floor, Venice Grand Canal Mall, McKinley Hill, Taguig",
    lat: 14.5349,
    lng: 121.0501,
    hours: "8:00 AM–10:00 PM Mon–Thu",
    source: STORE_SOURCES.marketplace,
    items: ["rolled oats", "almond milk", "honey", "egg", "spinach", "bell pepper", "onion", "olive oil", "greek yogurt", "granola", "quinoa", "chickpeas", "cucumber", "cherry tomatoes", "rice vinegar", "chicken breast", "whole-wheat tortilla", "lettuce", "tomato", "red lentils", "carrot", "celery stalk", "garlic", "vegetable broth", "cumin", "salmon fillet", "broccoli", "zucchini", "sweet potato", "fresh parsley", "firm tofu", "brown rice", "soy sauce", "ginger", "apple", "peanut butter", "hummus"]
  },
  {
    id: "robinsons-easymart-mckinley",
    name: "Robinsons Easymart — McKinley",
    address: "McKinley Hill, Fort Bonifacio, Taguig",
    lat: 14.5358,
    lng: 121.0483,
    hours: "Store hours vary",
    source: STORE_SOURCES.robinsons,
    items: ["rolled oats", "almond milk", "honey", "egg", "spinach", "bell pepper", "onion", "olive oil", "greek yogurt", "granola", "quinoa", "chickpeas", "cucumber", "cherry tomatoes", "rice vinegar", "chicken breast", "lettuce", "tomato", "red lentils", "carrot", "celery stalk", "garlic", "vegetable broth", "cumin", "broccoli", "zucchini", "sweet potato", "fresh parsley", "firm tofu", "brown rice", "soy sauce", "ginger", "apple", "peanut butter", "hummus"]
  }
].map((store) => ({ ...store, itemKeys: new Set(store.items.map(normName)) }));

let plannerMode = typeof window !== "undefined" && window.matchMedia?.("(max-width: 650px)").matches ? "day" : "week";
let weekOffset = 0;
let dayDate = todayISO();
let recipeQuery = "";
let mealRankFilters = {query:"",role:"all",diet:"all",occasion:"all"};
let mealRankArchiveOpen = false;
let recipeCat = "all";
let recipeCollection = "senior";
let recipeKind = "all";
let recipeOccasion = "all";
let recipeNoMilk = false;
let storeSort = "nearest";
const grocerySections = {
  toBuy: true,
  covered: true,
  ingredients: true
};
const mealViz = {
  yaw: -0.62,
  pitch: -0.24,
  zoom: 720,
  autoRotate: !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  filter: "all",
  selectedKey: "root",
  raf: 0,
  resizeObserver: null,
  hitNodes: [],
  images: new Map(),
  drag: null
};
let userLocation = {...EMPTY_LOCATION};
let activeLocationRequest = null;
let locationExpiryTimer = null;
let locationAttempted = false;
let locationMessage = "Choose your device location or a landmark; no default location is assumed.";
let inventoryScope = "reviewed";
const NEW_YEAR_PREFS_KEY="nourishplan.media-noche.v1";
let newYearPrefs=newYearSettings();
try{newYearPrefs=newYearSettings(JSON.parse(localStorage.getItem(NEW_YEAR_PREFS_KEY)||"{}"));}catch{}
let newYearRankingCourse="all";
function saveNewYearPrefs(){try{localStorage.setItem(NEW_YEAR_PREFS_KEY,JSON.stringify(newYearPrefs));}catch{}}

const BIRTHDAY_PREFS_KEY="nourishplan.birthday.v1";
let birthdayPrefs=birthdaySettings();
try{birthdayPrefs=birthdaySettings(JSON.parse(localStorage.getItem(BIRTHDAY_PREFS_KEY)||"{}"));}catch{}
function saveBirthdayPrefs(){try{localStorage.setItem(BIRTHDAY_PREFS_KEY,JSON.stringify(birthdayPrefs));}catch{}}
const LOCATION_SAMPLE_WINDOW_MS = 15000;

const NAV = [
  { key: "planner", path: "/planner", label: "Planner", icon: "ph-calendar-blank" },
  { key: "new-years-eve", path: "/new-years-eve", label: "New Year’s Eve", icon: "ph-star" },
  { key: "birthday", path: "/birthday", label: "Birthday Plan", icon: "ph-cake" },
  { key: "daily-wellness", path: "/daily-wellness", label: "Meals + Exercises", icon: "ph-heartbeat" },
  { key: "meal-map", path: "/planner/visualization", label: "3D Meal Map", icon: "ph-cube" },
  { key: "recipes", path: "/recipes", label: "Recipes", icon: "ph-bowl-food" },
  { key: "meal-ranking", path: "/meal-ranking", label: "Meal Rankings", icon: "ph-trophy" },
  { key: "salad-ranking", path: "/salad-ranking", label: "Salad Rankings", icon: "ph-list-checks" },
  { key: "inventory", path: "/inventory", label: "Inventory", icon: "ph-archive" },
  { key: "grocery", path: "/grocery", label: "Grocery", icon: "ph-shopping-cart-simple" },
  { key:"grocery-guide", path:"/grocery-guide", label:"Grocery Guide", icon:"ph-list-checks" },
  { key: "stores", path: "/stores", label: "Nearby Stores", icon: "ph-map-pin" }
];

function recipeById(id) {
  return state.recipes.find((item) => item.id === id) || null;
}

function recipePath(item) {
  return `/recipes/${slugify(item.name)}-${item.id}`;
}

function planFor(date) {
  return state.plan[date] || {};
}

function adjacentDates(date) {
  return [-1, 1].map((offset) => {
    const adjacent = dateFromISO(date);
    adjacent.setDate(adjacent.getDate() + offset);
    return isoOf(adjacent);
  });
}

function hasAdjacentMeal(date, recipeId) {
  return adjacentDates(date).some((adjacent) => Object.values(planFor(adjacent)).includes(recipeId));
}

function setPlannedMeal(date, meal, recipeId, successMessage = "Meal planned") {
  const item = recipeById(recipeId);
  if (!item) return false;
  if (!isSeniorMealCandidate(item) || item.cat !== meal) {
    toast("Choose a reviewed reflux-conscious standalone recipe for this meal type");
    return false;
  }
  if (hasAdjacentMeal(date, recipeId)) {
    toast(`Choose another meal — ${item.name} is already planned on an adjacent day`);
    return false;
  }
  if (!state.plan[date]) state.plan[date] = {};
  state.plan[date][meal] = recipeId;
  state.rankedPlanManual ||= {}; state.rankedPlanManual[date] ||= {}; state.rankedPlanManual[date][meal] = recipeId;
  if(state.rankedPlanAuto?.[date]) delete state.rankedPlanAuto[date][meal];
  save();
  closeModal();
  render();
  toast(successMessage);
  void nearbyDining.refreshForMeal();
  return true;
}

const MEAL_ALTERNATIVE_RULES = [
  { key: "diabetes", label: "Diabetic-friendly alternative" },
  { key: "hummus", term: "hummus", label: "Hummus-free alternative" },
  { key: "turkey", term: "turkey", label: "Turkey-free alternative" },
  ...PREFERENCE_RULES
];

function recipeContainsTerm(item, term) {
  const searchText = [item?.name, ...(item?.aliases || []), ...(item?.ingredients || []).map((ingredient) => ingredient.name)]
    .map(recipeNameKey)
    .join(" ");
  return searchText.includes(recipeNameKey(term));
}

function mealAlternativeFor(date, meal, currentItem, term) {
  if (!recipeContainsTerm(currentItem, term)) return null;
  const blocked = new Set([
    currentItem.id,
    ...Object.values(planFor(date)),
    ...adjacentDates(date).flatMap((adjacent) => Object.values(planFor(adjacent)))
  ]);
  const category = state.recipes.filter((item) => isSeniorMealCandidate(item) && item.cat === meal && !recipeContainsTerm(item, term) && !blocked.has(item.id));
  const candidates = category;
  if (!candidates.length) return null;
  const hash = `${date}|${meal}|${term}`.split("").reduce((total, character) => total + character.charCodeAt(0), 0);
  return candidates.sort((a, b) => a.name.localeCompare(b.name))[hash % candidates.length];
}

function renderMealAlternatives(date, meal, currentItem) {
  return MEAL_ALTERNATIVE_RULES.map((rule) => {
    const alternative = rule.key === "diabetes"
      ? diabeticAlternativeFor({ date, meal, currentItem, recipes: state.recipes.filter(isSeniorMealCandidate), plan: state.plan })
      : rule.matches ? preferenceAlternativeFor({date,meal,currentItem,recipes:state.recipes,plan:state.plan,rule}) : mealAlternativeFor(date, meal, currentItem, rule.term);
    if (rule.key === "diabetes" && currentItem && !isDiabeticFriendlyRecipe(currentItem) && !alternative) {
      return `<p class="diabetes-alternative-unavailable" role="status">No diabetic-friendly ${MEAL_LABEL[meal].toLowerCase()} alternative is available without repeating a nearby meal.</p>`;
    }
    if (!alternative) return rule.matches?.(currentItem) ? `<p class="diabetes-alternative-unavailable">No eligible ${esc(rule.label.toLowerCase())} without repeating an adjacent meal. Choose another reviewed recipe.</p>` : "";
    return `<button class="meal-alternative ${rule.key}-alternative" type="button" data-use-meal-alternative="${date}|${meal}|${alternative.id}|${rule.key}" data-alternative-kind="${rule.key}" aria-label="Use ${rule.label.toLowerCase()} ${esc(alternative.name)}">
      ${recipeVisualMarkup(alternative, "", { mini: true })}<span><small>${rule.label}</small><strong>${esc(alternative.name)}</strong>${rule.key === "diabetes" || rule.matches ? `<span class="alternative-nutrition">${alternative.cal} kcal · ${fmtPeso(mealCostPeso(alternative))} est. · Swap meal${rule.key==="milk"?" · Check packaged food labels":""}</span>` : ""}</span>${icon("ph-swap")}
    </button>`;
  }).join("");
}

function calendarRecipesFor(date, meal) {
  const names = calendarMealNamesForDate(date)[meal] || [];
  const seen = new Set();
  return names.map((name) => state.recipes.find((item) => item.name === name || (item.aliases || []).includes(name)))
    .filter((item) => {
      if (!isSeniorMealCandidate(item) || seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
}

function renderCalendarMealOptions(date, meal, primaryRecipeId = null) {
  const items = calendarRecipesFor(date, meal).filter((item) => item.id !== primaryRecipeId);
  if (!items.length) return "";
  return `<button class="calendar-meal-trigger" type="button" data-calendar-options="${date}|${meal}" aria-label="View ${items.length} Google Calendar meal ${items.length === 1 ? "option" : "options"} for ${MEAL_LABEL[meal]} on ${fmtLong(date)}">
    ${icon("ph-calendar-check")}<span>${items.length} calendar ${items.length === 1 ? "option" : "options"}</span>${icon("ph-caret-right")}
  </button>`;
}

function calendarRecipeCountForDates(dates) {
  const ids = new Set();
  dates.forEach((date) => MEALS.forEach((meal) => calendarRecipesFor(date, meal).forEach((item) => ids.add(item.id))));
  return ids.size;
}

function calendarMealPickerModal(date, meal) {
  const items = calendarRecipesFor(date, meal);
  const currentId = planFor(date)[meal];
  openModal(`<h2>Calendar meals · ${fmtDow(date)} ${fmtDate(date)}</h2><p class="modal-subtitle">Choose the ${MEAL_LABEL[meal].toLowerCase()} that should count toward your plan. Other calendar meals remain available here.</p>
    <div class="calendar-picker-list">${items.map((item) => `<button class="calendar-picker-row ${item.id === currentId ? "selected" : ""}" type="button" data-use-calendar-recipe="${item.id}" ${item.id === currentId ? "disabled" : ""}>
      ${recipeVisualMarkup(item, "", { mini: true })}<span><strong>${esc(item.name)}</strong><small>${item.cal} kcal · ${fmtPeso(mealCostPeso(item))} est. · ${item.time} min${item.id === currentId ? " · Currently planned" : ""}</small></span>${item.id === currentId ? icon("ph-check-circle") : icon("ph-arrow-right")}
    </button>`).join("")}</div>`);
  $$('[data-use-calendar-recipe]').forEach((button) => button.addEventListener("click", () => {
    setPlannedMeal(date, meal, button.dataset.useCalendarRecipe, `${MEAL_LABEL[meal]} updated from Google Calendar`);
  }));
}

function dayCalories(date) {
  return MEALS.reduce((total, meal) => {
    const item = recipeById(planFor(date)[meal]);
    return total + (item ? Number(item.cal) || 0 : 0);
  }, 0);
}

function dayCost(date) {
  return MEALS.reduce((total, meal) => total + mealCostPeso(recipeById(planFor(date)[meal])), 0);
}

function weekNeeds(dates = weekDates(weekOffset)) {
  const map = {};
  dates.forEach((date) => {
    MEALS.forEach((meal) => {
      const item = recipeById(planFor(date)[meal]);
      if (!item || !isCuratedSeniorRecipe(item)) return;
      item.ingredients.forEach((ingredient) => {
        const key = keyOf(ingredient.name, ingredient.unit);
        if (!map[key]) map[key] = { name: ingredient.name, unit: normUnit(ingredient.unit), need: 0 };
        map[key].need += Number(ingredient.qty) || 0;
      });
    });
  });
  return map;
}

function inventoryByKey() {
  return state.inventory.reduce((map, item) => {
    const key = keyOf(item.name, item.unit);
    map[key] = (map[key] || 0) + (Number(item.qty) || 0);
    return map;
  }, {});
}

function groceryData() {
  const dates = weekDates(weekOffset);
  const needs = weekNeeds(dates);
  const have = inventoryByKey();
  const toBuy = [];
  const covered = [];
  allRecipeIngredients(state.recipes.filter(isCuratedSeniorRecipe)).forEach((ingredient) => {
    const weeklyNeed = needs[ingredient.key];
    const need = round1(weeklyNeed?.need || 0);
    const onHand = round1(have[ingredient.key] || 0);
    const planned = need > 0;
    const coveredByInventory = onHand >= need;
    const buy = round1(Math.max(0, need - onHand));
    const row = {
      ...ingredient,
      need,
      have: onHand,
      buy,
      planned
    };
    if (planned) (coveredByInventory ? covered : toBuy).push(row);
  });
  return { dates, toBuy, covered };
}

function distanceTo(store) {
  return locationIsUsable(userLocation) ? haversineKm(userLocation, store) : NaN;
}

function formatDistance(distance) {
  if (!Number.isFinite(distance)) return "Distance unavailable";
  return distance < 0.1 ? "~0.1 km or less" : `~${distance.toFixed(1)} km`;
}

function storeHas(store, itemName) {
  const n = normName(itemName);
  const equivalents={"cooked brown rice":"brown rice","skinless chicken breast":"chicken breast","boneless salmon fillet":"salmon fillet","kamote":"sweet potato","ripe banana":"banana","fresh ginger":"ginger","fresh parsley":"fresh parsley","ripe pear":"pear","sayote":"chayote","pechay":"bok choy"};
  return store.itemKeys.has(n) || (equivalents[n] && store.itemKeys.has(equivalents[n]));
}

function isReviewedExtra(item) { return ingredientGuidance(item.name).status === "reviewed" && !isOptionalHerb(item.name); }
function reviewedExtras() { return state.extras.filter(isReviewedExtra); }

function groceryItemsForCoverage() {
  const { toBuy } = groceryData();
  return [...toBuy, ...reviewedExtras().map((item) => ({ ...item, key: `x:${item.id}` }))];
}

function storeCoverage(store) {
  const items = groceryItemsForCoverage();
  const available = items.filter((item) => storeHas(store, item.name));
  return {
    available,
    missing: items.filter((item) => !storeHas(store, item.name)),
    count: available.length,
    total: items.length
  };
}

function storesForItem(itemName) {
  return STORES
    .filter((store) => storeHas(store, itemName))
    .map((store) => ({ ...store, distance: distanceTo(store), coverage: storeCoverage(store) }))
    .sort((a, b) => a.distance - b.distance);
}

function rankedStores() {
  const rows = STORES.map((store) => ({
    ...store,
    distance: distanceTo(store),
    coverage: storeCoverage(store)
  }));
  if (storeSort === "nearest") return rows.sort((a, b) => locationIsUsable(userLocation) ? a.distance - b.distance : a.name.localeCompare(b.name));
  if (storeSort === "coverage") {
    return rows.sort((a, b) => b.coverage.count - a.coverage.count || a.distance - b.distance);
  }
  return rows.sort((a, b) => {
    const aRatio = a.coverage.total ? a.coverage.count / a.coverage.total : 0;
    const bRatio = b.coverage.total ? b.coverage.count / b.coverage.total : 0;
    return bRatio - aRatio || a.distance - b.distance;
  });
}

function groceryItemPath(item) {
  return `/grocery/${slugify(item.name)}`;
}

function directionsUrl(store) {
  const parameters = new URLSearchParams({
    api: "1",
    destination: `${store.name}, ${store.address}`,
    travelmode: "driving",
    dir_action: "navigate"
  });
  if (locationIsUsable(userLocation)) {
    parameters.set("origin", `${userLocation.lat},${userLocation.lng}`);
  }
  return `https://www.google.com/maps/dir/?${parameters.toString()}`;
}

function routeState() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  if (path === "/") return { section: "planner", canonical: "/planner" };
  if (path === "/planner") return { section: "planner" };
  if (path === "/new-years-eve") return { section: "new-years-eve" };
  if (path === "/birthday") return { section: "birthday" };
  if (path === "/daily-wellness") return { section: "daily-wellness" };
  if (path === "/planner/visualization") return { section: "meal-map" };
  if (path === "/meal-ranking") return { section: "meal-ranking" };
  if (path === "/salad-ranking") return { section: "salad-ranking" };
  if (path === "/recipes") return { section: "recipes" };
  if (path.startsWith("/recipes/")) {
    const segment = decodeRouteSegment(path.split("/")[2] || "");
    if (segment === null) return { section: "not-found" };
    const item = state.recipes.find((recipeItem) => segment.endsWith(recipeItem.id))
      || state.recipes.find((recipeItem) => slugify(recipeItem.name) === segment);
    return { section: "recipes", detail: "recipe", item };
  }
  if (path === "/inventory") return { section: "inventory" };
  if (path === "/grocery") return { section: "grocery" };
  if(path==="/grocery-guide") return {section:"grocery-guide"};
  if (path.startsWith("/grocery/")) {
    const slug = decodeRouteSegment(path.split("/")[2] || "");
    if (slug === null) return { section: "not-found" };
    const candidates = [...groceryData().toBuy, ...reviewedExtras()];
    const item = candidates.find((candidate) => slugify(candidate.name) === slug);
    return { section: "grocery", detail: "grocery-item", item, slug };
  }
  if (path === "/stores") return { section: "stores" };
  if (path.startsWith("/stores/")) {
    const id = decodeRouteSegment(path.split("/")[2] || "");
    if (id === null) return { section: "not-found" };
    return { section: "stores", detail: "store", item: STORES.find((store) => store.id === id) };
  }
  return { section: "not-found" };
}

function navigate(path, { replace = false } = {}) {
  if (replace) history.replaceState({}, "", path);
  else history.pushState({}, "", path);
  document.body.classList.remove("mobile-nav-open");
  render();
  window.scrollTo({ top: 0, behavior: "instant" });
  if(path.startsWith("/new-years-eve#")||path.startsWith("/birthday#")||path.startsWith("/grocery#")||path.startsWith("/inventory#")){const id=path.split("#")[1];document.getElementById?.(id)?.scrollIntoView?.({block:"start"});}
}

function pageTitle(route) {
  if (route.detail === "recipe" && route.item) return `${route.item.name} — NourishPlan`;
  if (route.detail === "grocery-item" && route.item) return `${route.item.name} near you — NourishPlan`;
  if (route.detail === "store" && route.item) return `${route.item.name} — NourishPlan`;
  const current = NAV.find((item) => item.key === route.section);
  return `${current ? current.label : "NourishPlan"} — NourishPlan`;
}

function icon(name, extra = "") {
  return `<i class="ph ${name} ${extra}" aria-hidden="true"></i>`;
}

function shell(route, body) {
  const accountLabel = cloudStatus.email || "Sign in to sync";
  const accountInitials = cloudStatus.email
    ? cloudStatus.email.split("@")[0].split(/[._-]+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase()
    : "NP";
  const utility = `
    <div class="utility-nav">
      <button class="nav-link" type="button" data-settings>${icon("ph-gear")}<span>Settings</span></button>
      <a class="nav-link" href="https://healthy-recipes-murex.vercel.app/" target="_blank" rel="noreferrer">${icon("ph-question")}<span>Help & support</span></a>
    </div>`;
  return `
    <a class="skip-to-content" href="#mainContent">Skip to main content</a>
    <div class="app-shell">
      <aside class="sidebar" aria-label="Primary navigation">
        <a class="brand" href="/planner" data-route>
          <img src="/favicon.svg" alt="" aria-hidden="true" />
          <span><span class="brand-title">NourishPlan</span><span class="brand-subtitle">Healthy Recipes & Meal Planner</span></span>
        </a>
        <nav class="primary-nav">
          ${NAV.map((item) => `<a class="nav-link ${route.section === item.key ? "active" : ""}" href="${item.path}"${route.section === item.key ? ' aria-current="page"' : ""} data-route>${icon(item.icon)}<span>${item.label}</span></a>`).join("")}
        </nav>
        ${utility}
        <button class="sidebar-profile" type="button" data-cloud-account aria-label="Open cloud sync settings">
          <span class="avatar">${esc(accountInitials)}</span>
          <span class="sidebar-profile-copy"><strong data-cloud-email>${esc(accountLabel)}</strong><small data-cloud-status>${esc(cloudStatus.message)}</small></span>
          <span class="cloud-indicator ${esc(cloudStatus.phase)}" data-cloud-indicator aria-hidden="true"></span>
        </button>
      </aside>
      <button class="mobile-overlay" type="button" aria-label="Close navigation" data-close-nav></button>
      <section class="main-shell">
        <header class="topbar">
          <button class="icon-button mobile-menu-button" type="button" aria-label="Open navigation" data-open-nav>${icon("ph-list")}</button>
          <a class="mobile-brand" href="/planner" data-route><img src="/favicon.svg" alt="" /><span>NourishPlan</span></a>
          <label class="global-search">${icon("ph-magnifying-glass")}<input id="globalSearch" type="search" aria-label="Search recipes, ingredients and meals" placeholder="Search recipes, ingredients, meals…" /><span class="search-key">⌘ K</span></label>
          ${route.section === "planner" || route.section === "meal-map" ? `<div class="topbar-actions"><button class="icon-button" type="button" aria-label="Notifications">${icon("ph-bell")}</button><span class="today-date">${fmtDateWithYear()}</span></div>` : ""}
        </header>
        <main class="content" id="mainContent" tabindex="-1">${["planner", "daily-wellness", "meal-map", "recipes"].includes(route.section) || route.detail === "recipe" ? `${nearbyDining.renderControls()}<p class="recipe-visual-note">Food previews are AI-generated recipe illustrations, where reviewed; small amounts of herbs may not be visible. Custom or changed recipes may need image review. Follow the written ingredients. Restaurant suggestions are not reflux or medical recommendations; confirm preparation, ingredients, salt, fat and personal tolerance before ordering.</p>` : ""}${body}</main>
      </section>
    </div>`;
}

function render() {
  cleanupMealVisualization();
  keepRollingMealPlanComplete();
  const route = routeState();
  if (route.canonical) {
    navigate(route.canonical + window.location.search + window.location.hash, { replace: true });
    return;
  }
  document.title = pageTitle(route);
  let body = "";
  if (route.detail === "recipe") body = renderRecipeDetail(route.item);
  else if (route.detail === "grocery-item") body = renderGroceryItem(route.item, route.slug);
  else if (route.detail === "store") body = renderStoreDetail(route.item);
  else if (route.section === "planner") body = renderPlanner();
  else if (route.section === "new-years-eve") body = renderNewYearPlan();
  else if (route.section === "birthday") body = renderBirthdayPlan();
  else if (route.section === "daily-wellness") body = renderDailyWellness();
  else if (route.section === "meal-map") body = renderMealVisualization();
  else if (route.section === "meal-ranking") body = renderMealRanking();
  else if (route.section === "salad-ranking") body = renderSaladRanking();
  else if (route.section === "recipes") body = renderRecipes();
  else if (route.section === "inventory") body = renderInventory();
  else if (route.section === "grocery") body = renderGrocery();
  else if (route.section === "grocery-guide") body = renderGroceryGuide();
  else if (route.section === "stores") body = renderStores();
  else body = renderNotFound();
  $("#app").innerHTML = shell(route, body);
  wire(route);
  $("[data-cloud-dish-account]")?.addEventListener("click",openCloudDishAccount);
  $("[data-cloud-dish-refresh]")?.addEventListener("click",()=>void syncIncludedDishQueue());
  $$("[data-cloud-dish-view]").forEach(button=>button.addEventListener("click",async()=>{
   try{const image=await includedCloudQueue.getImage(button.dataset.cloudDishView);if(!image)throw Error();const item=includedCloudQueue.snapshot().rows.find(r=>r.request_hash===button.dataset.cloudDishView);
    openModal(`<h2>${esc(item?.recipe_name||"Finished dish")}</h2><img class="dish-cloud-image" alt="AI-generated finished dish" src="${esc(image)}"/><p>Included ChatGPT finished-dish preview. Not a measured serving or a nutrition assessment.</p><div class="modal-actions"><button type="button" class="button" data-close-modal-secondary>Done</button></div>`);$("[data-close-modal-secondary]").onclick=closeModal;
   }catch{toast("The image could not be loaded. Try again.");}
  }));
  $$("[data-cloud-dish-cancel]").forEach(button=>button.addEventListener("click",async()=>{if(!window.confirm("Cancel this exact pending cloud image request?"))return;try{if(await includedCloudQueue.cancel(button.dataset.cloudDishCancel))toast("Cloud request cancelled");}catch{toast("Could not cancel request");}}));
  $$("[data-cloud-dish-remove]").forEach(button=>button.addEventListener("click",async()=>{if(!window.confirm("Remove this completed or cancelled request from the cloud queue? Local attached copies may remain."))return;try{if(await includedCloudQueue.remove(button.dataset.cloudDishRemove))toast("Cloud request removed");}catch{toast("Could not remove request");}}));
  $$("[data-dish-import]").forEach(button=>button.addEventListener("click",()=>openIncludedImageImport(button.dataset.dishImport)));
  $$("[data-dish-prompt]").forEach(button=>button.addEventListener("click",async()=>{
   const prompt=automaticDishImages.prompt(recipeById(button.dataset.dishPrompt));if(!prompt)return;
   try{await navigator.clipboard.writeText(prompt);toast("Image prompt copied. Paste it into ChatGPT image generation.");}
   catch{openModal(`<h2>Finished-dish image prompt</h2><p>Copy this prompt into ChatGPT image generation.</p><textarea readonly class="dish-prompt-text">${esc(prompt)}</textarea>`);}
  }));
  $$("[data-dish-upload]").forEach(input=>input.addEventListener("change",async()=>{
   const item=recipeById(input.dataset.dishUpload),file=input.files?.[0];if(!file)return;
   if(!item||!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>8_000_000){toast("Choose a JPEG, PNG or WebP under 8 MB");return;}
   if(!window.confirm("Does this image show the finished dish using the listed ingredients and cooking method?")){input.value="";return;}
   // Snapshot the exact recipe before asynchronous image decoding.
   const snapshot=JSON.parse(JSON.stringify(item));
   let bitmap;
   try{
    bitmap=await createImageBitmap(file);
    if(bitmap.width<200||bitmap.height<200)throw Error();
    const scale=Math.min(1,900/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement("canvas");
    canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
    canvas.getContext("2d").drawImage(bitmap,0,0,canvas.width,canvas.height);
    if(!await automaticDishImages.attach(snapshot,canvas.toDataURL("image/webp",0.84)))throw Error();
    toast("Matching finished-dish image attached");
   }catch{toast("Could not attach this image. Use a valid image of at least 200 × 200 pixels.");}
   finally{bitmap?.close();}
  }));
}

function heading(title, subtitle, actions = "") {
  return `<div class="page-heading"><div><h1>${title}</h1><p>${subtitle}</p></div>${actions}</div>`;
}

function plannerToolbar() {
  const dates = weekDates(weekOffset);
  const calendarCount = plannerMode === "week"
    ? calendarRecipeCountForDates(dates)
    : calendarRecipeCountForDates([dayDate]);
  return `
    <div class="planner-toolbar">
      <div class="segmented" aria-label="Planner view">
        <button type="button" class="${plannerMode === "week" ? "active" : ""}" data-planner-mode="week">Week</button>
        <button type="button" class="${plannerMode === "day" ? "active" : ""}" data-planner-mode="day">Day</button>
      </div>
      <div class="date-control">
        <button type="button" aria-label="Previous ${plannerMode}" data-period-nav="-1">${icon("ph-caret-left")}</button>
        <span>${icon("ph-calendar-blank")} ${plannerMode === "week" ? `${fmtDate(dates[0])} — ${fmtDate(dates[6])}, ${dateFromISO(dates[6]).getFullYear()}` : fmtLong(dayDate)}</span>
        <button type="button" aria-label="Next ${plannerMode}" data-period-nav="1">${icon("ph-caret-right")}</button>
      </div>
      <button class="button secondary planner-today-button" type="button" data-planner-today>Today</button>
      <span class="calendar-import-chip">${icon("ph-google-logo")} ${calendarCount} scheduled recipe${calendarCount === 1 ? "" : "s"}</span>
      <button class="button" type="button" data-quick-add>${icon("ph-plus")} Add Meal</button>
    </div>`;
}

function plannerSyncBanner() {
  const plannerSync = plannerSyncPresentation();
  return `
    <section class="planner-sync-banner ${plannerSync.stateClass}" data-planner-sync-banner aria-live="polite">
      <span class="planner-sync-icon">${icon(cloudStatus.signedIn ? "ph-cloud-check" : "ph-cloud-slash")}</span>
      <div class="planner-sync-copy">
        <strong data-planner-sync-title>${esc(plannerSync.title)}</strong>
        <span data-planner-sync-detail>${esc(plannerSync.detail)}</span>
      </div>
      <button class="button ${plannerSync.secondary ? "secondary" : ""}" type="button" data-cloud-account data-planner-sync-action>
        ${icon(plannerSync.actionIcon)} ${plannerSync.action}
      </button>
    </section>`;
}


const PULSEFIT_SESSIONS = [
  { name: "Upper A", duration: "42 min", focus: "Chest · Back · Shoulders", exercises: [["Flat Dumbbell Press","4 × 6–8"],["One-Arm Row","4 × 8–10"],["Seated Dumbbell Press","3 × 8–10"],["Pull-up / Assisted","3 × 6–10"],["Cable Curl","3 × 10–12"]] },
  { name: "Lower A", duration: "46 min", focus: "Quads · Hamstrings · Calves", exercises: [["Front Squat","4 × 6–8"],["Romanian Deadlift","3 × 8–10"],["Leg Press","3 × 12–15"],["Leg Curl","3 × 12–15"],["Standing Calf Raise","4 × 15–20"]] },
  { name: "Upper B", duration: "40 min", focus: "Chest · Back · Arms", exercises: [["Incline Barbell Press","4 × 8–10"],["Chest-Supported Row","4 × 10–12"],["Cable Lateral Raise","4 × 12–15"],["Rope Pushdown","3 × 12–15"],["EZ-Bar Curl","3 × 10–12"]] },
  { name: "Spartan Circuit", duration: "32 min", focus: "Full body · Conditioning", exercises: [["Burpee","4 × 12"],["Push-up","4 × 15"],["Jump Squat","4 × 15"],["Mountain Climber","4 × 30 sec"],["Forearm Plank","3 × 45 sec"]] }
];
// A repeatable weekly training rhythm, with recovery days between demanding sessions.
// Monday Upper A, Tuesday Lower A, Thursday Upper B, Saturday conditioning.
function dailyExerciseFor(date) {
  return ({1:0,2:1,4:2,6:3})[dateFromISO(date).getDay()] ?? -1;
}
// Individual pose illustrations for exercises without a licensed PulseFit photo.
// Pose geometry varies by movement; never reuse a generic workout image.
const EXERCISE_POSES = {
 "Flat Dumbbell Press": [[36,97,75,97,103,83],[65,97,65,64,50,51],[65,64,83,49,103,49]],
 "One-Arm Row": [[40,106,76,67,112,74],[76,67,91,91,109,104],[76,67,49,76,36,102]],
 "Seated Dumbbell Press": [[52,119,52,83,74,64],[74,64,87,37,87,13],[74,64,56,39,56,14]],
 "Pull-up / Assisted": [[75,101,75,59,75,32],[75,59,55,32,42,15],[75,59,95,32,108,15]],
 "Cable Curl": [[72,112,72,69,72,35],[72,69,49,85,51,55],[72,69,94,85,98,57]],
 "Front Squat": [[50,123,62,83,82,65],[82,65,103,80,120,120],[82,65,56,55,41,62]],
 "Romanian Deadlift": [[38,120,65,96,81,64],[81,64,103,77,113,108],[81,64,91,95,101,119]],
 "Leg Press": [[37,109,64,91,87,72],[87,72,112,72,134,56],[64,91,52,117,28,122]],
 "Leg Curl": [[32,100,72,100,96,85],[72,100,105,114,131,88],[72,100,49,115,31,115]],
 "Standing Calf Raise": [[64,128,69,93,73,57],[73,57,57,39,52,64],[73,57,91,40,92,64]],
 "Incline Barbell Press": [[33,111,68,88,95,71],[68,88,64,55,49,31],[68,88,86,53,106,31]],
 "Chest-Supported Row": [[39,117,70,85,99,64],[70,85,59,112,41,125],[70,85,91,102,119,84]],
 "Cable Lateral Raise": [[73,123,73,85,73,45],[73,62,42,54,19,44],[73,62,105,54,127,44]],
 "Rope Pushdown": [[72,118,72,79,72,42],[72,61,58,82,56,116],[72,61,88,81,90,116]],
 "EZ-Bar Curl": [[72,124,72,84,72,45],[72,65,51,80,57,56],[72,65,96,80,89,56]],
 "Burpee": [[31,112,55,80,76,86],[76,86,98,108,122,112],[55,80,55,49,69,32]],
 "Push-up": [[35,102,67,82,102,90],[35,102,26,123,20,123],[102,90,115,121,130,121]],
 "Jump Squat": [[45,125,68,98,89,94],[89,94,108,115,121,122],[68,98,51,68,43,38]],
 "Mountain Climber": [[34,82,70,81,103,86],[70,81,54,106,30,110],[103,86,112,110,132,112]],
 "Forearm Plank": [[31,100,65,83,103,88],[31,100,29,116,17,116],[103,88,113,115,132,115]]
};
function exerciseIllustration(name) {
  const strokes=EXERCISE_POSES[name] || [[45,120,67,80,75,44],[67,80,48,95,32,111],[67,80,95,95,110,111]];
  const label=String(name).replace(/[&<>"]/g,"").slice(0,32);
  const lines=strokes.map(points=>`<polyline points="${points.reduce((a,n,i)=>a+(i%2?",":" ")+n,"").trim()}" fill="none" stroke="#155c50" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="#e4f3eb"/><circle cx="75" cy="32" r="12" fill="#155c50"/><line x1="16" y1="136" x2="146" y2="136" stroke="#9abcb1" stroke-width="3"/>${lines}<rect x="153" y="24" width="155" height="130" rx="15" fill="#fff" opacity=".85"/><text x="170" y="66" fill="#155c50" font-family="sans-serif" font-weight="bold" font-size="14">EXERCISE GUIDE</text><foreignObject x="168" y="77" width="130" height="68"><div xmlns="http://www.w3.org/1999/xhtml" style="font: bold 17px sans-serif; color:#123d34;overflow-wrap:break-word">${label}</div></foreignObject></svg>`;
  return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
}
const PULSEFIT_MEDIA = {
  "Push-up": { image: "push-up.webp", videoId: "7dXB7ZdOhf4" },
  "Mountain Climber": { image: "mountain-climber.webp", videoId: "BhERlhtzQ1s" },
  "Forearm Plank": { image: "forearm-plank.webp", videoId: "A2b2EmIg0dA" }
};
function exerciseMedia(name, sets) {
  const media = PULSEFIT_MEDIA[name];
  const photo = media
    ? `<img src="https://pulsefit-exercise-app.vercel.app/assets/${media.image}" alt="${esc(name)} exercise demonstration" loading="lazy" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:9px" />`
    : `<img src="${exerciseIllustration(name)}" alt="Distinct illustrated pose for ${esc(name)}" loading="lazy" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:9px" />`;
  const url = media
    ? `https://www.youtube.com/watch?v=${media.videoId}`
    : `https://www.youtube.com/results?search_query=${encodeURIComponent(name+" exercise proper form tutorial")}`;
  const label = media ? "▶ Watch demonstration video" : "▶ Find demonstration videos";
  return `<li style="list-style:none;border:1px solid var(--border, #d9e5df);border-radius:12px;padding:.7rem;min-width:0">
     ${photo}<div style="margin:.5rem 0"><strong>${esc(name)}</strong><div class="muted">${esc(sets)}</div></div>
     <a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>
     ${media ? `<details style="margin-top:.55rem"><summary>Play video here</summary><iframe title="${esc(name)} video tutorial" loading="lazy" src="https://www.youtube-nocookie.com/embed/${media.videoId}" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen style="border:0;width:100%;aspect-ratio:16/9;border-radius:8px"></iframe></details>` : `<small class="muted" style="display:block;margin-top:.35rem">Exercise-specific illustration; video search opens YouTube.</small>`}
   </li>`;
}
function renderDailyWellness() {
  const start = dateFromISO(todayISO());
  const dates = Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return isoOf(d)});
  return `${heading("Daily meals & exercises", "Your NourishPlan meals with an automatically assigned PulseFit exercise plan for every day.")}<p class="muted">Workouts are assigned automatically: Monday Upper A, Tuesday Lower A, Thursday Upper B, Saturday Spartan Circuit. Wednesday, Friday and Sunday are rest or recovery days. This is a suggested recurring schedule based on PulseFit routines, not a live sync of its calendar.</p>${rankedPlannerMarkup(dates,"wellness")}<div style="display:grid;gap:1rem;margin-top:1rem">${dates.map(date=>{
    const workout=PULSEFIT_SESSIONS[dailyExerciseFor(date)];
    return `<section class="surface" style="padding:1.1rem;border-radius:16px"><h2 style="margin:0 0 .8rem">${esc(fmtLong(date))}${date===todayISO()?" · Today":""}</h2><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:1rem"><div><h3>🥗 Meals</h3>${MEALS.map(meal=>{const item=recipeById(planFor(date)[meal]);return `<div style="margin:.55rem 0"><p><strong>${esc(MEAL_LABEL[meal]||meal)}:</strong> ${item?`<a href="${recipePath(item)}" data-route>${esc(item.name)}</a>`:"Not planned"}</p>${item?rankedSlotMarkup(item,date,meal):""}${renderMealAlternatives(date,meal,item)}${nearbyDining.renderMeal(item, { compact: true })}</div>`}).join("")}<a href="/planner" data-route>Manage meals →</a></div><div><h3>🏃 Exercise</h3>${workout?`<p><strong>${esc(workout.name)}</strong> · ${esc(workout.duration)}</p><p>${esc(workout.focus)}</p><ul style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:.65rem;padding:0;margin:1rem 0">${workout.exercises.map(([name,sets])=>exerciseMedia(name,sets)).join("")}</ul>`:"<p><strong>Rest / recovery day</strong></p><p class='muted'>Take it easy today. Optional gentle walking or mobility, based on comfort.</p>"}<a href="https://pulsefit-exercise-app.vercel.app/#plan" target="_blank" rel="noopener noreferrer">Open PulseFit ↗</a></div></div></section>`;
  }).join("")}</div>`;
}

function archivedMealHistoryMarkup() {
  const archived=state.archivedPlanSelections || [];
  return archived.length ? `<details class="surface detail-section nutrition-guidance" style="margin:0 0 16px"><summary><strong>Archived previous meal selections (${archived.length})</strong></summary><p>Previous unreviewed selections are retained here, not in your active meal plan. The planner uses only reviewed reflux-conscious meals.</p><ul>${archived.map(x=>`<li>${esc(x.date)} · ${esc(MEAL_LABEL[x.meal]||x.meal)} · ${esc(x.name)}</li>`).join("")}</ul></details>` : "";
}

// A reversible plan refresh changes active future slots only; never changes
// birthdays/Media Noche, recipes, inventory or existing explicit manual picks.
function applyRankedPlanResult(data,result){
  if(result.changes.length){
    data.rankedPlanUndo={changes:result.changes.map(change=>({...change,previousSource:planSlotSource(data.plan,data.rankedPlanAuto,data.rankedPlanManual,change.date,change.meal)}))};
  }
  data.plan=result.plan;data.rankedPlanAuto=result.auto;data.rankedPlanManual=result.manual;
}
function rankedSlotMarkup(item,date,meal){
  const a=mealRankAssessment(item);if(!a)return "";
  const source=planSlotSource(state.plan,state.rankedPlanAuto,state.rankedPlanManual,date,meal);
  return `<span class="meal-plan-rank" data-planned-rank="${a.rank}">#${a.categoryRank} ${esc(MEAL_LABEL[meal].toLowerCase())} · ${source==="manual"?"Your choice":source==="ranked"?"Ranked plan":"Saved choice"}</span>`;
}
function rankedPlannerMarkup(dates,scope){
  const stats=rankedPlanStats(state.plan,state.recipes,dates);
  const future=dates.filter(d=>d>=todayISO());
  const sources=future.flatMap(date=>MEALS.map(meal=>planSlotSource(state.plan,state.rankedPlanAuto,state.rankedPlanManual,date,meal)));
  const saved=sources.filter(s=>s==="saved").length, manual=sources.filter(s=>s==="manual").length;
  const dateText=scope==="day"?"day":scope==="wellness"?"next 7 days":"week";
  const canUndo=state.rankedPlanUndo?.changes?.some(c=>c.date>=todayISO()&&planFor(c.date)[c.meal]===c.to&&planSlotSource(state.plan,state.rankedPlanAuto,state.rankedPlanManual,c.date,c.meal)==="ranked");
  return `<section class="surface ranked-planner" data-ranked-planner><div class="ranked-planner-heading"><div><h2>Ranked meal plan</h2><p>Higher-ranked meals are prioritized, with protein, produce and starch variety. Future automatic slots refresh when reviewed recipes or rankings change; your choices stay saved.</p></div><a href="/meal-ranking" data-route>View meal rankings ${icon("ph-arrow-right")}</a></div>
    <div class="ranked-auto-sync" data-ranked-auto-sync><span class="ranked-auto-dot" aria-hidden="true"></span><strong>Auto-update enabled</strong><span>${state.rankedPlanAutoUpdate?`Last automatic refresh: ${esc(new Date(state.rankedPlanAutoUpdate.at).toLocaleString("en-PH",{dateStyle:"medium",timeStyle:"short"}))} · ${state.rankedPlanAutoUpdate.replaced} replaced · ${state.rankedPlanAutoUpdate.added} filled`:"Current reviewed catalog and rankings are in use."}</span><span data-ranked-release-status hidden></span></div>
    <div class="ranked-plan-stats"><div><strong data-rank-top-half>${stats.topHalf}/${stats.count}</strong><span>Top-half category ranks</span></div><div><strong>${stats.unique}</strong><span>Different recipes</span></div><div><strong>${stats.vegetables.length}</strong><span>Different vegetables</span></div><div><strong>${stats.fruitDays}/${dates.length}</strong><span>Days with fruit</span></div></div>
    <p class="ranked-plan-note">Ingredient-based variety, not measured nutrient adequacy. ${saved?`${saved} older saved slot${saved===1?"":"s"} preserved; choose whether to include them in a refresh. `:""}${manual?`${manual} manual choice${manual===1?"":"s"} protected. `:""}Meals and serving needs vary; no low-calorie bonus or weight-loss target is used. </p><p class="ranked-plan-note">Protein variety: ${esc(stats.proteinTypes.map(p=>({fish:"fish",chicken:"chicken",soy:"tofu/soy",egg:"eggs","dairy/soy":"yogurt/soy",legume:"legumes",other:"other"})[p]).join(", ")||"No meals planned")}. Calcium-rich ingredient options (fortified soy or pasteurized yogurt): ${stats.calciumDays}/${dates.length} days. Check individual tolerance and swap as needed.</p>
    <div class="ranked-plan-actions">${future.length?`<button class="button" type="button" data-ranked-refresh="${scope}">Review ranked ${dateText}</button><button class="button secondary" type="button" data-ranked-refresh="rolling">Review next 4 weeks</button>`:"<span class='muted'>Past dates are preserved.</span>"}${canUndo?'<button class="button secondary" type="button" data-ranked-undo>Undo last refresh</button>':""}</div>
  </section>`;
}
function rankedRefreshDates(scope){
  if(scope==="rolling"){const start=dateFromISO(todayISO());return Array.from({length:28},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return isoOf(d)});}
  if(scope==="day")return [dayDate].filter(d=>d>=todayISO());
  if(scope==="wellness"){const start=dateFromISO(todayISO());return Array.from({length:7},(_,i)=>{const d=new Date(start);d.setDate(start.getDate()+i);return isoOf(d)});}
  return weekDates(weekOffset).filter(d=>d>=todayISO());
}
function rankedRefreshModal(scope,includeSaved=false){
  const dates=rankedRefreshDates(scope);
  if(!dates.length)return;
  const snapshot=JSON.stringify({plan:state.plan,auto:state.rankedPlanAuto,manual:state.rankedPlanManual,recipes:state.recipes});
  const saved=dates.flatMap(d=>MEALS.map(m=>planSlotSource(state.plan,state.rankedPlanAuto,state.rankedPlanManual,d,m))).filter(s=>s==="saved").length;
  const result=fillRankedMealPlan({plan:state.plan,recipes:state.recipes,auto:state.rankedPlanAuto,manual:state.rankedPlanManual,dates,refresh:true,replaceSaved:includeSaved});
  const stats=rankedPlanStats(result.plan,state.recipes,dates);
  openModal(`<h2>Review ranked plan</h2><p class="modal-subtitle">${esc(fmtLong(dates[0]))}${dates.length>1?" – "+esc(fmtLong(dates.at(-1))):""}. Your explicitly chosen meals and past dates are protected. Changing saved meals updates grocery requirements.</p>
  ${saved?`<label class="ranked-include-saved"><input type="checkbox" data-ranked-include-saved ${includeSaved?"checked":""}> Include ${saved} older saved meals (their original selections can be restored with Undo).</label>`:""}
  <p><strong>${result.changes.length} proposed changes</strong> · ${stats.topHalf}/${stats.count} top-half category ranks · ${stats.unique} different recipes.</p>
  <div class="ranked-change-list">${result.changes.map(c=>{const item=recipeById(c.to),old=recipeById(c.from),a=mealRankAssessment(item);return `<div class="ranked-change" data-ranked-change>${recipeVisualMarkup(item,"",{mini:true})}<div><small>${esc(fmtDate(c.date))} · ${esc(MEAL_LABEL[c.meal])} · #${a.categoryRank} in category</small><span>${esc(old?.name||"Unplanned")}</span><strong>${esc(item.name)}</strong></div></div>`;}).join("")||'<p>No changes proposed. Include older saved meals if you want to refresh those selections.</p>'}</div>
  <div class="modal-actions"><button class="button secondary" type="button" data-cancel-ranked>Cancel</button><button class="button" type="button" data-apply-ranked ${result.changes.length?"":"disabled"}>Apply ranked plan</button></div>`);
  $("[data-ranked-include-saved]")?.addEventListener("change",e=>{rankedRefreshModal(scope,e.target.checked);$("[data-ranked-include-saved]")?.focus();});
  $("[data-cancel-ranked]").onclick=closeModal;
  $("[data-apply-ranked]").onclick=()=>{
   if(!result.changes.length)return;
   if(snapshot!==JSON.stringify({plan:state.plan,auto:state.rankedPlanAuto,manual:state.rankedPlanManual,recipes:state.recipes})){toast("Meal plan changed. Review the updated proposal.");rankedRefreshModal(scope,includeSaved);return;}
   applyRankedPlanResult(state,result);save();closeModal();render();toast("Ranked meal plan applied");
  };
}
function undoRankedRefresh(){
  const changes=state.rankedPlanUndo?.changes||[];
  let restored=0;
  for(const c of changes){
   if(c.date<todayISO()||planFor(c.date)[c.meal]!==c.to||planSlotSource(state.plan,state.rankedPlanAuto,state.rankedPlanManual,c.date,c.meal)!=="ranked")continue;
   const previous=recipeById(c.from);
   if(!previous||!isSeniorMealCandidate(previous)||previous.cat!==c.meal)continue;
   state.plan[c.date][c.meal]=c.from;
   if(c.previousSource==="ranked"){state.rankedPlanAuto[c.date]||={};state.rankedPlanAuto[c.date][c.meal]=c.from;}
   else if(state.rankedPlanAuto[c.date])delete state.rankedPlanAuto[c.date][c.meal];
   restored++;
  }
  delete state.rankedPlanUndo;save();render();toast(restored?`Restored ${restored} previous selections`:"No unchanged prior selections to restore");
}
function renderPlanner() {
  const actions = `<div class="new-year-planner-actions"><a class="button" href="/new-years-eve" data-route>New Year’s Eve plan</a><a class="button secondary" href="/birthday" data-route>Birthday plan</a><a class="button secondary" href="/planner/visualization" data-route>${icon("ph-cube")} Explore 3D map</a></div>`;
  return `${heading("Planner", "Plan your week. Meal prices are estimated ingredient costs per serving in Philippine pesos and may vary by store.", actions)}<p class="diabetes-planner-note">Only reviewed reflux-conscious meals are eligible for this planner. Diabetes-specific alternatives appear only when they are also reviewed; a tag does not establish clinical suitability. Arroz caldo and recipes listing milk or milk-derived ingredients offer same-meal-type options without those ingredients. Check package labels for hidden milk. Tap the alternative to swap; only your chosen meal counts toward totals and groceries. Follow the recipe portions and your personal carbohydrate plan. <a href="https://diabetes.org/food-nutrition/meal-planning" target="_blank" rel="noopener noreferrer">Meal-planning guidance</a></p><p style="margin:0 0 1rem"><a class="button secondary" href="/daily-wellness" data-route>🏃 View meals and exercises together →</a></p><p style="margin:12px 0"><button class="button secondary" id="exportPulseFitMeals" type="button">⬇ Export meals to PulseFit</button></p>${nutritionGuidanceMarkup()}${archivedMealHistoryMarkup()}${plannerSyncBanner()}${plannerToolbar()}${rankedPlannerMarkup(plannerMode==="week"?weekDates(weekOffset):[dayDate],plannerMode)}${plannerMode === "week" ? renderWeekPlanner() : renderDayPlanner()}`;
}

function mealVisualizationData() {
  const dates = weekDates(weekOffset);
  const nodes = [{ key: "root", kind: "root", label: "Meal plan", x: 0, y: 0, z: 0 }];
  const links = [];
  const entries = [];

  dates.forEach((date, dayIndex) => {
    const angle = -Math.PI / 2 + dayIndex / dates.length * Math.PI * 2;
    const dayNode = {
      key: `day:${date}`,
      kind: "day",
      date,
      label: date === todayISO() ? "Today" : fmtDow(date),
      x: Math.cos(angle) * 330,
      y: Math.sin(dayIndex * 1.35) * 36,
      z: Math.sin(angle) * 330
    };
    nodes.push(dayNode);
    links.push({ source: "root", target: dayNode.key, kind: "day" });

    MEALS.forEach((meal, mealIndex) => {
      if (mealViz.filter !== "all" && mealViz.filter !== meal) return;
      const item = recipeById(planFor(date)[meal]);
      if (!item) return;
      const orbit = angle + (mealIndex - 1.5) * 0.34;
      const entry = {
        key: `${date}|${meal}`,
        kind: "meal",
        date,
        meal,
        item,
        label: item.name,
        x: dayNode.x + Math.cos(orbit) * 108,
        y: (mealIndex - 1.5) * 92,
        z: dayNode.z + Math.sin(orbit) * 108
      };
      entries.push(entry);
      nodes.push(entry);
      links.push({ source: dayNode.key, target: entry.key, kind: meal });
    });
  });

  return { dates, nodes, links, entries };
}

function mealVizDetails(node, data) {
  if (node?.kind === "meal") {
    const { item, date, meal } = node;
    return `<div class="meal-viz-detail-photo">${recipeVisualMarkup(item, "timeline-visual")}</div>
      <span class="meal-viz-eyebrow"><i style="background:${MEAL_VISUAL[meal].color}"></i>${MEAL_LABEL[meal]} · ${fmtLong(date)}</span>
      <h2>${esc(item.name)}</h2>
      <div class="meal-viz-nutrition"><span><strong>${item.cal}</strong> kcal</span><span><strong>${fmtPeso(mealCostPeso(item))}</strong> estimated</span><span><strong>${item.time}</strong> min</span><span><strong>${item.ingredients.length}</strong> ingredients</span></div>
      <div class="tags">${item.tags.slice(0, 4).map((tag) => `<span class="tag">${esc(tag)}</span>`).join("")}</div>
      ${renderMealAlternatives(date,meal,item)}${nearbyDining.renderMeal(item)}
      <a class="button meal-viz-recipe-link" href="${recipePath(item)}" data-route>View recipe ${icon("ph-arrow-right")}</a>`;
  }

  if (node?.kind === "day") {
    const meals = data.entries.filter((entry) => entry.date === node.date);
    const calories = meals.reduce((total, entry) => total + (Number(entry.item.cal) || 0), 0);
    const cost = meals.reduce((total, entry) => total + mealCostPeso(entry.item), 0);
    return `<span class="meal-viz-eyebrow">Day overview</span><h2>${fmtLong(node.date)}</h2>
      <div class="meal-viz-nutrition"><span><strong>${meals.length}</strong> meals</span><span><strong>${calories.toLocaleString()}</strong> kcal</span><span><strong>${fmtPeso(cost)}</strong> estimated</span></div>
      <div class="meal-viz-day-list">${meals.map((entry) => `<button type="button" data-viz-select="${entry.key}"><i style="background:${MEAL_VISUAL[entry.meal].color}"></i><span>${MEAL_LABEL[entry.meal]}</span><strong>${esc(entry.item.name)}</strong></button>`).join("") || "<p>No meals match this filter.</p>"}</div>`;
  }

  const uniqueRecipes = new Set(data.entries.map((entry) => entry.item.id)).size;
  const calories = data.entries.reduce((total, entry) => total + (Number(entry.item.cal) || 0), 0);
  const cost = data.entries.reduce((total, entry) => total + mealCostPeso(entry.item), 0);
  return `<span class="meal-viz-eyebrow">Live plan overview</span><h2>${fmtDate(data.dates[0])} — ${fmtDate(data.dates[6])}</h2>
    <p>Select a day or meal in the map to see its details.</p>
    <div class="meal-viz-nutrition"><span><strong>${data.entries.length}</strong> meals</span><span><strong>${uniqueRecipes}</strong> recipes</span><span><strong>${calories.toLocaleString()}</strong> kcal</span><span><strong>${fmtPeso(cost)}</strong> estimated</span></div>`;
}

function renderMealVisualization() {
  const data = mealVisualizationData();
  const selected = data.nodes.find((node) => node.key === mealViz.selectedKey) || data.nodes[0];
  const controls = `<a class="button secondary" href="/planner" data-route>${icon("ph-arrow-left")} Back to Planner</a>`;
  const accessibleRows = data.entries.map((entry) => `<li>${fmtLong(entry.date)}, ${MEAL_LABEL[entry.meal]}: ${esc(entry.item.name)}, ${entry.item.cal} calories, estimated ${fmtPeso(mealCostPeso(entry.item))}</li>`).join("");
  return `${heading("3D Meal Map", "Explore every planned meal and recipe for the selected week.", controls)}
    <div class="meal-viz-toolbar">
      <div class="date-control">
        <button type="button" aria-label="Previous week" data-viz-week-nav="-1">${icon("ph-caret-left")}</button>
        <span>${icon("ph-calendar-blank")} ${fmtDate(data.dates[0])} — ${fmtDate(data.dates[6])}, ${dateFromISO(data.dates[6]).getFullYear()}</span>
        <button type="button" aria-label="Next week" data-viz-week-nav="1">${icon("ph-caret-right")}</button>
      </div>
      <button class="button secondary" type="button" data-viz-today>Current week</button>
      <div class="meal-viz-filters" aria-label="Filter visualization by meal type">
        ${["all", ...MEALS].map((meal) => `<button class="chip ${mealViz.filter === meal ? "active" : ""}" type="button" data-viz-filter="${meal}">${meal === "all" ? "All meals" : MEAL_LABEL[meal]}</button>`).join("")}
      </div>
    </div>
    <div class="meal-viz-layout">
      <section class="meal-viz-stage" aria-label="Interactive 3D meal visualization">
        <canvas id="mealVizCanvas" role="img" tabindex="0" aria-describedby="mealVizInstructions"></canvas>
        <div class="meal-viz-stage-top"><span class="meal-viz-live"><i></i> Live Planner data</span><span>${data.entries.length} meals</span></div>
        <div class="meal-viz-stage-actions">
          <button type="button" data-viz-auto>${icon(mealViz.autoRotate ? "ph-pause" : "ph-play")}<span>${mealViz.autoRotate ? "Pause" : "Rotate"}</span></button>
          <button type="button" aria-label="Zoom out" data-viz-zoom="-1">${icon("ph-minus")}</button>
          <button type="button" aria-label="Zoom in" data-viz-zoom="1">${icon("ph-plus")}</button>
          <button type="button" data-viz-reset>${icon("ph-crosshair")}<span>Reset view</span></button>
        </div>
        <p class="meal-viz-instructions" id="mealVizInstructions">Drag to rotate · Scroll or use +/− to zoom · Select a node for details</p>
      </section>
      <aside class="meal-viz-detail surface" id="mealVizDetails" aria-live="polite">${mealVizDetails(selected, data)}</aside>
    </div>
    <div class="meal-viz-legend" aria-label="Meal type legend">${MEALS.map((meal) => `<span><i style="background:${MEAL_VISUAL[meal].color}"></i>${MEAL_LABEL[meal]}</span>`).join("")}</div>
    <ol class="sr-only">${accessibleRows}</ol>`;
}

function cleanupMealVisualization() {
  if (mealViz.raf && typeof cancelAnimationFrame === "function") cancelAnimationFrame(mealViz.raf);
  mealViz.raf = 0;
  mealViz.resizeObserver?.disconnect();
  mealViz.resizeObserver = null;
  mealViz.drag = null;
}

function rotateMealVizPoint(point) {
  const yawCos = Math.cos(mealViz.yaw);
  const yawSin = Math.sin(mealViz.yaw);
  const pitchCos = Math.cos(mealViz.pitch);
  const pitchSin = Math.sin(mealViz.pitch);
  const x = point.x * yawCos - point.z * yawSin;
  const yawZ = point.x * yawSin + point.z * yawCos;
  const y = point.y * pitchCos - yawZ * pitchSin;
  const z = point.y * pitchSin + yawZ * pitchCos;
  return { x, y, z };
}

function projectMealVizPoint(point, width, height) {
  const rotated = rotateMealVizPoint(point);
  const scale = mealViz.zoom / Math.max(360, 980 + rotated.z);
  return {
    x: width / 2 + rotated.x * scale,
    y: height / 2 + rotated.y * scale,
    z: rotated.z,
    scale
  };
}

function mealVizImage(url, draw) {
  if (!url || typeof Image === "undefined") return null;
  if (mealViz.images.has(url)) return mealViz.images.get(url);
  const image = new Image();
  image.decoding = "async";
  image.referrerPolicy = "no-referrer";
  image.onload = draw;
  image.onerror = draw;
  image.src = url;
  mealViz.images.set(url, image);
  return image;
}

function drawMealVisualization(canvas, data) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, rect.width);
  const height = Math.max(1, rect.height);
  const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== Math.round(width * pixelRatio) || canvas.height !== Math.round(height * pixelRatio)) {
    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
  }
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.clearRect(0, 0, width, height);

  const projected = new Map(data.nodes.map((node) => [node.key, projectMealVizPoint(node, width, height)]));
  context.lineWidth = 1;
  [150, 260, 375].forEach((radius, ringIndex) => {
    context.beginPath();
    for (let index = 0; index <= 64; index += 1) {
      const angle = index / 64 * Math.PI * 2;
      const point = projectMealVizPoint({ x: Math.cos(angle) * radius, y: 0, z: Math.sin(angle) * radius }, width, height);
      if (index === 0) context.moveTo(point.x, point.y);
      else context.lineTo(point.x, point.y);
    }
    context.strokeStyle = `rgba(150, 204, 174, ${0.13 - ringIndex * 0.025})`;
    context.stroke();
  });

  data.links.forEach((link) => {
    const source = projected.get(link.source);
    const target = projected.get(link.target);
    if (!source || !target) return;
    const isMeal = link.kind !== "day";
    context.beginPath();
    context.moveTo(source.x, source.y);
    context.lineTo(target.x, target.y);
    context.strokeStyle = isMeal ? MEAL_VISUAL[link.kind].glow : "rgba(170, 221, 190, 0.22)";
    context.lineWidth = isMeal ? 1.4 : 1;
    context.stroke();
  });

  mealViz.hitNodes = [];
  const sortedNodes = [...data.nodes].sort((a, b) => projected.get(b.key).z - projected.get(a.key).z);
  sortedNodes.forEach((node) => {
    const point = projected.get(node.key);
    const selected = node.key === mealViz.selectedKey;
    const radius = node.kind === "root" ? 25 : node.kind === "day" ? 13 : Math.max(17, Math.min(29, 25 * point.scale + 9));
    const alpha = Math.max(0.45, Math.min(1, 1.04 - (point.z + 430) / 1600));
    context.save();
    context.globalAlpha = alpha;
    context.shadowBlur = selected ? 28 : node.kind === "meal" ? 13 : 7;
    context.shadowColor = node.kind === "meal" ? MEAL_VISUAL[node.meal].color : "rgba(76, 188, 126, 0.55)";
    context.beginPath();
    context.arc(point.x, point.y, radius + (selected ? 4 : 0), 0, Math.PI * 2);
    context.fillStyle = node.kind === "root" ? "#f4c85d" : node.kind === "day" ? "#dff4e6" : "#173f2c";
    context.fill();
    context.shadowBlur = 0;

    if (node.kind === "meal") {
      const visual = resolveRecipeVisual(node.item);
      const image = mealVizImage(visual.src, () => drawMealVisualization(canvas, data));
      context.save();
      context.beginPath();
      context.arc(point.x, point.y, Math.max(12, radius - 3), 0, Math.PI * 2);
      context.clip();
      if (image?.complete && image.naturalWidth) {
        if (visual.sourceRect) {
          const { x, y, width, height } = visual.sourceRect;
          context.drawImage(image, x, y, width, height, point.x - radius, point.y - radius, radius * 2, radius * 2);
        } else {
          const edge = Math.min(image.naturalWidth, image.naturalHeight);
          context.drawImage(image, (image.naturalWidth - edge) / 2, (image.naturalHeight - edge) / 2, edge, edge, point.x - radius, point.y - radius, radius * 2, radius * 2);
        }
      } else {
        context.fillStyle = MEAL_VISUAL[node.meal].color;
        context.fillRect(point.x - radius, point.y - radius, radius * 2, radius * 2);
      }
      context.restore();
      context.beginPath();
      context.arc(point.x, point.y, radius + (selected ? 4 : 0), 0, Math.PI * 2);
      context.strokeStyle = selected ? "#ffffff" : MEAL_VISUAL[node.meal].color;
      context.lineWidth = selected ? 3 : 2;
      context.stroke();
    } else {
      context.fillStyle = node.kind === "root" ? "#183f2c" : "#16482f";
      context.font = `700 ${node.kind === "root" ? 12 : 10}px "DM Sans", sans-serif`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(node.kind === "root" ? "PLAN" : fmtDow(node.date).slice(0, 2).toUpperCase(), point.x, point.y + 0.5);
    }

    if (node.kind !== "meal" || selected || point.z < 30) {
      const label = node.kind === "meal" && node.label.length > 24 ? `${node.label.slice(0, 22)}…` : node.label;
      context.font = `${selected ? 700 : 600} ${selected ? 12 : 10}px "DM Sans", sans-serif`;
      const textWidth = context.measureText(label).width;
      const labelY = point.y + radius + 16;
      context.fillStyle = selected ? "rgba(7, 40, 27, 0.96)" : "rgba(7, 40, 27, 0.74)";
      context.fillRect(point.x - textWidth / 2 - 7, labelY - 10, textWidth + 14, 19);
      context.fillStyle = "#f8fff9";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(label, point.x, labelY);
    }
    context.restore();
    mealViz.hitNodes.push({ node, x: point.x, y: point.y, radius: radius + 10, z: point.z });
  });
}

function initMealVisualization() {
  const canvas = $("#mealVizCanvas");
  const details = $("#mealVizDetails");
  if (!canvas || !details || typeof requestAnimationFrame !== "function") return;
  const data = mealVisualizationData();
  const draw = () => drawMealVisualization(canvas, data);
  const selectNode = (node) => {
    if (!node) return;
    mealViz.selectedKey = node.key;
    details.innerHTML = mealVizDetails(node, data);
    details.querySelectorAll("[data-viz-select]").forEach((button) => button.addEventListener("click", () => {
      selectNode(data.nodes.find((candidate) => candidate.key === button.dataset.vizSelect));
    }));
    details.querySelectorAll("[data-use-meal-alternative]").forEach(button=>button.addEventListener("click",()=>{const [date,meal,id,kind]=button.dataset.useMealAlternative.split("|");setPlannedMeal(date,meal,id,`${MEAL_ALTERNATIVE_RULES.find(r=>r.key===kind)?.label||"Alternative"} planned`)}));
    details.querySelector("[data-route]")?.addEventListener("click", (event) => {
      event.preventDefault();
      navigate(event.currentTarget.getAttribute("href"));
    });
    draw();
  };

  mealViz.resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(draw) : null;
  mealViz.resizeObserver?.observe(canvas);
  canvas.addEventListener("pointerdown", (event) => {
    canvas.setPointerCapture(event.pointerId);
    mealViz.drag = { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY };
    canvas.classList.add("dragging");
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!mealViz.drag) return;
    mealViz.yaw += (event.clientX - mealViz.drag.x) * 0.006;
    mealViz.pitch = Math.max(-1.05, Math.min(1.05, mealViz.pitch + (event.clientY - mealViz.drag.y) * 0.004));
    mealViz.drag.x = event.clientX;
    mealViz.drag.y = event.clientY;
    draw();
  });
  canvas.addEventListener("pointerup", (event) => {
    const drag = mealViz.drag;
    mealViz.drag = null;
    canvas.classList.remove("dragging");
    if (!drag || Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 7) return;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const hit = [...mealViz.hitNodes]
      .sort((a, b) => a.z - b.z)
      .find((candidate) => Math.hypot(candidate.x - x, candidate.y - y) <= candidate.radius);
    if (hit) selectNode(hit.node);
  });
  canvas.addEventListener("pointercancel", () => {
    mealViz.drag = null;
    canvas.classList.remove("dragging");
  });
  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    mealViz.zoom = Math.max(430, Math.min(1050, mealViz.zoom - event.deltaY * 0.55));
    draw();
  }, { passive: false });
  canvas.addEventListener("keydown", (event) => {
    const rotations = {
      ArrowLeft: [-0.12, 0],
      ArrowRight: [0.12, 0],
      ArrowUp: [0, -0.09],
      ArrowDown: [0, 0.09]
    };
    if (rotations[event.key]) {
      event.preventDefault();
      mealViz.yaw += rotations[event.key][0];
      mealViz.pitch = Math.max(-1.05, Math.min(1.05, mealViz.pitch + rotations[event.key][1]));
      draw();
    }
    if (event.key === "+" || event.key === "=") {
      mealViz.zoom = Math.min(1050, mealViz.zoom + 90);
      draw();
    }
    if (event.key === "-") {
      mealViz.zoom = Math.max(430, mealViz.zoom - 90);
      draw();
    }
  });

  $("[data-viz-auto]")?.addEventListener("click", () => {
    mealViz.autoRotate = !mealViz.autoRotate;
    const button = $("[data-viz-auto]");
    if (button) button.innerHTML = `${icon(mealViz.autoRotate ? "ph-pause" : "ph-play")}<span>${mealViz.autoRotate ? "Pause" : "Rotate"}</span>`;
  });
  $("[data-viz-reset]")?.addEventListener("click", () => {
    mealViz.yaw = -0.62;
    mealViz.pitch = -0.24;
    mealViz.zoom = 720;
    draw();
  });
  $$('[data-viz-zoom]').forEach((button) => button.addEventListener("click", () => {
    mealViz.zoom = Math.max(430, Math.min(1050, mealViz.zoom + Number(button.dataset.vizZoom) * 90));
    draw();
  }));
  $$('[data-viz-filter]').forEach((button) => button.addEventListener("click", () => {
    mealViz.filter = button.dataset.vizFilter;
    mealViz.selectedKey = "root";
    render();
  }));
  $$('[data-viz-week-nav]').forEach((button) => button.addEventListener("click", () => {
    weekOffset += Number(button.dataset.vizWeekNav);
    mealViz.selectedKey = "root";
    render();
  }));
  $("[data-viz-today]")?.addEventListener("click", () => {
    weekOffset = 0;
    mealViz.selectedKey = "root";
    render();
  });

  selectNode(data.nodes.find((node) => node.key === mealViz.selectedKey) || data.nodes[0]);
  let previous = performance.now();
  const tick = (time) => {
    if (mealViz.autoRotate) {
      mealViz.yaw += Math.min(0.012, (time - previous) * 0.000055);
      draw();
    }
    previous = time;
    mealViz.raf = requestAnimationFrame(tick);
  };
  mealViz.raf = requestAnimationFrame(tick);
}

function weekMetrics(dates) {
  const planned = dates.reduce((total, date) => total + MEALS.filter((meal) => planFor(date)[meal]).length, 0);
  const total = dates.reduce((sum, date) => sum + dayCalories(date), 0);
  const plannedDays = dates.filter((date) => dayCalories(date) > 0);
  return {
    planned,
    total,
    average: plannedDays.length ? Math.round(total / plannedDays.length) : 0
  };
}

function plannerKpis(metrics) {
  return `
    <div class="planner-kpis">
      <div class="kpi">${icon("ph-leaf")}<div><div class="kpi-label">Meals planned</div><div class="kpi-value">${metrics.planned}</div></div></div>
      <div class="kpi">${icon("ph-fire")}<div><div class="kpi-label">Avg. daily calories</div><div class="kpi-value">${metrics.average.toLocaleString()} <small>kcal</small></div></div></div>
      <div class="kpi">${icon("ph-chart-donut")}<div><div class="kpi-label">Week total</div><div class="kpi-value">${metrics.total.toLocaleString()} <small>kcal</small></div></div></div>
    </div>`;
}

function renderWeekPlanner() {
  const dates = weekDates(weekOffset);
  const metrics = weekMetrics(dates);
  const today = todayISO();
  const { toBuy, covered } = groceryData();
  const headers = `<div class="week-cell week-corner"></div>${dates.map((date) => `
    <div class="week-cell week-day ${date === today ? "today" : ""}">
      <strong>${fmtDow(date)}</strong><span>${fmtDate(date)}</span>${date === today ? '<span class="today-label">Today</span>' : ""}<small>${dayCalories(date).toLocaleString()} kcal</small>
    </div>`).join("")}`;
  const rows = MEALS.map((meal) => `
    <div class="week-cell meal-label ${meal}">${icon(MEAL_ICON[meal])}<span>${MEAL_LABEL[meal]}</span></div>
    ${dates.map((date) => {
      const item = recipeById(planFor(date)[meal]);
      return `<div class="week-cell meal-slot ${date === today ? "today" : ""}">
        <div class="primary-meal-slot">${item ? `<button class="meal-card-button" type="button" data-pick="${date}|${meal}" aria-label="Change ${MEAL_LABEL[meal]} on ${fmtLong(date)}">
          ${recipeVisualMarkup(item, "meal-thumb")}
          <span class="meal-name">${esc(item.name)}</span>${rankedSlotMarkup(item,date,meal)}<span class="meal-occasion-tags">${occasionTagsMarkup(item)}</span><span class="meal-calories">${item.cal} kcal · <span class="meal-cost" data-meal-cost="${mealCostPeso(item)}">${fmtPeso(mealCostPeso(item))} est.</span></span>
        </button>` : `<button class="empty-meal-button" type="button" data-pick="${date}|${meal}">${icon("ph-plus")}<span>Add meal</span></button>`}</div>
        ${renderCalendarMealOptions(date, meal, item?.id)}
        ${renderMealAlternatives(date, meal, item)}
        ${nearbyDining.renderMeal(item, { compact: true })}
      </div>`;
    }).join("")}`).join("");
  return `
    ${plannerKpis(metrics)}
    <div class="planner-layout">
      <div class="week-grid-wrap" aria-label="Weekly meal plan"><div class="week-grid">${headers}${rows}</div></div>
      ${renderNutritionPanel(metrics)}
    </div>
    <div class="grocery-bridge">
      <a href="/grocery" data-route>${icon("ph-basket")}<div><strong>Grocery readiness</strong><span>${covered.length} stocked · ${toBuy.length} items still needed</span></div>${icon("ph-caret-right")}</a>
      <a href="/stores" data-route>${icon("ph-map-pin")}<div><strong>Find stores nearby</strong><span>See who has the most of what you need</span></div>${icon("ph-caret-right")}</a>
    </div>`;
}

function renderNutritionPanel(metrics) {
  const todayCalories = dayCalories(todayISO());
  const mealProgress = Math.min(100, Math.round(metrics.planned / 28 * 100));
  return `
    <aside class="nutrition-panel" aria-label="Nutrition summary">
      <div class="panel-title"><span>Nutrition Summary</span>${icon("ph-info")}</div>
      <div class="nutrition-total">${icon("ph-chart-donut")}<div><strong>${todayCalories.toLocaleString()}</strong><span>estimated kcal in planned meals</span></div></div>
      ${nutritionReferenceMarkup()}
      <div class="weekly-progress">
        <div class="panel-title"><span>Weekly Progress</span>${icon("ph-info")}</div>
        ${progressItem("ph-leaf", "Meals planned", `${metrics.planned} of 28`, mealProgress)}

      </div>
    </aside>`;
}

function nutritionReferenceMarkup() {
  const {calories,protein,carbohydrates,fat}=NUTRITION_REFERENCE;
  return `<section class="reference-nutrition"><div class="panel-title"><span>Fixed reference (not actual intake)</span></div><div class="nutrition-total"><div><strong>${calories.toLocaleString()} kcal</strong><span>illustrative daily reference</span></div></div><div class="macro-list">
    ${macroRow("Protein", `${protein} g · ${(protein*4/calories*100).toFixed(1)}%`, protein*4/calories*100, "protein")}
    ${macroRow("Carbohydrates", `${carbohydrates} g · ${(carbohydrates*4/calories*100).toFixed(1)}%`, carbohydrates*4/calories*100, "carbs")}
    ${macroRow("Fat", `${fat} g · ${(fat*9/calories*100).toFixed(1)}%`, fat*9/calories*100, "fat")}
  </div><p class="cost-estimate-note">${REFERENCE_NOTE} Percentages are rounded. Recipe macro totals have not been calculated.</p></section>`;
}

function macroRow(label, value, percent, className) {
  return `<div class="macro-row ${className}"><div class="macro-head"><span>${label}</span><span>${value}</span></div><div class="macro-track"><div class="macro-fill" style="width:${percent}%"></div></div></div>`;
}

function progressItem(iconName, label, value, percent) {
  return `<div class="progress-item">${icon(iconName)}<div><div class="progress-copy"><strong>${label}</strong><span>${value}</span></div><div class="macro-track"><div class="macro-fill" style="width:${percent}%"></div></div></div></div>`;
}

function renderDayPlanner() {
  const itemCount = MEALS.filter((meal) => planFor(dayDate)[meal]).length;
  const calories = dayCalories(dayDate);
  const cost = dayCost(dayDate);
  return `
    <div class="day-view">
      <section class="day-timeline">
        <div class="timeline-head"><h2>${fmtLong(dayDate)}</h2><span class="status-pill">${itemCount} of 4 planned</span></div>
        ${["breakfast","lunch","snack","dinner"].map((meal, index) => {
          const item = recipeById(planFor(dayDate)[meal]);
          const times = ["8:00 AM", "12:30 PM", "3:30 PM", "6:00 PM"];
          const primary = item ? `<div class="timeline-row">
            <span class="meal-type-icon">${icon(MEAL_ICON[meal])}</span><span class="meal-time">${times[index]}</span>${recipeVisualMarkup(item, "timeline-visual")}<div class="timeline-copy"><strong>${esc(item.name)}</strong>${rankedSlotMarkup(item,dayDate,meal)}<div class="meal-occasion-tags">${occasionTagsMarkup(item)}</div><span>${MEAL_LABEL[meal]} · ${item.cal} kcal · <span class="meal-cost" data-meal-cost="${mealCostPeso(item)}">${fmtPeso(mealCostPeso(item))} est.</span></span></div><button class="icon-button" type="button" data-pick="${dayDate}|${meal}" aria-label="Change meal">${icon("ph-dots-three-vertical")}</button>
          </div>` : `<button class="timeline-row empty-day-row" type="button" data-pick="${dayDate}|${meal}"><span class="meal-type-icon">${icon(MEAL_ICON[meal])}</span><span class="meal-time">${times[index]}</span><span></span><span>Add ${MEAL_LABEL[meal].toLowerCase()}</span>${icon("ph-plus")}</button>`;
          return `<div class="timeline-meal-group">${primary}${renderCalendarMealOptions(dayDate, meal, item?.id)}${renderMealAlternatives(dayDate, meal, item)}${nearbyDining.renderMeal(item)}</div>`;
        }).join("")}
      </section>
      <aside class="surface day-summary"><div class="panel-title"><span>Daily overview</span>${icon("ph-info")}</div><div class="nutrition-total">${icon("ph-chart-donut")}<div><strong>${calories.toLocaleString()}</strong><span>estimated kcal in planned meals today</span></div></div><div class="nutrition-total daily-cost-total" data-day-cost="${cost}">${icon("ph-wallet")}<div><strong>${fmtPeso(cost)}</strong><span>estimated total for all meals today</span></div></div><div class="macro-list">${macroRow("Meals", `${itemCount} of 4`, itemCount * 25, "carbs")}</div><p class="cost-estimate-note">Ingredient-cost and calorie estimates are approximate.</p>${nutritionReferenceMarkup()}</aside>
    </div>`;
}

function nutritionGuidanceMarkup() {
  return `<details class="surface detail-section nutrition-guidance" style="margin:0 0 16px"><summary><strong>Healthy meals and reflux guidance</strong></summary>
    <p>Choose varied meals with protein, grains or root crops, vegetables, fruit and calcium-rich foods. Older adults need adequate energy and protein, not restrictive diets. Fortified foods can provide calcium, vitamin D and B12; discuss individual needs and supplements with a clinician.</p>
    <p>Flavor savory meals with measured mild herbs such as parsley, basil, rosemary, thyme, oregano, dill, bay leaf, sage or malunggay rather than salt or pungent seasonings; leave naturally sweet meals and drinks plain. <a href="/grocery#herbs-seasonings" data-route>View the herbs and seasonings guide</a>. Reflux triggers are individual. Tomatoes, acidic fruit, coffee, chocolate, mint, alcohol, spicy and rich foods may cause symptoms. If nighttime reflux occurs, allow three hours between eating and lying down. Seek medical advice for persistent symptoms or difficulty swallowing.</p>
    <p>Choose pasteurized dairy, cook eggs fully, fish to 63°C and poultry to 74°C; check fish for bones and refrigerate perishables within two hours (one hour in temperatures above 32°C). For allergies, kidney disease, diabetes, or medication restrictions, seek personalized advice. No recipe is medically certified or a weight-loss treatment.</p>
    <p><a href="${SENIOR_GUIDANCE.reflux}" target="_blank" rel="noopener noreferrer">NIDDK: reflux nutrition</a> · <a href="${SENIOR_GUIDANCE.nutrition}" target="_blank" rel="noopener noreferrer">NIA: older adult nutrition</a> · <a href="${SENIOR_GUIDANCE.foodSafety}" target="_blank" rel="noopener noreferrer">FoodSafety.gov: older adults</a></p>
  </details>`;
}

function recipeSeasoningMarkup(item,{compact=false}={}) {
 const reviewed=isCuratedSeniorRecipe(item),p=recipeSeasoningProfile(item,reviewed);
 const labels=p.preferred.map(esc).join(", ");
 if(compact)return `<p class="ny-small" data-recipe-seasoning="${p.status}"><strong>Seasoning:</strong> ${labels||"Natural flavor · no extra seasoning"}.${p.preferred.includes("bay leaf")?" Remove the whole leaf before serving.":""} Use only if tolerated.</p>`;
 const archivedOptions=!reviewed?state.recipes.filter(r=>isCuratedSeniorRecipe(r)&&r.cat===item.cat):[];
 const candidateScore=r=>{
  const input=(item.ingredients||[]).map(i=>String(i.name).toLowerCase());
  const tokens=recipeNameKey(item.name).split(" ");
  return r.ingredients.reduce((score,i)=>score+(input.some(n=>n===i.name.toLowerCase()||n.includes(i.name.toLowerCase())||i.name.toLowerCase().includes(n))?2:0),0)
   +recipeNameKey(r.name).split(" ").filter(t=>t.length>3&&tokens.includes(t)).length*3
   +(r.tags.some(t=>["vegetarian","fish","chicken","vegan"].includes(t)&&item.tags.includes(t))?2:0);
 };
 const alternative=archivedOptions.sort((a,b)=>candidateScore(b)-candidateScore(a)||a.name.localeCompare(b.name))[0];
 const archivedAlternative=!reviewed?`<p>${p.caution.length?"For a mild savory preparation, choose plain herbs such as parsley or basil instead of pungent or salty seasonings, if tolerated. ":""}${alternative?`<strong>Reviewed alternative:</strong> <a href="${recipePath(alternative)}" data-route>${esc(alternative.name)}</a>.`:'<a href="/recipes" data-route>Browse reviewed reflux-conscious recipes</a>.'} Do not treat replacing a spice as approval of the original meal.</p>`:"";
 return `<section class="surface detail-section" style="grid-column:1/-1" data-recipe-seasoning="${p.status}"><h2>Herbs &amp; seasonings</h2><p><strong>${reviewed?(labels?"Measured mild herbs: "+labels:"Natural flavor — no extra seasoning"):"Archived · not a reflux recommendation"}</strong></p>${!reviewed&&p.caution.length?`<p><strong>Seasonings to reconsider:</strong> ${p.caution.map(esc).join(", ")}.</p>`:""}<p>${esc(p.note)}</p>${archivedAlternative}<p><a href="/grocery#herbs-seasonings" data-route>Ingredient guide, brands and prices</a> · <a href="${SEASONING_GUIDANCE.sodium}" target="_blank" rel="noopener noreferrer">Sodium guidance</a></p></section>`;
}
function renderRecipeHealthNote(item) {
  const curated = isCuratedSeniorRecipe(item);
  const concerns = refluxConsiderations(item);
  const historical = item.source === "Google Calendar";
  const tags = curated ? "Reviewed reflux-conscious recipe adaptation — not clinical clearance." : "Archived recipe — excluded from senior meal recommendations and the active planner. It may contain reflux triggers or have incomplete nutrition information.";
  return `<section class="surface detail-section" style="grid-column:1/-1"><h2>Nutrition and reflux considerations</h2><p>${tags} ${historical ? "Imported personal calendar record, not a recommended diet protocol or daily target." : ""}</p>
    ${concerns.length ? `<p><strong>Check tolerance:</strong> ${concerns.map(esc).join("; ")}.</p>` : "<p>No common trigger detected by the ingredient-name screen; this is not a safety guarantee.</p>"}
    <p>Energy values are estimates. Adjust meals to appetite, allergies and clinical advice. ${curated ? "Ingredients are measured for one recipe serving; sides, sauces and drinks are accompaniments." : "Check serving yield, ingredient labels, allergens and preparation."}</p>
    <p><a href="${SENIOR_GUIDANCE.reflux}" target="_blank" rel="noopener noreferrer">Reflux guidance</a> · <a href="${SENIOR_GUIDANCE.foodSafety}" target="_blank" rel="noopener noreferrer">Food safety</a></p></section>`;
}

const NO_MILK_TAG = "No Milk Ingredient";
function hasNoMilkIngredient(item) {
  return Array.isArray(item?.ingredients) && item.ingredients.length > 0 && item.ingredients.every(i => typeof i?.name === "string" && i.name.trim()) && !hasMilkIngredient(item);
}
function isNoMilkTag(tag) {
  return /^no[\s-]+milk[\s-]+ingredients?$/i.test(String(tag).trim());
}
function visibleRecipeTags(item) {
  const tags = (item.tags || []).filter(tag => !isNoMilkTag(tag));
  return hasNoMilkIngredient(item) ? [NO_MILK_TAG, ...tags] : tags;
}
function refreshRecipeTags(item) {
  refreshOccasionTags(item);
  item.tags = (item.tags || []).filter(tag => !isNoMilkTag(tag)); // Derived from current ingredients, never a manual claim.
  const salad = /\bsalads?\b/i.test(item.name) || item.tags.some(t=>/^salads?$/i.test(t));
  item.tags = [...new Set([...(salad?["salad"]:[]),...item.tags.filter(t=>!/^salads?$/i.test(t))])];
  const salmon = isCuratedSeniorRecipe(item) && item.ingredients.some(i=>i.name.toLowerCase()==="boneless salmon fillet");
  item.tags = [...new Set([...(salmon?["salmon"]:[]),...item.tags.filter(t=>t!=="salmon")])];
  return item;
}
function occasionTagsMarkup(item) {
  return occasionTagsFor(item).map(tag=>`<span class="tag occasion-tag" data-occasion-tag="${tag}">${esc(occasionLabel(tag))}</span>`).join("");
}
function reviewedRecipePrice(item) { return isCuratedSeniorRecipe(item)||item.intakeDraft ? priceRecipe(item) : null; }
function mealRankCard({recipe:r,assessment:a}) {
  return `<article class="surface salad-rank-card meal-rank-card" data-meal-rank="${a.rank}" data-meal-rank-name="${esc(r.name)}">
    <a class="salad-rank-photo" href="${recipePath(r)}" data-route aria-label="View ${esc(r.name)}">${recipeVisualMarkup(r,"meal-ranking-visual")}<span class="salad-rank-badge" aria-label="Overall rank ${a.rank}">#${a.rank}</span></a>
    <div class="salad-rank-content"><div class="salad-rank-meta"><span>${a.group==="meal"?`#${a.categoryRank} ${esc(MEAL_LABEL[a.category])} · #${a.groupRank} complete meal`:`#${a.groupRank} ${esc(MEAL_RANK_GROUPS.find(g=>g.id===a.group).label.toLowerCase())}`}</span><span>${nyMoney(priceRecipe(r))} est./serving · ${r.time} min</span></div>
    <h3><a href="${recipePath(r)}" data-route>${esc(r.name)}</a></h3>
    ${a.provenance==="automatic"?'<p class="muted">Automatically derived planning rank · reviewed recipe</p>':""}<p><strong>Health benefits:</strong> ${esc(a.benefits)}</p>
    <p><strong>Reflux &amp; senior considerations:</strong> ${esc(a.cautions)}</p>
    <div class="tags"><span class="tag">${r.tags.includes("fish")?"Fish":r.tags.includes("chicken")?"Chicken":"Vegetarian"}</span>${r.tags.includes("salad")?'<span class="tag">Salad</span>':""}${occasionTagsMarkup(r)}</div>
    <a class="button secondary salad-rank-link" href="${recipePath(r)}" data-route>Ingredients &amp; recipe ${icon("ph-arrow-right")}</a></div></article>`;
}
function renderMealRanking() {
  const all=rankAllMeals(state.recipes);
  const reviewed=all.filter(x=>x.assessment), archive=all.filter(x=>!x.assessment);
  const visible=filterMealRanks(reviewed,mealRankFilters);
  const archivedMatches=filterMealRanks(archive,{query:mealRankFilters.query});
  const selects=[["role","Meal role",MEAL_RANK_FILTERS],["diet","Recipe type",[["all","All types"],["vegetarian","Vegetarian"],["fish","Fish"],["salmon","Salmon"],["chicken","Chicken"],["salad","Salad"]]],["occasion","Occasion",[["all","All occasions"],...OCCASIONS.map(o=>[o.key,o.label])]]];
  return `${heading("Meal rankings","Compare recipes for older adults with acid reflux, balanced nutrition and appropriate weight management.")}
    <div class="meal-ranking-page">
    <section class="surface salad-ranking-intro"><h2>How to use the ranking</h2>
      <div class="meal-rank-summary"><div><strong>${all.length}</strong><span>All recipes</span></div><div><strong>${reviewed.length}</strong><span>Reviewed &amp; ranked</span></div><div><strong>${archive.length}</strong><span>Archived / unassessed</span></div></div>
      <p>Complete meals rank first; accompaniments have their own ranks. Personal reflux triggers vary, and lower rank does not mean unhealthy.</p>
      <details class="ny-ranking-method"><summary>Ranking criteria, health guidance &amp; sources</summary><ul><li>Reflux considerations: mild preparation, common trigger ingredients and individual tolerance.</li><li>Balanced nutrition: meaningful protein, cooked produce, fiber and nourishing energy sources.</li><li>Senior suitability: gentle texture, safe preparation and practical meal role.</li><li>Weight management: satisfying, adequately nourishing meals; no points for lower calories, no restriction target.</li></ul><p>Editorial and automatically derived meal-planning priorities for exact reviewed recipes, not a clinical health score, verified nutrient analysis or a guarantee of reflux safety. Preserve adequate food, protein and hydration; consider intentional weight loss only when clinically appropriate with a clinician or dietitian. Do not skip meals or replace them with low-calorie beverages. Consider smaller comfortable meals and avoiding meals close to lying down if nighttime reflux occurs.</p><p class="salad-source-links"><a href="${MEAL_RANKING_SOURCES.reflux}" target="_blank" rel="noopener noreferrer">NIDDK reflux</a> · <a href="${MEAL_RANKING_SOURCES.olderAdults}" target="_blank" rel="noopener noreferrer">NIA older adult nutrition</a> · <a href="${MEAL_RANKING_SOURCES.weight}" target="_blank" rel="noopener noreferrer">NIDDK healthy weight</a> · <a href="${MEAL_RANKING_SOURCES.foodSafety}" target="_blank" rel="noopener noreferrer">Food safety for older adults</a></p></details>
      <p class="muted">Recipe illustrations · Metro Manila estimates (${PRICE_DATE}), not checkout quotes.</p>
    </section>
    <section class="surface meal-rank-controls" aria-label="Filter meal rankings"><div class="meal-rank-filter-grid"><label for="mealRankSearch">Search recipes or ingredients<input id="mealRankSearch" class="search-input" type="search" placeholder="e.g. salmon, tofu, squash" value="${esc(mealRankFilters.query)}"></label>${selects.map(([key,label,options])=>`<label for="mealRank-${key}">${label}<select id="mealRank-${key}" data-meal-rank-filter="${key}">${options.map(([v,l])=>`<option value="${esc(v)}" ${mealRankFilters[key]===v?"selected":""}>${esc(l)}</option>`).join("")}</select></label>`).join("")}</div><div class="meal-rank-filter-end"><p class="muted" aria-live="polite" data-meal-rank-count>${visible.length} matching reviewed recipes · ranks stable within this catalog</p><button class="button secondary" type="button" data-reset-meal-rank>Reset filters</button></div></section>
    ${MEAL_RANK_GROUPS.map(group=>{const rows=visible.filter(x=>x.assessment.group===group.id);return rows.length?`<section class="meal-rank-group" data-meal-rank-group="${group.id}"><div class="meal-rank-group-head"><h2>${esc(group.label)} (${rows.length})</h2><p>${esc(group.description)}</p></div><div class="salad-rank-grid">${rows.map(mealRankCard).join("")}</div></section>`:"";}).join("")||'<div class="surface empty-state">No reviewed recipes match these filters. Try another search or reset the filters.</div>'}
    <details class="surface meal-rank-archive" data-meal-rank-archive ${mealRankArchiveOpen||mealRankFilters.query?"open":""}><summary>Archived or unassessed recipes (${archive.length})</summary><p>Archived recipes and custom drafts are excluded from the reviewed planner. Drafts get a preliminary planning rank and metadata on their recipe page. They may contain triggers; lack of an ingredient warning is not proof of suitability. Role, recipe-type and occasion filters apply only to reviewed recipes.</p><p class="muted">${archivedMatches.length} matching archived recipes</p><ul class="meal-rank-archive-list">${archivedMatches.map(({recipe:r,flags,seasoningCautions})=>`<li>${recipeVisualMarkup(r,"meal-archive-thumb",{mini:true})}<div><a href="${recipePath(r)}" data-route>${esc(r.name)}</a><small>${esc(r.intakeDraft?preliminaryRecipeAssessment(r).priority+" · Draft assessment":([...new Set([...flags,...seasoningCautions])].join("; ")||"Not assessed for senior reflux suitability."))}</small></div></li>`).join("")}</ul>${archivedMatches.length?"":"<p>No archived recipes match this search.</p>"}</details>
    </div>`;
}
function draftIntakeMarkup(item,{preview=false}={}){
  const a=preliminaryRecipeAssessment(item),cost=recipePriceBreakdown(item),tags=suggestedCelebrationTags(item);
  const all=state.recipes.filter(r=>r.intakeDraft&&!isCuratedSeniorRecipe(r)).map(r=>({r,a:preliminaryRecipeAssessment(r)})).sort((x,y)=>y.a.points-x.a.points||x.r.name.localeCompare(y.r.name));
  const rank=all.findIndex(x=>x.r.id===item.id)+1;
  const estimate=cost.complete?nyMoney(cost.total)+" estimated ingredients / listed recipe":cost.items.length?nyMoney(cost.knownTotal)+" known ingredient subtotal; missing "+cost.unpriced.map(x=>x.name).join(", "):"Enter measured ingredients for a price estimate.";
  return `<div class="intake-summary" data-recipe-intake><h3>Automatic recipe assessment</h3><p><strong>${!preview&&rank?`Draft planning rank #${rank} of ${all.length} · `:""}${esc(a.priority)}</strong> · Not reviewed for individual reflux needs.</p><p>${esc(a.benefits)}</p><p><strong>Check:</strong> ${esc(a.cautionText)}</p><p><strong>Price:</strong> ${esc(estimate)}. Metro Manila reference rates (${PRICE_DATE}); not checkout quotes.</p><p><strong>Suggested celebrations:</strong> ${tags.length?tags.map(t=>esc(occasionLabel(t))).join(" · "):"None until suitable recipe details are available."}</p><p class="muted">Suggestions are not active celebration tags. Custom drafts stay out of the reviewed planner and public menu. While a finished-dish preview is queued or unavailable, ingredient illustrations are labeled as such.</p></div>`;
}
function mealRankingDetailMarkup(item){
  const a=mealRankAssessment(item);
  if(!a&&item.intakeDraft)return `<section class="surface detail-section meal-detail-rank" style="grid-column:1/-1">${draftIntakeMarkup(item)}<a href="/meal-ranking" data-route>Compare reviewed meal rankings</a></section>`;
  return `<section class="surface detail-section meal-detail-rank" style="grid-column:1/-1"><h2>${a?`Meal ranking · #${a.rank}`:"Meal ranking · Not assessed"}</h2>${a?`${a.provenance==="automatic"?'<p class="muted">Automatically derived planning rank · reviewed recipe</p>':""}<p><strong>Within role:</strong> #${a.groupRank} ${esc(MEAL_RANK_GROUPS.find(g=>g.id===a.group).label.toLowerCase())}${a.group==="meal"?` · #${a.categoryRank} ${esc(MEAL_LABEL[a.category].toLowerCase())}`:""}</p><p><strong>Health benefits:</strong> ${esc(a.benefits)}</p><p><strong>Consider:</strong> ${esc(a.cautions)}</p>`:"<p>Not ranked or recommended for the reviewed senior meal plan. The original recipe may contain reflux triggers, or its ingredients or method may have changed.</p>"}<a href="/meal-ranking" data-route data-meal-rank-all>Compare all meal rankings</a></section>`;
}
function renderSaladRanking() {
  const all=rankSalads(state.recipes);
  const reviewed=all.filter(x=>x.assessment);
  const unranked=all.filter(x=>!x.assessment);
  const rows=reviewed.map(({recipe:r,assessment:a})=>`<article class="surface salad-rank-card" data-salad-rank="${a.rank}" data-salad-name="${esc(r.name)}">
    <a class="salad-rank-photo" href="${recipePath(r)}" data-route aria-label="View ${esc(r.name)}">${recipeVisualMarkup(r,"salad-ranking-visual")}<span class="salad-rank-badge">#${a.rank}</span></a>
    <div class="salad-rank-content"><div class="salad-rank-meta"><span>${esc(a.course)} · ${r.tags.includes("fish")?"Fish":"Vegetarian"}</span><span>${nyMoney(priceRecipe(r))} est./serving</span></div>
    <h2><a href="${recipePath(r)}" data-route>${esc(r.name)}</a></h2>
    <p><strong>Health benefits:</strong> ${esc(a.benefits)}</p>
    <p><strong>Reflux &amp; senior considerations:</strong> ${esc(a.cautions)}</p>
    <div class="tags">${occasionTagsMarkup(r)}</div><a class="button secondary salad-rank-link" href="${recipePath(r)}" data-route>Ingredients &amp; recipe ${icon("ph-arrow-right")}</a></div></article>`).join("");
  return `${heading("Salad rankings","Compare all current salads for older adults with acid reflux.",'<a class="button secondary" href="/meal-ranking" data-route>All meal rankings</a>')}
    <div class="salad-ranking-page"><section class="surface salad-ranking-intro"><h2>How to use this ranking</h2><p><strong>${reviewed.length} reviewed original recipes</strong> · ${unranked.length} archived or not assessed</p><p>Balanced, gently cooked main dishes come first. Sides and desserts complement meals. Personal reflux triggers vary; ranks are meal-planning guidance, not clinical scores.</p><details class="ny-ranking-method"><summary>Ranking criteria, health guidance &amp; sources</summary><p>Prioritize mild cooking, lean or plant protein, cooked produce, nourishing grains and comfortable texture. Higher-fat dishes or ingredients that may cause bloating are placed lower. The order is editorial, not a laboratory nutrient analysis. Sides and desserts are not inherently less healthy.</p><p>Choose foods and portions that you tolerate; do not use a salad ranking to restrict calories or replace adequate meals. Ask a clinician or dietitian about intentional weight loss, special dietary needs or swallowing problems.</p><p class="salad-source-links"><a href="${SENIOR_GUIDANCE.reflux}" target="_blank" rel="noopener noreferrer">NIDDK reflux guidance</a> · <a href="${SENIOR_GUIDANCE.nutrition}" target="_blank" rel="noopener noreferrer">NIA older-adult nutrition guidance</a></p></details><p class="muted">Recipe illustrations · Metro Manila estimates (${PRICE_DATE}), not checkout quotes.</p></section>
    <div class="salad-rank-grid">${rows||'<p>No assessed salads are available.</p>'}</div>
    <section class="surface salad-ranking-intro"><h2>Archived or unassessed salads (${unranked.length})</h2><p>Listed for completeness, not recommended or ranked. Archived recipes are excluded from the planner and may contain reflux triggers. Changes to reviewed ingredients or methods require a new assessment.</p>${unranked.length?`<ul class="salad-unranked">${unranked.map(({recipe:r,flags})=>`<li><a href="${recipePath(r)}" data-route>${esc(r.name)}</a><small>${esc(flags.length?flags.join("; "):"Not reviewed; absence of a flagged ingredient does not establish suitability.")}</small></li>`).join("")}</ul>`:'<p>No unassessed salads.</p>'}</section></div>`;
}
function renderRecipes() {
  const query = recipeQuery.trim().toLowerCase();
  const list = state.recipes.filter((item) => {
    const matchesCategory = recipeCat === "all" || item.cat === recipeCat;
    const haystack = [item.name, ...(item.aliases || []), ...visibleRecipeTags(item), ...occasionTagsFor(item).map(occasionLabel), ...item.ingredients.map((ingredient) => ingredient.name)].join(" ").toLowerCase();
    return (!recipeNoMilk || hasNoMilkIngredient(item)) && matchesCategory && (recipeCollection === "archive" ? !isCuratedSeniorRecipe(item) : isCuratedSeniorRecipe(item) && (recipeCollection === "senior" || item.tags.includes(recipeCollection))) && (recipeKind === "all" || (recipeKind === "salad" ? item.tags.includes("salad") : isCuratedSeniorRecipe(item) && item.tags.includes(recipeKind))) && (recipeOccasion === "all" || occasionTagsFor(item).includes(recipeOccasion)) && (!query || haystack.includes(query));
  });
  if(recipeKind==="salad"&&recipeCollection!=="archive") list.sort((a,b)=>(saladAssessment(a)?.rank??Infinity)-(saladAssessment(b)?.rank??Infinity));
  const actions = `<div class="new-year-planner-actions"><a class="button secondary" href="/meal-ranking" data-route>All meal rankings</a><a class="button secondary" href="/birthday" data-route>Birthday plan</a><a class="button secondary" href="/salad-ranking" data-route>Salad rankings</a><a class="button secondary" href="/new-years-eve#ny-ranking" data-route>New Year’s Eve ranking</a><button class="button" type="button" data-new-recipe>${icon("ph-plus")} Add Recipe</button></div>`;
  return `
    ${heading("Recipes", "Browse reviewed reflux-conscious meals for older adults, with measured ingredients and cooking instructions. Individual tolerance varies; nutrition estimates are not medical advice.", actions)}
    ${nutritionGuidanceMarkup()}
    ${cloudDishQueueMarkup()}
    ${dishImageQueueMarkup()}
    <div class="page-controls recipe-collection-controls"><div class="filter-row" role="group" aria-label="Recipe collection">${[["senior","Reviewed reflux-conscious"],["vegetarian","Vegetarian"],["fish","Fish"],["salmon","Salmon"],["chicken","Chicken"],["archive","Archived / drafts · not for planner"]].map(([value,label]) => { const count=state.recipes.filter(r=>value==="archive"?!isCuratedSeniorRecipe(r):isCuratedSeniorRecipe(r)&&(value==="senior"||r.tags.includes(value))).length;return `<button class="chip ${recipeCollection===value?"active":""}" type="button" aria-pressed="${recipeCollection===value}" data-recipe-collection="${value}">${label} (${count})</button>`; }).join("")}</div>
      ${recipeCollection==="archive"?'<p class="diabetes-planner-note">Archived recipes and custom drafts cannot be selected in the reviewed planner. Drafts receive preliminary rankings, prices and suggested celebration tags. Open an original recipe for its seasoning cautions and a reviewed alternative.</p>':""}
      <div class="filter-row" role="group" aria-label="Reviewed recipe course">${[["all","All courses"],["main","Mains"],["pasta","Pasta"],["noodles","Noodles"],["soup","Soups"],["side","Sides"],["salad","Salads"],["appetizer","Appetizers"],["dessert","Desserts"],["beverage","Drinks"],["sauce","Sauces"]].map(([value,label]) => `<button class="chip ${recipeKind === value ? "active" : ""}" type="button" aria-pressed="${recipeKind === value}" data-recipe-kind="${value}">${label}</button>`).join("")}</div>
      ${recipeCollection === "archive" ? "" : `<div class="filter-row occasion-filters" role="group" aria-label="Celebration"><button class="chip ${recipeOccasion === "all" ? "active" : ""}" type="button" data-recipe-occasion="all" aria-pressed="${recipeOccasion === "all"}">All occasions</button>${OCCASIONS.map(o => { const count=state.recipes.filter(r=>occasionTagsFor(r).includes(o.key)&&(recipeCollection==="senior"||r.tags.includes(recipeCollection))).length;return `<button class="chip ${recipeOccasion===o.key?"active":""}" type="button" data-recipe-occasion="${o.key}" aria-pressed="${recipeOccasion===o.key}">${esc(o.label)} (${count})</button>`; }).join("")}</div>${recipeOccasion==="media-noche"?'<p class="muted">Plan your festive dinner earlier if late eating worsens reflux. Enjoy individual portions according to comfort.</p>':""}`}
      <div class="filter-row" role="group" aria-label="Ingredient preference"><button class="chip ${recipeNoMilk?"active":""}" type="button" data-recipe-no-milk aria-pressed="${recipeNoMilk}">${NO_MILK_TAG}</button></div>
      ${recipeNoMilk?'<p class="muted">Based on listed ingredients, including dairy and plant milk exclusions. Check packaged-food labels and cross-contact; not an allergy-safety guarantee.</p>':""}
      <p class="muted" aria-live="polite">${list.length} matching recipes</p></div>
    <div class="page-controls">
      <div class="filter-row">
        ${["all", ...MEALS].map((category) => `<button class="chip ${recipeCat === category ? "active" : ""}" type="button" aria-pressed="${recipeCat === category}" data-recipe-cat="${category}">${category === "all" ? "All recipes" : MEAL_LABEL[category]}</button>`).join("")}
      </div>
      <input class="search-input" id="recipeSearch" type="search" aria-label="Filter recipes by name or ingredients" placeholder="Search recipes or ingredients" value="${esc(recipeQuery)}" />
    </div>
    ${list.length ? `<div class="recipe-grid">${list.map((item) => `
      <article class="recipe-entry"><a class="recipe-card" href="${recipePath(item)}" data-route>
        ${recipeVisualMarkup(item, "recipe-card-visual")}
        <div class="recipe-card-body">${recipeKind==="salad"&&saladAssessment(item)?`<span class="salad-card-rank">#${saladAssessment(item).rank} · Salad meal-selection rank</span>`:""}<h2>${esc(item.name)}</h2><div class="recipe-meta"><span>${MEAL_LABEL[item.cat]}</span><span>~${item.cal} kcal</span><span>${item.time} min</span>${reviewedRecipePrice(item)!==null?`<span class="recipe-card-price">${nyMoney(reviewedRecipePrice(item))} est./${item.intakeDraft?"recipe":"serving"}</span>`:""}</div>${(!isCuratedSeniorRecipe(item)?'<p class="muted">'+(item.intakeDraft?'Draft · '+esc(preliminaryRecipeAssessment(item).priority):'Archived')+' · not eligible for planner</p>':"" )}<div class="tags">${visibleRecipeTags(item).filter(tag=>!OCCASIONS.some(o=>o.key===tag)).slice(0, 3).map((tag) => `<span class="tag">${esc(tag)}</span>`).join("")}${occasionTagsMarkup(item)}</div></div>
      </a>${nearbyDining.renderMeal(item, { limit: 2 })}</article>`).join("")}</div>` : `<div class="surface empty-state">${icon("ph-bowl-food")}No recipes match those filters.</div>`}`;
}

function recipePreferenceAlternatives(item){
 const choices=PREFERENCE_RULES.filter(rule=>rule.matches(item)).map(rule=>({rule,alternative:preferenceAlternativeFor({meal:item.cat,currentItem:item,recipes:state.recipes,rule})}));
 return choices.length?`<section class="surface detail-section"><h2>Meal alternatives</h2>${choices.map(({rule,alternative})=>alternative?`<a class="meal-alternative" href="${recipePath(alternative)}" data-route>${recipeVisualMarkup(alternative,"",{mini:true})}<span><small>${esc(rule.label)}</small><strong>${esc(alternative.name)}</strong><span class="alternative-nutrition">${alternative.cal} kcal estimated · View recipe</span></span>${icon("ph-arrow-right")}</a>`:`<p>No reviewed ${esc(rule.label.toLowerCase())} for this course.</p>`).join("")}<p class="recipe-visual-note">Milk-free ingredient options omit declared dairy and plant milks. Check packaged-food labels and cross-contact if avoiding milk for allergy.</p></section>`:"";
}
function renderRecipeDetail(item) {
  if (!item) return renderNotFound();
  const estimate=reviewedRecipePrice(item);
  const calendarNotes = [...new Set([...(item.sourceNotes || []), item.sourceNote].filter(Boolean))];
  const isBodyCard = item.source === "Body Card";
  const sourceHeading = isCuratedSeniorRecipe(item) ? "Original NourishPlan recipe" : item.source === "Google Calendar" ? "Imported from Google Calendar"
    : item.source === "Sariwa Table" ? "From Sariwa Table"
    : isBodyCard ? "From Body Card Nutrition" : "Adapted from your attachment";
  const sourceLink = isBodyCard
    ? '<a href="https://body-card.ajmillertperez562.chatgpt.site/#nutrition" target="_blank" rel="noopener noreferrer">View original Body Card recipes ↗</a>'
    : item.source === "Sariwa Table"
      ? '<a href="https://sariwa-table-ph.vercel.app/" target="_blank" rel="noopener noreferrer">View original menu ↗</a>' : "";
  const sourceNote = item.source && calendarNotes.length
    ? `<section class="surface detail-section calendar-source-note" style="grid-column:1/-1"><h2>${icon(item.source === "Google Calendar" ? "ph-calendar-check" : item.source === "Sariwa Table" || isBodyCard ? "ph-link" : "ph-file-pdf")} ${sourceHeading}</h2>${sourceLink}${calendarNotes.map((note) => `<p>${esc(note)}</p>`).join("")}<span>${esc(item.sourceCalendar || item.source)} · Calories and preparation time are practical estimates.</span></section>`
    : "";
  return `
    <nav class="detail-breadcrumbs" aria-label="Breadcrumb"><a href="/recipes" data-route>Recipes</a>${icon("ph-caret-right")}<span>${esc(item.name)}</span></nav>
    <div class="detail-title"><div><h1>${esc(item.name)}</h1><p>${MEAL_LABEL[item.cat]} · ${item.cal} kcal · ${item.time} min</p><div class="tags">${visibleRecipeTags(item).filter(tag=>!OCCASIONS.some(o=>o.key===tag)).map((tag) => `<span class="tag">${esc(tag)}</span>`).join("") + occasionTagsMarkup(item)}</div></div><div><button class="button secondary" type="button" data-edit-recipe="${item.id}">${icon("ph-pencil-simple")} Edit recipe</button></div></div>
    <div class="detail-grid">
      ${sourceNote}
      ${renderRecipeHealthNote(item)}
      ${recipeSeasoningMarkup(item)}
      ${mealRankingDetailMarkup(item)}
      ${saladAssessment(item)?`<section class="surface detail-section salad-detail-rank" style="grid-column:1/-1"><h2>Salad ranking · #${saladAssessment(item).rank}</h2><p><strong>Why it ranks here:</strong> ${esc(saladAssessment(item).benefits)}</p><p><strong>Consider:</strong> ${esc(saladAssessment(item).cautions)}</p><a href="/salad-ranking" data-route>Compare all salads</a></section>`:""}
      ${hasNoMilkIngredient(item)?'<p class="muted" style="grid-column:1/-1">No Milk Ingredient means no declared dairy or plant-milk ingredient was detected. Check packaged-food labels and cross-contact.</p>':""}
      ${recipePreferenceAlternatives(item)}
      <section class="surface detail-section"><h2>Ingredients</h2>${estimate!==null?`<div class="ny-dish-price"><strong>${nyMoney(estimate)}</strong><span>est. ingredient cost ${item.intakeDraft?"for listed quantities":"per recipe serving"}</span></div><p class="ny-small">Metro Manila, ${PRICE_DATE}. Reference and modeled rates, not checkout quotes. <a href="/new-years-eve#ny-budget" data-route>Pricing method &amp; sources</a>.</p>`:""}${item.ingredients.map((ingredient) => `<div class="ingredient-row"><span>${esc(ingredient.name)}</span><span class="recipe-ingredient-amount"><strong>${ingredient.qty} ${esc(ingredient.unit)}</strong>${estimate!==null?`<small>${nyMoney(priceIngredient(ingredient))} est.</small>`:""}</span></div>`).join("") || '<div class="empty-state">No ingredients listed.</div>'}</section>
      <aside class="surface detail-section"><h2>Meal overview</h2>${recipeVisualMarkup(item, "recipe-detail-visual")}${automaticDishImageMarkup(item)}${nearbyDining.renderMeal(item, { limit: 6 })}<div class="grocery-bridge" style="grid-template-columns:1fr"><a href="/grocery" data-route>${icon("ph-basket")}<div><strong>Check your grocery list</strong><span>See what you already have and what to buy</span></div>${icon("ph-caret-right")}</a></div></aside>
      <section class="surface detail-section" style="grid-column:1/-1"><h2>Method</h2>${item.steps.map((step, index) => `<div class="step-row"><span class="step-number">${index + 1}</span><span>${esc(step)}</span></div>`).join("") || '<div class="empty-state">No steps listed.</div>'}</section>
    </div>`;
}

function ingredientImageMarkup(name) {
  const visual = ingredientVisual(name);
  if (!visual) return `<span class="ingredient-thumb ingredient-thumb-unavailable" role="img" aria-label="No verified illustration for ${esc(name)}">${icon("ph-image")}</span>`;
  return `<span class="ingredient-thumb" role="img" aria-label="Illustration of ${esc(name)}" style="background-image:url('${visual.path}');background-size:400% ${visual.rows*100}%;background-position:${visual.x}% ${visual.y}%"></span>`;
}
function ingredientProductMarkup(item, {showName=true,showBrand=true}={}) {
  const info = ingredientGuidance(item.name);
  const example = brandExample(item.name);
  const brand = String(item.brand || '').trim();
  const herb = herbSeasoning(item.name);
  return `<div class="ingredient-media">${ingredientImageMarkup(item.name)}<div class="ingredient-copy">${showName?`<strong>${esc(item.name)}</strong>`:''}<span class="ingredient-status ingredient-status-${info.status}">${esc(info.label)}</span>${showBrand&&brand?`<span class="ingredient-brand">Recorded brand: ${esc(brand)} · verify label</span>`:''}${example?`<span class="ingredient-brand">Brand example: ${esc(example[0])}</span>`:info.packaged?'<span class="ingredient-brand">Any brand meeting the label criteria</span>':''}${herb?`<span class="ingredient-price">${nyMoney(herb.price)} est. / ${herb.qty} ${esc(herb.unit)} reference pack</span>`:''}<span class="ingredient-advice">${esc(info.note)}</span></div></div>`;
}
function brandSourceMarkup(name) { const example=brandExample(name);return example?`<a class="ingredient-source" target="_blank" rel="noopener noreferrer" href="${esc(example[1])}">Check example label ↗</a>`:''; }
function onHandBrandsMarkup(key) { const brands=[...new Set(state.inventory.filter(i=>keyOf(i.name,i.unit)===key&&i.qty>0&&i.brand).map(i=>String(i.brand)))];return brands.length?`<span class="ingredient-brand">Recorded on hand: ${esc(brands.join(', '))}</span>`:''; }
function shoppingGuidance() {
  return `<div class="shopping-guidance surface"><strong>Reflux-conscious grocery guide</strong><p>Choose plain, minimally processed ingredients, no added sugar where possible, and lower sodium and fat. Personal triggers and allergies vary. Ingredient illustrations show the food, not actual branded packaging. Brand examples are sourced options, not certifications or stock guarantees. <a href="${GROCERY_HEALTH_SOURCE}" target="_blank" rel="noopener noreferrer">GERD food guidance (NIDDK)</a>. Keep perishables chilled, choose pasteurized dairy and cook fish, eggs and chicken thoroughly. <a href="https://www.fda.gov/consumers/consumer-updates/are-you-storing-food-safely" target="_blank" rel="noopener noreferrer">Food storage guidance (FDA)</a>.</p></div>`;
}
function herbCatalogMarkup(page) {
  const planned = page==='grocery' ? groceryData().toBuy : [];
  return `<section class="surface herb-catalog" id="herbs-seasonings" aria-labelledby="herb-catalog-title">
    <div class="herb-heading"><div><h2 id="herb-catalog-title">Herbs &amp; seasonings</h2><p>22 ingredient choices · Philippine reference prices · ${HERB_PRICE_DATE}</p></div><a class="button secondary small" href="/${page==='inventory'?'grocery':'inventory'}#herbs-seasonings" data-route>${page==='inventory'?'View grocery':'View inventory'}</a></div>
    <p class="herb-intro">Choose mild herbs to flavor meals instead of salt. Individual reflux triggers vary; optional and limited seasonings stay outside the recommended cart. Culinary quantities only, not supplements or reflux treatments. Illustrations show ingredients, not brand packaging. Prices are retailer reference estimates per stated pack, not live offers or per-serving costs. <a href="${GROCERY_HEALTH_SOURCE}" target="_blank" rel="noopener noreferrer">GERD guidance</a> · <a href="${SODIUM_SOURCE}" target="_blank" rel="noopener noreferrer">Sodium guidance</a>.</p>
    ${HERB_GROUPS.map(group=>`<div class="herb-group" data-herb-tier="${group.id}"><h3>${esc(group.title)} <span class="status-pill">${HERB_SEASONINGS.filter(h=>h.tier===group.id).length}</span></h3><p>${esc(group.description)}</p><div class="herb-grid">${HERB_SEASONINGS.filter(h=>h.tier===group.id).map(h=>{
      const stock=state.inventory.filter(i=>herbSeasoning(i.name)?.name===h.name && i.qty>0);
      const alreadyExtra=state.extras.some(i=>herbSeasoning(i.name)?.name===h.name);
      const alreadyPlanned=planned.some(i=>herbSeasoning(i.name)?.name===h.name);
      const status=stock.length ? `On hand: ${stock.map(i=>`${i.qty} ${esc(i.unit)}`).join(', ')}` : 'No positive quantity recorded';
      return `<article class="herb-card herb-card-${group.id}" data-herb-name="${esc(h.name)}">${ingredientProductMarkup(h,{showBrand:false})}<a class="herb-source" href="${esc(h.source)}" target="_blank" rel="noopener noreferrer">Price / product reference ↗</a><div class="herb-card-footer"><span>${status}</span>${page==='inventory'? `<button class="button secondary small" type="button" data-track-herb="${esc(h.name)}">Record stock</button>`: `<button class="button secondary small" type="button" data-shop-herb="${esc(h.name)}" ${alreadyExtra||alreadyPlanned?'disabled':''}>${alreadyExtra?'Already saved':alreadyPlanned?'On weekly list':group.id==='preferred'?'Add to list':'Save for review'}</button>`}</div></article>`;
    }).join('')}</div></div>`).join('')}
    <p class="herb-intro"><strong>Skip common triggers:</strong> chili, hot sauces, mint, citrus/vinegar-based dressings and salty seasoning blends. Use the ingredient labels and personal tolerance, not brand names alone.</p>
  </section>`;
}
function renderInventory() {
  const all = [...state.inventory].sort((a, b) => a.name.localeCompare(b.name));
  const reviewed = all.filter(item=>ingredientGuidance(item.name).status==='reviewed');
  const review = all.filter(item=>ingredientGuidance(item.name).status!=='reviewed');
  const items = inventoryScope==='reviewed'?reviewed:review;
  const actions = `<div class="herb-page-actions"><a class="button secondary" href="#herbs-seasonings">Herbs &amp; seasonings</a><button class="button" type="button" data-new-inventory>${icon("ph-plus")} Add Item</button></div>`;
  return `${heading("Inventory", "Track ingredients for reviewed meals and keep other pantry stock separately.", actions)}
    ${shoppingGuidance()}
    <div class="recipe-collection-filters" role="group" aria-label="Inventory review status"><button class="button secondary small" data-inventory-scope="reviewed" aria-pressed="${inventoryScope==='reviewed'}">Reviewed ingredients (${reviewed.length})</button><button class="button secondary small" data-inventory-scope="review" aria-pressed="${inventoryScope==='review'}">Other stock / review (${review.length})</button></div>
    <section class="list-surface"><div class="table-head"><span>Item</span><span>Quantity</span><span>Actions</span></div>
      ${items.length ? items.map((item) => `<div class="inventory-row"><div class="item-name">${ingredientProductMarkup(item)}${brandSourceMarkup(item.name)}<span>${item.unit ? `Measured in ${esc(item.unit)}` : "Counted by item"}</span></div>
        <div class="quantity-controls"><button type="button" data-inventory-minus="${item.id}" aria-label="Decrease ${esc(item.name)} quantity">${icon("ph-minus")}</button><span>${item.qty} ${esc(item.unit)}</span><button type="button" data-inventory-plus="${item.id}" aria-label="Increase ${esc(item.name)} quantity">${icon("ph-plus")}</button></div>
        <div class="row-actions"><button class="icon-button" type="button" data-inventory-brand="${esc(item.id)}" aria-label="Edit brand for ${esc(item.name)}" title="Edit brand">${icon("ph-pencil-simple")}</button><button class="icon-button" type="button" data-inventory-delete="${item.id}" aria-label="Delete ${esc(item.name)}">${icon("ph-trash")}</button></div></div>`).join("") : `<div class="empty-state">${icon("ph-archive")}No items in this group.</div>`}</section>
    ${herbCatalogMarkup("inventory")}`;
}

function grocerySectionHeader(section, label, count, extraActions = "") {
  const expanded = grocerySections[section];
  const contentId = `grocery-${section}-content`;
  return `<div class="list-section-title collapsible-section-title">
    <div class="grocery-section-label"><span>${label}</span><span class="status-pill">${count} item${count === 1 ? "" : "s"}</span></div>
    <div class="list-section-actions">${extraActions}<button class="button secondary small section-toggle" type="button" data-grocery-section-toggle="${section}" aria-expanded="${expanded}" aria-controls="${contentId}">${icon(expanded ? "ph-caret-up" : "ph-caret-down")} ${expanded ? "Collapse" : "Expand"}</button></div>
  </div>`;
}

function grocerySectionContent(section, content) {
  return `<div class="grocery-section-content" id="grocery-${section}-content" ${grocerySections[section] ? "" : "hidden"}>${content}</div>`;
}

const nyMoney=n=>n===null||!Number.isFinite(n)?"Not priced":new Intl.NumberFormat("en-PH",{style:"currency",currency:"PHP",minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
const nyRange=(a,b)=>a===b?nyMoney(a):nyMoney(a)+"–"+nyMoney(b);
const nyQty=n=>new Intl.NumberFormat("en-PH",{maximumFractionDigits:2}).format(n);
function renderNewYearDish(slot){
 const r=slot.recipe;
 if(!r)return `<article class="surface ny-dish"><h3>${esc(slot.label)}</h3><p>No eligible reviewed recipe is available in this category. Change menu preferences or restore the catalog recipe.</p></article>`;
 const milk=hasMilkIngredient(r), caldo=hasArrozCaldo(r), perServing=priceRecipe(r), batch=perServing===null?null:perServing*slot.servings;
 const alternative=slot.options.find(x=>x.name!==r.name&&!hasMilkIngredient(x)&&!hasArrozCaldo(x));
 const selectOptions=slot.options.map(x=>`<option value="${esc(x.name)}" ${x.name===r.name?"selected":""}>${esc(x.name)}${!hasMilkIngredient(x)?" · no declared milk":""}</option>`).join("");
 const ingredientRows=r.ingredients.map(i=>`<li><strong>${nyQty(i.qty*slot.servings)} ${esc(i.unit)}</strong><span>${esc(i.name)}</span></li>`).join("");
 return `<article class="surface ny-dish" data-ny-slot="${esc(slot.id)}" data-ny-recipe="${esc(r.name)}" data-ny-dish-cost="${batch??""}">
   <a class="ny-dish-image" href="${recipePath(r)}" data-route aria-label="Open recipe for ${esc(r.name)}">${recipeVisualMarkup(r,"ny-recipe-visual")}</a>
   <div class="ny-dish-body">
     <div class="ny-dish-course"><span>${esc(slot.label)}</span><span>${r.tags.includes("fish")?"Fish":r.tags.includes("chicken")?"Chicken":"Vegetarian"}${r.tags.includes("salad")?" · Salad":""}</span></div>
     <h3>${esc(r.name)}</h3><p class="ny-meta">${r.time} min · ~${r.cal} kcal per original recipe serving</p>
     ${slot.occasion==="birthday"&&occasionTagsFor(r).includes("birthday")?'<div class="tags"><span class="tag occasion-tag" data-occasion-tag="birthday">Birthday celebrations</span></div>':""}
     <div class="ny-dish-price"><strong>${nyMoney(batch)}</strong><span>estimated batch · ${nyMoney(perServing)} / recipe serving</span></div>
     <div class="ny-dish-controls">
       <label>Choose dish <select data-ny-choice="${esc(slot.id)}" aria-label="Choose ${esc(slot.label.toLowerCase())}">${selectOptions}</select></label>
       <label>Recipe servings to prepare <input type="number" min="1" max="40" step="1" value="${slot.servings}" data-ny-batch="${esc(slot.id)}" aria-label="${esc(slot.label)} servings to prepare"></label>
     </div>
     ${(milk||caldo)&&alternative?`<button type="button" class="ny-swap" data-ny-swap="${esc(slot.id)}" data-ny-swap-name="${esc(alternative.name)}">${milk?"Milk-free alternative":"Arroz caldo alternative"}: ${esc(alternative.name)} ${icon("ph-swap")}</button>`:""}
     <details class="ny-recipe-detail" data-ny-recipe-detail="${esc(slot.id)}"><summary>Ingredients &amp; recipe method</summary>
       <h4>Ingredients for ${slot.servings} recipe serving${slot.servings===1?"":"s"}</h4><ul class="ny-ingredients">${ingredientRows}</ul>
       <h4>Method</h4><ol class="ny-method">${r.steps.map(x=>`<li>${esc(x)}</li>`).join("")}</ol>
       ${recipeSeasoningMarkup(r,{compact:true})}
       <p class="ny-small">${esc(r.sourceNote||"")} Batch sizes are cooking quantities, not required portions; cooking time may vary.</p>
       <a href="${recipePath(r)}" data-route>Open full recipe ↗</a>
     </details>
   </div>
 </article>`;
}
function renderNewYearGroceries(menu,{settings=newYearPrefs,birthday=false}={}){
 const groups=birthday?BIRTHDAY_GROCERY_GROUPS:GROCERY_GROUPS;
 const stock=inventoryByKey(), budget=newYearBudget(menu,{scope:settings.scope,occasion:birthday?"birthday":"media-noche",onHand:i=>stock[keyOf(i.name,i.unit)]||0}), items=budget.items;
 const checkedCount=items.filter(i=>settings.checked.includes(i.key)).length;
 return `<section id="ny-groceries" class="ny-section surface ny-shop">
   <div class="ny-section-head"><div><h2>Celebration grocery list</h2><p>Quantities come only from the selected dishes and batches. Cooked grain and legume amounts are prepared quantities, not dry weights.</p></div><label>Shopping scope <select data-ny-scope aria-label="Grocery shopping scope"><option value="day" ${settings.scope==="day"?"selected":""}>${birthday?"Whole day + celebration":"Whole day + dinner"}</option><option value="dinner" ${settings.scope==="dinner"?"selected":""}>${birthday?"Birthday meal only":"Festive dinner only"}</option></select></label></div>
   <div class="ny-budget-grid ny-grocery-budget">
     ${nyBudgetMetric("Ingredient value",budget.required,"All quantities required", "required")}
     ${nyBudgetMetric("Still needed",budget.missing,"After matching on-hand inventory","missing")}
     ${nyBudgetMetric("Estimated checkout",budget.basket,"Includes modeled package rounding","basket")}
   </div><p class="ny-small">Prices are PHP estimates. Matching inventory is deducted by ingredient and unit; checked items do not automatically change stock. Package sizes and cooked-to-dry conversions are modeled; actual checkout may vary.</p>
   <details class="ny-ranking-method ny-pack-detail"><summary>Shopping quantity and pack estimate</summary><ul>${budget.purchases.map(g=>`<li>${esc(g.name)}: ${nyQty(g.quantity)} ${esc(g.base)} needed · ~${nyQty(g.buy)} ${esc(g.base)} to purchase · ${nyMoney(g.cost)}</li>`).join("")||"<li>No additional purchases needed.</li>"}</ul></details>
   <div class="ny-shop-summary"><strong data-ny-count role="status" aria-live="polite">${checkedCount} of ${items.length} items checked</strong><button type="button" class="button secondary small" data-ny-clear-checks>Clear checks</button></div>
   <div class="ny-shop-grid">${groups.map(group=>{const entries=items.filter(i=>i.category===group);return entries.length?`<div class="ny-shop-group"><h3>${esc(group)} <small>· ${nyMoney(entries.every(i=>i.cost!==null)?entries.reduce((sum,i)=>sum+i.cost,0):null)}</small></h3>${entries.map(i=>{
     const {have,need}=i;
     const example=brandExample(i.name);
     return `<div class="ny-shop-item"><label class="ny-shop-check"><input type="checkbox" data-ny-check="${esc(i.key)}" ${settings.checked.includes(i.key)?"checked":""} aria-label="Check ${esc(i.name)} ${esc(i.unit)}"><span class="ny-shop-img">${ingredientImageMarkup(i.name)}</span><span class="ny-shop-name"><strong>${esc(i.name)}</strong><span>${nyQty(i.qty)} ${esc(i.unit)} required${have>0?` · ${nyQty(have)} on hand · ${nyQty(need)} to buy`:""}</span>${example?`<small>Example: ${esc(example[0])}</small>`:""}<small>${nyMoney(i.unitPrice)} / ${i.unitQty===100?"100 ":""}${esc(i.unit)} · ${i.source==="estimate"?"modeled rate":"reference-based rate"}</small></span></label><span class="ny-line-cost"><strong>${nyMoney(i.cost)}</strong>${have>0?`<small>${nyMoney(i.remaining)} to buy</small>`:""}</span>${example?`<a class="ny-brand-link" href="${esc(example[1])}" target="_blank" rel="noopener noreferrer">Label ↗</a>`:""}</div>`;
   }).join("")}</div>`:"";}).join("")}</div>
   <div class="ny-label-warning"><strong>Check packaged ingredients.</strong> ${birthday?"Choose plain skinless chicken if selected; check packaged noodles, wrappers, bread and broths for unwanted seasonings. For chicken-free selections also confirm no chicken stock, fat or flavoring.":"Use only vegetable broth and verify that noodles, wrappers, bread, seasonings and premade products contain no chicken stock, fat, meat or flavoring."} Confirm milk ingredients and cross-contact if applicable. Choose plain, lower-sodium options. <a href="/grocery-guide" data-route>Full healthy grocery guide</a> · <a href="/stores" data-route>Find grocery stores</a></div>
 </section>`;
}
function renderNewYearRanking(){
 const all=rankNewYearRecipes(state.recipes,{vegetarian:newYearPrefs.vegetarian,milkFree:newYearPrefs.milkFree});
 const courses=[...new Set([...all.map(x=>x.course),...(all.some(x=>x.recipe.tags.includes("salad"))?["salad"]:[])])];
 const ranked=newYearRankingCourse==="all"?all:all.filter(x=>newYearRankingCourse==="salad"?x.recipe.tags.includes("salad"):x.course===newYearRankingCourse);
 return `<section class="surface ny-section ny-ranking" id="ny-ranking">
 <div class="ny-section-head"><div><h2>New Year’s Eve recipe ranking</h2><p>${all.length} eligible tagged recipes · ties share a rank. A planning-priority score, not a measure of health, weight loss or individual reflux safety. <a href="/salad-ranking" data-route>See the senior reflux salad rankings.</a></p></div><label>Filter course <select data-ny-ranking-course aria-label="Filter recipe ranking by course"><option value="all">All courses</option>${courses.map(c=>`<option value="${esc(c)}" ${newYearRankingCourse===c?"selected":""}>${esc(c.charAt(0).toUpperCase()+c.slice(1))}</option>`).join("")}</select></label></div>
 <details class="ny-ranking-method"><summary>How the ranking is calculated (9 possible points)</summary><p>Substantial course +3; listed protein ingredient +2; produce +1; no declared milk ingredients +1 (your preference); no flagged ingredient cautions +1; gentle cooking method +1. Tied scores share rank; names sort alphabetically. Drinks, sauces and desserts are complementary, not inferior or unhealthy because of their course. Check personal reflux tolerance.</p></details>
 <div class="ny-rank-list">${ranked.map(x=>`<article class="ny-rank-row" data-ny-rank="${x.rank}" data-ny-ranked-recipe="${esc(x.recipe.name)}"><span class="ny-rank-num">#${x.rank}</span><a href="${recipePath(x.recipe)}" data-route class="ny-rank-img" aria-label="Open ${esc(x.recipe.name)}">${recipeVisualMarkup(x.recipe,"",{mini:true})}</a><div class="ny-rank-copy"><a href="${recipePath(x.recipe)}" data-route><strong>${esc(x.recipe.name)}</strong></a><small>${esc(x.course)}${x.recipe.tags.includes("salad")?" · salad":""} · ${x.recipe.tags.includes("fish")?"fish":"vegetarian"} · ${nyMoney(priceRecipe(x.recipe))} / recipe serving · ${esc(x.reasons.join(" · "))}</small>${x.cautions.length?`<small class="ny-rank-caution">${esc(x.cautions.join("; "))} · check personal tolerance</small>`:""}</div><span class="ny-score" aria-label="${x.score} out of 9 planning points">${x.score}<small>/9</small></span></article>`).join("")||'<p>No tagged recipes match the current filters.</p>'}</div>
 </section>`;
}
function renderNewYearRestaurants({settings=newYearPrefs,birthday=false}={}){
 const places=birthday?birthdayRestaurants(settings):NEW_YEAR_RESTAURANTS.filter(p=>!settings.vegetarian||p.diet==="vegetarian");
 return `<section class="surface ny-section" id="ny-restaurants"><div class="ny-section-head"><div><h2>Restaurant &amp; takeout options</h2><p>Metro Manila estimates for ${settings.guests} guest${settings.guests===1?"":"s"}. Choose one venue; prices are alternatives, not additive. These are not confirmed copies of the home recipes or individually reflux-safe meals.</p></div></div>
 <div class="ny-label-warning"><strong>Before booking or placing an order:</strong> ${birthday?"Ask the kitchen for a fresh plain preparation, lean skinless chicken or boneless fish (fully cooked), or vegetarian protein, with tender vegetables and no personal triggers. If chicken-free or vegetarian is selected, verify the stock and all seasonings meet that preference. Ask about senior-friendly seating, function room availability and any required deposit.":"ask the kitchen to confirm zero chicken ingredients (including stock, fat, seasoning and sauces), fully cooked fish or plain plant protein, soft vegetables and personal trigger exclusions."} ${settings.milkFree?"Also confirm no animal or plant milk, milk-derived ingredients or cross-contact. ":""}${birthday?"Birthday booking, custom menu and modification availability":"Holiday schedules and modifications"} have not been verified; only order if staff can accommodate.</div>
 <div class="ny-restaurant-grid">${places.map(p=>{const cost=restaurantEstimate(p.name,settings.guests);return `<article class="ny-restaurant"><span class="ny-restaurant-type">${esc(p.type)}</span><h3>${esc(p.name)}</h3><p class="ny-small">${esc(p.area)}</p><h4>${esc(p.dish)}</h4><div class="ny-restaurant-price" data-ny-restaurant-cost="${cost.groupLow}"><strong>${nyRange(cost.groupLow,cost.groupHigh)}</strong><span>one listed main per guest · ${nyRange(cost.low,cost.high)} each</span><strong>${nyRange(cost.mealLow,cost.mealHigh)}</strong><span>group budget with optional extras (modeled +₱150–₱300/person)</span><small>${esc(cost.note)} <a href="${esc(cost.url)}" target="_blank" rel="noopener noreferrer">Price reference ↗</a></small></div><p>${esc(p.note)}</p><div><a href="${esc(p.menu)}" target="_blank" rel="noopener noreferrer">Menu evidence ↗</a><a href="${esc(p.source)}" target="_blank" rel="noopener noreferrer">Branch / contact ↗</a><a href="https://www.google.com/maps/search/?${esc(new URLSearchParams({api:"1",query:p.name+" "+p.area}).toString())}" target="_blank" rel="noopener noreferrer">Maps ↗</a></div></article>`;}).join("")}</div>
 <p class="ny-small">Price references checked ${PRICE_DATE}. ${birthday?"No confirmed birthday package quotes. Function-room fees, minimum spend, service charges, delivery and travel are not included.":"No confirmed New Year’s Eve quotes, service charges, delivery, travel or holiday surcharges included."} Optional extras are budget allowances, not menu items or recommended additions. Restaurant estimates cover dinner mains only (plus optional extras), not the home-cooked whole-day or ${birthday?"eight-course":"seven-course"} plan.  <a href="https://www.google.com/maps/search/?api=1&amp;query=vegetarian+restaurants+Las+Pinas+Alabang" target="_blank" rel="noopener noreferrer">Explore more vegetarian restaurants around Las Piñas and Alabang ↗</a></p></section>`;
}
function nyBudgetMetric(title,n,note,key){
 return `<div class="ny-budget-metric" data-ny-budget="${key}" data-ny-amount="${n??""}"><span>${title}</span><strong>${nyMoney(n)}</strong><small>${note}</small></div>`;
}
function renderNewYearBudget(menu,{settings=newYearPrefs,birthday=false}={}){
 const occasion=birthday?"birthday":"media-noche";
 const all=newYearBudget(menu,{occasion}), dinner=newYearBudget(menu,{scope:"dinner",occasion}), day=all.complete&&dinner.complete?all.required-dinner.required:null;
 return `<section id="ny-budget" class="surface ny-section ny-budget"><div class="ny-section-head"><div><h2>Estimated celebration budget</h2><p>Metro Manila · Philippine pesos · price baseline ${PRICE_DATE} · ${settings.guests} guest${settings.guests===1?"":"s"}</p></div></div>
 <div class="ny-budget-grid">${nyBudgetMetric("Daytime meals",day,"Breakfast, lunch and snack","daytime")}${nyBudgetMetric(birthday?"Birthday meal":"Festive dinner",dinner.required,birthday?"Eight selected courses":"Seven selected courses","dinner")}${nyBudgetMetric("Whole day",all.required,"All recipe ingredients","whole")}${nyBudgetMetric("Whole day / guest",all.required===null?null:all.required/settings.guests,"Group total divided by guests","per-guest")}</div>
 <p class="ny-small">Ingredient value is the food used, not the checkout cost; see <a href="#ny-groceries">shopping estimates</a> for pantry deductions and assumed pack sizes. Guest count, recipe selections and cooking batches update totals. Prices exclude transport, utilities and delivery. No supplier or event quotes are guaranteed.</p>
 <details class="ny-ranking-method ny-price-sources"><summary>Pricing method and references</summary><p>Rates combine public market and retailer references with explicitly modeled assumptions. Retail listings may be historical or out of stock; fillet prices may differ by cut. All volume and piece-to-weight conversions, dry equivalents of cooked grains and legumes, and pack increments are approximate. Rates are not live, available-stock confirmations or product endorsements. Raw produce prices may also vary with trimming and quality. Amounts are rounded only for display.</p><ul>${Object.values(PRICE_SOURCES).map(r=>`<li>${r.url?`<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.label)} ↗</a>`:esc(r.label)}</li>`).join("")}</ul></details></section>`;
}
function renderNewYearPlan(){
 const menu=newYearMenu(state.recipes,newYearPrefs);
 const main=menu.find(x=>x.id==="main")?.recipe, dessert=menu.find(x=>x.id==="dessert")?.recipe;
 return `<div class="ny-page">
   <header class="ny-hero"><div class="ny-hero-copy"><p class="ny-date">DECEMBER 31 · MEDIA NOCHE</p><h1>New Year’s Eve feast</h1><p>A festive Filipino-inspired menu with fish and vegetarian dishes. No chicken ingredients in any home recipe.</p><div class="ny-hero-actions"><a class="button ny-primary" href="#ny-dinner">Explore dinner</a><button class="button ny-print" type="button" data-ny-print>${icon("ph-printer")} Print plan</button></div></div><div class="ny-hero-images">${main?recipeVisualMarkup(main,"ny-hero-main"):""}${dessert?recipeVisualMarkup(dessert,"ny-hero-dessert"):""}</div></header>
   <nav class="ny-jump" aria-label="Celebration sections"><a href="#ny-budget">Budget</a><a href="#ny-day">Daytime meals</a><a href="#ny-dinner">Festive dinner</a><a href="#ny-groceries">Grocery list</a><a href="#ny-ranking">Recipe ranking</a><a href="#ny-restaurants">Restaurants</a></nav>
   <section class="surface ny-preferences" aria-label="Celebration plan settings">
     <div><h2>Plan your table</h2><p>Guest count scales cooking batches. Shared courses start as smaller batches; change any dish’s serving count to suit your group. No change to your weekly planner.</p></div>
     <div class="ny-preferences-controls"><label>Guests <input type="number" min="1" max="20" step="1" value="${newYearPrefs.guests}" data-ny-guests aria-label="Number of guests"></label><label class="ny-toggle"><input type="checkbox" data-ny-vegetarian ${newYearPrefs.vegetarian?"checked":""}> Vegetarian only</label><label class="ny-toggle"><input type="checkbox" data-ny-milk-free ${newYearPrefs.milkFree?"checked":""}> No declared milk ingredients</label><button type="button" class="button secondary small" data-ny-reset>Reset feast</button></div>
   </section>
   <div class="ny-guidance"><strong>Reflux-conscious celebration</strong><p>Enjoy regular meals earlier in the day and a comfortable festive dinner rather than a large midnight meal. When reflux is worse at night, allow at least three hours between eating and lying down. Personal triggers and nutrition needs vary; no calorie total is prescribed for the celebration. Keep fish boneless and thoroughly cooked, choose pasteurized products, and check for individual dietary needs. <a href="${SENIOR_GUIDANCE.reflux}" target="_blank" rel="noopener noreferrer">NIDDK guidance ↗</a></p></div>
   ${renderNewYearBudget(menu)}
   <section id="ny-day" class="ny-section"><div class="ny-section-head"><div><h2>Daytime meal plan</h2><p>Breakfast, lunch and afternoon snack before the celebration.</p></div></div><div class="ny-dish-grid">${menu.filter(s=>s.group==="day").map(renderNewYearDish).join("")}</div></section>
   <section id="ny-dinner" class="ny-section"><div class="ny-section-head"><div><h2>Festive dinner</h2><p>Seven courses for sharing. Every recipe is selected from the chicken-free New Year’s Eve collection; mix and match rather than treating every dish as a required serving.</p></div></div><div class="ny-dish-grid">${menu.filter(s=>s.group==="dinner").map(renderNewYearDish).join("")}</div></section>
   ${renderNewYearGroceries(menu)}${renderNewYearRanking()}${renderNewYearRestaurants()}
 </div>`;
}
function renderBirthdayPlan(){
 const menu=birthdayMenu(state.recipes,birthdayPrefs),settings=birthdayPrefs,birthday=true;
 const main=menu.find(x=>x.id==="main")?.recipe,dessert=menu.find(x=>x.id==="dessert")?.recipe;
 const options={settings,birthday};
 return `<div class="ny-page birthday-page">
  <header class="ny-hero birthday-hero"><div class="ny-hero-copy"><p class="ny-date">BIRTHDAY CELEBRATION</p><h1>Birthday feast</h1><p>A nourishing Filipino-inspired family celebration with gentle recipes, birthday pancit, a colorful salad and a festive dessert.</p><div class="ny-hero-actions"><a class="button ny-primary" href="#ny-dinner">Explore birthday menu</a><button class="button ny-print" type="button" data-ny-print>${icon("ph-printer")} Print plan</button></div></div><div class="ny-hero-images">${main?recipeVisualMarkup(main,"ny-hero-main"):""}${dessert?recipeVisualMarkup(dessert,"ny-hero-dessert"):""}</div></header>
  <nav class="ny-jump" aria-label="Birthday meal plan sections"><a href="#ny-budget">Budget</a><a href="#ny-day">Daytime meals</a><a href="#ny-dinner">Birthday menu</a><a href="#ny-groceries">Grocery list</a><a href="#ny-restaurants">Restaurants</a></nav>
  <section class="surface ny-preferences" aria-label="Birthday plan settings"><div><h2>Plan your birthday table</h2><p>Adjust your guests and the number of recipe servings to prepare. Shared courses start as smaller cooking batches, not prescribed portions. Your birthday plan is saved independently of Media Noche and your weekly planner.</p></div>
  <div class="ny-preferences-controls"><label>Guests <input type="number" min="1" max="20" step="1" value="${settings.guests}" data-ny-guests aria-label="Number of guests"></label><label class="ny-toggle"><input type="checkbox" data-ny-vegetarian ${settings.vegetarian?"checked":""}> Vegetarian only</label><label class="ny-toggle"><input type="checkbox" data-ny-no-chicken ${settings.noChicken?"checked":""}> No chicken</label><label class="ny-toggle"><input type="checkbox" data-ny-milk-free ${settings.milkFree?"checked":""}> No declared milk ingredients</label><button type="button" class="button secondary small" data-ny-reset>Reset birthday plan</button></div></section>
  <div class="ny-guidance"><strong>Celebrate comfortably</strong><p>Choose a lunch or early dinner celebration if late eating worsens reflux. Leave at least three hours before lying down if you have nighttime symptoms. Mix and match courses according to comfort; do not skip regular meals or restrict intake to compensate for a celebration. Personal triggers and nutrition needs vary. Choose fully cooked boneless fish or skinless chicken, soft vegetables and plain ingredients. <a href="${SENIOR_GUIDANCE.reflux}" target="_blank" rel="noopener noreferrer">Reflux guidance</a> · <a href="${SENIOR_GUIDANCE.nutrition}" target="_blank" rel="noopener noreferrer">Older-adult nutrition</a>.</p></div>
  ${renderNewYearBudget(menu,options)}
  <section id="ny-day" class="ny-section"><div class="ny-section-head"><div><h2>Daytime meal plan</h2><p>Breakfast, lunch and afternoon snack for a celebration day. Adjust timing if hosting a birthday lunch.</p></div></div><div class="ny-dish-grid">${menu.filter(s=>s.group==="day").map(renderNewYearDish).join("")}</div></section>
  <section id="ny-dinner" class="ny-section"><div class="ny-section-head"><div><h2>Birthday celebration menu</h2><p>Eight selectable courses from the reviewed Birthday collection, including a dedicated salad and birthday dessert. <a href="/salad-ranking" data-route>Compare senior-conscious salads</a>. Share dishes rather than expecting each guest to eat every course.</p></div></div><div class="ny-dish-grid">${menu.filter(s=>s.group==="dinner").map(renderNewYearDish).join("")}</div></section>
  ${renderNewYearGroceries(menu,options)}${renderNewYearRestaurants(options)}
 </div>`;
}
function wireNewYearPlan(birthday=false){
 let prefs=birthday?birthdayPrefs:newYearPrefs;
 const normalize=birthday?birthdaySettings:newYearSettings;
 const persist=()=>{if(birthday){birthdayPrefs=normalize(prefs);prefs=birthdayPrefs;saveBirthdayPrefs();}else{newYearPrefs=normalize(prefs);prefs=newYearPrefs;saveNewYearPrefs();}};
 const rerender=(selector,resetChecks=true)=>{
  if(resetChecks)prefs.checked=[];
  persist();
  const opened=$$("[data-ny-recipe-detail][open]").map(d=>d.dataset.nyRecipeDetail);
  render();
  opened.forEach(id=>{const d=$(`[data-ny-recipe-detail="${id}"]`);if(d)d.open=true;});
  if(selector)$(selector)?.focus?.({preventScroll:true});
 };
 $("[data-ny-guests]")?.addEventListener("change",e=>{prefs.guests=Number(e.target.value);prefs.batches={};rerender("[data-ny-guests]");});
 $("[data-ny-vegetarian]")?.addEventListener("change",e=>{prefs.vegetarian=e.target.checked;if(!birthday)newYearRankingCourse="all";rerender("[data-ny-vegetarian]");});
 $("[data-ny-no-chicken]")?.addEventListener("change",e=>{prefs.noChicken=e.target.checked;rerender("[data-ny-no-chicken]");});
 $("[data-ny-milk-free]")?.addEventListener("change",e=>{prefs.milkFree=e.target.checked;if(!birthday)newYearRankingCourse="all";rerender("[data-ny-milk-free]");});
 $("[data-ny-reset]")?.addEventListener("click",()=>{prefs=normalize();if(!birthday)newYearRankingCourse="all";rerender("[data-ny-reset]");});
 $$("[data-ny-choice]").forEach(el=>el.addEventListener("change",()=>{const id=el.dataset.nyChoice;prefs.choices[id]=el.value;rerender(`[data-ny-choice="${id}"]`);}));
 $$("[data-ny-batch]").forEach(el=>el.addEventListener("change",()=>{const id=el.dataset.nyBatch;prefs.batches[id]=Number(el.value);rerender(`[data-ny-batch="${id}"]`);}));
 $$("[data-ny-swap]").forEach(el=>el.addEventListener("click",()=>{const id=el.dataset.nySwap;prefs.choices[id]=el.dataset.nySwapName;rerender(`[data-ny-choice="${id}"]`);}));
 $("[data-ny-scope]")?.addEventListener("change",e=>{prefs.scope=e.target.value;rerender("[data-ny-scope]",false);});
 $("[data-ny-ranking-course]")?.addEventListener("change",e=>{newYearRankingCourse=e.target.value;rerender("[data-ny-ranking-course]",false);});
 const updateChecks=()=>{const all=$$("[data-ny-check]"),count=all.filter(x=>x.checked).length;const status=$("[data-ny-count]");if(status)status.textContent=`${count} of ${all.length} items checked`;persist();};
 $$("[data-ny-check]").forEach(el=>el.addEventListener("change",()=>{const key=el.dataset.nyCheck;prefs.checked=prefs.checked.filter(x=>x!==key);if(el.checked)prefs.checked.push(key);updateChecks();}));
 $("[data-ny-clear-checks]")?.addEventListener("click",()=>{prefs.checked=[];$$("[data-ny-check]").forEach(el=>el.checked=false);updateChecks();});
 $("[data-ny-print]")?.addEventListener("click",()=>{const closed=$$("[data-ny-recipe-detail]").filter(d=>!d.open);closed.forEach(d=>d.open=true);window.addEventListener("afterprint",()=>closed.forEach(d=>d.open=false),{once:true});window.print();});
}

function renderGroceryGuide(){
 return `${heading("Healthy Grocery Guide","A visual shopping reference for reviewed reflux-conscious meals.",`<a class="button secondary" href="/grocery" data-route>${icon("ph-basket")} Open shopping list</a><a class="button" href="/assets/food/healthy-grocery-guide.webp" download>Save infographic</a>`)}${shoppingGuidance()}<div class="grocery-guide-layout"><figure class="surface grocery-guide-figure"><img src="/assets/food/healthy-grocery-guide.webp" alt="Healthy grocery list: grains and starches, vegetables, fruit, protein, dairy and plant options, pantry and drinks. Full text below."/><figcaption>Illustrated grocery guide · personal tolerance varies.</figcaption></figure><section class="surface detail-section"><h2>Shopping checklist</h2>${[["Grains & starches", "Rolled oats, brown rice, whole-wheat bread, kamote"],["Vegetables","Pechay, sayote, kalabasa, carrots"],["Fruit","Banana, papaya, pear, honeydew"],["Protein","Plain tofu, eggs, boneless fish, skinless chicken"],["Dairy & plant options","Plain low-fat yogurt, unsweetened fortified soy milk (only if tolerated)"],["Pantry & drinks","Olive oil, chia seeds, unsalted broth, drinking water"]].map(([label,foods])=>`<div class="ingredient-row"><strong>${label}</strong><span>${foods}</span></div>`).join("")}<p class="recipe-visual-note">Choose plain, low-sodium products; check labels. Milk-free choices include water, tofu, and meals without dairy or plant milk. Avoid personal reflux triggers; talk to a healthcare professional about nutrition needs.</p></section></div>`;
}
function renderGrocery() {
  const { dates, toBuy, covered } = groceryData();
  const recipeIngredients = allRecipeIngredients(state.recipes.filter(isCuratedSeniorRecipe));
  const inventory = inventoryByKey();
  const toBuyKeys = new Set(toBuy.map((item) => item.key));
  const extras = reviewedExtras();
  const reviewExtras = state.extras.filter(item=>!isReviewedExtra(item));
  const checkedCount = toBuy.filter((item) => state.checked[item.key]).length
    + extras.filter((item) => state.checked[`x:${item.id}`]).length;
  const total = toBuy.length + extras.length;
  const actions = `<div style="display:flex;gap:8px;flex-wrap:wrap"><a class="button secondary" href="#herbs-seasonings">Herbs &amp; seasonings</a><a class="button secondary" href="/grocery-guide" data-route>${icon("ph-list-checks")} Grocery guide</a><a class="button secondary" href="/stores" data-route>${icon("ph-map-pin")} Compare Stores</a><button class="button" type="button" data-new-extra>${icon("ph-plus")} Add Extra</button></div>`;
  const purchasedAction = checkedCount ? `<button class="button small" type="button" data-purchased>Move ${checkedCount} to inventory</button>` : "";
  const toBuyContent = total
    ? `${toBuy.map((item) => groceryRow(item, item.key)).join("")}${extras.map((item) => groceryRow(item, `x:${item.id}`, true)).join("")}`
    : `<div class="empty-state">${icon("ph-check-circle")}Everything you need is already covered.</div>`;
  const coveredContent = covered.length
    ? covered.map((item) => `<div class="covered-row inventory-status-row">
      <div class="covered-main">${ingredientProductMarkup(item)}${brandSourceMarkup(item.name)}${onHandBrandsMarkup(item.key)}<span class="grocery-quantity">${item.planned ? `Need ${item.need} ${esc(item.unit)} this week · ` : ""}${item.have} ${esc(item.unit)} on hand</span></div>
      <div class="grocery-inventory-actions"><button class="button secondary small" type="button" data-update-inventory="${esc(item.key)}">${icon("ph-pencil-simple")} Update quantity</button><button class="button danger small" type="button" data-out-of-stock="${esc(item.key)}">${icon("ph-x-circle")} Mark out of stock</button></div>
    </div>`).join("")
    : `<div class="empty-state">${icon("ph-archive")}No recipe ingredients are currently covered by inventory.</div>`;
  const ingredientsContent = recipeIngredients.map((item) => {
    const status = toBuyKeys.has(item.key) ? "to-buy" : covered.some(row=>row.key===item.key) ? "covered" : "not-planned";
    return `<div class="covered-row recipe-ingredient-status-row" data-recipe-grocery-status="${status}" data-ingredient-key="${esc(item.key)}"><div class="covered-main">${ingredientProductMarkup(item)}${brandSourceMarkup(item.name)}${onHandBrandsMarkup(item.key)}<span class="grocery-quantity">Used in ${item.recipeCount} recipe${item.recipeCount === 1 ? "" : "s"} · ${item.totalQty} ${esc(item.unit)} total · ${round1(inventory[item.key] || 0)} ${esc(item.unit)} on hand</span></div><span class="status-pill ${status === "to-buy" ? "amber" : ""}">${status === "to-buy" ? "To buy" : status === "covered" ? "Covered" : "Not planned"}</span>${status === "not-planned" ? `<button class="button secondary small" data-update-inventory="${esc(item.key)}">Update quantity</button>` : ""}</div>`;
  }).join("");
  return `
    ${heading("Grocery", `Shopping list for ${fmtDate(dates[0])}–${fmtDate(dates[6])}. Only ingredients needed for reviewed planned meals and reviewed extras are included.`, actions)}
    ${shoppingGuidance()}
    <div class="grocery-summary"><div class="summary-stat"><strong>${total}</strong><span>Items to buy</span></div><div class="summary-stat"><strong>${checkedCount}</strong><span>Already in cart</span></div><div class="summary-stat"><strong>${covered.length}</strong><span>Covered by inventory</span></div></div>
    <div class="grocery-section-controls" role="group" aria-label="Grocery section display"><span>Section display</span><button class="button secondary small" type="button" data-grocery-expand-all>${icon("ph-arrows-out-line-vertical")} Expand all</button><button class="button secondary small" type="button" data-grocery-collapse-all>${icon("ph-arrows-in-line-vertical")} Collapse all</button></div>
    <section class="list-surface">
      ${grocerySectionHeader("toBuy", "To buy", total, purchasedAction)}
      ${grocerySectionContent("toBuy", toBuyContent)}
    </section>
    <section class="list-surface" style="margin-top:16px">
      ${grocerySectionHeader("covered", "Covered by inventory", covered.length)}
      ${grocerySectionContent("covered", coveredContent)}
    </section>
    ${herbCatalogMarkup("grocery")}
    <section class="list-surface" style="margin-top:16px">
      ${grocerySectionHeader("ingredients", "All recipe ingredients", recipeIngredients.length)}
      ${grocerySectionContent("ingredients", ingredientsContent)}
    </section>
    ${reviewExtras.length ? `<section class="list-surface" style="margin-top:16px"><div class="list-section-title">Extras requiring review · not in recommended cart</div>${reviewExtras.map(item=>`<div class="covered-row"><div class="covered-main">${ingredientProductMarkup(item)}<span>${item.qty} ${esc(item.unit)}</span></div><button class="button secondary small" data-remove-extra="${esc(item.id)}">Remove</button></div>`).join("")}</section>` : ""}`;
}

function groceryRow(item, checkedKey, extra = false) {
  const matches = storesForItem(item.name).length;
  const quantityDetail = extra
    ? "Added manually"
    : item.planned
      ? `Need ${item.need} · have ${item.have}`
      : "Recipe ingredient · currently out of stock";
  return `<div class="grocery-row ${state.checked[checkedKey] ? "done" : ""}">
    <input type="checkbox" aria-label="Mark ${esc(item.name)} as in cart" data-grocery-check="${esc(checkedKey)}" ${state.checked[checkedKey] ? "checked" : ""} />
    <a class="grocery-product" href="${groceryItemPath(item)}" data-route>${ingredientProductMarkup(item)}${extra ? ' <span class="tag">extra</span>' : ""}</a>
    <span class="grocery-quantity"><strong>${/^(cooked|steamed) /i.test(item.name)?"Prepare":"Buy"} ${item.buy ?? item.qty} ${esc(item.unit)}</strong>${quantityDetail}</span>
    <a class="store-match-link" href="${groceryItemPath(item)}" data-route>${icon("ph-storefront")} ${matches} directory match${matches === 1 ? "" : "es"}</a>
    ${extra ? `<button class="button secondary small" data-remove-extra="${esc(item.id)}">Remove extra</button>` : `<div class="grocery-inventory-actions"><button class="button secondary small" type="button" data-update-inventory="${esc(item.key)}">${icon("ph-pencil-simple")} Update inventory</button></div>`}
    ${icon("ph-caret-right")}
  </div>`;
}

function renderLocationBanner() {
  const usable=locationIsUsable(userLocation);
  const device=usable && userLocation.source==='browser';
  const area=usable && userLocation.source==='area';
  const accuracy=device?Math.round(userLocation.accuracy):null;
  const quality=device?(accuracy<=25?'Precise device fix':accuracy<=75?'Good device fix':'Approximate device fix'):area?'Selected landmark':'Not confirmed';
  const copy=device?`Reported accuracy ±${accuracy} m · checked ${new Date(userLocation.timestamp).toLocaleTimeString('en-PH',{hour:'numeric',minute:'2-digit'})}. Refresh after moving. Distances use approximate store pins.`:area?'Distances are estimated from the landmark, not your device location.':locationMessage;
  const mapsQuery=new URLSearchParams({api:'1',query:usable?`supermarkets near ${userLocation.lat},${userLocation.lng}`:'supermarkets near me'});
  return `<div class="location-banner">${icon("ph-navigation-arrow")}<div class="location-copy"><div class="location-title-row"><strong>${esc(usable?userLocation.label:'Location not confirmed')}</strong><span class="location-quality ${device&&accuracy<=75?'precise':''}">${quality}</span></div><span role="status">${esc(copy)} Your location is not saved.</span><span>Device location requires permission. Saved directory coverage is limited; verify store hours and stock.</span><div class="location-actions"><button class="button secondary small" type="button" data-use-location ${activeLocationRequest?'disabled':''}>${icon("ph-crosshair")} ${activeLocationRequest?'Finding location…':device?'Refresh device location':'Use current location'}</button><label class="location-area-label">Or choose landmark <select aria-label="Select reference landmark" data-location-area><option value="">Choose landmark…</option>${STORE_AREAS.map(a=>`<option value="${a.id}" ${area&&userLocation.areaId===a.id?'selected':''}>${esc(a.label)}</option>`).join('')}</select></label>${usable?'<button class="button secondary small" data-clear-store-location>Clear location</button>':''}${device?`<a class="store-match-link" href="https://www.google.com/maps/search/?api=1&query=${userLocation.lat}%2C${userLocation.lng}" target="_blank" rel="noopener noreferrer">Verify device fix on map ↗</a>`:""}<a class="store-match-link" href="https://www.google.com/maps/search/?${mapsQuery}" target="_blank" rel="noopener noreferrer">Find more grocery stores on Maps ↗</a></div></div></div>`;
}

function renderGroceryItem(item, requestedSlug) {
  if (!item) {
    return `${heading("Item not in this list", "This grocery item may have been purchased, removed, or renamed.")}<a class="button" href="/grocery" data-route>Back to Grocery</a>`;
  }
  const stores = storesForItem(item.name);
  return `
    <nav class="detail-breadcrumbs" aria-label="Breadcrumb"><a href="/grocery" data-route>Grocery</a>${icon("ph-caret-right")}<span>${esc(item.name)}</span></nav>
    <div class="detail-title"><div><h1>${esc(item.name)}</h1><p>${/^(cooked|steamed) /i.test(item.name)?"Prepare":"Buy"} ${item.buy ?? item.qty} ${esc(item.unit)} · saved store directory</p></div><a class="button secondary" href="/stores" data-route>${icon("ph-storefront")} Compare all stores</a></div>
    <section class="surface grocery-detail-product">${ingredientProductMarkup(item)}${brandExample(item.name)?`<a class="store-match-link" href="${esc(brandExample(item.name)[1])}" target="_blank" rel="noopener noreferrer">Verify example product label ↗</a>`:''}</section>
    ${renderLocationBanner()}
    <section class="list-surface availability-list">
      <div class="list-section-title"><span>Where to buy</span><span class="status-pill">${stores.length} likely matches</span></div>
      ${stores.length ? stores.map((store, index) => `<div class="availability-row">
        <div class="availability-main"><span class="store-rank">${index + 1}</span><div><strong>${esc(store.name)}</strong><span>${esc(store.address)} · ${esc(store.hours)}</span></div></div>
        <div class="availability-actions"><span class="distance">${icon("ph-navigation-arrow")} ${formatDistance(store.distance)}${Number.isFinite(store.distance)?" straight-line":""}</span><a class="button secondary small" href="/stores/${store.id}" data-route>View store</a><a class="button small" href="${directionsUrl(store)}" target="_blank" rel="noreferrer">Directions ${icon("ph-arrow-square-out")}</a></div>
      </div>`).join("") : `<div class="empty-state">${icon("ph-storefront")}No seeded store match is available yet. Compare all stores or add another item.</div>`}
    </section>
    <p style="color:var(--muted);font-size:11px;margin-top:12px">Availability is a planning estimate based on common store assortment, not live shelf inventory. Check the store before traveling.</p>`;
}

function renderStores() {
  const stores = rankedStores();
  const totalItems = groceryItemsForCoverage().length;
  const actions = `<select class="sort-select" id="storeSort" aria-label="Sort stores"><option value="smart" ${storeSort === "smart" ? "selected" : ""}>Best match</option><option value="nearest" ${storeSort === "nearest" ? "selected" : ""}>${locationIsUsable(userLocation)?"Nearest first":"Directory order (location needed)"}</option><option value="coverage" ${storeSort === "coverage" ? "selected" : ""}>Most items first</option></select>`;
  return `
    ${heading("Nearby Stores", "Compare saved grocery stores using your confirmed device location or selected landmark. Store coverage and mall-pin distances are estimates, not live inventory.", actions)}
    ${renderLocationBanner()}
    ${totalItems ? `<div class="store-grid">${stores.map((store) => storeCard(store)).join("")}</div>` : `<div class="surface empty-state">${icon("ph-basket")}Add planned meals or grocery extras first, then return here to compare store coverage.</div>`}`;
}

function storeCard(store) {
  const { count, total } = store.coverage;
  const percent = total ? Math.round(count / total * 100) : 0;
  return `<a class="store-card" href="/stores/${store.id}" data-route>
    <div><h2>${esc(store.name)}</h2><div class="store-address">${icon("ph-map-pin")}<span>${esc(store.address)}</span></div><div class="store-hours">${icon("ph-clock")}<span>${esc(store.hours)}</span></div></div>
    <div class="coverage-meter"><strong>${count}/${total}</strong><span>${percent}% of your list</span></div>
    <div class="store-card-footer"><span class="distance">${icon("ph-navigation-arrow")} ${formatDistance(store.distance)}${Number.isFinite(store.distance)?" straight-line":""}</span><span class="store-match-link">View coverage ${icon("ph-caret-right")}</span></div>
  </a>`;
}

function renderStoreDetail(store) {
  if (!store) return renderNotFound();
  const coverage = storeCoverage(store);
  const distance = distanceTo(store);
  return `
    <nav class="detail-breadcrumbs" aria-label="Breadcrumb"><a href="/stores" data-route>Nearby Stores</a>${icon("ph-caret-right")}<span>${esc(store.name)}</span></nav>
    <div class="detail-title"><div><h1>${esc(store.name)}</h1><p>${esc(store.address)} · ${formatDistance(distance)}${Number.isFinite(distance)?" straight-line":""}</p></div><a class="button" href="${directionsUrl(store)}" target="_blank" rel="noreferrer">Get directions ${icon("ph-arrow-square-out")}</a></div>
    ${renderLocationBanner()}
    <div class="detail-grid">
      <section class="surface detail-section"><h2>Likely matches from your list</h2>${coverage.available.length ? `<div class="store-products">${coverage.available.map((item) => `<a class="product-chip" href="${groceryItemPath(item)}" data-route>${icon("ph-check")} ${esc(item.name)}</a>`).join("")}</div>` : '<div class="empty-state">No matching items yet.</div>'}</section>
      <aside class="surface detail-section"><h2>Store overview</h2><div class="nutrition-total">${icon("ph-basket")}<div><strong>${coverage.count}/${coverage.total}</strong><span>items from your current list</span></div></div><div class="store-hours" style="margin-top:18px">${icon("ph-clock")}<span>${esc(store.hours)}</span></div><div class="store-address">${icon("ph-navigation-arrow")}<span>${formatDistance(distance)}${Number.isFinite(distance)?` from ${esc(userLocation.label)}`:" · confirm location"}</span></div><a class="store-match-link" style="margin-top:16px" href="${store.source}" target="_blank" rel="noreferrer">Official store information ${icon("ph-arrow-square-out")}</a></aside>
      <section class="surface detail-section" style="grid-column:1/-1"><h2>Not matched in saved directory</h2>${coverage.missing.length ? `<div class="store-products">${coverage.missing.map((item) => `<span class="product-chip missing">${icon("ph-minus")} ${esc(item.name)}</span>`).join("")}</div>` : '<span class="status-pill">Full estimated list coverage</span>'}</section>
    </div>
    <p style="color:var(--muted);font-size:11px;margin-top:12px">Coverage is a planning estimate rather than live shelf inventory. Confirm availability with the store before traveling.</p>`;
}

function renderNotFound() {
  return `<div class="surface empty-state">${icon("ph-compass")}<h1 style="font-family:Fraunces,serif;color:var(--forest-950)">Page not found</h1><p>The page may have moved, but your meal plan is still here.</p><a class="button" href="/planner" data-route>Return to Planner</a></div>`;
}

let modalReturnFocus = null;
function openModal(content) {
  modalReturnFocus = document.activeElement;
  $("#modalRoot").innerHTML = `<div class="modal-backdrop" data-modal-backdrop><section class="modal" role="dialog" aria-modal="true"><button class="icon-button modal-close" type="button" aria-label="Close" data-close-modal>${icon("ph-x")}</button>${content}</section></div>`;
  document.body.style.overflow = "hidden";
  const dialog = $("#modalRoot .modal");
  const title = dialog.querySelector("h2");
  if (title) {
    title.id = "modalTitle";
    dialog.setAttribute("aria-labelledby", "modalTitle");
  } else {
    dialog.setAttribute("aria-label", "Dialog");
  }
  $("[data-close-modal]").focus({ preventScroll: true });
  $("[data-close-modal]").onclick = closeModal;
  $("[data-modal-backdrop]").onclick = (event) => {
    if (event.target.matches("[data-modal-backdrop]")) closeModal();
  };
}

function closeModal() {
  const returnFocus = modalReturnFocus;
  modalReturnFocus = null;
  $("#modalRoot").innerHTML = "";
  document.body.style.overflow = "";
  if (returnFocus?.isConnected && typeof returnFocus.focus === "function") {
    returnFocus.focus({ preventScroll: true });
  }
}

function recipeModal(existing = null) {
  const item = existing || {};
  const customPhoto = item.visualMode === "custom" ? item.image || "" : "";
  const customPhotoConfirmed = resolveRecipeVisual(item).kind === "user-photo";
  openModal(`
    <h2>${existing ? "Edit" : "Add"} recipe</h2><p class="modal-subtitle">Enter the measured ingredients and preparation for automatic pricing, a preliminary ranking, suggested celebration tags and a finished-dish illustration.</p>
    <label class="form-field">Recipe name<input id="recipeName" value="${esc(item.name || "")}" placeholder="Miso salmon bowl" /></label>
    <div class="form-grid"><label class="form-field">Meal type<select id="recipeCategory">${MEALS.map((meal) => `<option value="${meal}" ${item.cat === meal ? "selected" : ""}>${MEAL_LABEL[meal]}</option>`).join("")}</select></label><label class="form-field">Your photo URL (optional)<input id="recipeImage" type="url" value="${esc(customPhoto)}" placeholder="Leave blank for a finished-dish illustration" /></label></div>
    <label class="photo-confirmation"><input id="recipePhotoConfirmed" type="checkbox" ${customPhotoConfirmed ? "checked" : ""} /> I confirm that this photo shows this recipe’s ingredients and preparation.</label><p class="recipe-visual-note">A confirmed photo must show this exact dish. Without one, the app uses available matching ingredient illustrations, clearly labeled as ingredients, not the finished meal.</p>
    <div class="form-grid"><label class="form-field">Calories<input id="recipeCalories" type="number" min="0" value="${item.cal || ""}" placeholder="450" /></label><label class="form-field">Prep time in minutes<input id="recipeTime" type="number" min="0" value="${item.time || ""}" placeholder="25" /></label></div>
    <label class="form-field">Tags<input id="recipeTags" value="${esc((item.tags || []).join(", "))}" placeholder="high-protein, quick" /></label>
    <label class="form-field">Ingredients — one per line<textarea id="recipeIngredients" placeholder="0.5 cup rolled oats\n2 eggs">${esc((item.ingredients || []).map(ingToLine).join("\n"))}</textarea></label>
    <label class="form-field">Steps — one per line<textarea id="recipeSteps">${esc((item.steps || []).join("\n"))}</textarea></label>
    <label class="form-field dish-image-optin"><span><input id="recipeAutoDishImage" type="checkbox" ${!existing||item.autoDishImage===true?"checked":""}/> Automatically generate a finished-dish illustration</span><small>Only the recipe name, measured ingredients and cooking steps are queued in your private paired account for included ChatGPT generation. If not connected, the request stays on this device. A matching reviewed or confirmed photo is kept. Generated previews are not verified nutrition or portion images.</small></label><div id="recipeIntakePreview" aria-live="polite"></div><div class="modal-actions">${existing ? '<button class="button danger" type="button" data-delete-recipe>Delete</button>' : ""}<button class="button secondary" type="button" data-close-modal-secondary>Cancel</button><button class="button" type="button" data-save-recipe>Save recipe</button></div>`);
  const readDraft=()=>({name:$("#recipeName").value.trim(),cat:$("#recipeCategory").value,tags:$("#recipeTags").value.split(",").map(t=>t.trim()).filter(Boolean),ingredients:$("#recipeIngredients").value.split("\n").map(parseIngLine).filter(Boolean),steps:$("#recipeSteps").value.split("\n").map(s=>s.trim()).filter(Boolean)});
  const previewIntake=()=>{$("#recipeIntakePreview").innerHTML=draftIntakeMarkup(readDraft(),{preview:true});};
  for(const selector of ["#recipeName","#recipeCategory","#recipeTags","#recipeIngredients","#recipeSteps"]) $(selector).addEventListener("input",previewIntake);
  previewIntake();
  $("[data-close-modal-secondary]").onclick = closeModal;
  $("[data-save-recipe]").onclick = () => {
    const name = $("#recipeName").value.trim();
    if (!name) {
      toast("Recipe name is required");
      $("#recipeName").focus();
      return;
    }
    const duplicateName = state.recipes.find((recipeItem) => recipeItem !== existing && recipeNameKey(recipeItem.name) === recipeNameKey(name));
    if (duplicateName) {
      toast(`“${duplicateName.name}” already exists`);
      $("#recipeName").focus();
      return;
    }
    const customImage = $("#recipeImage").value.trim();
    if (customImage) {
      try {
        const photoUrl = new URL(customImage);
        if (photoUrl.protocol !== "https:" || photoUrl.username || photoUrl.password) throw new Error();
      } catch {
        toast("Use a public HTTPS photo URL without a username or password");
        return;
      }
    }
    const data = {
      name,
      cat: $("#recipeCategory").value,
      image: customImage,
      visualMode: customImage ? "custom" : "auto",
      cal: Math.max(0, Number($("#recipeCalories").value) || 0),
      time: Math.max(0, Number($("#recipeTime").value) || 0),
      tags: $("#recipeTags").value.split(",").map((tag) => tag.trim()).filter(Boolean),
      ingredients: $("#recipeIngredients").value.split("\n").map(parseIngLine).filter(Boolean),
      steps: $("#recipeSteps").value.split("\n").map((step) => step.trim()).filter(Boolean)
    };
    data.intakeDraft = !isCuratedSeniorRecipe(data);
    data.autoDishImage = data.intakeDraft && $("#recipeAutoDishImage").checked;
    if(!preliminaryRecipeAssessment(data).valid){toast("Enter positive measured ingredients and at least one preparation step");return;}
    data.photoConfirmed = Boolean(customImage && $("#recipePhotoConfirmed").checked);
    data.photoReview = data.photoConfirmed ? { confirmed: true, url: customImage, name: data.name, ingredientSignature: recipeVisualSignature(data) } : null;
    if (containsCitrus([data.name, data.ingredients, data.steps, data.tags])) {
      toast("Choose ingredients and instructions without citrus");
      return;
    }
    const oldImageRequest=existing?automaticDishImages.requests().find(r=>r.recipeId===existing.id):null;
    const savedItem=existing||{id:uid(),...data};
    if (existing) Object.assign(existing, data);
    else state.recipes.push(savedItem);
    state.recipes.forEach(refreshRecipeTags);
    state.inventory = mergeRecipeIngredientsIntoInventory(state.recipes, state.inventory);
    normalizeSeniorPlan(state);
    save();
    closeModal();
    navigate(recipePath(savedItem));
    if(oldImageRequest&&!automaticDishImages.requests().some(r=>r.requestKey===oldImageRequest.requestKey))void includedCloudQueue.cancelExact(oldImageRequest.requestKey).catch(()=>{});
    void syncIncludedDishQueue();
    toast(data.intakeDraft?"Draft saved with automatic assessment":"Recipe saved");
  };
  const deleteButton = $("[data-delete-recipe]");
  if (deleteButton) deleteButton.onclick = () => {
    if (state.recipes.length <= 1) {
      toast("Keep at least one recipe so your four-week plan stays populated");
      return;
    }
    if (!window.confirm(`Delete “${existing.name}”? It will also be removed from your plan.`)) return;
    const oldImageRequest=automaticDishImages.requests().find(r=>r.recipeId===existing.id);
    state.recipes = state.recipes.filter((recipeItem) => recipeItem.id !== existing.id);
    if(oldImageRequest&&!automaticDishImages.requests().some(r=>r.requestKey===oldImageRequest.requestKey))void includedCloudQueue.cancelExact(oldImageRequest.requestKey).catch(()=>{});
    Object.keys(state.plan).forEach((date) => MEALS.forEach((meal) => {
      if (state.plan[date][meal] === existing.id) state.plan[date][meal] = null;
    }));
    keepRollingMealPlanComplete();
    save();
    closeModal();
    navigate("/recipes", { replace: true });
    toast("Recipe deleted");
  };
  $("#recipeName").focus();
}

function inventoryModal(preset=null) {
  openModal(`
    <h2>Add inventory item</h2><p class="modal-subtitle">NourishPlan will subtract this quantity from your grocery needs.</p>
    <label class="form-field">Item name<input id="inventoryName" placeholder="Brown rice" /></label><label class="form-field">Actual brand (optional)<input id="inventoryBrand" maxlength="100" placeholder="Read the package label" /></label>
    <div class="form-grid"><label class="form-field">Quantity<input id="inventoryQuantity" type="number" min="0" step="0.25" value="1" /></label><label class="form-field">Unit<select id="inventoryUnit"><option value="">count</option>${["cup", "tbsp", "tsp", "g", "kg", "ml", "l", "oz", "lb", "pc", "can", "clove", "slice", "bunch", "head"].map((unit) => `<option>${unit}</option>`).join("")}</select></label></div>
    <div class="modal-actions"><button class="button secondary" type="button" data-close-modal-secondary>Cancel</button><button class="button" type="button" data-save-inventory>Add to inventory</button></div>`);
  $("[data-close-modal-secondary]").onclick = closeModal;
  $("[data-save-inventory]").onclick = () => {
    const name = $("#inventoryName").value.trim();
    if (!name) {
      toast("Item name is required");
      $("#inventoryName").focus();
      return;
    }
    if (containsCitrus(name)) {
      toast("Choose an item without citrus");
      $("#inventoryName").focus();
      return;
    }
    const qty = Math.max(0, Number($("#inventoryQuantity").value) || 0);
    const unit = $("#inventoryUnit").value;
    const key = keyOf(name, unit);
    const existing = state.inventory.find((item) => keyOf(item.name, item.unit) === key);
    const brand = $("#inventoryBrand").value.trim();
    if (existing && (existing.brand||'')===brand) { existing.qty = round1(existing.qty + qty); if (brand) existing.brand=brand; }
    else state.inventory.push({ id: uid(), name, qty, unit, ...(brand?{brand}:{}) });
    inventoryScope=ingredientGuidance(name).status==='reviewed'?'reviewed':'review';
    save();
    closeModal();
    render();
    toast("Added to inventory");
  };
  if(preset?.name){$("#inventoryName").value=preset.name;$("#inventoryQuantity").value=0;$("#inventoryUnit").value=preset.unit;$("#inventoryQuantity").focus();$("#inventoryQuantity").select();}
  else $("#inventoryName").focus();
}

function inventoryBrandModal(id) {
  const item=state.inventory.find(i=>i.id===id); if(!item)return;
  openModal(`<h2>Brand for ${esc(item.name)}</h2><p class="modal-subtitle">Record the brand actually on the package; check ingredients and nutrition independently.</p><label class="form-field">Actual brand<input id="inventoryBrandEdit" maxlength="100" value="${esc(item.brand||'')}" /></label><div class="modal-actions"><button class="button secondary" data-close-modal-secondary>Cancel</button><button class="button" data-save-brand>Save brand</button></div>`);
  $("[data-close-modal-secondary]").onclick=closeModal;
  $("[data-save-brand]").onclick=()=>{const brand=$("#inventoryBrandEdit").value.trim();if(brand)item.brand=brand;else delete item.brand;save();closeModal();render();};
}
function setInventoryQuantity(key, quantity, fallbackItem) {
  const matches = state.inventory.filter((item) => keyOf(item.name, item.unit) === key);
  if (!matches.length && fallbackItem) {
    state.inventory.push({ id: uid(), name: fallbackItem.name, qty: quantity, unit: fallbackItem.unit });
    return;
  }
  matches.forEach((item, index) => {
    item.qty = index === 0 ? quantity : 0;
    if(matches.length>1 && index===0)delete item.brand;
  });
}

function inventoryQuantityModal(key) {
  const catalogItem = allRecipeIngredients(state.recipes.filter(isCuratedSeniorRecipe)).find((item) => item.key === key);
  const inventoryItem = state.inventory.find((item) => keyOf(item.name, item.unit) === key);
  const item = catalogItem || inventoryItem;
  if (!item) {
    toast("Inventory item was not found");
    return;
  }
  const currentQuantity = round1(inventoryByKey()[key] || 0);
  openModal(`
    <h2>Update ${esc(item.name)}</h2><p class="modal-subtitle">Set the exact quantity currently available in your inventory.</p>
    <label class="form-field">Quantity on hand<input id="inventoryQuantityUpdate" type="number" min="0" step="0.25" value="${currentQuantity}" /></label>
    <p class="form-hint">Unit: ${item.unit ? esc(item.unit) : "count"}. Set the quantity to 0 to mark this ingredient out of stock.</p>
    <div class="modal-actions"><button class="button secondary" type="button" data-close-modal-secondary>Cancel</button><button class="button" type="button" data-save-inventory-quantity>Save quantity</button></div>`);
  $("[data-close-modal-secondary]").onclick = closeModal;
  $("[data-save-inventory-quantity]").onclick = () => {
    const quantity = round1(Math.max(0, Number($("#inventoryQuantityUpdate").value) || 0));
    setInventoryQuantity(key, quantity, item);
    save();
    closeModal();
    render();
    toast(quantity > 0 ? "Inventory quantity updated" : `${item.name} marked out of stock`);
  };
  $("#inventoryQuantityUpdate").focus();
  $("#inventoryQuantityUpdate").select();
}

function markInventoryOutOfStock(key) {
  const item = allRecipeIngredients(state.recipes.filter(isCuratedSeniorRecipe)).find((ingredient) => ingredient.key === key)
    || state.inventory.find((inventoryItem) => keyOf(inventoryItem.name, inventoryItem.unit) === key);
  if (!item) return;
  setInventoryQuantity(key, 0, item);
  save();
  render();
  toast(`${item.name} marked out of stock`);
}

function extraModal(preset=null) {
  openModal(`
    <h2>Add grocery extra</h2><p class="modal-subtitle">Reviewed ingredients can be added to the cart; other items are saved separately for review.</p>
    <label class="form-field">Item name<input id="extraName" placeholder="Rolled oats" /></label><label class="form-field">Brand (optional; check exact label)<input id="extraBrand" maxlength="100" /></label>
    <div class="form-grid"><label class="form-field">Quantity<input id="extraQuantity" type="number" min="0" step="0.25" value="1" /></label><label class="form-field">Unit<select id="extraUnit"><option value="">count</option>${["cup", "tbsp", "tsp", "g", "kg", "ml", "l", "oz", "lb", "pc", "can", "bunch", "head"].map((unit) => `<option>${unit}</option>`).join("")}</select></label></div>
    <div class="modal-actions"><button class="button secondary" type="button" data-close-modal-secondary>Cancel</button><button class="button" type="button" data-save-extra>Add to list</button></div>`);
  $("[data-close-modal-secondary]").onclick = closeModal;
  $("[data-save-extra]").onclick = () => {
    const name = $("#extraName").value.trim();
    if (!name) {
      toast("Item name is required");
      $("#extraName").focus();
      return;
    }
    if (containsCitrus(name)) {
      toast("Choose an item without citrus");
      $("#extraName").focus();
      return;
    }
    state.extras.push({
      id: uid(),
      name,
      ...($("#extraBrand").value.trim()?{brand:$("#extraBrand").value.trim()}:{}),
      qty: Math.max(0, Number($("#extraQuantity").value) || 1) || 1,
      unit: $("#extraUnit").value
    });
    save();
    closeModal();
    render();
    toast(isReviewedExtra({name})?"Added to grocery list":"Saved separately for review");
  };
  if(preset?.name){$("#extraName").value=preset.name;$("#extraQuantity").value=preset.qty;$("#extraUnit").value=preset.unit;$("#extraQuantity").focus();$("#extraQuantity").select();}
  else $("#extraName").focus();
}

function pickerRows(date, meal, query = "") {
  const normalizedQuery = query.trim().toLowerCase();
  const matches = state.recipes.filter((item) => isSeniorMealCandidate(item) && item.cat === meal && (!normalizedQuery
    || item.name.toLowerCase().includes(normalizedQuery)
    || [...item.tags,...occasionTagsFor(item).map(occasionLabel)].join(" ").toLowerCase().includes(normalizedQuery)))
    .filter((item) => !["reflux-conscious", "senior", "media noche"].includes(normalizedQuery) || isCuratedSeniorRecipe(item));;
  const sorted = [...matches].sort((a, b) => (mealRankAssessment(a)?.categoryRank??Infinity)-(mealRankAssessment(b)?.categoryRank??Infinity) || a.name.localeCompare(b.name));
  return sorted.length ? sorted.map((item) => `<button class="picker-row" type="button" data-choose-recipe="${item.id}" data-picker-date="${date}" data-picker-meal="${meal}">${recipeVisualMarkup(item, "", { mini: true })}<div><strong>${esc(item.name)}</strong><div class="meal-occasion-tags">${occasionTagsMarkup(item)}</div><span>${item.cal} kcal · ${fmtPeso(mealCostPeso(item))} est. · ${item.time} min</span></div><span class="tag">#${mealRankAssessment(item)?.categoryRank??"–"} ${MEAL_LABEL[item.cat]}</span></button>`).join("") : '<div class="empty-state">No matching recipes.</div>';
}

function pickerModal(date, meal) {
  openModal(`<h2>${MEAL_LABEL[meal]} · ${fmtDow(date)} ${fmtDate(date)}</h2><p class="modal-subtitle">Choose a recipe for this meal slot. Only reviewed reflux-conscious recipes for this meal type are shown. Recipes are not individualized prescriptions.</p><input class="search-input" id="pickerSearch" type="search" placeholder="Search recipes" style="width:100%;margin-bottom:12px" /><div class="picker-list" id="pickerList">${pickerRows(date, meal)}</div>`);
  wirePickerRows();
  $("#pickerSearch").oninput = (event) => {
    $("#pickerList").innerHTML = pickerRows(date, meal, event.target.value);
    wirePickerRows();
  };
  $("#pickerSearch").focus();
}

function wirePickerRows() {
  $$('[data-choose-recipe]').forEach((button) => {
    button.onclick = () => {
      const date = button.dataset.pickerDate;
      const meal = button.dataset.pickerMeal;
      setPlannedMeal(date, meal, button.dataset.chooseRecipe);
    };
  });
}

function quickAddModal() {
  const dates = weekDates(weekOffset);
  openModal(`
    <h2>Add a meal</h2><p class="modal-subtitle">Choose a day and meal type, then select a recipe.</p>
    <div class="form-grid"><label class="form-field">Day<select id="quickDate">${dates.map((date) => `<option value="${date}" ${date === todayISO() ? "selected" : ""}>${fmtLong(date)}</option>`).join("")}</select></label><label class="form-field">Meal<select id="quickMeal">${MEALS.map((meal) => `<option value="${meal}">${MEAL_LABEL[meal]}</option>`).join("")}</select></label></div>
    <div class="modal-actions"><button class="button secondary" type="button" data-close-modal-secondary>Cancel</button><button class="button" type="button" data-continue-add>Choose recipe</button></div>`);
  $("[data-close-modal-secondary]").onclick = closeModal;
  $("[data-continue-add]").onclick = () => pickerModal($("#quickDate").value, $("#quickMeal").value);
}

function settingsModal() {
  const sync = cloudSync.snapshot();
  const lastSync = sync.lastSyncedAt
    ? new Date(sync.lastSyncedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
    : "Not synced yet";
  const cloudPanel = sync.signedIn ? `
    <section class="cloud-settings" aria-labelledby="cloudSettingsTitle">
      <div class="cloud-settings-heading"><span class="cloud-settings-icon">${icon("ph-cloud-check")}</span><div><h3 id="cloudSettingsTitle">Cross-device sync</h3><p data-cloud-status>${esc(sync.message)}</p></div></div>
      <dl class="cloud-account-details"><div><dt>Account</dt><dd data-cloud-email>${esc(sync.email)}</dd></div><div><dt>Last cloud update</dt><dd>${esc(lastSync)}</dd></div></dl>
      <div class="form-grid"><button class="button" type="button" data-sync-now>${icon("ph-arrows-clockwise")} Sync now</button><button class="button secondary" type="button" data-cloud-sign-out>Sign out</button></div>
      <p class="form-hint" data-cloud-feedback>Use this same account on every device. Offline changes stay on the device and upload when the connection returns.</p>
    </section>` : `
    <section class="cloud-settings" aria-labelledby="cloudSettingsTitle">
      <div class="cloud-settings-heading"><span class="cloud-settings-icon">${icon("ph-cloud-arrow-up")}</span><div><h3 id="cloudSettingsTitle">Sync across devices</h3><p>Sign in with the same account on every phone or computer.</p></div></div>
      <label class="form-field">Email<input id="cloudEmail" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com" /></label>
      <label class="form-field">Password<input id="cloudPassword" type="password" minlength="6" autocomplete="current-password" placeholder="At least 6 characters" /></label>
      <div class="form-grid"><button class="button" type="button" data-cloud-sign-in>Sign in & sync</button><button class="button secondary" type="button" data-cloud-sign-up>Create sync account</button></div>
      <p class="form-hint" data-cloud-feedback>${sync.phase === "verification" ? esc(sync.message) : "Your existing browser data uploads on the first sign-in. If cloud data already exists, that account’s latest copy is loaded."}</p>
    </section>`;
  openModal(`
    <h2>Data & preferences</h2><p class="modal-subtitle">Cloud sync keeps your meals available across devices; local storage keeps the app usable offline.</p>
    ${cloudPanel}
    <div class="settings-divider"></div>
    <h3>Backup & restore</h3>
    <div class="form-grid"><button class="button" type="button" data-export>${icon("ph-download-simple")} Export JSON</button><button class="button secondary" type="button" data-import>${icon("ph-upload-simple")} Import JSON</button></div>
    <input id="importFile" type="file" accept="application/json" hidden />
    <div class="settings-divider"></div>
    <button class="button danger" type="button" data-reset style="width:100%">Reset example data</button>`);
  const setCloudBusy = (busy) => {
    $$('[data-cloud-sign-in], [data-cloud-sign-up], [data-sync-now], [data-cloud-sign-out]').forEach((button) => {
      button.disabled = busy;
    });
  };
  const cloudFeedback = (message) => {
    const element = $('[data-cloud-feedback]');
    if (element) element.textContent = message;
  };
  const cloudCredentials = () => ({
    email: $("#cloudEmail")?.value.trim() || "",
    password: $("#cloudPassword")?.value || ""
  });
  const runCloudAuth = async (mode) => {
    const { email, password } = cloudCredentials();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      cloudFeedback("Enter a valid email address.");
      $("#cloudEmail")?.focus();
      return;
    }
    if (password.length < 6) {
      cloudFeedback("Use a password with at least 6 characters.");
      $("#cloudPassword")?.focus();
      return;
    }
    setCloudBusy(true);
    cloudFeedback(mode === "signUp" ? "Creating your sync account…" : "Signing in and checking cloud data…");
    try {
      const result = await cloudSync[mode](email, password);
      if (result.needsConfirmation) {
        cloudFeedback("Check your email to confirm the account, then return here and sign in.");
        toast("Confirmation email sent");
      } else {
        closeModal();
        render();
        toast("Meals are synced across devices");
      }
    } catch (error) {
      cloudFeedback(error.message || "Could not connect the sync account.");
    } finally {
      setCloudBusy(false);
    }
  };
  $('[data-cloud-sign-in]')?.addEventListener("click", () => runCloudAuth("signIn"));
  $('[data-cloud-sign-up]')?.addEventListener("click", () => runCloudAuth("signUp"));
  $('[data-sync-now]')?.addEventListener("click", async () => {
    setCloudBusy(true);
    cloudFeedback("Checking for changes…");
    await cloudSync.pullNow({ announce: true });
    cloudFeedback(cloudSync.snapshot().message);
    setCloudBusy(false);
  });
  $('[data-cloud-sign-out]')?.addEventListener("click", async () => {
    setCloudBusy(true);
    await cloudSync.signOut();
    closeModal();
    render();
    toast("Signed out · this device still has a local copy");
  });
  $("[data-export]").onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const anchor = document.createElement("a");
    anchor.href = URL.createObjectURL(blob);
    anchor.download = `nourishplan-${todayISO()}.json`;
    anchor.click();
    URL.revokeObjectURL(anchor.href);
    toast("Backup exported");
  };
  $("[data-import]").onclick = () => $("#importFile").click();
  $("#importFile").onchange = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(reader.result);
        if (!window.confirm("Replace current NourishPlan data with this backup?")) return;
        state = normalize(imported);
        save();
        closeModal();
        render();
        toast("Backup restored");
      } catch {
        toast("That backup file is not valid");
      }
    };
    reader.readAsText(file);
  };
  $("[data-reset]").onclick = () => {
    if (!window.confirm("Reset everything to the NourishPlan example data?")) return;
    state = normalize(seed());
    save();
    closeModal();
    navigate("/planner", { replace: true });
    toast("Example data restored");
  };
}

function cancelLocationRequest() {
  if (!activeLocationRequest) return;
  const request=activeLocationRequest;request.cancelled=true;
  if (request.watchId!==null) navigator.geolocation?.clearWatch?.(request.watchId);
  clearTimeout(request.timer);activeLocationRequest=null;
}
function clearStoreLocation(message='Location cleared. Choose a new device fix or landmark.') {
  cancelLocationRequest();clearTimeout(locationExpiryTimer);userLocation={...EMPTY_LOCATION};locationMessage=message;render();
}
function useCurrentLocation() {
  locationAttempted=true;
  if (!navigator.geolocation) {clearStoreLocation('Device location is not available in this browser. Choose a landmark.');return;}
  if (typeof window.isSecureContext === 'boolean' && !window.isSecureContext) {clearStoreLocation('Location requires HTTPS. Choose a landmark.');return;}
  cancelLocationRequest();clearTimeout(locationExpiryTimer);userLocation={...EMPTY_LOCATION};locationMessage='Requesting a fresh device fix…';
  let bestPosition=null, settled=false;
  const request={watchId:null,timer:null,cancelled:false};activeLocationRequest=request;render();
  const cleanup=()=>{ if(request.watchId!==null)navigator.geolocation.clearWatch?.(request.watchId);clearTimeout(request.timer);if(activeLocationRequest===request)activeLocationRequest=null; };
  const finishWithBestPosition=()=>{
    if(settled||request.cancelled)return;settled=true;cleanup();
    const fix=locationFromPosition(bestPosition);
    if(!fix){clearStoreLocation('No recent fix within ±250 m. Move outdoors or near a window, then retry, or choose a landmark.');return;}
    userLocation=fix;locationMessage='';render();
    locationExpiryTimer=setTimeout(()=>{if(userLocation===fix)clearStoreLocation('The last device fix has expired. Refresh your location for current distances.');},Math.max(1,LOCATION_MAX_AGE_MS-(Date.now()-fix.timestamp)));
    toast(`Location updated · device accuracy ±${Math.round(fix.accuracy)} m`);
  };
  const receivePosition=(position)=>{
    if(settled||request.cancelled||!validPosition(position))return;
    if(!bestPosition||!validPosition(bestPosition)||position.coords.accuracy<bestPosition.coords.accuracy)bestPosition=position;
    if(bestPosition.coords.accuracy<=LOCATION_TARGET_ACCURACY_METERS)setTimeout(finishWithBestPosition,0);
    else {locationMessage=`Improving accuracy · reported ±${Math.round(bestPosition.coords.accuracy)} m`;$$('[data-use-location]').forEach(b=>b.textContent='Finding location…');}
  };
  const fail=(error)=>{
    if(settled||request.cancelled)return;
    if(error?.code!==1&&locationFromPosition(bestPosition)){finishWithBestPosition();return;}
    settled=true;cleanup();clearStoreLocation(error?.code===1?'Location permission denied. Allow location for this site in browser settings or choose a landmark.':error?.code===3?'Device location timed out. Retry or choose a landmark.':'Device location unavailable. Retry or choose a landmark.');
  };
  const options={enableHighAccuracy:true,timeout:20000,maximumAge:0};
  request.timer=setTimeout(finishWithBestPosition,LOCATION_SAMPLE_WINDOW_MS);
  try {if(navigator.geolocation.watchPosition)request.watchId=navigator.geolocation.watchPosition(receivePosition, fail, options);else navigator.geolocation.getCurrentPosition(receivePosition, fail, options);}catch{fail({code:2});}
}

function movePurchasedToInventory() {
  const { toBuy } = groceryData();
  let moved = 0;
  toBuy.filter((item) => state.checked[item.key]).forEach((item) => {
    const existing = state.inventory.find((inventoryItem) => keyOf(inventoryItem.name, inventoryItem.unit) === item.key && !inventoryItem.brand);
    if (existing) existing.qty = round1(existing.qty + item.buy);
    else state.inventory.push({ id: uid(), name: item.name, qty: item.buy, unit: item.unit });
    delete state.checked[item.key];
    moved += 1;
  });
  state.extras = state.extras.filter((extra) => {
    const checkedKey = `x:${extra.id}`;
    if (!state.checked[checkedKey] || !isReviewedExtra(extra)) return true;
    const key = keyOf(extra.name, extra.unit);
    const existing = state.inventory.find((inventoryItem) => keyOf(inventoryItem.name, inventoryItem.unit) === key && (inventoryItem.brand||'')===(extra.brand||''));
    if (existing) existing.qty = round1(existing.qty + extra.qty);
    else state.inventory.push({ id: uid(), name: extra.name, qty: extra.qty, unit: extra.unit, ...(extra.brand?{brand:extra.brand}:{}) });
    delete state.checked[checkedKey];
    moved += 1;
    return false;
  });
  save();
  render();
  toast(`${moved} item${moved === 1 ? "" : "s"} moved to inventory`);
}

function wire(route) {
  nearbyDining.wire();
  $$("[data-ranked-refresh]").forEach(button=>button.addEventListener("click",()=>rankedRefreshModal(button.dataset.rankedRefresh)));
  $("[data-ranked-undo]")?.addEventListener("click",undoRankedRefresh);
  if(route.section==="meal-ranking"){
    $$("[data-meal-rank-filter]").forEach(select=>select.addEventListener("change",()=>{mealRankFilters[select.dataset.mealRankFilter]=select.value;render();}));
    $("#mealRankSearch")?.addEventListener("input",event=>{mealRankFilters.query=event.target.value;const cursor=event.target.selectionStart;render();const input=$("#mealRankSearch");input?.focus();input?.setSelectionRange(cursor,cursor);});
    $("[data-reset-meal-rank]")?.addEventListener("click",()=>{mealRankFilters={query:"",role:"all",diet:"all",occasion:"all"};mealRankArchiveOpen=false;render();});
    $("[data-meal-rank-archive]")?.addEventListener("toggle",event=>{mealRankArchiveOpen=event.target.open;});
  }
  if(route.section==="new-years-eve"||route.section==="birthday")wireNewYearPlan(route.section==="birthday");
  $$('[data-route]').forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const href = link.getAttribute("href");
      if (!href || !href.startsWith("/")) return;
      event.preventDefault();
      navigate(href);
    });
  });
  $("[data-open-nav]")?.addEventListener("click", () => document.body.classList.add("mobile-nav-open"));
  $("[data-close-nav]")?.addEventListener("click", () => document.body.classList.remove("mobile-nav-open"));
  $("[data-settings]")?.addEventListener("click", settingsModal);
  $$('[data-cloud-account]').forEach((button) => button.addEventListener("click", settingsModal));
  $("#globalSearch")?.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    recipeQuery = event.target.value;
    navigate("/recipes");
  });

  $$('[data-planner-mode]').forEach((button) => button.addEventListener("click", () => {
    plannerMode = button.dataset.plannerMode;
    render();
  }));
  $$('[data-period-nav]').forEach((button) => button.addEventListener("click", () => {
    const delta = Number(button.dataset.periodNav);
    if (plannerMode === "week") weekOffset += delta;
    else {
      const date = dateFromISO(dayDate);
      date.setDate(date.getDate() + delta);
      dayDate = isoOf(date);
    }
    render();
  }));
  $("[data-planner-today]")?.addEventListener("click", () => {
    weekOffset = 0;
    dayDate = todayISO();
    render();
  });
  $$('[data-pick]').forEach((button) => button.addEventListener("click", () => {
    const [date, meal] = button.dataset.pick.split("|");
    pickerModal(date, meal);
  }));
  $$('[data-calendar-options]').forEach((button) => button.addEventListener("click", () => {
    const [date, meal] = button.dataset.calendarOptions.split("|");
    calendarMealPickerModal(date, meal);
  }));
  $$('[data-use-meal-alternative]').forEach((button) => button.addEventListener("click", () => {
    const [date, meal, recipeId, kind] = button.dataset.useMealAlternative.split("|");
    const label = MEAL_ALTERNATIVE_RULES.find((rule) => rule.key === kind)?.label || "Alternative";
    setPlannedMeal(date, meal, recipeId, `${label} planned`);
  }));
  $("[data-quick-add]")?.addEventListener("click", quickAddModal);

  $("[data-new-recipe]")?.addEventListener("click", () => recipeModal());
  $$('[data-edit-recipe]').forEach((button) => button.addEventListener("click", () => recipeModal(recipeById(button.dataset.editRecipe))));
  $$('[data-recipe-cat]').forEach((button) => button.addEventListener("click", () => {
    recipeCat = button.dataset.recipeCat;
    render();
  }));
  $$('[data-recipe-collection]').forEach((button) => button.addEventListener("click", () => {
    const nextCollection = button.dataset.recipeCollection;
    if (nextCollection === "archive" || recipeCollection === "archive") {
      recipeKind = "all";
      recipeOccasion = "all";
      recipeCat = "all";
    }
    recipeCollection = nextCollection;
    render();
  }));
  $$('[data-recipe-kind]').forEach((button) => button.addEventListener("click", () => {
    recipeKind = button.dataset.recipeKind;
    if (recipeKind !== "all" && recipeKind !== "salad" && recipeCollection === "archive") recipeCollection = "senior";
    recipeCat = "all";
    render();
  }));
  $("[data-recipe-no-milk]")?.addEventListener("click", () => {
    recipeNoMilk = !recipeNoMilk;
    render();
  });
  $$('[data-recipe-occasion]').forEach((button) => button.addEventListener("click", () => {
    recipeOccasion = button.dataset.recipeOccasion;
    if (recipeOccasion !== "all" && recipeCollection === "archive") recipeCollection = "senior";
    render();
  }));
  const recipeSearch = $("#recipeSearch");
  if (recipeSearch) recipeSearch.addEventListener("input", (event) => {
    recipeQuery = event.target.value;
    const cursor = event.target.selectionStart;
    render();
    const replacement = $("#recipeSearch");
    replacement?.focus();
    replacement?.setSelectionRange(cursor, cursor);
  });

  $("[data-new-inventory]")?.addEventListener("click", ()=>inventoryModal());
  $$('[data-track-herb]').forEach(button=>button.addEventListener('click',()=>inventoryModal(herbSeasoning(button.dataset.trackHerb))));
  $$('[data-shop-herb]').forEach(button=>button.addEventListener('click',()=>extraModal(herbSeasoning(button.dataset.shopHerb))));
  $$('[data-inventory-scope]').forEach(button=>button.addEventListener('click',()=>{inventoryScope=button.dataset.inventoryScope;render();}));
  $$('[data-inventory-brand]').forEach(button=>button.addEventListener('click',()=>inventoryBrandModal(button.dataset.inventoryBrand)));
  $$('[data-remove-extra]').forEach(button=>button.addEventListener('click',()=>{state.extras=state.extras.filter(item=>item.id!==button.dataset.removeExtra);delete state.checked[`x:${button.dataset.removeExtra}`];save();render();}));
  $$('[data-inventory-plus]').forEach((button) => button.addEventListener("click", () => adjustInventory(button.dataset.inventoryPlus, 1)));
  $$('[data-inventory-minus]').forEach((button) => button.addEventListener("click", () => adjustInventory(button.dataset.inventoryMinus, -1)));
  $$('[data-inventory-delete]').forEach((button) => button.addEventListener("click", () => {
    state.inventory = state.inventory.filter((item) => item.id !== button.dataset.inventoryDelete);
    save();
    render();
    toast("Inventory item removed");
  }));
  $$('[data-update-inventory]').forEach((button) => button.addEventListener("click", () => inventoryQuantityModal(button.dataset.updateInventory)));
  $$('[data-out-of-stock]').forEach((button) => button.addEventListener("click", () => markInventoryOutOfStock(button.dataset.outOfStock)));
  $$('[data-grocery-section-toggle]').forEach((button) => button.addEventListener("click", () => {
    const section = button.dataset.grocerySectionToggle;
    if (!(section in grocerySections)) return;
    grocerySections[section] = !grocerySections[section];
    render();
  }));
  $("[data-grocery-expand-all]")?.addEventListener("click", () => {
    Object.keys(grocerySections).forEach((section) => {
      grocerySections[section] = true;
    });
    render();
  });
  $("[data-grocery-collapse-all]")?.addEventListener("click", () => {
    Object.keys(grocerySections).forEach((section) => {
      grocerySections[section] = false;
    });
    render();
  });

  $("[data-new-extra]")?.addEventListener("click", ()=>extraModal());
  $$('[data-grocery-check]').forEach((checkbox) => checkbox.addEventListener("change", () => {
    const key = checkbox.dataset.groceryCheck;
    if (checkbox.checked) state.checked[key] = true;
    else delete state.checked[key];
    save();
    render();
  }));
  $("[data-purchased]")?.addEventListener("click", movePurchasedToInventory);
  $$('[data-use-location]').forEach((button) => button.addEventListener("click", useCurrentLocation));
  $$('[data-clear-store-location]').forEach(button=>button.addEventListener('click',()=>{locationAttempted=true;clearStoreLocation();}));
  $$('[data-location-area]').forEach(select=>select.addEventListener('change',()=>{locationAttempted=true;const area=STORE_AREAS.find(a=>a.id===select.value);if(!area){clearStoreLocation();return;}cancelLocationRequest();clearTimeout(locationExpiryTimer);userLocation={...area,areaId:area.id,source:'area',accuracy:null,timestamp:null};render();}));
  if(route.section==='stores'&&!locationAttempted&&typeof navigator!=='undefined'&&navigator.permissions?.query){
    locationAttempted=true;navigator.permissions.query({name:'geolocation'}).then(permission=>{if(permission.state==='granted'&&routeState().section==='stores'&&userLocation.source==='none'&&!activeLocationRequest)useCurrentLocation();}).catch(()=>{});
  }
  $("#storeSort")?.addEventListener("change", (event) => {
    storeSort = event.target.value;
    render();
  });
  if (route.section === "meal-map") initMealVisualization();
}

function adjustInventory(id, delta) {
  const item = state.inventory.find((inventoryItem) => inventoryItem.id === id);
  if (!item) return;
  item.qty = round1(Math.max(0, item.qty + delta));
  save();
  render();
}

window.addEventListener("popstate", render);
window.addEventListener("storage", (event) => {
  if (event.key !== LS || !event.newValue) return;
  try {
    const incoming=JSON.parse(event.newValue),before=plannerSyncStamp(incoming);
    state = normalize(incoming);
    if(before!==plannerSyncStamp(state))persistLocalState();
    render();
  } catch {}
});
window.addEventListener("keydown", (event) => {
  const dialog = $("#modalRoot .modal");
  if (dialog && event.key === "Escape") {
    event.preventDefault();
    closeModal();
    return;
  }
  if (dialog && event.key === "Tab") {
    const tabbable = Array.from(dialog.querySelectorAll("a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex=\"-1\"])"))
      .filter((element) => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden");
    if (!tabbable.length) { event.preventDefault(); dialog.focus(); return; }
    const first = tabbable[0];
    const last = tabbable[tabbable.length - 1];
    if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
      event.preventDefault(); first.focus();
    }
  }
  if (!dialog && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    $("#globalSearch")?.focus();
  }
});
// Explicit cross-app, read-only meal-plan sharing with PulseFit.
// Only the named PulseFit production origin may request recipe titles.
const PULSEFIT_ORIGIN = "https://pulsefit-exercise-app.vercel.app";
function shareMealPlanWithPulseFit(event) {
  if (event.origin !== PULSEFIT_ORIGIN || event.source !== window.opener) return;
  if (event.data?.type !== "pulsefit:request-meals" || event.data?.version !== 1) return;
  const result = {};
  for (const [date, planned] of Object.entries(state.plan || {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    result[date] = {};
    for (const meal of MEALS) {
      const recipe = recipeById(planned?.[meal]);
      if (recipe) result[date][meal] = recipe.name;
    }
  }
  event.source.postMessage({ type: "pulsefit:meal-data", version: 1, nonce: event.data.nonce, meals: result }, PULSEFIT_ORIGIN);
}
window.addEventListener("message", shareMealPlanWithPulseFit);
function downloadablePulseFitPlan() {
  const meals = {};
  for (const [date, day] of Object.entries(state.plan || {})) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const entry = {};
    for (const meal of MEALS) {
      const item = recipeById(day?.[meal]);
      if (item) entry[meal] = item.name;
    }
    meals[date] = entry;
  }
  return { type: "pulsefit:meal-data", version: 1, exportedAt: new Date().toISOString(), meals };
}
function exportPulseFitFile() {
  const blob = new Blob([JSON.stringify(downloadablePulseFitPlan(), null, 2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "healthy-recipes-pulsefit-meals.json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}
document.addEventListener("click", (event) => {
  if (event.target.closest("#exportPulseFitMeals")) exportPulseFitFile();
});

if (window.opener && new URLSearchParams(location.search).get("pulsefit-sync") === "1") {
  window.addEventListener("load", () => window.opener?.postMessage({type:"pulsefit:ready",version:1}, PULSEFIT_ORIGIN));
  // App startup and any cloud hydration can finish after window load.
  setTimeout(() => window.opener?.postMessage({type:"pulsefit:ready",version:1}, PULSEFIT_ORIGIN), 1600);
}
let releaseCheckBusy=false;
let releaseUpdatePending=false;
async function checkRankedRelease({checkWorker=false}={}){
  if(releaseCheckBusy||typeof window.fetch!=="function"||typeof navigator==="undefined"||navigator.onLine===false)return releaseUpdatePending;
  releaseCheckBusy=true;
  try{
    const sw=navigator.serviceWorker;
    if(checkWorker&&sw){
      let reg;try{reg=await sw.getRegistration();}catch{}
      if(reg){try{await reg.update();}catch{} if(reg.installing||reg.waiting)return true;}
    }
    const response=await window.fetch("/plan-revision.json",{cache:"no-store",credentials:"same-origin"});
    if(!response.ok)return false;
    const release=await response.json();
    if(!/^[a-f0-9]{16}$/.test(release.revision||""))return false;
    releaseUpdatePending=release.revision!==REVIEWED_RELEASE_REVISION;
    if(releaseUpdatePending){
      const status=$("[data-ranked-release-status]");
      if(status){status.hidden=false;status.textContent="New reviewed release ready. Applying when editing and cloud saves are finished.";}
      if(!$("#modalRoot .modal")&&!cloudSync.snapshot().dirty&&typeof window.location.reload==="function"){
        // Avoid a reload loop if a CDN/browser temporarily returns a mixed release.
        const attemptKey="nourishplan.release-reload";
        let last;try{last=JSON.parse(window.sessionStorage?.getItem(attemptKey)||"null");}catch{}
        if(last?.revision!==release.revision||Date.now()-Number(last.at)>60000){
          try{window.sessionStorage?.setItem(attemptKey,JSON.stringify({revision:release.revision,at:Date.now()}));}catch{}
          persistLocalState();
          window.location.reload();
        }
      }
    }
    return releaseUpdatePending;
  }catch{return releaseUpdatePending;}
  finally{releaseCheckBusy=false;}
}
let cloudRuntimeStarted=false;
async function refreshPlannerRuntime({announce=false,checkWorker=false}={}){
  const waiting=await checkRankedRelease({checkWorker});
  if(waiting)return;
  if(!$("#modalRoot .modal")&&keepRollingMealPlanComplete())render();
  if(!cloudRuntimeStarted){cloudRuntimeStarted=true;await cloudSync.initialize();}
  else cloudSync.pullNow({announce});
  nearbyDining.refreshIfNeeded();
  void syncIncludedDishQueue();
}
if(typeof navigator!=="undefined"&&navigator.serviceWorker?.addEventListener){
  navigator.serviceWorker.addEventListener("controllerchange",()=>{void checkRankedRelease();});
}
window.addEventListener("online", () => { void syncIncludedDishQueue(); void automaticDishImages.resume(); void refreshPlannerRuntime({announce:true,checkWorker:true}); });
window.addEventListener("offline", () => nearbyDining.handleOffline());
if (typeof document.addEventListener === "function") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") { void refreshPlannerRuntime({checkWorker:true}); }
  });
}

render();
void syncIncludedDishQueue();
void refreshPlannerRuntime({checkWorker:true});
nearbyDining.initialize();
if (typeof window.setInterval === "function") {
  window.setInterval(() => {
    if (!document.visibilityState || document.visibilityState === "visible") { void refreshPlannerRuntime({checkWorker:true}); }
  }, 30000);
}
