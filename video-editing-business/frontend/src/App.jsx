import { Suspense } from 'react'
import lazyPage from './lazyPage'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import VersionWatcher from './components/VersionWatcher.jsx'
import { Routes, Route, Navigate } from 'react-router-dom'
import PublicLayout from './layouts/PublicLayout.jsx'
import { SiteProvider } from './context/SiteContext.jsx'
import ProtectedRoute from './admin/ProtectedRoute.jsx'
import { PageLoader } from './components/ui/Spinner.jsx'
import Home from './pages/Home.jsx'

const ServiceDetail = lazyPage(() => import('./pages/ServiceDetail.jsx'))
const PrivacyPolicy = lazyPage(() => import('./pages/PrivacyPolicy.jsx'))
const Terms = lazyPage(() => import('./pages/Terms.jsx'))
const TrackRequest = lazyPage(() => import('./pages/TrackRequest.jsx'))
const NotFound = lazyPage(() => import('./pages/NotFound.jsx'))

const AdminLayout = lazyPage(() => import('./layouts/AdminLayout.jsx'))
const Login = lazyPage(() => import('./admin/pages/Login.jsx'))
const ForgotPassword = lazyPage(() => import('./admin/pages/ForgotPassword.jsx'))
const ResetPassword = lazyPage(() => import('./admin/pages/ResetPassword.jsx'))
const Dashboard = lazyPage(() => import('./admin/pages/Dashboard.jsx'))
const WebsiteSettings = lazyPage(() => import('./admin/pages/Settings.jsx'))
const HomepageContent = lazyPage(() => import('./admin/pages/HomepageContent.jsx'))
const ContactSettings = lazyPage(() => import('./admin/pages/ContactSettings.jsx'))
const Profile = lazyPage(() => import('./admin/pages/Profile.jsx'))
const AdminServices = lazyPage(() => import('./admin/pages/Services.jsx'))
const AdminPricing = lazyPage(() => import('./admin/pages/Pricing.jsx'))
const AdminPortfolio = lazyPage(() => import('./admin/pages/Portfolio.jsx'))
const AdminEnquiries = lazyPage(() => import('./admin/pages/Enquiries.jsx'))
const AdminOrders = lazyPage(() => import('./admin/pages/Orders.jsx'))
const AdminTestimonials = lazyPage(() => import('./admin/pages/Testimonials.jsx'))

export default function App() {
  return (
    <ErrorBoundary>
    <VersionWatcher />
    <Suspense fallback={<PageLoader />}>
      <Routes>
          <Route element={<SiteProvider><PublicLayout /></SiteProvider>}>
            <Route path="/" element={<Home />} />
            <Route path="/services/:slug" element={<ServiceDetail />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/track" element={<TrackRequest />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route path="/admin/login" element={<Login />} />
          <Route path="/admin/forgot-password" element={<ForgotPassword />} />
          <Route path="/admin/reset-password" element={<ResetPassword />} />
          <Route path="/admin" element={<ProtectedRoute><AdminLayout /></ProtectedRoute>}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="settings" element={<WebsiteSettings />} />
            <Route path="homepage" element={<HomepageContent />} />
            <Route path="contact" element={<ContactSettings />} />
            <Route path="profile" element={<Profile />} />
            <Route path="services" element={<AdminServices />} />
            <Route path="pricing" element={<AdminPricing />} />
            <Route path="portfolio" element={<AdminPortfolio />} />
            <Route path="enquiries" element={<AdminEnquiries />} />
            <Route path="orders" element={<AdminOrders />} />
            <Route path="testimonials" element={<AdminTestimonials />} />
          </Route>
      </Routes>
    </Suspense>
    </ErrorBoundary>
  )
}
