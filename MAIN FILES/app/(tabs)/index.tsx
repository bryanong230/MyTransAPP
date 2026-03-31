/*import { View, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { useState } from 'react';
import Map from '../../components/Map';
import RouteSelector from '../../components/routes/RouteSelector';
import type { Route, Location } from '@/lib/types/route';

export default function HomePage() {
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [origin, setOrigin] = useState<Location | null>(null);
  const [destination, setDestination] = useState<Location | null>(null);

  const handleRouteSelect = (route: Route, origin: Location, destination: Location) => {
    setSelectedRoute(route);
    setOrigin(origin);
    setDestination(destination);
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Plan Your Route' }} />
      <Map />
      <RouteSelector onRouteSelect={handleRouteSelect} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});*/
import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  SafeAreaView,
  useWindowDimensions,
} from 'react-native';
import { Stack, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MapView, { Marker, Polyline } from 'react-native-maps';
import RouteSelector from '../../components/routes/RouteSelector';
import { useLocation } from '@/lib/hooks/useLocation';
import { LTAService } from '@/lib/services/ltaService';
import type { Route, Location } from '@/lib/types/route';

const groupEmojis: Record<string, string> = {
  Adult: '👤',
  Student: '🎓',
  'Senior Citizen': '👴',
  'Person with Disabilities': '♿',
  Workfare: '💼',
  Default: '🚶‍♂️',
};

type FavouriteStop = {
  name: string;
  type: 'Bus' | 'MRT';
  latitude: number;
  longitude: number;
};

export default function HomePage() {
  const { height } = useWindowDimensions();
  const { location } = useLocation();
  const mapRef = useRef<MapView>(null);

  const [group, setGroup] = useState('Default');
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [origin, setOrigin] = useState<Location | null>(null);
  const [destination, setDestination] = useState<Location | null>(null);
  const [showBus, setShowBus] = useState(false);
  const [showMRT, setShowMRT] = useState(false);
  const [busStops, setBusStops] = useState([]);
  const [nearbyMRT, setNearbyMRT] = useState<Location[]>([]);
  const [favourites, setFavourites] = useState<FavouriteStop[]>([]);
  const [selectedStop, setSelectedStop] = useState<FavouriteStop | null>(null);

  const emoji = groupEmojis[group] || groupEmojis.Default;
  const whiteBoxHeight = height * 0.45;

  useFocusEffect(
    React.useCallback(() => {
      const fetchGroup = async () => {
        const stored = await AsyncStorage.getItem('@commuter_group');
        if (stored) setGroup(stored);
      };
      fetchGroup();
    }, [])
  );

  const handleRouteSelect = (
    route: Route,
    origin: Location,
    destination: Location
  ) => {
    setSelectedRoute(route);
    setOrigin(origin);
    setDestination(destination);

    const allCoords = route.steps.flatMap(step => step.path || []);
    if (mapRef.current && allCoords.length > 0) {
      mapRef.current.fitToCoordinates(allCoords, {
        edgePadding: { top: 100, bottom: 100, left: 50, right: 50 },
        animated: true,
      });
    }
  };

  useEffect(() => {
    const loadFavourites = async () => {
      const stored = await AsyncStorage.getItem('favouriteStops');
      if (stored) setFavourites(JSON.parse(stored));
    };
    loadFavourites();
  }, []);

  useEffect(() => {
    const fetchBusStops = async () => {
      if (location && showBus) {
        const stops = await LTAService.getNearbyBusStops(location.latitude, location.longitude);
        setBusStops(stops);
      }
    };
    fetchBusStops();
  }, [location, showBus]);

  useEffect(() => {
    const fetchMRTStations = async () => {
      if (location && showMRT) {
        const radius = 2;
        const response = await LTAService.getNearbyMRTStations(location.latitude, location.longitude, radius);
        const validStations = response.filter(station => station.latitude && station.longitude);
        setNearbyMRT(validStations);
      }
    };
    fetchMRTStations();
  }, [location, showMRT]);

  const toggleFavourite = async (
    name: string,
    type: 'Bus' | 'MRT',
    latitude: number,
    longitude: number
  ) => {
    const exists = favourites.find((item) => item.name === name);
    const updated = exists
      ? favourites.filter((item) => item.name !== name)
      : [...favourites, { name, type, latitude, longitude }];
    setFavourites(updated);
    await AsyncStorage.setItem('favouriteStops', JSON.stringify(updated));
  };

  const isFavourite = (name: string) =>
    favourites.some((f) => f.name === name);

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen options={{ title: 'Plan Your Route' }} />

      {location && (
        <MapView
          ref={mapRef}
          style={styles.map}
          showsUserLocation
          showsMyLocationButton
          initialRegion={{
            latitude: location.latitude,
            longitude: location.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
        >
          {showBus &&
            busStops.map((stop, i) => (
              <Marker
                key={`bus-${i}`}
                coordinate={{ latitude: stop.Latitude, longitude: stop.Longitude }}
                onPress={() => {
                  setSelectedStop({
                    name: stop.Description,
                    type: 'Bus',
                    latitude: stop.Latitude,
                    longitude: stop.Longitude,
                  });
                  mapRef.current?.animateToRegion({
                    latitude: stop.Latitude,
                    longitude: stop.Longitude,
                    latitudeDelta: 0.005,
                    longitudeDelta: 0.005,
                  }, 1000);
                }}
              />
            ))}

          {showMRT &&
            nearbyMRT.map((station, i) => (
              <Marker
                key={`mrt-${i}`}
                coordinate={{ latitude: station.latitude, longitude: station.longitude }}
                onPress={() => {
                  setSelectedStop({
                    name: station.name ?? 'Unnamed MRT Station',
                    type: 'MRT',
                    latitude: station.latitude,
                    longitude: station.longitude,
                  });
                  mapRef.current?.animateToRegion({
                    latitude: station.latitude,
                    longitude: station.longitude,
                    latitudeDelta: 0.005,
                    longitudeDelta: 0.005,
                  }, 1000);
                }}
              />
            ))}

          {selectedRoute?.steps.map((step, i) => (
            <Polyline
              key={i}
              coordinates={step.path}
              strokeColor={step.color}
              strokeWidth={6}
              geodesic
            />
          ))}
        </MapView>
      )}

      <View style={styles.overlay}>
        <View style={styles.groupTag}>
          <Text style={styles.groupText}>{emoji} {group}</Text>
        </View>

        {selectedStop && (
          <View style={styles.floatingBox}>
            <Text style={styles.stopText}>{selectedStop.name}</Text>
            <TouchableOpacity
              onPress={() =>
                toggleFavourite(
                  selectedStop.name,
                  selectedStop.type,
                  selectedStop.latitude,
                  selectedStop.longitude
                )
              }
            >
              <Text style={styles.star}>
                {isFavourite(selectedStop.name) ? '★' : '☆'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={[styles.whiteBox, { height: whiteBoxHeight }]}>
          <RouteSelector onRouteSelect={handleRouteSelect} />
          <View style={styles.buttonRow}>
            <TouchableOpacity
              style={[styles.toggleButton, showBus && styles.active]}
              onPress={() => {
                setShowBus(!showBus);
                setShowMRT(false);
                setSelectedStop(null);
              }}
            >
              <Text style={[styles.toggleText, showBus && styles.activeText]}>
                Nearby Bus Stops
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleButton, showMRT && styles.active]}
              onPress={() => {
                setShowMRT(!showMRT);
                setShowBus(false);
                setSelectedStop(null);
              }}
            >
              <Text style={[styles.toggleText, showMRT && styles.activeText]}>
                Nearby MRT Stations
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  map: { ...StyleSheet.absoluteFillObject, zIndex: 0 },
  overlay: { flex: 1, justifyContent: 'flex-start' },
  groupTag: {
    marginTop: Platform.OS === 'ios' ? 60 : 40,
    marginLeft: 20,
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
    elevation: 3,
  },
  groupText: { fontSize: 16, fontWeight: '600' },
  whiteBox: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    marginHorizontal: 20,
    marginBottom: 20,
    justifyContent: 'flex-start',
    gap: 12,
    elevation: 10,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 10,
  },
  toggleButton: {
    flex: 1,
    backgroundColor: '#F0F2F5',
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  active: { backgroundColor: '#007AFF' },
  toggleText: { fontWeight: '600', color: '#1A1A1A' },
  activeText: { color: '#fff' },
  floatingBox: {
    marginHorizontal: 30,
    marginVertical: 10,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 4,
  },
  stopText: {
    fontSize: 16,
    fontWeight: '600',
  },
  star: {
    fontSize: 22,
    marginLeft: 10,
  },
});

