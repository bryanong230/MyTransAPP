import { FARE_DATA } from '@/constants/fares';

export function calculateFare(distance: number, mode: 'bus' | 'mrt', group: string = 'Adult', isPeakHour: boolean = true): number {
  // Map the group names to match the fare data structure
  const groupMapping: { [key: string]: string } = {
    'Person with Disabilities': 'PersonWithDisabilities',
    'Senior Citizen': 'SeniorCitizen',
  };

  const mappedGroup = groupMapping[group] || group;

  const fareTable = mode === 'mrt' 
    ? FARE_DATA.mrt[mappedGroup as keyof typeof FARE_DATA.mrt]?.[isPeakHour ? 'peak' : 'offPeak'] 
    : FARE_DATA.bus[mappedGroup as keyof typeof FARE_DATA.bus];

  if (!fareTable) {
    console.warn(`No fare table found for group: ${group}, mode: ${mode}`);
    return 0;
  }

  // Find the appropriate fare tier based on distance
  for (const tier of fareTable) {
    const range = tier.distance.toLowerCase();
    
    if (range.startsWith('up to')) {
      const maxDist = parseFloat(range.match(/\d+\.?\d*/)?.[0] || '0');
      if (distance <= maxDist) {
        return parseFloat(tier.fare.replace('$', ''));
      }
    } else if (range.includes('over')) {
      const minDist = parseFloat(range.match(/\d+\.?\d*/)?.[0] || '0');
      if (distance > minDist) {
        return parseFloat(tier.fare.replace('$', ''));
      }
    } else {
      // Extract both numbers from the range (e.g., "17.3km - 18.2km")
      const numbers = range.match(/\d+\.?\d*/g);
      if (numbers && numbers.length === 2) {
        const min = parseFloat(numbers[0]);
        const max = parseFloat(numbers[1]);
        
        // Check if distance falls within this range (inclusive)
        if (distance > min - 0.1 && distance <= max) { // Added small tolerance for floating point comparison
          return parseFloat(tier.fare.replace('$', ''));
        }
      }
    }
  }

  // If no exact match is found, find the appropriate range
  for (const tier of fareTable) {
    const range = tier.distance.toLowerCase();
    const numbers = range.match(/\d+\.?\d*/g);
    
    if (numbers) {
      if (range.startsWith('up to')) {
        const maxDist = parseFloat(numbers[0]);
        if (distance <= maxDist) {
          return parseFloat(tier.fare.replace('$', ''));
        }
      } else if (range.includes('over')) {
        const minDist = parseFloat(numbers[0]);
        if (distance > minDist) {
          return parseFloat(tier.fare.replace('$', ''));
        }
      } else if (numbers.length === 2) {
        const min = parseFloat(numbers[0]);
        const max = parseFloat(numbers[1]);
        if (distance > min - 0.1 && distance <= max) {
          return parseFloat(tier.fare.replace('$', ''));
        }
      }
    }
  }

  // If still no match found, return the fare for the highest distance range
  return parseFloat(fareTable[fareTable.length - 1].fare.replace('$', ''));
}

export function isPeakHour(date: Date = new Date()): boolean {
  const hour = date.getHours();
  const minutes = date.getMinutes();
  const time = hour * 100 + minutes; // Convert to HHMM format

  // Off-peak is before 7:45 AM on weekdays (except public holidays)
  const isWeekday = date.getDay() >= 1 && date.getDay() <= 5;
  const isBeforeOffPeakCutoff = time < 745;

  // If it's a weekday and before 7:45 AM, it's off-peak
  // Otherwise, it's peak time
  return !(isWeekday && isBeforeOffPeakCutoff);
}