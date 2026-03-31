import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useState, useCallback, useEffect } from 'react';
import { useFonts, Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Bus, TriangleAlert as AlertTriangle, MapPin } from 'lucide-react-native';
import { LTAService } from '@/lib/services/ltaService';
import { useLocation } from '@/lib/hooks/useLocation';
import { estimateTrainArrival } from '@/lib/services/mrtEstimator';
import { useNearbyMRT } from '@/lib/hooks/useNearbyMRT';

interface BusArrival {
  ServiceNo: string;
  NextBus: { EstimatedArrival: string; Load: string };
  NextBus2: { EstimatedArrival: string; Load: string };
  NextBus3: { EstimatedArrival: string; Load: string };
}

export default function RealtimeScreen() {
  const [busArrivals, setBusArrivals] = useState<BusArrival[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedStop, setSelectedStop] = useState<string | null>(null);
  const [nearbyStops, setNearbyStops] = useState<Array<{ BusStopCode: string; Description: string }>>([]);
  const [showMRT, setShowMRT] = useState(false);

  const { location } = useLocation();
  const { stations: nearbyMRT, loading: loadingMRT } = useNearbyMRT();

  const [fontsLoaded] = useFonts({
    'Inter-Regular': Inter_400Regular,
    'Inter-SemiBold': Inter_600SemiBold,
  });

  useEffect(() => {
    if (location && !showMRT) {
      fetchNearbyStops();
    }
  }, [location]);

  const fetchNearbyStops = async () => {
    if (!location) return;
    try {
      const stops = await LTAService.getNearbyBusStops(location.latitude, location.longitude);
      setNearbyStops(stops);
      if (stops.length > 0) {
        setSelectedStop(stops[0].BusStopCode);
      }
    } catch (err) {
      setError('Failed to fetch nearby bus stops');
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      if (selectedStop) {
        const busData = await LTAService.getBusArrivals(selectedStop);
        setBusArrivals(busData.Services || []);
      }
    } catch (err) {
      setError('Failed to fetch real-time updates');
    } finally {
      setRefreshing(false);
    }
  }, [selectedStop]);

  useEffect(() => {
    if (selectedStop && !showMRT) {
      onRefresh();
    }
  }, [selectedStop]);

  if (!fontsLoaded) return null;

  const formatTime = (dateString: string) => {
    if (!dateString) return 'No arrival';
    const date = new Date(dateString);
    const now = new Date();
    const diffMinutes = Math.round((date.getTime() - now.getTime()) / (1000 * 60));
    if (diffMinutes <= 0) return 'Arriving';
    if (diffMinutes === 1) return '1 min';
    return `${diffMinutes} mins`;
  };

  const getLoadString = (load: string) => {
    switch (load) {
      case 'SEA': return 'Seats Available';
      case 'SDA': return 'Standing';
      case 'LSD': return 'Limited Standing';
      default: return 'Unknown';
    }
  };

  const getLoadStyle = (load: string) => {
    switch (load) {
      case 'SEA': return styles.loadTextSeats;
      case 'SDA': return styles.loadTextStanding;
      case 'LSD': return styles.loadTextLimited;
      default: return {};
    }
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={!showMRT && refreshing}
          onRefresh={onRefresh}
          enabled={!showMRT}
        />
      }>
      <Text style={styles.title}>Real-time Updates</Text>

      {/* Toggle Buttons */}
      <View style={{ flexDirection: 'row', marginBottom: 16 }}>
        <TouchableOpacity
          onPress={() => setShowMRT(false)}
          style={{
            paddingVertical: 8,
            paddingHorizontal: 12,
            backgroundColor: !showMRT ? '#007AFF' : '#eee',
            borderRadius: 8,
            marginRight: 8,
          }}>
          <Text style={{ color: !showMRT ? 'white' : '#333' }}>Nearby Bus Stops</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setShowMRT(true)}
          style={{
            paddingVertical: 8,
            paddingHorizontal: 12,
            backgroundColor: showMRT ? '#007AFF' : '#eee',
            borderRadius: 8,
          }}>
          <Text style={{ color: showMRT ? 'white' : '#333' }}>Nearby MRT Stations</Text>
        </TouchableOpacity>
      </View>

      {/* Error */}
      {error && (
        <View style={styles.errorContainer}>
          <AlertTriangle color="#EF4444" size={24} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* MRT Mode */}
      {showMRT ? (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Bus size={24} color="#007AFF" />
            <Text style={styles.sectionTitle}>Nearby MRT Stations</Text>
          </View>
          {loadingMRT ? (
            <ActivityIndicator />
          ) : nearbyMRT.length === 0 ? (
            <Text style={{ textAlign: 'center', color: '#999', fontStyle: 'italic' }}>
              No nearby MRT stations found.
            </Text>
          ) : (
            nearbyMRT.map((station, i) => {
              const [next1, next2] = estimateTrainArrival(station.line);
              return (
                <View key={i} style={styles.busCard}>
                  <Text style={styles.busNumber}>{station.name}</Text>
                  <Text style={{ fontStyle: 'italic', marginBottom: 4 }}>{station.line}</Text>
                  <Text>Next Train: {next1}</Text>
                  <Text>Following: {next2}</Text>
                </View>
              );
            })
          )}
        </View>
      ) : (
        <>
          {/* Bus Mode */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Bus size={24} color="#007AFF" />
              <Text style={styles.sectionTitle}>Nearby Bus Stops</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.stopsScroll}>
              {nearbyStops.map((stop) => (
                <TouchableOpacity
                  key={stop.BusStopCode}
                  style={[
                    styles.stopButton,
                    selectedStop === stop.BusStopCode && styles.stopButtonActive,
                  ]}
                  onPress={() => setSelectedStop(stop.BusStopCode)}>
                  <MapPin size={16} color={selectedStop === stop.BusStopCode ? 'white' : '#6B7280'} />
                  <Text
                    style={[
                      styles.stopButtonText,
                      selectedStop === stop.BusStopCode && styles.stopButtonTextActive,
                    ]}>
                    {stop.Description}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Bus size={24} color="#007AFF" />
              <Text style={styles.sectionTitle}>Bus Arrivals</Text>
            </View>
            {busArrivals.length === 0 ? (
              <View style={styles.noArrivalsContainer}>
                <Text style={styles.noArrivalsText}>No buses arriving at this stop</Text>
              </View>
            ) : (
              busArrivals.map((bus, index) => (
                <View key={index} style={styles.busCard}>
                  <Text style={styles.busNumber}>Bus {bus.ServiceNo}</Text>
                  <View style={styles.arrivalsContainer}>
                    {[bus.NextBus, bus.NextBus2, bus.NextBus3].map((arrival, i) => (
                      arrival?.EstimatedArrival && (
                        <View key={i} style={styles.arrivalTime}>
                          <Text style={styles.arrivalText}>
                            {formatTime(arrival.EstimatedArrival)}
                          </Text>
                          <Text style={[styles.loadText, getLoadStyle(arrival.Load)]}>
                            {getLoadString(arrival.Load)}
                          </Text>
                        </View>
                      )
                    ))}
                  </View>
                </View>
              ))
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA', padding: 20 },
  title: { fontFamily: 'Inter-SemiBold', fontSize: 32, marginBottom: 24, color: '#1A1A1A' },
  section: { marginBottom: 24 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  sectionTitle: { fontFamily: 'Inter-SemiBold', fontSize: 20, marginLeft: 8, color: '#1A1A1A' },
  stopsScroll: { marginBottom: 16 },
  stopButton: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'white',
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    marginRight: 8, shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 3,
  },
  stopButtonActive: { backgroundColor: '#007AFF' },
  stopButtonText: { fontFamily: 'Inter-Regular', fontSize: 14, color: '#6B7280', marginLeft: 4 },
  stopButtonTextActive: { color: 'white' },
  busCard: {
    backgroundColor: 'white', borderRadius: 12, padding: 16, marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 3,
  },
  busNumber: { fontFamily: 'Inter-SemiBold', fontSize: 18, marginBottom: 12, color: '#1A1A1A' },
  arrivalsContainer: { flexDirection: 'row', justifyContent: 'flex-start', gap: 24 },
  arrivalTime: { alignItems: 'center' },
  arrivalText: { fontFamily: 'Inter-Regular', fontSize: 16, color: '#1A1A1A', marginBottom: 4 },
  loadText: { fontFamily: 'Inter-Regular', fontSize: 12, color: '#6B7280', paddingBottom: 2, borderBottomWidth: 2 },
  loadTextSeats: { borderBottomColor: '#22C55E' },
  loadTextStanding: { borderBottomColor: '#F59E0B' },
  loadTextLimited: { borderBottomColor: '#EF4444' },
  errorContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FEE2E2', padding: 16, borderRadius: 12, marginBottom: 24 },
  errorText: { fontFamily: 'Inter-Regular', fontSize: 16, color: '#EF4444', marginLeft: 8 },
  noArrivalsContainer: { backgroundColor: 'white', borderRadius: 12, padding: 16, alignItems: 'center', justifyContent: 'center' },
  noArrivalsText: { fontFamily: 'Inter-Regular', fontSize: 16, color: '#6B7280' },
});
