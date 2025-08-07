// Real geocoding service using Google Maps API
export const getZipcodeFromCoordinates = async (lat: number, lng: number): Promise<string | null> => {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  
  if (!apiKey) {
    console.warn('Google Maps API key not configured');
    return null;
  }

  try {
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`
    );
    
    const data = await response.json();
    
    if (data.status === 'OK' && data.results.length > 0) {
      // Find postal code from address components
      for (const result of data.results) {
        for (const component of result.address_components) {
          if (component.types.includes('postal_code')) {
            return component.long_name;
          }
        }
      }
    }
    
    return null;
  } catch (error) {
    console.error('Error geocoding coordinates:', error);
    return null;
  }
};

export const getCoordinatesFromZipcode = async (zipcode: string): Promise<{ lat: number; lng: number } | null> => {
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  
  if (!apiKey) {
    console.warn('Google Maps API key not configured');
    return null;
  }

  try {
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?address=${zipcode}&key=${apiKey}`
    );
    
    const data = await response.json();
    
    if (data.status === 'OK' && data.results.length > 0) {
      const location = data.results[0].geometry.location;
      return {
        lat: location.lat,
        lng: location.lng
      };
    }
    
    return null;
  } catch (error) {
    console.error('Error geocoding zipcode:', error);
    return null;
  }
};

// Fallback coordinates for major US cities when API is not available
export const getFallbackCoordinates = (zipcode: string): { lat: number; lng: number } => {
  const zipNum = parseInt(zipcode);
  
  // NYC area (100xx)
  if (zipcode.startsWith('100')) {
    return { lat: 40.7128 + (zipNum % 100) * 0.001, lng: -74.0060 + (zipNum % 100) * 0.001 };
  }
  // LA area (902xx)
  else if (zipcode.startsWith('902')) {
    return { lat: 34.0522 + (zipNum % 100) * 0.001, lng: -118.2437 + (zipNum % 100) * 0.001 };
  }
  // Chicago area (606xx)
  else if (zipcode.startsWith('606')) {
    return { lat: 41.8781 + (zipNum % 100) * 0.001, lng: -87.6298 + (zipNum % 100) * 0.001 };
  }
  // Miami area (331xx)
  else if (zipcode.startsWith('331')) {
    return { lat: 25.7617 + (zipNum % 100) * 0.001, lng: -80.1918 + (zipNum % 100) * 0.001 };
  }
  // Default to NYC
  return { lat: 40.7128, lng: -74.0060 };
};