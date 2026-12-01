import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import AdminLayout from '../../layouts/AdminLayout';
import api from '../../services/api';
import { useSocket } from '../../hooks/useSocket';
import { joinUserRoom, getSocket } from '../../services/socketService';
import { useAuth } from '../../context/AuthContext';
import {
  FiTruck, FiRefreshCw, FiPlus, FiX, FiMapPin, FiSearch,
  FiFilter, FiCopy, FiCheck, FiClock, FiActivity,
} from 'react-icons/fi';
import Loader from '../../components/Loader';

const STATUS_COLORS = {
  available: '#22C55E',
  dispatched: '#FF3B30',
  enroute: '#F59E0B',
  on_scene: '#EF4444',
  transporting: '#3B82F6',
  maintenance: '#6B7280',
  offline: '#374151',
};

const AMBULANCE_TYPES = ['basic', 'advanced', 'neonatal', 'bariatric', 'air'];

const EQUIPMENT_OPTIONS = [
  'Defibrillator', 'AED', 'Oxygen Cylinder', 'Bag-Valve Mask (BVM)',
  'Suction Unit', 'Pulse Oximeter', 'Capnography Monitor', 'Nebulizer',
  'Laryngoscope', 'Endotracheal Tubes', 'Supraglottic Airway', 'IV Kit',
  'IV Fluids', 'Blood Pressure Cuff', 'ECG Monitor', 'Cardiac Monitor',
  'Glucometer', 'Thermometer', 'Tourniquet', 'Stretcher', 'Scoop Stretcher',
  'Spinal Board', 'Cervical Collar', 'Splints', 'Traction Splint',
  'Pelvic Binder', 'Burn Kit', 'Wound Dressing Kit', 'Hemostatic Gauze',
  'Chest Seal', 'Epinephrine (EpiPen)', 'Aspirin', 'Nitroglycerin',
  'Naloxone (Narcan)', 'Glucose Gel', 'Normal Saline', 'Morphine',
  'Diazepam', 'Delivery Kit', 'Neonatal Resuscitator', 'Cord Clamp',
  'First Aid Kit', 'PPE Kit', 'Blankets', 'Communication Radio',
  'Torch / Flashlight', 'Safety Vest',
];

const KENYA_COUNTIES = [
  'Mombasa', 'Kwale', 'Kilifi', 'Tana River', 'Lamu', 'Taita-Taveta',
  'Garissa', 'Wajir', 'Mandera', 'Marsabit', 'Isiolo', 'Meru',
  'Tharaka-Nithi', 'Embu', 'Kitui', 'Machakos', 'Makueni', 'Nyandarua',
  'Nyeri', 'Kirinyaga', "Murang'a", 'Kiambu', 'Turkana', 'West Pokot',
  'Samburu', 'Trans-Nzoia', 'Uasin Gishu', 'Elgeyo-Marakwet', 'Nandi',
  'Baringo', 'Laikipia', 'Nakuru', 'Narok', 'Kajiado', 'Kericho', 'Bomet',
  'Kakamega', 'Vihiga', 'Bungoma', 'Busia', 'Siaya', 'Kisumu', 'Homa Bay',
  'Migori', 'Kisii', 'Nyamira', 'Nairobi',
];

const INITIAL_FORM = {
  registrationNumber: '',
  type: 'basic',
  county: '',
  status: 'available',
  emt: '',
  driver: '',
  capacity: 2,
  equipment: [],
  notes: '',
};

const cx = (...classes) => classes.filter(Boolean).join(' ');

function formatTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getCoordinates(ambulance) {
  const coordinates = ambulance?.location?.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length < 2) return null;

  const [longitude, latitude] = coordinates.map(Number);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude === 0 && longitude === 0) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;

  return [latitude, longitude];
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  }[character]));
}

function ensureLeaflet() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Map is only available in a browser.'));
  }

  if (window.L) return Promise.resolve(window.L);

  return new Promise((resolve, reject) => {
    const existing = document.getElementById('leaflet-js');

    const loadCss = () => {
      if (!document.getElementById('leaflet-css')) {
        const link = document.createElement('link');
        link.id = 'leaflet-css';
        link.rel = 'stylesheet';
        link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
        document.head.appendChild(link);
      }
    };

    loadCss();

    if (existing) {
      existing.addEventListener('load', () => window.L ? resolve(window.L) : reject(new Error('Leaflet failed to initialize.')), { once: true });
      existing.addEventListener('error', () => reject(new Error('Unable to load the map library.')), { once: true });
      const started = Date.now();
      const poll = window.setInterval(() => {
        if (window.L) {
          window.clearInterval(poll);
          resolve(window.L);
        } else if (Date.now() - started > 10000) {
          window.clearInterval(poll);
          reject(new Error('Map library load timed out.'));
        }
      }, 100);
      return;
    }

    const script = document.createElement('script');
    script.id = 'leaflet-js';
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.onload = () => window.L ? resolve(window.L) : reject(new Error('Leaflet failed to initialize.'));
    script.onerror = () => reject(new Error('Unable to load the map library.'));
    document.head.appendChild(script);
  });
}

function makeAmbulanceIcon(L, color) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="38" height="38" viewBox="0 0 38 38">
      <circle cx="19" cy="19" r="17" fill="${color}" opacity=".22"/>
      <circle cx="19" cy="19" r="11" fill="${color}" stroke="#fff" stroke-width="2"/>
      <text x="19" y="24" text-anchor="middle" font-size="13">+</text>
    </svg>`;

  return L.divIcon({
    html: svg,
    className: '',
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    popupAnchor: [0, -18],
  });
}

function StatusBadge({ status }) {
  const color = STATUS_COLORS[status] || '#9CA3AF';
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium capitalize"
      style={{ color, backgroundColor: `${color}20` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: color }} />
      {(status || 'unknown').replaceAll('_', ' ')}
    </span>
  );
}

function FleetMap({ ambulances }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef(new Map());
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState('');

  useEffect(() => {
    let cancelled = false;

    ensureLeaflet()
      .then(L => {
        if (cancelled || !containerRef.current || mapRef.current) return;

        const map = L.map(containerRef.current, {
          center: [-0.8, 37.5],
          zoom: 6,
          zoomControl: true,
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          maxZoom: 19,
        }).addTo(map);

        mapRef.current = map;
        setMapReady(true);
        window.setTimeout(() => map.invalidateSize(), 100);
      })
      .catch(error => {
        if (!cancelled) setMapError(error.message || 'Could not load the map.');
      });

    return () => {
      cancelled = true;
      markersRef.current.clear();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapReady || !mapRef.current || !window.L) return;

    const L = window.L;
    const visibleIds = new Set();
    const validPoints = [];

    ambulances.forEach(ambulance => {
      const coordinates = getCoordinates(ambulance);
      if (!coordinates) return;

      const id = ambulance._id;
      if (!id) return;
      visibleIds.add(id);
      validPoints.push(coordinates);

      const color = STATUS_COLORS[ambulance.status] || '#9CA3AF';
      const popup = `
        <div style="font-family:Arial,sans-serif;min-width:180px">
          <strong>🚑 ${escapeHtml(ambulance.registrationNumber || 'Ambulance')}</strong>
          <div style="color:${color};margin:5px 0;text-transform:capitalize">${escapeHtml((ambulance.status || 'unknown').replaceAll('_', ' '))}</div>
          <div>${escapeHtml(ambulance.type || '—')} · ${escapeHtml(ambulance.county || '—')}</div>
          ${ambulance.emt ? `<div style="margin-top:5px">EMT: ${escapeHtml(`${ambulance.emt.firstName || ''} ${ambulance.emt.lastName || ''}`.trim())}</div>` : ''}
          ${ambulance.driver ? `<div>Driver: ${escapeHtml(`${ambulance.driver.firstName || ''} ${ambulance.driver.lastName || ''}`.trim())}</div>` : ''}
          <small style="color:#6b7280">Last ping: ${escapeHtml(formatTime(ambulance.lastPing))}</small>
        </div>`;

      const existing = markersRef.current.get(id);
      if (existing) {
        existing.setLatLng(coordinates);
        existing.setIcon(makeAmbulanceIcon(L, color));
        existing.setPopupContent(popup);
      } else {
        const marker = L.marker(coordinates, {
          icon: makeAmbulanceIcon(L, color),
        }).bindPopup(popup).addTo(mapRef.current);

        markersRef.current.set(id, marker);
      }
    });

    markersRef.current.forEach((marker, id) => {
      if (!visibleIds.has(id)) {
        marker.remove();
        markersRef.current.delete(id);
      }
    });

    if (validPoints.length === 1) {
      mapRef.current.setView(validPoints[0], 12);
    } else if (validPoints.length > 1) {
      mapRef.current.fitBounds(L.latLngBounds(validPoints), { padding: [35, 35], maxZoom: 12 });
    }
  }, [ambulances, mapReady]);

  const mappedCount = ambulances.filter(item => getCoordinates(item)).length;

  return (
    <section className="ems-card mb-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 font-semibold text-ems-white">
            <FiMapPin className="text-emergency-red" /> Live Fleet Map
          </h3>
          <p className="mt-1 text-xs text-ems-muted">
            Showing {mappedCount} of {ambulances.length} ambulances with valid GPS coordinates
          </p>
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-2">
          {Object.entries(STATUS_COLORS).map(([status, color]) => (
            <span key={status} className="flex items-center gap-1.5 text-xs capitalize text-ems-muted">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
              {status.replaceAll('_', ' ')}
            </span>
          ))}
        </div>
      </div>

      {mapError ? (
        <div className="rounded-xl border border-emergency-red/30 bg-emergency-red/10 p-5 text-sm text-emergency-red">
          {mapError}
        </div>
      ) : (
        <>
          {!mapReady && (
            <div className="flex h-96 items-center justify-center rounded-xl bg-ems-dark">
              <Loader />
            </div>
          )}
          <div
            ref={containerRef}
            className="w-full overflow-hidden rounded-xl"
            style={{ height: mapReady ? 460 : 0 }}
            aria-label="Map showing ambulance locations"
          />
          {mapReady && mappedCount === 0 && (
            <p className="mt-3 text-center text-xs text-ems-muted">
              No ambulances currently have valid GPS locations.
            </p>
          )}
        </>
      )}
    </section>
  );
}

function UserSearchField({ label, placeholder, value, onChange, results, onSelect, selected }) {
  return (
    <div>
      <label className="mb-1 block text-xs text-ems-muted">{label}</label>
      <input
        className="ems-input w-full"
        placeholder={placeholder}
        value={value}
        onChange={event => onChange(event.target.value)}
        autoComplete="off"
      />
      {results.length > 0 && (
        <div className="mt-1 max-h-48 overflow-y-auto rounded-xl border border-ems-border bg-ems-dark">
          {results.map(person => (
            <button
              key={person._id}
              type="button"
              className="flex w-full items-center justify-between gap-3 px-4 py-2 text-left text-sm text-ems-white hover:bg-ems-surface"
              onClick={() => onSelect(person)}
            >
              <span>{person.firstName} {person.lastName}</span>
              <span className="text-xs text-ems-muted">{person.phone || ''}</span>
            </button>
          ))}
        </div>
      )}
      {selected && <p className="mt-1 text-xs text-green-400">✓ Selected</p>}
    </div>
  );
}

function AddAmbulanceModal({ onClose, onCreated }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [emtSearch, setEmtSearch] = useState('');
  const [driverSearch, setDriverSearch] = useState('');
  const [emtResults, setEmtResults] = useState([]);
  const [driverResults, setDriverResults] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const updateForm = (key, value) => {
    setForm(current => ({ ...current, [key]: value }));
  };

  const searchUsers = useCallback(async (query, setter) => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setter([]);
      return;
    }

    try {
      // Keep the existing user-search endpoint and query parameters.
      const response = await api.get(
        `/admin/users?role=emt&search=${encodeURIComponent(trimmed)}&limit=5`
      );
      setter(response.data.users || []);
    } catch {
      setter([]);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => searchUsers(emtSearch, setEmtResults), 300);
    return () => window.clearTimeout(timer);
  }, [emtSearch, searchUsers]);

  useEffect(() => {
    const timer = window.setTimeout(() => searchUsers(driverSearch, setDriverResults), 300);
    return () => window.clearTimeout(timer);
  }, [driverSearch, searchUsers]);

  useEffect(() => {
    const onKeyDown = event => {
      if (event.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, saving]);

  const toggleEquipment = item => {
    setForm(current => ({
      ...current,
      equipment: current.equipment.includes(item)
        ? current.equipment.filter(value => value !== item)
        : [...current.equipment, item],
    }));
  };

  const handleSubmit = async event => {
    event.preventDefault();
    setError('');

    const registrationNumber = form.registrationNumber.trim().toUpperCase();
    if (!registrationNumber || !form.type || !form.county) {
      setError('Registration number, type and county are required.');
      return;
    }

    if (!Number.isInteger(Number(form.capacity)) || Number(form.capacity) < 1 || Number(form.capacity) > 10) {
      setError('Patient capacity must be between 1 and 10.');
      return;
    }

    setSaving(true);
    try {
      // Existing create endpoint and payload fields are preserved.
      const response = await api.post('/admin/fleet', {
        ...form,
        registrationNumber,
        capacity: Number(form.capacity),
      });

      onCreated(response.data.ambulance);
      onClose();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Failed to create ambulance. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const selectPerson = (person, field, setter, searchSetter) => {
    updateForm(field, person._id);
    searchSetter(`${person.firstName} ${person.lastName}`.trim());
    setter([]);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="presentation"
      onMouseDown={event => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-ems-border bg-ems-surface shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-ambulance-title"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-ems-border bg-ems-surface p-5 sm:p-6">
          <h2 id="add-ambulance-title" className="flex items-center gap-2 font-display text-lg text-ems-white">
            <FiTruck className="text-emergency-red" /> Add Ambulance
          </h2>
          <button type="button" onClick={onClose} disabled={saving} className="text-ems-muted hover:text-white" aria-label="Close dialog">
            <FiX size={20} />
          </button>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          {error && (
            <div role="alert" className="rounded-xl border border-emergency-red/30 bg-emergency-red/10 px-4 py-3 text-sm text-emergency-red">
              {error}
            </div>
          )}

          <div>
            <h3 className="mb-3 text-sm font-semibold text-ems-white">Vehicle details</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs text-ems-muted">Registration number *</label>
                <input
                  required
                  maxLength={20}
                  className="ems-input w-full uppercase"
                  placeholder="e.g. KCA 123A"
                  value={form.registrationNumber}
                  onChange={event => updateForm('registrationNumber', event.target.value.toUpperCase())}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-ems-muted">Ambulance type *</label>
                <select required className="ems-input w-full capitalize" value={form.type} onChange={event => updateForm('type', event.target.value)}>
                  {AMBULANCE_TYPES.map(type => <option key={type} value={type}>{type}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-ems-muted">County *</label>
                <select required className="ems-input w-full" value={form.county} onChange={event => updateForm('county', event.target.value)}>
                  <option value="">Select county...</option>
                  {KENYA_COUNTIES.map(county => <option key={county} value={county}>{county}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-ems-muted">Initial status</label>
                <select className="ems-input w-full capitalize" value={form.status} onChange={event => updateForm('status', event.target.value)}>
                  {Object.keys(STATUS_COLORS).map(status => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs text-ems-muted">Patient capacity</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  required
                  className="ems-input w-full"
                  value={form.capacity}
                  onChange={event => updateForm('capacity', event.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="border-t border-ems-border pt-5">
            <h3 className="mb-3 text-sm font-semibold text-ems-white">Crew assignment</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <UserSearchField
                label="Assign EMT"
                placeholder="Search EMT by name..."
                value={emtSearch}
                onChange={value => { setEmtSearch(value); updateForm('emt', ''); }}
                results={emtResults}
                selected={form.emt}
                onSelect={person => selectPerson(person, 'emt', setEmtResults, setEmtSearch)}
              />
              <UserSearchField
                label="Assign driver"
                placeholder="Search driver by name..."
                value={driverSearch}
                onChange={value => { setDriverSearch(value); updateForm('driver', ''); }}
                results={driverResults}
                selected={form.driver}
                onSelect={person => selectPerson(person, 'driver', setDriverResults, setDriverSearch)}
              />
            </div>
            <p className="mt-2 text-xs text-ems-muted">
              Crew lookup continues to use your existing <code>/admin/users</code> endpoint and <code>role=emt</code> parameter.
            </p>
          </div>

          <div className="border-t border-ems-border pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ems-white">Equipment</h3>
              <span className="text-xs text-ems-muted">{form.equipment.length} selected</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {EQUIPMENT_OPTIONS.map(item => {
                const selected = form.equipment.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleEquipment(item)}
                    aria-pressed={selected}
                    className={cx(
                      'rounded-lg border px-3 py-1.5 text-xs transition-colors',
                      selected
                        ? 'border-emergency-red bg-emergency-red/20 text-emergency-red'
                        : 'border-ems-border text-ems-muted hover:text-white'
                    )}
                  >
                    {selected ? '✓ ' : ''}{item}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-ems-border pt-5">
            <label className="mb-1 block text-xs text-ems-muted">Notes</label>
            <textarea
              rows={3}
              maxLength={1000}
              className="ems-input w-full resize-y"
              placeholder="Optional vehicle notes..."
              value={form.notes}
              onChange={event => updateForm('notes', event.target.value)}
            />
            <p className="mt-1 text-right text-xs text-ems-muted">{form.notes.length}/1000</p>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-ems-border p-5 sm:px-6">
          <button type="button" onClick={onClose} disabled={saving} className="btn-ghost px-5 py-2.5 text-sm">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-emergency flex items-center gap-2 px-5 py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-60">
            {saving ? <Loader size="sm" /> : <FiPlus size={14} />}
            {saving ? 'Creating...' : 'Add ambulance'}
          </button>
        </div>
      </form>
    </div>
  );
}

function StatCard({ label, value, color, icon: Icon }) {
  return (
    <div className="ems-card py-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs text-ems-muted">{label}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums" style={{ color: color || 'inherit' }}>{value}</p>
        </div>
        {Icon && <Icon className="text-ems-muted" size={19} />}
      </div>
    </div>
  );
}

export default function AdminFleet() {
  const { user } = useAuth();
  const [ambulances, setAmbulances] = useState([]);
  const [stats, setStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [filters, setFilters] = useState({ status: '', county: '' });
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [activeTab, setActiveTab] = useState('table');
  const [sortBy, setSortBy] = useState('registrationNumber');
  const [sortDirection, setSortDirection] = useState('asc');
  const [copiedId, setCopiedId] = useState('');

  const fetchFleet = useCallback(async ({ quiet = false } = {}) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);

    setLoadError('');
    try {
      const params = new URLSearchParams(
        Object.fromEntries(Object.entries(filters).filter(([, value]) => value))
      );
      // Existing fleet endpoint and status/county query parameters are unchanged.
      const response = await api.get(`/admin/fleet?${params.toString()}`);
      setAmbulances(response.data.ambulances || []);
      setStats(response.data.stats || []);
    } catch (error) {
      console.error('Failed to fetch fleet:', error);
      setLoadError(error.response?.data?.message || 'Unable to load fleet data. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchFleet();
  }, [fetchFleet]);

  useEffect(() => {
    if (user?._id) joinUserRoom(user._id);

    const socket = getSocket();
    if (!socket) return undefined;

    const onReconnect = () => {
      if (user?._id) joinUserRoom(user._id);
      fetchFleet({ quiet: true });
    };

    socket.on('connect', onReconnect);
    return () => socket.off('connect', onReconnect);
  }, [user?._id, fetchFleet]);

  useEffect(() => {
    const interval = window.setInterval(() => fetchFleet({ quiet: true }), 15000);
    return () => window.clearInterval(interval);
  }, [fetchFleet]);

  // Existing real-time event name and location payload handling are preserved.
  useSocket('ambulance_location_update', data => {
    const ambulanceId = data.ambulanceId || data.id;
    if (!ambulanceId) return;

    setAmbulances(previous => previous.map(ambulance => (
      ambulance._id === ambulanceId
        ? {
            ...ambulance,
            location: { type: 'Point', coordinates: data.coordinates },
            status: data.status || ambulance.status,
            lastPing: data.lastPing || new Date().toISOString(),
          }
        : ambulance
    )));
  }, []);

  const computedStats = useMemo(() => {
    const counts = ambulances.reduce((result, ambulance) => {
      result[ambulance.status] = (result[ambulance.status] || 0) + 1;
      return result;
    }, {});
    return counts;
  }, [ambulances]);

  const displayedStats = useMemo(() => {
    if (stats.length) return stats;
    return Object.entries(computedStats).map(([_id, count]) => ({ _id, count }));
  }, [stats, computedStats]);

  const filteredAmbulances = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = ambulances.filter(ambulance => {
      if (!query) return true;
      const crew = [
        ambulance.emt?.firstName, ambulance.emt?.lastName,
        ambulance.driver?.firstName, ambulance.driver?.lastName,
      ].filter(Boolean).join(' ');

      return [
        ambulance.registrationNumber,
        ambulance.type,
        ambulance.county,
        ambulance.status,
        crew,
      ].filter(Boolean).join(' ').toLowerCase().includes(query);
    });

    return filtered.sort((a, b) => {
      const first = String(a[sortBy] ?? '').toLowerCase();
      const second = String(b[sortBy] ?? '').toLowerCase();
      const comparison = first.localeCompare(second, undefined, { numeric: true });
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [ambulances, search, sortBy, sortDirection]);

  const handleCreated = ambulance => {
    if (ambulance) setAmbulances(previous => [ambulance, ...previous]);
    fetchFleet({ quiet: true });
  };

  const copyRegistration = async ambulance => {
    try {
      await navigator.clipboard.writeText(ambulance.registrationNumber || '');
      setCopiedId(ambulance._id);
      window.setTimeout(() => setCopiedId(''), 1600);
    } catch {
      setLoadError('Could not copy registration number. Check browser clipboard permissions.');
    }
  };

  const changeSort = field => {
    if (sortBy === field) {
      setSortDirection(direction => direction === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortDirection('asc');
    }
  };

  const availableCount = computedStats.available || 0;
  const activeCount = ['dispatched', 'enroute', 'on_scene', 'transporting']
    .reduce((total, status) => total + (computedStats[status] || 0), 0);
  const mappedCount = ambulances.filter(ambulance => getCoordinates(ambulance)).length;

  return (
    <AdminLayout title="Fleet">
      {showModal && (
        <AddAmbulanceModal
          onClose={() => setShowModal(false)}
          onCreated={handleCreated}
        />
      )}

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Total fleet" value={ambulances.length} icon={FiTruck} />
        <StatCard label="Available" value={availableCount} color={STATUS_COLORS.available} icon={FiCheck} />
        <StatCard label="On active duty" value={activeCount} color={STATUS_COLORS.enroute} icon={FiActivity} />
        <StatCard label="Maintenance" value={computedStats.maintenance || 0} color={STATUS_COLORS.maintenance} icon={FiRefreshCw} />
        <StatCard label="Offline" value={computedStats.offline || 0} color={STATUS_COLORS.offline} icon={FiX} />
        <StatCard label="GPS reporting" value={mappedCount} color="#3B82F6" icon={FiMapPin} />
      </div>

      <section className="ems-card mb-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-ems-white">Fleet controls</h3>
            <p className="mt-1 text-xs text-ems-muted">Search, filter and manage registered ambulances</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => fetchFleet({ quiet: true })}
              disabled={refreshing}
              className="flex items-center justify-center gap-2 rounded-xl border border-ems-border px-3 py-2 text-sm text-ems-muted hover:text-white disabled:opacity-50"
            >
              <FiRefreshCw className={refreshing ? 'animate-spin' : ''} size={14} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="btn-emergency flex items-center justify-center gap-2 px-4 py-2 text-sm"
            >
              <FiPlus size={14} /> Add ambulance
            </button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="relative">
            <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted" size={15} />
            <input
              value={search}
              onChange={event => setSearch(event.target.value)}
              placeholder="Search registration, crew, type..."
              className="ems-input w-full pl-9 text-sm"
            />
          </div>
          <select
            value={filters.status}
            onChange={event => setFilters(current => ({ ...current, status: event.target.value }))}
            className="ems-input text-sm"
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {Object.keys(STATUS_COLORS).map(status => (
              <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>
            ))}
          </select>
          <input
            value={filters.county}
            onChange={event => setFilters(current => ({ ...current, county: event.target.value }))}
            placeholder="Filter by county..."
            className="ems-input text-sm"
            aria-label="Filter by county"
          />
          <button
            type="button"
            onClick={() => {
              setFilters({ status: '', county: '' });
              setSearch('');
            }}
            className="flex items-center justify-center gap-2 rounded-xl border border-ems-border px-3 py-2 text-sm text-ems-muted hover:text-white"
          >
            <FiFilter size={14} /> Clear filters
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ems-muted">
          <span>{filteredAmbulances.length} result{filteredAmbulances.length === 1 ? '' : 's'} shown</span>
          <span className="flex items-center gap-1"><FiClock size={12} /> Auto-refresh every 15 seconds</span>
        </div>
      </section>

      {loadError && (
        <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emergency-red/30 bg-emergency-red/10 px-4 py-3 text-sm text-emergency-red">
          <span>{loadError}</span>
          <button type="button" onClick={() => fetchFleet()} className="underline">Try again</button>
        </div>
      )}

      <div className="mb-4 flex gap-2">
        {[
          { id: 'table', label: '📋 Table' },
          { id: 'map', label: '🗺 Live map' },
        ].map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={cx(
              'rounded-xl px-4 py-2 text-sm transition-colors',
              activeTab === tab.id
                ? 'bg-emergency-red text-white'
                : 'border border-ems-border text-ems-muted hover:text-white'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'map' && <FleetMap ambulances={filteredAmbulances} />}

      {activeTab === 'table' && (
        <section className="ems-card">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-ems-white">Ambulances ({filteredAmbulances.length})</h3>
            <span className="text-xs text-ems-muted">Select a column heading to sort</span>
          </div>

          {loading ? (
            <div className="flex justify-center py-16"><Loader /></div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-sm">
                <thead>
                  <tr className="border-b border-ems-border text-left text-xs uppercase tracking-wider text-ems-muted">
                    {[
                      ['registrationNumber', 'Registration'],
                      ['type', 'Type'],
                      ['county', 'County'],
                      ['status', 'Status'],
                    ].map(([field, label]) => (
                      <th key={field} className="pb-3 pr-4">
                        <button type="button" onClick={() => changeSort(field)} className="hover:text-white">
                          {label}{sortBy === field ? (sortDirection === 'asc' ? ' ↑' : ' ↓') : ''}
                        </button>
                      </th>
                    ))}
                    <th className="pb-3 pr-4">EMT</th>
                    <th className="pb-3 pr-4">Driver</th>
                    <th className="pb-3 pr-4">Equipment</th>
                    <th className="pb-3 pr-4">Last ping</th>
                    <th className="pb-3">GPS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ems-border">
                  {filteredAmbulances.map(ambulance => {
                    const coordinates = getCoordinates(ambulance);
                    const copied = copiedId === ambulance._id;

                    return (
                      <tr key={ambulance._id} className="transition-colors hover:bg-ems-dark/70">
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-ems-white">{ambulance.registrationNumber || '—'}</span>
                            <button
                              type="button"
                              onClick={() => copyRegistration(ambulance)}
                              className="text-ems-muted hover:text-white"
                              title="Copy registration"
                              aria-label={`Copy ${ambulance.registrationNumber || 'registration'}`}
                            >
                              {copied ? <FiCheck size={13} className="text-green-400" /> : <FiCopy size={13} />}
                            </button>
                          </div>
                        </td>
                        <td className="py-3 pr-4 capitalize text-ems-muted">{ambulance.type || '—'}</td>
                        <td className="py-3 pr-4 text-ems-muted">{ambulance.county || '—'}</td>
                        <td className="py-3 pr-4"><StatusBadge status={ambulance.status} /></td>
                        <td className="py-3 pr-4 text-xs text-ems-muted">
                          {ambulance.emt ? `${ambulance.emt.firstName || ''} ${ambulance.emt.lastName || ''}`.trim() : '—'}
                        </td>
                        <td className="py-3 pr-4 text-xs text-ems-muted">
                          {ambulance.driver ? `${ambulance.driver.firstName || ''} ${ambulance.driver.lastName || ''}`.trim() : '—'}
                        </td>
                        <td className="py-3 pr-4 text-xs text-ems-muted">
                          {ambulance.equipment?.length
                            ? `${ambulance.equipment.slice(0, 2).join(', ')}${ambulance.equipment.length > 2 ? ` +${ambulance.equipment.length - 2}` : ''}`
                            : '—'}
                        </td>
                        <td className="py-3 pr-4 text-xs text-ems-muted">{formatTime(ambulance.lastPing)}</td>
                        <td className="py-3">
                          {coordinates
                            ? <span className="text-xs text-green-400">Available</span>
                            : <span className="text-xs text-ems-muted">No signal</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {filteredAmbulances.length === 0 && (
                <div className="py-14 text-center">
                  <FiTruck className="mx-auto mb-3 text-ems-muted" size={28} />
                  <p className="text-sm text-ems-white">No ambulances found</p>
                  <p className="mt-1 text-xs text-ems-muted">Try changing your search or filters.</p>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </AdminLayout>
  );
}