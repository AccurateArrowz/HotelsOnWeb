import { Routes, Route, useLocation } from 'react-router-dom';
import { Navbar, Footer, Loading } from '@shared/components';
import { RequireAuth, RequireRole } from '@features/auth';
import { Suspense, lazy, useEffect } from 'react';
import OwnerDashboard from '@features/owner/pages/OwnerDashboard';
import { RoomSelectionsProvider } from '@/features/hotels/context/RoomSelectionsContext';

/**
 * ScrollToTop - Resets window scroll position on route navigation.
 * Prevents users landing at the bottom of new pages when switching routes.
 */
function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
}

const Home = lazy(() => import('@app/pages/Home'));
const HotelsPage = lazy(() => import('@features/hotels/pages/HotelsPage'));
const HotelDetails = lazy(() => import('@features/hotels/pages/HotelDetails'));
const ListYourProperty = lazy(() => import('@features/owner/pages/ListYourProperty'));
const Unauthorized = lazy(() => import('@app/pages/Unauthorized'));
const MyHotel = lazy(() => import('@features/owner/pages/MyHotelPage'));
const AcceptInvite = lazy(() => import('@features/owner/pages/AcceptInvitePage'));
const HotelRequestsPage = lazy(() => import('@/features/admin/pages/HotelRequestsPage'));
const ProfilePage = lazy(() => import('@features/auth/pages/ProfilePage'));
const VerifyEmailPage = lazy(() => import('@features/auth/pages/VerifyEmailPage'));
const MyBookings = lazy(() => import('@features/bookings/pages/MyBookings'));

function App() {
  const location = useLocation();
  
  const hideFooter = location.pathname === '/my-hotel' || location.pathname === '/list-property';

  return (
    <>
      <ScrollToTop />
      <Navbar />
      <main className="main-content">
        <Suspense fallback={<Loading size="large" fullScreen />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/hotels/:query" element={<HotelsPage />} />
            <Route path="/hotels/id/:id" element={
              <RoomSelectionsProvider>

              <HotelDetails />
              </RoomSelectionsProvider>
              } />

            <Route path="/booking/:id" element={
              <RequireRole allowedRoles={['user']}>
                <div>Booking component placeholder</div>
              </RequireRole>
            } />
            <Route path="/list-property" element={
                <ListYourProperty />
            } />
            <Route path="/my-hotel" element={
              <RequireRole allowedRoles={['user']}>
                <MyHotel />
              </RequireRole>
            } />
           
            <Route path="/admin/hotel-requests" element={
              <RequireRole allowedRoles={['admin']}>
                <HotelRequestsPage />
              </RequireRole>
            } />
            <Route path="/profile" element={
              <RequireAuth>
                <ProfilePage />
              </RequireAuth>
            } />
            <Route path="/my-bookings" element={
              <RequireAuth>
                <MyBookings />
              </RequireAuth>
            } />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/accept-invite" element={<AcceptInvite />} />
            <Route path="/unauthorized" element={<Unauthorized />} />
            <Route path="*" element={<div>Page not found</div>} />
          </Routes>
        </Suspense>
      </main>
      {!hideFooter && <Footer />}
    </>
  );
}

export default App;
