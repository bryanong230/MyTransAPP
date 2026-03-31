import { useEffect, useState, useRef } from 'react';
import { Platform, StyleSheet, View, Text } from 'react-native';
import * as Location from 'expo-location';
import type { Route } from '@/lib/types/route';
import type { Region, LatLng } from 'react-native-maps';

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

// Default to central Singapore (around Marina Bay)
const SINGAPORE_CENTER: LatLng = {
  latitude: 1.2902,
  longitude: 103.8519,
};

const DEFAULT_REGION: Region = {
  ...SINGAPORE_CENTER,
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
  const [initialRegion, setInitialRegion] = useState<Region>(DEFAULT_REGION);
  const [markers, setMarkers] = useState<Array<{ coordinate: LatLng; title: string }>>([]);
  const mapRef = useRef(null);

  useEffect(() => {
    const getLocation = async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Permission to access location was denied');
        // Stay in Singapore if no permission
        setInitialRegion(DEFAULT_REGION);
        return;
      }

      try {
        const location = await Location.getCurrentPositionAsync({});
        const userRegion: Region = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          latitudeDelta: 0.005, // Closer zoom for user location
          longitudeDelta: 0.005,
        };
        
        // Check if location is within Singapore bounds
        if (location.coords.latitude >= 1.1304753 && 
            location.coords.latitude <= 1.4504753 && 
            location.coords.longitude >= 103.6920359 && 
            location.coords.longitude <= 104.0120359) {
          setLocation(location);
          setInitialRegion(userRegion);
          // Animate to user location
          if (mapRef.current) {
            // @ts-ignore
            mapRef.current.animateToRegion(userRegion, 1000);
          }
        } else {
          // If outside Singapore, stay in Singapore
          setInitialRegion(DEFAULT_REGION);
          setErrorMsg('Location outside Singapore. Showing Singapore center.');
        }
      } catch (error) {
        console.error('Error getting location:', error);
        setErrorMsg('Error getting location');
        setInitialRegion(DEFAULT_REGION);
      }
    };

    getLocation();
  }, []);

  useEffect(() => {
    if (!mapRef.current) return;

    const markers = [];
    if (origin && destination) {
      console.log('Animating to region for origin/destination:', {
        origin: `${origin.latitude},${origin.longitude}`,
        destination: `${destination.latitude},${destination.longitude}`
      });

      markers.push(
        { coordinate: origin, title: 'Start' },
        { coordinate: destination, title: 'End' }
      );

      // Calculate the region that includes both points
      const minLat = Math.min(origin.latitude, destination.latitude);
      const maxLat = Math.max(origin.latitude, destination.latitude);
      const minLng = Math.min(origin.longitude, destination.longitude);
      const maxLng = Math.max(origin.longitude, destination.longitude);

      const region: Region = {
        latitude: (minLat + maxLat) / 2,
        longitude: (minLng + maxLng) / 2,
        latitudeDelta: (maxLat - minLat) * 1.5,
        longitudeDelta: (maxLng - minLng) * 1.5,
      };

      // @ts-ignore
      mapRef.current.animateToRegion(region, 1000);
    }
    setMarkers(markers);
  }, [origin, destination]);

  useEffect(() => {
    if (mapRef.current && route?.steps.length) {
      console.log('Processing route steps:', {
        numSteps: route.steps.length,
        stepsWithPaths: route.steps.filter(step => step.path.length > 0).length
      });

      const coordinates = route.steps.flatMap(step => step.path);
      if (coordinates.length > 0) {
        console.log('Route coordinates:', {
          total: coordinates.length,
          first: coordinates[0],
          last: coordinates[coordinates.length - 1]
        });

        // Validate coordinates before fitting
        const validCoordinates = coordinates.filter(coord => 
          coord.latitude >= 1.1304753 && coord.latitude <= 1.4504753 &&
          coord.longitude >= 103.6920359 && coord.longitude <= 104.0120359
        ).filter(Boolean);

        console.log('Valid coordinates:', {
          total: validCoordinates.length,
          first: validCoordinates[0],
          last: validCoordinates[validCoordinates.length - 1]
        });
        
        if (validCoordinates.length > 0) {
          // @ts-ignore
          mapRef.current.fitToCoordinates(validCoordinates, {
            edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
            animated: true,
          });
        }
      }
    }
  }, [route]);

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
        {markers.map((marker, index) => (
          <Marker
            key={`marker-${index}`}
            coordinate={marker.coordinate}
            pinColor={index === 0 ? '#007AFF' : '#FF3B30'}
            title={marker.title}
          />
        ))}
        {route?.steps.map((step, index) => (
          <Polyline
            key={`${route.id}-step-${index}`}
            lineDashPattern={[1]}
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
  markerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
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