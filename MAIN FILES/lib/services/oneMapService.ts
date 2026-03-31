interface OneMapSearchResult {
  found: number;
  totalNumPages: number;
  pageNum: number;
  results: Array<{
    SEARCHVAL: string;
    BLK_NO: string;
    ROAD_NAME: string;
    BUILDING: string;
    ADDRESS: string;
    POSTAL: string;
    X: string;
    Y: string;
    LATITUDE: string;
    LONGITUDE: string;
  }>;
}

export class OneMapService {
  private static baseUrl = 'https://www.onemap.gov.sg/api/common/elastic/search';
  private static token = process.env.EXPO_PUBLIC_ONEMAP_TOKEN;

  static async searchLocation(searchValue: string): Promise<OneMapSearchResult> {
    try {
      const url = `${this.baseUrl}?searchVal=${encodeURIComponent(searchValue)}&returnGeom=Y&getAddrDetails=Y&pageNum=1`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Authorization': this.token,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch location data');
      }

      return response.json();
    } catch (error) {
      console.error('OneMap search error:', error);
      throw error;
    }
  }
}