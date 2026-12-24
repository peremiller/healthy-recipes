import { HERB_SEASONINGS } from "./herb-seasonings.mjs";
import { newYearGroceries } from "./new-year-plan.mjs";

// Metro Manila planning baseline, not a live supplier quote. Amounts refer to
// edible recipe quantities; cooked grain/legume conversions are approximate.
export const PRICE_DATE="December 24, 2026";
export const PRICE_SOURCES={
 da:{label:"DA eAgri Metro Manila market prices · Dec 22, 2026",url:"https://eagri.e.gov.ph/prices"},
 pantry:{label:"S&R pantry staples (brown rice, quinoa, chia)",url:"https://www.snrshopping.com/category/members-value/pantry-staples"},
 produce:{label:"SM Markets Megamall fresh vegetables",url:"https://pickaroo.com/sm-markets/products/sm-supermarket-megamall-b?group=587-fresh-vegetables&list=true"},
 mung:{label:"SM Markets Cubao vegetables and mung beans",url:"https://pickaroo.com/sm-markets/products/sm-markets-supermarket-cubao?group=587-fresh-vegetables&list=true"},
 cod:{label:"Central Market cod, listed sold out",url:"https://pickaroo.com/central-market/products/central-market-manila/product-detail/610095/1455-pacific-bay-atlantic-cod-fillet-portion"},
 salmon:{label:"Metro Supermarket Pasig salmon fillet benchmark",url:"https://pickaroo.com/metro-supermarket/products/metro-supermarket-pasig/product-detail/383389/1562-salmon-fillet"},
 fish:{label:"Gerald’s fish fillet listings",url:"https://shop.gerald.ph/fish-fillet"},
 bangus:{label:"Garcia’s frozen seafood listings",url:"https://pickaroo.com/garcias-meat-shop/products/garcias-meat-shop-qc?group=914-frozen-fish-seafood&list=True"},
 lapu:{label:"S&R New Manila seafood listings",url:"https://www.foodpanda.ph/shop/rxwe/sandr-new-manila/category/5336ac94-7366-428c-9ba6-3a98e66b48f6"},
 tofu:{label:"Landers silken tofu 300 g listing",url:"https://www.landers.ph/dairy-chilled/silky-tofu-smc-300g-827111-49451"},
 soy:{label:"Healthy Options soy milk listings",url:"https://shop.healthyoptions.com.ph/collections/soy-milk"},
 yogurt:{label:"Landers plain yogurt price benchmark (not a product recommendation)",url:"https://www.landers.ph/dairy-chilled/btic-plain-yogurt-450g-155655-53295"},
 estimate:{label:"Modeled planning assumption; no current supplier quote"}
};
const kg=(price,units={},source="estimate",pack=0,purchaseKey)=>({rate:price/1000,units:{g:1,...units},base:"g",source,pack,purchaseKey});
const liter=(price,units={},source="estimate",pack=0,purchaseKey)=>({rate:price/1000,units:{ml:1,cup:240,tsp:5,...units},base:"ml",source,pack,purchaseKey});
const piece=(price,units={},source="estimate",pack=0,purchaseKey)=>({rate:price,units:{pc:1,...units},base:"pc",source,pack,purchaseKey});
// Dated pack references from the shared herb catalog. Approximate conversion
// factors apply only to the existing fresh herb volume-based recipe quantities.
const preferredHerbs=HERB_SEASONINGS.filter(h=>h.tier==="preferred"&&h.unit==="g");
const herbSource=h=>"herb_"+h.name.replace(/[^a-z]/g,"_");
for(const h of preferredHerbs)PRICE_SOURCES[herbSource(h)]={label:`${h.brand} · ${h.qty} g · PHP ${h.price.toFixed(2)} reference pack`,url:h.source};
const herbUnits={"fresh basil":{tbsp:3},"fresh parsley":{tbsp:4},"fresh rosemary":{tsp:1.2},"malunggay":{cup:45}};
const herbRates=Object.fromEntries(preferredHerbs.map(h=>[h.name,kg(h.price/h.qty*1000,herbUnits[h.name]||{},herbSource(h),h.qty)]));
const rice=kg(91.14,{cup:185},"pantry",1000,"brown rice (dry)");
const squash=kg(61.38,{cup:160},"da",0,"kalabasa");
const banana=kg(95.09,{pc:145,cup:190},"da",0,"ripe banana");
const silken=kg(256.5,{cup:245},"tofu",300,"silken tofu");
const yogurt=kg(500,{cup:245},"yogurt",450,"plain yogurt");
const oats=kg(200,{cup:80},"estimate",500);
const CATALOG={
 "baking powder":kg(450,{tsp:4},"estimate",50),
 "bihon noodles":kg(160,{},"estimate",250),
 "boneless bangus fillet":kg(777.5,{},"bangus",400),
 "boneless cod fillet":kg(1152.9,{},"cod",500),
 "boneless cream dory fillet":kg(300,{},"fish",500),
 "boneless hake fillet":kg(550,{},"estimate",500),
 "boneless lapu-lapu fillet":kg(1958,{},"lapu",500),
 "boneless salmon fillet":kg(1289,{},"salmon",500),
 "boneless tilapia fillet":kg(450,{},"estimate",500),
 "broccoli":kg(250,{cup:90},"produce"),
 "brown rice":rice,
 "button mushrooms":kg(320,{cup:70},"estimate",200),
 "cabbage":kg(57,{cup:90},"produce"),
 "carrot":kg(118.4,{cup:130},"da"),
 "cauliflower":kg(92,{cup:100},"produce"),
 "chia seeds":kg(408.45,{tbsp:12},"pantry",200),
 "cooked brown rice":{...rice,units:{cup:65}},
 "cooked lentils":kg(300,{cup:70},"estimate",500,"lentils (dry)"),
 "cooked mung beans":kg(130,{cup:70},"mung",250,"mung beans (dry)"),
 "cooked quinoa":kg(324.975,{cup:60},"pantry",500,"quinoa (dry)"),
 "cooked red lentils":kg(330,{cup:70},"estimate",500,"red lentils (dry)"),
 "cooked sago":kg(160,{cup:55},"estimate",250,"sago (dry)"),
 "cornstarch":kg(150,{tsp:3},"estimate",100),
 "cucumber":kg(74,{cup:110},"produce"),
 "drinking water":liter(3),
 "egg":piece(11.09,{},"da",6),
 "eggplant":kg(89.24,{pc:170,cup:90},"da"),
 "firm tofu":kg(180,{},"estimate",300),
 "fresh basil":kg(1000,{tbsp:3},"estimate",25),
 "fresh ginger":kg(200,{tsp:2},"estimate"),
 "fresh lumpia wrapper":piece(8,{},"estimate",10),
 "fresh parsley":kg(183,{tbsp:4},"produce",25),
 "fresh rosemary":kg(2000,{tsp:1.2},"estimate",15),
 "green beans":kg(89,{cup:125},"mung"),
 "ground walnuts":kg(1100,{tbsp:7},"estimate",100),
 "honeydew melon":kg(180,{cup:190},"estimate"),
 "kalabasa":squash,
 "kamote":kg(100,{},"estimate"),
 "malunggay":kg(180,{cup:45},"estimate"),
 "misua noodles":kg(220,{},"estimate",100),
 "olive oil":liter(700,{},"estimate",250),
 "patola":kg(95,{cup:120},"estimate"),
 "pechay":kg(96.54,{cup:90},"da"),
 "plain agar jelly":kg(200,{cup:230},"estimate"),
 "plain low-fat pasteurized yogurt":yogurt,
 "plain pasteurized yogurt":{...yogurt,purchaseKey:"plain yogurt (regular)"},
 "potato":kg(120,{},"estimate"),
 "rice flour":kg(150,{cup:150},"estimate",500),
 "ripe banana":banana,
 "ripe papaya":kg(82.14,{cup:170},"da"),
 "ripe pear":kg(230,{cup:175,pc:180},"estimate"),
 "roasted barley tea":kg(650,{tbsp:10},"estimate",200),
 "rolled oats":oats,
 "sayote":kg(44,{cup:140},"produce"),
 "shaved ice":kg(12,{cup:140},"estimate"),
 "skinless chicken breast":kg(300,{},"estimate",500),
 "lean ground chicken":kg(320,{},"estimate",500),
 "unsalted chicken broth":liter(95,{},"estimate",1000),
 "sotanghon noodles":kg(220,{},"estimate",250),
 "cooked barley":kg(240,{cup:60},"estimate",500,"barley (dry)"),
 "silken tofu":silken,
 "sitaw":kg(128.16,{cup:125},"da"),
 "steamed kalabasa":{...squash,units:{cup:190}},
 "steamed ube":kg(180,{cup:210},"estimate"),
 "unsalted peanut butter":kg(380,{tbsp:16},"estimate",250),
 "unsalted vegetable broth":liter(60,{},"estimate"),
 "unsweetened calcium-fortified soy milk":liter(245,{},"soy",1000),
 "whole-wheat bread":piece(9,{slice:1},"estimate",12,"whole-wheat bread (slices)"),
 "whole-wheat macaroni":kg(240,{},"estimate",400),
 "whole-wheat pandesal":piece(12,{},"estimate"),
 "whole-wheat pasta":kg(240,{},"estimate",400),
 "whole-wheat penne":kg(240,{},"estimate",400),
 "zucchini":kg(180,{pc:220},"estimate"),
 ...herbRates
};
const PRICE_ALIASES=Object.freeze({eggs:'egg',banana:'ripe banana',papaya:'ripe papaya',pear:'ripe pear',carrots:'carrot',tofu:'firm tofu','sweet potato':'kamote',chayote:'sayote','bok choy':'pechay',water:'drinking water','skinless boneless chicken breast':'skinless chicken breast','salmon fillet':'boneless salmon fillet','tilapia fillet':'boneless tilapia fillet','whole wheat pasta':'whole-wheat pasta'});
const UNIT_ALIASES=Object.freeze({grams:'g',gram:'g',kilogram:'kg',kilograms:'kg',milliliter:'ml',milliliters:'ml',litre:'l',liter:'l',litres:'l',liters:'l',cups:'cup',pieces:'pc',piece:'pc',pcs:'pc',tablespoon:'tbsp',tablespoons:'tbsp',teaspoon:'tsp',teaspoons:'tsp',slices:'slice'});
function reference(item){
 const name=String(item.name||'').trim().toLowerCase(), rawUnit=String(item.unit??'').trim().toLowerCase();
 const canonical=Object.hasOwn(PRICE_ALIASES,name)?PRICE_ALIASES[name]:name;
 if(!Object.hasOwn(CATALOG,canonical))return null;
 const r=CATALOG[canonical],u=Object.hasOwn(UNIT_ALIASES,rawUnit)?UNIT_ALIASES[rawUnit]:rawUnit||'pc';
 const mult=Object.hasOwn(r.units,u)?r.units[u]:Object.hasOwn(r.units,'g')&&u==='kg'?1000:r.base==='ml'&&u==='l'?1000:r.base==='ml'&&u==='tbsp'?15:null;
 return Number.isFinite(mult)&&mult>0?{...r,mult}:null;
}
export function priceIngredient(item,qty=item.qty){const r=reference(item);return r&&Number.isFinite(Number(qty))&&Number(qty)>=0?Number(qty)*r.mult*r.rate:null;}
export function recipePriceBreakdown(recipe){
 const items=(recipe?.ingredients||[]).map(raw=>{const i=Array.isArray(raw)?{qty:raw[0],unit:raw[1],name:raw[2]}:raw;return {...i,cost:priceIngredient(i),source:reference(i)?.source||null};});
 const knownTotal=items.reduce((sum,i)=>sum+(i.cost??0),0),unpriced=items.filter(i=>i.cost===null),complete=items.length>0&&unpriced.length===0;
 return {items,knownTotal,unpriced,complete,total:complete?knownTotal:null};
}
export function priceRecipe(recipe){return recipePriceBreakdown(recipe).total;}
export function newYearBudget(menu,{scope="day",onHand=()=>0,occasion="media-noche"}={}){
 const groups=new Map();
 const items=newYearGroceries(menu,{scope,occasion}).map(i=>{
  const r=reference(i),have=Math.max(0,Number(onHand(i))||0),need=Math.max(0,i.qty-have);
  const cost=priceIngredient(i),remaining=priceIngredient(i,need);
  const unitQty=i.unit==="g"?100:1;
  if(r&&need>0){
   const key=r.purchaseKey||i.name;
   if(!groups.has(key))groups.set(key,{name:key,base:r.base,rate:r.rate,pack:r.pack,quantity:0});
   groups.get(key).quantity+=need*r.mult;
  }
  return {...i,have,need,cost,remaining,source:r?.source,unitQty,unitPrice:priceIngredient(i,unitQty)};
 });
 const purchases=[...groups.values()].map(g=>{const buy=g.pack?Math.ceil(g.quantity/g.pack-1e-10)*g.pack:g.quantity;return {...g,buy,cost:buy*g.rate};});
 const complete=items.every(i=>i.cost!==null);
 const required=complete?items.reduce((v,i)=>v+i.cost,0):null;
 const missing=complete?items.reduce((v,i)=>v+i.remaining,0):null;
 return {items,purchases,complete,required,missing,basket:complete?purchases.reduce((v,i)=>v+i.cost,0):null};
}
export const RESTAURANT_PRICE_REFERENCES={
 "Conti’s · BF Homes":{low:665,high:800,note:"Published ₱665 standard Baked Salmon; upper budget modeled. Custom preparation, room and catering pricing not confirmed.",url:"https://www.contis.ph/collections/allergen-milk/products/contis-baked-salmon"},
 "Kenny Rogers Roasters · SM Southmall":{low:290,high:380,note:"Per-person planning allowance: ₱1,145 four-person group meal (about ₱286 per person); modeled range, not a single plate quote. Group pack rounding and substitutions can alter actual price.",url:"https://pickaroo.com/kenny-roger-roasters/products/kenny-rogers-roasters-sm-southmall/product-detail/211950/1161-roasted-chicken-group-meal"},
 "Cosmic · Molito":{low:380,high:500,note:"2025 published kare-kare ₱320 + rice ₱60; upper budget modeled.",url:"https://www.spot.ph/eatdrink/the-latest-eat-drink/cosmic-molito-alabang-a6850-20250603-dyn"},
 "SaladStop! · Alabang Town Center":{low:380,high:480,note:"ATC delivery listing: regular/premium salad or wrap starting prices; customized bowl price may differ.",url:"https://www.foodpanda.ph/restaurant/q5ou/saladstop-alabang-town-center-atc"},
 "Nonie's · Molito":{low:520,high:700,note:"2024 published tempeh kare-kare ₱520; upper budget modeled, current branch price unconfirmed.",url:"https://awesome.blog/2024/05/nonies-molito.html"},
 "Green Bar · Legazpi Village":{low:530,high:530,note:"Miso Mushroom Bowl listed at ₱530; listing showed sold out. Contact restaurant for alternatives.",url:"https://greenbarmanila.com/products/miso-mushroom-bowl"},
 "The Wholesome Table · BGC":{low:750,high:750,note:"Published BGC salmon listing price; customized preparation and current price unconfirmed.",url:"https://www.foodpanda.ph/restaurant/q2hf/the-wholesome-table-bgc"}
};
export function restaurantEstimate(name,guests){const r=RESTAURANT_PRICE_REFERENCES[name];if(!r)return null;return {...r,groupLow:r.low*guests,groupHigh:r.high*guests,mealLow:(r.low+150)*guests,mealHigh:(r.high+300)*guests};}
