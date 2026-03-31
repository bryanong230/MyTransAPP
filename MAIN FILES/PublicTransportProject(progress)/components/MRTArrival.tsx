import { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { estimateTrainArrival, getMRTAlerts } from '@/lib/services/mrtEstimator';

const testStations = [
  { name: 'Dhoby Ghaut', line: 'North-South' },
  { name: 'Bugis', line: 'Downtown' },
  { name: 'Paya Lebar', line: 'Circle' },
];

export default function MRTArrival() {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAlerts = async () => {
      const data = await getMRTAlerts();
      setAlerts(data);
      setLoading(false);
    };
    fetchAlerts();
  }, []);

  if (loading) return <ActivityIndicator size="large" />;

  return (
    <View style={styles.container}>
      {testStations.map((station, index) => {
        const [next1, next2] = estimateTrainArrival(station.line);
        return (
          <View key={index} style={styles.item}>
            <Text style={styles.station}>{station.name}</Text>
            <Text style={styles.line}>{station.line} Line</Text>
            <Text style={styles.arrival}>Next Trains: {next1}, {next2}</Text>
          </View>
        );
      })}

      <Text style={styles.alertTitle}>Service Alerts</Text>
      {alerts.length === 0 ? (
        <Text style={styles.ok}>✅ No service alerts</Text>
      ) : (
        alerts.map((alert, i) => (
          <View key={i} style={styles.alertBox}>
            <Text style={styles.alertLine}>{alert.Line}</Text>
            <Text>{alert.Message}</Text>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 10,
  },
  item: {
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderColor: '#ccc',
  },
  station: {
    fontWeight: '600',
    fontSize: 16,
  },
  line: {
    color: '#888',
    fontStyle: 'italic',
  },
  arrival: {
    marginTop: 4,
    color: '#555',
  },
  alertTitle: {
    marginTop: 20,
    fontWeight: 'bold',
    fontSize: 16,
  },
  alertBox: {
    marginTop: 6,
    padding: 6,
    backgroundColor: '#ffe4e1',
    borderRadius: 6,
  },
  alertLine: {
    fontWeight: '600',
  },
  ok: {
    color: 'green',
    marginTop: 8,
    fontStyle: 'italic',
  },
});
