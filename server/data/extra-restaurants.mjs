// Source-linked branch leads, checked 2026-12-24. Coordinates are public mall
// area estimates, not storefront pins. A missing schedule is not "open now".
const manam="https://momentgroup.ph/brands/show/manam";
const salad="https://saladstop.ph/locations/";
const heybo="https://heybo.ph/locations/";
const mesa="https://mesarestaurant.ph/our-stores/";
const mesaHours="https://foodeeglobal.ph/brands/view/2";
const mesaMenu="https://mesarestaurant.ph/menu_categories/vegetables/";
const wholesome="https://thewholesometable.com/bgc-branch/";
const kenny="https://inqshop.giftaway.ph/card/kennyrogers";
const mary="https://www.foodpanda.ph/chain/cx2rb/cafe-mary-grace";
const max="https://www.openrice.com/en/manila/r-maxs-restaurant-almanza-dos-filipino-r238388";
const points={
 south:[14.43331,121.0121,"SM Southmall, Las Piñas, Philippines"],
 atc:[14.4231,121.0302,"Alabang Town Center, Muntinlupa, Philippines"],
 festival:[14.41528,121.0422,"Festival Mall, Muntinlupa, Philippines"],
 bgc:[14.5509,121.0512,"Bonifacio High Street, Taguig, Philippines"],
 central:[14.5509,121.0512,"Central Square, BGC, Taguig, Philippines"],
 venice:[14.5343064,121.0505976,"Venice Grand Canal Mall, McKinley Hill, Taguig, Philippines"],
 evia:[14.37602,121.01150,"Evia Lifestyle Center, Las Piñas, Philippines"],
 uptown:[14.5568,121.0535,"Uptown Mall, Taguig, Philippines"],
 aura:[14.5467,121.0548,"SM Aura Premier, Taguig, Philippines"],
 ermita:[14.57745,120.98376,"Robinsons Place Manila, Ermita, Philippines"]
};
function branch(id,brand,area,sourceUrl,cuisine,hours=null,menuUrl=sourceUrl,menuNote=""){
 const [lat,lng,address]=points[area];
 return {id:"extra-"+id,brand,name:brand+" · "+address.split(",")[0],lat,lng,address,hours,
  cuisine,amenity:"restaurant",sourceUrl,menuUrl,sourceCheckedAt:"2026-12-24",
  coordinateQuality:"Approximate public mall location",menuNote};
}
export const EXTRA_RESTAURANTS=[
 branch("manam-south","Manam","south",manam,"filipino",null,"https://manam.momentfood.com/","Ask for a mild, non-fried dish without sour broth, chili or heavy sauce."),
 branch("manam-bgc","Manam","bgc",manam,"filipino"),
 branch("manam-uptown","Manam","uptown",manam,"filipino"),
 branch("manam-aura","Manam","aura",manam,"filipino"),
 branch("manam-festival","Manam","festival",manam,"filipino"),
 branch("manam-ermita","Manam","ermita",manam,"filipino"),
 branch("salad-atc","SaladStop!","atc",salad,"salad;vegetarian","Mo-Su 09:00-21:00","https://saladstop.ph/faq/","Kokoro salmon quinoa bowl and Samyo Sunrise chicken/tofu bowl are listed; ask about cooked ingredients, marinades and dressing on the side."),
 branch("salad-bgc","SaladStop!","central",salad,"salad;vegetarian","Mo-Fr 10:00-21:00; Sa-Su 10:00-22:00","https://saladstop.ph/faq/","Create-your-own bowl: avoid personal triggers and ask about dressing and marinades."),
 branch("salad-uptown","SaladStop!","uptown",salad,"salad;vegetarian","Su-Th 10:00-22:00; Fr-Sa 10:00-23:00","https://saladstop.ph/faq/","Ask about the Kokoro salmon quinoa bowl, cooked vegetables and dressing separately."),
 branch("heybo-central","Heybo","central",heybo,"grain_bowl;salad;international","Mo-Su 09:00-22:00","https://heybo.ph/build-your-bo/","Build Your Bo: ask about quinoa, baked salmon, chicken, squash and cooked vegetable sides; sauces can differ."),
 branch("mesa-south","MESA","south",mesa,"filipino",null,mesaMenu,"Classic tortang talong and mixed vegetables are listed; ask about oil, seasoning and sauces."),
 branch("mesa-evia","MESA","evia",mesaHours,"filipino","Mo-Su 10:00-21:00",mesaMenu,"Classic tortang talong and mixed vegetables; check availability and preparation."),
 branch("mesa-festival","MESA","festival",mesaHours,"filipino","Mo-Su 10:00-21:00",mesaMenu,"Ask about classic tortang talong and mixed vegetables."),
 branch("mesa-venice","MESA","venice",mesa,"filipino",null,mesaMenu,"Ask about classic tortang talong and mixed vegetables."),
 // Merchant's location pages disagree on hours, so leave status unknown.
 branch("wholesome-bgc","The Wholesome Table","bgc",wholesome,"international;healthy",null,"https://thewholesometable.com/menu/","Ask for plain baked or grilled protein, light sauce and cooked vegetables."),
 branch("kenny-south","Kenny Rogers Roasters","south",kenny,"chicken;roast",null,kenny,"Roasted chicken is listed; ask for skin removed, plain rice and vegetables, no gravy."),
 branch("kenny-ermita","Kenny Rogers Roasters","ermita",kenny,"chicken;roast",null,kenny),
 branch("mary-south","Cafe Mary Grace","south",mary,"cafe;pasta;salad",null,"https://www.foodpanda.ph/restaurant/aqjl/cafe-mary-grace-southmall","Many items contain dairy, tomato or citrus. Ask about ingredients and modifications."),
 branch("max-south","Max’s Restaurant","south",max,"filipino",null,max,"Fried chicken and many sauces may trigger reflux; ask about plain steamed or grilled alternatives.")
];
