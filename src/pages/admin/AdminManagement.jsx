import { useCallback, useEffect, useMemo, useState } from 'react';
import AdminLayout from '../../layouts/AdminLayout';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { timeAgo } from '../../utils/formatTime';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  FiUserPlus,
  FiTrash2,
  FiShield,
  FiLock,
  FiMail,
  FiUser,
  FiPhone,
  FiMapPin,
  FiEye,
  FiEyeOff,
  FiAlertTriangle,
  FiX,
  FiRefreshCw,
  FiSearch,
  FiUsers,
  FiCheckCircle,
  FiSlash,
  FiChevronLeft,
  FiChevronRight,
  FiDownload,
} from 'react-icons/fi';
import Loader from '../../components/Loader';
import { KENYAN_COUNTIES } from '../../utils/constants';

const PAGE_SIZE_OPTIONS = [10, 20, 50];

const getFullName = admin =>
  [admin?.firstName, admin?.lastName].filter(Boolean).join(' ') || 'Unnamed administrator';

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message || error?.message || fallback;

function StatCard({ label, value, icon: Icon, tone }) {
  const tones = {
    purple: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    green: 'bg-green-500/10 text-green-400 border-green-500/20',
    gray: 'bg-gray-500/10 text-gray-400 border-gray-500/20',
  };

  return (
    <div className="ems-card flex items-center justify-between gap-3">
      <div>
        <p className="text-xs text-ems-muted">{label}</p>
        <p className="mt-1 text-2xl font-bold text-ems-white tabular-nums">{value}</p>
      </div>
      <div className={`rounded-xl border p-3 ${tones[tone] || tones.purple}`}>
        <Icon size={18} />
      </div>
    </div>
  );
}

function StatusBadge({ active }) {
  return (
    <span
      className={`status-badge inline-flex w-fit items-center gap-1.5 border ${
        active
          ? 'border-green-500/20 bg-green-500/10 text-green-400'
          : 'border-gray-500/20 bg-gray-500/10 text-gray-400'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-green-400' : 'bg-gray-400'}`} />
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

function AccessDenied() {
  return (
    <AdminLayout title="Admin Management">
      <div className="flex flex-col items-center justify-center py-28 text-center">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-red-500/20 bg-red-500/10">
          <FiShield className="text-red-400" size={28} />
        </div>
        <h2 className="mb-2 text-xl font-semibold text-ems-white">Access Restricted</h2>
        <p className="max-w-xs text-sm text-ems-muted">
          Only <span className="font-medium text-red-400">Superadmins</span> can manage administrator accounts.
        </p>
      </div>
    </AdminLayout>
  );
}

function ConfirmModal({ admin, loading, onConfirm, onCancel }) {
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="remove-admin-title"
    >
      <button
        type="button"
        aria-label="Close confirmation"
        className="absolute inset-0 cursor-default bg-black/65 backdrop-blur-sm"
        onClick={loading ? undefined : onCancel}
      />
      <div className="ems-card relative w-full max-w-md border border-red-500/20 shadow-2xl shadow-red-500/10">
        <div className="mb-5 flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/10">
            <FiAlertTriangle className="text-red-400" size={19} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 id="remove-admin-title" className="text-sm font-semibold text-ems-white">
              Remove administrator?
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-ems-muted">
              You are about to remove <span className="font-medium text-white">{getFullName(admin)}</span>.
              This action may deactivate their administrator access and cannot be undone from this screen.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-lg p-1 text-ems-muted transition-colors hover:bg-ems-border/30 hover:text-white disabled:opacity-40"
            aria-label="Close"
          >
            <FiX size={17} />
          </button>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="flex-1 rounded-xl border border-ems-border py-2.5 text-sm text-ems-muted transition-colors hover:text-white disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-red-500 py-2.5 text-sm font-medium text-white transition-colors hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? <Loader size="sm" /> : <><FiTrash2 size={14} /> Remove Admin</>}
          </button>
        </div>
      </div>
    </div>
  );
}

function CreateAdminPanel({ onClose, onSuccess }) {
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
    reset,
  } = useForm({
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      address: { county: '' },
      password: '',
      confirmPassword: '',
    },
  });

  const password = watch('password');

  const submit = async formData => {
    setLoading(true);
    try {
      // Keep the existing endpoint and role. Do not send the confirmation-only field.
      const { confirmPassword, ...adminData } = formData;
      await api.post('/admin/create-admin', { ...adminData, role: 'admin' });

      toast.success(`Admin account created for ${formData.firstName} ${formData.lastName}`);
      reset();
      onSuccess();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to create admin account'));
    } finally {
      setLoading(false);
    }
  };

  const fieldClass = name =>
    `ems-input w-full text-sm ${errors[name] ? 'border-red-500/70 focus:border-red-500' : ''}`;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-admin-title"
    >
      <button
        type="button"
        aria-label="Close create administrator panel"
        className="absolute inset-0 cursor-default bg-black/60 backdrop-blur-sm"
        onClick={loading ? undefined : onClose}
      />
      <aside className="relative flex h-full w-full max-w-lg flex-col border-l border-ems-border bg-ems-dark shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-ems-border bg-ems-dark px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-purple-500/20 bg-purple-500/10">
              <FiUserPlus className="text-purple-400" size={16} />
            </div>
            <div>
              <h2 id="create-admin-title" className="text-sm font-semibold text-ems-white">
                Create Administrator
              </h2>
              <p className="text-xs text-ems-muted">Superadmin action</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-lg p-2 text-ems-muted transition-colors hover:bg-ems-border/30 hover:text-white disabled:opacity-40"
            aria-label="Close"
          >
            <FiX size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit(submit)} className="flex-1 space-y-5 overflow-y-auto p-6">
          <div className="flex gap-3 rounded-xl border border-purple-500/15 bg-purple-500/5 p-3.5">
            <FiShield className="mt-0.5 shrink-0 text-purple-400" size={15} />
            <p className="text-xs leading-relaxed text-ems-muted">
              Administrator accounts have elevated access to EMS operations. Only superadmins can create or remove these accounts.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="admin-first-name" className="text-xs font-medium uppercase tracking-wider text-ems-muted">First name</label>
              <div className="relative">
                <FiUser className="absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted" size={13} />
                <input
                  id="admin-first-name"
                  autoComplete="given-name"
                  {...register('firstName', { required: 'First name is required', minLength: { value: 2, message: 'Enter at least 2 characters' } })}
                  className={`${fieldClass('firstName')} pl-9`}
                />
              </div>
              {errors.firstName && <p className="text-xs text-red-400">{errors.firstName.message}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-last-name" className="text-xs font-medium uppercase tracking-wider text-ems-muted">Last name</label>
              <div className="relative">
                <FiUser className="absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted" size={13} />
                <input
                  id="admin-last-name"
                  autoComplete="family-name"
                  {...register('lastName', { required: 'Last name is required', minLength: { value: 2, message: 'Enter at least 2 characters' } })}
                  className={`${fieldClass('lastName')} pl-9`}
                />
              </div>
              {errors.lastName && <p className="text-xs text-red-400">{errors.lastName.message}</p>}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-email" className="text-xs font-medium uppercase tracking-wider text-ems-muted">Email address</label>
            <div className="relative">
              <FiMail className="absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted" size={13} />
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                {...register('email', {
                  required: 'Email is required',
                  pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' },
                })}
                className={`${fieldClass('email')} pl-9`}
              />
            </div>
            {errors.email && <p className="text-xs text-red-400">{errors.email.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-phone" className="text-xs font-medium uppercase tracking-wider text-ems-muted">Phone number</label>
            <div className="relative">
              <FiPhone className="absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted" size={13} />
              <input
                id="admin-phone"
                type="tel"
                autoComplete="tel"
                placeholder="0712345678"
                {...register('phone', {
                  required: 'Phone number is required',
                  pattern: { value: /^0[0-9]{9}$/, message: 'Enter a valid Kenyan number (e.g. 0712345678)' },
                })}
                className={`${fieldClass('phone')} pl-9`}
              />
            </div>
            {errors.phone && <p className="text-xs text-red-400">{errors.phone.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-county" className="text-xs font-medium uppercase tracking-wider text-ems-muted">County</label>
            <div className="relative">
              <FiMapPin className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted" size={13} />
              <select id="admin-county" {...register('address.county')} className={`${fieldClass('address.county')} appearance-none pl-9`}>
                <option value="">Select county (optional)</option>
                {KENYAN_COUNTIES.map(county => <option key={county} value={county}>{county}</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-password" className="text-xs font-medium uppercase tracking-wider text-ems-muted">Temporary password</label>
            <div className="relative">
              <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted" size={13} />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                {...register('password', {
                  required: 'Password is required',
                  minLength: { value: 8, message: 'Password must be at least 8 characters' },
                })}
                className={`${fieldClass('password')} pl-9 pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(value => !value)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ems-muted transition-colors hover:text-white"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <FiEyeOff size={14} /> : <FiEye size={14} />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-red-400">{errors.password.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-confirm-password" className="text-xs font-medium uppercase tracking-wider text-ems-muted">Confirm password</label>
            <div className="relative">
              <FiLock className="absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted" size={13} />
              <input
                id="admin-confirm-password"
                type="password"
                autoComplete="new-password"
                {...register('confirmPassword', {
                  required: 'Please confirm the password',
                  validate: value => value === password || 'Passwords do not match',
                })}
                className={`${fieldClass('confirmPassword')} pl-9`}
              />
            </div>
            {errors.confirmPassword && <p className="text-xs text-red-400">{errors.confirmPassword.message}</p>}
          </div>

          <div className="border-t border-ems-border pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-purple-600 py-3 text-sm font-medium text-white shadow-lg shadow-purple-500/15 transition-colors hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <Loader size="sm" /> : <><FiUserPlus size={15} /> Create Admin Account</>}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}

export default function AdminManagement() {
  const { user } = useAuth();
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const isSuperadmin = user?.role === 'superadmin';
  const currentUserId = user?._id ?? user?.id;

  const fetchAdmins = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setRefreshing(true);

    try {
      // Existing endpoint and query parameters are intentionally preserved.
      const response = await api.get('/admin/users?role=admin&limit=100');
      setAdmins(Array.isArray(response.data?.users) ? response.data.users : []);
    } catch (error) {
      console.error('Failed to load administrator accounts:', error);
      toast.error(getErrorMessage(error, 'Failed to load administrator accounts'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (isSuperadmin) fetchAdmins();
  }, [isSuperadmin, fetchAdmins]);

  const filteredAdmins = useMemo(() => {
    const query = search.trim().toLowerCase();

    return admins.filter(admin => {
      const searchable = [
        getFullName(admin),
        admin.email,
        admin.phone,
        admin.address?.county,
      ].filter(Boolean).join(' ').toLowerCase();

      const matchesSearch = !query || searchable.includes(query);
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && Boolean(admin.isActive)) ||
        (statusFilter === 'inactive' && !admin.isActive);

      return matchesSearch && matchesStatus;
    }).sort((a, b) => getFullName(a).localeCompare(getFullName(b)));
  }, [admins, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredAdmins.length / pageSize));
  const visibleAdmins = filteredAdmins.slice((page - 1) * pageSize, page * pageSize);
  const activeAdmins = admins.filter(admin => Boolean(admin.isActive));
  const inactiveAdmins = admins.filter(admin => !admin.isActive);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, pageSize]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;

    setDeleting(true);
    try {
      // Existing delete endpoint is intentionally preserved.
      await api.delete(`/admin/users/${deleteTarget._id}`);
      toast.success(`${getFullName(deleteTarget)} has been removed`);
      setDeleteTarget(null);
      await fetchAdmins({ silent: true });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to remove administrator'));
    } finally {
      setDeleting(false);
    }
  };

  const exportAdmins = () => {
    if (!filteredAdmins.length) return;

    const columns = [
      ['First name', admin => admin.firstName],
      ['Last name', admin => admin.lastName],
      ['Email', admin => admin.email],
      ['Phone', admin => admin.phone],
      ['County', admin => admin.address?.county],
      ['Status', admin => admin.isActive ? 'Active' : 'Inactive'],
      ['Joined', admin => admin.createdAt],
    ];

    const escapeCsv = value => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const csv = [
      columns.map(([heading]) => escapeCsv(heading)).join(','),
      ...filteredAdmins.map(admin =>
        columns.map(([, getValue]) => escapeCsv(getValue(admin))).join(',')
      ),
    ].join('\r\n');

    const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ems-administrators.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  if (!isSuperadmin) return <AccessDenied />;

  return (
    <AdminLayout title="Admin Management">
      {deleteTarget && (
        <ConfirmModal
          admin={deleteTarget}
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => !deleting && setDeleteTarget(null)}
        />
      )}

      {showCreate && (
        <CreateAdminPanel
          onClose={() => setShowCreate(false)}
          onSuccess={() => fetchAdmins({ silent: true })}
        />
      )}

      <div className="space-y-5">
        {/* Page heading and actions */}
        <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-purple-400" />
              <span className="text-xs font-medium uppercase tracking-widest text-purple-400">Superadmin Console</span>
            </div>
            <p className="text-sm text-ems-muted">Manage administrator accounts for EMS Kenya.</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fetchAdmins()}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-ems-border px-3 py-2.5 text-sm text-ems-muted transition-colors hover:text-white disabled:opacity-50"
              title="Refresh administrator list"
            >
              <FiRefreshCw className={refreshing ? 'animate-spin' : ''} size={14} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-purple-500/20 transition-colors hover:bg-purple-700"
            >
              <FiUserPlus size={15} /> New Admin
            </button>
          </div>
        </section>

        {/* Summary */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard label="Total administrators" value={admins.length} icon={FiUsers} tone="purple" />
          <StatCard label="Active accounts" value={activeAdmins.length} icon={FiCheckCircle} tone="green" />
          <StatCard label="Inactive accounts" value={inactiveAdmins.length} icon={FiSlash} tone="gray" />
        </section>

        {/* Directory */}
        <section className="ems-card">
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2">
              <FiShield className="text-purple-400" size={17} />
              <h2 className="font-semibold text-ems-white">Administrator Accounts</h2>
              <span className="text-xs text-ems-muted">({filteredAdmins.length})</span>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted" size={14} />
                <input
                  type="search"
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                  placeholder="Search admins..."
                  aria-label="Search administrators"
                  className="ems-input w-full pl-9 text-sm sm:w-56"
                />
              </div>
              <select
                value={statusFilter}
                onChange={event => setStatusFilter(event.target.value)}
                aria-label="Filter by account status"
                className="ems-input text-sm"
              >
                <option value="all">All statuses</option>
                <option value="active">Active only</option>
                <option value="inactive">Inactive only</option>
              </select>
              <button
                type="button"
                onClick={exportAdmins}
                disabled={!filteredAdmins.length}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-ems-border px-3 py-2 text-xs text-ems-muted transition-colors hover:text-white disabled:opacity-40"
              >
                <FiDownload size={13} /> Export CSV
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-16"><Loader /></div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-sm">
                  <thead>
                    <tr className="border-b border-ems-border text-left text-xs uppercase tracking-wider text-ems-muted">
                      {['Administrator', 'Email', 'Phone', 'County', 'Status', 'Joined', 'Action'].map(heading => (
                        <th key={heading} className="whitespace-nowrap pb-3 pr-4 font-medium">{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ems-border">
                    {visibleAdmins.map(admin => {
                      const isCurrentUser = String(admin._id) === String(currentUserId);
                      const initials = `${admin.firstName?.[0] || ''}${admin.lastName?.[0] || ''}`.toUpperCase();

                      return (
                        <tr key={admin._id} className="group transition-colors hover:bg-ems-dark/60">
                          <td className="py-3.5 pr-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-purple-500/20 bg-purple-500/10">
                                <span className="text-xs font-bold text-purple-400">{initials || 'AD'}</span>
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-ems-white">{getFullName(admin)}</p>
                                {isCurrentUser && <p className="mt-0.5 text-[11px] text-purple-400">Your account</p>}
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 pr-4 text-xs text-ems-muted">{admin.email || '—'}</td>
                          <td className="py-3.5 pr-4 text-xs text-ems-muted">{admin.phone || '—'}</td>
                          <td className="py-3.5 pr-4 text-xs text-ems-muted">{admin.address?.county || '—'}</td>
                          <td className="py-3.5 pr-4"><StatusBadge active={Boolean(admin.isActive)} /></td>
                          <td className="whitespace-nowrap py-3.5 pr-4 text-xs text-ems-muted" title={admin.createdAt ? new Date(admin.createdAt).toLocaleString() : ''}>
                            {admin.createdAt ? timeAgo(admin.createdAt) : '—'}
                          </td>
                          <td className="py-3.5">
                            {isCurrentUser ? (
                              <span className="px-2 py-1.5 text-xs text-ems-muted">You</span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(admin)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-medium text-red-400 transition-all hover:border-red-500/20 hover:bg-red-500/10"
                                title={`Remove ${getFullName(admin)}`}
                              >
                                <FiTrash2 size={12} /> Remove
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {filteredAdmins.length === 0 && (
                  <div className="py-14 text-center">
                    <FiUsers className="mx-auto mb-3 text-ems-muted" size={25} />
                    <p className="text-sm font-medium text-ems-white">
                      {admins.length ? 'No matching administrators' : 'No administrator accounts found'}
                    </p>
                    <p className="mt-1 text-xs text-ems-muted">
                      {admins.length ? 'Try another search term or status filter.' : 'Use New Admin to create an administrator account.'}
                    </p>
                    {(search || statusFilter !== 'all') && (
                      <button
                        type="button"
                        onClick={() => { setSearch(''); setStatusFilter('all'); }}
                        className="mt-3 text-xs text-purple-400 hover:text-purple-300"
                      >
                        Clear filters
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Pagination */}
              {filteredAdmins.length > 0 && (
                <div className="mt-4 flex flex-col justify-between gap-3 border-t border-ems-border pt-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-ems-muted">Rows per page</span>
                    <select
                      value={pageSize}
                      onChange={event => setPageSize(Number(event.target.value))}
                      className="ems-input py-1.5 text-xs"
                      aria-label="Rows per page"
                    >
                      {PAGE_SIZE_OPTIONS.map(size => <option key={size} value={size}>{size}</option>)}
                    </select>
                    <span className="text-xs text-ems-muted">
                      Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredAdmins.length)} of {filteredAdmins.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <span className="text-xs text-ems-muted">Page {page} of {totalPages}</span>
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
                        disabled={page >= totalPages}
                        onClick={() => setPage(value => Math.min(totalPages, value + 1))}
                        className="inline-flex items-center gap-1 rounded-lg border border-ems-border px-3 py-1.5 text-xs text-ems-muted disabled:opacity-40"
                      >
                        Next <FiChevronRight size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        <div className="flex items-start gap-3 rounded-xl border border-ems-border bg-ems-dark p-4">
          <FiLock className="mt-0.5 shrink-0 text-ems-muted" size={14} />
          <p className="text-xs leading-relaxed text-ems-muted">
            <span className="font-medium text-ems-white">Security notice:</span>{' '}
            Administrator creation and removal are restricted to superadmins. This screen prevents you from removing your own account; authorization must also be enforced by the backend.
          </p>
        </div>
      </div>
    </AdminLayout>
  );
}