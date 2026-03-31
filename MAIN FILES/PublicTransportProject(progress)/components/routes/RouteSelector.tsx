import { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, ActivityIndicator, ScrollView } from 'react-native';
import { Clock, DollarSign, MapPin, Crosshair, ArrowLeft } from 'lucide-react-native';
import type { Location } from '@/lib/types/route';
import type { EnhancedRoute } from '@/lib/services/routeService';
import LocationSearch from '../LocationSearch';
import { useStoredLocations } from '@/lib/hooks/useStoredLocations';
import { useLocation } from '@/lib/hooks/useLocation';
import { RouteService } from '@/lib/services/routeService';
import RouteCard from './RouteCard';

interface RouteSelectorProps {
  onRouteSelect: (route: EnhancedRoute, origin: Location, destination: Location) => void;
}

export default function RouteSelector({ onRouteSelect }: RouteSelectorProps) {
  const [origin, setOrigin] = useState<Location | null>(null);
  const [destination, setDestination] = useState<Location | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [priority, setPriority] = useState<'time' | 'cost'>('time');
  const [routes, setRoutes] = useState<EnhancedRoute[]>([]);
  const [allRoutes, setAllRoutes] = useState<EnhancedRoute[]>([]);
  const [showRoutes, setShowRoutes] = useState(false);
  const { storedLocations, saveLocations } = useStoredLocations();
  const { location: currentLocation } = useLocation();

  useEffect(() => {
    if (currentLocation && !origin && !storedLocations.origin) {
      const userLocation: Location = {
        latitude: currentLocation.latitude ?? 0,
        longitude: currentLocation.longitude ?? 0,
        name: 'Current Location',
      };
      setOrigin(userLocation);
      saveLocations({ origin: userLocation, destination: storedLocations.destination });
    }
  }, [currentLocation]);

  useEffect(() => {
    if (storedLocations.origin) setOrigin(storedLocations.origin);
    if (storedLocations.destination) setDestination(storedLocations.destination);
  }, [storedLocations]);

  useEffect(() => {
    if (allRoutes.length > 0) {
      const sortedRoutes = [...allRoutes];
      sortedRoutes.sort((a, b) =>
        priority === 'time' ? a.totalDuration - b.totalDuration : a.totalFare - b.totalFare
      );
      setRoutes(sortedRoutes);
      if (sortedRoutes.length > 0) {
        onRouteSelect(sortedRoutes[0], origin!, destination!);
        setShowRoutes(true);
      }
    }
  }, [priority, allRoutes]);

  const handleSelectOrigin = (location: Location) => {
    setOrigin(location);
    saveLocations({ origin: location, destination: storedLocations.destination });
  };

  const handleSelectDestination = (location: Location) => {
    setDestination(location);
    saveLocations({ origin: storedLocations.origin, destination: location });
  };

  const useCurrentLocation = () => {
    if (!currentLocation) {
      setError('Unable to get current location. Please enable location services.');
      return;
    }
    const userLocation: Location = {
      latitude: currentLocation.latitude ?? 0,
      longitude: currentLocation.longitude ?? 0,
      name: 'Current Location',
    };
    handleSelectOrigin(userLocation);
  };

  const searchRoutes = async () => {
    if (!origin || !destination) {
      setError('Please enter both origin and destination');
      return;
    }
    setLoading(true);
    setError(null);
    setRoutes([]);
    setAllRoutes([]);
    try {
      const foundRoutes = await RouteService.searchRoutes({ origin, destination, priority });
      if (foundRoutes.length === 0) {
        setError('No routes found for this journey');
        return;
      }
      setAllRoutes(foundRoutes);
      const sortedRoutes = [...foundRoutes];
      sortedRoutes.sort((a, b) =>
        priority === 'time' ? a.totalDuration - b.totalDuration : a.totalFare - b.totalFare
      );
      setRoutes(sortedRoutes);
      onRouteSelect(sortedRoutes[0], origin, destination);
      setShowRoutes(true);
    } catch (err) {
      console.error('Route search error:', err);
      setError(err instanceof Error ? err.message : 'Failed to find routes');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, showRoutes && styles.fullScreenRoutes]}>
      {showRoutes ? (
        <>
          <TouchableOpacity onPress={() => setShowRoutes(false)} style={styles.backButton}>
            <ArrowLeft size={20} color="#007AFF" />
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
          <ScrollView style={styles.routesList}>
            {routes.map((route, index) => (
              <TouchableOpacity
                key={route.id}
                onPress={() => {
                  onRouteSelect(route, origin!, destination!);
                }}>
                <RouteCard route={route} index={index} />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </>
      ) : (
        <>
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
                <TouchableOpacity style={styles.currentLocationButton} onPress={useCurrentLocation}>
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
              <Text style={[styles.priorityText, priority === 'time' && styles.priorityTextActive]}>Fastest</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.priorityButton, priority === 'cost' && styles.priorityButtonActive]}
              onPress={() => setPriority('cost')}>
              <DollarSign size={20} color={priority === 'cost' ? 'white' : '#6B7280'} />
              <Text style={[styles.priorityText, priority === 'cost' && styles.priorityTextActive]}>Cheapest</Text>
            </TouchableOpacity>
          </View>

          {error && (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <TouchableOpacity style={styles.searchButton} onPress={searchRoutes} disabled={loading}>
            {loading ? <ActivityIndicator color="white" /> : <Text style={styles.searchButtonText}>Find Routes</Text>}
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'white',
    padding: 16,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    maxHeight: '80%',
  },
  fullScreenRoutes: {
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    height: '100%',
    zIndex: 10,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  },
  inputContainer: { gap: 12, marginBottom: 16 },
  locationDisplay: { gap: 8 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  searchInput: { flex: 1 },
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
  priorityButtonActive: { backgroundColor: '#007AFF' },
  priorityText: {
    fontSize: 16,
    color: '#6B7280',
    fontFamily: 'Inter-Regular',
  },
  priorityTextActive: { color: 'white' },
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
    marginTop: 12,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 6,
  },
  backText: {
    color: '#007AFF',
    fontSize: 16,
    fontFamily: 'Inter-SemiBold',
  },
});