/*import { View, Text, StyleSheet } from 'react-native';
import { Clock, Navigation } from 'lucide-react-native';
import type { Route } from '@/lib/types/route';
import RouteStep from './RouteStep';

interface RouteCardProps {
  route: Route;
  index: number;
}

export default function RouteCard({ route, index }: RouteCardProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Route {index + 1}</Text>
        <View style={styles.stats}>
          <View style={styles.stat}>
            <Clock size={16} color="#6B7280" />
            <Text style={styles.statText}>{route.totalDuration} min</Text>
          </View>
          <View style={styles.stat}>
            <Navigation size={16} color="#6B7280" />
            <Text style={styles.statText}>{route.totalDistance.toFixed(1)} km</Text>
          </View>
          <Text style={styles.fareText}>${route.totalFare.toFixed(2)}</Text>
        </View>
      </View>
      <View style={styles.steps}>
        {route.steps.map((step, stepIndex) => (
          <RouteStep key={stepIndex} step={step} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 18,
    color: '#1A1A1A',
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#6B7280',
  },
  fareText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 14,
    color: '#007AFF',
  },
  steps: {
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    paddingTop: 12,
  },
});*/

import { View, Text, StyleSheet } from 'react-native';
import { Clock, Navigation } from 'lucide-react-native';
import type { Route } from '@/lib/types/route';
import RouteStep from './RouteStep';
import type { EnhancedRoute } from '@/lib/services/routeService'; // NEW

interface RouteCardProps {
  route: EnhancedRoute; // UPDATED
  index: number;
}

interface RouteCardProps {
  route: Route;
  index: number;
}

export default function RouteCard({ route, index }: RouteCardProps) {
  return (
    <View style={[styles.container, route.recommended && styles.recommended]}>
      {route.recommended && (
        <Text style={styles.recommendedLabel}>Recommended</Text>
      )}
      <View style={styles.header}>
        <Text style={styles.title}>Route {index + 1}</Text>
        <View style={styles.stats}>
          <View style={styles.stat}>
            <Clock size={16} color="#6B7280" />
            <Text style={styles.statText}>{route.totalDuration} min</Text>
          </View>
          <View style={styles.stat}>
            <Navigation size={16} color="#6B7280" />
            <Text style={styles.statText}>{route.totalDistance.toFixed(1)} km</Text>
          </View>
          <Text style={styles.fareText}>${route.totalFare.toFixed(2)}</Text>
        </View>
      </View>
      <View style={styles.steps}>
        {route.steps.map((step, stepIndex) => (
          <RouteStep key={stepIndex} step={step} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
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
  recommended: {
    borderColor: '#007AFF',
    borderWidth: 2,
  },
  recommendedLabel: {
    alignSelf: 'flex-start',
    backgroundColor: '#007AFF',
    color: 'white',
    fontSize: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    fontFamily: 'Inter-SemiBold',
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 18,
    color: '#1A1A1A',
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontFamily: 'Inter-Regular',
    fontSize: 14,
    color: '#6B7280',
  },
  fareText: {
    fontFamily: 'Inter-SemiBold',
    fontSize: 14,
    color: '#007AFF',
  },
  steps: {
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    paddingTop: 12,
  },
});
