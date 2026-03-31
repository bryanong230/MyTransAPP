import { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, ActivityIndicator, ScrollView, Dimensions } from 'react-native';
import { Navigation, Clock, DollarSign, MapPin, Crosshair } from 'lucide-react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import type { Route, RouteSearchParams, Location } from '@/lib/types/route';
import { adjustToSingaporeBounds } from '@/lib/utils/coordinates';
import LocationSearch from '../LocationSearch';
import { useStoredLocations } from '@/lib/hooks/useStoredLocations';
import { useLocation } from '@/lib/hooks/useLocation';
import { RouteService } from '@/lib/services/routeService';
import RouteCard from './RouteCard';

interface RouteSelectorProps {
  onRouteSelect: (route: Route, origin: Location, destination: Location) => void;
}

export default function RouteSelector({ onRouteSelect }: RouteSelectorProps) {
  const screenHeight = Dimensions.get('window').height;
  const minHeight = screenHeight * 0.3;
  const maxHeight = screenHeight * 0.8;
  const containerHeight = useSharedValue(screenHeight * 0.5);

  const [origin, setOrigin] = useState<Location | null>(null);
  const [destination, setDestination] = useState<Location | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [priority, setPriority] = useState<'time' | 'cost'>('time');
  const [routes, setRoutes] = useState<Route[]>([]);
  const [allRoutes, setAllRoutes] = useState<Route[]>([]);
  const { storedLocations, saveLocations } = useStoredLocations();
  const { location: currentLocation, error: locationError } = useLocation();

  const panGesture = Gesture.Pan()
    .onChange((event) => {
      const newHeight = screenHeight - event.absoluteY;
      if (newHeight >= minHeight && newHeight <= maxHeight) {
        containerHeight.value = newHeight;
      }
    })
    .onEnd(() => {
      if (containerHeight.value < minHeight) {
        containerHeight.value = withSpring(minHeight);
      } else if (containerHeight.value > maxHeight) {
        containerHeight.value = withSpring(maxHeight);
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    height: containerHeight.value,
  }));

  useEffect(() => {
    if (currentLocation && !origin && !storedLocations.origin) {
      const userLocation: Location = {
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        name: 'Current Location',
      };
      setOrigin(userLocation);
      saveLocations({
        origin: userLocation,
        destination: storedLocations.destination,
      });
    }
  }, [currentLocation]);

  useEffect(() => {
    if (storedLocations.origin) {
      setOrigin(storedLocations.origin);
    }
    if (storedLocations.destination) {
      setDestination(storedLocations.destination);
    }
  }, [storedLocations]);

  useEffect(() => {
    if (allRoutes.length > 0) {
      const sortedRoutes = [...allRoutes];
      if (priority === 'time') {
        sortedRoutes.sort((a, b) => a.totalDuration - b.totalDuration);
      } else {
        sortedRoutes.sort((a, b) => a.totalFare - b.totalFare);
      }
      setRoutes(sortedRoutes);
      if (sortedRoutes.length > 0) {
        onRouteSelect(sortedRoutes[0], origin!, destination!);
      }
    }
  }, [priority, allRoutes]);

  const handleSelectOrigin = (location: Location) => {
    const adjustedLocation = {
      ...location,
      ...adjustToSingaporeBounds(location.latitude, location.longitude)
    };
    setOrigin(adjustedLocation);
    saveLocations({
      origin: adjustedLocation,
      destination: storedLocations.destination,
    });
  };

  const handleSelectDestination = (location: Location) => {
    const adjustedLocation = {
      ...location,
      ...adjustToSingaporeBounds(location.latitude, location.longitude)
    };
    setDestination(adjustedLocation);
    saveLocations({
      origin: storedLocations.origin,
      destination: adjustedLocation,
    });
  };

  const useCurrentLocation = () => {
    if (!currentLocation) {
      setError('Unable to get current location. Please enable location services.');
      return;
    }
    
    const userLocation: Location = {
      latitude: currentLocation.latitude,
      longitude: currentLocation.longitude,
      name: 'Current Location',
    };
    
    handleSelectOrigin(userLocation);
  };

  const searchRoutes = async () => {
    if (!origin || !destination) {
      setError('Please enter both origin and destination');
      return;
    }

    // Ensure coordinates are within bounds before searching
    const adjustedOrigin = {
      ...origin,
      ...adjustToSingaporeBounds(origin.latitude, origin.longitude)
    };
    const adjustedDestination = {
      ...destination,
      ...adjustToSingaporeBounds(destination.latitude, destination.longitude)
    };

    console.log('Searching routes:', {
      origin: `${adjustedOrigin.latitude},${adjustedOrigin.longitude}`,
      destination: `${adjustedDestination.latitude},${adjustedDestination.longitude}`,
      priority
    });

    setLoading(true);
    setError(null);
    setRoutes([]);
    setAllRoutes([]);

    try {
      const foundRoutes = await RouteService.searchRoutes({
        origin: adjustedOrigin,
        destination: adjustedDestination,
        priority,
      });

      if (foundRoutes.length === 0) {
        setError('No routes found for this journey');
        return;
      }

      setAllRoutes(foundRoutes);
      console.log('Found routes:', {
        count: foundRoutes.length,
        routeIds: foundRoutes.map(r => r.id)
      });

      const sortedRoutes = [...foundRoutes];
      if (priority === 'time') {
        sortedRoutes.sort((a, b) => a.totalDuration - b.totalDuration);
      } else {
        sortedRoutes.sort((a, b) => a.totalFare - b.totalFare);
      }
      setRoutes(sortedRoutes);
      onRouteSelect(sortedRoutes[0], origin, destination);
    } catch (err) {
      console.error('Route search error:', {
        message: err instanceof Error ? err.message : 'Unknown error',
        error: err
      });
      setError(err instanceof Error ? err.message : 'Failed to find routes');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Animated.View style={[styles.container, animatedStyle]}>
      <GestureDetector gesture={panGesture}>
        <View style={styles.dragHandle}>
          <View style={styles.dragIndicator} />
        </View>
      </GestureDetector>
      <View style={styles.inputContainer}>
        <View style={styles.locationDisplay}>
          {origin && (
            <View style={styles.selectedLocation}>
              <MapPin size={16} color="#007AFF" />
              <Text style={styles.locationText} numberOfLines={1}>
                {origin.name || 'Selected Location'}
              </Text>
            </View>
          )}
          <View style={styles.searchRow}>
            <LocationSearch
              placeholder="Enter starting point"
              onLocationSelect={handleSelectOrigin}
              initialValue={origin?.name}
              containerStyle={styles.searchInput}
            />
            <TouchableOpacity
              style={styles.currentLocationButton}
              onPress={useCurrentLocation}>
              <Crosshair size={20} color="#007AFF" />
            </TouchableOpacity>
          </View>
        </View>
        
        <View style={styles.locationDisplay}>
          {destination && (
            <View style={styles.selectedLocation}>
              <MapPin size={16} color="#007AFF" />
              <Text style={styles.locationText} numberOfLines={1}>
                {destination.name || 'Selected Location'}
              </Text>
            </View>
          )}
          <LocationSearch
            placeholder="Enter destination"
            onLocationSelect={handleSelectDestination}
            initialValue={destination?.name}
          />
        </View>
      </View>

      <View style={styles.priorityContainer}>
        <TouchableOpacity
          style={[styles.priorityButton, priority === 'time' && styles.priorityButtonActive]}
          onPress={() => setPriority('time')}>
          <Clock size={20} color={priority === 'time' ? 'white' : '#6B7280'} />
          <Text
            style={[
              styles.priorityText,
              priority === 'time' && styles.priorityTextActive,
            ]}>
            Fastest
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.priorityButton, priority === 'cost' && styles.priorityButtonActive]}
          onPress={() => setPriority('cost')}>
          <DollarSign size={20} color={priority === 'cost' ? 'white' : '#6B7280'} />
          <Text
            style={[
              styles.priorityText,
              priority === 'cost' && styles.priorityTextActive,
            ]}>
            Cheapest
          </Text>
        </TouchableOpacity>
      </View>

      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <TouchableOpacity
        style={styles.searchButton}
        onPress={searchRoutes}
        disabled={loading}>
        {loading ? (
          <ActivityIndicator color="white" />
        ) : (
          <Text style={styles.searchButtonText}>Find Routes</Text>
        )}
      </TouchableOpacity>

      {routes.length > 0 && (
        <ScrollView style={styles.routesList}>
          {routes.map((route, index) => (
            <TouchableOpacity
              key={route.id}
              onPress={() => onRouteSelect(route, origin!, destination!)}>
              <RouteCard route={route} index={index} />
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5
  },
  dragHandle: {
    width: '100%',
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dragIndicator: {
    width: 40,
    height: 4,
    backgroundColor: '#CBD5E1',
    borderRadius: 2,
  },
  inputContainer: {
    padding: 16,
    gap: 12,
    marginBottom: 16,
  },
  locationDisplay: {
    gap: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
  },
  currentLocationButton: {
    padding: 10,
    backgroundColor: '#F0F7FF',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedLocation: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F7FF',
    padding: 8,
    borderRadius: 8,
    gap: 8,
  },
  locationText: {
    flex: 1,
    fontSize: 14,
    color: '#007AFF',
    fontFamily: 'Inter-Regular',
  },
  priorityContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  priorityButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#f5f5f5',
    gap: 8,
  },
  priorityButtonActive: {
    backgroundColor: '#007AFF',
  },
  priorityText: {
    fontSize: 16,
    color: '#6B7280',
    fontFamily: 'Inter-Regular',
  },
  priorityTextActive: {
    color: 'white',
  },
  searchButton: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  searchButtonText: {
    color: 'white',
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
  errorContainer: {
    backgroundColor: '#FEF2F2',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 14,
    fontFamily: 'Inter-Regular',
  },
  routesList: {
    marginTop: 16,
    paddingHorizontal: 16,
  },
});