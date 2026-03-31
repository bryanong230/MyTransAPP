import { API_CONFIG, ENDPOINTS } from '../api/config';

interface BusArrival {
  ServiceNo: string;
  NextBus: {
    EstimatedArrival: string;
    Load: string;
  };
  NextBus2: {
    EstimatedArrival: string;
    Load: string;
  };
  NextBus3: {
    EstimatedArrival: string;
    Load: string;
  };
}

interface BusStop {
  BusStopCode: string;
  Description: string;
  Latitude: number;
  Longitude: number;
}

export class RealtimeService {
  private static headers = {
    'AccountKey': API_CONFIG.LTA_API_KEY,
    'accept': 'application/json',
  };

  static async getBusArrivals(busStopCode: string): Promise<BusArrival[]> {
    try {
      const response = await fetch(
        `${ENDPOINTS.LTA_BASE_URL}/BusArrivalv2?BusStopCode=${busStopCode}`,
        { headers: this.headers }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch bus arrivals');
      }

      const data = await response.json();
      return data.Services || [];
    } catch (error) {
      console.error('Error fetching bus arrivals:', error);
      throw error;
    }
  }

  static async getNearbyBusStops(latitude: number, longitude: number, radius: number = 0.5): Promise<BusStop[]> {
    try {
      const response = await fetch(
        `${ENDPOINTS.LTA_BASE_URL}/BusStops`,
        { headers: this.headers }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch bus stops');
      }

      const data = await response.json();
      return data.value.filter((stop: BusStop) => {
        const distance = this.calculateDistance(
          latitude,
          longitude,
          stop.Latitude,
          stop.Longitude
        );
        return distance <= radius;
      });
    } catch (error) {
      console.error('Error fetching bus stops:', error);
      throw error;
    }
  }

  private static calculateDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const R = 6371; // Earth's radius in km
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) *
        Math.cos(this.deg2rad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private static deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
  }
}