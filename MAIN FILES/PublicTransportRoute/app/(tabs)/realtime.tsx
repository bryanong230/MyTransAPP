import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { useState, useCallback, useEffect, useRef } from 'react';
import { useFonts, Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { Bus, Brain as Train, TriangleAlert as AlertTriangle, MapPin } from 'lucide-react-native';
import { estimateTrainArrival, getMRTAlerts } from '@/lib/services/mrtService';
import { useNearbyMRT } from '@/lib/hooks/useNearbyMRT';
import { useLocation } from '@/lib/hooks/useLocation';
import { LTAService } from '@/lib/services/ltaService';

interface BusArrival {
  ServiceNo: string;
  NextBus: {
    EstimatedArrival: string;
    Load: string;
  };
  NextBus2: {
    EstimatedArrival: string;
    Load: string;
  };
  NextBus3: {
    EstimatedArrival: string;
    Load: string;
  };
}

export default function RealtimeScreen() {
  const [busArrivals, setBusArrivals] = useState<BusArrival[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [mode, setMode] = useState<'bus' | 'mrt'>('bus');
  const [error, setError] = useState<string | null>(null);
  const [selectedStop, setSelectedStop] = useState<string | null>(null);
  const { stations: nearbyStations, loading: stationsLoading, error: stationsError } = useNearbyMRT();
  const [nearbyStops, setNearbyStops] = useState<Array<{ BusStopCode: string; Description: string }>>([]);
  const [mrtAlerts, setMrtAlerts] = useState<any[]>([]);
  
  const retryTimeoutRef = useRef<NodeJS.Timeout>();
  const retryCountRef = useRef(0);
  const MAX_RETRIES = 3;
  
  const { location } = useLocation();

  const [fontsLoaded] = useFonts({
    'Inter-Regular': Inter_400Regular,
    'Inter-SemiBold': Inter_600SemiBold,
  });

  useEffect(() => {
    if (location) {
      fetchNearbyStops();
    }
  }, [location]);

  useEffect(() => {
    // Cleanup any pending retries when component unmounts
    return () => {
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
    };
  }, []);

  const fetchNearbyStops = async () => {
    if (!location) return;
    
    try {
      const stops = await LTAService.getNearbyBusStops(
        location.latitude,
        location.longitude
      );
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
    
    retryCountRef.current = 0; // Reset retry count on manual refresh
    
    try {
      if (mode === 'bus') {
        if (selectedStop) {
          const busData = await LTAService.getBusArrivals(selectedStop);
          setBusArrivals(busData.Services || []);
        }
      } else {
        await fetchMRTAlertsWithRetry();
      }
    } catch (err) {
      setError(`Failed to fetch ${mode === 'bus' ? 'bus' : 'MRT'} updates`);
    } finally {
      setRefreshing(false);
    }
  }, [selectedStop, mode]);

  useEffect(() => {
    if (selectedStop) {
      onRefresh();
    }
  }, [selectedStop, mode]);

  const fetchMRTAlertsWithRetry = async () => {
    try {
      const alerts = await getMRTAlerts();
      setMrtAlerts(alerts);
      retryCountRef.current = 0; // Reset retry count on success
    } catch (err: any) {
      console.error(`MRT alerts fetch attempt ${retryCountRef.current + 1} failed:`, err);
      
      if (retryCountRef.current < MAX_RETRIES) {
        retryCountRef.current++;
        const delay = 2000 * Math.pow(2, retryCountRef.current - 1); // Exponential backoff
        
        retryTimeoutRef.current = setTimeout(() => {
          fetchMRTAlertsWithRetry();
        }, delay);
      } else {
        setError(`Failed to fetch MRT alerts after ${MAX_RETRIES} attempts. Please try again later.`);
      }
    }
  };

  if (!fontsLoaded) {
    return null;
  }

  const renderMRTUpdates = () => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={styles.headerLeft}>
          <Train size={24} color="#007AFF" />
          <Text style={styles.sectionTitle}>MRT Status</Text>
        </View>
        {stationsLoading && (
          <ActivityIndicator color="#007AFF" />
        )}
      </View>
      
      {stationsError && (
        <View style={styles.errorContainer}>
          <AlertTriangle color="#EF4444" size={20} />
          <Text style={styles.errorText}>{stationsError}</Text>
        </View>
      )}
      
      {nearbyStations.map((station, index) => {
        const [next1, next2] = estimateTrainArrival(station.line);
        const distanceKm = station.distance ? (station.distance / 1000).toFixed(1) : null;

        return (
          <View key={index} style={styles.mrtCard}>
            <View style={styles.stationHeader}>
              <View>
                <Text style={styles.stationName}>{station.name}</Text>
                <Text style={styles.lineName}>{station.line}</Text>
              </View>
              {distanceKm && (
                <Text style={styles.distance}>{distanceKm}km away</Text>
              )}
            </View>
            <View style={styles.arrivalsContainer}>
              <Text style={styles.arrivalText}>Next trains: {next1}, {next2}</Text>
            </View>
          </View>
        );
      })}

      <View style={styles.alertsSection}>
        <Text style={styles.alertsTitle}>Service Alerts</Text>
        {!mrtAlerts || mrtAlerts.length === 0 ? (
          <Text style={styles.noAlerts}>✓ No service alerts</Text>
        ) : (
          Array.isArray(mrtAlerts) && mrtAlerts.map((alert, i) => (
            <View key={i} style={styles.alertCard}>
              <Text style={styles.alertLine}>{alert.Line}</Text>
              <Text style={styles.alertMessage}>{alert.Message}</Text>
            </View>
          ))
        )}
      </View>
    </View>
  );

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
      case 'SEA':
        return 'Seats Available';
      case 'SDA':
        return 'Standing';
      case 'LSD':
        return 'Limited Standing';
      default:
        return 'Unknown';
    }
  };

  const getLoadStyle = (load: string) => {
    switch (load) {
      case 'SEA':
        return styles.loadTextSeats;
      case 'SDA':
        return styles.loadTextStanding;
      case 'LSD':
        return styles.loadTextLimited;
      default:
        return {};
    }
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }>
      <Text style={styles.title}>Real-time Updates</Text>

      <View style={styles.modeSelector}>
        <TouchableOpacity
          style={[styles.modeButton, mode === 'bus' && styles.modeButtonActive]}
          onPress={() => setMode('bus')}>
          <Bus
            size={24}
            color={mode === 'bus' ? '#007AFF' : '#6B7280'}
            style={styles.modeIcon}
          />
          <Text
            style={[
              styles.modeButtonText,
              mode === 'bus' && styles.modeButtonTextActive,
            ]}>
            Bus
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeButton, mode === 'mrt' && styles.modeButtonActive]}
          onPress={() => setMode('mrt')}>
          <Train size={24} color={mode === 'mrt' ? '#007AFF' : '#6B7280'} />
          <Text style={[styles.modeButtonText, mode === 'mrt' && styles.modeButtonTextActive]}>
            MRT
          </Text>
        </TouchableOpacity>
      </View>

      {error && (
        <View style={styles.errorContainer}>
          <AlertTriangle color="#EF4444" size={24} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {mode === 'mrt' ? (
        renderMRTUpdates()
      ) : (
        <>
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
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
    padding: 20,
    paddingTop: 60,
  },
  title: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 32,
    marginBottom: 24,
    color: '#1A1A1A',
  },
  modeSelector: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  modeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    backgroundColor: 'white',
    borderRadius: 12,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  modeButtonActive: {
    backgroundColor: '#EBF5FF',
  },
  modeIcon: {
    marginRight: 4,
  },
  modeButtonText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: '#6B7280',
  },
  modeButtonTextActive: {
    color: '#007AFF',
  },
  mrtCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  stationName: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 18,
    color: '#1A1A1A'
  },
  lineName: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  stationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  distance: {
    fontFamily: 'Inter-Regular',
    fontSize: 12,
    color: '#6B7280',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  alertsSection: {
    marginTop: 24,
  },
  alertsTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 18,
    color: '#1A1A1A',
    marginBottom: 12,
  },
  noAlerts: {
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: '#10B981',
    textAlign: 'center',
    padding: 12,
    backgroundColor: '#ECFDF5',
    borderRadius: 8,
  },
  alertCard: {
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  alertLine: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 14,
    color: '#EF4444',
    marginBottom: 4,
  },
  alertMessage: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#1A1A1A',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 20,
    color: '#1A1A1A',
    marginLeft: 8,
  },
  stopsScroll: {
    marginBottom: 16,
  },
  stopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  stopButtonActive: {
    backgroundColor: '#007AFF',
  },
  stopButtonText: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 4,
  },
  stopButtonTextActive: {
    color: 'white',
  },
  busCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  busNumber: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 18,
    marginBottom: 12,
    color: '#1A1A1A',
  },
  arrivalsContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 24,
  },
  arrivalTime: {
    alignItems: 'center',
  },
  arrivalText: {
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: '#1A1A1A',
    marginBottom: 4,
  },
  loadText: {
    fontFamily: 'Inter-Regular',
    fontSize: 12,
    color: '#6B7280',
    paddingBottom: 2,
    borderBottomWidth: 2,
  },
  loadTextSeats: {
    borderBottomColor: '#22C55E', // Green
  },
  loadTextStanding: {
    borderBottomColor: '#F59E0B', // Yellow
  },
  loadTextLimited: {
    borderBottomColor: '#EF4444', // Red
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  errorText: {
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: '#EF4444',
    marginLeft: 8,
  },
  noArrivalsContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noArrivalsText: {
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: '#6B7280',
  },
});