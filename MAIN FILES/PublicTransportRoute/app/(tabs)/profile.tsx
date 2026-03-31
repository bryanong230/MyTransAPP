import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useFonts, Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { useCommuterGroup, CommuterGroup } from '@/lib/hooks/useCommuterGroup';

export default function ProfileScreen() {
  const [showGroupSelector, setShowGroupSelector] = useState(false);
  const router = useRouter();
  const { group, saveGroup } = useCommuterGroup();

  const [fontsLoaded] = useFonts({
    'Inter-Regular': Inter_400Regular,
    'Inter-SemiBold': Inter_600SemiBold,
  });

  if (!fontsLoaded) {
    return null;
  }

  const groups: CommuterGroup[] = [
    'Adult',
    'Workfare',
    'Person with Disabilities',
    'Senior Citizen',
    'Student',
  ];

  const handleGroupChange = async (newGroup: CommuterGroup) => {
    setShowGroupSelector(false);
    if (newGroup !== group) {
      await saveGroup(newGroup);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profile</Text>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Commuter Group</Text>
        <TouchableOpacity
          style={styles.groupButton}
          onPress={() => setShowGroupSelector(true)}>
          <Text style={styles.groupButtonText}>{group}</Text>
        </TouchableOpacity>
      </View>

      {showGroupSelector && (
        <View style={styles.modal}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Select Commuter Group</Text>
            {groups.map((g) => (
              <TouchableOpacity
                key={g}
                style={[
                  styles.groupOption,
                  g === group && styles.groupOptionSelected,
                ]}
                onPress={() => handleGroupChange(g)}>
                <Text
                  style={[
                    styles.groupOptionText,
                    g === group && styles.groupOptionTextSelected,
                  ]}>
                  {g}
                </Text>
              </TouchableOpacity>
            ))}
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
  section: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 18,
    marginBottom: 12,
    color: '#1A1A1A',
  },
  groupButton: {
    backgroundColor: '#F0F2F5',
    padding: 12,
    borderRadius: 8,
  },
  groupButtonText: {
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: '#1A1A1A',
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
  groupOption: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 8,
    backgroundColor: '#F0F2F5',
  },
  groupOptionSelected: {
    backgroundColor: '#007AFF',
  },
  groupOptionText: {
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: '#1A1A1A',
    textAlign: 'center',
  },
  groupOptionTextSelected: {
    color: 'white',
  },
});