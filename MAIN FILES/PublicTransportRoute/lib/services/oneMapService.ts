import axios from 'axios';
import { oneMapAuth } from './oneMapAuthService';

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
  private static baseUrl = 'https://www.onemap.gov.sg/api';

  static async searchLocation(searchValue: string): Promise<OneMapSearchResult> {
    try {
      const token = await oneMapAuth.getToken();
      
      const url = `${this.baseUrl}/common/elastic/search`;
      const response = await axios.get(url, {
        params: {
          searchVal: searchValue,
          returnGeom: 'Y',
          getAddrDetails: 'Y',
          pageNum: 1,
        },
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.data) {
        throw new Error('No data received from OneMap API');
      }

      return response.data;
    } catch (error) {
      console.error('OneMap search error:', error);
      throw error;
    }
  }
}