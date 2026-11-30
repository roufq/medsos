import { Suspense, lazy } from 'react';
import PlatformGate from '../components/common/PlatformGate';
import TrafficTracker from '../components/common/TrafficTracker';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import PageLoader from '../components/common/PageLoader';
import { usePlatform } from '../context/PlatformContext';
const LoginPage = lazy(() => import('../pages/LoginPage'));
const RegisterPage = lazy(() => import('../pages/RegisterPage'));
const HomePage = lazy(() => import('../pages/HomePage'));
const NotificationsPage = lazy(() => import('../pages/NotificationsPage'));

const ProfilePage = lazy(() => import('../pages/ProfilePage'));
const AdminDashboardPage = lazy(() => import('../pages/admin/AdminWorkspacePage'));
const FeaturePage = lazy(() => import('../pages/FeaturePage'));
const ForgotPasswordPage = lazy(() => import('../pages/ForgotPasswordPage'));
const ThanksPage = lazy(() => import('../pages/ThanksPage'));
const SettingsPage = lazy(() => import('../pages/SettingsPage'));
const PricingPage = lazy(() => import('../pages/PricingPage'));
const PostPage = lazy(() => import('../pages/PostPage'));
const VideoPage = lazy(() => import('../pages/VideoPage'));
const SearchPage = lazy(() => import('../pages/SearchPage'));
const ExplorePage = lazy(() => import('../pages/ExplorePage'));
const ShopPage = lazy(() => import('../pages/ShopPage'));
const SavedPage = lazy(() => import('../pages/SavedPage'));
const AboutPage = lazy(() => import('../pages/PublicInfoPages').then((m) => ({ default: m.AboutPage })));
const TermsPage = lazy(() => import('../pages/PublicInfoPages').then((m) => ({ default: m.TermsPage })));
const AdvertisePage = lazy(() => import('../pages/PublicInfoPages').then((m) => ({ default: m.AdvertisePage })));
const SitemapDirectoryPage = lazy(() => import('../pages/PublicInfoPages').then((m) => ({ default: m.SitemapDirectoryPage })));
const PrivacyPage = lazy(() => import('../pages/PublicInfoPages').then((m) => ({ default: m.PrivacyPage })));
const InvestorRelationsPage = lazy(() => import('../pages/PublicInfoPages').then((m) => ({ default: m.InvestorRelationsPage })));

const IndexPage = () => {
  const { isAuthenticated, loading } = useAuth();const {settings}=usePlatform();
  return loading ? <PageLoader /> : isAuthenticated && settings?.default_feed==='explore' ? <ExplorePage/> : <HomePage/>;
};
const VideoRoute = () => {
  const { loading } = useAuth();
  return loading ? <PageLoader /> : <VideoPage />;
};
const PricingRoute = () => {
  const { uploadLimitsEnabled } = usePlatform();
  return uploadLimitsEnabled ? <PrivateRoute><PricingPage /></PrivateRoute> : <Navigate to="/" replace />;
};

const PrivateRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return <PageLoader />;
  }
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

const AdminRoute = ({ children, allowModerator=false }) => {
  const { user, isAuthenticated, loading } = useAuth();
  if (loading) {
    return <PageLoader />;
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role!=='admin'&&!(allowModerator&&user?.role==='moderator')) return <Navigate to="/" replace />;

  return children;
};

const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return <PageLoader />;
  }
  return !isAuthenticated ? children : <Navigate to="/" replace />;
};

const AppRouter = () => {
  return (
    <BrowserRouter><TrafficTracker/><PlatformGate>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicRoute>
                <LoginPage />
              </PublicRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicRoute>
                <RegisterPage />
              </PublicRoute>
            }
          />
          <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />
          <Route path="/thanks" element={<PublicRoute><ThanksPage /></PublicRoute>} />
          <Route
            path="/"
            element={
              <IndexPage />
            }
          />
          <Route
            path="/profile/:id"
            element={
              <ProfilePage />
            }
          />
          <Route path="/u/:username" element={<ProfilePage />} />
          <Route path="/settings" element={<PrivateRoute><SettingsPage /></PrivateRoute>} />
          <Route path="/pricing" element={<PricingRoute />} />
          <Route path="/post/:id" element={<PostPage />} />
          <Route path="/posts/:id" element={<PostPage />} />
          <Route path="/shorts" element={<Navigate to="/videos" replace />} />
          <Route path="/videos" element={<VideoPage />} />
          <Route path="/videos/:token" element={<VideoRoute />} />
          <Route path="/search" element={<PrivateRoute><SearchPage /></PrivateRoute>} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/about-us" element={<Navigate to="/about" replace />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/terms-and-conditions" element={<Navigate to="/terms" replace />} />
          <Route path="/syarat-dan-ketentuan" element={<Navigate to="/terms" replace />} />
          <Route path="/advertise" element={<AdvertisePage />} />
          <Route path="/sitemaps" element={<SitemapDirectoryPage />} />
          <Route path="/sitemap-directory" element={<Navigate to="/sitemaps" replace />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />
          <Route path="/kebijakan-privasi" element={<Navigate to="/privacy" replace />} />
          <Route path="/investor-relations" element={<InvestorRelationsPage />} />
          <Route path="/investors" element={<Navigate to="/investor-relations" replace />} />
          <Route path="/saved" element={<PrivateRoute><SavedPage /></PrivateRoute>} />
          <Route path="/network" element={<PrivateRoute><FeaturePage page="network" /></PrivateRoute>} />
          <Route path="/jobs" element={<Navigate to="/" replace />} />
          <Route path="/messages" element={<PrivateRoute><FeaturePage page="messages" /></PrivateRoute>} />
          <Route path="/analytics" element={<AdminRoute><FeaturePage page="analytics" /></AdminRoute>} />

          {/* Admin Routes */}
          <Route
            path="/admin/*"
            element={
              <AdminRoute allowModerator>
                <Routes>
                  <Route path="dashboard" element={<AdminDashboardPage />} />
                  <Route path="users" element={<AdminDashboardPage />} />
                  <Route path="*" element={<AdminDashboardPage />} />
                </Routes>
              </AdminRoute>
            }
          />

          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/notifications" element={<PrivateRoute><NotificationsPage /></PrivateRoute>} />
          <Route path="/:username" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </PlatformGate></BrowserRouter>
  );
};

export default AppRouter;
