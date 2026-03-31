import type { LatLng } from 'react-native-maps';

export interface Location {
  latitude: number;
  longitude: number;
  name?: string;
  address?: string;
}

export interface RouteSearchParams {
  origin: Location;
  destination: Location;
  mode?: 'bus' | 'mrt' | 'both';
  priority?: 'time' | 'cost';
}

export interface RouteStep {
  type: 'walk' | 'bus' | 'mrt';
  duration: number; // in minutes
  distance: number; // in kilometers
  fare?: number;
  instructions: string;
  path: LatLng[]; // Array of coordinates for this step
  color: string; // Color for the route segment
}

export interface Route {
  id: string;
  totalDuration: number; // in minutes
  totalDistance: number; // in kilometers
  totalFare: number;
  steps: RouteStep[];
}