import { API_CONFIG } from '../api/config';

const MAX_RETRIES = 3;
const RETRY_DELAY = 2000; // 2 seconds

const headways: Record<string, { peak: number; offPeak: number }> = {
  'North-South Line': { peak: 3, offPeak: 5 },
  'East-West Line': { peak: 3, offPeak: 5 },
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

async function fetchWithRetry(retryCount = 0): Promise<any[]> {
  try {
    const response = await fetch(
      'https://datamall2.mytransport.sg/ltaodataservice/TrainServiceAlerts',
      {
        headers: {
          AccountKey: API_CONFIG.LTA_API_KEY!,
          accept: 'application/json',
        },
      }
    );
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return Array.isArray(data.value) ? data.value : [];
  } catch (error) {
    console.error(`MRT alerts fetch attempt ${retryCount + 1} failed:`, error);
    
    if (retryCount < MAX_RETRIES) {
      // Exponential backoff
      const delay = RETRY_DELAY * Math.pow(2, retryCount);
      await new Promise(resolve => setTimeout(resolve, delay));
      return fetchWithRetry(retryCount + 1);
    }
    
    throw error;
  }
}

export const getMRTAlerts = async () => {
  try {
    return await fetchWithRetry();
  } catch (error: any) {
    console.error('All MRT alert fetch attempts failed:', error);
    return [{
      Line: 'System',
      Message: `Unable to fetch service alerts: ${error.message}. Please try again later.`
    }];
  }
};