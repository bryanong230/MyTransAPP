import { ENDPOINTS } from '../api/config';
import type { Route, RouteSearchParams, RouteStep } from '../types/route';
import { calculateFare, isPeakHour } from '../utils/fareCalculator';
import polyline from '@mapbox/polyline';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { oneMapAuth } from './oneMapAuthService';

export class RouteService {
  private static baseUrl = 'https://www.onemap.gov.sg/api/public/routingsvc/route';

  static async searchRoutes(params: RouteSearchParams): Promise<Route[]> {
    console.log('SearchRoutes called with params:', {
      origin: `${params.origin.latitude},${params.origin.longitude}`,
      destination: `${params.destination.latitude},${params.destination.longitude}`,
      priority: params.priority
    });

    const originValid = this.isValidSingaporeCoordinate(params.origin.latitude, params.origin.longitude);
    const destValid = this.isValidSingaporeCoordinate(params.destination.latitude, params.destination.longitude);

    if (!originValid || !destValid) {
      const invalidPoint = !originValid ? 'Origin' : 'Destination';
      throw new Error(`${invalidPoint} coordinates (${!originValid ? params.origin.latitude + ',' + params.origin.longitude : params.destination.latitude + ',' + params.destination.longitude}) are outside Singapore bounds. Please select a location within Singapore.`);
    }

    try {
      // Get a valid token
      const token = await oneMapAuth.getToken();

      const date = new Date();
      const formattedDate = `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}-${date.getFullYear()}`;
      const formattedTime = `${String(date.getHours()).padStart(2, '0')}%3A${String(date.getMinutes()).padStart(2, '0')}%3A00`;

      const url = `${this.baseUrl}?start=${params.origin.latitude}%2C${params.origin.longitude}&end=${params.destination.latitude}%2C${params.destination.longitude}&routeType=pt&date=${formattedDate}&time=${formattedTime}&mode=TRANSIT&maxWalkDistance=1000&numItineraries=3`;

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      console.log('OneMap API Response Status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error Response:', errorText);
        throw new Error(`API Error: ${response.status} - ${response.statusText}`);
      }

      const data = await response.json();

      if (!data || !data.plan) {
        throw new Error('Invalid response format from OneMap API');
      }

      const routes = await this.parseRouteResponse(data, params);

      if (params.priority === 'time') {
        routes.sort((a, b) => a.totalDuration - b.totalDuration);
      } else if (params.priority === 'cost') {
        routes.sort((a, b) => a.totalFare - b.totalFare);
      }

      return routes;
    } catch (error) {
      console.error('Route service error:', error);
      throw error;
    }
  }

  private static async parseRouteResponse(data: any, params: RouteSearchParams): Promise<Route[]> {
    console.log('Parsing route response:', {
      hasData: !!data,
      hasPlan: !!data?.plan,
      numItineraries: data?.plan?.itineraries?.length || 0
    });

    if (!data.plan || !data.plan.itineraries) {
      console.warn('Invalid route data structure:', data);
      return [];
    }

    const isPeakTime = isPeakHour();
    
    // Get the stored commuter group
    const storedGroup = await AsyncStorage.getItem('@commuter_group') || 'Adult';

    return data.plan.itineraries.map((itinerary: any, index: number) => {
      try {
        console.log(`Processing itinerary ${index}:`, {
          numLegs: itinerary.legs?.length || 0
        });

        let totalFare = 0;

        const steps: RouteStep[] = itinerary.legs.map((leg: any) => {
          console.log(`Processing leg:`, {
            mode: leg.mode,
            hasGeometry: !!leg.legGeometry?.points,
            geometryLength: leg.legGeometry?.points?.length || 0
          });

          let type: 'walk' | 'bus' | 'mrt' = 'walk';
          let instructions = '';
          let fare = 0;

          if (leg.mode === 'WALK') {
            instructions = `Walk to ${leg.to.name || 'destination'}`;
          } else if (leg.mode === 'BUS') {
            type = 'bus';
            instructions = `Take bus ${leg.route} to ${leg.to.name || 'next stop'}`;
            fare = calculateFare(leg.distance / 1000, 'bus', storedGroup);
          } else if (leg.mode === 'SUBWAY') {
            type = 'mrt';
            instructions = `Take ${leg.route} to ${leg.to.name || 'next station'}`;
            fare = calculateFare(leg.distance / 1000, 'mrt', storedGroup, isPeakTime);
          }

          totalFare += fare;

          const encodedPoints = leg.legGeometry?.points;
          console.log(`[RouteService] Input to decodePolyline for leg mode ${leg.mode}:`, encodedPoints);
          
          const path = encodedPoints ? 
            this.decodePolyline(encodedPoints) : 
            [];

          console.log('[RouteService] Decoded path (INFO):', {
            numPoints: path.length,
            firstPoint: path[0],
            lastPoint: path[path.length - 1]
          });
          
          const color = this.getStepColor(leg.mode);

          return {
            type,
            duration: Math.round(leg.duration / 60),
            distance: leg.distance / 1000,
            fare,
            instructions,
            path,
            color,
          };
        });

        return {
          id: `route-${index}`,
          totalDuration: Math.round(itinerary.duration / 60),
          totalDistance: itinerary.walkDistance / 1000,
          totalFare,
          steps,
        };
      } catch (error) {
        console.error('Error parsing itinerary:', error);
        return null;
      }
    }).filter(Boolean) as Route[];
  }

  private static decodePolyline(encoded: string): { latitude: number; longitude: number }[] {
    try {
      const decoded = polyline.decode(encoded);
      const points = decoded.map((coord: number[]) => ({
        latitude: coord[0],
        longitude: coord[1],
      }));
      
      // Validate coordinates are within Singapore bounds
      const validCoordinates = points.filter(coord =>
        coord.latitude >= 1.1304753 && coord.latitude <= 1.4504753 &&
        coord.longitude >= 103.6920359 && coord.longitude <= 104.0120359
      );

      if (validCoordinates.length < 2) {
        console.warn('Invalid polyline: Not enough valid coordinates for Singapore');
        return [];
      }

      return validCoordinates;
    } catch (error) {
      console.error('Error decoding polyline:', error);
      return [];
    }
  }

  private static isValidSingaporeCoordinate(lat: number, lng: number): boolean {
    // More precise Singapore bounds
    const SINGAPORE_BOUNDS = {
      minLat: 1.1304753,
      maxLat: 1.4504753,
      minLng: 103.6920359,
      maxLng: 104.0120359
    };
    
    return lat >= SINGAPORE_BOUNDS.minLat && 
           lat <= SINGAPORE_BOUNDS.maxLat && 
           lng >= SINGAPORE_BOUNDS.minLng && 
           lng <= SINGAPORE_BOUNDS.maxLng;
  }

  private static getStepColor(mode: string): string {
    switch (mode) {
      case 'WALK':
        return '#4B5563';
      case 'BUS':
        return '#007AFF';
      case 'SUBWAY':
        return '#10B981';
      default:
        return '#6B7280';
    }
  }
}