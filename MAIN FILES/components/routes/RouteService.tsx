import type { Route, RouteSearchParams, RouteStep } from '@/lib/types/route';
import { LTAService } from '@/lib/services/ltaService';
import mrtStations from '@/lib/data/mrt_stations_with_coordinates.json';
import { BusRouteService } from '@/lib/services/busRoutesService';

export interface EnhancedRoute extends Route {
  recommended?: boolean;
}

const mrtColors: Record<string, string> = {
  'NS': '#D42E12',
  'EW': '#009645',
  'NE': '#9900AA',
  'CC': '#FA9E0D',
  'DT': '#005EC4',
  'TE': '#784008',
};

function haversine(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function getNearestMRT(lat: number, lng: number) {
  return mrtStations.reduce((nearest, station) => {
    const dist = haversine(lat, lng, station.latitude, station.longitude);
    return dist < nearest.dist ? { ...station, dist } : nearest;
  }, { ...mrtStations[0], dist: Infinity });
}

function getInterchangeMRT(origin: any, destination: any) {
  const sharedLines = origin.lines.filter((line: string) => destination.lines.includes(line));
  if (sharedLines.length > 0) {
    return null;
  }
  for (const originLine of origin.lines) {
    for (const destLine of destination.lines) {
      const interchange = mrtStations.find(
        (station) => station.lines.includes(originLine) && station.lines.includes(destLine)
      );
      if (interchange) return interchange;
    }
  }
  return null;
}

export const RouteService = {
  searchRoutes: async ({ origin, destination, priority = 'time' }: RouteSearchParams): Promise<EnhancedRoute[]> => {
    const distance = haversine(origin.latitude, origin.longitude, destination.latitude, destination.longitude);
    const walkDuration = Math.round(distance * 12);

    const walkRoute: Route = {
      id: 'walk',
      totalDuration: walkDuration,
      totalDistance: distance,
      totalFare: 0,
      steps: [
        {
          type: 'walk',
          duration: walkDuration,
          distance,
          fare: 0,
          color: '#FFFFFF',
          instructions: `Walk from ${origin.name} to ${destination.name}`,
          path: [
            { latitude: origin.latitude, longitude: origin.longitude },
            { latitude: destination.latitude, longitude: destination.longitude },
          ]
        }
      ]
    };

    const originMRT = getNearestMRT(origin.latitude, origin.longitude);
    const destinationMRT = getNearestMRT(destination.latitude, destination.longitude);
    const interchange = getInterchangeMRT(originMRT, destinationMRT);

    const walkToMRT: RouteStep = {
      type: 'walk',
      instructions: `Walk to ${originMRT.name} MRT`,
      duration: 7,
      distance: haversine(origin.latitude, origin.longitude, originMRT.latitude, originMRT.longitude),
      fare: 0,
      color: '#FFFFFF',
      path: [
        { latitude: origin.latitude, longitude: origin.longitude },
        { latitude: originMRT.latitude, longitude: originMRT.longitude }
      ]
    };

    const walkFromMRT: RouteStep = {
      type: 'walk',
      instructions: `Walk from ${destinationMRT.name} to ${destination.name}`,
      duration: 7,
      distance: haversine(destination.latitude, destination.longitude, destinationMRT.latitude, destinationMRT.longitude),
      fare: 0,
      color: '#FFFFFF',
      path: [
        { latitude: destinationMRT.latitude, longitude: destinationMRT.longitude },
        { latitude: destination.latitude, longitude: destination.longitude }
      ]
    };

    const mrtSteps: RouteStep[] = [];
    if (interchange) {
      mrtSteps.push({
        type: 'mrt',
        instructions: `Take MRT from ${originMRT.name} to ${interchange.name}`,
        duration: 10,
        distance: haversine(originMRT.latitude, originMRT.longitude, interchange.latitude, interchange.longitude),
        fare: 0.6,
        color: mrtColors[originMRT.lines[0]],
        path: [
          { latitude: originMRT.latitude, longitude: originMRT.longitude },
          { latitude: interchange.latitude, longitude: interchange.longitude }
        ]
      });
      mrtSteps.push({
        type: 'mrt',
        instructions: `Change lines and continue to ${destinationMRT.name}`,
        duration: 10,
        distance: haversine(interchange.latitude, interchange.longitude, destinationMRT.latitude, destinationMRT.longitude),
        fare: 0.6,
        color: mrtColors[destinationMRT.lines[0]],
        path: [
          { latitude: interchange.latitude, longitude: interchange.longitude },
          { latitude: destinationMRT.latitude, longitude: destinationMRT.longitude }
        ]
      });
    } else {
      mrtSteps.push({
        type: 'mrt',
        instructions: `Take MRT from ${originMRT.name} to ${destinationMRT.name}`,
        duration: 18,
        distance: haversine(originMRT.latitude, originMRT.longitude, destinationMRT.latitude, destinationMRT.longitude),
        fare: 1.2,
        color: mrtColors[originMRT.lines[0]],
        path: [
          { latitude: originMRT.latitude, longitude: originMRT.longitude },
          { latitude: destinationMRT.latitude, longitude: destinationMRT.longitude }
        ]
      });
    }

    const mrtRoute: Route = {
      id: 'mrt',
      totalDuration: walkToMRT.duration + walkFromMRT.duration + mrtSteps.reduce((a, b) => a + b.duration, 0),
      totalDistance: walkToMRT.distance + walkFromMRT.distance + mrtSteps.reduce((a, b) => a + b.distance, 0),
      totalFare: mrtSteps.reduce((a, b) => a + b.fare!, 0),
      steps: [walkToMRT, ...mrtSteps, walkFromMRT]
    };

    const originStops = await LTAService.getNearbyBusStops(origin.latitude, origin.longitude);
    const destStops = await LTAService.getNearbyBusStops(destination.latitude, destination.longitude);
    const originStop = originStops[0];
    const destStop = destStops[0];

    const busRoutes = await LTAService.getBusRoutes();
    const routeMatch = busRoutes.find(route => route.BusStopCode === originStop.BusStopCode);
    if (!routeMatch) throw new Error('No matching bus route found for origin stop');

    const busPath = await BusRouteService.getBusRoutePath(routeMatch.ServiceNo, routeMatch.Direction);
    const hasValidPath = busPath && busPath.length >= 2 && busPath.every(p => !isNaN(p.latitude) && !isNaN(p.longitude));
    const finalBusPath = hasValidPath ? busPath : [
      { latitude: originStop.Latitude, longitude: originStop.Longitude },
      { latitude: destStop.Latitude, longitude: destStop.Longitude }
    ];

    const walkToBus: RouteStep = {
      type: 'walk',
      instructions: `Walk to ${originStop.Description} Bus Stop`,
      duration: 5,
      distance: haversine(origin.latitude, origin.longitude, originStop.Latitude, originStop.Longitude),
      fare: 0,
      color: '#FFFFFF',
      path: [
        { latitude: origin.latitude, longitude: origin.longitude },
        { latitude: originStop.Latitude, longitude: originStop.Longitude }
      ]
    };

    const busStep: RouteStep = {
      type: 'bus',
      instructions: `Take Bus ${routeMatch.ServiceNo} from ${originStop.Description} to ${destStop.Description}`,
      duration: 20,
      distance: haversine(originStop.Latitude, originStop.Longitude, destStop.Latitude, destStop.Longitude),
      fare: 0.98,
      color: '#000000',
      path: finalBusPath
    };

    const walkFromBus: RouteStep = {
      type: 'walk',
      instructions: `Walk to ${destination.name}`,
      duration: 5,
      distance: haversine(destStop.Latitude, destStop.Longitude, destination.latitude, destination.longitude),
      fare: 0,
      color: '#FFFFFF',
      path: [
        { latitude: destStop.Latitude, longitude: destStop.Longitude },
        { latitude: destination.latitude, longitude: destination.longitude }
      ]
    };

    const busRoute: Route = {
      id: 'bus',
      totalDuration: walkToBus.duration + busStep.duration + walkFromBus.duration,
      totalDistance: walkToBus.distance + busStep.distance + walkFromBus.distance,
      totalFare: busStep.fare!,
      steps: [walkToBus, busStep, walkFromBus]
    };

    const all = [walkRoute, mrtRoute, busRoute];
    const scored = all.map(route => {
      const walkTime = route.steps.filter(s => s.type === 'walk').reduce((a, b) => a + b.duration, 0);
      const score = priority === 'cost' ? route.totalFare + walkTime / 10 : route.totalDuration;
      return { ...route, score };
    });

    const sorted = scored.sort((a, b) => a.score - b.score).map((r, i) => {
      const { score, ...rest } = r;
      return { ...rest, recommended: i === 0 };
    });

    return sorted;
  }
};



