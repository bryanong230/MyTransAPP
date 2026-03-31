import { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type CommuterGroup = 'Adult' | 'Workfare' | 'Person with Disabilities' | 'Senior Citizen' | 'Student';

const STORAGE_KEY = '@commuter_group';

export function useCommuterGroup() {
  const [group, setGroup] = useState<CommuterGroup>('Adult');

  useEffect(() => {
    loadStoredGroup();
  }, []);

  const loadStoredGroup = async () => {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        setGroup(stored as CommuterGroup);
      }
    } catch (error) {
      console.error('Error loading commuter group:', error);
    }
  };

  const saveGroup = async (newGroup: CommuterGroup) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, newGroup);
      setGroup(newGroup);
    } catch (error) {
      console.error('Error saving commuter group:', error);
    }
  };

  return { group, saveGroup };
}