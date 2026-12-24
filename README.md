# 🌿 NourishPlan — Healthy Recipes & Meal Planner

A local-first web app for planning healthy meals and turning them into a smart grocery list. Its browser uses vanilla JavaScript modules, `localStorage` for offline continuity, and optional authenticated Supabase sync for cross-device access, with clean Vercel routes for every main page. A small Node.js API evaluates nearby restaurants' published opening hours.

**Live:** https://healthy-recipes-murex.vercel.app

## Features

- **Restaurant discovery and menu evidence** — one list in each planner timeslot shows actual restaurant names, straight-line distances, addresses, published hours and directions after **Use my location** or an explicit area selection. A server-bundled official merchant directory (812 Philippine McDonald’s and Denny’s branches, retrieved November 7, 2026) works without an API key or upstream availability. Ordinary schedules are evaluated in the venue's timezone. Each meal shows only open places with a reviewed, relevant menu item, with the item name and official menu link. There is no generic nearest-restaurant fallback. If no primary match is open, the app considers closely similar meals using the main ingredients, preparation and meal format, then checks those ideas against reviewed menus at open nearby venues. Fallback cards name the suggested meal, explain the similarity and differences, and retain the original plan. Explicit vegan/vegetarian, pescatarian and relevant ingredient-exclusion tags filter suggestions. If both stages fail, the message lists the similar meals checked. Selecting an alternative refreshes hours using the chosen location/radius and recomputes the menu match; older responses cannot overwrite a newer choice. The menu catalog currently covers only McDonald’s and Denny’s and is biased toward Denny’s. Production has no live places provider configured; these are sourced leads, not a comprehensive live restaurant search or proof of the best meal match. Source dates and the absence of live opening confirmation are visible. Repeated branches are grouped by chain. Similar meals preserve the main ingredient: fish is never replaced with chicken to fill the directory, and fish ideas remain unconfirmed unless a menu match exists. A configured Google Places key supplies live opening data, with the official directory as an outage fallback; menu evidence is still required per meal. Results expire after five minutes and clear offline. Previously granted location permission is reused at startup without prompting; GPS, results and manual area selections are never saved to meal-plan storage.
- **🗓️ Menu Planner** — plan breakfast / lunch / dinner / snack across an optimized **week view** or focused **day view**. Diabetic-friendly alternatives require both a reviewed reflux-conscious recipe and an explicit blood-sugar-friendly tag; unreviewed options are excluded. Suggestions preserve the original plan until tapped, respect adjacent-day repeat rules, and update calories and groceries through the normal saved-plan flow. No suggestion is inferred from a low-calorie or sugar-free label alone. The rolling plan prevents a recipe from repeating on consecutive days. Any planned meal containing hummus or turkey shows a one-click ingredient-free alternative. Reviewed recurring Google Calendar meals, if present, stay in compact per-slot selectors, while a Today shortcut and mobile-first Day view make navigation faster.
- **🧊 3D Meal Map** — explore the selected week as an interactive, auto-rotating meal network at `/planner/visualization`. It reads the same live Planner data, supports meal-type filters and week navigation, and opens details for every plotted recipe.
- **🥗 Recipe Library** — 227 unique seeded recipes with search, meal-type filters, ingredients, and steps. The library includes six pulp-retaining, no-added-sugar juice recipes adapted from the supplied Diet Juice Recipes image; medically loaded labels remain searchable aliases rather than health claims. It also includes 68 deduplicated additions from six attached PDFs: four carrot/eye-supportive recipes, 12 cookbook recipes, 22 menu dishes, five pantry recipes, 10 canonical sandwich spreads, and 15 healthy food pairings. Close spread variants remain searchable aliases instead of duplicate cards. Twelve recipes are designed around steadier blood sugar, heart and vascular health, liver-friendly preparation, and cholesterol- and uric-acid-conscious choices. All 32 Google Calendar meal definitions are represented by 29 canonical calendar recipes. All 221 managed recipes (including 152 archived and 69 reviewed active recipes) have individually matched AI-generated recipe illustrations, labeled clearly in the interface. 69 reviewed, reflux-conscious recipes (45 vegetarian, 13 fish, and 11 chicken) add measured breakfast, main, pasta, noodle, soup, side, appetizer, dessert, beverage and sauce options, including 47 New Year’s Eve / Media Noche (no chicken ingredients, including chicken stock or broth) selections and 59 birthday celebration selections. Occasion filters combine independently with protein and course filters, and matching badges are shown on recipe cards, details, planner and picker. Festive tags are signature-gated and do not make archived or modified recipes eligible. Sixteen local WebP atlases total about 5 MB, work offline and are cropped without stretching in every planner, recipe, picker and 3D-map view. Changing ingredients or preparation invalidates the old image instead of substituting an unrelated photo. Custom photo URLs require a confirmation bound to the exact recipe and URL. Illustrations are not portion-measurement guides. Add / edit / delete your own recipes and optionally provide a custom photo URL.
- **🧺 Grocery Inventory** — track what you already have at home, with quantity steppers and units.
- **🛒 Grocery "Need" List** — automatically sums every ingredient across the planned week, **subtracts your inventory**, and shows exactly what to buy (`buy 2.25 cup · need 2.25 · have 0`). Items fully covered by inventory move to a separate "Covered" section. Check items off and one-tap **restock them into inventory**. Add non-recipe extras too.

Ingredient names and units are normalized (cups↔cup, tbsp, tsp, pc…) so the plan and inventory match correctly.

The recipe collection excludes citrus. Savory dishes use rice vinegar and herbs; teas and fruit drinks use ginger, mint, apple, pear or carrot. Existing device, cloud and imported data receive matching replacements while recipe IDs and planner links are preserved. Citrus pantry items and grocery extras are removed rather than relabeled as substitute stock. Unrecognized custom recipes containing citrus are removed. Recipe, inventory and grocery forms prevent citrus from being added again.

## Healthy recipe collection (December 2026)

- **Reflux-conscious vegetarian** is a curated original-recipe filter, not medical certification; modified recipes no longer qualify automatically. Individual dish pages include ingredient-based potential trigger prompts and source links.
- 36 additions have quantities for one recipe serving, original instructions and rough energy estimates. Sauces, drinks and side dishes marked accompaniments are excluded from standalone planner slots. Existing recipes, IDs and saved-plan selections are preserved on the v17 → v18 migration.
- The planner displays a fixed illustrative 1,700-kcal reference (100 g protein, 208 g carbohydrate, 52 g fat; 4/4/9 energy factors). These are hard-coded comparison values, not actual food intake, a universal calorie limit, or a prescription. Actual planned calories are separately labeled as estimates; individual nutrient totals have not been calculated. Only signature-matched reviewed, standalone meals are eligible for planning. Existing unreviewed recipes are accessible in a separate archive; replaced assignments are retained in Archived previous meal selections. Grocery suggestions use reviewed recipe ingredients only.
- The active collection includes lacto-ovo vegetarian, vegan, fully deboned fish, and skinless chicken options; confirm commercial ingredients, allergies and personal tolerance. Nutrition adequacy is not guaranteed by a recipe list. Do not use a restrictive diet as treatment. See [NIDDK reflux guidance](https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults/eating-diet-nutrition), [NIA healthy aging nutrition](https://www.nia.nih.gov/health/healthy-eating-nutrition-and-diet/healthy-meal-planning-tips-older-adults), and [FoodSafety.gov older adults](https://www.foodsafety.gov/people-at-risk/older-adults).

## Other

- Automatic **dark mode**, mobile-first layout.
- **Cross-device cloud sync** — email/password accounts sync recipes, planner selections, inventory, grocery extras, and completion state. The first signed-in device uploads its current local copy; later devices load the account's cloud copy.
- **Conflict protection** — monotonic revisions prevent a stale device from silently overwriting a newer cloud state. Visible tabs refresh from cloud every 30 seconds and on focus/reconnection.
- **Secure shared backend** — NourishPlan uses its own `nourishplan_states` table in Supabase with RLS, authenticated-only privileges, per-row ownership checks, and a 2 MB payload limit. No Reality Studio tables or records are shared.
- **localStorage** persistence — changes remain usable offline and queue for upload after reconnection.
- **JSON export / import / reset** in the ⋯ menu to move data between devices.

## Run locally

Serve the folder with any static web server:

```bash
python3 -m http.server 4630
# then visit http://localhost:4630
```

## Deploy

Zero-config static deploy on Vercel:

```bash
vercel --prod
```

## Nearby restaurant provider setup

Direct restaurant lists work immediately from the bundled official directory. Optional Google live opening data requires the owner’s restricted server-only `GOOGLE_PLACES_API_KEY` and Places API (New). No key or paid account was created. See `docs/nearby-restaurants-setup.md` for provenance, limits and verification.



### Reflux-conscious shopping and store location

Inventory separates exact reviewed ingredient names from other saved stock. Grocery purchases only derive from reviewed ingredients required in the planned week and reviewed manual extras; all reviewed recipe ingredients remain visible as a reference. Unreviewed extras and potential reflux triggers are excluded from cart/store coverage. All 73 distinct reviewed ingredients have local AI-generated illustrations; unknown foods show an explicitly labeled placeholder rather than an unrelated photo. Brand examples link to manufacturer/Philippine retailer product pages (checked 2026-12-24); recorded brands remain separate from examples and are not verified health claims. Cooked quantities represent prepared yield.

Stores: no implicit BGC location. Explicit device consent, high-accuracy fresh sample, usable fix ≤250m, target ≤25m; expires after two minutes. Manual landmarks are identified as estimates and clearable. Approximate public mall pins for SM Southmall, Robinsons Las Piñas and Landers Alabang West are included; saved directory coverage is not live shelf inventory. Source anchors: https://en.wikipedia.org/wiki/SM_Southmall ; https://en.wikipedia.org/wiki/Robinsons_Las_Pi%C3%B1as ; https://philippines.worldplaces.me/grocery-stores-in-muntinlupa-city/56951339-landers-superstore-alabang-west.html .

Health references: https://www.niddk.nih.gov/health-information/digestive-diseases/acid-reflux-ger-gerd-adults/eating-diet-nutrition ; https://www.fda.gov/consumers/consumer-updates/are-you-storing-food-safely . Individual tolerance and medical needs vary. Run `node tests/grocery-location.mjs` for ingredient and location validations.

Release 22: Grocery Guide (/grocery-guide) includes a downloadable illustrated shopping guide and accessible category checklist. Reviewed planned arroz caldo and meals containing declared milk or dairy/plant-milk ingredients each have an alternative from the same meal category, subject to adjacent-day plan rules. Media Noche excludes recipes with chicken in any ingredient while retaining birthday eligibility. Nearby dining adds 13 source-linked branch leads across six additional brands and optional wider OpenStreetMap discovery. General results are never labeled recipe or reflux matches; saved-directory schedules and approximate mall pins are not live confirmations.

- **New Year’s Eve / Media Noche plan** (`/new-years-eve`): a separate local celebration plan with 3 daytime dishes, 7 festive dinner courses, fish/vegetarian and milk-ingredient options, measured batch ingredients, illustrated recipes, guest count and per-dish batch adjustment, a categorized grocery checklist with same-unit pantry comparison, printable recipes, and 5 source-linked restaurant leads. Signature-reviewed recipes and a chicken-ingredient guard apply to every selection. The separate ranking includes all 53 New Year’s Eve–tagged recipes with a transparent course-aware planning heuristic, not a clinical nutrition or reflux score. No weekly plan or cloud-sync data is modified. Holiday hours and restaurant ingredient modifications require confirmation.

### New Year’s Eve budget and salad tag

The celebration page shows dated Metro Manila PHP ingredient estimates per serving and batch, whole-day and dinner totals, itemized grocery values, inventory-adjusted needs and a modeled package-rounded shopping estimate. Restaurant comparisons scale with group size and link to price evidence; they are not confirmed holiday quotes. The rate catalog and conversion assumptions live in `lib/new-year-prices.mjs`. The Salad recipe tag is auto-applied to salad-named recipes, including archived ones (archived recipes remain excluded from the active planner). Salad is also a selectable recipe and New Year's ranking filter.

Regression: `node tests/new-year-prices.mjs`, `node tests/new-year-plan.mjs`, `node tests/browser-new-year-plan.mjs` after build.

### Reflux-conscious festive salads
Nine original salads (six vegetarian and three fish) use cooked/soft vegetables, gentle methods and no declared milk, chicken, citrus, vinegar, tomato, chili, raw onion or garlic. Ten reviewed salads are available including the existing yogurt fruit salad. All nine new salads have signature-reviewed AI illustrations, measured recipe ingredients, per-serving and per-ingredient PHP estimates, festive tags and selectable New Year menu options; the lentil side is an accompaniment, not a stand-alone meal. Individual tolerance remains important. The version-23 migration preserves existing meals and stock. Test with `node tests/senior-salads.mjs`.

### Senior reflux salad rankings

The dedicated `/salad-ranking` page orders the ten original reviewed salads by editorial meal-planning priorities: mild preparation, nutritious protein and produce, balanced main dishes, and individual tolerance considerations. Every rank explains benefits and limitations; this is not a clinical GERD score. The page retains illustrations, costs, occasions and recipe links, with archived/modified/unassessed salads separately labeled and unranked. The Salad filter sorts by the same global rank, and recipe detail and New Year's Eve link back to the comparison. No meal plan, grocery, or inventory defaults change. Regression: `node tests/salad-ranking.mjs` and `node tests/browser-salad-ranking.mjs` after build.

### Birthday celebration planner

The dedicated `/birthday` route contains breakfast, lunch and merienda plus eight customizable celebration courses including pancit/pasta, a dedicated salad, a birthday dessert and a drink. The default birthday menu includes skinless chicken; the New Year's Eve plan remains strictly chicken-free. Vegetarian, no-chicken and no-declared-milk preferences, guest count, individual cooking batches, milk/arroz-caldo alternatives, ingredient illustrations, recipe instructions, cost estimates, grocery scope, inventory deductions, modeled package purchases, checkmarks and printing use the shared celebration components. Birthday preferences are independently saved on the device under `nourishplan.birthday.v1` and never update the weekly or Media Noche plans. Seven source-linked Metro Manila restaurant leads include Conti's BF Homes function-room/catering inquiry and Kenny Rogers SM Southmall group-meal inquiry; standard meals require modifications and kitchen confirmation. Prices remain indicative, with poultry ingredients and package sizes modeled, not guaranteed quotes. Test with `node tests/birthday-plan.mjs`, then `node tests/browser-birthday-plan.mjs` after build.

### Salmon collection (release 24)
Eight reviewed salmon meals (six new) include steamed salmon, parchment-baked salmon, a tender soup, squash penne, mild pancit bihon and baked oat patties. The Salmon filter works with occasion and course filters. The new recipes are included in both celebration planners, pricing, ingredient inventory and weekly meal selection. Salmon’s natural fat may trigger reflux; choose a tolerated serving or a lean-fish alternative. Plain fish must reach 63°C and be checked for bones. All new illustrations are generated and signature-bound. Metro Manila salmon price is modeled from the Metro Supermarket Pasig listing; actual prices and availability vary.

### Reflux-conscious herbs & seasonings
Inventory and Grocery share a 22-item source-linked culinary catalog (9 mild preferred, 8 optional, 5 limited). Pack prices in PHP are retailer reference estimates checked 24 Dec 2026, not live checkout quotes. Ingredient illustrations depict food, not actual packaging. Fresh items may be unbranded. Preferred choices can be added as grocery extras; optional and limited extras remain separated for review. Inventory entry requires confirmation of actual quantity and optional actual label brand; there is no seeded stock, automatic purchase, or meal-plan change. The original reviewed recipe ingredient set is unchanged, including recipe quantities of ginger where already used. Test: `node tests/herb-seasonings.mjs` and `node tests/browser-herb-seasonings.mjs` after build.
