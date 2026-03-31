import { useEffect, useState } from 'react';
import * as Location from 'expo-location';
import stations from '@/lib/data/mrt_stations_with_coordinates.json';
import { getDistanceInMeters } from '@/lib/utils/distance';

type Station = {
  name: string;
  line: string;
  latitude: number;
  longitude: number;
  distance?: number;
};

export function useNearbyMRT() {
  const [nearby, setNearby] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const findNearby = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setError('Location permission not granted');
          setLoading(false);
          return;
        }

        const location = await Location.getCurrentPositionAsync({});
        const currentLat = location.coords.latitude;
        const currentLon = location.coords.longitude;

        const stationsWithDistance = (stations as Station[])
          .map(station => ({
            ...station,
            distance: getDistanceInMeters(
              currentLat,
              currentLon,
              station.latitude,
              station.longitude
            )
          }))
          .filter(station => station.distance <= 10000) // Within 10km
          .sort((a, b) => (a.distance || 0) - (b.distance || 0));

        setNearby(stationsWithDistance);
      } catch (e) {
        setError('Failed to fetch nearby stations');
        console.error('MRT location fetch failed:', e);
      } finally {
        setLoading(false);
      }
    };

    findNearby();
  }, []);

  return { stations: nearby, loading, error };
}