const PLACES_TEXT_SEARCH_URL = "https://places.googleapis.com/v1/places:searchText";
const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.primaryTypeDisplayName",
  "places.googleMapsUri",
  "places.location",
].join(",");

const SOFTWARE_CATEGORY = /\b(software|tech|technology|it company|it companies|startup|startups|saas)\b/i;
const PLACE_DETAILS_FIELDS = [
  "id", "displayName", "rating", "userRatingCount", "googleMapsUri",
  "reviews.rating", "reviews.text", "reviews.relativePublishTimeDescription",
  "reviews.authorAttribution", "reviews.googleMapsUri", "reviews.flagContentUri",
  "reviewSummary.text", "reviewSummary.disclosureText",
  "reviewSummary.flagContentUri", "reviewSummary.reviewsUri",
].join(",");

export async function getGooglePlaceReviews(placeId) {
  const apiKey = process.env.PLACES_API_KEY || process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) {
    const error = new Error("Add PLACES_API_KEY to backend/.env and restart the backend.");
    error.status = 500;
    throw error;
  }
  const cleanId = String(placeId || "").replace(/^places\//, "").trim();
  const response = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(cleanId)}`, {
    headers: { "X-Goog-Api-Key": apiKey, "X-Goog-FieldMask": PLACE_DETAILS_FIELDS },
    signal: AbortSignal.timeout(15000),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(response.status === 403
      ? "Google Places could not return reviews. Check Places API access, billing, and the backend API key."
      : `Google Places review lookup failed (HTTP ${response.status})${payload.error?.message ? `: ${payload.error.message}` : "."}`);
    error.status = response.status === 429 ? 429 : 502;
    throw error;
  }
  return payload;
}

function haversineMeters(a, b) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const dLat = radians(b.latitude - a.latitude);
  const dLon = radians(b.longitude - a.longitude);
  const lat1 = radians(a.latitude);
  const lat2 = radians(b.latitude);
  const value = Math.sin(dLat / 2) ** 2
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
}

function searchQueries(category) {
  const clean = String(category || "").trim();
  if (/^software companies?$/i.test(clean)) {
    return ["software companies", "software development companies", "IT companies"];
  }
  if (SOFTWARE_CATEGORY.test(clean)) {
    return [clean, `software companies ${clean}`];
  }
  return [clean];
}

async function textSearch({ query, center, radiusMeters, apiKey }) {
  const response = await fetch(PLACES_TEXT_SEARCH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": FIELD_MASK,
    },
    body: JSON.stringify({
      textQuery: query,
      maxResultCount: 20,
      locationBias: {
        circle: {
          center: { latitude: center.latitude, longitude: center.longitude },
          radius: Math.min(Number(radiusMeters), 50000),
        },
      },
    }),
    signal: AbortSignal.timeout(15000),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const apiMessage = payload.error?.message;
    const error = new Error(
      response.status === 403
        ? "Google Places rejected the request. Confirm Places API (New) is enabled, billing is active, and PLACES_API_KEY is valid."
        : `Google Places search failed (HTTP ${response.status})${apiMessage ? `: ${apiMessage}` : "."}`
    );
    error.status = response.status === 429 ? 429 : 502;
    throw error;
  }
  return Array.isArray(payload.places) ? payload.places : [];
}

export async function searchGooglePlaces({ category, latitude, longitude, radiusMeters }) {
  const apiKey = process.env.PLACES_API_KEY || process.env.GOOGLE_PLACES_API_KEY;
  if (!apiKey) {
    const error = new Error("Add PLACES_API_KEY to backend/.env and restart the backend.");
    error.status = 500;
    throw error;
  }

  const center = { latitude: Number(latitude), longitude: Number(longitude) };
  const radius = Number(radiusMeters);
  if (!Number.isFinite(center.latitude) || !Number.isFinite(center.longitude) || !Number.isFinite(radius)) {
    throw new Error("The search location or radius is invalid.");
  }

  const queries = searchQueries(category);
  const queryResponses = [];
  for (const query of queries) {
    const places = await textSearch({ query, center, radiusMeters: radius, apiKey });
    queryResponses.push(places);
    if (places.length > 0) break;
  }
  const seen = new Set();
  const results = queryResponses.flat().flatMap((place) => {
    const name = String(place.displayName?.text || "").trim();
    const placeId = String(place.id || "").trim();
    const lat = Number(place.location?.latitude);
    const lon = Number(place.location?.longitude);
    if (!name || !placeId || !Number.isFinite(lat) || !Number.isFinite(lon) || seen.has(placeId)) return [];
    seen.add(placeId);

    // Places uses a circular location bias; keep only matches within the requested radius.
    if (haversineMeters(center, { latitude: lat, longitude: lon }) > radius) return [];

    return [{
      placeId,
      name,
      address: place.formattedAddress || "Address not listed",
      latitude: lat,
      longitude: lon,
      category: place.primaryTypeDisplayName?.text || category,
      source: "Google Places",
      sourceUrl: place.googleMapsUri || `https://www.google.com/maps/search/?api=1&query_place_id=${encodeURIComponent(placeId)}`,
    }];
  });

  return {
    results,
    returnedCount: results.length,
    provider: "Google Places API (New)",
    attribution: "Google Maps",
    attributionUrl: "https://maps.google.com/",
    note: results.length
      ? "Google Places matches near your selected area. Coverage and search ranking vary, so this is not a complete directory of local companies or startups."
      : "Google Places returned no matches for this category and area. Try a nearby city, a larger radius, or a broader term such as software companies or IT companies.",
  };
}
