import { ENDPOINTS } from '../api/config';
import type { Route, RouteSearchParams, RouteStep } from '../types/route';
import { calculateFare, isPeakHour } from '../utils/fareCalculator';
import AsyncStorage from '@react-native-async-storage/async-storage';

export class RouteService {
  private static baseUrl = 'https://www.onemap.gov.sg/api/public/routingsvc/route';
  private static token = process.env.EXPO_PUBLIC_ONEMAP_TOKEN;

  static async searchRoutes(params: RouteSearchParams): Promise<Route[]> {
    try {
      if (!this.token) {
        throw new Error('OneMap API token is missing');
      }

      const date = new Date();
      const formattedDate = `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}-${date.getFullYear()}`;
      const formattedTime = `${String(date.getHours()).padStart(2, '0')}%3A${String(date.getMinutes()).padStart(2, '0')}%3A00`;

      const url = `${this.baseUrl}?start=${params.origin.latitude}%2C${params.origin.longitude}&end=${params.destination.latitude}%2C${params.destination.longitude}&routeType=pt&date=${formattedDate}&time=${formattedTime}&mode=TRANSIT&maxWalkDistance=1000&numItineraries=3`;

      const response = await fetch(url, {
        headers: {
          'Authorization': this.token,
        },
      });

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
    if (!data.plan || !data.plan.itineraries) {
      console.warn('Invalid route data structure:', data);
      return [];
    }

    const isPeakTime = isPeakHour();
    
    // Get the stored commuter group
    const storedGroup = await AsyncStorage.getItem('@commuter_group') || 'Adult';

    return data.plan.itineraries.map((itinerary: any, index: number) => {
      try {
        let totalFare = 0;

        const steps: RouteStep[] = itinerary.legs.map((leg: any) => {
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

          const path = leg.legGeometry?.points ? 
            this.decodePolyline(leg.legGeometry.points) : 
            [];
          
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
    const points: { latitude: number; longitude: number }[] = [];
    let index = 0;
    const len = encoded.length;
    let lat = 0;
    let lng = 0;

    while (index < len) {
      let shift = 0;
      let result = 0;

      do {
        let b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (result & 0x20);

      const dlat = ((result & 1) ? ~(result >> 1) : (result >> 1));
      lat += dlat;

      shift = 0;
      result = 0;

      do {
        let b = encoded.charCodeAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (result & 0x20);

      const dlng = ((result & 1) ? ~(result >> 1) : (result >> 1));
      lng += dlng;

      points.push({
        latitude: lat * 1e-5,
        longitude: lng * 1e-5,
      });
    }

    return points;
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