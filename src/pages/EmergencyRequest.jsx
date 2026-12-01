import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout';
import { useEmergency } from '../context/EmergencyContext';
import { useLocation } from '../hooks/useLocation';
import { KENYAN_COUNTIES } from '../utils/constants';
import toast from 'react-hot-toast';
import {
  FiMapPin,
  FiAlertTriangle,
  FiWifi,
  FiNavigation,
  FiSearch,
  FiCheckCircle,
  FiRefreshCw,
  FiInfo,
  FiShield,
  FiArrowLeft,
  FiArrowRight,
  FiMap,
  FiClock,
  FiX,
} from 'react-icons/fi';
import Loader from '../components/Loader';
import AlertBox from '../components/AlertBox';

const EMERGENCY_TYPES = [
  // Critical
  { value: 'cardiac_arrest', label: 'Cardiac Arrest', icon: '💔', severity: 'critical', color: '#FF3B30' },
  { value: 'stroke', label: 'Stroke', icon: '🧠', severity: 'critical', color: '#FF3B30' },
  { value: 'severe_bleeding', label: 'Severe Bleeding', icon: '🩸', severity: 'critical', color: '#FF3B30' },
  { value: 'choking', label: 'Choking', icon: '🫁', severity: 'critical', color: '#FF3B30' },
  { value: 'drowning', label: 'Drowning', icon: '🌊', severity: 'critical', color: '#FF3B30' },
  { value: 'anaphylaxis', label: 'Severe Allergy / Anaphylaxis', icon: '⚠️', severity: 'critical', color: '#FF3B30' },

  // High
  { value: 'trauma', label: 'Trauma / Accident', icon: '🩹', severity: 'high', color: '#F59E0B' },
  { value: 'road_accident', label: 'Road Traffic Accident', icon: '🚗', severity: 'high', color: '#F59E0B' },
  { value: 'cardiac', label: 'Chest Pain / Cardiac', icon: '❤️', severity: 'high', color: '#F59E0B' },
  { value: 'breathing', label: 'Breathing Difficulty', icon: '😮‍💨', severity: 'high', color: '#F59E0B' },
  { value: 'unconscious', label: 'Unconscious / Unresponsive', icon: '😶', severity: 'high', color: '#F59E0B' },
  { value: 'seizure', label: 'Seizure / Convulsions', icon: '⚡', severity: 'high', color: '#F59E0B' },
  { value: 'obstetric', label: 'Obstetric / Childbirth', icon: '🤱', severity: 'high', color: '#F59E0B' },
  { value: 'pediatric', label: 'Child Emergency', icon: '👶', severity: 'high', color: '#F59E0B' },
  { value: 'burns', label: 'Burns', icon: '🔥', severity: 'high', color: '#F59E0B' },
  { value: 'poisoning', label: 'Poisoning / Overdose', icon: '☠️', severity: 'high', color: '#F59E0B' },
  { value: 'electrocution', label: 'Electrocution', icon: '⚡', severity: 'high', color: '#F59E0B' },
  { value: 'assault', label: 'Assault / Violence', icon: '🆘', severity: 'high', color: '#F59E0B' },

  // Medium
  { value: 'fracture', label: 'Fracture / Broken Bone', icon: '🦴', severity: 'medium', color: '#3B82F6' },
  { value: 'fall', label: 'Fall / Slip', icon: '🧍', severity: 'medium', color: '#3B82F6' },
  { value: 'diabetic', label: 'Diabetic Emergency', icon: '🩺', severity: 'medium', color: '#3B82F6' },
  { value: 'mental_health', label: 'Mental Health Crisis', icon: '🧘', severity: 'medium', color: '#3B82F6' },
  { value: 'eye_injury', label: 'Eye Injury', icon: '👁️', severity: 'medium', color: '#3B82F6' },
  { value: 'animal_bite', label: 'Animal / Snake Bite', icon: '🐍', severity: 'medium', color: '#3B82F6' },
  { value: 'heat_stroke', label: 'Heat Stroke / Dehydration', icon: '🌡️', severity: 'medium', color: '#3B82F6' },
  { value: 'industrial', label: 'Industrial / Work Accident', icon: '🏭', severity: 'medium', color: '#3B82F6' },

  // Lower
  { value: 'abdominal_pain', label: 'Severe Abdominal Pain', icon: '🤢', severity: 'low', color: '#22C55E' },
  { value: 'allergic', label: 'Allergic Reaction', icon: '🤧', severity: 'low', color: '#22C55E' },
  { value: 'headache', label: 'Severe Headache / Migraine', icon: '🤕', severity: 'low', color: '#22C55E' },
  { value: 'other', label: 'Other Emergency', icon: '🚑', severity: 'low', color: '#22C55E' },
];

const SEVERITY_LABELS = {
  critical: {
    label: 'CRITICAL',
    color: '#FF3B30',
    bg: 'bg-red-500/10 border-red-500/30',
    description: 'Immediately life-threatening',
  },
  high: {
    label: 'HIGH',
    color: '#F59E0B',
    bg: 'bg-amber-500/10 border-amber-500/30',
    description: 'Requires urgent medical attention',
  },
  medium: {
    label: 'MEDIUM',
    color: '#3B82F6',
    bg: 'bg-blue-500/10 border-blue-500/30',
    description: 'Needs medical assessment',
  },
  low: {
    label: 'LOW',
    color: '#22C55E',
    bg: 'bg-green-500/10 border-green-500/30',
    description: 'Other medical assistance',
  },
};

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low'];

const STEPS = [
  { number: 1, label: 'Emergency Type' },
  { number: 2, label: 'Your Location' },
  { number: 3, label: 'Confirm & Dispatch' },
];

const MAX_DESCRIPTION_LENGTH = 1000;
const MAX_ADDRESS_LENGTH = 250;

export default function EmergencyRequest() {
  const navigate = useNavigate();
  const { createEmergency } = useEmergency();

  const {
    location,
    loading: locLoading,
    error: locError,
    getLocation,
  } = useLocation();

  const [step, setStep] = useState(1);
  const [selectedType, setSelectedType] = useState('');
  const [description, setDescription] = useState('');
  const [what3words, setWhat3words] = useState('');
  const [county, setCounty] = useState('');
  const [manualAddress, setManualAddress] = useState('');
  const [useGPS, setUseGPS] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [typeSearch, setTypeSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  // Keep the online indicator current.
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const selectedTypeInfo = useMemo(
    () => EMERGENCY_TYPES.find((type) => type.value === selectedType),
    [selectedType]
  );

  const filteredTypes = useMemo(() => {
    const search = typeSearch.trim().toLowerCase();

    return EMERGENCY_TYPES.filter((type) => {
      const matchesSearch =
        !search ||
        type.label.toLowerCase().includes(search) ||
        type.value.toLowerCase().includes(search);

      const matchesSeverity =
        !severityFilter || type.severity === severityFilter;

      return matchesSearch && matchesSeverity;
    });
  }, [typeSearch, severityFilter]);

  const groupedTypes = useMemo(() => {
    return SEVERITY_ORDER.reduce((groups, severity) => {
      const items = filteredTypes.filter(
        (type) => type.severity === severity
      );

      if (items.length) {
        groups[severity] = items;
      }

      return groups;
    }, {});
  }, [filteredTypes]);

  const hasGPSLocation =
    location &&
    Number.isFinite(Number(location.lat)) &&
    Number.isFinite(Number(location.lng));

  const hasManualLocation =
    Boolean(manualAddress.trim()) || Boolean(what3words.trim());

  const canContinueToReview =
    (useGPS && hasGPSLocation) || hasManualLocation;

  const locationAccuracy = Number.isFinite(Number(location?.accuracy))
    ? Math.round(Number(location.accuracy))
    : null;

  const handleGPSChange = (enabled) => {
    setUseGPS(enabled);

    if (enabled && !hasGPSLocation && !locLoading) {
      getLocation();
    }
  };

  const handleNextFromType = () => {
    if (!selectedType) {
      toast.error('Please select an emergency type.');
      return;
    }

    setStep(2);
  };

  const handleNextFromLocation = () => {
    if (!canContinueToReview) {
      toast.error(
        'Please detect your GPS location or enter a street, area, or what3words address.'
      );
      return;
    }

    setStep(3);
  };

  const handleSubmit = async () => {
    if (submitting) return;

    if (!selectedType) {
      toast.error('Please select an emergency type.');
      setStep(1);
      return;
    }

    const hasValidGPS = useGPS && hasGPSLocation;

    if (!hasValidGPS && !hasManualLocation) {
      toast.error('Please provide a valid emergency location.');
      setStep(2);
      return;
    }

    if (!isOnline) {
      toast.error('You appear to be offline. Reconnect before dispatching.');
      return;
    }

    // Coordinates are [longitude, latitude], as expected by the existing API.
    // Never send made-up coordinates when GPS is unavailable.
    const coordinates = hasValidGPS
      ? [Number(location.lng), Number(location.lat)]
      : null;

    const addressParts = [
      manualAddress.trim(),
      county.trim(),
    ].filter(Boolean);

    const address =
      addressParts.join(', ') ||
      (hasValidGPS ? 'Location detected via GPS' : '');

    setSubmitting(true);

    try {
      const result = await createEmergency({
        type: selectedType,
        description: description.trim(),
        coordinates,
        address,
        what3words: what3words.trim(),
        county,
      });

      const emergencyId = result?.emergency?._id;

      if (!result?.success && !emergencyId) {
        throw new Error(
          result?.message || 'The emergency request could not be confirmed.'
        );
      }

      toast.success(
        result?.eta != null
          ? `Emergency request submitted. Estimated response time: ${result.eta} minutes.`
          : 'Emergency request submitted successfully.'
      );

      if (emergencyId) {
        navigate(`/tracking/${emergencyId}`);
      } else {
        toast.error(
          'Your request was submitted, but a tracking reference was not returned. Please contact dispatch.'
        );
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
        error.message ||
        'Failed to dispatch. Please call 0700 395 395.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetTypeFilters = () => {
    setTypeSearch('');
    setSeverityFilter('');
  };

  const renderLocationStatus = () => {
    if (locLoading) {
      return (
        <div className="flex items-center gap-2 text-sm text-ems-muted">
          <Loader size="sm" />
          <span>Getting your current location...</span>
        </div>
      );
    }

    if (hasGPSLocation) {
      return (
        <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-3">
          <div className="flex items-center gap-2 text-sm font-medium text-green-400">
            <FiCheckCircle />
            GPS location detected
          </div>

          <p className="mt-2 break-all text-xs text-ems-muted">
            Latitude: {Number(location.lat).toFixed(6)}
            <br />
            Longitude: {Number(location.lng).toFixed(6)}
          </p>

          {locationAccuracy !== null && (
            <p className="mt-1 text-xs text-ems-muted">
              Estimated accuracy: ±{locationAccuracy} metres
            </p>
          )}
        </div>
      );
    }

    if (locError) {
      return (
        <AlertBox
          type="warning"
          message="GPS could not determine your location. You can retry or enter your location manually."
        />
      );
    }

    return (
      <div className="rounded-xl border border-ems-border bg-ems-dark/50 p-3">
        <p className="text-sm text-ems-muted">
          Your GPS location has not been detected yet.
        </p>

        <button
          type="button"
          onClick={getLocation}
          className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-emergency-red hover:underline"
        >
          <FiRefreshCw />
          Detect my location
        </button>
      </div>
    );
  };

  return (
    <DashboardLayout title="Emergency Request">
      <div className="space-y-6">
        {/* Emergency contact warning */}
        <div className="flex items-start gap-4 rounded-2xl bg-emergency-red p-4 text-white shadow-lg">
          <FiAlertTriangle
            size={25}
            className="mt-0.5 flex-shrink-0"
          />

          <div className="min-w-0">
            <p className="font-bold">
              Life-threatening emergency?
            </p>

            <p className="mt-1 text-sm leading-relaxed opacity-95">
              Call <strong>1514 (Toll Free)</strong> or{' '}
              <strong>0700 395 395</strong> immediately for urgent assistance.
              Do not wait for this form if someone is in immediate danger.
            </p>
          </div>
        </div>

        {!isOnline && (
          <AlertBox
            type="warning"
            message="You are currently offline. Reconnect to the internet before submitting an emergency request. If this is life-threatening, call 1514 or 0700 395 395."
          />
        )}

        <div className="mx-auto max-w-3xl">
          {/* Progress */}
          <div className="mb-8">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-ems-muted">
                Emergency request progress
              </p>

              <p className="text-xs font-semibold text-ems-white">
                Step {step} of 3
              </p>
            </div>

            <div className="mb-5 flex gap-1.5">
              {STEPS.map((item) => (
                <div
                  key={item.number}
                  className={`h-1.5 flex-1 rounded-full transition-all ${
                    item.number <= step
                      ? 'bg-emergency-red'
                      : 'bg-ems-border'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {STEPS.map((item, index) => (
                <div
                  key={item.number}
                  className="flex min-w-0 flex-1 items-center gap-2"
                >
                  <div
                    className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-sm font-bold transition-all ${
                      item.number < step
                        ? 'bg-green-500 text-white'
                        : item.number === step
                        ? 'bg-emergency-red text-white'
                        : 'border border-ems-border bg-ems-card text-ems-muted'
                    }`}
                  >
                    {item.number < step ? (
                      <FiCheckCircle />
                    ) : (
                      item.number
                    )}
                  </div>

                  <span
                    className={`hidden truncate text-xs sm:block sm:text-sm ${
                      item.number === step
                        ? 'font-semibold text-ems-white'
                        : 'text-ems-muted'
                    }`}
                  >
                    {item.label}
                  </span>

                  {index < STEPS.length - 1 && (
                    <div className="hidden h-px flex-1 bg-ems-border lg:block" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* STEP 1: Emergency type */}
          {step === 1 && (
            <section className="space-y-5">
              <div>
                <h2 className="text-xl font-display text-ems-white sm:text-2xl">
                  WHAT IS YOUR EMERGENCY?
                </h2>

                <p className="mt-1 text-sm text-ems-muted">
                  Select the closest match. The dispatch team will assess the
                  situation and determine the appropriate response.
                </p>
              </div>

              {/* Search and filters */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_170px]">
                <div className="relative">
                  <FiSearch
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted"
                    size={17}
                  />

                  <input
                    type="search"
                    value={typeSearch}
                    onChange={(event) => setTypeSearch(event.target.value)}
                    placeholder="Search emergency type..."
                    className="ems-input w-full pl-10 text-sm"
                    aria-label="Search emergency types"
                  />

                  {typeSearch && (
                    <button
                      type="button"
                      onClick={() => setTypeSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-ems-muted hover:text-ems-white"
                      aria-label="Clear search"
                    >
                      <FiX />
                    </button>
                  )}
                </div>

                <select
                  value={severityFilter}
                  onChange={(event) => setSeverityFilter(event.target.value)}
                  className="ems-input w-full text-sm"
                  aria-label="Filter by severity"
                >
                  <option value="">All Severities</option>
                  {SEVERITY_ORDER.map((severity) => (
                    <option key={severity} value={severity}>
                      {severity.charAt(0).toUpperCase() + severity.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Selected emergency */}
              {selectedTypeInfo && (
                <div className="flex items-center gap-3 rounded-xl border border-emergency-red/40 bg-emergency-red/10 px-4 py-3">
                  <span className="text-2xl">
                    {selectedTypeInfo.icon}
                  </span>

                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ems-white">
                      {selectedTypeInfo.label}
                    </p>

                    <p className="text-xs text-ems-muted">
                      Selected emergency type
                    </p>
                  </div>

                  <span
                    className="ml-auto flex-shrink-0 rounded-full px-2.5 py-1 text-xs font-bold"
                    style={{
                      color: selectedTypeInfo.color,
                      backgroundColor: `${selectedTypeInfo.color}20`,
                    }}
                  >
                    {selectedTypeInfo.severity.toUpperCase()}
                  </span>
                </div>
              )}

              {/* Emergency type groups */}
              <div className="max-h-[480px] space-y-5 overflow-y-auto pr-1">
                {Object.entries(groupedTypes).map(([severity, types]) => {
                  const severityInfo = SEVERITY_LABELS[severity];

                  return (
                    <div key={severity}>
                      <div
                        className={`mb-3 flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 ${severityInfo.bg}`}
                      >
                        <span
                          className="text-xs font-bold tracking-wide"
                          style={{ color: severityInfo.color }}
                        >
                          {severityInfo.label}
                        </span>

                        <span className="text-xs text-ems-muted">
                          {severityInfo.description}
                        </span>

                        <span className="ml-auto text-xs text-ems-muted">
                          {types.length} {types.length === 1 ? 'type' : 'types'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {types.map((type) => {
                          const isSelected = selectedType === type.value;

                          return (
                            <button
                              key={type.value}
                              type="button"
                              onClick={() => setSelectedType(type.value)}
                              aria-pressed={isSelected}
                              className={`group flex min-h-[76px] items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                                isSelected
                                  ? 'border-emergency-red bg-emergency-red/10 ring-1 ring-emergency-red/30'
                                  : 'border-ems-border bg-ems-card hover:border-emergency-red/50 hover:bg-ems-card/80'
                              }`}
                            >
                              <span className="text-2xl">
                                {type.icon}
                              </span>

                              <span className="min-w-0 flex-1">
                                <span className="block text-sm font-medium leading-snug text-ems-white">
                                  {type.label}
                                </span>

                                <span
                                  className="mt-1 block text-[10px] font-semibold uppercase tracking-wider"
                                  style={{ color: type.color }}
                                >
                                  {type.severity}
                                </span>
                              </span>

                              {isSelected && (
                                <FiCheckCircle
                                  className="flex-shrink-0 text-emergency-red"
                                  size={19}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                {filteredTypes.length === 0 && (
                  <div className="rounded-xl border border-ems-border bg-ems-card py-10 text-center">
                    <FiSearch
                      size={28}
                      className="mx-auto mb-3 text-ems-muted"
                    />

                    <p className="font-medium text-ems-white">
                      No emergency types found
                    </p>

                    <p className="mt-1 text-sm text-ems-muted">
                      Try another search or clear your filters.
                    </p>

                    <button
                      type="button"
                      onClick={resetTypeFilters}
                      className="mt-3 text-sm font-medium text-emergency-red hover:underline"
                    >
                      Clear filters
                    </button>
                  </div>
                )}
              </div>

              {/* Additional details */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label
                    htmlFor="emergency-description"
                    className="text-sm font-medium text-ems-light"
                  >
                    Additional Details
                    <span className="ml-1 text-xs font-normal text-ems-muted">
                      (Optional)
                    </span>
                  </label>

                  <span className="text-xs text-ems-muted">
                    {description.length}/{MAX_DESCRIPTION_LENGTH}
                  </span>
                </div>

                <textarea
                  id="emergency-description"
                  value={description}
                  onChange={(event) =>
                    setDescription(
                      event.target.value.slice(0, MAX_DESCRIPTION_LENGTH)
                    )
                  }
                  rows={4}
                  maxLength={MAX_DESCRIPTION_LENGTH}
                  placeholder="Describe what happened, the patient's age, visible injuries, whether they are conscious, and any other useful details..."
                  className="ems-input w-full resize-none"
                />

                <p className="mt-1 text-xs text-ems-muted">
                  Only include details that may help responders prepare.
                </p>
              </div>

              <button
                type="button"
                disabled={!selectedType}
                onClick={handleNextFromType}
                className="btn-emergency flex w-full items-center justify-center gap-2 py-4 font-bold disabled:cursor-not-allowed disabled:opacity-40"
              >
                Continue to Location
                <FiArrowRight />
              </button>
            </section>
          )}

          {/* STEP 2: Location */}
          {step === 2 && (
            <section className="space-y-6">
              <div>
                <h2 className="text-xl font-display text-ems-white sm:text-2xl">
                  WHERE ARE YOU?
                </h2>

                <p className="mt-1 text-sm text-ems-muted">
                  Give responders an accurate location. GPS is recommended,
                  but you can also provide your location manually.
                </p>
              </div>

              {/* GPS card */}
              <div className="ems-card space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl ${
                        useGPS
                          ? 'bg-emergency-red/10 text-emergency-red'
                          : 'bg-ems-dark text-ems-muted'
                      }`}
                    >
                      <FiNavigation size={20} />
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-ems-white">
                        Use GPS Location
                      </p>

                      <p className="text-xs text-ems-muted">
                        Automatically share your coordinates
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={useGPS}
                    aria-label="Use GPS location"
                    onClick={() => handleGPSChange(!useGPS)}
                    className={`relative h-6 w-12 flex-shrink-0 rounded-full transition-colors ${
                      useGPS ? 'bg-emergency-red' : 'bg-ems-border'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                        useGPS ? 'translate-x-6' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                {useGPS && (
                  <div className="border-t border-ems-border pt-4">
                    {renderLocationStatus()}

                    {hasGPSLocation && (
                      <button
                        type="button"
                        onClick={getLocation}
                        disabled={locLoading}
                        className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-emergency-red hover:underline disabled:opacity-50"
                      >
                        <FiRefreshCw />
                        Refresh GPS location
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Manual location */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <FiMapPin className="text-emergency-red" />

                  <h3 className="font-semibold text-ems-white">
                    Location Details
                  </h3>

                  <span className="text-xs text-ems-muted">
                    (Recommended even with GPS)
                  </span>
                </div>

                <div>
                  <label
                    htmlFor="emergency-county"
                    className="mb-2 block text-sm font-medium text-ems-light"
                  >
                    County
                  </label>

                  <select
                    id="emergency-county"
                    value={county}
                    onChange={(event) => setCounty(event.target.value)}
                    className="ems-input w-full"
                  >
                    <option value="">Select your county</option>

                    {KENYAN_COUNTIES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="emergency-address"
                    className="mb-2 block text-sm font-medium text-ems-light"
                  >
                    Street, Estate, Building or Nearby Landmark
                  </label>

                  <input
                    id="emergency-address"
                    type="text"
                    value={manualAddress}
                    onChange={(event) =>
                      setManualAddress(
                        event.target.value.slice(0, MAX_ADDRESS_LENGTH)
                      )
                    }
                    maxLength={MAX_ADDRESS_LENGTH}
                    placeholder="e.g. Ngong Road, near Junction Mall"
                    className="ems-input w-full"
                  />

                  <p className="mt-1 text-xs text-ems-muted">
                    Include a building name, road, estate, landmark or nearby
                    business if possible.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="emergency-what3words"
                    className="mb-2 flex items-center gap-2 text-sm font-medium text-ems-light"
                  >
                    <FiMap className="text-emergency-red" />
                    what3words Address
                    <span className="text-xs font-normal text-ems-muted">
                      (Optional)
                    </span>
                  </label>

                  <input
                    id="emergency-what3words"
                    type="text"
                    value={what3words}
                    onChange={(event) => setWhat3words(event.target.value)}
                    placeholder="e.g. table.chair.lamp"
                    className="ems-input w-full"
                  />

                  <p className="mt-1 text-xs text-ems-muted">
                    Useful in rural areas or places without a clear street
                    address. Enter the three words separated by dots.
                  </p>
                </div>
              </div>

              {/* Location validation */}
              {!canContinueToReview && (
                <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                  <FiInfo className="mt-0.5 flex-shrink-0 text-amber-400" />

                  <p className="text-xs leading-relaxed text-ems-light">
                    To continue, detect your GPS location or enter a street,
                    estate, landmark, or what3words address.
                  </p>
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="btn-ghost flex flex-1 items-center justify-center gap-2 py-3.5"
                >
                  <FiArrowLeft />
                  Back
                </button>

                <button
                  type="button"
                  disabled={!canContinueToReview}
                  onClick={handleNextFromLocation}
                  className="btn-emergency flex flex-1 items-center justify-center gap-2 py-3.5 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Review Emergency
                  <FiArrowRight />
                </button>
              </div>
            </section>
          )}

          {/* STEP 3: Review and dispatch */}
          {step === 3 && (
            <section className="space-y-6">
              <div>
                <h2 className="text-xl font-display text-ems-white sm:text-2xl">
                  CONFIRM DISPATCH
                </h2>

                <p className="mt-1 text-sm text-ems-muted">
                  Review the information below before sending your emergency
                  request to dispatch.
                </p>
              </div>

              {/* Emergency summary */}
              <div className="ems-card space-y-4">
                <div className="flex items-center justify-between border-b border-ems-border pb-3">
                  <h3 className="font-semibold text-ems-white">
                    Emergency Summary
                  </h3>

                  <span className="rounded-full bg-ems-dark px-2.5 py-1 text-xs text-ems-muted">
                    Review
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  <span className="text-3xl">
                    {selectedTypeInfo?.icon || '🚑'}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ems-white">
                      {selectedTypeInfo?.label || 'Emergency'}
                    </p>

                    {selectedTypeInfo && (
                      <span
                        className="mt-1 inline-flex rounded-full px-2 py-1 text-[10px] font-bold"
                        style={{
                          color: selectedTypeInfo.color,
                          backgroundColor: `${selectedTypeInfo.color}20`,
                        }}
                      >
                        {selectedTypeInfo.severity.toUpperCase()} PRIORITY
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs font-medium text-emergency-red hover:underline"
                  >
                    Edit
                  </button>
                </div>

                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-4 border-b border-ems-border pb-3">
                    <span className="flex-shrink-0 text-sm text-ems-muted">
                      Description
                    </span>

                    <span className="max-w-[65%] whitespace-pre-wrap break-words text-right text-sm text-ems-white">
                      {description.trim() || 'Not provided'}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-4 border-b border-ems-border pb-3">
                    <span className="flex-shrink-0 text-sm text-ems-muted">
                      Location method
                    </span>

                    <span className="text-right text-sm text-ems-white">
                      {useGPS && hasGPSLocation
                        ? 'GPS coordinates'
                        : 'Manual location'}
                    </span>
                  </div>

                  {useGPS && hasGPSLocation && (
                    <div className="flex items-start justify-between gap-4 border-b border-ems-border pb-3">
                      <span className="flex-shrink-0 text-sm text-ems-muted">
                        Coordinates
                      </span>

                      <span className="text-right text-sm text-ems-white">
                        {Number(location.lat).toFixed(5)},{' '}
                        {Number(location.lng).toFixed(5)}
                        {locationAccuracy !== null && (
                          <span className="block text-xs text-ems-muted">
                            ±{locationAccuracy}m accuracy
                          </span>
                        )}
                      </span>
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-4 border-b border-ems-border pb-3">
                    <span className="flex-shrink-0 text-sm text-ems-muted">
                      County
                    </span>

                    <span className="text-right text-sm text-ems-white">
                      {county || 'Not provided'}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-4 border-b border-ems-border pb-3">
                    <span className="flex-shrink-0 text-sm text-ems-muted">
                      Address / Area
                    </span>

                    <span className="max-w-[65%] break-words text-right text-sm text-ems-white">
                      {manualAddress.trim() || 'Not provided'}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-4">
                    <span className="flex-shrink-0 text-sm text-ems-muted">
                      what3words
                    </span>

                    <span className="max-w-[65%] break-words text-right text-sm text-ems-white">
                      {what3words.trim() || 'Not provided'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 text-xs font-medium text-emergency-red hover:underline"
                >
                  <FiMapPin />
                  Edit location details
                </button>
              </div>

              {/* Important notice */}
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
                <div className="flex items-start gap-3">
                  <FiShield
                    size={19}
                    className="mt-0.5 flex-shrink-0 text-amber-400"
                  />

                  <div>
                    <p className="text-sm font-semibold text-ems-white">
                      Please confirm this is a genuine emergency
                    </p>

                    <p className="mt-1 text-xs leading-relaxed text-ems-muted">
                      Submitting this request alerts the emergency dispatch
                      team. Provide accurate details and remain reachable.
                      False emergency reports may have legal consequences.
                    </p>
                  </div>
                </div>
              </div>

              {!isOnline && (
                <AlertBox
                  type="warning"
                  message="You are offline. Reconnect before submitting your emergency request."
                />
              )}

              {/* Dispatch actions */}
              <div className="flex flex-col-reverse gap-3 sm:flex-row">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setStep(2)}
                  className="btn-ghost flex flex-1 items-center justify-center gap-2 py-3.5 disabled:opacity-50"
                >
                  <FiArrowLeft />
                  Back
                </button>

                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={submitting || !isOnline}
                  className="btn-emergency flex flex-1 items-center justify-center gap-2 py-4 text-base font-bold disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader size="sm" />
                      <span>Submitting Request...</span>
                    </>
                  ) : (
                    <>
                      <FiAlertTriangle size={19} />
                      <span>DISPATCH NOW</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-center text-xs text-ems-muted">
                Please keep your phone nearby so responders can contact you.
              </p>
            </section>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}