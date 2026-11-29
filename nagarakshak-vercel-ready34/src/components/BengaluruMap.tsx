import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import {
  Crosshair,
  ExternalLink,
  Layers,
  Loader2,
  LocateFixed,
  Lock,
  MapPin,
  Navigation,
  Route,
  Search,
  ShieldCheck,
  Square,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { BENGALURU_WARDS } from '../data/bengaluruData';
import { readApiJson } from '../services/apiClient';
import { ALL_MAP_PROVIDERS, MapProviderId } from '../services/mapProvider';
import { CivicReport } from '../types/civic';
import { SeverityText, StatusLabel } from './StatusMeta';
import { useToast } from './ui/Premium';

type MapLayer = 'all' | 'critical' | 'garbage' | 'pothole' | 'drainage' | 'pollution' | 'resolved';
type TravelMode = 'driving' | 'walking' | 'cycling';

interface PlaceResult {
  id: string;
  name: string;
  displayName: string;
  lat: number;
  lng: number;
  type: string;
}

interface RouteResult {
  mode: TravelMode;
  distanceKm: number;
  durationMin: number;
  geometry: [number, number][];
  provider: string;
}

interface BengaluruMapProps {
  reports: CivicReport[];
  onSelectReport: (report: CivicReport) => void;
  compact?: boolean;
  providerId?: MapProviderId;
  onChangeProvider?: (id: MapProviderId) => void;
}

const BENGALURU_CENTER: [number, number] = [12.9716, 77.5946];

const escapeHtml = (value: string) =>
  value.replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char] ?? char);

const pinColor = (report: CivicReport) => {
  if (report.status === 'Resolved') return '#059669';
  if (report.severity === 'Critical' || report.isUrgent) return '#e11d48';
  if (report.category === 'Garbage' || report.category === 'Illegal dumping') return '#d97706';
  if (report.category === 'Pothole' || report.category === 'Road damage') return '#2563eb';
  return '#334155';
};

const reportIcon = (report: CivicReport) =>
  L.divIcon({
    className: 'nr-map-pin',
    html: `<div style="width:36px;height:36px;border-radius:12px 12px 12px 3px;background:${pinColor(report)};border:3px solid white;box-shadow:0 8px 20px -4px rgba(8,47,73,.55);display:flex;align-items:center;justify-content:center;color:#fff;font:700 12px 'JetBrains Mono',monospace;transform:rotate(-45deg)"><span style="transform:rotate(45deg)">${report.status === 'Resolved' ? '✓' : '!'}</span></div>`,
    iconSize: [36, 42],
    iconAnchor: [17, 40],
    popupAnchor: [2, -36],
  });

const userIcon = L.divIcon({
  className: 'nr-map-pin nr-user-marker',
  html: '<div style="position:relative;width:20px;height:20px"><span style="position:absolute;inset:-8px;border-radius:999px;background:rgba(14,165,233,.28)"></span><span style="position:relative;display:block;width:20px;height:20px;border-radius:999px;background:#0284c7;border:4px solid #fff;box-shadow:0 2px 12px rgba(2,132,199,.7)"></span></div>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

interface MapBridgeProps {
  onReady: (map: L.Map) => void;
  command: { lat: number; lng: number; zoom?: number; nonce: number } | null;
  onMapClick: (lat: number, lng: number) => void;
}

const MapBridge: React.FC<MapBridgeProps> = ({ onReady, command, onMapClick }) => {
  const map = useMap();

  useEffect(() => {
    onReady(map);
  }, [map, onReady]);

  useEffect(() => {
    if (!command) return;
    map.flyTo([command.lat, command.lng], command.zoom ?? 15, { duration: 1.15 });
  }, [command, map]);

  useEffect(() => {
    const handler = (event: L.LeafletMouseEvent) => onMapClick(event.latlng.lat, event.latlng.lng);
    map.on('click', handler);
    return () => {
      map.off('click', handler);
    };
  }, [map, onMapClick]);

  return null;
};

export const BengaluruMap: React.FC<BengaluruMapProps> = ({
  reports,
  onSelectReport,
  compact = false,
  providerId = 'openstreetmap',
  onChangeProvider,
}) => {
  const { pushToast } = useToast();
  const mapRef = useRef<L.Map | null>(null);
  const watchRef = useRef<number | null>(null);

  const [layer, setLayer] = useState<MapLayer>('all');
  const [selectedWardId, setSelectedWardId] = useState<string | null>(null);
  const [showClusters, setShowClusters] = useState(true);
  const [focusedReport, setFocusedReport] = useState<CivicReport | null>(null);
  const [command, setCommand] = useState<MapBridgeProps['command']>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<PlaceResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [showResults, setShowResults] = useState(false);

  const [locationStatus, setLocationStatus] = useState<'idle' | 'consent' | 'locating' | 'active' | 'denied' | 'unsupported'>('idle');
  const [userPosition, setUserPosition] = useState<{ lat: number; lng: number } | null>(null);
  const [reverseAddress, setReverseAddress] = useState<string | null>(null);
  const [liveTracking, setLiveTracking] = useState(false);
  const [clickedPoint, setClickedPoint] = useState<{ lat: number; lng: number } | null>(null);
  const [clickedAddress, setClickedAddress] = useState<string | null>(null);

  const [routeMode, setRouteMode] = useState<TravelMode>('driving');
  const [routeDestination, setRouteDestination] = useState<{ lat: number; lng: number; name: string } | null>(null);
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);

  const [mapboxAvailable, setMapboxAvailable] = useState(false);
  const [effectiveProvider, setEffectiveProvider] = useState<MapProviderId>(providerId);

  useEffect(() => {
    let mounted = true;
    fetch('/api/maps/config')
      .then((res) => (res.ok ? readApiJson(res) : null))
      .then((config) => {
        if (!mounted || !config) return;
        const available = config.basemap === 'mapbox';
        setMapboxAvailable(available);
        if (providerId === 'mapbox' && !available) setEffectiveProvider('openstreetmap');
        else setEffectiveProvider(providerId);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [providerId]);

  // Stop geolocation watchers and any other listeners on unmount.
  useEffect(() => {
    return () => {
      if (watchRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchRef.current);
      }
    };
  }, []);

  const applyLocation = useCallback(
    (lat: number, lng: number, center = true) => {
      setUserPosition({ lat, lng });
      setLocationStatus('active');
      if (center) {
        setCommand({ lat, lng, zoom: 16, nonce: Date.now() });
      }
      fetch(`/api/maps/reverse?lat=${lat.toFixed(6)}&lng=${lng.toFixed(6)}`)
        .then((res) => (res.ok ? readApiJson(res) : null))
        .then((data) => data && setReverseAddress(data.displayName))
        .catch(() => undefined);
    },
    []
  );

  const requestLocation = useCallback(
    (continuous = false) => {
      if (!navigator.geolocation) {
        setLocationStatus('unsupported');
        return;
      }
      setLocationStatus('locating');
      const options: PositionOptions = { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 };
      const onSuccess = (position: GeolocationPosition) =>
        applyLocation(position.coords.latitude, position.coords.longitude, !continuous);
      const onError = () => {
        setLocationStatus('denied');
        pushToast('Location access was unavailable. Search for your area manually instead.', 'info');
      };
      if (continuous) {
        if (watchRef.current !== null) navigator.geolocation.clearWatch(watchRef.current);
        watchRef.current = navigator.geolocation.watchPosition(onSuccess, onError, options);
      } else {
        navigator.geolocation.getCurrentPosition(onSuccess, onError, options);
      }
    },
    [applyLocation, pushToast]
  );

  const toggleLiveTracking = () => {
    if (liveTracking) {
      if (watchRef.current !== null && navigator.geolocation) navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
      setLiveTracking(false);
      pushToast('Live location tracking paused.', 'info');
    } else {
      setLiveTracking(true);
      requestLocation(true);
    }
  };

  const handleMapClick = useCallback((lat: number, lng: number) => {
    setClickedPoint({ lat, lng });
    setClickedAddress(null);
    fetch(`/api/maps/reverse?lat=${lat.toFixed(6)}&lng=${lng.toFixed(6)}`)
      .then((res) => (res.ok ? readApiJson(res) : null))
      .then((data) => data && setClickedAddress(data.displayName))
      .catch(() => undefined);
  }, []);

  // Debounced real place search.
  useEffect(() => {
    if (compact || searchTerm.trim().length < 3) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    setSearchError(null);
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/maps/search?q=${encodeURIComponent(searchTerm.trim())}`);
        const data = await readApiJson(response);
        if (!response.ok) throw new Error(data.error || 'Search failed');
        setSearchResults(data.results ?? []);
        setShowResults(true);
      } catch (error) {
        setSearchError(error instanceof Error ? error.message : 'Search failed');
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchTerm, compact]);

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      if (layer === 'critical' && !report.isUrgent && report.severity !== 'Critical') return false;
      if (layer === 'garbage' && report.category !== 'Garbage' && report.category !== 'Illegal dumping') return false;
      if (layer === 'pothole' && report.category !== 'Pothole' && report.category !== 'Road damage') return false;
      if (layer === 'drainage' && report.category !== 'Drainage' && report.category !== 'Water leakage') return false;
      if (layer === 'pollution' && report.category !== 'Pollution') return false;
      if (layer === 'resolved' && report.status !== 'Resolved') return false;
      if (selectedWardId && report.wardId !== selectedWardId) return false;
      return true;
    });
  }, [reports, layer, selectedWardId]);

  const wardHotspots = useMemo(
    () =>
      BENGALURU_WARDS.map((ward) => ({
        ward,
        count: filteredReports.filter((report) => report.wardId === ward.id).length,
      })),
    [filteredReports]
  );

  const handleReady = useCallback((map: L.Map) => {
    mapRef.current = map;
    window.setTimeout(() => map.invalidateSize(), 120);
  }, []);

  const selectPlace = (place: PlaceResult) => {
    setCommand({ lat: place.lat, lng: place.lng, zoom: 16, nonce: Date.now() });
    setSearchTerm(place.name);
    setShowResults(false);
    setRouteDestination({ lat: place.lat, lng: place.lng, name: place.name });
    pushToast(`Centered map on ${place.name}.`, 'success');
  };

  const planRoute = async () => {
    const destination = focusedReport
      ? { lat: focusedReport.lat, lng: focusedReport.lng, name: focusedReport.complaintId }
      : routeDestination;
    if (!destination) {
      pushToast('Select a complaint pin or search for a destination first.', 'info');
      return;
    }
    const origin = userPosition ?? searchResults[0] ?? { lat: BENGALURU_CENTER[0], lng: BENGALURU_CENTER[1] };
    setRouteLoading(true);
    setRouteError(null);
    setRoute(null);
    try {
      const params = new URLSearchParams({
        fromLat: String(origin.lat),
        fromLng: String(origin.lng),
        toLat: String(destination.lat),
        toLng: String(destination.lng),
        mode: routeMode,
      });
      const response = await fetch(`/api/maps/route?${params}`);
      const data = await readApiJson(response);
      if (!response.ok) throw new Error(data.error || 'Routing failed');
      setRoute(data as RouteResult);
      if (data.geometry?.length) {
        const bounds = L.latLngBounds(data.geometry as [number, number][]);
        mapRef.current?.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
      }
    } catch (error) {
      setRouteError(error instanceof Error ? error.message : 'Routing failed');
    } finally {
      setRouteLoading(false);
    }
  };

  const tileUrl =
    effectiveProvider === 'mapbox' && mapboxAvailable
      ? '/api/maps/tiles/{z}/{x}/{y}.png'
      : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

  return (
    <div className="overflow-hidden rounded-[22px] border border-slate-200/80 bg-white/85 shadow-[0_18px_60px_-30px_rgba(8,47,73,.55)] backdrop-blur-xl dark:border-neutral-800 dark:bg-neutral-900/80">
      {!compact && (
        <div className="border-b border-slate-200/80 p-4 dark:border-neutral-800">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative min-w-[240px] flex-1 lg:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                onFocus={() => searchResults.length && setShowResults(true)}
                placeholder="Search any Bengaluru road, ward or address…"
                aria-label="Search locations on the map"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white/80 pl-9 pr-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 dark:border-neutral-700 dark:bg-neutral-950 dark:text-slate-100"
              />
              {searching && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-emerald-600" />}
              {showResults && searchResults.length > 0 && (
                <div className="glass-panel absolute left-0 right-0 top-12 z-[500] max-h-72 overflow-y-auto rounded-2xl p-1.5">
                  {searchResults.map((place) => (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => selectPlace(place)}
                      className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition hover:bg-emerald-50/80 dark:hover:bg-emerald-950/40"
                    >
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>
                        <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">{place.name}</span>
                        <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">{place.displayName}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {searchError && <p className="mt-1.5 text-xs text-rose-600">{searchError}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => (locationStatus === 'idle' ? setLocationStatus('consent') : requestLocation())}
                disabled={locationStatus === 'locating'}
                className="btn-premium inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-700 to-teal-600 px-4 text-xs font-semibold text-white disabled:opacity-60"
              >
                {locationStatus === 'locating' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crosshair className="h-4 w-4" />}
                {locationStatus === 'active' ? 'Recenter' : 'Use my location'}
              </button>
              {userPosition && (
                <button
                  type="button"
                  onClick={toggleLiveTracking}
                  className={`inline-flex h-11 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition ${
                    liveTracking
                      ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-neutral-700 dark:text-slate-300 dark:hover:bg-neutral-800'
                  }`}
                >
                  {liveTracking ? <LocateFixed className="h-4 w-4" /> : <Navigation className="h-4 w-4" />}
                  {liveTracking ? 'Tracking live' : 'Track live'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowClusters((value) => !value)}
                className={`inline-flex h-11 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition ${
                  showClusters
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'border-slate-200 text-slate-600 dark:border-neutral-700 dark:text-slate-300'
                }`}
              >
                <Layers className="h-4 w-4" /> Wards
              </button>
              {onChangeProvider && (
                <select
                  value={effectiveProvider}
                  onChange={(event) => {
                    const next = event.target.value as MapProviderId;
                    setEffectiveProvider(next);
                    onChangeProvider(next);
                    if (next === 'mapbox' && !mapboxAvailable) {
                      pushToast('Mapbox token is not configured; OpenStreetMap tiles are in use.', 'info');
                    }
                  }}
                  aria-label="Map basemap provider"
                  className="h-11 rounded-xl border border-slate-200 bg-white/80 px-3 text-xs font-medium text-slate-700 dark:border-neutral-700 dark:bg-neutral-950 dark:text-slate-200"
                >
                  {ALL_MAP_PROVIDERS.map((provider) => (
                    <option key={provider.id} value={provider.id}>
                      {provider.label}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {locationStatus === 'consent' && (
            <div className="glass-panel mt-3 flex flex-wrap items-center gap-3 rounded-xl p-3 text-xs text-slate-700 dark:text-slate-200">
              <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />
              <p className="min-w-[200px] flex-1">
                NagaraRakshak will use your device location only to center this map and show nearby civic reports. You can stop tracking at any time.
              </p>
              <button
                type="button"
                onClick={() => requestLocation()}
                className="rounded-lg bg-emerald-700 px-3 py-2 font-semibold text-white hover:bg-emerald-800"
              >
                Allow location
              </button>
              <button type="button" onClick={() => setLocationStatus('idle')} className="font-semibold text-slate-500 hover:text-slate-800">
                Not now
              </button>
            </div>
          )}

          {locationStatus === 'denied' && (
            <p className="mt-3 text-xs text-amber-700 dark:text-amber-400">
              Location permission was denied. Use the search box above to find your area manually.
            </p>
          )}
          {locationStatus === 'active' && reverseAddress && (
            <p className="mt-3 text-xs text-emerald-700 dark:text-emerald-400">📍 {reverseAddress}</p>
          )}

          <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
            {(
              [
                { id: 'all', label: 'All issues' },
                { id: 'critical', label: 'Critical' },
                { id: 'pothole', label: 'Roads' },
                { id: 'garbage', label: 'Waste' },
                { id: 'drainage', label: 'Water & drains' },
                { id: 'pollution', label: 'Pollution' },
                { id: 'resolved', label: 'Resolved' },
              ] as { id: MapLayer; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLayer(item.id)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  layer === item.id
                    ? 'bg-slate-900 text-white shadow-sm dark:bg-white dark:text-slate-900'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-neutral-800 dark:text-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
            {selectedWardId && (
              <button
                type="button"
                onClick={() => setSelectedWardId(null)}
                className="whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold text-emerald-700 underline"
              >
                Clear ward filter
              </button>
            )}
          </div>
        </div>
      )}

      <div className={`relative w-full overflow-hidden ${compact ? 'h-[340px] sm:h-[420px]' : 'h-[460px] lg:h-[560px]'}`}>
        <MapContainer
          center={BENGALURU_CENTER}
          zoom={12}
          minZoom={5}
          maxZoom={19}
          zoomControl={false}
          scrollWheelZoom
          className="h-full w-full"
        >
          <TileLayer
            key={tileUrl}
            url={tileUrl}
            attribution={
              effectiveProvider === 'mapbox' && mapboxAvailable
                ? '&copy; <a href="https://www.mapbox.com/">Mapbox</a> &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }
            maxZoom={19}
          />
          <MapBridge onReady={handleReady} command={command} onMapClick={handleMapClick} />

          {showClusters && !compact &&
            wardHotspots.map(({ ward, count }) => (
              <Marker
                key={ward.id}
                position={[ward.lat, ward.lng]}
                icon={L.divIcon({
                  className: 'nr-map-pin',
                  html: `<div style="display:flex;align-items:center;gap:5px;white-space:nowrap;border-radius:999px;border:1px solid rgba(255,255,255,.85);background:rgba(255,255,255,.92);padding:5px 9px;box-shadow:0 8px 20px -8px rgba(8,47,73,.6);font:600 10px 'DM Sans',sans-serif;color:#0f172a">Ward ${ward.number}${count ? `<span style="border-radius:999px;background:#047857;color:white;padding:0 5px;font-size:9px">${count}</span>` : ''}</div>`,
                  iconSize: [100, 28],
                  iconAnchor: [50, 14],
                })}
                eventHandlers={{
                  click: () => {
                    setSelectedWardId(selectedWardId === ward.id ? null : ward.id);
                    setCommand({ lat: ward.lat, lng: ward.lng, zoom: 14, nonce: Date.now() });
                  },
                }}
              >
                <Popup>
                  <div className="p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-700">BBMP Ward {ward.number}</p>
                    <h4 className="mt-1 text-sm font-bold text-slate-900">{ward.name}</h4>
                    <p className="mt-1 text-xs text-slate-500">{ward.zoneName} · {count} filtered reports</p>
                  </div>
                </Popup>
              </Marker>
            ))}

          {filteredReports.map((report) => (
            <Marker
              key={report.id}
              position={[report.lat, report.lng]}
              icon={reportIcon(report)}
              eventHandlers={{ click: () => setFocusedReport(report) }}
            >
              <Popup>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-mono text-[10px] font-semibold text-slate-500">{report.complaintId}</p>
                    <button
                      type="button"
                      onClick={() => setFocusedReport(null)}
                      className="rounded p-1 text-slate-400 hover:bg-slate-100"
                      aria-label="Close popup"
                    >
                      ×
                    </button>
                  </div>
                  <h4 className="mt-1.5 line-clamp-2 text-sm font-bold text-slate-900">{escapeHtml(report.title)}</h4>
                  <p className="mt-1 text-xs text-slate-500">{report.wardName}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <StatusLabel status={report.status} />
                    <SeverityText severity={report.severity} />
                  </div>
                  {report.privacyMaskedLocation && (
                    <p className="mt-2 flex items-center gap-1 text-[11px] text-amber-700">
                      <Lock className="h-3 w-3" /> Approximate location shown for privacy.
                    </p>
                  )}
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectReport(report)}
                      className="flex-1 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      View complaint
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRouteDestination({ lat: report.lat, lng: report.lng, name: report.complaintId });
                        setFocusedReport(null);
                      }}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
                    >
                      Route
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}

          {userPosition && <Marker position={[userPosition.lat, userPosition.lng]} icon={userIcon} />}
          {route?.geometry && route.geometry.length > 1 && (
            <Polyline
              positions={route.geometry}
              pathOptions={{ color: '#0284c7', weight: 5, opacity: 0.85, lineCap: 'round' }}
            />
          )}
        </MapContainer>

        {/* Custom map controls */}
        <div className="absolute right-3 top-3 z-[400] flex flex-col gap-1.5">
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => mapRef.current?.zoomIn()}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-slate-700 shadow-md transition hover:bg-white dark:border-neutral-700 dark:bg-neutral-900/95 dark:text-slate-200"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => mapRef.current?.zoomOut()}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-slate-700 shadow-md transition hover:bg-white dark:border-neutral-700 dark:bg-neutral-900/95 dark:text-slate-200"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
        </div>

        {!compact && (
          <div className="glass-panel absolute bottom-3 left-3 z-[400] w-[min(calc(100%-24px),380px)] rounded-2xl p-3">
            <div className="flex items-center gap-2">
              <Route className="h-4 w-4 text-sky-600" />
              <p className="text-xs font-bold text-slate-800 dark:text-slate-100">Route planner</p>
              <span className="ml-auto truncate text-[10px] text-slate-500">
                {routeDestination ? `→ ${routeDestination.name}` : 'Select a pin or place'}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'driving', label: 'Drive' },
                  { id: 'walking', label: 'Walk' },
                  { id: 'cycling', label: 'Cycle' },
                ] as { id: TravelMode; label: string }[]
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setRouteMode(mode.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                    routeMode === mode.id ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-neutral-800 dark:text-slate-300'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
              <button
                type="button"
                onClick={planRoute}
                disabled={routeLoading}
                className="btn-premium ml-auto inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-white disabled:opacity-60 dark:bg-white dark:text-slate-900"
              >
                {routeLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Navigation className="h-3 w-3" />}
                Directions
              </button>
            </div>
            {route && (
              <div className="mt-2 flex items-center gap-3 rounded-lg bg-emerald-50/80 px-3 py-2 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
                <span>{route.distanceKm} km</span>
                <span className="h-3 w-px bg-emerald-300" />
                <span>{route.durationMin} min</span>
                <span className="ml-auto font-normal opacity-70">{route.provider}</span>
              </div>
            )}
            {routeError && <p className="mt-2 text-[11px] text-rose-600">{routeError}</p>}
            {clickedPoint && (
              <p className="mt-2 truncate text-[10px] text-slate-500">
                {clickedAddress ?? `${clickedPoint.lat.toFixed(5)}, ${clickedPoint.lng.toFixed(5)}`}
              </p>
            )}
          </div>
        )}

        {compact && (
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            className="absolute bottom-3 right-3 z-[400] rounded-xl bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow-md"
          >
            Open full map
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 bg-slate-50/70 px-4 py-2.5 text-[11px] text-slate-500 dark:border-neutral-800 dark:bg-neutral-950/50 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-rose-600" /> Critical</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-blue-600" /> Road</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> Waste</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Resolved</span>
          {userPosition && <span className="inline-flex items-center gap-1.5 text-sky-600"><Square className="h-2 w-2 fill-current" /> You</span>}
        </div>
        <span className="inline-flex items-center gap-1">
          Real map data · <ExternalLink className="h-3 w-3" />
          {effectiveProvider === 'mapbox' && mapboxAvailable ? 'Mapbox / OpenStreetMap' : 'OpenStreetMap · Nominatim · OSRM'}
        </span>
      </div>
    </div>
  );
};
