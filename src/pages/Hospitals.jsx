import { useEffect, useMemo, useState } from 'react';

import MainLayout from '../layouts/MainLayout';
import { KENYAN_COUNTIES } from '../utils/constants';
import api from '../services/api';

import {
  FiPhone,
  FiMapPin,
  FiActivity,
  FiSearch,
  FiCheckCircle,
  FiX,
  FiFilter,
  FiNavigation,
  FiChevronDown,
  FiRefreshCw,
  FiShield,
  FiList,
  FiExternalLink,
  FiHeart,
} from 'react-icons/fi';

import { FaBuilding } from 'react-icons/fa';

// ======================================================
// CONSTANTS
// ======================================================

const LEVEL_LABEL = {
  level_2: 'Level 2',
  level_3: 'Level 3',
  level_4: 'Level 4',
  level_5: 'Level 5',
  level_6: 'Level 6',
};

const HOSPITAL_TYPE_LABELS = {
  public: 'Public',
  private: 'Private',
  faith_based: 'Faith-Based / Mission',
  mission: 'Faith-Based / Mission',
  NGO: 'NGO',
  unknown: 'Ownership not specified',
};

const HOSPITAL_CAPABILITY_LABELS = {
  icu: 'Intensive Care Unit',
  emergency: 'Emergency Services',
  surgery: 'Surgical Services',
  maternity: 'Maternity Services',
  bloodBank: 'Blood Bank',
  dialysis: 'Dialysis',
};

const PAGE_SIZE = 100;

// ======================================================
// HELPERS
// ======================================================

const normalize = (value) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

const formatCapability = (capability) =>
  HOSPITAL_CAPABILITY_LABELS[capability] ||
  String(capability ?? '')
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();

const getHospitalLevel = (level) =>
  LEVEL_LABEL[level] || level || 'Level not specified';

const getHospitalType = (type) => {
  if (!type) return 'Ownership not specified';

  return (
    HOSPITAL_TYPE_LABELS[type] ||
    String(type)
      .replace(/[_-]/g, ' ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase())
  );
};

const getDirectionsUrl = (hospital) => {
  const destination = [
    hospital.name,
    hospital.address,
    hospital.subCounty,
    hospital.county,
    'Kenya',
  ]
    .filter(Boolean)
    .join(', ');

  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    destination
  )}`;
};

const getPhoneUrl = (phone) => {
  const cleaned = String(phone ?? '').replace(/[^\d+]/g, '');

  return cleaned ? `tel:${cleaned}` : null;
};

const getHospitalCapabilities = (hospital) =>
  Object.entries(hospital.capabilities || {})
    .filter(([, enabled]) => enabled === true)
    .map(([name]) => name);

// ======================================================
// FILTER SELECT
// ======================================================

function FilterSelect({
  label,
  value,
  onChange,
  options,
  icon: Icon,
}) {
  return (
    <div className="min-w-0 flex-1">
      <label className="mb-2 block text-xs font-semibold text-ems-muted">
        {label}
      </label>

      <div className="relative">
        {Icon && (
          <Icon
            size={15}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted"
          />
        )}

        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={`ems-input w-full appearance-none ${
            Icon ? 'pl-10' : 'pl-3'
          } pr-9`}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <FiChevronDown
          size={15}
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ems-muted"
        />
      </div>
    </div>
  );
}

// ======================================================
// HOSPITAL CARD
// ======================================================

function HospitalCard({ hospital }) {
  const capabilities = getHospitalCapabilities(hospital);
  const phoneUrl = getPhoneUrl(hospital.phone);

  return (
    <article
      className="
        group flex h-full min-w-0 flex-col
        rounded-2xl border border-ems-border
        bg-ems-card p-5
        transition-all duration-300
        hover:-translate-y-1
        hover:border-emergency-red/40
        hover:shadow-xl hover:shadow-black/10
        sm:p-6
      "
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div
            className="
              mb-3 flex h-11 w-11 items-center
              justify-center rounded-xl
              border border-emergency-red/20
              bg-emergency-red/10
            "
          >
            <FaBuilding
              size={19}
              aria-hidden="true"
              className="text-emergency-red"
            />
          </div>

          <h3
            className="
              break-words text-base font-bold
              text-ems-white transition-colors
              group-hover:text-emergency-red
            "
          >
            {hospital.name || 'Unnamed Facility'}
          </h3>

          <p className="mt-1 text-xs text-ems-muted">
            {hospital.county || 'County not specified'}
          </p>
        </div>

        {hospital.shaEmpanelled === true && (
          <span
            className="
              flex shrink-0 items-center gap-1
              rounded-full border border-green-500/20
              bg-green-500/10 px-2.5 py-1
              text-xs font-semibold text-green-400
            "
          >
            <FiCheckCircle size={11} />
            SHA
          </span>
        )}
      </div>

      <div className="mb-5 space-y-3">
        <div className="flex flex-wrap gap-2">
          <span
            className="
              rounded-full bg-ems-dark
              px-3 py-1 text-xs text-ems-muted
            "
          >
            {getHospitalType(hospital.type)}
          </span>

          <span
            className="
              rounded-full bg-ems-dark
              px-3 py-1 text-xs text-ems-muted
            "
          >
            {getHospitalLevel(hospital.level)}
          </span>
        </div>

        <div className="flex items-start gap-2 text-sm text-ems-muted">
          <FiMapPin
            size={15}
            aria-hidden="true"
            className="mt-0.5 shrink-0 text-emergency-red"
          />

          <span className="leading-relaxed">
            {[
              hospital.address,
              hospital.subCounty,
              hospital.county,
            ]
              .filter(Boolean)
              .join(', ') || 'Address not available'}
          </span>
        </div>

        {hospital.phone && (
          <div className="flex items-center gap-2 text-sm text-ems-muted">
            <FiPhone
              size={14}
              aria-hidden="true"
              className="shrink-0 text-emergency-red"
            />

            {phoneUrl ? (
              <a
                href={phoneUrl}
                className="transition-colors hover:text-white"
                aria-label={`Call ${hospital.name}`}
              >
                {hospital.phone}
              </a>
            ) : (
              <span>{hospital.phone}</span>
            )}
          </div>
        )}
      </div>

      <div className="mb-5 flex-1 border-t border-ems-border pt-4">
        <div className="mb-3 flex items-center gap-2">
          <FiActivity
            size={14}
            aria-hidden="true"
            className="text-emergency-red"
          />

          <span
            className="
              text-xs font-bold uppercase
              tracking-wider text-ems-light
            "
          >
            Available capabilities
          </span>
        </div>

        {capabilities.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {capabilities.map((capability) => (
              <span
                key={capability}
                className="
                  rounded-lg border border-ems-border
                  bg-ems-dark px-2.5 py-1.5
                  text-xs text-ems-muted
                "
              >
                {formatCapability(capability)}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-ems-muted">
            No capability information available.
          </p>
        )}
      </div>

      <div
        className="
          grid grid-cols-2 gap-3
          border-t border-ems-border pt-4
        "
      >
        {phoneUrl ? (
          <a
            href={phoneUrl}
            className="
              flex items-center justify-center gap-2
              rounded-lg bg-emergency-red
              px-3 py-2.5 text-xs font-bold
              text-white transition-colors hover:bg-red-700
            "
          >
            <FiPhone size={14} />
            Call Hospital
          </a>
        ) : (
          <span
            className="
              flex items-center justify-center gap-2
              rounded-lg bg-ems-dark
              px-3 py-2.5 text-xs text-ems-muted
            "
          >
            <FiPhone size={14} />
            No phone
          </span>
        )}

        <a
          href={getDirectionsUrl(hospital)}
          target="_blank"
          rel="noopener noreferrer"
          className="
            flex items-center justify-center gap-2
            rounded-lg border border-ems-border
            bg-ems-dark px-3 py-2.5
            text-xs font-bold text-ems-light
            transition-colors
            hover:border-emergency-red/40 hover:text-white
          "
        >
          <FiNavigation size={14} />
          Directions
          <FiExternalLink size={11} />
        </a>
      </div>
    </article>
  );
}

// ======================================================
// LOADING SKELETON
// ======================================================

function HospitalSkeleton() {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, index) => (
        <div
          key={index}
          className="
            animate-pulse rounded-2xl
            border border-ems-border
            bg-ems-card p-6
          "
        >
          <div className="mb-4 h-11 w-11 rounded-xl bg-ems-dark" />
          <div className="mb-3 h-4 w-3/4 rounded bg-ems-dark" />
          <div className="mb-5 h-3 w-1/2 rounded bg-ems-dark" />
          <div className="mb-3 h-3 w-full rounded bg-ems-dark" />
          <div className="mb-5 h-3 w-2/3 rounded bg-ems-dark" />
          <div className="h-10 rounded-lg bg-ems-dark" />
        </div>
      ))}
    </div>
  );
}

// ======================================================
// EMPTY STATE
// ======================================================

function EmptyState({ onClear, filtered }) {
  return (
    <div
      className="
        rounded-2xl border border-ems-border
        bg-ems-card px-6 py-16 text-center
      "
    >
      <div
        className="
          mx-auto mb-5 flex h-16 w-16
          items-center justify-center
          rounded-full bg-ems-dark
        "
      >
        <FiActivity
          size={30}
          aria-hidden="true"
          className="text-ems-muted"
        />
      </div>

      <h3 className="mb-2 text-lg font-bold text-ems-white">
        {filtered ? 'No matching facilities' : 'No facilities available'}
      </h3>

      <p
        className="
          mx-auto mb-6 max-w-md
          text-sm leading-relaxed text-ems-muted
        "
      >
        {filtered
          ? 'Try changing your search terms or filters to find a facility.'
          : 'There are currently no facility records to display.'}
      </p>

      {filtered && (
        <button
          type="button"
          onClick={onClear}
          className="
            inline-flex items-center gap-2
            rounded-lg bg-emergency-red
            px-5 py-2.5 text-sm font-bold
            text-white transition-colors hover:bg-red-700
          "
        >
          <FiRefreshCw size={14} />
          Clear Filters
        </button>
      )}
    </div>
  );
}

// ======================================================
// MAIN HOSPITALS PAGE
// ======================================================

export default function Hospitals() {
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [search, setSearch] = useState('');
  const [county, setCounty] = useState('');
  const [type, setType] = useState('');
  const [shaOnly, setShaOnly] = useState(false);
  const [capability, setCapability] = useState('');
  const [sort, setSort] = useState('name');

  const [showFilters, setShowFilters] = useState(false);

  // ====================================================
  // FETCH FACILITIES
  // ====================================================

  useEffect(() => {
    let cancelled = false;

    const fetchHospitals = async () => {
      setLoading(true);
      setLoadError('');

      try {
        const allHospitals = [];

        let page = 1;
        let totalPages = 1;

        while (page <= totalPages) {
          const response = await api.get('/hospitals', {
            params: {
              page,
              limit: PAGE_SIZE,
            },
          });

          const data = response.data;

          if (
            !data?.success ||
            !Array.isArray(data.hospitals)
          ) {
            throw new Error('Invalid hospital API response.');
          }

          allHospitals.push(...data.hospitals);

          totalPages = Math.max(
            1,
            Number(data.pages) || 1
          );

          if (cancelled) return;

          page += 1;
        }

        if (!cancelled) {
          setHospitals(allHospitals);
        }
      } catch (error) {
        console.error(
          'Failed to load hospitals:',
          error.response?.data || error.message
        );

        if (!cancelled) {
          setHospitals([]);

          setLoadError(
            error.response?.data?.message ||
              error.message ||
              'Unable to load facilities. Please check your connection and try again.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchHospitals();

    return () => {
      cancelled = true;
    };
  }, []);

  // ====================================================
  // HOSPITAL TYPES
  // ====================================================

  const hospitalTypes = useMemo(() => {
    return [
      ...new Set(
        hospitals
          .map((hospital) => hospital.type)
          .filter(Boolean)
      ),
    ].sort();
  }, [hospitals]);

  // ====================================================
  // HOSPITAL CAPABILITIES
  // ====================================================

  const capabilities = useMemo(() => {
    return [
      ...new Set(
        hospitals.flatMap((hospital) =>
          getHospitalCapabilities(hospital)
        )
      ),
    ].sort();
  }, [hospitals]);

  // ====================================================
  // SEARCH, FILTER AND SORT
  // ====================================================

  const filteredHospitals = useMemo(() => {
    const terms = normalize(search)
      .split(/\s+/)
      .filter(Boolean);

    const results = hospitals.filter((hospital) => {
      const enabledCapabilities = getHospitalCapabilities(hospital)
        .flatMap((key) => [
          key,
          HOSPITAL_CAPABILITY_LABELS[key],
        ]);

      const searchableText = normalize(
        [
          hospital.name,
          hospital.address,
          hospital.subCounty,
          hospital.county,
          hospital.type,
          getHospitalType(hospital.type),
          hospital.level,
          getHospitalLevel(hospital.level),
          hospital.phone,
          hospital.registryRegistrationNumber,
          ...enabledCapabilities,
        ]
          .filter(Boolean)
          .join(' ')
      );

      const matchesSearch = terms.every((term) =>
        searchableText.includes(term)
      );

      const matchesCounty =
        !county ||
        normalize(hospital.county) === normalize(county);

      const matchesType =
        !type || hospital.type === type;

      const matchesSha =
        !shaOnly || hospital.shaEmpanelled === true;

      const matchesCapability =
        !capability ||
        hospital.capabilities?.[capability] === true;

      return (
        matchesSearch &&
        matchesCounty &&
        matchesType &&
        matchesSha &&
        matchesCapability
      );
    });

    return results.sort((a, b) => {
      if (sort === 'county') {
        return normalize(a.county).localeCompare(
          normalize(b.county)
        );
      }

      if (sort === 'level') {
        const levelA =
          Number(String(a.level || '').replace('level_', '')) || 0;

        const levelB =
          Number(String(b.level || '').replace('level_', '')) || 0;

        return (
          levelB - levelA ||
          normalize(a.name).localeCompare(normalize(b.name))
        );
      }

      return normalize(a.name).localeCompare(
        normalize(b.name)
      );
    });
  }, [
    hospitals,
    search,
    county,
    type,
    shaOnly,
    capability,
    sort,
  ]);

  // ====================================================
  // FILTER HELPERS
  // ====================================================

  const activeFilterCount = [
    county,
    type,
    shaOnly,
    capability,
  ].filter(Boolean).length;

  const hasFilters =
    Boolean(search.trim()) || activeFilterCount > 0;

  const clearFilters = () => {
    setSearch('');
    setCounty('');
    setType('');
    setShaOnly(false);
    setCapability('');
    setSort('name');
  };

  // ====================================================
  // PAGE UI
  // ====================================================

  return (
    <MainLayout>
      <section
        className="
          mx-auto max-w-7xl
          px-4 pb-16 pt-28
          sm:px-6 sm:pb-20 sm:pt-32
          lg:px-8
        "
      >
        {/* PAGE HEADER */}

        <div className="mb-10">
          <div className="mb-3 flex items-center gap-2">
            <span className="h-1.5 w-7 rounded-full bg-emergency-red" />

            <span
              className="
                text-xs font-bold uppercase
                tracking-[0.2em] text-emergency-red
              "
            >
              Network
            </span>
          </div>

          <div
            className="
              flex flex-col justify-between
              gap-5 lg:flex-row lg:items-end
            "
          >
            <div>
              <h1
                className="
                  mb-3 font-display text-3xl
                  text-ems-white sm:text-4xl
                "
              >
                PARTNER HOSPITALS
              </h1>

              <p
                className="
                  max-w-2xl text-sm leading-7
                  text-ems-muted sm:text-base
                "
              >
                Explore our integrated healthcare network across Kenya.
                Find facilities, check available capabilities, and
                contact hospitals directly.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <div
                className="
                  rounded-xl border border-ems-border
                  bg-ems-card px-4 py-3
                "
              >
                <div className="flex items-center gap-2">
                  <FaBuilding
                    size={17}
                    className="text-emergency-red"
                  />

                  <span
                    className="
                      text-lg font-bold
                      tabular-nums text-ems-white
                    "
                  >
                    {hospitals.length.toLocaleString()}
                  </span>
                </div>

                <p className="mt-1 text-xs text-ems-muted">
                  Listed facilities
                </p>
              </div>

              <div
                className="
                  rounded-xl border border-ems-border
                  bg-ems-card px-4 py-3
                "
              >
                <div className="flex items-center gap-2">
                  <FiShield
                    size={17}
                    className="text-green-400"
                  />

                  <span
                    className="
                      text-lg font-bold
                      tabular-nums text-ems-white
                    "
                  >
                    {hospitals
                      .filter(
                        (hospital) =>
                          hospital.shaEmpanelled === true
                      )
                      .length.toLocaleString()}
                  </span>
                </div>

                <p className="mt-1 text-xs text-ems-muted">
                  SHA empanelled
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ERROR MESSAGE */}

        {loadError && (
          <div
            role="alert"
            className="
              mb-6 flex flex-col gap-3
              rounded-xl border border-red-500/30
              bg-red-500/10 p-4
              sm:flex-row sm:items-center
              sm:justify-between
            "
          >
            <p className="text-sm text-red-300">
              {loadError}
            </p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="
                inline-flex shrink-0 items-center
                gap-2 rounded-lg bg-emergency-red
                px-4 py-2 text-xs font-bold text-white
                hover:bg-red-700
              "
            >
              <FiRefreshCw size={13} />
              Retry
            </button>
          </div>
        )}

        {/* SEARCH AND FILTERS */}

        <div
          className="
            mb-8 rounded-2xl
            border border-ems-border
            bg-ems-card p-4 sm:p-5
          "
        >
          <div className="flex flex-col gap-4 lg:flex-row">
            <div className="relative min-w-0 flex-1">
              <FiSearch
                size={17}
                aria-hidden="true"
                className="
                  absolute left-4 top-1/2
                  -translate-y-1/2 text-ems-muted
                "
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search facility, address, county or service..."
                aria-label="Search facilities"
                className="ems-input w-full pl-11 pr-11"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="
                    absolute right-4 top-1/2
                    -translate-y-1/2 text-ems-muted
                    transition-colors hover:text-white
                  "
                >
                  <FiX size={16} />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                setShowFilters((previous) => !previous)
              }
              aria-expanded={showFilters}
              className={`
                inline-flex items-center
                justify-center gap-2
                rounded-lg border px-5 py-3
                text-sm font-semibold transition-all
                ${
                  showFilters || activeFilterCount > 0
                    ? 'border-emergency-red bg-emergency-red/10 text-emergency-red'
                    : 'border-ems-border bg-ems-dark text-ems-light hover:border-emergency-red/40'
                }
              `}
            >
              <FiFilter size={16} />
              Filters

              {activeFilterCount > 0 && (
                <span
                  className="
                    flex h-5 min-w-5 items-center
                    justify-center rounded-full
                    bg-emergency-red px-1
                    text-[10px] text-white
                  "
                >
                  {activeFilterCount}
                </span>
              )}

              <FiChevronDown
                size={14}
                className={`transition-transform ${
                  showFilters ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {/* FILTER OPTIONS */}

          {showFilters && (
            <div
              className="
                mt-5 grid gap-4
                border-t border-ems-border pt-5
                sm:grid-cols-2 lg:grid-cols-4
              "
            >
              <FilterSelect
                label="County"
                value={county}
                onChange={setCounty}
                icon={FiMapPin}
                options={[
                  { value: '', label: 'All Counties' },
                  ...KENYAN_COUNTIES.map((name) => ({
                    value: name,
                    label: name,
                  })),
                ]}
              />

              <FilterSelect
                label="Facility ownership"
                value={type}
                onChange={setType}
                icon={FaBuilding}
                options={[
                  { value: '', label: 'All Ownership Types' },
                  ...hospitalTypes.map((name) => ({
                    value: name,
                    label: getHospitalType(name),
                  })),
                ]}
              />

              <FilterSelect
                label="Capabilities"
                value={capability}
                onChange={setCapability}
                icon={FiActivity}
                options={[
                  { value: '', label: 'All Capabilities' },
                  ...capabilities.map((name) => ({
                    value: name,
                    label: formatCapability(name),
                  })),
                ]}
              />

              <FilterSelect
                label="Sort by"
                value={sort}
                onChange={setSort}
                icon={FiList}
                options={[
                  { value: 'name', label: 'Facility name' },
                  { value: 'county', label: 'County' },
                  { value: 'level', label: 'KEPH level' },
                ]}
              />

              <label
                className="
                  flex cursor-pointer items-center
                  gap-3 rounded-xl border
                  border-ems-border bg-ems-dark
                  px-4 py-3 transition-colors
                  hover:border-green-500/40
                  sm:col-span-2 lg:col-span-4
                "
              >
                <input
                  type="checkbox"
                  checked={shaOnly}
                  onChange={(event) =>
                    setShaOnly(event.target.checked)
                  }
                  className="h-4 w-4 accent-green-500"
                />

                <div className="flex items-center gap-2">
                  <FiCheckCircle
                    size={16}
                    className="text-green-400"
                  />

                  <span className="text-sm font-medium text-ems-light">
                    Show SHA-empanelled facilities only
                  </span>
                </div>
              </label>
            </div>
          )}

          {/* ACTIVE FILTERS */}

          {hasFilters && (
            <div
              className="
                mt-4 flex flex-wrap
                items-center justify-between gap-3
                border-t border-ems-border pt-4
              "
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-ems-muted">
                  Active filters:
                </span>

                {county && (
                  <span
                    className="
                      rounded-full bg-ems-dark
                      px-3 py-1 text-xs text-ems-light
                    "
                  >
                    {county}
                  </span>
                )}

                {type && (
                  <span
                    className="
                      rounded-full bg-ems-dark
                      px-3 py-1 text-xs text-ems-light
                    "
                  >
                    {getHospitalType(type)}
                  </span>
                )}

                {capability && (
                  <span
                    className="
                      rounded-full bg-ems-dark
                      px-3 py-1 text-xs text-ems-light
                    "
                  >
                    {formatCapability(capability)}
                  </span>
                )}

                {shaOnly && (
                  <span
                    className="
                      rounded-full bg-green-500/10
                      px-3 py-1 text-xs text-green-400
                    "
                  >
                    SHA only
                  </span>
                )}

                {search.trim() && (
                  <span
                    className="
                      rounded-full bg-ems-dark
                      px-3 py-1 text-xs text-ems-light
                    "
                  >
                    Search: {search}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={clearFilters}
                className="
                  inline-flex items-center gap-1.5
                  text-xs font-semibold
                  text-emergency-red transition-colors
                  hover:text-red-400
                "
              >
                <FiX size={13} />
                Clear all
              </button>
            </div>
          )}
        </div>

        {/* RESULTS HEADER */}

        <div
          className="
            mb-5 flex flex-wrap
            items-center justify-between gap-3
          "
        >
          <div>
            <h2 className="text-sm font-bold text-ems-white">
              {loading
                ? 'Loading facilities...'
                : `${filteredHospitals.length.toLocaleString()} facility${
                    filteredHospitals.length === 1 ? '' : 'ies'
                  } found`}
            </h2>

            <p className="mt-1 text-xs text-ems-muted">
              {hasFilters
                ? 'Results matching your selected filters'
                : 'Browse all listed healthcare facilities'}
            </p>
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="
                text-xs font-semibold
                text-emergency-red hover:text-red-400
              "
            >
              Reset search
            </button>
          )}
        </div>

        {/* FACILITY RESULTS */}

        {loading ? (
          <HospitalSkeleton />
        ) : filteredHospitals.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredHospitals.map((hospital, index) => (
              <HospitalCard
                key={
                  hospital._id ||
                  hospital.registryRegistrationNumber ||
                  `${hospital.name}-${index}`
                }
                hospital={hospital}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            filtered={hasFilters}
            onClear={clearFilters}
          />
        )}

        {/* EMERGENCY NOTICE */}

        {!loading && hospitals.length > 0 && (
          <div
            className="
              mt-10 flex flex-col
              items-start gap-3 rounded-2xl
              border border-ems-border
              bg-ems-card p-5
              sm:flex-row sm:items-center
            "
          >
            <div
              className="
                flex h-10 w-10 shrink-0
                items-center justify-center
                rounded-xl bg-emergency-red/10
              "
            >
              <FiHeart
                size={19}
                className="text-emergency-red"
              />
            </div>

            <div>
              <h3 className="text-sm font-bold text-ems-white">
                Need emergency assistance?
              </h3>

              <p
                className="
                  mt-1 text-xs leading-relaxed
                  text-ems-muted
                "
              >
                If someone is experiencing a medical emergency,
                contact emergency services immediately rather than
                relying on this directory to arrange urgent care.
              </p>
            </div>
          </div>
        )}
      </section>
    </MainLayout>
  );
}