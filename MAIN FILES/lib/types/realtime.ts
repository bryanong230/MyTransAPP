export interface BusArrival {
  ServiceNo: string;
  NextBus: {
    EstimatedArrival: string;
    Load: string;
  };
  NextBus2: {
    EstimatedArrival: string;
    Load: string;
  };
  NextBus3: {
    EstimatedArrival: string;
    Load: string;
  };
}

export interface BusStop {
  BusStopCode: string;
  Description: string;
  Latitude: number;
  Longitude: number;
}