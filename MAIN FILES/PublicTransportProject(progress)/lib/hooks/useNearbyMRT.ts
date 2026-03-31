import { useEffect, useState } from 'react';
import * as Location from 'expo-location';
import stations from '@/lib/data/mrt_stations_with_coordinates.json';
import { getDistanceInMeters } from '@/lib/utils/distance';

type Station = {
  name: string;
  line: string;
  latitude: number;
  longitude: number;
};

export const useNearbyMRT = () => {
  const [nearby, setNearby] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const findNearby = async () => {
      try {
        const { coords } = await Location.getCurrentPositionAsync({});
        const currentLat = coords.latitude;
        const currentLon = coords.longitude;

        const filtered = (stations as Station[])
          .map(station => ({
            ...station,
            distance: getDistanceInMeters(
              currentLat,
              currentLon,
              station.latitude,
              station.longitude
            )
          }))
          .filter(station => station.distance <= 10000)
          .sort((a, b) => a.distance - b.distance);

        setNearby(filtered);
      } catch (e) {
        console.error('MRT location fetch failed', e);
      } finally {
        setLoading(false);
      }
    };

    findNearby();
  }, []);

  return { stations: nearby, loading };
};
