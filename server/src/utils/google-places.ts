import dotenv from 'dotenv';
dotenv.config();

const API_KEY = process.env.GOOGLE_PLACES_API_KEY;

interface PlaceResult {
  name: string;
  address: string;
  neighborhood: string | null;
  latitude: number;
  longitude: number;
}

interface PlaceDetails {
  editorialSummary: string | null;
  hours: string | null;
}

/**
 * Search for a place by text query (e.g. "Bernie's Greenpoint Brooklyn")
 * using the Google Places API (New) Text Search endpoint.
 */
export async function searchPlace(query: string): Promise<PlaceResult | null> {
  if (!API_KEY) {
    console.error('GOOGLE_PLACES_API_KEY not set');
    return null;
  }

  try {
    const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': API_KEY,
        'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.location,places.addressComponents',
      },
      body: JSON.stringify({
        textQuery: query,
        locationBias: {
          circle: {
            center: { latitude: 40.7128, longitude: -74.006 },
            radius: 30000,
          },
        },
      }),
    });

    if (!res.ok) {
      console.error('Google Places error:', res.status, await res.text());
      return null;
    }

    const data: any = await res.json();
    if (!data.places || data.places.length === 0) return null;

    const place = data.places[0];

    // Extract neighborhood from address components
    const neighborhood = extractNeighborhood(place.addressComponents);

    return {
      name: place.displayName?.text || query,
      address: place.formattedAddress || '',
      neighborhood,
      latitude: place.location?.latitude,
      longitude: place.location?.longitude,
    };
  } catch (err) {
    console.error('Google Places search failed for:', query, err);
    return null;
  }
}

/**
 * Get editorial summary for a place by searching for it.
 */
export async function getPlaceSummary(query: string): Promise<PlaceDetails | null> {
  if (!API_KEY) return null;

  try {
    const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': API_KEY,
        'X-Goog-FieldMask': 'places.editorialSummary,places.currentOpeningHours',
      },
      body: JSON.stringify({
        textQuery: query,
        locationBias: {
          circle: {
            center: { latitude: 40.7128, longitude: -74.006 },
            radius: 30000,
          },
        },
      }),
    });

    if (!res.ok) return null;
    const data: any = await res.json();
    if (!data.places || data.places.length === 0) return null;

    const place = data.places[0];
    const weekdayDescriptions = place.currentOpeningHours?.weekdayDescriptions;
    const hours = weekdayDescriptions ? weekdayDescriptions.join('\n') : null;

    return {
      editorialSummary: place.editorialSummary?.text || null,
      hours,
    };
  } catch {
    return null;
  }
}

function extractNeighborhood(components: any[] | undefined): string | null {
  if (!components) return null;

  // Try neighborhood first, then sublocality
  for (const type of ['neighborhood', 'sublocality_level_1', 'sublocality']) {
    const match = components.find((c: any) => c.types?.includes(type));
    if (match) return match.longText || match.shortText;
  }

  return null;
}
