import { useEffect, useMemo, useState } from 'react';
import AdminLayout from '../../layouts/AdminLayout';
import {
  FiRefreshCw,
  FiSearch,
  FiDownload,
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiArrowUp,
  FiArrowDown,
  FiFilter,
  FiActivity,
  FiMapPin,
  FiPhone,
} from 'react-icons/fi';
import { HOSPITALS_DATA, LEVEL_LABEL } from '../../data/hospitalsData';
import { KENYAN_COUNTIES } from '../../utils/constants';

const DEFAULT_PAGE_SIZE = 20;
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

const text = value => (value == null ? '' : String(value));
const yesNo = value => (value ? 'Yes' : 'No');

function downloadCsv(rows) {
  const columns = [
    ['Name', row => row.name],
    ['County', row => row.county],
    ['Level', row => LEVEL_LABEL?.[row.level] ?? row.level],
    ['Type', row => row.type],
    ['Phone', row => row.phone],
    ['SHA Empanelled', row => yesNo(row.shaEmpanelled)],
    ['ICU', row => yesNo(row.capabilities?.icu)],
    ['Emergency', row => yesNo(row.capabilities?.emergency)],
  ];

  const escapeCsv = value => `"${text(value).replace(/"/g, '""')}"`;
  const csv = [
    columns.map(([heading]) => escapeCsv(heading)).join(','),
    ...rows.map(row => columns.map(([, getValue]) => escapeCsv(getValue(row))).join(',')),
  ].join('\r\n');

  const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'kenya-hospitals.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function StatCard({ label, value, detail, icon: Icon, tone = 'blue' }) {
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
        <p className="mt-1 text-2xl font-bold text-ems-white tabular-nums">{value}</p>
        {detail && <p className="mt-1 text-xs text-ems-muted">{detail}</p>}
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

export default function AdminHospitals() {
  const [county, setCounty] = useState('');
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('');
  const [type, setType] = useState('');
  const [shaOnly, setShaOnly] = useState(false);
  const [icuOnly, setIcuOnly] = useState(false);
  const [emergencyOnly, setEmergencyOnly] = useState(false);
  const [sortBy, setSortBy] = useState('name');
  const [sortDirection, setSortDirection] = useState('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [refreshKey, setRefreshKey] = useState(0);
  const [refreshedAt, setRefreshedAt] = useState(() => new Date());

  const hospitals = useMemo(
    () => (Array.isArray(HOSPITALS_DATA) ? [...HOSPITALS_DATA] : []),
    [refreshKey]
  );

  const counties = useMemo(
    () => [...new Set(hospitals.map(h => h.county).filter(Boolean))].sort(),
    [hospitals]
  );
  const levels = useMemo(
    () => [...new Set(hospitals.map(h => h.level).filter(Boolean))].sort(),
    [hospitals]
  );
  const types = useMemo(
    () => [...new Set(hospitals.map(h => h.type).filter(Boolean))].sort(),
    [hospitals]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    const result = hospitals.filter(hospital => {
      const searchable = [
        hospital.name,
        hospital.county,
        hospital.phone,
        hospital.type,
        hospital.level,
        LEVEL_LABEL?.[hospital.level],
      ].map(text).join(' ').toLowerCase();

      return (
        (!county || hospital.county === county) &&
        (!query || searchable.includes(query)) &&
        (!level || text(hospital.level) === level) &&
        (!type || text(hospital.type) === type) &&
        (!shaOnly || Boolean(hospital.shaEmpanelled)) &&
        (!icuOnly || Boolean(hospital.capabilities?.icu)) &&
        (!emergencyOnly || Boolean(hospital.capabilities?.emergency))
      );
    });

    const direction = sortDirection === 'asc' ? 1 : -1;
    result.sort((a, b) => {
      const aValue = text(
        sortBy === 'level' ? (LEVEL_LABEL?.[a.level] ?? a.level) : a[sortBy]
      ).toLowerCase();
      const bValue = text(
        sortBy === 'level' ? (LEVEL_LABEL?.[b.level] ?? b.level) : b[sortBy]
      ).toLowerCase();
      return aValue.localeCompare(bValue, undefined, { numeric: true }) * direction;
    });

    return result;
  }, [
    hospitals,
    county,
    search,
    level,
    type,
    shaOnly,
    icuOnly,
    emergencyOnly,
    sortBy,
    sortDirection,
  ]);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);
  const activeFilters = Boolean(
    county || search.trim() || level || type || shaOnly || icuOnly || emergencyOnly
  );

  const stats = useMemo(() => ({
    total: hospitals.length,
    sha: hospitals.filter(h => h.shaEmpanelled).length,
    icu: hospitals.filter(h => h.capabilities?.icu).length,
    emergency: hospitals.filter(h => h.capabilities?.emergency).length,
  }), [hospitals]);

  useEffect(() => {
    setPage(1);
  }, [county, search, level, type, shaOnly, icuOnly, emergencyOnly, pageSize]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const clearFilters = () => {
    setCounty('');
    setSearch('');
    setLevel('');
    setType('');
    setShaOnly(false);
    setIcuOnly(false);
    setEmergencyOnly(false);
    setPage(1);
  };

  const refresh = () => {
    setRefreshKey(value => value + 1);
    setRefreshedAt(new Date());
    setPage(1);
  };

  const toggleSort = field => {
    if (sortBy === field) {
      setSortDirection(direction => direction === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortDirection('asc');
    }
  };

  const SortHeading = ({ field, children }) => (
    <button
      type="button"
      onClick={() => toggleSort(field)}
      className="inline-flex items-center gap-1 whitespace-nowrap hover:text-ems-white"
      aria-label={`Sort by ${children}`}
    >
      {children}
      {sortBy === field && (
        sortDirection === 'asc'
          ? <FiArrowUp size={12} />
          : <FiArrowDown size={12} />
      )}
    </button>
  );

  const firstItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastItem = Math.min(page * pageSize, total);

  return (
    <AdminLayout title="Hospitals">
      <div className="space-y-5">
        {/* Overview */}
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <StatCard label="Total hospitals" value={stats.total.toLocaleString()} detail="In the local hospital dataset" icon={FiActivity} />
          <StatCard label="SHA empanelled" value={stats.sha.toLocaleString()} detail="Facilities marked as SHA" icon={FiMapPin} tone="green" />
          <StatCard label="ICU available" value={stats.icu.toLocaleString()} detail="Facilities with ICU capability" icon={FiActivity} tone="purple" />
          <StatCard label="Emergency services" value={stats.emergency.toLocaleString()} detail="Facilities with emergency capability" icon={FiPhone} tone="red" />
        </section>

        {/* Filters */}
        <section className="ems-card">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <FiFilter className="text-ems-muted" size={15} />
              <h2 className="text-sm font-semibold text-ems-white">Filter hospitals</h2>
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
                <FiX size={13} /> Clear filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            <div className="relative sm:col-span-2">
              <FiSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted" />
              <input
                type="search"
                placeholder="Search name, county, phone, level or type..."
                value={search}
                onChange={event => setSearch(event.target.value)}
                className="ems-input w-full pl-9 text-sm"
                aria-label="Search hospitals"
              />
            </div>

            <select value={county} onChange={event => setCounty(event.target.value)} className="ems-input text-sm" aria-label="Filter by county">
              <option value="">All Counties</option>
              {counties.map(value => <option key={value} value={value}>{value}</option>)}
            </select>

            <select value={level} onChange={event => setLevel(event.target.value)} className="ems-input text-sm" aria-label="Filter by hospital level">
              <option value="">All Levels</option>
              {levels.map(value => <option key={value} value={value}>{LEVEL_LABEL?.[value] ?? value}</option>)}
            </select>

            <select value={type} onChange={event => setType(event.target.value)} className="ems-input text-sm" aria-label="Filter by hospital type">
              <option value="">All Types</option>
              {types.map(value => <option key={value} value={value}>{value}</option>)}
            </select>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-3 mt-4">
            <label className="inline-flex items-center gap-2 text-xs text-ems-muted cursor-pointer">
              <input type="checkbox" checked={shaOnly} onChange={event => setShaOnly(event.target.checked)} className="accent-blue-500" />
              SHA empanelled only
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-ems-muted cursor-pointer">
              <input type="checkbox" checked={icuOnly} onChange={event => setIcuOnly(event.target.checked)} className="accent-blue-500" />
              ICU available only
            </label>
            <label className="inline-flex items-center gap-2 text-xs text-ems-muted cursor-pointer">
              <input type="checkbox" checked={emergencyOnly} onChange={event => setEmergencyOnly(event.target.checked)} className="accent-blue-500" />
              Emergency services only
            </label>
          </div>
        </section>

        {/* Hospital table */}
        <section className="ems-card">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-ems-white font-semibold">
                Hospital directory <span className="text-ems-muted font-normal text-sm">({total.toLocaleString()} found)</span>
              </h2>
              <p className="text-xs text-ems-muted mt-1">
                Showing {firstItem}–{lastItem} of {total.toLocaleString()}
                {refreshedAt && ` · Refreshed ${refreshedAt.toLocaleTimeString()}`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => downloadCsv(filtered)}
                disabled={filtered.length === 0}
                className="inline-flex items-center gap-2 rounded-xl border border-ems-border px-3 py-2 text-xs text-ems-muted hover:text-ems-white disabled:opacity-40"
              >
                <FiDownload size={13} /> Export CSV
              </button>
              <button
                type="button"
                onClick={refresh}
                className="inline-flex items-center gap-2 rounded-xl border border-ems-border px-3 py-2 text-xs text-ems-muted hover:text-ems-white"
              >
                <FiRefreshCw size={13} /> Refresh
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-ems-border text-xs uppercase tracking-wider text-ems-muted">
                  <th className="pb-3 pr-4 text-left"><SortHeading field="name">Name</SortHeading></th>
                  <th className="pb-3 pr-4 text-left"><SortHeading field="county">County</SortHeading></th>
                  <th className="pb-3 pr-4 text-left"><SortHeading field="level">Level</SortHeading></th>
                  <th className="pb-3 pr-4 text-left"><SortHeading field="type">Type</SortHeading></th>
                  <th className="pb-3 pr-4 text-left">Phone</th>
                  <th className="pb-3 pr-4 text-left">SHA</th>
                  <th className="pb-3 pr-4 text-left">ICU</th>
                  <th className="pb-3 text-left">Emergency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ems-border">
                {paged.map((hospital, index) => (
                  <tr key={hospital._id ?? `${hospital.name}-${hospital.county}-${index}`} className="transition-colors hover:bg-ems-dark">
                    <td className="py-3 pr-4 font-medium text-ems-white">{hospital.name || 'Unnamed hospital'}</td>
                    <td className="py-3 pr-4 text-ems-muted">{hospital.county || '—'}</td>
                    <td className="py-3 pr-4 text-xs text-ems-muted whitespace-nowrap">
                      {LEVEL_LABEL?.[hospital.level] ?? hospital.level ?? '—'}
                    </td>
                    <td className="py-3 pr-4 text-ems-muted capitalize">{hospital.type || '—'}</td>
                    <td className="py-3 pr-4 text-xs text-ems-muted whitespace-nowrap">
                      {hospital.phone ? (
                        <a href={`tel:${hospital.phone}`} className="hover:text-blue-400">{hospital.phone}</a>
                      ) : '—'}
                    </td>
                    <td className="py-3 pr-4"><StatusPill value={hospital.shaEmpanelled} tone="green" /></td>
                    <td className="py-3 pr-4"><StatusPill value={hospital.capabilities?.icu} tone="blue" /></td>
                    <td className="py-3"><StatusPill value={hospital.capabilities?.emergency} tone="red" /></td>
                  </tr>
                ))}
              </tbody>
            </table>

            {paged.length === 0 && (
              <div className="py-14 text-center">
                <p className="text-sm font-medium text-ems-white">No hospitals found</p>
                <p className="mt-1 text-xs text-ems-muted">Try changing your search or clearing the filters.</p>
                {activeFilters && (
                  <button type="button" onClick={clearFilters} className="mt-3 text-xs text-blue-400 hover:text-blue-300">
                    Clear all filters
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Pagination */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-4 border-t border-ems-border pt-4">
            <div className="flex items-center gap-3">
              <p className="text-xs text-ems-muted">Rows per page</p>
              <select
                value={pageSize}
                onChange={event => setPageSize(Number(event.target.value))}
                className="ems-input py-1.5 text-xs"
                aria-label="Rows per page"
              >
                {PAGE_SIZE_OPTIONS.map(size => <option key={size} value={size}>{size}</option>)}
              </select>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-3">
              <p className="text-xs text-ems-muted">Page {page} of {totalPages}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage(value => Math.max(1, value - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-ems-border px-3 py-1.5 text-xs text-ems-muted disabled:opacity-40"
                >
                  <FiChevronLeft size={13} /> Prev
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages || total === 0}
                  onClick={() => setPage(value => Math.min(totalPages, value + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-ems-border px-3 py-1.5 text-xs text-ems-muted disabled:opacity-40"
                >
                  Next <FiChevronRight size={13} />
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}