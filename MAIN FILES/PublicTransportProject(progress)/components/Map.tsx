import { useEffect, useState, useRef } from 'react';
import { Platform, StyleSheet, View, Text } from 'react-native';
import * as Location from 'expo-location';
import type { Route } from '@/lib/types/route';

// Only import MapView when not on web
const MapView = Platform.select({
  native: () => require('react-native-maps').default,
  default: () => null,
})?.();

const Polyline = Platform.select({
  native: () => require('react-native-maps').Polyline,
  default: () => null,
})?.();

const Marker = Platform.select({
  native: () => require('react-native-maps').Marker,
  default: () => null,
})?.();

const SINGAPORE_REGION = {
  latitude: 1.3521,
  longitude: 103.8198,
  latitudeDelta: 0.0922,
  longitudeDelta: 0.0421,
};

interface MapProps {
  route?: Route;
  origin?: { latitude: number; longitude: number };
  destination?: { latitude: number; longitude: number };
}

export default function Map({ route, origin, destination }: MapProps) {
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const mapRef = useRef(null);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Permission to access location was denied');
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      setLocation(location);
    })();
  }, []);

  useEffect(() => {
    if (mapRef.current && route?.steps.length) {
      const coordinates = route.steps.flatMap(step => step.path);
      // @ts-ignore
      mapRef.current.fitToCoordinates(coordinates, {
        edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
        animated: true,
      });
    }
  }, [route]);

  const initialRegion = location
    ? {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.0922,
        longitudeDelta: 0.0421,
      }
    : SINGAPORE_REGION;

  // Web fallback
  if (Platform.OS === 'web') {
    return (
      <View style={styles.container}>
        <View style={[styles.map, styles.webMapFallback]}>
          <Text style={styles.fallbackText}>
            Interactive map will be available in native apps
          </Text>
        </View>
      </View>
    );
  }

  // Native platforms
  if (!MapView || !Polyline || !Marker) {
    return null;
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={initialRegion}
        showsUserLocation={!errorMsg}>
        {origin && (
          <Marker
            coordinate={{
              latitude: origin.latitude,
              longitude: origin.longitude,
            }}
            pinColor="#007AFF"
            title="Start"
          />
        )}
        {destination && (
          <Marker
            coordinate={{
              latitude: destination.latitude,
              longitude: destination.longitude,
            }}
            pinColor="#FF3B30"
            title="End"
          />
        )}
        {route?.steps.map((step, index) => (
          <Polyline
            key={`${route.id}-step-${index}`}
            coordinates={step.path}
            strokeColor={step.color}
            strokeWidth={4}
          />
        ))}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    width: '100%',
    height: '100%',
  },
  webMapFallback: {
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fallbackText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
});