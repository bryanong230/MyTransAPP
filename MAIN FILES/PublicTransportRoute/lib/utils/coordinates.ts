// Define Singapore's geographical boundaries
const SINGAPORE_BOUNDS = {
  minLat: 1.1304753,
  maxLat: 1.4504753,
  minLng: 103.6920359,
  maxLng: 104.0120359
};

function clamp(num: number, min: number, max: number): number {
  return Math.min(Math.max(num, min), max);
}

export function adjustToSingaporeBounds(latitude: number, longitude: number): { latitude: number; longitude: number } {
  // Log the adjustment process
  console.log('Adjusting coordinates:', {
    original: { latitude, longitude },
    bounds: SINGAPORE_BOUNDS
  });

  const adjusted = {
    latitude: clamp(latitude, SINGAPORE_BOUNDS.minLat, SINGAPORE_BOUNDS.maxLat),
    longitude: clamp(longitude, SINGAPORE_BOUNDS.minLng, SINGAPORE_BOUNDS.maxLng),
  };

  // Log the result
  console.log('Adjusted coordinates:', adjusted);

  return adjusted;
  return {
    latitude: clamp(latitude, SINGAPORE_BOUNDS.minLat, SINGAPORE_BOUNDS.maxLat),
    longitude: clamp(longitude, SINGAPORE_BOUNDS.minLng, SINGAPORE_BOUNDS.maxLng),
  };
}

export function isWithinSingaporeBounds(latitude: number, longitude: number): boolean {
  return (
    latitude >= SINGAPORE_BOUNDS.minLat &&
    latitude <= SINGAPORE_BOUNDS.maxLat &&
    longitude >= SINGAPORE_BOUNDS.minLng &&
    longitude <= SINGAPORE_BOUNDS.maxLng
  );
}