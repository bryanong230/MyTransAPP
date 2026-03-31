import { View, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { useState, useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ExpoLocation from 'expo-location';
import Map from '../../components/Map';
import RouteSelector from '../../components/routes/RouteSelector';
import type { Route, Location as RouteLocation } from '@/lib/types/route';

const DEFAULT_LOCATION = {
  latitude: 1.2902,
  longitude: 103.8519,
};

export default function HomePage() {
  const insets = useSafeAreaInsets();
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [origin, setOrigin] = useState<RouteLocation | null>(null);
  const [destination, setDestination] = useState<RouteLocation | null>(null);

  useEffect(() => {
    (async () => {
      const { status } = await ExpoLocation.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await ExpoLocation.getCurrentPositionAsync({});
        setOrigin({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          name: 'Current Location'
        });
      } else {
        setOrigin(DEFAULT_LOCATION);
      }
    })();
  }, []);

  const handleRouteSelect = (route: Route, origin: RouteLocation, destination: RouteLocation) => {
    setSelectedRoute(route);
    setOrigin(origin);
    setDestination(destination);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Plan Your Route' }} />
      <Map 
        route={selectedRoute}
        origin={origin}
        destination={destination}
      />
      <RouteSelector onRouteSelect={handleRouteSelect} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});