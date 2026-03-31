import { View, Text, StyleSheet } from 'react-native';
import { Bus, Brain as Train, Scaling as Walking, Clock, Navigation, DollarSign } from 'lucide-react-native';
import type { RouteStep as RouteStepType } from '@/lib/types/route';

interface RouteStepProps {
  step: RouteStepType;
}

export default function RouteStep({ step }: RouteStepProps) {
  const getStepIcon = () => {
    switch (step.type) {
      case 'bus':
        return <Bus size={20} color="#007AFF" />;
      case 'mrt':
        return <Train size={20} color="#007AFF" />;
      case 'walk':
        return <Walking size={20} color="#007AFF" />;
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>{getStepIcon()}</View>
      <View style={styles.content}>
        <Text style={styles.instructions}>{step.instructions}</Text>
        <View style={styles.detailsContainer}>
          <View style={styles.detail}>
            <Clock size={14} color="#6B7280" />
            <Text style={styles.detailText}>{step.duration} min</Text>
          </View>
          <View style={styles.detail}>
            <Navigation size={14} color="#6B7280" />
            <Text style={styles.detailText}>{step.distance.toFixed(1)} km</Text>
          </View>
          {step.type !== 'walk' && (
            <View style={styles.detail}>
              <DollarSign size={14} color="#007AFF" />
              <Text style={[styles.detailText, styles.fareText]}>
                ${step.fare.toFixed(2)}
              </Text>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  iconContainer: {
    width: 32,
    alignItems: 'center',
  },
  content: {
    flex: 1,
    marginLeft: 12,
  },
  instructions: {
    fontFamily: 'Inter-Regular',
    fontSize: 16,
    color: '#1A1A1A',
    marginBottom: 8,
  },
  detailsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  detail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailText: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#6B7280',
  },
  fareText: {
    color: '#007AFF',
    fontFamily: 'Inter-SemiBold',
  },
});