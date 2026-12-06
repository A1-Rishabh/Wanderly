import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/index.js';
import { Skeleton } from '../components/ui/Feedback.jsx';
import Home from '../pages/public/Home.jsx';
import Destinations from '../pages/public/Destinations.jsx';
import DestinationDetail from '../pages/public/DestinationDetail.jsx';
import Packages from '../pages/public/Packages.jsx';
import PackageDetail from '../pages/public/PackageDetail.jsx';
import { About, Contact, FAQ, Terms } from '../pages/public/InfoPages.jsx';
import NotFound from '../pages/public/NotFound.jsx';
import Login from '../pages/auth/Login.jsx';
import Register from '../pages/auth/Register.jsx';
import Profile from '../pages/shared/Profile.jsx';
import Notifications from '../pages/shared/Notifications.jsx';
import TravellerDashboard from '../pages/traveller/Dashboard.jsx';
import SavedDestinations from '../pages/traveller/SavedDestinations.jsx';
import TripPlanner from '../pages/traveller/TripPlanner.jsx';
import Checkout from '../pages/traveller/Checkout.jsx';
import MyBookings from '../pages/traveller/MyBookings.jsx';
import ProviderDashboard from '../pages/provider/Dashboard.jsx';
import MyPackages from '../pages/provider/MyPackages.jsx';
import BookingRequests from '../pages/provider/BookingRequests.jsx';
import AdminDashboard from '../pages/admin/Dashboard.jsx';
import ManageUsers from '../pages/admin/ManageUsers.jsx';
import ManageDestinations from '../pages/admin/ManageDestinations.jsx';
import ManagePackages from '../pages/admin/ManagePackages.jsx';
import ManageBookings from '../pages/admin/ManageBookings.jsx';
import ManageReviews from '../pages/admin/ManageReviews.jsx';
import Reports from '../pages/admin/Reports.jsx';

const ROLE_HOME = {
  traveller: '/traveller/dashboard',
  provider: '/provider/dashboard',
  admin: '/admin/dashboard',
};

const Guarded = ({ roles, children }) => {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 p-8">
        <Skeleton className="h-10 w-1/3" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }
  if (!isAuthenticated || !user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={ROLE_HOME[user.role] || '/'} replace />;
  return children;
};

const AppRoutes = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/destinations" element={<Destinations />} />
      <Route path="/destinations/:idOrSlug" element={<DestinationDetail />} />
      <Route path="/packages" element={<Packages />} />
      <Route path="/packages/:id" element={<PackageDetail />} />
      <Route path="/about" element={<About />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/faq" element={<FAQ />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route path="/profile" element={<Guarded><Profile /></Guarded>} />
      <Route path="/notifications" element={<Guarded><Notifications /></Guarded>} />

      <Route path="/traveller/dashboard" element={<Guarded roles={['traveller']}><TravellerDashboard /></Guarded>} />
      <Route path="/traveller/saved" element={<Guarded roles={['traveller']}><SavedDestinations /></Guarded>} />
      <Route path="/traveller/trips" element={<Guarded roles={['traveller']}><TripPlanner /></Guarded>} />
      <Route path="/traveller/checkout" element={<Guarded roles={['traveller']}><Checkout /></Guarded>} />
      <Route path="/traveller/bookings" element={<Guarded roles={['traveller']}><MyBookings /></Guarded>} />

      <Route path="/provider/dashboard" element={<Guarded roles={['provider']}><ProviderDashboard /></Guarded>} />
      <Route path="/provider/packages" element={<Guarded roles={['provider']}><MyPackages /></Guarded>} />
      <Route path="/provider/bookings" element={<Guarded roles={['provider']}><BookingRequests /></Guarded>} />

      <Route path="/admin/dashboard" element={<Guarded roles={['admin']}><AdminDashboard /></Guarded>} />
      <Route path="/admin/users" element={<Guarded roles={['admin']}><ManageUsers /></Guarded>} />
      <Route path="/admin/destinations" element={<Guarded roles={['admin']}><ManageDestinations /></Guarded>} />
      <Route path="/admin/packages" element={<Guarded roles={['admin']}><ManagePackages /></Guarded>} />
      <Route path="/admin/bookings" element={<Guarded roles={['admin']}><ManageBookings /></Guarded>} />
      <Route path="/admin/reviews" element={<Guarded roles={['admin']}><ManageReviews /></Guarded>} />
      <Route path="/admin/reports" element={<Guarded roles={['admin']}><Reports /></Guarded>} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  </BrowserRouter>
);

export default AppRoutes;
