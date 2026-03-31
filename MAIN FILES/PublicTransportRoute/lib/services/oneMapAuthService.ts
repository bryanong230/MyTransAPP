import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface TokenResponse {
  access_token: string;
  expiry_timestamp: number;
}

class OneMapAuthService {
  private static instance: OneMapAuthService;
  private token: string | null = null;
  private tokenExpiry: number | null = null;
  private baseUrl = 'https://www.onemap.gov.sg/api';
  private email = process.env.EXPO_PUBLIC_ONEMAP_EMAIL;
  private password = process.env.EXPO_PUBLIC_ONEMAP_PASSWORD;

  private constructor() {}

  public static getInstance(): OneMapAuthService {
    if (!OneMapAuthService.instance) {
      OneMapAuthService.instance = new OneMapAuthService();
    }
    return OneMapAuthService.instance;
  }

  public async getToken(): Promise<string> {
    // First check if we have a cached token
    const cachedToken = await this.getCachedToken();
    if (cachedToken) {
      return cachedToken;
    }

    try {
      const response = await axios.post<TokenResponse>(
        `${this.baseUrl}/auth/post/getToken`,
        {
          email: this.email,
          password: this.password,
        }
      );

      this.token = response.data.access_token;
      this.tokenExpiry = response.data.expiry_timestamp;

      // Cache the token
      await this.cacheToken(this.token, this.tokenExpiry);

      return this.token;
    } catch (error) {
      console.error('Error getting OneMap token:', error);
      throw new Error('Failed to get OneMap token');
    }
  }

  private async getCachedToken(): Promise<string | null> {
    try {
      const tokenData = await AsyncStorage.getItem('onemap_token');
      if (!tokenData) return null;

      const { token, expiry } = JSON.parse(tokenData);
      
      // Add a buffer of 1 hour before expiry
      const bufferTime = 60 * 60 * 1000;
      if (Date.now() < (expiry - bufferTime)) {
        this.token = token;
        this.tokenExpiry = expiry;
        return token;
      }

      return null;
    } catch (error) {
      console.error('Error reading cached token:', error);
      return null;
    }
  }

  private async cacheToken(token: string, expiry: number): Promise<void> {
    try {
      await AsyncStorage.setItem('onemap_token', JSON.stringify({
        token,
        expiry
      }));
    } catch (error) {
      console.error('Error caching token:', error);
    }
  }
}

export const oneMapAuth = OneMapAuthService.getInstance();