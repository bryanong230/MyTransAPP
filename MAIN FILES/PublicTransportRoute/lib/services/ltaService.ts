import { API_CONFIG } from '../api/config';

interface BusStop {
  BusStopCode: string;
  Description: string;
  Latitude: number;
  Longitude: number;
}

interface BusArrivalResponse {
  Services: Array<{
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
  }>;
}

export class LTAService {
  private static baseUrl = 'https://datamall2.mytransport.sg/ltaodataservice';
  private static headers = {
    'AccountKey': API_CONFIG.LTA_API_KEY,
    'accept': 'application/json',
  };

  static async getBusArrivals(busStopCode: string): Promise<BusArrivalResponse> {
    const response = await fetch(
      `${this.baseUrl}/v3/BusArrival?BusStopCode=${busStopCode}`,
      { headers: this.headers }
    );

    if (!response.ok) {
      throw new Error('Failed to fetch bus arrivals');
    }

    return response.json();
  }

  static async getNearbyBusStops(latitude: number, longitude: number, radius: number = 0.5): Promise<BusStop[]> {
    try {
      let allStops: BusStop[] = [];
      let skip = 0;
      const limit = 500;
      
      while (true) {
        const response = await fetch(
          `${this.baseUrl}/BusStops?$skip=${skip}`,
          { headers: this.headers }
        );

        if (!response.ok) {
          throw new Error('Failed to fetch bus stops');
        }

        const data = await response.json();
        
        if (!data.value || data.value.length === 0) {
          break;
        }

        allStops = [...allStops, ...data.value];
        
        if (data.value.length < limit) {
          break;
        }
        
        skip += limit;
      }

      return allStops.filter((stop: BusStop) => {
        const distance = this.calculateDistance(
          latitude,
          longitude,
          stop.Latitude,
          stop.Longitude
        );
        return distance <= radius;
      }).sort((a, b) => {
        const distanceA = this.calculateDistance(
          latitude,
          longitude,
          a.Latitude,
          a.Longitude
        );
        const distanceB = this.calculateDistance(
          latitude,
          longitude,
          b.Latitude,
          b.Longitude
        );
        return distanceA - distanceB;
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
    const R = 6371;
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