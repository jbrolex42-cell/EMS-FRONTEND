import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [-1.2921, 36.8219];

const TILE_LAYER_URL =
  'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors';

const MARKER_STYLES = {
  emergency: {
    html: `
      <div style="
        width:26px;
        height:26px;
        background:#EF4444;
        border:3px solid white;
        border-radius:50%;
        box-shadow:0 0 0 5px rgba(239,68,68,.2),0 2px 8px rgba(0,0,0,.3);
        animation:ems-marker-pulse 1.8s infinite;
      "></div>
    `,
    size: [26, 26],
    anchor: [13, 13],
  },

  ambulance: {
    html: `
      <div style="
        width:34px;
        height:34px;
        background:#2563EB;
        border:2px solid white;
        border-radius:10px;
        display:flex;
        align-items:center;
        justify-content:center;
        font-size:20px;
        box-shadow:0 2px 8px rgba(0,0,0,.3);
      ">🚑</div>
    `,
    size: [34, 34],
    anchor: [17, 17],
  },

  hospital: {
    html: `
      <div style="
        width:32px;
        height:32px;
        background:#16A34A;
        border:2px solid white;
        border-radius:50%;
        display:flex;
        align-items:center;
        justify-content:center;
        font-size:17px;
        box-shadow:0 2px 8px rgba(0,0,0,.3);
      ">🏥</div>
    `,
    size: [32, 32],
    anchor: [16, 16],
  },

  user: {
    html: `
      <div style="
        width:22px;
        height:22px;
        background:#7C3AED;
        border:4px solid white;
        border-radius:50%;
        box-shadow:0 0 0 5px rgba(124,58,237,.2),0 2px 8px rgba(0,0,0,.3);
      "></div>
    `,
    size: [22, 22],
    anchor: [11, 11],
  },
};

function isValidCoordinate(lat, lng) {
  return (
    Number.isFinite(Number(lat)) &&
    Number.isFinite(Number(lng)) &&
    Number(lat) >= -90 &&
    Number(lat) <= 90 &&
    Number(lng) >= -180 &&
    Number(lng) <= 180
  );
}

function normalizeCoordinates(value) {
  if (Array.isArray(value) && value.length >= 2) {
    // Leaflet uses [latitude, longitude].
    const [lat, lng] = value;

    return isValidCoordinate(lat, lng)
      ? [Number(lat), Number(lng)]
      : null;
  }

  if (value && typeof value === 'object') {
    const lat = value.lat ?? value.latitude;
    const lng = value.lng ?? value.lon ?? value.longitude;

    return isValidCoordinate(lat, lng)
      ? [Number(lat), Number(lng)]
      : null;
  }

  return null;
}

function createPopupContent(marker) {
  if (typeof document === 'undefined') return '';

  const container = document.createElement('div');
  container.style.minWidth = '140px';

  if (marker.title) {
    const title = document.createElement('strong');
    title.textContent = String(marker.title);
    title.style.display = 'block';
    title.style.marginBottom = '5px';
    container.appendChild(title);
  }

  if (marker.popup !== undefined && marker.popup !== null) {
    const description = document.createElement('div');
    description.textContent = String(marker.popup);
    description.style.fontSize = '13px';
    container.appendChild(description);
  }

  if (marker.description) {
    const description = document.createElement('p');
    description.textContent = String(marker.description);
    description.style.fontSize = '12px';
    description.style.marginTop = '5px';
    container.appendChild(description);
  }

  return container;
}

function createMarkerIcon(L, type) {
  const config = MARKER_STYLES[type] || MARKER_STYLES.hospital;

  return L.divIcon({
    html: config.html,
    className: 'ems-map-marker',
    iconSize: config.size,
    iconAnchor: config.anchor,
  });
}

export default function MapView({
  center = DEFAULT_CENTER,
  zoom = 13,
  markers = [],
  className = 'h-96 w-full rounded-2xl overflow-hidden',
  onMapClick,

  // Additional options
  onMarkerClick,
  onMapReady,
  routeCoordinates = [],
  routeColor = '#EF4444',
  routeWeight = 5,
  autoFitMarkers = false,
  fitBoundsPadding = 40,
  showScale = true,
  showZoomControls = true,
  scrollWheelZoom = true,
  dragging = true,
  minZoom = 3,
  maxZoom = 19,
  mapLabel = 'Emergency services map',
}) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);

  const markersLayerRef = useRef(null);
  const routeLayerRef = useRef(null);

  const onMapClickRef = useRef(onMapClick);
  const onMarkerClickRef = useRef(onMarkerClick);
  const onMapReadyRef = useRef(onMapReady);

  const renderMarkersRef = useRef(null);
  const renderRouteRef = useRef(null);

  const centerRef = useRef(center);
  const zoomRef = useRef(zoom);

  // Keep callbacks up to date without recreating the map.
  useEffect(() => {
    onMapClickRef.current = onMapClick;
    onMarkerClickRef.current = onMarkerClick;
    onMapReadyRef.current = onMapReady;
  }, [onMapClick, onMarkerClick, onMapReady]);

  // Initialize Leaflet once.
  useEffect(() => {
    let cancelled = false;
    let map = null;
    let resizeObserver = null;

    const initializeMap = async () => {
      try {
        const L = await import('leaflet');

        if (cancelled || !mapRef.current) return;

        // Prevent duplicate initialization.
        if (mapInstanceRef.current) return;

        const initialCenter =
          normalizeCoordinates(centerRef.current) || DEFAULT_CENTER;

        const initialZoom = Number.isFinite(Number(zoomRef.current))
          ? Number(zoomRef.current)
          : 13;

        map = L.map(mapRef.current, {
          center: initialCenter,
          zoom: initialZoom,
          zoomControl: false,
          scrollWheelZoom,
          dragging,
          minZoom,
          maxZoom,
          attributionControl: true,
        });

        mapInstanceRef.current = map;

        // Map tiles.
        L.tileLayer(TILE_LAYER_URL, {
          attribution: TILE_ATTRIBUTION,
          maxZoom: 19,
          subdomains: 'abc',
        }).addTo(map);

        // Zoom controls.
        if (showZoomControls) {
          L.control.zoom({
            position: 'topright',
          }).addTo(map);
        }

        // Scale control.
        if (showScale) {
          L.control.scale({
            imperial: false,
            metric: true,
            position: 'bottomleft',
          }).addTo(map);
        }

        // Dedicated marker layer.
        markersLayerRef.current = L.layerGroup().addTo(map);

        // Dedicated route layer.
        routeLayerRef.current = L.layerGroup().addTo(map);

        // Map click handler.
        map.on('click', (event) => {
          onMapClickRef.current?.({
            lat: event.latlng.lat,
            lng: event.latlng.lng,
          });
        });

        // Initial rendering.
        renderMarkersRef.current?.();
        renderRouteRef.current?.();

        // Notify parent.
        onMapReadyRef.current?.(map);

        // Handle responsive containers.
        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => {
            map?.invalidateSize({ pan: false });
          });

          resizeObserver.observe(mapRef.current);
        } else {
          window.addEventListener('resize', handleResize);
        }
      } catch (error) {
        console.error('Unable to initialize Leaflet map:', error);
      }
    };

    const handleResize = () => {
      map?.invalidateSize({ pan: false });
    };

    initializeMap();

    return () => {
      cancelled = true;

      resizeObserver?.disconnect();
      window.removeEventListener('resize', handleResize);

      if (map) {
        map.remove();
      }

      if (mapInstanceRef.current === map) {
        mapInstanceRef.current = null;
      }

      markersLayerRef.current = null;
      routeLayerRef.current = null;
    };
  }, []);

  // Update center and zoom when props change.
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const coordinates = normalizeCoordinates(center);
    if (!coordinates) return;

    const nextZoom = Number.isFinite(Number(zoom))
      ? Number(zoom)
      : map.getZoom();

    map.setView(coordinates, nextZoom, {
      animate: true,
    });
  }, [center, zoom]);

  // Update map interaction settings.
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (scrollWheelZoom) {
      map.scrollWheelZoom.enable();
    } else {
      map.scrollWheelZoom.disable();
    }

    if (dragging) {
      map.dragging.enable();
    } else {
      map.dragging.disable();
    }

    map.setMinZoom(minZoom);
    map.setMaxZoom(maxZoom);
  }, [scrollWheelZoom, dragging, minZoom, maxZoom]);

  // Render and update markers.
  useEffect(() => {
    const renderMarkers = async () => {
      const map = mapInstanceRef.current;
      const layer = markersLayerRef.current;

      if (!map || !layer) return;

      const L = await import('leaflet');

      if (mapInstanceRef.current !== map) return;

      layer.clearLayers();

      const validMarkers = [];

      markers.forEach((marker) => {
        if (!marker) return;

        const coordinates = normalizeCoordinates([
          marker.lat,
          marker.lng,
        ]);

        if (!coordinates) return;

        const type = MARKER_STYLES[marker.type]
          ? marker.type
          : 'hospital';

        const leafletMarker = L.marker(coordinates, {
          icon: createMarkerIcon(L, type),
          title: marker.title || marker.type || 'Map location',
          keyboard: true,
          riseOnHover: true,
        });

        if (
          marker.popup !== undefined ||
          marker.title ||
          marker.description
        ) {
          leafletMarker.bindPopup(createPopupContent(marker));
        }

        if (onMarkerClickRef.current) {
          leafletMarker.on('click', () => {
            onMarkerClickRef.current?.(marker);
          });
        }

        leafletMarker.addTo(layer);
        validMarkers.push(coordinates);
      });

      // Fit all markers into view if requested.
      if (autoFitMarkers && validMarkers.length > 0) {
        const bounds = L.latLngBounds(validMarkers);

        map.fitBounds(bounds, {
          padding: [fitBoundsPadding, fitBoundsPadding],
          maxZoom: zoom,
          animate: true,
        });
      }
    };

    renderMarkersRef.current = renderMarkers;
    renderMarkers();

    return () => {
      renderMarkersRef.current = null;
    };
  }, [markers, autoFitMarkers, fitBoundsPadding, zoom]);

  // Render route or ambulance movement path.
  useEffect(() => {
    const renderRoute = async () => {
      const map = mapInstanceRef.current;
      const layer = routeLayerRef.current;

      if (!map || !layer) return;

      const L = await import('leaflet');

      if (mapInstanceRef.current !== map) return;

      layer.clearLayers();

      if (!Array.isArray(routeCoordinates) || routeCoordinates.length < 2) {
        return;
      }

      const validCoordinates = routeCoordinates
        .map(normalizeCoordinates)
        .filter(Boolean);

      if (validCoordinates.length < 2) return;

      L.polyline(validCoordinates, {
        color: routeColor,
        weight: routeWeight,
        opacity: 0.85,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(layer);
    };

    renderRouteRef.current = renderRoute;
    renderRoute();

    return () => {
      renderRouteRef.current = null;
    };
  }, [routeCoordinates, routeColor, routeWeight]);

  return (
    <div
      className={`
        relative isolate bg-slate-100
        ${className}
      `}
    >
      <div
        ref={mapRef}
        role="application"
        aria-label={mapLabel}
        className="h-full w-full"
        style={{
          minHeight: '200px',
          zIndex: 0,
        }}
      />

      {/* Marker legend */}
      {markers.length > 0 && (
        <div className="
          absolute bottom-3 right-3 z-[400]
          max-w-[calc(100%-24px)]
          rounded-xl border border-slate-200
          bg-white/95 p-3 shadow-lg
          backdrop-blur-sm
        ">
          <p className="
            mb-2 text-[10px] font-bold
            uppercase tracking-wider text-slate-500
          ">
            Map legend
          </p>

          <div className="flex flex-wrap gap-x-3 gap-y-2">
            {[
              { type: 'emergency', label: 'Emergency', color: 'bg-red-500' },
              { type: 'ambulance', label: 'Ambulance', color: 'bg-blue-500' },
              { type: 'hospital', label: 'Hospital', color: 'bg-green-500' },
              { type: 'user', label: 'You', color: 'bg-purple-500' },
            ]
              .filter(({ type }) =>
                markers.some((marker) => marker?.type === type)
              )
              .map(({ type, label, color }) => (
                <div
                  key={type}
                  className="flex items-center gap-1.5"
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
                  <span className="text-[10px] font-medium text-slate-600">
                    {label}
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Marker animation */}
      <style>
        {`
          @keyframes ems-marker-pulse {
            0% {
              box-shadow: 0 0 0 0 rgba(239,68,68,.5);
            }
            70% {
              box-shadow: 0 0 0 12px rgba(239,68,68,0);
            }
            100% {
              box-shadow: 0 0 0 0 rgba(239,68,68,0);
            }
          }

          .ems-map-marker {
            background: transparent;
            border: none;
          }

          .leaflet-container {
            font-family: inherit;
            z-index: 0;
          }

          .leaflet-popup-content-wrapper {
            border-radius: 12px;
          }

          .leaflet-popup-content {
            margin: 12px 14px;
            line-height: 1.5;
          }
        `}
      </style>
    </div>
  );
}