export type MapProviderId = 'openstreetmap' | 'google_maps' | 'mapbox';

export interface MapProviderConfig {
  id: MapProviderId;
  label: string;
  attribution: string;
  supportsDirections: boolean;
}

export interface MapProviderAdapter {
  config: MapProviderConfig;
  getDirectionsUrl: (lat: number, lng: number, label: string) => string;
  getStaticPreviewLabel: (city: string) => string;
}

class OpenStreetMapAdapter implements MapProviderAdapter {
  config: MapProviderConfig = {
    id: 'openstreetmap',
    label: 'OpenStreetMap (Civic Ward Layer)',
    attribution: 'OpenStreetMap Contributors · BBMP Ward GIS Boundary Layer',
    supportsDirections: true,
  };
  getDirectionsUrl(lat: number, lng: number): string {
    return `https://www.openstreetmap.org/directions?to=${lat.toFixed(5)}%2C${lng.toFixed(5)}`;
  }
  getStaticPreviewLabel(city: string): string {
    return `${city} Ward Grid · OpenStreetMap Adapter`;
  }
}

class GoogleMapsAdapter implements MapProviderAdapter {
  config: MapProviderConfig = {
    id: 'google_maps',
    label: 'Google Maps Platform (Ready)',
    attribution: 'Google Maps Platform Adapter · Ready for API key configuration',
    supportsDirections: true,
  };
  getDirectionsUrl(lat: number, lng: number): string {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(5)},${lng.toFixed(5)}`;
  }
  getStaticPreviewLabel(city: string): string {
    return `${city} Ward Grid · Google Maps Adapter`;
  }
}

class MapboxAdapter implements MapProviderAdapter {
  config: MapProviderConfig = {
    id: 'mapbox',
    label: 'Mapbox Vector Tiles (Ready)',
    attribution: 'Mapbox Civic Vector Adapter · Configurable in Admin Settings',
    supportsDirections: true,
  };
  getDirectionsUrl(lat: number, lng: number): string {
    return `https://www.openstreetmap.org/?mlat=${lat.toFixed(5)}&mlon=${lng.toFixed(5)}#map=16/${lat.toFixed(5)}/${lng.toFixed(5)}`;
  }
  getStaticPreviewLabel(city: string): string {
    return `${city} Ward Grid · Mapbox Adapter`;
  }
}

const ADAPTERS: Record<MapProviderId, MapProviderAdapter> = {
  openstreetmap: new OpenStreetMapAdapter(),
  google_maps: new GoogleMapsAdapter(),
  mapbox: new MapboxAdapter(),
};

export function getMapProvider(id: MapProviderId = 'openstreetmap'): MapProviderAdapter {
  return ADAPTERS[id] ?? ADAPTERS.openstreetmap;
}

export const ALL_MAP_PROVIDERS: MapProviderConfig[] = Object.values(ADAPTERS).map((a) => a.config);
