import { useCallback, useEffect, useMemo, useState } from "react";
import AdminLayout from "../layouts/AdminLayout";
import StatsCard from "../components/StatsCard";
import Loader from "../components/Loader";
import api from "../services/api";
import { useSocket } from "../hooks/useSocket";
import { joinAdminRoom } from "../services/socketService";
import { timeAgo } from "../utils/formatTime";
import { STATUS_COLORS } from "../utils/constants";

import {
  FiUsers,
  FiAlertTriangle,
  FiTruck,
  FiActivity,
  FiDollarSign,
  FiCheckCircle,
  FiClock,
  FiBarChart2,
  FiRefreshCw,
  FiSearch,
  FiX,
  FiBell,
  FiMapPin,
  FiCalendar,
  FiTrendingUp,
  FiCreditCard,
  FiFilter,
} from "react-icons/fi";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from "recharts";

const COLORS = [
  "#FF3B30",
  "#3B82F6",
  "#22C55E",
  "#F59E0B",
  "#8B5CF6",
  "#06B6D4",
  "#F97316",
];

const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-KE");

const formatCurrency = (value) =>
  `KSh ${Number(value || 0).toLocaleString("en-KE", {
    maximumFractionDigits: 2,
  })}`;

const formatLabel = (value) =>
  String(value || "Unknown")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

const getEmergencyId = (emergency) =>
  emergency?.emergencyId || emergency?._id || emergency?.id || "";

const getDonationId = (donation) =>
  donation?.id || donation?._id || donation?.donationId || "";

const getPatientName = (emergency) => {
  const patient = emergency?.patient;

  if (!patient) return "Unknown patient";

  return (
    `${patient.firstName || ""} ${patient.lastName || ""}`.trim() ||
    "Unknown patient"
  );
};

const getDonationReference = (donation) =>
  donation?.reference ||
  donation?.paymentReference ||
  donation?.bankReference ||
  donation?.checkoutRequestId ||
  "—";

const getSeverityClass = (severity) => {
  switch (String(severity || "").toLowerCase()) {
    case "critical":
      return "bg-red-500/15 text-red-400";
    case "high":
      return "bg-orange-500/15 text-orange-400";
    case "moderate":
      return "bg-yellow-500/15 text-yellow-400";
    case "low":
      return "bg-green-500/15 text-green-400";
    default:
      return "bg-gray-500/15 text-gray-400";
  }
};

const getDonationStatusClass = (status) => {
  switch (String(status || "").toLowerCase()) {
    case "completed":
      return "bg-green-500/15 text-green-400";
    case "processing":
    case "pending":
      return "bg-yellow-500/15 text-yellow-400";
    case "failed":
      return "bg-red-500/15 text-red-400";
    case "cancelled":
      return "bg-gray-500/15 text-gray-400";
    default:
      return "bg-blue-500/15 text-blue-400";
  }
};

function SectionHeading({ title, subtitle, action }) {
  return (
    <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div>
        <h3 className="font-semibold text-ems-white">{title}</h3>
        {subtitle && (
          <p className="mt-1 text-xs text-ems-muted">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  );
}

function EmptyState({ message, description }) {
  return (
    <div className="py-10 text-center">
      <FiActivity size={26} className="mx-auto mb-2 text-ems-muted" />
      <p className="text-sm font-medium text-ems-white">{message}</p>
      {description && (
        <p className="mt-1 text-xs text-ems-muted">{description}</p>
      )}
    </div>
  );
}

function StatusBadge({ status, color }) {
  const resolvedColor =
    color || STATUS_COLORS?.[status] || "#94a3b8";

  return (
    <span
      className="inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize"
      style={{
        backgroundColor: `${resolvedColor}20`,
        color: resolvedColor,
      }}
    >
      {formatLabel(status)}
    </span>
  );
}

function SearchInput({ value, onChange, placeholder }) {
  return (
    <div className="relative w-full sm:max-w-xs">
      <FiSearch
        size={14}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted"
      />
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-ems-border bg-ems-dark py-2.5 pl-9 pr-9 text-xs text-ems-white outline-none transition placeholder:text-ems-muted focus:border-emergency-red/50"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-ems-muted hover:text-ems-white"
        >
          <FiX size={13} />
        </button>
      )}
    </div>
  );
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-lg border border-ems-border bg-[#1a1a1a] px-3 py-2 shadow-xl">
      <p className="mb-1 text-xs font-semibold text-white">{label}</p>
      {payload.map((entry, index) => (
        <p
          key={`${entry.dataKey}-${index}`}
          className="text-xs"
          style={{ color: entry.color || entry.fill || "#fff" }}
        >
          {entry.name || entry.dataKey}: {formatNumber(entry.value)}
        </p>
      ))}
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [recentEmergencies, setRecentEmergencies] = useState([]);
  const [donationStats, setDonationStats] = useState(null);
  const [recentDonations, setRecentDonations] = useState([]);
  const [newAlerts, setNewAlerts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const [emergencySearch, setEmergencySearch] = useState("");
  const [donationSearch, setDonationSearch] = useState("");
  const [emergencySeverityFilter, setEmergencySeverityFilter] =
    useState("all");
  const [donationStatusFilter, setDonationStatusFilter] = useState("all");

  const fetchData = useCallback(async (manualRefresh = false) => {
    if (manualRefresh) {
      setRefreshing(true);
    }

    try {
      setLoadError("");

      const [
        statsRes,
        emergenciesRes,
        donationStatsRes,
        donationsRes,
      ] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/emergencies?limit=8"),
        api.get("/admin/donations/stats"),
        api.get("/admin/donations?limit=8"),
      ]);

      setStats(statsRes.data || null);
      setRecentEmergencies(
        emergenciesRes.data?.emergencies || []
      );
      setDonationStats(
        donationStatsRes.data?.stats || null
      );
      setRecentDonations(
        donationsRes.data?.donations || []
      );

      setLastUpdated(new Date());
    } catch (error) {
      console.error(
        "ADMIN DASHBOARD ERROR:",
        error?.response?.data || error
      );

      setLoadError(
        error?.response?.data?.message ||
          "Unable to load dashboard data. Please try again."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial load and admin socket room registration.
  useEffect(() => {
    fetchData();
    joinAdminRoom();
  }, [fetchData]);

  // New emergency notifications.
  useSocket(
    "new_emergency",
    (data) => {
      const alertId =
        data?._id ||
        data?.emergencyId ||
        data?.id ||
        `${Date.now()}`;

      setNewAlerts((previous) => {
        if (previous.some((item) => item.alertId === alertId)) {
          return previous;
        }

        return [
          {
            ...data,
            alertId,
            receivedAt: new Date(),
          },
          ...previous,
        ].slice(0, 5);
      });

      fetchData();
    },
    []
  );

  // Donation notifications and immediate local list update.
  useSocket(
    "donation_updated",
    (data) => {
      const donationId = getDonationId(data);

      if (donationId) {
        setRecentDonations((previous) => {
          const exists = previous.some(
            (donation) =>
              String(getDonationId(donation)) === String(donationId)
          );

          if (exists) {
            return previous.map((donation) =>
              String(getDonationId(donation)) === String(donationId)
                ? { ...donation, ...data }
                : donation
            );
          }

          return [
            {
              ...data,
              id: donationId,
            },
            ...previous,
          ].slice(0, 8);
        });
      }

      fetchData();
    },
    []
  );

  const emergencyStats = stats?.stats || {};
  const monthlyTrend = stats?.monthlyTrend || [];
  const typeBreakdown = stats?.typeBreakdown || [];

  const chartTrend = useMemo(() => {
    return monthlyTrend.map((item) => {
      const monthNumber = Number(item?._id?.month);
      const year = item?._id?.year;

      const monthName =
        MONTH_LABELS[monthNumber - 1] ||
        item?._id?.month ||
        "Unknown";

      return {
        month: year ? `${monthName} ${year}` : monthName,
        count: Number(item?.count) || 0,
      };
    });
  }, [monthlyTrend]);

  const filteredEmergencies = useMemo(() => {
    const query = emergencySearch.trim().toLowerCase();

    return recentEmergencies.filter((emergency) => {
      const patient = getPatientName(emergency).toLowerCase();
      const type = String(emergency?.type || "").toLowerCase();
      const county = String(
        emergency?.patientLocation?.county || emergency?.county || ""
      ).toLowerCase();
      const id = String(getEmergencyId(emergency)).toLowerCase();

      const matchesSearch =
        !query ||
        patient.includes(query) ||
        type.includes(query) ||
        county.includes(query) ||
        id.includes(query);

      const matchesSeverity =
        emergencySeverityFilter === "all" ||
        String(emergency?.severity || "").toLowerCase() ===
          emergencySeverityFilter;

      return matchesSearch && matchesSeverity;
    });
  }, [
    recentEmergencies,
    emergencySearch,
    emergencySeverityFilter,
  ]);

  const filteredDonations = useMemo(() => {
    const query = donationSearch.trim().toLowerCase();

    return recentDonations.filter((donation) => {
      const donor = String(
        donation?.donorName || "Anonymous"
      ).toLowerCase();
      const phone = String(donation?.phone || "").toLowerCase();
      const reference = String(getDonationReference(donation)).toLowerCase();
      const method = String(
        donation?.paymentMethod || ""
      ).toLowerCase();

      const matchesSearch =
        !query ||
        donor.includes(query) ||
        phone.includes(query) ||
        reference.includes(query) ||
        method.includes(query);

      const matchesStatus =
        donationStatusFilter === "all" ||
        String(donation?.status || "").toLowerCase() ===
          donationStatusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [
    recentDonations,
    donationSearch,
    donationStatusFilter,
  ]);

  const totalDonationCount = Number(
    donationStats?.totalDonations || 0
  );
  const completedDonationCount = Number(
    donationStats?.completedDonations || 0
  );

  const completionRate =
    totalDonationCount > 0
      ? Math.round(
          (completedDonationCount / totalDonationCount) * 100
        )
      : 0;

  if (loading) {
    return (
      <AdminLayout title="Command Center">
        <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3">
          <Loader size="lg" />
          <p className="text-xs text-ems-muted">
            Loading command center...
          </p>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Command Center">
      <div className="space-y-6">
        {/* Dashboard header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-ems-white">
                Operations overview
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-green-500/10 px-2.5 py-1 text-[10px] font-semibold text-green-400">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-green-400" />
                Live monitoring
              </span>
            </div>
            <p className="mt-1 text-xs text-ems-muted">
              Monitor emergency response activity, donations, and system
              performance.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {lastUpdated && (
              <span className="hidden text-[11px] text-ems-muted sm:block">
                Updated {timeAgo(lastUpdated)}
              </span>
            )}

            <button
              type="button"
              onClick={() => fetchData(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl border border-ems-border bg-ems-card px-3.5 py-2.5 text-xs font-semibold text-ems-white transition hover:bg-ems-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              <FiRefreshCw
                size={14}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </div>

        {/* Error state */}
        {loadError && (
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <FiAlertTriangle
                size={18}
                className="mt-0.5 shrink-0 text-red-400"
              />
              <div>
                <p className="text-sm font-semibold text-red-300">
                  Dashboard data could not be refreshed
                </p>
                <p className="mt-1 text-xs text-red-200/80">
                  {loadError}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => fetchData(true)}
              disabled={refreshing}
              className="shrink-0 rounded-lg border border-red-400/30 px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/10 disabled:opacity-50"
            >
              Try again
            </button>
          </div>
        )}

        {/* Live emergency alerts */}
        {newAlerts.length > 0 && (
          <section className="rounded-xl border border-emergency-red/30 bg-emergency-red/5 p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FiBell size={16} className="text-emergency-red" />
                <h3 className="text-sm font-semibold text-ems-white">
                  Live emergency alerts
                </h3>
                <span className="rounded-full bg-emergency-red/15 px-2 py-0.5 text-[10px] font-bold text-emergency-red">
                  {newAlerts.length} new
                </span>
              </div>
              <button
                type="button"
                onClick={() => setNewAlerts([])}
                className="text-[11px] font-medium text-ems-muted hover:text-ems-white"
              >
                Dismiss all
              </button>
            </div>

            <div className="space-y-2">
              {newAlerts.map((alert) => (
                <div
                  key={alert.alertId}
                  className="flex items-start gap-3 rounded-lg border border-emergency-red/20 bg-ems-card/70 px-3 py-3"
                >
                  <span className="mt-1.5 h-2 w-2 shrink-0 animate-pulse rounded-full bg-emergency-red" />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs leading-relaxed text-ems-white">
                      New{" "}
                      <strong className="text-emergency-red">
                        {formatLabel(alert?.severity || "emergency")}
                      </strong>{" "}
                      {formatLabel(alert?.type || "emergency")} emergency
                      reported in{" "}
                      <strong>
                        {alert?.county ||
                          alert?.patientLocation?.county ||
                          "Unknown county"}
                      </strong>
                    </p>
                    <p className="mt-1 text-[10px] text-ems-muted">
                      {timeAgo(alert.receivedAt)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setNewAlerts((previous) =>
                        previous.filter(
                          (item) => item.alertId !== alert.alertId
                        )
                      )
                    }
                    aria-label="Dismiss alert"
                    className="rounded-md p-1 text-ems-muted hover:bg-ems-dark hover:text-ems-white"
                  >
                    <FiX size={14} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Emergency KPIs */}
        <section>
          <SectionHeading
            title="Emergency operations"
            subtitle="Current emergency response and user activity."
          />

          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatsCard
              title="Total Users"
              value={formatNumber(emergencyStats.totalUsers)}
              subtitle="Registered users"
              icon={FiUsers}
              color="#3B82F6"
            />

            <StatsCard
              title="Today's Emergencies"
              value={formatNumber(emergencyStats.todayEmergencies)}
              subtitle="Reported in last 24h"
              icon={FiAlertTriangle}
              color="#FF3B30"
            />

            <StatsCard
              title="Available Units"
              value={formatNumber(emergencyStats.activeAmbulances)}
              subtitle="Ready for dispatch"
              icon={FiTruck}
              color="#22C55E"
            />

            <StatsCard
              title="Active Members"
              value={formatNumber(emergencyStats.activeMembers)}
              subtitle="Subscription holders"
              icon={FiActivity}
              color="#8B5CF6"
            />

            <StatsCard
              title="Critical Active"
              value={formatNumber(emergencyStats.criticalActive)}
              subtitle="Requires urgent attention"
              icon={FiAlertTriangle}
              color="#EF4444"
            />

            <StatsCard
              title="Pending Dispatch"
              value={formatNumber(emergencyStats.pendingEmergencies)}
              subtitle="Awaiting responder"
              icon={FiClock}
              color="#F59E0B"
            />

            <StatsCard
              title="Completed Today"
              value={formatNumber(emergencyStats.completedToday)}
              subtitle="Resolved emergencies"
              icon={FiCheckCircle}
              color="#10B981"
            />

            <StatsCard
              title="Total Emergencies"
              value={formatNumber(emergencyStats.totalEmergencies)}
              subtitle="All time"
              icon={FiBarChart2}
              color="#06B6D4"
            />
          </div>
        </section>

        {/* Donation KPIs */}
        <section>
          <SectionHeading
            title="Donation performance"
            subtitle="Payment activity and successful contribution totals."
          />

          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatsCard
              title="Total Donations"
              value={formatNumber(totalDonationCount)}
              subtitle="All payment records"
              icon={FiDollarSign}
              color="#06B6D4"
            />

            <StatsCard
              title="Completed Payments"
              value={formatNumber(completedDonationCount)}
              subtitle={`${completionRate}% completion rate`}
              icon={FiCheckCircle}
              color="#22C55E"
            />

            <StatsCard
              title="Total Revenue"
              value={formatCurrency(donationStats?.totalRevenue)}
              subtitle="Successful payments"
              icon={FiBarChart2}
              color="#8B5CF6"
            />

            <StatsCard
              title="Today's Revenue"
              value={formatCurrency(donationStats?.todayRevenue)}
              subtitle="Successful today"
              icon={FiTrendingUp}
              color="#F59E0B"
            />
          </div>
        </section>

        {/* Donation completion progress */}
        <section className="ems-card">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-ems-white">
                Payment completion
              </h3>
              <p className="mt-1 text-xs text-ems-muted">
                Completed payments compared with all donation records.
              </p>
            </div>
            <span className="text-lg font-bold text-green-400">
              {completionRate}%
            </span>
          </div>

          <div className="h-2.5 overflow-hidden rounded-full bg-ems-dark">
            <div
              className="h-full rounded-full bg-green-500 transition-all duration-500"
              style={{ width: `${completionRate}%` }}
            />
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-ems-muted">
            <span>{formatNumber(completedDonationCount)} completed</span>
            <span>{formatNumber(totalDonationCount)} total records</span>
          </div>
        </section>

        {/* Charts */}
        <section className="grid gap-6 lg:grid-cols-3">
          {/* Monthly emergency trend */}
          <div className="ems-card min-w-0 lg:col-span-2">
            <SectionHeading
              title="Emergency trend"
              subtitle="Monthly emergency reports from the dashboard statistics."
            />

            {chartTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={chartTrend}
                  margin={{ top: 5, right: 8, left: -18, bottom: 5 }}
                >
                  <CartesianGrid
                    stroke="#2a2a2a"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    stroke="#666"
                    tick={{ fill: "#999", fontSize: 10 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    stroke="#666"
                    tick={{ fill: "#999", fontSize: 10 }}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar
                    dataKey="count"
                    name="Emergencies"
                    fill="#FF3B30"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={42}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState
                message="No trend data available"
                description="Monthly emergency statistics will appear here."
              />
            )}
          </div>

          {/* Emergency type breakdown */}
          <div className="ems-card min-w-0">
            <SectionHeading
              title="By emergency type"
              subtitle="Distribution of reported emergencies."
            />

            {typeBreakdown.length > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={190}>
                  <PieChart>
                    <Pie
                      data={typeBreakdown}
                      dataKey="count"
                      nameKey="_id"
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={72}
                      paddingAngle={2}
                    >
                      {typeBreakdown.map((item, index) => (
                        <Cell
                          key={item?._id || index}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>

                <div className="mt-2 space-y-3">
                  {typeBreakdown.slice(0, 7).map((type, index) => (
                    <div
                      key={type?._id || index}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{
                            backgroundColor: COLORS[index % COLORS.length],
                          }}
                        />
                        <span className="truncate capitalize text-ems-muted">
                          {formatLabel(type?._id)}
                        </span>
                      </div>
                      <span className="font-semibold tabular-nums text-ems-white">
                        {formatNumber(type?.count)}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <EmptyState
                message="No breakdown data"
                description="Emergency categories will appear here."
              />
            )}
          </div>
        </section>

        {/* Recent emergencies */}
        <section className="ems-card">
          <SectionHeading
            title="Recent emergencies"
            subtitle={`${filteredEmergencies.length} matching records from the latest results.`}
            action={
              <a
                href="/admin/emergencies"
                className="text-xs font-semibold text-emergency-red hover:underline"
              >
                View all →
              </a>
            }
          />

          <div className="mb-4 flex flex-col gap-2 sm:flex-row">
            <SearchInput
              value={emergencySearch}
              onChange={setEmergencySearch}
              placeholder="Search patient, county, type or ID..."
            />

            <div className="relative sm:w-44">
              <FiFilter
                size={13}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted"
              />
              <select
                value={emergencySeverityFilter}
                onChange={(event) =>
                  setEmergencySeverityFilter(event.target.value)
                }
                className="w-full appearance-none rounded-xl border border-ems-border bg-ems-dark py-2.5 pl-9 pr-3 text-xs text-ems-white outline-none focus:border-emergency-red/50"
              >
                <option value="all">All severity</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="moderate">Moderate</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-sm">
              <thead>
                <tr className="border-b border-ems-border text-left text-[10px] uppercase tracking-wider text-ems-muted">
                  <th className="pb-3 pr-4">Emergency ID</th>
                  <th className="pb-3 pr-4">Patient</th>
                  <th className="pb-3 pr-4">Type</th>
                  <th className="pb-3 pr-4">County</th>
                  <th className="pb-3 pr-4">Severity</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3">Reported</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-ems-border">
                {filteredEmergencies.map((emergency) => {
                  const id = getEmergencyId(emergency);

                  return (
                    <tr
                      key={id}
                      className="transition-colors hover:bg-ems-dark/70"
                    >
                      <td className="py-3 pr-4 font-mono text-xs text-ems-muted">
                        {id ? id.slice(-8) : "—"}
                      </td>

                      <td className="py-3 pr-4">
                        <p className="font-medium text-ems-white">
                          {getPatientName(emergency)}
                        </p>
                        {emergency?.patient?.phone && (
                          <p className="mt-0.5 text-[10px] text-ems-muted">
                            {emergency.patient.phone}
                          </p>
                        )}
                      </td>

                      <td className="py-3 pr-4 capitalize text-ems-muted">
                        {formatLabel(emergency?.type)}
                      </td>

                      <td className="py-3 pr-4">
                        <span className="inline-flex items-center gap-1.5 text-xs text-ems-muted">
                          <FiMapPin size={11} />
                          {emergency?.patientLocation?.county ||
                            emergency?.county ||
                            "—"}
                        </span>
                      </td>

                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${getSeverityClass(
                            emergency?.severity
                          )}`}
                        >
                          {formatLabel(emergency?.severity)}
                        </span>
                      </td>

                      <td className="py-3 pr-4">
                        <StatusBadge status={emergency?.status} />
                      </td>

                      <td className="py-3 text-xs text-ems-muted">
                        {emergency?.createdAt
                          ? timeAgo(emergency.createdAt)
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {filteredEmergencies.length === 0 && (
              <EmptyState
                message="No matching emergencies"
                description="Try adjusting your search or severity filter."
              />
            )}
          </div>
        </section>

        {/* Recent donations */}
        <section className="ems-card">
          <SectionHeading
            title="Recent payments"
            subtitle={`${filteredDonations.length} matching payment records from the latest results.`}
            action={
              <a
                href="/admin/donations"
                className="text-xs font-semibold text-emergency-red hover:underline"
              >
                View all →
              </a>
            }
          />

          <div className="mb-4 flex flex-col gap-2 sm:flex-row">
            <SearchInput
              value={donationSearch}
              onChange={setDonationSearch}
              placeholder="Search donor, phone, method or reference..."
            />

            <div className="relative sm:w-44">
              <FiFilter
                size={13}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ems-muted"
              />
              <select
                value={donationStatusFilter}
                onChange={(event) =>
                  setDonationStatusFilter(event.target.value)
                }
                className="w-full appearance-none rounded-xl border border-ems-border bg-ems-dark py-2.5 pl-9 pr-3 text-xs text-ems-white outline-none focus:border-emergency-red/50"
              >
                <option value="all">All statuses</option>
                <option value="completed">Completed</option>
                <option value="processing">Processing</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-sm">
              <thead>
                <tr className="border-b border-ems-border text-left text-[10px] uppercase tracking-wider text-ems-muted">
                  <th className="pb-3 pr-4">Donor</th>
                  <th className="pb-3 pr-4">Amount</th>
                  <th className="pb-3 pr-4">Method</th>
                  <th className="pb-3 pr-4">Reference</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3">Date</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-ems-border">
                {filteredDonations.map((donation, index) => {
                  const id = getDonationId(donation);

                  return (
                    <tr
                      key={id || `donation-${index}`}
                      className="transition-colors hover:bg-ems-dark/70"
                    >
                      <td className="py-3 pr-4">
                        <p className="font-medium text-ems-white">
                          {donation?.donorName || "Anonymous"}
                        </p>
                        {donation?.phone && (
                          <p className="mt-0.5 text-[10px] text-ems-muted">
                            {donation.phone}
                          </p>
                        )}
                      </td>

                      <td className="py-3 pr-4 font-semibold text-ems-white">
                        {formatCurrency(donation?.amount)}
                      </td>

                      <td className="py-3 pr-4">
                        <span className="inline-flex items-center gap-1.5 text-xs capitalize text-ems-muted">
                          <FiCreditCard size={12} />
                          {formatLabel(donation?.paymentMethod)}
                        </span>
                      </td>

                      <td className="py-3 pr-4 font-mono text-[10px] text-ems-muted">
                        {getDonationReference(donation)}
                      </td>

                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${getDonationStatusClass(
                            donation?.status
                          )}`}
                        >
                          {formatLabel(donation?.status)}
                        </span>
                      </td>

                      <td className="py-3 text-xs text-ems-muted">
                        {donation?.createdAt
                          ? timeAgo(donation.createdAt)
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {filteredDonations.length === 0 && (
              <EmptyState
                message="No matching payments"
                description="Try adjusting your search or payment status filter."
              />
            )}
          </div>
        </section>

        {/* Footer update information */}
        <div className="flex flex-col justify-between gap-2 border-t border-ems-border pt-4 text-[10px] text-ems-muted sm:flex-row sm:items-center">
          <span>
            Command Center · Emergency and donation monitoring
          </span>
          <span className="inline-flex items-center gap-1.5">
            <FiCalendar size={11} />
            {lastUpdated
              ? `Last refreshed ${lastUpdated.toLocaleTimeString()}`
              : "Waiting for dashboard data"}
          </span>
        </div>
      </div>
    </AdminLayout>
  );
}