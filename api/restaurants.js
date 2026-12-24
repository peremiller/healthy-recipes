import { validateRestaurantLocation, searchOpenRestaurants } from "../server/restaurants.mjs";
import { searchGoogleOpenRestaurants } from "../server/google-restaurants.mjs";
import { searchOfficialRestaurants } from "../server/official-dining.mjs";

export async function searchConfiguredProvider(input, {
  apiKey = process.env.GOOGLE_PLACES_API_KEY || process.env.GOOGLE_MAPS_API_KEY,
  google = searchGoogleOpenRestaurants, official = searchOfficialRestaurants, osm = searchOpenRestaurants
} = {}) {
  if (input.wider === true) {
    try { const result = await osm(input,{timeoutMs:7000}); if (result.places.length || result.nearbyPlaces?.length) return {...result,liveDiscoveryAvailable:true}; } catch { /* use saved directory if public provider unavailable */ }
  }
  if (apiKey) {
    try {
      const live = await google(input, { apiKey });
      if (live.places.length) return { ...live, liveDiscoveryAvailable: true };
      const fallback = await official(input);
      return fallback.places.length || fallback.nearbyPlaces.length ? { ...fallback, liveDiscoveryAvailable: true } : { ...live, liveDiscoveryAvailable: true };
    } catch { /* Official directory remains usable during provider outages. */ }
  }
  return { ...await official(input), liveDiscoveryAvailable: false };
}

const json = (body, status = 200, extra = {}) => Response.json(body, {
  status, headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff", ...extra }
});

export async function handleRestaurantRequest(request, { search = searchConfiguredProvider } = {}) {
  if (request.method !== "POST") return json({ error: "Use POST to search nearby restaurants." }, 405, { Allow: "POST" });
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return json({ error: "Use the restaurant search from this site." }, 403);
  if (!request.headers.get("content-type")?.includes("application/json")) return json({ error: "Send a JSON location." }, 415);
  if (Number(request.headers.get("content-length")) > 1024) return json({ error: "Location request is too large." }, 413);
  let input;
  try {
    const text = await request.text();
    if (text.length > 1024) return json({ error: "Location request is too large." }, 413);
    const raw = JSON.parse(text);
    input = validateRestaurantLocation(raw);
    if (raw.wider === true) input.wider = true;
  } catch { return json({ error: "Provide a valid current location and search radius." }, 400); }
  try { return json(await search(input)); }
  catch {
    // Never log precise coordinates or return stale restaurants as open.
    console.error("Nearby restaurant provider unavailable");
    return json({ error: "Restaurant listings are temporarily unavailable. You can still search Maps for this meal." }, 503);
  }
}

export default { fetch: handleRestaurantRequest };
