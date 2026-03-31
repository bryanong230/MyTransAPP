// lib/services/busRouteService.ts
import { API_CONFIG } from '../api/config';

const BASE_URL = 'https://datamall2.mytransport.sg/ltaodataservice';
const HEADERS = {
  'AccountKey': API_CONFIG.LTA_API_KEY,
  accept: 'application/json',
};

export const BusRouteService = {
  async getBusRoutes(serviceNo: string) {
    try {
      const response = await fetch(`${BASE_URL}/BusRoutes?$filter=ServiceNo eq '${serviceNo}'`, {
        headers: HEADERS,
      });

      if (!response.ok) {
        throw new Error('Failed to fetch bus route');
      }

      const data = await response.json();
      return data.value; // returns array of bus stops in order
    } catch (error) {
      console.error('Error fetching bus routes:', error);
      return [];
    }
  },
};

