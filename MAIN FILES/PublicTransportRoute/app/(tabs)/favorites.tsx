import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { useState, useEffect } from 'react';
import { useFonts, Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { MapPin, Star, Plus, X } from 'lucide-react-native';
import { useLocation } from '@/lib/hooks/useLocation';
import type { Location } from '@/lib/types/route';
import LocationSearch from '@/components/LocationSearch';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface FavoriteLocation {
  id: string;
  userLabel: string;
  name: string;
  latitude: number;
  longitude: number;
  address: string;
}

export default function FavoritesScreen() {
  const [favorites, setFavorites] = useState<FavoriteLocation[]>([]);
  const { location, error: locationError } = useLocation();
  const [showAddModal, setShowAddModal] = useState(false);
  const [newLocationLabel, setNewLocationLabel] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);

  const [fontsLoaded] = useFonts({
    'Inter-Regular': Inter_400Regular,
    'Inter-SemiBold': Inter_600SemiBold,
  });

  useEffect(() => {
    loadFavorites();
  }, []);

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

  const saveFavorites = async (newFavorites: FavoriteLocation[]) => {
    try {
      await AsyncStorage.setItem('@favorite_locations', JSON.stringify(newFavorites));
      setFavorites(newFavorites);
    } catch (error) {
      console.error('Error saving favorites:', error);
    }
  };

  if (!fontsLoaded) {
    return null;
  }

  const addFavorite = async () => {
    if (selectedLocation && newLocationLabel) {
      const newFavorite: FavoriteLocation = {
        id: Date.now().toString(),
        userLabel: newLocationLabel,
        name: selectedLocation.name || '',
        latitude: selectedLocation.latitude,
        longitude: selectedLocation.longitude,
        address: selectedLocation.address || '',
      };
      
      const newFavorites = [...favorites, newFavorite];
      await saveFavorites(newFavorites);
      
      setShowAddModal(false);
      setNewLocationLabel('');
      setSelectedLocation(null);
    }
  };

  const removeFavorite = async (id: string) => {
    const newFavorites = favorites.filter(fav => fav.id !== id);
    await saveFavorites(newFavorites);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Favorite Locations</Text>

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => setShowAddModal(true)}>
        <Plus size={24} color="white" />
        <Text style={styles.addButtonText}>Add New Location</Text>
      </TouchableOpacity>

      <ScrollView style={styles.favoritesList}>
        {favorites.map(favorite => (
          <View key={favorite.id} style={styles.favoriteCard}>
            <View style={styles.favoriteHeader}>
              <View style={styles.favoriteInfo}>
                <Star size={20} color="#F59E0B" />
                <View>
                  <Text style={styles.userLabel}>{favorite.userLabel}</Text>
                  <Text style={styles.locationName}>{favorite.name}</Text>
                  <Text style={styles.locationAddress}>{favorite.address}</Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => removeFavorite(favorite.id)}
                style={styles.removeButton}>
                <X size={20} color="#6B7280" />
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      {showAddModal && (
        <View style={styles.modal}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Add New Location</Text>
            <TextInput
              style={styles.nameInput}
              placeholder="Location Label (e.g., Home, Work)"
              value={newLocationLabel}
              onChangeText={setNewLocationLabel}
            />
            <View style={styles.searchContainer}>
              <LocationSearch
                placeholder="Search for a location"
                onLocationSelect={(location) => setSelectedLocation(location)}
              />
            </View>
            {selectedLocation && (
              <View style={styles.selectedLocationContainer}>
                <Text style={styles.selectedLocationLabel}>Selected Location:</Text>
                <Text style={styles.selectedLocationText}>
                  {selectedLocation.name}
                </Text>
                {selectedLocation.address && (
                  <Text style={styles.selectedLocationAddress}>
                    {selectedLocation.address}
                  </Text>
                )}
              </View>
            )}
            <TouchableOpacity
              style={[
                styles.modalButton,
                (!selectedLocation || !newLocationLabel) && styles.modalButtonDisabled,
              ]}
              onPress={addFavorite}
              disabled={!selectedLocation || !newLocationLabel}>
              <Text style={styles.modalButtonText}>Add to Favorites</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => {
                setShowAddModal(false);
                setNewLocationLabel('');
                setSelectedLocation(null);
              }}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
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
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
  },
  addButtonText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: 'white',
    marginLeft: 8,
  },
  favoritesList: {
    flex: 1,
  },
  favoriteCard: {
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
  favoriteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  favoriteInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
    gap: 12,
  },
  userLabel: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 18,
    color: '#1A1A1A',
  },
  locationName: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  locationAddress: {
    fontFamily: 'Inter-Regular',
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 2,
  },
  removeButton: {
    padding: 4,
  },
  modal: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 20,
    width: '100%',
    maxWidth: 400,
  },
  modalTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 20,
    marginBottom: 16,
    color: '#1A1A1A',
    textAlign: 'center',
  },
  nameInput: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    marginBottom: 16,
  },
  searchContainer: {
    marginBottom: 16,
  },
  selectedLocationContainer: {
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  selectedLocationLabel: {
    fontFamily: 'Inter-Regular',
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  selectedLocationText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 14,
    color: '#1A1A1A',
  },
  selectedLocationAddress: {
    fontFamily: 'Inter-Regular',
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  modalButton: {
    backgroundColor: '#007AFF',
    padding: 16,
    borderRadius: 8,
    marginTop: 8,
  },
  modalButtonDisabled: {
    backgroundColor: '#A0A0A0',
  },
  modalButtonText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
  },
  cancelButton: {
    padding: 16,
    marginTop: 8,
  },
  cancelButtonText: {
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
  },
});