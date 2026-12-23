export const LOCATION_TARGET_ACCURACY_METERS = 25;
export const LOCATION_MAX_USABLE_ACCURACY_METERS = 250;
export const LOCATION_MAX_AGE_MS = 120000;
export const EMPTY_LOCATION = Object.freeze({lat:null,lng:null,label:'Location not confirmed',source:'none',accuracy:null,timestamp:null});
export const STORE_AREAS = [
 {id:'southmall',label:'Las Piñas · SM Southmall',lat:14.4333,lng:121.0106},
 {id:'robinsons-lp',label:'Las Piñas · Robinsons',lat:14.44361,lng:120.99861},
 {id:'bgc',label:'Taguig · Uptown BGC',lat:14.5568,lng:121.0535},
 {id:'mckinley',label:'Taguig · Venice Grand Canal',lat:14.5349,lng:121.0501}
];
export function validPosition(position, now=Date.now()) {
 const c=position?.coords;
 return !!c && Number.isFinite(c.latitude) && Math.abs(c.latitude)<=90 && Number.isFinite(c.longitude) && Math.abs(c.longitude)<=180 && Number.isFinite(c.accuracy) && c.accuracy>=0 && Number.isFinite(position.timestamp) && position.timestamp<=now+5000 && now-position.timestamp<=LOCATION_MAX_AGE_MS;
}
export function locationFromPosition(position, now=Date.now()) {
 if (!validPosition(position,now) || position.coords.accuracy>LOCATION_MAX_USABLE_ACCURACY_METERS) return null;
 return {lat:position.coords.latitude,lng:position.coords.longitude,source:'browser',label:'Device location',accuracy:position.coords.accuracy,timestamp:position.timestamp};
}
export function locationIsUsable(location, now=Date.now()) {
 if (!location || !Number.isFinite(location.lat) || Math.abs(location.lat)>90 || !Number.isFinite(location.lng) || Math.abs(location.lng)>180) return false;
 if (location.source==='area') return true;
 return location.source==='browser' && Number.isFinite(location.accuracy) && location.accuracy>=0 && location.accuracy<=LOCATION_MAX_USABLE_ACCURACY_METERS && Number.isFinite(location.timestamp) && location.timestamp<=now+5000 && now-location.timestamp<=LOCATION_MAX_AGE_MS;
}
