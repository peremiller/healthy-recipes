// Culinary quantities only; no supplement or treatment recommendations.
// Reference package prices are publicly listed Philippine retail prices checked 2026-12-24;
// actual availability, offers and delivery fees vary.
export const HERB_PRICE_DATE = '24 Dec 2026';
export const SODIUM_SOURCE = 'https://www.heart.org/en/healthy-living/healthy-eating/eat-smart/sodium/how-to-reduce-sodium';
const sr = 'https://pickaroo.com/sr/products/sr-gen-trias?child=herbs-spices&group=fresh-vegetables&list=True';
const produce = 'https://www.freshproduce.com.ph/index.php?body=products';
const daily = 'https://www.daily.com.ph/categories/cat/3621-fresh-vegetables.html';
const mc = 'https://www.mccormick.com.ph/104-all-products?p=5';
const mc2 = 'https://www.mccormick.com.ph/2_mccormick?p=2';
export const HERB_GROUPS = [
  {id:'preferred', title:'Start with mild herbs', label:'Preferred mild herb', description:'Flavor without adding salt; use modest culinary amounts and choose what you tolerate.'},
  {id:'conditional', title:'Try only if tolerated', label:'If tolerated', description:'Optional seasonings, not automatic recommendations. Start with a small culinary amount; skip if symptoms worsen.'},
  {id:'limit', title:'Limit or omit', label:'Limit / possible trigger', description:'Pungent ingredients may trigger reflux; salty condiments add sodium. These stay outside the recommended shopping cart.'}
];
// name | tier | product example | reference quantity | unit | PHP | source | culinary note | optional atlas cell | price kind
const rows = [
 ['fresh parsley','preferred','Gourmet Farms Parsley',20,'g',48.50,sr,'Chop finely for fish, vegetables and soups; wash thoroughly.'],
 ['fresh basil','preferred','S&R Basil Leaves (fresh, loose)',50,'g',37.95,sr,'Add chopped leaves to pasta, tofu and fish; avoid acidic sauces.'],
 ['fresh rosemary','preferred','S&R Rosemary',30,'g',149.95,sr,'Use sparingly for fish and roasted vegetables; remove woody stems.'],
 ['thyme','preferred','McCormick Whole Thyme Leaves',14,'g',69.50,'https://pickaroo.com/robinsons-easymart/products/robinsons-easymart-dahlia-avenue-quezon-city/product-detail/300965/1388-mccormick-whole-thyme-leaves','Use fresh or dried; finely chop or remove woody stems.',0],
 ['oregano','preferred','McCormick Ground Oregano',23,'g',115,mc,'Use a small amount of plain oregano, not a salty Italian seasoning blend.',1],
 ['dill','preferred','S&R Fresh Dill (unbranded)',20,'g',45.95,sr,'Finely chop for steamed fish, cucumber and potatoes.',2],
 ['bay leaf','preferred','McCormick Whole Bay Leaves',5,'g',105,mc,'Laurel: simmer a whole leaf for aroma, then remove it before serving.',3],
 ['sage','preferred','McCormick Rubbed Sage Leaves',12,'g',79,mc,'Use a pinch for mild vegetable or poultry dishes; no concentrated extracts.',4],
 ['malunggay','preferred','Fresh Produce PH (unbranded moringa leaves)',100,'g',18,produce,'Use washed, cooked leaves in soups or vegetables; not capsules or extracts.'],
 ['fresh ginger','conditional','Fresh Produce PH (unbranded ginger)',250,'g',70,produce,'A small amount in soup may be tolerated; ginger can cause heartburn in some people. No concentrated shots.'],
 ['turmeric','conditional','McCormick Ground Turmeric',30,'g',89,mc2,'Use a pinch in cooked food if tolerated, not curcumin supplements.',5],
 ['cinnamon','conditional','McCormick Ground Cinnamon',30,'g',82,mc2,'Add a pinch to oatmeal; choose plain cinnamon rather than cinnamon sugar.',6],
 ['coriander','conditional','SM Bonus Coriander Seeds',30,'g',16.75,'https://pickaroo.com/sm-markets/products/sm-markets-supermarket-cubao/product-detail/574271/587-sm-bonus-coriander-seeds','Use a little ground seed, or fresh cilantro if tolerated; avoid spicy spice mixes.',7],
 ['lemongrass','conditional','Fresh Produce PH (unbranded tanglad)',100,'g',25,produce,'Use a bruised stalk to flavor soup; remove the tough stalk before serving.',8],
 ['unsalted mushroom powder','conditional','A-Mark Dried Mushroom (grind at home if label confirms no salt)',20,'g',25.30,'https://www.staluciagrocers.com/store/sta-lucia/brand/a-mark?page=2','Choose only dried edible mushrooms with no added salt; grind and cook into food. Not mushroom seasoning blends. The price is for dried mushrooms, not ready-made powder.',9],
 ['plain nutritional yeast','conditional','Real Food PH Nutritional Yeast Flakes',200,'g',350,'https://www.realfoodph.com/products/nutritional-yeast-real-food','Plain flakes can add savory flavor; check sodium and avoid flavored blends.',10],
 ['sweet paprika','conditional','Jam Paprika (verify sweet / non-hot)',30,'g',31.30,'https://shopmetro.ph/product/jam-paprika-30g/','Only mild, non-hot paprika if tolerated. Omit with active reflux symptoms; never substitute chili or cayenne.',11],
 ['garlic','limit','Daily Supermarket (unbranded fresh garlic)',250,'g',36.25,daily,'A possible trigger, especially raw. Omit if symptomatic; do not use garlic salt.',12],
 ['onion','limit','Daily Supermarket (unbranded white onion)',250,'g',75,daily,'A possible trigger, especially raw. Omit if symptomatic; avoid onion salt.',13],
 ['black pepper','limit','McCormick Ground Black Pepper',35,'g',117,'https://www.mccormick.com.ph/herbs-spices/209-black-pepper-ground-35g.html','Pungent and may trigger symptoms. Prefer mild herbs and omit when reflux is active.',14],
 ['low-sodium soy sauce','limit','Kikkoman 43% Less Salt Soy Sauce',250,'ml',281.50,'https://pickaroo.com/robinsons/products/robinsons-supermarket-eastwood-technoplaza-ii?child=259-condiments-dressings&group=259-pantry-essentials&list=True','Still a high-sodium condiment; measure sparingly if tolerated and compatible with clinician-advised sodium limits. Contains soy; check for wheat.',15],
 ['iodized salt','limit','Fidel Iodized Refined Sea Salt',250,'g',11.75,'https://pickaroo.com/robinsons/products/robinsons-supermarket-circle-c-congressional/product-detail/148248/fidel-iodized-salt-refined-sea-salt-2','Choose iodized salt when salt is needed, but use sparingly and follow clinician-advised sodium limits.',16]
];
export const HERB_SEASONINGS = rows.map(([name,tier,brand,qty,unit,price,source,note,cell])=>({name,tier,brand,qty,unit,price,source,note,cell}));
const key = name => String(name||'').trim().toLowerCase();
const byName = new Map(HERB_SEASONINGS.map(row=>[row.name,row]));
const aliases = {'parsley':'fresh parsley','basil':'fresh basil','rosemary':'fresh rosemary','fresh thyme':'thyme','dried thyme':'thyme','fresh oregano':'oregano','dried oregano':'oregano','fresh dill':'dill','bay leaves':'bay leaf','laurel':'bay leaf','sage leaves':'sage','moringa leaves':'malunggay','ginger':'fresh ginger','ground turmeric':'turmeric','ground cinnamon':'cinnamon','coriander seeds':'coriander','tanglad':'lemongrass','nutritional yeast':'plain nutritional yeast','mild sweet paprika':'sweet paprika','fresh garlic':'garlic','fresh onion':'onion','ground black pepper':'black pepper','less salt soy sauce':'low-sodium soy sauce','reduced-sodium soy sauce':'low-sodium soy sauce'};
export const herbSeasoning = name => byName.get(aliases[key(name)] || key(name)) || null;
export const herbGroup = tier => HERB_GROUPS.find(g=>g.id===tier);
export const isOptionalHerb = name => Boolean(herbSeasoning(name) && herbSeasoning(name).tier!=='preferred');
