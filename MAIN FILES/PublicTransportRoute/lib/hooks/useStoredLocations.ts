import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Location } from '../types/route';

interface StoredLocations {
  origin: Location | null;
  destination: Location | null;
}

const STORAGE_KEY = '@route_locations';

export function useStoredLocations() {
  const [storedLocations, setStoredLocations] = useState<StoredLocations>({
    origin: null,
    destination: null,
  });

  useEffect(() => {
    loadStoredLocations();
  }, []);

  const loadStoredLocations = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        setStoredLocations(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Error loading stored locations:', error);
    }
  };

  const saveLocations = async (locations: StoredLocations) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(locations));
      setStoredLocations(locations);
    } catch (error) {
      console.error('Error saving locations:', error);
    }
  };

  return {
    storedLocations,
    saveLocations,
  };
}