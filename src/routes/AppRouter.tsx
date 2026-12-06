import React, { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { LoadingSkeleton } from '../components/common/LoadingSkeleton';
import { AuthLayout } from '../layouts/AuthLayout';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import { HomePage } from '../pages/public/HomePage';
import { ProtectedRoute } from './ProtectedRoute';

// Public & Auth lazy chunks
const AboutPage = lazy(() =>
  import('../pages/public/AboutPage').then((m) => ({ default: m.AboutPage }))
);
const AiToolsPage = lazy(() =>
  import('../pages/public/AiToolsPage').then((m) => ({ default: m.AiToolsPage }))
);
const AwarenessPage = lazy(() =>
  import('../pages/public/AwarenessPage').then((m) => ({ default: m.AwarenessPage }))
);
const BulkDisposalPage = lazy(() =>
  import('../pages/public/BulkDisposalPage').then((m) => ({ default: m.BulkDisposalPage }))
);
const ContactPage = lazy(() =>
  import('../pages/public/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const FaqPage = lazy(() =>
  import('../pages/public/FaqPage').then((m) => ({ default: m.FaqPage }))
);
const HowItWorksPage = lazy(() =>
  import('../pages/public/HowItWorksPage').then((m) => ({ default: m.HowItWorksPage }))
);
const ListingDetailPage = lazy(() =>
  import('../pages/public/ListingDetailPage').then((m) => ({ default: m.ListingDetailPage }))
);
const MarketplacePage = lazy(() =>
  import('../pages/public/MarketplacePage').then((m) => ({ default: m.MarketplacePage }))
);
const NotFoundPage = lazy(() =>
  import('../pages/public/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
const PrivacyPage = lazy(() =>
  import('../pages/public/PrivacyPage').then((m) => ({ default: m.PrivacyPage }))
);
const RecyclerDetailPage = lazy(() =>
  import('../pages/public/RecyclerDetailPage').then((m) => ({ default: m.RecyclerDetailPage }))
);
const RecyclersPage = lazy(() =>
  import('../pages/public/RecyclersPage').then((m) => ({ default: m.RecyclersPage }))
);
const TermsPage = lazy(() =>
  import('../pages/public/TermsPage').then((m) => ({ default: m.TermsPage }))
);

const LoginPage = lazy(() =>
  import('../pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('../pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('../pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const VerifyOtpPage = lazy(() =>
  import('../pages/auth/VerifyOtpPage').then((m) => ({ default: m.VerifyOtpPage }))
);

// User Portal lazy chunks
const UserDashboardPage = lazy(() =>
  import('../pages/user/UserDashboardPage').then((m) => ({ default: m.UserDashboardPage }))
);
const UserListingsPage = lazy(() =>
  import('../pages/user/UserListingsPage').then((m) => ({ default: m.UserListingsPage }))
);
const CreateListingPage = lazy(() =>
  import('../pages/user/CreateListingPage').then((m) => ({ default: m.CreateListingPage }))
);
const UserOffersPage = lazy(() =>
  import('../pages/user/UserOffersPage').then((m) => ({ default: m.UserOffersPage }))
);
const UserOrdersPage = lazy(() =>
  import('../pages/user/UserOrdersPage').then((m) => ({ default: m.UserOrdersPage }))
);
const UserOrderDetailPage = lazy(() =>
  import('../pages/user/UserOrderDetailPage').then((m) => ({ default: m.UserOrderDetailPage }))
);
const UserPickupsPage = lazy(() =>
  import('../pages/user/UserPickupsPage').then((m) => ({ default: m.UserPickupsPage }))
);
const UserRecyclersPage = lazy(() =>
  import('../pages/user/UserRecyclersPage').then((m) => ({ default: m.UserRecyclersPage }))
);
const UserRewardsPage = lazy(() =>
  import('../pages/user/UserRewardsPage').then((m) => ({ default: m.UserRewardsPage }))
);
const UserImpactPage = lazy(() =>
  import('../pages/user/UserImpactPage').then((m) => ({ default: m.UserImpactPage }))
);
const UserCertificatesPage = lazy(() =>
  import('../pages/user/UserCertificatesPage').then((m) => ({ default: m.UserCertificatesPage }))
);
const UserSettingsAndProfilePage = lazy(() =>
  import('../pages/user/UserSettingsAndProfilePage').then((m) => ({
    default: m.UserSettingsAndProfilePage,
  }))
);
const UserSupportPage = lazy(() =>
  import('../pages/user/UserSupportPage').then((m) => ({ default: m.UserSupportPage }))
);

// Recycler Portal lazy chunks
const RecyclerDashboardPage = lazy(() =>
  import('../pages/recycler/RecyclerDashboardPage').then((m) => ({
    default: m.RecyclerDashboardPage,
  }))
);
const RecyclerListingsPage = lazy(() =>
  import('../pages/recycler/RecyclerListingsPage').then((m) => ({
    default: m.RecyclerListingsPage,
  }))
);
const RecyclerOffersPage = lazy(() =>
  import('../pages/recycler/RecyclerOffersPage').then((m) => ({ default: m.RecyclerOffersPage }))
);
const RecyclerOrdersPage = lazy(() =>
  import('../pages/recycler/RecyclerOrdersPage').then((m) => ({ default: m.RecyclerOrdersPage }))
);
const RecyclerPickupsPage = lazy(() =>
  import('../pages/recycler/RecyclerPickupsPage').then((m) => ({ default: m.RecyclerPickupsPage }))
);
const RecyclerProcessingPage = lazy(() =>
  import('../pages/recycler/RecyclerProcessingPage').then((m) => ({
    default: m.RecyclerProcessingPage,
  }))
);
const RecyclerCertificatesPage = lazy(() =>
  import('../pages/recycler/RecyclerCertificatesPage').then((m) => ({
    default: m.RecyclerCertificatesPage,
  }))
);
const RecyclerAnalyticsPage = lazy(() =>
  import('../pages/recycler/RecyclerAnalyticsPage').then((m) => ({
    default: m.RecyclerAnalyticsPage,
  }))
);
const RecyclerProfilePage = lazy(() =>
  import('../pages/recycler/RecyclerProfileAndVerificationPages').then((m) => ({
    default: m.RecyclerProfilePage,
  }))
);
const RecyclerVerificationPage = lazy(() =>
  import('../pages/recycler/RecyclerProfileAndVerificationPages').then((m) => ({
    default: m.RecyclerVerificationPage,
  }))
);
const RecyclerSettingsPage = lazy(() =>
  import('../pages/recycler/RecyclerProfileAndVerificationPages').then((m) => ({
    default: m.RecyclerSettingsPage,
  }))
);

// Collector Portal lazy chunks
const CollectorDashboardPage = lazy(() =>
  import('../pages/collector/CollectorDashboardPage').then((m) => ({
    default: m.CollectorDashboardPage,
  }))
);
const CollectorAssignmentsPage = lazy(() =>
  import('../pages/collector/CollectorAssignmentsPage').then((m) => ({
    default: m.CollectorAssignmentsPage,
  }))
);
const CollectorSchedulePage = lazy(() =>
  import('../pages/collector/CollectorSchedulePage').then((m) => ({
    default: m.CollectorSchedulePage,
  }))
);
const CollectorRoutesPage = lazy(() =>
  import('../pages/collector/CollectorRoutesPage').then((m) => ({ default: m.CollectorRoutesPage }))
);
const CollectorHistoryPage = lazy(() =>
  import('../pages/collector/CollectorHistoryAndEarningsPages').then((m) => ({
    default: m.CollectorHistoryPage,
  }))
);
const CollectorEarningsPage = lazy(() =>
  import('../pages/collector/CollectorHistoryAndEarningsPages').then((m) => ({
    default: m.CollectorEarningsPage,
  }))
);
const CollectorNotificationsPage = lazy(() =>
  import('../pages/collector/CollectorHistoryAndEarningsPages').then((m) => ({
    default: m.CollectorNotificationsPage,
  }))
);
const CollectorProfilePage = lazy(() =>
  import('../pages/collector/CollectorProfileAndSettingsPages').then((m) => ({
    default: m.CollectorProfilePage,
  }))
);
const CollectorSettingsPage = lazy(() =>
  import('../pages/collector/CollectorProfileAndSettingsPages').then((m) => ({
    default: m.CollectorSettingsPage,
  }))
);

// Admin Portal lazy chunks
const AdminDashboardPage = lazy(() =>
  import('../pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminUsersPage = lazy(() =>
  import('../pages/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage }))
);
const AdminRecyclersPage = lazy(() =>
  import('../pages/admin/AdminRecyclersAndVerificationPages').then((m) => ({
    default: m.AdminRecyclersPage,
  }))
);
const AdminVerificationPage = lazy(() =>
  import('../pages/admin/AdminRecyclersAndVerificationPages').then((m) => ({
    default: m.AdminVerificationPage,
  }))
);
const AdminCollectorsPage = lazy(() =>
  import('../pages/admin/AdminCollectorsAndListingsPages').then((m) => ({
    default: m.AdminCollectorsPage,
  }))
);
const AdminListingsPage = lazy(() =>
  import('../pages/admin/AdminCollectorsAndListingsPages').then((m) => ({
    default: m.AdminListingsPage,
  }))
);
const AdminOffersPage = lazy(() =>
  import('../pages/admin/AdminOffersOrdersPickupsPages').then((m) => ({
    default: m.AdminOffersPage,
  }))
);
const AdminOrdersPage = lazy(() =>
  import('../pages/admin/AdminOffersOrdersPickupsPages').then((m) => ({
    default: m.AdminOrdersPage,
  }))
);
const AdminPickupsPage = lazy(() =>
  import('../pages/admin/AdminOffersOrdersPickupsPages').then((m) => ({
    default: m.AdminPickupsPage,
  }))
);
const AdminProcessingPage = lazy(() =>
  import('../pages/admin/AdminProcessingAndCertsPages').then((m) => ({
    default: m.AdminProcessingPage,
  }))
);
const AdminCertificatesPage = lazy(() =>
  import('../pages/admin/AdminProcessingAndCertsPages').then((m) => ({
    default: m.AdminCertificatesPage,
  }))
);
const AdminRewardsPage = lazy(() =>
  import('../pages/admin/AdminRewardsAndComplaintsPages').then((m) => ({
    default: m.AdminRewardsPage,
  }))
);
const AdminComplaintsPage = lazy(() =>
  import('../pages/admin/AdminRewardsAndComplaintsPages').then((m) => ({
    default: m.AdminComplaintsPage,
  }))
);
const AdminReportsPage = lazy(() =>
  import('../pages/admin/AdminReportsSettingsAuditPages').then((m) => ({
    default: m.AdminReportsPage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import('../pages/admin/AdminReportsSettingsAuditPages').then((m) => ({
    default: m.AdminSettingsPage,
  }))
);
const AdminAuditLogsPage = lazy(() =>
  import('../pages/admin/AdminReportsSettingsAuditPages').then((m) => ({
    default: m.AdminAuditLogsPage,
  }))
);

const RouteLoadingFallback: React.FC = () => (
  <div className="mx-auto max-w-5xl space-y-4 p-6">
    <LoadingSkeleton lines={4} />
    <LoadingSkeleton lines={3} />
  </div>
);

export const AppRouter: React.FC = () => {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <Routes>
        {/* Public Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/marketplace" element={<MarketplacePage />} />
          <Route path="/marketplace/:id" element={<ListingDetailPage />} />
          <Route path="/recyclers" element={<RecyclersPage />} />
          <Route path="/recyclers/:id" element={<RecyclerDetailPage />} />
          <Route path="/awareness" element={<AwarenessPage />} />
          <Route path="/ai-tools" element={<AiToolsPage />} />
          <Route path="/bulk-disposal" element={<BulkDisposalPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
        </Route>

        {/* Auth Routes */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/verify-otp" element={<VerifyOtpPage />} />
        </Route>

        {/* Individual & Business User Portal */}
        <Route element={<ProtectedRoute allowedRoles={['individual', 'business']} />}>
          <Route element={<DashboardLayout title="User Portal" />}>
            <Route path="/user/dashboard" element={<UserDashboardPage />} />
            <Route path="/user/listings" element={<UserListingsPage />} />
            <Route path="/user/listings/create" element={<CreateListingPage />} />
            <Route path="/user/offers" element={<UserOffersPage />} />
            <Route path="/user/orders" element={<UserOrdersPage />} />
            <Route path="/user/orders/:id" element={<UserOrderDetailPage />} />
            <Route path="/user/pickups" element={<UserPickupsPage />} />
            <Route path="/user/recyclers" element={<UserRecyclersPage />} />
            <Route path="/user/rewards" element={<UserRewardsPage />} />
            <Route path="/user/impact" element={<UserImpactPage />} />
            <Route path="/user/certificates" element={<UserCertificatesPage />} />
            <Route path="/user/profile" element={<UserSettingsAndProfilePage />} />
            <Route path="/user/settings" element={<UserSettingsAndProfilePage />} />
            <Route path="/user/support" element={<UserSupportPage />} />
            <Route path="/user/ai-tools" element={<AiToolsPage />} />
            <Route path="/user/bulk-disposal" element={<BulkDisposalPage />} />
          </Route>
        </Route>

        {/* Recycler Portal */}
        <Route element={<ProtectedRoute allowedRoles={['recycler']} />}>
          <Route element={<DashboardLayout title="Recycler Portal" />}>
            <Route path="/recycler/dashboard" element={<RecyclerDashboardPage />} />
            <Route path="/recycler/listings" element={<RecyclerListingsPage />} />
            <Route path="/recycler/offers" element={<RecyclerOffersPage />} />
            <Route path="/recycler/pickups" element={<RecyclerPickupsPage />} />
            <Route path="/recycler/orders" element={<RecyclerOrdersPage />} />
            <Route path="/recycler/processing" element={<RecyclerProcessingPage />} />
            <Route path="/recycler/certificates" element={<RecyclerCertificatesPage />} />
            <Route path="/recycler/analytics" element={<RecyclerAnalyticsPage />} />
            <Route path="/recycler/profile" element={<RecyclerProfilePage />} />
            <Route path="/recycler/verification" element={<RecyclerVerificationPage />} />
            <Route path="/recycler/settings" element={<RecyclerSettingsPage />} />
          </Route>
        </Route>

        {/* Collection Partner Portal */}
        <Route element={<ProtectedRoute allowedRoles={['collector']} />}>
          <Route element={<DashboardLayout title="Collection Partner Portal" />}>
            <Route path="/collector/dashboard" element={<CollectorDashboardPage />} />
            <Route path="/collector/assignments" element={<CollectorAssignmentsPage />} />
            <Route path="/collector/schedule" element={<CollectorSchedulePage />} />
            <Route path="/collector/routes" element={<CollectorRoutesPage />} />
            <Route path="/collector/history" element={<CollectorHistoryPage />} />
            <Route path="/collector/earnings" element={<CollectorEarningsPage />} />
            <Route path="/collector/notifications" element={<CollectorNotificationsPage />} />
            <Route path="/collector/profile" element={<CollectorProfilePage />} />
            <Route path="/collector/settings" element={<CollectorSettingsPage />} />
          </Route>
        </Route>

        {/* Admin Portal */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route element={<DashboardLayout title="Admin Governance" />}>
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/recyclers" element={<AdminRecyclersPage />} />
            <Route path="/admin/verification" element={<AdminVerificationPage />} />
            <Route path="/admin/collectors" element={<AdminCollectorsPage />} />
            <Route path="/admin/listings" element={<AdminListingsPage />} />
            <Route path="/admin/offers" element={<AdminOffersPage />} />
            <Route path="/admin/orders" element={<AdminOrdersPage />} />
            <Route path="/admin/pickups" element={<AdminPickupsPage />} />
            <Route path="/admin/processing" element={<AdminProcessingPage />} />
            <Route path="/admin/certificates" element={<AdminCertificatesPage />} />
            <Route path="/admin/rewards" element={<AdminRewardsPage />} />
            <Route path="/admin/complaints" element={<AdminComplaintsPage />} />
            <Route path="/admin/reports" element={<AdminReportsPage />} />
            <Route path="/admin/settings" element={<AdminSettingsPage />} />
            <Route path="/admin/audit-logs" element={<AdminAuditLogsPage />} />
          </Route>
        </Route>

        {/* Fallback */}
        <Route element={<PublicLayout />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
};
