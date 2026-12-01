import { useCallback, useEffect, useMemo, useState } from 'react';
import AdminLayout from '../../layouts/AdminLayout';
import api from '../../services/api';
import { timeAgo } from '../../utils/formatTime';
import Loader from '../../components/Loader';

import {
  FiRefreshCw,
  FiDollarSign,
  FiUsers,
  FiCheckCircle,
  FiClock,
  FiSearch,
  FiFilter,
  FiX,
  FiChevronLeft,
  FiChevronRight,
  FiCalendar,
  FiMail,
  FiUser,
  FiAlertCircle,
  FiCreditCard,
  FiTrendingUp,
} from 'react-icons/fi';

const LIMIT = 20;

const MEMBERSHIP_TYPES = [
  'individual',
  'family',
  'mum_dad',
  'school',
  'corporate',
  'residential',
  'sacco',
];

const STATUS_STYLES = {
  active: 'bg-green-500/10 text-green-400 border-green-500/20',
  expired: 'bg-red-500/10 text-red-400 border-red-500/20',
  cancelled: 'bg-gray-500/10 text-gray-400 border-gray-500/20',
};

const formatCurrency = (amount = 0) =>
  `KES ${Number(amount || 0).toLocaleString('en-KE')}`;

const formatDate = (date) => {
  if (!date) return '—';

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return '—';

  return parsed.toLocaleDateString('en-KE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getExpiryInfo = (date, status) => {
  if (!date) return { label: 'Not set', color: 'text-ems-muted' };

  const expiry = new Date(date);

  if (Number.isNaN(expiry.getTime())) {
    return { label: 'Invalid date', color: 'text-ems-muted' };
  }

  const days = Math.ceil(
    (expiry.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );

  if (status === 'expired' || days < 0) {
    return {
      label: 'Expired',
      color: 'text-red-400',
    };
  }

  if (days === 0) {
    return {
      label: 'Expires today',
      color: 'text-red-400',
    };
  }

  if (days <= 30) {
    return {
      label: `${days} days left`,
      color: 'text-yellow-400',
    };
  }

  return {
    label: formatDate(date),
    color: 'text-ems-muted',
  };
};

function StatCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <div className="ems-card relative overflow-hidden group">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-ems-muted text-xs font-medium mb-2">
            {title}
          </p>

          <h3 className="text-ems-white text-xl sm:text-2xl font-bold truncate">
            {value}
          </h3>

          {subtitle && (
            <p className="text-ems-muted text-xs mt-2">
              {subtitle}
            </p>
          )}
        </div>

        <div
          className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center ${color}`}
        >
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const normalized = status || 'unknown';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide border ${
        STATUS_STYLES[normalized] ||
        'bg-gray-500/10 text-gray-400 border-gray-500/20'
      }`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {normalized}
    </span>
  );
}

export default function AdminMemberships() {
  const [memberships, setMemberships] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [total, setTotal] = useState(0);
  const [totalRevenue, setTotalRevenue] = useState(0);

  const [page, setPage] = useState(1);

  const [filters, setFilters] = useState({
    status: '',
    type: '',
  });

  const [search, setSearch] = useState('');

  const fetchMemberships = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError('');

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(LIMIT),
      });

      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });

      // Existing API endpoint preserved.
      const res = await api.get(
        `/admin/memberships?${params.toString()}`
      );

      const data = res.data || {};

      setMemberships(
        Array.isArray(data.memberships) ? data.memberships : []
      );

      setTotal(Number(data.total) || 0);
      setTotalRevenue(Number(data.totalRevenue) || 0);
    } catch (err) {
      console.error('Failed to fetch memberships:', err);

      setError(
        err.response?.data?.message ||
        'Unable to load memberships. Please try again.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, filters]);

  useEffect(() => {
    fetchMemberships();
  }, [fetchMemberships]);

  // Client-side search for the currently loaded page.
  const filteredMemberships = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return memberships;

    return memberships.filter((membership) => {
      const name = [
        membership.user?.firstName,
        membership.user?.lastName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      const email = (membership.user?.email || '').toLowerCase();

      const type = (membership.type || '').toLowerCase();

      return (
        name.includes(query) ||
        email.includes(query) ||
        type.includes(query)
      );
    });
  }, [memberships, search]);

  const stats = useMemo(() => {
    const active = memberships.filter(
      (m) => m.status === 'active'
    ).length;

    const expired = memberships.filter(
      (m) => m.status === 'expired'
    ).length;

    return {
      active,
      expired,
      cancelled: memberships.filter(
        (m) => m.status === 'cancelled'
      ).length,
    };
  }, [memberships]);

  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  const updateFilter = (key, value) => {
    setFilters((previous) => ({
      ...previous,
      [key]: value,
    }));

    setPage(1);
  };

  const clearFilters = () => {
    setFilters({
      status: '',
      type: '',
    });

    setSearch('');
    setPage(1);
  };

  const hasFilters = filters.status || filters.type || search;

  return (
    <AdminLayout title="Memberships">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-ems-white text-xl font-bold">
            Membership Management
          </h2>

          <p className="text-ems-muted text-sm mt-1">
            Monitor members, subscriptions and membership revenue.
          </p>
        </div>

        <button
          onClick={() => fetchMemberships(true)}
          disabled={loading || refreshing}
          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-ems-border text-ems-muted hover:text-white hover:border-ems-primary transition-all disabled:opacity-50"
        >
          <FiRefreshCw
            size={15}
            className={refreshing ? 'animate-spin' : ''}
          />

          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">

        <StatCard
          title="Total Memberships"
          value={total.toLocaleString('en-KE')}
          subtitle="All matching memberships"
          icon={FiUsers}
          color="bg-blue-500/10 text-blue-400"
        />

        <StatCard
          title="Active Memberships"
          value={stats.active.toLocaleString('en-KE')}
          subtitle="On current page"
          icon={FiCheckCircle}
          color="bg-green-500/10 text-green-400"
        />

        <StatCard
          title="Expired Memberships"
          value={stats.expired.toLocaleString('en-KE')}
          subtitle="On current page"
          icon={FiClock}
          color="bg-red-500/10 text-red-400"
        />

        <StatCard
          title="Total Revenue"
          value={formatCurrency(totalRevenue)}
          subtitle="Revenue reported by server"
          icon={FiTrendingUp}
          color="bg-emerald-500/10 text-emerald-400"
        />

      </div>

      {/* Filters */}
      <div className="ems-card mb-6">

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <FiFilter className="text-ems-primary" size={17} />

            <h3 className="text-ems-white font-semibold">
              Filters & Search
            </h3>
          </div>

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 transition-colors"
            >
              <FiX size={14} />
              Clear all filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">

          {/* Search */}
          <div className="relative">
            <FiSearch
              className="absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted"
              size={16}
            />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search member or email..."
              className="ems-input w-full pl-10 text-sm"
            />
          </div>

          {/* Status */}
          <select
            value={filters.status}
            onChange={(e) => updateFilter('status', e.target.value)}
            className="ems-input text-sm"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="cancelled">Cancelled</option>
          </select>

          {/* Membership type */}
          <select
            value={filters.type}
            onChange={(e) => updateFilter('type', e.target.value)}
            className="ems-input text-sm"
          >
            <option value="">All Membership Types</option>

            {MEMBERSHIP_TYPES.map((type) => (
              <option key={type} value={type}>
                {type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
              </option>
            ))}
          </select>

        </div>

        <div className="flex flex-wrap items-center gap-2 mt-4 text-xs text-ems-muted">
          <FiCreditCard size={14} />

          Showing {filteredMemberships.length} of {memberships.length} loaded records

          {hasFilters && (
            <span className="text-ems-primary">
              • Filters applied
            </span>
          )}
        </div>
      </div>

      {/* Membership Table */}
      <div className="ems-card">

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
          <div>
            <h3 className="text-ems-white font-semibold">
              All Memberships
            </h3>

            <p className="text-ems-muted text-xs mt-1">
              Manage and monitor registered memberships.
            </p>
          </div>

          <span className="text-xs px-3 py-1.5 rounded-lg bg-ems-dark text-ems-muted border border-ems-border">
            {total.toLocaleString('en-KE')} Records
          </span>
        </div>

        {/* Error state */}
        {error && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 mb-4 rounded-xl bg-red-500/10 border border-red-500/20">
            <div className="flex items-center gap-2 text-red-400 text-sm">
              <FiAlertCircle size={17} />
              {error}
            </div>

            <button
              onClick={() => fetchMemberships()}
              className="text-xs font-semibold text-red-400 hover:text-red-300"
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader />
            <p className="text-ems-muted text-xs">
              Loading memberships...
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">

              <table className="w-full text-sm min-w-[900px]">

                <thead>
                  <tr className="text-ems-muted text-[10px] uppercase tracking-wider border-b border-ems-border">
                    <th className="text-left pb-4 pr-4 font-semibold">
                      Member
                    </th>

                    <th className="text-left pb-4 pr-4 font-semibold">
                      Membership
                    </th>

                    <th className="text-left pb-4 pr-4 font-semibold">
                      Status
                    </th>

                    <th className="text-left pb-4 pr-4 font-semibold">
                      Annual Fee
                    </th>

                    <th className="text-left pb-4 pr-4 font-semibold">
                      Expiry
                    </th>

                    <th className="text-left pb-4 font-semibold">
                      Registered
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-ems-border">

                  {filteredMemberships.map((membership) => {
                    const user = membership.user || {};

                    const fullName = [
                      user.firstName,
                      user.lastName,
                    ].filter(Boolean).join(' ') || 'Unknown Member';

                    const expiry = getExpiryInfo(
                      membership.expiryDate,
                      membership.status
                    );

                    return (
                      <tr
                        key={membership._id}
                        className="hover:bg-ems-dark/70 transition-colors"
                      >

                        {/* Member */}
                        <td className="py-4 pr-4">
                          <div className="flex items-center gap-3">

                            <div className="w-9 h-9 rounded-xl bg-ems-primary/10 text-ems-primary flex items-center justify-center shrink-0">
                              <FiUser size={16} />
                            </div>

                            <div className="min-w-0">
                              <p className="text-ems-white font-medium truncate">
                                {fullName}
                              </p>

                              <p className="text-ems-muted text-xs flex items-center gap-1 mt-1">
                                <FiMail size={11} />
                                {user.email || 'No email'}
                              </p>
                            </div>

                          </div>
                        </td>

                        {/* Type */}
                        <td className="py-4 pr-4">
                          <span className="text-ems-white capitalize font-medium">
                            {membership.type?.replace(/_/g, ' ') || '—'}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-4 pr-4">
                          <StatusBadge status={membership.status} />
                        </td>

                        {/* Fee */}
                        <td className="py-4 pr-4">
                          <span className="text-ems-white font-semibold">
                            {formatCurrency(membership.annualFee)}
                          </span>
                        </td>

                        {/* Expiry */}
                        <td className="py-4 pr-4">
                          <div className="flex flex-col gap-1">
                            <span className={`text-xs font-medium ${expiry.color}`}>
                              {expiry.label}
                            </span>

                            {membership.expiryDate && (
                              <span className="text-ems-muted text-[10px]">
                                {formatDate(membership.expiryDate)}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Registered */}
                        <td className="py-4">
                          <div className="flex items-center gap-1.5 text-ems-muted text-xs">
                            <FiCalendar size={12} />

                            {membership.createdAt
                              ? timeAgo(membership.createdAt)
                              : '—'}
                          </div>
                        </td>

                      </tr>
                    );
                  })}

                </tbody>

              </table>

              {/* Empty state */}
              {filteredMemberships.length === 0 && (
                <div className="py-16 text-center">

                  <div className="w-14 h-14 rounded-2xl bg-ems-dark flex items-center justify-center mx-auto mb-4">
                    <FiUsers className="text-ems-muted" size={24} />
                  </div>

                  <h3 className="text-ems-white font-semibold mb-1">
                    No memberships found
                  </h3>

                  <p className="text-ems-muted text-sm">
                    {search
                      ? 'Try a different search term.'
                      : 'There are no memberships matching your filters.'}
                  </p>

                  {hasFilters && (
                    <button
                      onClick={clearFilters}
                      className="mt-4 text-sm text-ems-primary hover:underline"
                    >
                      Clear filters
                    </button>
                  )}

                </div>
              )}

            </div>

            {/* Pagination */}
            {total > LIMIT && (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-5 pt-5 border-t border-ems-border">

                <div>
                  <p className="text-ems-muted text-xs">
                    Page <span className="text-ems-white font-semibold">{page}</span> of{' '}
                    <span className="text-ems-white font-semibold">{totalPages}</span>
                  </p>

                  <p className="text-ems-muted text-[10px] mt-1">
                    Showing {Math.min((page - 1) * LIMIT + 1, total)}–{Math.min(page * LIMIT, total)} of {total} memberships
                  </p>
                </div>

                <div className="flex items-center gap-2">

                  <button
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-ems-border text-ems-muted text-xs hover:text-white hover:border-ems-primary disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                  >
                    <FiChevronLeft size={14} />
                    Previous
                  </button>

                  <button
                    disabled={page >= totalPages || loading}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-ems-border text-ems-muted text-xs hover:text-white hover:border-ems-primary disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                  >
                    Next
                    <FiChevronRight size={14} />
                  </button>

                </div>

              </div>
            )}

          </>
        )}

      </div>

    </AdminLayout>
  );
}