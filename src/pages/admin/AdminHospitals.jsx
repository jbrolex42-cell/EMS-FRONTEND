import { useCallback, useEffect, useMemo, useState } from 'react';

import AdminLayout from '../../layouts/AdminLayout';
import api from '../../services/api';

import {
  FiRefreshCw,
  FiSearch,
  FiDownload,
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiArrowUp,
  FiFilter,
  FiActivity,
  FiMapPin,
  FiPhone,
} from 'react-icons/fi';

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 30;
const PAGE_SIZE_OPTIONS = [10, 20, 30];

const HOSPITAL_LEVELS = [
  'level_2',
  'level_3',
  'level_4',
  'level_5',
  'level_6',
];

const HOSPITAL_TYPES = [
  'public',
  'private',
  'faith_based',
  'NGO',
  'unknown',
];

const LEVEL_LABEL = {
  level_2: 'Level 2',
  level_3: 'Level 3',
  level_4: 'Level 4',
  level_5: 'Level 5',
  level_6: 'Level 6',
};

const text = value => (
  value == null ? '' : String(value)
);

const yesNo = value => (
  value ? 'Yes' : 'No'
);

const getErrorMessage = error => (
  error?.response?.data?.message ||
  error?.message ||
  'Unable to load hospitals. Please try again.'
);

const getLevelLabel = level => (
  LEVEL_LABEL[level] || level || '—'
);

function downloadCsv(rows) {
  const columns = [
    ['Name', row => row.name],
    ['County', row => row.county],
    ['Sub County', row => row.subCounty],
    ['Address', row => row.address],
    ['Level', row => getLevelLabel(row.level)],
    ['Type', row => row.type],
    ['Phone', row => row.phone],
    ['SHA Empanelled', row => yesNo(row.shaEmpanelled)],
    ['ICU', row => yesNo(row.capabilities?.icu)],
    ['Emergency', row => yesNo(row.capabilities?.emergency)],
    ['Surgery', row => yesNo(row.capabilities?.surgery)],
    ['Maternity', row => yesNo(row.capabilities?.maternity)],
    ['Dialysis', row => yesNo(row.capabilities?.dialysis)],
    ['Blood Bank', row => yesNo(row.capabilities?.bloodBank)],
  ];

  const escapeCsv = value => (
    `"${text(value).replace(/"/g, '""')}"`
  );

  const csv = [
    columns.map(([heading]) => escapeCsv(heading)).join(','),
    ...rows.map(row =>
      columns
        .map(([, getValue]) => escapeCsv(getValue(row)))
        .join(',')
    ),
  ].join('\r\n');

  const blob = new Blob(
    ['\uFEFF', csv],
    { type: 'text/csv;charset=utf-8;' }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = 'kenya-hospitals.csv';

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = 'blue',
}) {
  const tones = {
    blue: 'text-blue-400 bg-blue-500/10',
    green: 'text-green-400 bg-green-500/10',
    red: 'text-red-400 bg-red-500/10',
    purple: 'text-purple-400 bg-purple-500/10',
  };

  return (
    <div className="ems-card flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs text-ems-muted">{label}</p>

        <p className="mt-1 text-2xl font-bold text-ems-white tabular-nums">
          {Number(value || 0).toLocaleString()}
        </p>

        {detail && (
          <p className="mt-1 text-xs text-ems-muted">
            {detail}
          </p>
        )}
      </div>

      <span className={`rounded-xl p-3 ${tones[tone] || tones.blue}`}>
        <Icon size={19} />
      </span>
    </div>
  );
}

function StatusPill({ value, tone = 'gray' }) {
  const tones = {
    green: 'bg-green-500/15 text-green-400',
    blue: 'bg-blue-500/15 text-blue-400',
    red: 'bg-red-500/15 text-red-400',
    gray: 'bg-gray-500/15 text-gray-400',
  };

  return (
    <span className={`status-badge ${tones[tone] || tones.gray}`}>
      {value ? 'Yes' : 'No'}
    </span>
  );
}

function SortHeading({ field, sortBy, onSort, children }) {
  return (
    <button
      type="button"
      onClick={() => onSort(field)}
      className="inline-flex items-center gap-1 whitespace-nowrap hover:text-ems-white"
      aria-label={`Sort by ${children}`}
    >
      {children}

      {sortBy === field && (
        <FiArrowUp size={12} />
      )}
    </button>
  );
}

export default function AdminHospitals() {
  const [county, setCounty] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const [level, setLevel] = useState('');
  const [type, setType] = useState('');

  const [shaOnly, setShaOnly] = useState(false);
  const [icuOnly, setIcuOnly] = useState(false);
  const [emergencyOnly, setEmergencyOnly] = useState(false);

  const [sortBy, setSortBy] = useState('name');

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

  const [hospitals, setHospitals] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [counties, setCounties] = useState([]);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');

  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshedAt, setRefreshedAt] = useState(null);

  // Debounce search to avoid sending a request on every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  // Reset pagination whenever a filter changes.
  useEffect(() => {
    setPage(1);
  }, [
    county,
    debouncedSearch,
    level,
    type,
    shaOnly,
    icuOnly,
    emergencyOnly,
    pageSize,
    sortBy,
  ]);

  // Fetch county filter options.
  useEffect(() => {
    let cancelled = false;

    const loadCounties = async () => {
      try {
        const response = await api.get('/hospitals/counties');

        if (cancelled) return;

        const items = Array.isArray(response.data?.counties)
          ? response.data.counties
          : [];

        setCounties(
          items
            .map(item => item.county)
            .filter(Boolean)
            .sort((a, b) => a.localeCompare(b))
        );
      } catch (err) {
        if (!cancelled) {
          console.error(
            'Unable to load hospital counties:',
            err
          );
        }
      }
    };

    loadCounties();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // Fetch hospitals from MongoDB through the existing API.
  useEffect(() => {
    const controller = new AbortController();

    const loadHospitals = async () => {
      setLoading(true);
      setError('');

      try {
        const params = {
          page,
          limit: Math.min(pageSize, MAX_PAGE_SIZE),
          search: debouncedSearch || undefined,
          county: county || undefined,
          level: level || undefined,
          type: type || undefined,
          shaEmpanelled: shaOnly ? 'true' : undefined,
          capability: icuOnly
            ? 'icu'
            : emergencyOnly
              ? 'emergency'
              : undefined,
          sortBy,
        };

        // The backend accepts one capability filter per request.
        // If both ICU and emergency are selected, fetch the
        // current page using ICU, then apply emergency locally.
        const response = await api.get('/hospitals', {
          params,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        const data = response.data;

        if (
          !data?.success ||
          !Array.isArray(data.hospitals)
        ) {
          throw new Error('Invalid hospitals API response.');
        }

        let results = data.hospitals;

        if (icuOnly && emergencyOnly) {
          results = results.filter(
            hospital =>
              hospital.capabilities?.icu &&
              hospital.capabilities?.emergency
          );
        } else if (emergencyOnly && !icuOnly) {
          results = results.filter(
            hospital => hospital.capabilities?.emergency
          );
        }

        setHospitals(results);
        setTotal(
          Math.max(0, Number(data.total) || 0)
        );
        setTotalPages(
          Math.max(1, Number(data.pages) || 1)
        );
        setRefreshedAt(new Date());
      } catch (err) {
        if (
          err.name === 'CanceledError' ||
          err.name === 'AbortError' ||
          controller.signal.aborted
        ) {
          return;
        }

        console.error('Hospital loading error:', err);

        setHospitals([]);
        setTotal(0);
        setTotalPages(1);
        setError(getErrorMessage(err));
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadHospitals();

    return () => {
      controller.abort();
    };
  }, [
    county,
    debouncedSearch,
    level,
    type,
    shaOnly,
    icuOnly,
    emergencyOnly,
    sortBy,
    page,
    pageSize,
    refreshKey,
  ]);

  const activeFilters = Boolean(
    county ||
    search.trim() ||
    level ||
    type ||
    shaOnly ||
    icuOnly ||
    emergencyOnly
  );

  // These capability statistics describe the currently loaded page.
  // The total facility count comes from the database count.
  const stats = useMemo(() => ({
    total,
    sha: hospitals.filter(
      hospital => hospital.shaEmpanelled
    ).length,
    icu: hospitals.filter(
      hospital => hospital.capabilities?.icu
    ).length,
    emergency: hospitals.filter(
      hospital => hospital.capabilities?.emergency
    ).length,
  }), [hospitals, total]);

  const firstItem = total === 0
    ? 0
    : (page - 1) * pageSize + 1;

  const lastItem = Math.min(
    page * pageSize,
    total
  );

  const clearFilters = useCallback(() => {
    setCounty('');
    setSearch('');
    setDebouncedSearch('');
    setLevel('');
    setType('');
    setShaOnly(false);
    setIcuOnly(false);
    setEmergencyOnly(false);
    setPage(1);
  }, []);

  const refresh = useCallback(() => {
    setRefreshKey(value => value + 1);
    setPage(1);
  }, []);

  const toggleSort = useCallback(field => {
    setSortBy(field);
    setPage(1);
  }, []);

  // Export all records matching the current filters.
  // Fetches pages in batches instead of requesting the whole
  // database in one large API request.
  const exportCsv = useCallback(async () => {
    if (exporting || total === 0) return;

    setExporting(true);

    try {
      const exportParams = {
        limit: MAX_PAGE_SIZE,
        search: debouncedSearch || undefined,
        county: county || undefined,
        level: level || undefined,
        type: type || undefined,
        shaEmpanelled: shaOnly ? 'true' : undefined,
        sortBy,
      };

      const firstResponse = await api.get('/hospitals', {
        params: {
          ...exportParams,
          page: 1,
        },
      });

      const firstData = firstResponse.data;

      if (
        !firstData?.success ||
        !Array.isArray(firstData.hospitals)
      ) {
        throw new Error('Could not retrieve hospital records for export.');
      }

      let allRows = [...firstData.hospitals];

      const pages = Math.max(
        1,
        Number(firstData.pages) || 1
      );

      for (let currentPage = 2; currentPage <= pages; currentPage += 1) {
        const response = await api.get('/hospitals', {
          params: {
            ...exportParams,
            page: currentPage,
          },
        });

        if (!Array.isArray(response.data?.hospitals)) {
          throw new Error('An export page returned invalid data.');
        }

        allRows = allRows.concat(response.data.hospitals);
      }

      // Apply capability filters to the complete exported result.
      if (icuOnly) {
        allRows = allRows.filter(
          hospital => hospital.capabilities?.icu
        );
      }

      if (emergencyOnly) {
        allRows = allRows.filter(
          hospital => hospital.capabilities?.emergency
        );
      }

      downloadCsv(allRows);
    } catch (err) {
      console.error('Hospital CSV export error:', err);

      window.alert(
        getErrorMessage(err) || 'Unable to export hospitals.'
      );
    } finally {
      setExporting(false);
    }
  }, [
    exporting,
    total,
    debouncedSearch,
    county,
    level,
    type,
    shaOnly,
    sortBy,
    icuOnly,
    emergencyOnly,
  ]);

  return (
    <AdminLayout title="Hospitals">
      <div className="space-y-5">

        {/* STATISTICS */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <StatCard
            label="Total hospitals"
            value={stats.total}
            detail="Matching active database records"
            icon={FiActivity}
          />

          <StatCard
            label="SHA empanelled"
            value={stats.sha}
            detail="On the current page"
            icon={FiMapPin}
            tone="green"
          />

          <StatCard
            label="ICU available"
            value={stats.icu}
            detail="On the current page"
            icon={FiActivity}
            tone="purple"
          />

          <StatCard
            label="Emergency services"
            value={stats.emergency}
            detail="On the current page"
            icon={FiPhone}
            tone="red"
          />
        </section>

        {/* FILTERS */}
        <section className="ems-card">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <FiFilter
                className="text-ems-muted"
                size={15}
              />

              <h2 className="text-sm font-semibold text-ems-white">
                Filter hospitals
              </h2>

              {activeFilters && (
                <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-xs text-blue-400">
                  Filters active
                </span>
              )}
            </div>

            {activeFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs text-ems-muted hover:text-ems-white"
              >
                <FiX size={13} />
                Clear filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="relative sm:col-span-2">
              <FiSearch
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted"
              />

              <input
                type="search"
                placeholder="Search name, county, phone, level or type..."
                value={search}
                onChange={event => setSearch(event.target.value)}
                className="ems-input w-full pl-9 text-sm"
                aria-label="Search hospitals"
              />
            </div>

            <select
              value={county}
              onChange={event => setCounty(event.target.value)}
              className="ems-input text-sm"
              aria-label="Filter by county"
            >
              <option value="">All Counties</option>

              {counties.map(value => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>

            <select
              value={level}
              onChange={event => setLevel(event.target.value)}
              className="ems-input text-sm"
              aria-label="Filter by hospital level"
            >
              <option value="">All Levels</option>

              {HOSPITAL_LEVELS.map(value => (
                <option key={value} value={value}>
                  {getLevelLabel(value)}
                </option>
              ))}
            </select>

            <select
              value={type}
              onChange={event => setType(event.target.value)}
              className="ems-input text-sm"
              aria-label="Filter by hospital type"
            >
              <option value="">All Types</option>

              {HOSPITAL_TYPES.map(value => (
                <option key={value} value={value}>
                  {value.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-3 mt-4">
            <label className="inline-flex items-center gap-2 text-xs text-ems-muted cursor-pointer">
              <input
                type="checkbox"
                checked={shaOnly}
                onChange={event => setShaOnly(event.target.checked)}
                className="accent-blue-500"
              />
              SHA empanelled only
            </label>

            <label className="inline-flex items-center gap-2 text-xs text-ems-muted cursor-pointer">
              <input
                type="checkbox"
                checked={icuOnly}
                onChange={event => setIcuOnly(event.target.checked)}
                className="accent-blue-500"
              />
              ICU available only
            </label>

            <label className="inline-flex items-center gap-2 text-xs text-ems-muted cursor-pointer">
              <input
                type="checkbox"
                checked={emergencyOnly}
                onChange={event => setEmergencyOnly(event.target.checked)}
                className="accent-blue-500"
              />
              Emergency services only
            </label>
          </div>
        </section>

        {/* DIRECTORY */}
        <section className="ems-card">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-ems-white font-semibold">
                Hospital directory{' '}
                <span className="text-ems-muted font-normal text-sm">
                  ({total.toLocaleString()} found)
                </span>
              </h2>

              <p className="text-xs text-ems-muted mt-1">
                Showing {firstItem}–{lastItem} of {total.toLocaleString()}

                {refreshedAt && (
                  <>
                    {' '}· Refreshed{' '}
                    {refreshedAt.toLocaleTimeString()}
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={exportCsv}
                disabled={exporting || total === 0 || loading}
                className="inline-flex items-center gap-2 rounded-xl border border-ems-border px-3 py-2 text-xs text-ems-muted hover:text-ems-white disabled:opacity-40"
              >
                <FiDownload size={13} />

                {exporting ? 'Exporting...' : 'Export CSV'}
              </button>

              <button
                type="button"
                onClick={refresh}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl border border-ems-border px-3 py-2 text-xs text-ems-muted hover:text-ems-white disabled:opacity-40"
              >
                <FiRefreshCw
                  size={13}
                  className={loading ? 'animate-spin' : ''}
                />
                Refresh
              </button>
            </div>
          </div>

          {/* ERROR */}
          {error && (
            <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 p-4">
              <p className="text-sm font-medium text-red-400">
                Unable to load hospitals
              </p>

              <p className="mt-1 text-xs text-red-300">
                {error}
              </p>

              <button
                type="button"
                onClick={refresh}
                className="mt-3 text-xs font-medium text-red-300 hover:text-white"
              >
                Try again
              </button>
            </div>
          )}

          {/* TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-ems-border text-xs uppercase tracking-wider text-ems-muted">
                  <th className="pb-3 pr-4 text-left">
                    <SortHeading
                      field="name"
                      sortBy={sortBy}
                      onSort={toggleSort}
                    >
                      Name
                    </SortHeading>
                  </th>

                  <th className="pb-3 pr-4 text-left">
                    <SortHeading
                      field="county"
                      sortBy={sortBy}
                      onSort={toggleSort}
                    >
                      County
                    </SortHeading>
                  </th>

                  <th className="pb-3 pr-4 text-left">
                    <SortHeading
                      field="level"
                      sortBy={sortBy}
                      onSort={toggleSort}
                    >
                      Level
                    </SortHeading>
                  </th>

                  <th className="pb-3 pr-4 text-left">
                    Type
                  </th>

                  <th className="pb-3 pr-4 text-left">
                    Phone
                  </th>

                  <th className="pb-3 pr-4 text-left">
                    SHA
                  </th>

                  <th className="pb-3 pr-4 text-left">
                    ICU
                  </th>

                  <th className="pb-3 text-left">
                    Emergency
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-ems-border">
                {loading ? (
                  Array.from({ length: 6 }).map((_, index) => (
                    <tr key={`loading-${index}`}>
                      {Array.from({ length: 8 }).map((__, cell) => (
                        <td
                          key={cell}
                          className="py-4 pr-4"
                        >
                          <div className="h-3 rounded bg-ems-dark animate-pulse" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : (
                  hospitals.map((hospital, index) => (
                    <tr
                      key={
                        hospital._id ||
                        `${hospital.name}-${hospital.county}-${index}`
                      }
                      className="transition-colors hover:bg-ems-dark"
                    >
                      <td className="py-3 pr-4 font-medium text-ems-white">
                        {hospital.name || 'Unnamed hospital'}
                      </td>

                      <td className="py-3 pr-4 text-ems-muted">
                        {hospital.county || '—'}
                      </td>

                      <td className="py-3 pr-4 text-xs text-ems-muted whitespace-nowrap">
                        {getLevelLabel(hospital.level)}
                      </td>

                      <td className="py-3 pr-4 text-ems-muted capitalize">
                        {hospital.type?.replace('_', ' ') || '—'}
                      </td>

                      <td className="py-3 pr-4 text-xs text-ems-muted whitespace-nowrap">
                        {hospital.phone ? (
                          <a
                            href={`tel:${hospital.phone}`}
                            className="hover:text-blue-400"
                          >
                            {hospital.phone}
                          </a>
                        ) : (
                          '—'
                        )}
                      </td>

                      <td className="py-3 pr-4">
                        <StatusPill
                          value={hospital.shaEmpanelled}
                          tone="green"
                        />
                      </td>

                      <td className="py-3 pr-4">
                        <StatusPill
                          value={hospital.capabilities?.icu}
                          tone="blue"
                        />
                      </td>

                      <td className="py-3">
                        <StatusPill
                          value={hospital.capabilities?.emergency}
                          tone="red"
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            {!loading && !error && hospitals.length === 0 && (
              <div className="py-14 text-center">
                <p className="text-sm font-medium text-ems-white">
                  No hospitals found
                </p>

                <p className="mt-1 text-xs text-ems-muted">
                  Try changing your search or clearing the filters.
                </p>

                {activeFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-3 text-xs text-blue-400 hover:text-blue-300"
                  >
                    Clear all filters
                  </button>
                )}
              </div>
            )}
          </div>

          {/* PAGINATION */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-4 border-t border-ems-border pt-4">
            <div className="flex items-center gap-3">
              <p className="text-xs text-ems-muted">
                Rows per page
              </p>

              <select
                value={pageSize}
                onChange={event => setPageSize(
                  Math.min(
                    MAX_PAGE_SIZE,
                    Number(event.target.value)
                  )
                )}
                className="ems-input py-1.5 text-xs"
                aria-label="Rows per page"
              >
                {PAGE_SIZE_OPTIONS.map(size => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3">
              <p className="text-xs text-ems-muted">
                Page {page} of {totalPages}
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage(
                    value => Math.max(1, value - 1)
                  )}
                  className="inline-flex items-center gap-1 rounded-lg border border-ems-border px-3 py-1.5 text-xs text-ems-muted disabled:opacity-40"
                >
                  <FiChevronLeft size={13} />
                  Prev
                </button>

                <button
                  type="button"
                  disabled={
                    page >= totalPages ||
                    total === 0 ||
                    loading
                  }
                  onClick={() => setPage(
                    value => Math.min(totalPages, value + 1)
                  )}
                  className="inline-flex items-center gap-1 rounded-lg border border-ems-border px-3 py-1.5 text-xs text-ems-muted disabled:opacity-40"
                >
                  Next
                  <FiChevronRight size={13} />
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}