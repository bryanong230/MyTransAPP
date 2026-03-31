// lib/services/mrtEstimator.ts
const LTA_API_KEY = process.env.EXPO_PUBLIC_LTA_API_KEY;

const headways: Record<string, { peak: number; offPeak: number }> = {
  'North-South': { peak: 3, offPeak: 5 },
  'East-West': { peak: 3, offPeak: 5 },
  'Downtown': { peak: 2, offPeak: 4 },
  'Circle': { peak: 3, offPeak: 6 },
  'Thomson-East Coast': { peak: 3, offPeak: 6 },
};

function isPeakHour(): boolean {
  const now = new Date();
  const hour = now.getHours();
  const day = now.getDay();

  return (
    (day >= 1 && day <= 5 && hour >= 7 && hour <= 9) ||
    (day >= 1 && day <= 5 && hour >= 17 && hour <= 20)
  );
}

export const estimateTrainArrival = (line: string) => {
  const status = isPeakHour() ? 'peak' : 'offPeak';
  const base = headways[line];
  if (!base) return ['~3 mins', '~7 mins'];

  return [`~${base[status]} mins`, `~${base[status] + 3} mins`];
};

export const getMRTAlerts = async () => {
  try {
    const response = await fetch(
      'http://datamall2.mytransport.sg/ltaodataservice/TrainServiceAlerts',
      {
        headers: {
          AccountKey: LTA_API_KEY!,
          accept: 'application/json',
        },
      }
    );
    const data = await response.json();
    return data.value || [];
  } catch (error) {
    console.error('Error fetching MRT alerts:', error);
    return [];
  }
};
