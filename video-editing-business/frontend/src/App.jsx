import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import PublicLayout from './layouts/PublicLayout.jsx'
import { SiteProvider } from './context/SiteContext.jsx'
import ProtectedRoute from './admin/ProtectedRoute.jsx'
import { PageLoader } from './components/ui/Spinner.jsx'
import Home from './pages/Home.jsx'

const ServiceDetail = lazy(() => import('./pages/ServiceDetail.jsx'))
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy.jsx'))
const Terms = lazy(() => import('./pages/Terms.jsx'))
const TrackRequest = lazy(() => import('./pages/TrackRequest.jsx'))
const NotFound = lazy(() => import('./pages/NotFound.jsx'))

const AdminLayout = lazy(() => import('./layouts/AdminLayout.jsx'))
const Login = lazy(() => import('./admin/pages/Login.jsx'))
const ForgotPassword = lazy(() => import('./admin/pages/ForgotPassword.jsx'))
const ResetPassword = lazy(() => import('./admin/pages/ResetPassword.jsx'))
const Dashboard = lazy(() => import('./admin/pages/Dashboard.jsx'))
const WebsiteSettings = lazy(() => import('./admin/pages/Settings.jsx'))
const HomepageContent = lazy(() => import('./admin/pages/HomepageContent.jsx'))
const ContactSettings = lazy(() => import('./admin/pages/ContactSettings.jsx'))
const Profile = lazy(() => import('./admin/pages/Profile.jsx'))
const AdminServices = lazy(() => import('./admin/pages/Services.jsx'))
const AdminPricing = lazy(() => import('./admin/pages/Pricing.jsx'))
const AdminPortfolio = lazy(() => import('./admin/pages/Portfolio.jsx'))
const AdminEnquiries = lazy(() => import('./admin/pages/Enquiries.jsx'))
const AdminOrders = lazy(() => import('./admin/pages/Orders.jsx'))
const AdminTestimonials = lazy(() => import('./admin/pages/Testimonials.jsx'))

export default function App() {
  const location = useLocation()
  const isAdmin = location.pathname.startsWith('/admin')
  return (
    <Suspense fallback={<PageLoader />}>
      <AnimatePresence mode="wait">
        <Routes location={location} key={isAdmin ? 'admin' : location.pathname}>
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
      </AnimatePresence>
    </Suspense>
  )
}
