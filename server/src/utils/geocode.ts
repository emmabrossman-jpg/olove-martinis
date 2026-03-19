interface GeoResult {
  latitude: number;
  longitude: number;
}

export async function geocodeAddress(address: string): Promise<GeoResult | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?${new URLSearchParams({
      q: address,
      format: 'json',
      limit: '1',
    })}`;

    const res = await fetch(url, {
      headers: { 'User-Agent': 'OloveMartinis/1.0' },
    });

    if (!res.ok) return null;

    const data: any = await res.json();
    if (!data.length) return null;

    return {
      latitude: parseFloat(data[0].lat),
      longitude: parseFloat(data[0].lon),
    };
  } catch (err) {
    console.error('Geocoding failed for:', address, err);
    return null;
  }
}
