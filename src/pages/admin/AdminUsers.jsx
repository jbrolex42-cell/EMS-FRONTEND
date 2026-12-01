import { useEffect, useState, useCallback } from 'react';
import AdminLayout from '../../layouts/AdminLayout';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { timeAgo } from '../../utils/formatTime';
import {
  FiRefreshCw,
  FiUserCheck,
  FiUserX,
  FiShield,
  FiArrowRight,
  FiSearch,
  FiUsers,
  FiUser,
  FiActivity,
  FiMail,
  FiPhone,
  FiCalendar,
  FiChevronLeft,
  FiChevronRight,
  FiX,
  FiAlertTriangle,
  FiCheckCircle,
  FiFilter,
  FiLock,
  FiClock,
} from 'react-icons/fi';
import Loader from '../../components/Loader';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';

const LIMIT = 20;

const ROLE_CONFIG = {
  patient: {
    label: 'Patient',
    color: 'text-blue-400',
    bg: 'bg-blue-500/10 border-blue-500/20',
  },
  emt: {
    label: 'EMT',
    color: 'text-green-400',
    bg: 'bg-green-500/10 border-green-500/20',
  },
  admin: {
    label: 'Admin',
    color: 'text-purple-400',
    bg: 'bg-purple-500/10 border-purple-500/20',
  },
  superadmin: {
    label: 'Superadmin',
    color: 'text-red-400',
    bg: 'bg-red-500/10 border-red-500/20',
  },
};

const getInitials = (user) => {
  return `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || '?';
};

const formatNumber = (value) => Number(value || 0).toLocaleString();

function StatCard({ icon: Icon, label, value, color, description }) {
  return (
    <div className="ems-card min-w-0">
      <div className="flex items-center justify-between gap-3">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
          <Icon size={19} />
        </div>
        <span className="text-ems-muted text-[10px] uppercase tracking-wider">
          Overview
        </span>
      </div>

      <div className="mt-4">
        <p className="text-ems-muted text-xs">{label}</p>
        <h3 className="text-ems-white text-2xl font-bold mt-1">
          {formatNumber(value)}
        </h3>
        <p className="text-ems-muted text-[11px] mt-1">{description}</p>
      </div>
    </div>
  );
}

function ConfirmModal({ user, onConfirm, onCancel, processing }) {
  const activating = !user.isActive;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={!processing ? onCancel : undefined}
      />

      <div className="relative w-full max-w-md ems-card border border-ems-border shadow-2xl">
        <div className="flex items-start gap-3">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${
            activating ? 'bg-green-500/10' : 'bg-red-500/10'
          }`}>
            {activating ? (
              <FiUserCheck className="text-green-400" size={20} />
            ) : (
              <FiAlertTriangle className="text-red-400" size={20} />
            )}
          </div>

          <div className="flex-1">
            <h3 className="text-ems-white font-semibold">
              {activating ? 'Activate account?' : 'Deactivate account?'}
            </h3>

            <p className="text-ems-muted text-xs mt-2 leading-relaxed">
              You are about to {activating ? 'activate' : 'deactivate'} the account belonging to{' '}
              <span className="text-white font-medium">
                {user.firstName} {user.lastName}
              </span>.
            </p>

            {!activating && (
              <p className="text-red-400/80 text-xs mt-2">
                This may prevent the user from accessing their account.
              </p>
            )}
          </div>

          {!processing && (
            <button
              onClick={onCancel}
              className="text-ems-muted hover:text-white"
            >
              <FiX size={17} />
            </button>
          )}
        </div>

        <div className="flex gap-2 mt-6">
          <button
            onClick={onCancel}
            disabled={processing}
            className="flex-1 py-2.5 rounded-xl border border-ems-border text-ems-muted text-sm hover:text-white disabled:opacity-40"
          >
            Cancel
          </button>

          <button
            onClick={onConfirm}
            disabled={processing}
            className={`flex-1 py-2.5 rounded-xl text-white text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-50 ${
              activating
                ? 'bg-green-600 hover:bg-green-700'
                : 'bg-red-500 hover:bg-red-600'
            }`}
          >
            {processing ? (
              <>
                <Loader size="sm" />
                Processing...
              </>
            ) : activating ? (
              <>
                <FiCheckCircle size={15} />
                Activate
              </>
            ) : (
              <>
                <FiUserX size={15} />
                Deactivate
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function UserAvatar({ user }) {
  return (
    <div className="w-10 h-10 rounded-xl bg-emergency-red/10 border border-emergency-red/20 flex items-center justify-center flex-shrink-0">
      <span className="text-emergency-red text-xs font-bold">
        {getInitials(user)}
      </span>
    </div>
  );
}

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const isSuperAdmin = currentUser?.role === 'superadmin';

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const [filters, setFilters] = useState({
    role: '',
    search: '',
    status: '',
  });

  const [searchInput, setSearchInput] = useState('');
  const [confirmUser, setConfirmUser] = useState(null);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => {
        if (prev.search === searchInput.trim()) return prev;
        return { ...prev, search: searchInput.trim() };
      });
      setPage(1);
    }, 450);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch users
  const fetchUsers = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    setError('');

    try {
      const query = {
        page,
        limit: LIMIT,
        ...(filters.role && { role: filters.role }),
        ...(filters.search && { search: filters.search }),
        ...(filters.status && { isActive: filters.status === 'active' }),
      };

      const params = new URLSearchParams(query);

      const res = await api.get(`/admin/users?${params}`);

      setUsers(res.data.users || []);
      setTotal(res.data.total || 0);
    } catch (err) {
      console.error('Failed to fetch users:', err);

      setError(
        err.response?.data?.message ||
        'Unable to load users. Please try again.'
      );

      toast.error('Failed to load users');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, filters]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Statistics from currently loaded records
  const stats = {
    active: users.filter((u) => u.isActive).length,
    inactive: users.filter((u) => !u.isActive).length,
    admins: users.filter((u) =>
      ['admin', 'superadmin'].includes(u.role)
    ).length,
  };

  // Account permissions
  const canToggle = (u) => {
    if (String(u._id) === String(currentUser?._id)) return false;

    if (['admin', 'superadmin'].includes(u.role)) {
      return isSuperAdmin;
    }

    return true;
  };

  // Confirm and update account status
  const toggleActive = async () => {
    if (!confirmUser || updating) return;

    const target = confirmUser;

    if (!canToggle(target)) {
      toast.error('You do not have permission to modify this account');
      setConfirmUser(null);
      return;
    }

    setUpdating(true);

    try {
      await api.put(`/admin/users/${target._id}`, {
        isActive: !target.isActive,
      });

      toast.success(
        `Account ${target.isActive ? 'deactivated' : 'activated'} successfully`
      );

      setConfirmUser(null);
      await fetchUsers(true);
    } catch (err) {
      toast.error(
        err.response?.data?.message || 'Failed to update account'
      );
    } finally {
      setUpdating(false);
    }
  };

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };

  const clearFilters = () => {
    setFilters({ role: '', search: '', status: '' });
    setSearchInput('');
    setPage(1);
  };

  const hasFilters = filters.role || filters.search || filters.status;
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  return (
    <AdminLayout title="Users">

      {/* Confirmation modal */}
      {confirmUser && (
        <ConfirmModal
          user={confirmUser}
          processing={updating}
          onCancel={() => !updating && setConfirmUser(null)}
          onConfirm={toggleActive}
        />
      )}

      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-ems-white text-lg font-semibold">
            User Management
          </h2>
          <p className="text-ems-muted text-xs mt-1">
            Manage registered users, permissions and account status.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchUsers(true)}
            disabled={refreshing || loading}
            className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-ems-border text-ems-muted hover:text-white transition-colors text-sm disabled:opacity-50"
          >
            <FiRefreshCw
              size={14}
              className={refreshing ? 'animate-spin' : ''}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* Superadmin shortcut */}
      {isSuperAdmin && (
        <Link
          to="/admin/manage-admins"
          className="flex items-center justify-between gap-3 mb-6 p-4 rounded-xl bg-purple-500/5 border border-purple-500/20 hover:border-purple-500/40 transition-all group"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center flex-shrink-0">
              <FiShield className="text-purple-400" size={18} />
            </div>

            <div className="min-w-0">
              <p className="text-ems-white text-sm font-semibold">
                Admin Management Console
              </p>
              <p className="text-ems-muted text-xs mt-1">
                Create, manage and remove administrator accounts.
              </p>
            </div>
          </div>

          <FiArrowRight
            className="text-purple-400 group-hover:translate-x-1 transition-transform flex-shrink-0"
            size={18}
          />
        </Link>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard
          icon={FiUsers}
          label="Total Users"
          value={total}
          color="bg-blue-500/10 text-blue-400"
          description="Matching current filters"
        />

        <StatCard
          icon={FiUserCheck}
          label="Active Users"
          value={stats.active}
          color="bg-green-500/10 text-green-400"
          description="On this page"
        />

        <StatCard
          icon={FiUserX}
          label="Inactive Users"
          value={stats.inactive}
          color="bg-red-500/10 text-red-400"
          description="On this page"
        />

        <StatCard
          icon={FiShield}
          label="Administrators"
          value={stats.admins}
          color="bg-purple-500/10 text-purple-400"
          description="On this page"
        />
      </div>

      {/* Filters */}
      <div className="ems-card mb-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <FiFilter className="text-emergency-red" size={15} />
            <h3 className="text-ems-white text-sm font-semibold">
              Search & Filters
            </h3>
          </div>

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="text-xs text-emergency-red hover:text-red-300"
            >
              Clear all
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <FiSearch
              className="absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted"
              size={15}
            />

            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, email, phone..."
              className="ems-input text-sm w-full pl-9"
            />
          </div>

          {/* Role */}
          <select
            value={filters.role}
            onChange={(e) => updateFilter('role', e.target.value)}
            className="ems-input text-sm"
          >
            <option value="">All Roles</option>
            {Object.entries(ROLE_CONFIG).map(([value, config]) => (
              <option key={value} value={value}>
                {config.label}
              </option>
            ))}
          </select>

          {/* Status */}
          <select
            value={filters.status}
            onChange={(e) => updateFilter('status', e.target.value)}
            className="ems-input text-sm"
          >
            <option value="">All Account Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <button
            onClick={() => fetchUsers(true)}
            disabled={loading || refreshing}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-ems-border text-ems-muted hover:text-white hover:border-ems-muted transition-colors text-sm disabled:opacity-50"
          >
            <FiRefreshCw
              size={14}
              className={refreshing ? 'animate-spin' : ''}
            />
            Apply / Refresh
          </button>
        </div>

        {hasFilters && (
          <p className="text-ems-muted text-[11px] mt-3">
            Showing filtered results
          </p>
        )}
      </div>

      {/* Users table */}
      <div className="ems-card">

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="text-ems-white font-semibold">
              Registered Users
            </h3>
            <p className="text-ems-muted text-xs mt-1">
              {formatNumber(total)} matching accounts
            </p>
          </div>

          <span className="text-xs text-ems-muted">
            Page {page} of {totalPages}
          </span>
        </div>

        {loading ? (
          <div className="py-20 flex flex-col items-center gap-3">
            <Loader />
            <p className="text-ems-muted text-xs">Loading users...</p>
          </div>
        ) : error ? (
          <div className="py-16 text-center">
            <FiAlertTriangle
              size={26}
              className="text-red-400 mx-auto mb-3"
            />
            <p className="text-ems-white text-sm font-medium">
              Unable to load users
            </p>
            <p className="text-ems-muted text-xs mt-2">{error}</p>
            <button
              onClick={() => fetchUsers()}
              className="mt-4 px-4 py-2 rounded-xl bg-emergency-red text-white text-xs"
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[850px]">
                <thead>
                  <tr className="text-ems-muted text-[10px] uppercase tracking-wider border-b border-ems-border">
                    {[
                      'User',
                      'Contact',
                      'Role',
                      'Status',
                      'Emergencies',
                      'Joined',
                      'Actions',
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="text-left pb-4 pr-4 font-semibold"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-ems-border">
                  {users.map((u) => {
                    const role = ROLE_CONFIG[u.role] || {
                      label: u.role || 'Unknown',
                      color: 'text-gray-400',
                      bg: 'bg-gray-500/10 border-gray-500/20',
                    };

                    const isCurrentUser =
                      String(u._id) === String(currentUser?._id);

                    return (
                      <tr
                        key={u._id}
                        className="hover:bg-ems-dark/60 transition-colors group"
                      >
                        {/* User */}
                        <td className="py-4 pr-4">
                          <div className="flex items-center gap-3">
                            <UserAvatar user={u} />

                            <div className="min-w-0">
                              <p className="text-ems-white text-xs font-semibold whitespace-nowrap">
                                {u.firstName} {u.lastName}
                                {isCurrentUser && (
                                  <span className="ml-2 text-[9px] text-emergency-red">
                                    YOU
                                  </span>
                                )}
                              </p>

                              <p className="text-ems-muted text-[10px] mt-1">
                                ID: {String(u._id).slice(-8)}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Contact */}
                        <td className="py-4 pr-4">
                          <div className="space-y-1.5">
                            <p className="flex items-center gap-1.5 text-ems-muted text-[11px]">
                              <FiMail size={11} />
                              {u.email || 'No email'}
                            </p>

                            <p className="flex items-center gap-1.5 text-ems-muted text-[11px]">
                              <FiPhone size={11} />
                              {u.phone || 'No phone'}
                            </p>
                          </div>
                        </td>

                        {/* Role */}
                        <td className="py-4 pr-4">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-medium ${role.bg} ${role.color}`}>
                            {['admin', 'superadmin'].includes(u.role) && (
                              <FiShield size={10} />
                            )}
                            {role.label}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-4 pr-4">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-medium border ${
                            u.isActive
                              ? 'bg-green-500/10 text-green-400 border-green-500/20'
                              : 'bg-gray-500/10 text-gray-400 border-gray-500/20'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${
                              u.isActive ? 'bg-green-400' : 'bg-gray-400'
                            }`} />
                            {u.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>

                        {/* Emergencies */}
                        <td className="py-4 pr-4">
                          <div className="flex items-center gap-2 text-ems-muted text-xs">
                            <FiActivity size={13} />
                            {formatNumber(u.totalEmergencies)}
                          </div>
                        </td>

                        {/* Joined */}
                        <td className="py-4 pr-4">
                          <div className="flex flex-col gap-1">
                            <span className="text-ems-muted text-[11px]">
                              {u.createdAt ? timeAgo(u.createdAt) : '—'}
                            </span>
                            <span className="text-ems-muted/60 text-[10px]">
                              {u.createdAt
                                ? new Date(u.createdAt).toLocaleDateString('en-KE')
                                : ''}
                            </span>
                          </div>
                        </td>

                        {/* Actions */}
                        <td className="py-4">
                          {canToggle(u) ? (
                            <button
                              onClick={() => setConfirmUser(u)}
                              title={u.isActive ? 'Deactivate account' : 'Activate account'}
                              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[10px] font-medium transition-colors ${
                                u.isActive
                                  ? 'text-red-400 bg-red-500/5 hover:bg-red-500/15'
                                  : 'text-green-400 bg-green-500/5 hover:bg-green-500/15'
                              }`}
                            >
                              {u.isActive ? (
                                <>
                                  <FiUserX size={13} />
                                  Deactivate
                                </>
                              ) : (
                                <>
                                  <FiUserCheck size={13} />
                                  Activate
                                </>
                              )}
                            </button>
                          ) : (
                            <div
                              className="flex items-center gap-1.5 text-ems-muted text-[10px]"
                              title={
                                isCurrentUser
                                  ? 'You cannot modify your own account'
                                  : 'Superadmin permission required'
                              }
                            >
                              <FiLock size={12} />
                              {isCurrentUser ? 'Your account' : 'Protected'}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Empty state */}
              {users.length === 0 && (
                <div className="text-center py-16">
                  <div className="w-14 h-14 rounded-2xl bg-ems-dark flex items-center justify-center mx-auto mb-4">
                    <FiUsers size={23} className="text-ems-muted" />
                  </div>

                  <h3 className="text-ems-white text-sm font-semibold">
                    No users found
                  </h3>

                  <p className="text-ems-muted text-xs mt-2">
                    Try changing your search or filters.
                  </p>

                  {hasFilters && (
                    <button
                      onClick={clearFilters}
                      className="mt-4 text-emergency-red text-xs hover:underline"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {/* Pagination */}
        {!loading && !error && total > LIMIT && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-5 pt-4 border-t border-ems-border">
            <p className="text-ems-muted text-xs">
              Showing{' '}
              <span className="text-ems-white font-medium">
                {(page - 1) * LIMIT + (users.length ? 1 : 0)}
                {'–'}
                {Math.min(page * LIMIT, total)}
              </span>
              {' '}of{' '}
              <span className="text-ems-white font-medium">
                {formatNumber(total)}
              </span>
              {' '}users
            </p>

            <div className="flex items-center gap-2">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="flex items-center gap-1 px-3 py-2 rounded-lg border border-ems-border text-ems-muted text-xs hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <FiChevronLeft size={14} />
                Previous
              </button>

              <span className="text-ems-white text-xs px-2">
                {page} / {totalPages}
              </span>

              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="flex items-center gap-1 px-3 py-2 rounded-lg border border-ems-border text-ems-muted text-xs hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Next
                <FiChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center gap-2 mt-4 text-ems-muted text-[10px]">
        <FiLock size={11} />
        Account permissions are enforced by your administrator role.
      </div>
    </AdminLayout>
  );
}