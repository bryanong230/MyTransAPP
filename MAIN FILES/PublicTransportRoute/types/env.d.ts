declare global {
  namespace NodeJS {
    interface ProcessEnv {
      EXPO_PUBLIC_LTA_API_KEY: string;
      EXPO_PUBLIC_ONEMAP_EMAIL: string;
      EXPO_PUBLIC_ONEMAP_PASSWORD: string;
    }
  }
}

export {};