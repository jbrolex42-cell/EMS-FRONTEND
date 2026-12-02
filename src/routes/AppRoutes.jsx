import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';

import ProtectedRoute from '../components/ProtectedRoute';

const Home = lazy(() => import('../pages/Home'));
const Donate = lazy(() => import('../pages/Donate'));
const Login = lazy(() => import('../pages/Login'));
const Register = lazy(() => import('../pages/Register'));
const ForgotPassword = lazy(() => import('../pages/ForgotPassword'));
const ResetPassword = lazy(() => import('../pages/ResetPassword'));
const VerifyEmail = lazy(() => import('../pages/VerifyEmail'));
const Membership = lazy(() => import('../pages/Membership'));
const Hospitals = lazy(() => import('../pages/Hospitals'));
const EMSUpdates = lazy(() => import('../pages/EMSUpdates'));
const PrivacyPolicy = lazy(() => import('../pages/PrivacyPolicy'));
const TermsOfService = lazy(() => import('../pages/TermsOfService'));
const KMPDCCompliance = lazy(() => import('../pages/KMPDCCompliance'));
const SHAIntegration = lazy(() => import('../pages/SHAIntegration'));
const NotFound = lazy(() => import('../pages/NotFound'));

// User pages
const Dashboard = lazy(() => import('../pages/Dashboard'));
const EmergencyRequest = lazy(() => import('../pages/EmergencyRequest'));
const Tracking = lazy(() => import('../pages/Tracking'));
const Settings = lazy(() => import('../pages/Settings'));

// EMT pages
const EMTDashboard = lazy(() => import('../pages/EMTDashboard'));
const EMTDispatch = lazy(() => import('../pages/emt/EMTDispatch'));

// Admin pages
const AdminDashboard = lazy(() => import('../pages/AdminDashboard'));
const AdminEmergencies = lazy(() => import('../pages/admin/AdminEmergencies'));
const AdminUsers = lazy(() => import('../pages/admin/AdminUsers'));
const AdminFleet = lazy(() => import('../pages/admin/AdminFleet'));
const AdminHospitals = lazy(() => import('../pages/admin/AdminHospitals'));
const AdminMemberships = lazy(() => import('../pages/admin/AdminMemberships'));
const AdminManagement = lazy(() => import('../pages/admin/AdminManagement'));
const AdminUpdates = lazy(() => import('../pages/admin/AdminUpdates'));

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 bg-slate-50">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-red-600" />

      <p className="text-sm font-medium text-slate-500">
        Loading page...
      </p>
    </div>
  );
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>

        {/* PUBLIC ROUTES */}

        <Route path="/" element={<Home />} />
        <Route path="/donate" element={<Donate />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/verify-email/:token" element={<VerifyEmail />} />
        <Route path="/membership" element={<Membership />} />
        <Route path="/hospitals" element={<Hospitals />} />
        <Route path="/updates" element={<EMSUpdates />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms-of-service" element={<TermsOfService />} />
        <Route path="/kmpdc-compliance" element={<KMPDCCompliance />} />
        <Route path="/sha-integration" element={<SHAIntegration />} />

        {/* PROTECTED USER ROUTES */}

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/emergency"
          element={
            <ProtectedRoute>
              <EmergencyRequest />
            </ProtectedRoute>
          }
        />

        <Route
          path="/tracking"
          element={
            <ProtectedRoute>
              <Tracking />
            </ProtectedRoute>
          }
        />

        <Route
          path="/tracking/:id"
          element={
            <ProtectedRoute>
              <Tracking />
            </ProtectedRoute>
          }
        />

        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          }
        />

        {/* EMT ROUTES */}

        <Route
          path="/emt"
          element={
            <ProtectedRoute roles={['emt']}>
              <EMTDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/emt/dispatch"
          element={
            <ProtectedRoute roles={['emt']}>
              <EMTDispatch />
            </ProtectedRoute>
          }
        />

        {/* ADMIN ROUTES */}

        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['admin', 'superadmin']}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/emergencies"
          element={
            <ProtectedRoute roles={['admin', 'superadmin']}>
              <AdminEmergencies />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/users"
          element={
            <ProtectedRoute roles={['admin', 'superadmin']}>
              <AdminUsers />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/fleet"
          element={
            <ProtectedRoute roles={['admin', 'superadmin']}>
              <AdminFleet />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/hospitals"
          element={
            <ProtectedRoute roles={['admin', 'superadmin']}>
              <AdminHospitals />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/memberships"
          element={
            <ProtectedRoute roles={['admin', 'superadmin']}>
              <AdminMemberships />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/manage-admins"
          element={
            <ProtectedRoute roles={['superadmin']}>
              <AdminManagement />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/updates"
          element={
            <ProtectedRoute roles={['admin', 'superadmin']}>
              <AdminUpdates />
            </ProtectedRoute>
          }
        />

        {/* 404 ROUTE */}

        <Route path="*" element={<NotFound />} />

      </Routes>
    </Suspense>
  );
}