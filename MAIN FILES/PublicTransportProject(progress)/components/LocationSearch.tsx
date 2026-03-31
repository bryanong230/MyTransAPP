import { useState, useEffect } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  ViewStyle,
} from 'react-native';
import { Search, MapPin, Star } from 'lucide-react-native';
import { OneMapService } from '@/lib/services/oneMapService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Location } from '@/lib/types/route';
import { useFocusEffect } from 'expo-router';

interface LocationSearchProps {
  onLocationSelect: (location: Location) => void;
  placeholder?: string;
  containerStyle?: ViewStyle;
}

interface FavoriteLocation {
  id: string;
  userLabel: string;
  name: string;
  latitude: number;
  longitude: number;
  address: string;
}

export default function LocationSearch({
  onLocationSelect,
  placeholder = 'Search for a location',
  containerStyle,
}: LocationSearchProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<FavoriteLocation[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);

  // Set up polling for favorites updates
  useEffect(() => {
    const checkFavorites = async () => {
      try {
        const stored = await AsyncStorage.getItem('@favorite_locations');
        if (stored) {
          const parsedFavorites = JSON.parse(stored);
          // Only update state if the favorites have actually changed
          if (JSON.stringify(parsedFavorites) !== JSON.stringify(favorites)) {
            setFavorites(parsedFavorites);
          }
        }
      } catch (error) {
        console.error('Error checking favorites:', error);
      }
    };

    // Check immediately
    checkFavorites();

    // Set up interval to check every second
    const interval = setInterval(checkFavorites, 1000);

    // Cleanup interval on unmount
    return () => clearInterval(interval);
  }, [favorites]);

  // Load favorites when screen comes into focus
  useFocusEffect(() => {
    loadFavorites();
  });

  const loadFavorites = async () => {
    try {
      const stored = await AsyncStorage.getItem('@favorite_locations');
      if (stored) {
        setFavorites(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Error loading favorites:', error);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const results = await OneMapService.searchLocation(searchQuery);
      setSearchResults(results.results || []);
    } catch (err) {
      setError('Failed to search location');
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectLocation = (location: any) => {
    const locationName = location.BUILDING || location.SEARCHVAL.split(',')[0];
    const lat = parseFloat(location.LATITUDE);
const lng = parseFloat(location.LONGITUDE);

if (isNaN(lat) || isNaN(lng)) {
  setError('Location data is incomplete or invalid');
  return;
}

const selectedLocation = {
  name: locationName,
  address: location.ADDRESS,
  latitude: lat,
  longitude: lng,
};

    
    onLocationSelect(selectedLocation);
    setSearchQuery('');
    setSearchResults([]);
    setShowDropdown(false);
  };

  const handleSelectFavorite = (favorite: FavoriteLocation) => {
    const selectedLocation = {
      name: favorite.name,
      address: favorite.address,
      latitude: favorite.latitude,
      longitude: favorite.longitude,
    };
    
    onLocationSelect(selectedLocation);
    setSearchQuery('');
    setSearchResults([]);
    setShowDropdown(false);
  };

  const handleFocus = () => {
    setShowDropdown(true);
    loadFavorites(); // Reload favorites when input is focused
  };

  const handleChangeText = (text: string) => {
    setSearchQuery(text);
    if (text.trim()) {
      handleSearch();
    } else {
      setSearchResults([]);
    }
  };

  const filteredFavorites = favorites.filter(favorite => 
    !searchQuery.trim() || 
    favorite.userLabel.toLowerCase().includes(searchQuery.toLowerCase()) ||
    favorite.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    favorite.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <View style={[styles.container, containerStyle]}>
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.input}
          value={searchQuery}
          onChangeText={handleChangeText}
          placeholder={placeholder}
          onFocus={handleFocus}
          returnKeyType="search"
        />
        <TouchableOpacity
          style={styles.searchButton}
          onPress={handleSearch}
          disabled={loading}>
          {loading ? (
            <ActivityIndicator color="white" size="small" />
          ) : (
            <Search color="white" size={20} />
          )}
        </TouchableOpacity>
      </View>

      {error && <Text style={styles.errorText}>{error}</Text>}

      {showDropdown && (
        <ScrollView style={styles.dropdownContainer}>
          {/* Always show favorites section if there are favorites */}
          {filteredFavorites.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Favorites</Text>
              {filteredFavorites.map((favorite) => (
                <TouchableOpacity
                  key={favorite.id}
                  style={styles.dropdownItem}
                  onPress={() => handleSelectFavorite(favorite)}>
                  <Star size={16} color="#F59E0B" />
                  <View style={styles.locationTextContainer}>
                    <Text style={styles.locationTitle}>{favorite.userLabel}</Text>
                    <Text style={styles.locationSubtitle}>{favorite.address}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Show search results if there's a search query */}
          {searchResults.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Search Results</Text>
              {searchResults.map((result, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.dropdownItem}
                  onPress={() => handleSelectLocation(result)}>
                  <MapPin size={16} color="#6B7280" />
                  <View style={styles.locationTextContainer}>
                    <Text style={styles.locationTitle}>
                      {result.BUILDING || result.SEARCHVAL.split(',')[0]}
                    </Text>
                    <Text style={styles.locationSubtitle}>{result.ADDRESS}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Show no results message when appropriate */}
          {searchQuery.trim() && filteredFavorites.length === 0 && searchResults.length === 0 && (
            <Text style={styles.noResultsText}>No locations found</Text>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    position: 'relative',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    height: 44,
    backgroundColor: 'white',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    fontFamily: 'Inter-Regular',
  },
  searchButton: {
    width: 44,
    height: 44,
    backgroundColor: '#007AFF',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dropdownContainer: {
    position: 'absolute',
    top: 52,
    left: 0,
    right: 0,
    maxHeight: 300,
    backgroundColor: 'white',
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    zIndex: 1000,
  },
  section: {
    paddingVertical: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontFamily: 'Inter-SemiBold',
    color: '#6B7280',
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F9FAFB',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
    gap: 12,
  },
  locationTextContainer: {
    flex: 1,
  },
  locationTitle: {
    fontSize: 14,
    fontFamily: 'Inter-SemiBold',
    color: '#1A1A1A',
  },
  locationSubtitle: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: '#6B7280',
    marginTop: 2,
  },
  errorText: {
    color: '#EF4444',
    fontSize: 14,
    marginTop: 8,
    fontFamily: 'Inter-Regular',
  },
  noResultsText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: '#6B7280',
    textAlign: 'center',
    padding: 16,
  },
});