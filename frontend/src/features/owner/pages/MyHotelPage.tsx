import { useState, ReactNode } from 'react';
import { Hotel } from '@hotelsonweb/shared';
import { Loading, TryAgainButton } from '@shared/components';
import { getApiErrorMessage } from '@shared/utils/getApiErrorMessage';
import { useGetHotelBookingsQuery, type Booking } from '@features/bookings/api';
import StatusBadge from '@features/owner/components/StatusBadge';
import {
  LayoutDashboard,
  CalendarDays,
  BedDouble,
  Tags,
  BarChart3,
  DollarSign,
  Users,
  Calendar,
  Star,
  AlertTriangle,
  Info,
  Menu,
  Hotel as HotelIcon,
  Settings,
  Plus,
  Filter,
  LucideIcon,
} from 'lucide-react';
import KPICard from '@features/owner/components/KPICard';
import RevenueChart from '@features/owner/components/RevenueChart';
import RoomTypesManagement from '@features/owner/components/RoomTypesManagement';
import RoomManagement from '@features/owner/components/RoomManagement';
import InviteStaff from '@features/owner/components/InviteStaff';
import HotelSwitcher from '@features/owner/components/HotelSwitcher';
import { useActiveHotel } from '@features/owner/useActiveHotel';
import '@features/owner/pages/MyHotelPage.css';

interface RevenueData {
  month: string;
  revenue: number;
  occupancy: number;
}

interface NavItem {
  id: 'overview' | 'bookings' | 'rooms' | 'room-types' | 'staff' | 'analytics';
  icon: LucideIcon;
  label: string;
}

interface ContentComponentProps {
  hotelId?: string | number;
}

const MOCK_REVENUE_DATA: RevenueData[] = [
  { month: "Aug", revenue: 42000, occupancy: 68 },
  { month: "Sep", revenue: 51000, occupancy: 74 },
  { month: "Oct", revenue: 47000, occupancy: 71 },
  { month: "Nov", revenue: 38000, occupancy: 62 },
  { month: "Dec", revenue: 65000, occupancy: 89 },
  { month: "Jan", revenue: 58000, occupancy: 83 },
  { month: "Feb", revenue: 61000, occupancy: 87 },
];

const navItems: NavItem[] = [
  { id: 'overview', icon: LayoutDashboard, label: 'Overview' },
  { id: 'bookings', icon: CalendarDays, label: 'Bookings' },
  { id: 'rooms', icon: BedDouble, label: 'Rooms' },
  { id: 'room-types', icon: Tags, label: 'Room Types' },
  { id: 'staff', icon: Users, label: 'Staff' },
  { id: 'analytics', icon: BarChart3, label: 'Analytics' },
];

const OverviewSection = (): ReactNode => (
  <div className="dashboard-grid">
    <div className="kpi-grid">
      <KPICard
        Icon={DollarSign}
        label="Monthly Revenue"
        value="$61,200"
        trend="5.2%"
        trendUp={true}
        subText="vs $58,100 last month"
      />
      <KPICard
        Icon={BedDouble}
        label="Occupancy Rate"
        value="87%"
        trend="3.1%"
        trendUp={true}
        subText="26 of 30 rooms occupied"
      />
      <KPICard
        Icon={Calendar}
        label="New Bookings"
        value="148"
        trend="2.4%"
        trendUp={true}
        subText="12 arriving today"
      />
      <KPICard
        Icon={Star}
        label="Guest Rating"
        value="4.7/5"
        trend="0.2"
        trendUp={true}
        subText="Based on 94 reviews"
      />
    </div>

    <div className="main-charts-row">
      <section className="chart-card" aria-labelledby="revenue-chart-title">
        <div className="card-header">
          <h2 id="revenue-chart-title">Revenue Trends</h2>
          <button className="btn btn-text">View Detailed Report</button>
        </div>
        <RevenueChart data={MOCK_REVENUE_DATA} />
      </section>

      <section className="side-card" aria-labelledby="alerts-title">
        <div className="card-header">
          <h2 id="alerts-title">Alerts</h2>
        </div>
        <div className="alerts-list">
          <div className="alert-item warning">
            <AlertTriangle size={18} aria-hidden="true" />
            <div className="alert-content">
              <p className="alert-text">Room 205 requires maintenance</p>
              <span className="alert-time">2 hours ago</span>
            </div>
          </div>
          <div className="alert-item info">
            <Info size={18} aria-hidden="true" />
            <div className="alert-content">
              <p className="alert-text">New booking from John Smith</p>
              <span className="alert-time">4 hours ago</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
);

const formatBookingDate = (date: string): string =>
  new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(date));

const BookingsSection = ({ hotelId }: ContentComponentProps): ReactNode => {
  const parsedHotelId = hotelId === undefined ? undefined : Number(hotelId);
  const {
    data: bookings = [],
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGetHotelBookingsQuery(parsedHotelId ?? 0, {
    skip: parsedHotelId === undefined || !Number.isSafeInteger(parsedHotelId) || parsedHotelId <= 0,
    pollingInterval: 30_000,
    refetchOnFocus: true,
    refetchOnReconnect: true,
    skipPollingIfUnfocused: true,
  });

  const contentMessage = isLoading
    ? 'Loading bookings…'
    : error && bookings.length === 0
      ? getApiErrorMessage(error, 'Failed to load bookings')
      : bookings.length === 0
        ? 'No bookings yet.'
        : null;

  return (
    <section className="table-section" aria-labelledby="bookings-title" aria-busy={isFetching}>
      <div className="section-header">
        <h2 id="bookings-title">Recent Bookings</h2>
        <div className="section-actions">
          <button className="btn btn-outline">
            <Filter size={16} style={{ marginRight: '0.5rem' }} aria-hidden="true" />
            Filter
          </button>
          <button className="btn btn-primary">
            <Plus size={16} style={{ marginRight: '0.5rem' }} aria-hidden="true" />
            New Booking
          </button>
        </div>
      </div>
      {error && bookings.length > 0 && (
        <div role="status" className="text-gray-500">
          Showing the latest available bookings. Could not refresh right now.{' '}
          <TryAgainButton onClick={() => void refetch()} label="Retry" />
        </div>
      )}
      <div className="table-container shadow-sm">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Booking ID</th>
              <th scope="col">Room</th>
              <th scope="col">Check-in</th>
              <th scope="col">Check-out</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {contentMessage ? (
              <tr>
                <td colSpan={5} className="text-center py-8 text-gray-500">
                  {error ? (
                    <>
                      <p role="alert">{contentMessage}</p>
                      <TryAgainButton onClick={() => void refetch()} />
                    </>
                  ) : contentMessage}
                </td>
              </tr>
            ) : bookings.map((booking: Booking) => (
              <tr key={booking.id}>
                <td>{booking.bookingNumber}</td>
                <td>
                  {booking.bookingRooms?.length
                    ? booking.bookingRooms.map((room) => `${room.quantity} × ${room.roomType?.name ?? 'Room'}`).join(', ')
                    : '—'}
                </td>
                <td>{formatBookingDate(booking.checkInDate)}</td>
                <td>{formatBookingDate(booking.checkOutDate)}</td>
                <td><StatusBadge status={booking.status} type="booking" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

interface PlaceholderSectionProps {
  title: string;
}

const PlaceholderSection = ({ title }: PlaceholderSectionProps): ReactNode => (
  <div className="placeholder-content">
    <div className="empty-icon" aria-hidden="true">
      <Settings size={48} strokeWidth={1} />
    </div>
    <h3>{title} Coming Soon</h3>
    <p>This feature is under development.</p>
  </div>
);

const contentComponents: Record<string, React.ComponentType<ContentComponentProps>> = {
  overview: OverviewSection as any,
  bookings: BookingsSection as any,
  rooms: RoomManagement,
  'room-types': RoomTypesManagement,
  staff: InviteStaff,
  analytics: () => <PlaceholderSection title="Analytics" />,
};

const MyHotelPage = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'bookings' | 'rooms' | 'room-types' | 'staff' | 'analytics'>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { hotel, hotelId, hotels, isLoading: hotelsLoading, error: hotelsError, switchHotel, refetch: refetchHotels } = useActiveHotel();

  const handleNavClick = (tabId: 'overview' | 'bookings' | 'rooms' | 'room-types' | 'staff' | 'analytics') => {
    setActiveTab(tabId);
    setSidebarOpen(false);
  };

  const handleHotelChange = (newHotel: Hotel) => {
    switchHotel(newHotel);
  };

  const renderContent = () => {
    const ContentComponent = contentComponents[activeTab];

    if (!hotelId && activeTab !== 'overview') {
      return (
        <div className="empty-state">
          <div className="empty-icon" aria-hidden="true">
            <HotelIcon size={48} />
          </div>
          <h3>Hotel Required</h3>
          <p>You need to set up a hotel before managing {navItems.find(n => n.id === activeTab)?.label.toLowerCase()}.</p>
        </div>
      );
    }

    return <ContentComponent hotelId={hotelId} />;
  };

  if (hotelsLoading) {
    return (
      <div className="my-hotel-page loading">
        <Loading size="large" message="Loading your hotel..." />
      </div>
    );
  }

  if (hotelsError) {
    return (
      <div className="my-hotel-page error">
        <div className="error-message">
          <h2>Failed to load hotel</h2>
          <p>{getApiErrorMessage(hotelsError, 'An error occurred while fetching your hotel data.')}</p>
          <TryAgainButton onClick={refetchHotels} size="md" />
        </div>
      </div>
    );
  }

  if (!hotel) {
    return (
      <div className="my-hotel-page empty">
        <div className="empty-hotel-state">
          <div className="empty-icon" aria-hidden="true">
            <HotelIcon size={48} />
          </div>
          <h2>No Hotel Found</h2>
          <p>You don&apos;t have any hotels registered yet.</p>
          <button className="btn btn-primary">
            <Plus size={16} style={{ marginRight: '0.5rem' }} aria-hidden="true" />
            List Your Property
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="my-hotel-page sidebar-layout">
      <button
        className="mobile-menu-toggle"
        onClick={() => setSidebarOpen(true)}
        aria-label="Open navigation menu"
        aria-expanded={sidebarOpen}
      >
        <Menu size={20} aria-hidden="true" />
      </button>

      <div
        className={`sidebar-overlay ${sidebarOpen ? 'active' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <HotelSwitcher
            hotels={hotels}
            activeHotel={hotel}
            onHotelChange={handleHotelChange}
            isLoading={hotelsLoading}
          />
        </div>

        <nav className="sidebar-nav" aria-label="Hotel management sections">
          {navItems.map((item) => {
            const IconComponent = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                aria-current={activeTab === item.id ? 'page' : undefined}
              >
                <span className="nav-icon" aria-hidden="true">
                  <IconComponent size={18} />
                </span>
                <span className="nav-label">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar" aria-hidden="true">O</div>
            <span className="user-label">Owner</span>
          </div>
        </div>
      </aside>

      <main className="main-content-area">
        <header className="content-header">
          <div className="header-content">
            <h1>{navItems.find(n => n.id === activeTab)?.label}</h1>
            <p className="subtitle">
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'short',
                day: 'numeric'
              })}
            </p>
          </div>
          {activeTab !== 'room-types' && (
            <div className="header-actions">
              <button className="btn btn-outline">
                <BarChart3 size={16} style={{ marginRight: '0.5rem' }} aria-hidden="true" />
                Export Report
              </button>
              <button className="btn btn-primary">
                <Settings size={16} style={{ marginRight: '0.5rem' }} aria-hidden="true" />
                Edit Hotel Details
              </button>
            </div>
          )}
        </header>

        <div className="tab-content-wrapper">
          {renderContent()}
        </div>
      </main>
    </div>
  );
};

export default MyHotelPage;
