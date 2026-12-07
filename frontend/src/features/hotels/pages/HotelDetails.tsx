import { useState, useRef, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { RoomType, Hotel, HotelImage } from '@hotelsonweb/shared';
import { useGetHotelByIdQuery, useLazyGetHotelAvailabilityQuery } from '../api';
import type { RoomTypeAvailability } from '@hotelsonweb/shared';
import { useCreateBookingMutation } from '@bookings/api';
import { useAuth, LoginForm, SignupForm } from '@features/auth';
import { Modal, Loading, ImageCarousel, TryAgainButton } from '@shared/components';
import { getApiErrorMessage } from '@shared/utils/getApiErrorMessage';
import './HotelDetails.css';
import { MapPin } from 'lucide-react';
import { formatDate, calculateNights } from '@hotelsonweb/shared';

import {
  HotelAmenities,
  RoomTypesSection,
  HotelBookingSidebar,
  HotelBookingConfirmation,
} from '../components';
import useRoomSelections from '../hooks/useRoomSelections';
import { calculatePricing } from '../utils/calculatePricing';

const HotelDetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();

  const { data: hotel, isLoading: loading, error, refetch } = useGetHotelByIdQuery(id);
  const [fetchAvailability, { data: roomTypeWithAvailableRooms, isLoading: availabilityLoading }] =
    useLazyGetHotelAvailabilityQuery();

  const [authenticationMode, setAuthenticationMode] = useState<'login' | 'signup' | null>(null);

  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [confirmationNumber, setConfirmationNumber] = useState('');
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<[Date | null, Date | null]>([null, null]);
  const [checkIn, checkOut] = dateRange;

  const [datesNotSelectedError, setDatesNotSelectedError] = useState('');
  const [roomsNotSelectedError, setRoomsNotSelectedError] = useState('');

  const errorRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);
  const { roomSelections, clearRoomSelections } = useRoomSelections();
  const [createBooking, { isLoading: isCreatingBooking }] = useCreateBookingMutation();

  useEffect(() => {
    if ((datesNotSelectedError || roomsNotSelectedError) && errorRef.current) {
      errorRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [datesNotSelectedError, roomsNotSelectedError]);

  const SERVICE_FEE = 0;

  useEffect(() => {
    if (checkIn && checkOut && id) {
      fetchAvailability({
        hotelId: Number(id),
        checkInDate: formatDate(checkIn),
        checkOutDate: formatDate(checkOut),
      });
      setDatesNotSelectedError('');
    }
  }, [checkIn, checkOut, id, fetchAvailability]);

  const scrollToError = (ref: React.RefObject<HTMLDivElement>) => {
    setTimeout(() => {
      if (ref?.current) {
        ref.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 50);
  };

  if (loading) {
    return (
      <div className="hotel-details-page">
        <Loading size="large" message="Loading hotel details..." />
      </div>
    );
  }

  if (error) {
    const message = getApiErrorMessage(error, 'Failed to fetch hotel details');
    return (
      <div className="hotel-details-page">
        <div className="error">
          <span>{message}</span>
          <div className="error-actions">
            <TryAgainButton onClick={refetch} variant="secondary" size="sm" />
          </div>
        </div>
      </div>
    );
  }

  if (!hotel) {
    return (
      <div className="hotel-details-page">
        <div className="not-found">Hotel not found.</div>
      </div>
    );
  }

  const typedHotel = hotel as Hotel & { image?: string };
  const primaryImage = typedHotel.images?.find((img: HotelImage) => img.isPrimary)?.imageUrl || typedHotel.image;
  const otherImages = typedHotel.images?.filter((img: HotelImage) => !img.isPrimary) || [];
  const allImages = primaryImage
    ? [primaryImage, ...otherImages.map((img: HotelImage) => img.imageUrl)]
    : otherImages.map((img: HotelImage) => img.imageUrl);

  const nights = calculateNights(checkIn, checkOut);
  const baseRoomTypes = typedHotel.roomTypes || [];
  const { perNightTotal: sidebarPrice, subtotal, total } = calculatePricing({
    roomSelections,
    roomTypes: baseRoomTypes,
    nights,
    serviceFee: SERVICE_FEE,
  });

  const selectedRooms = roomSelections
    .filter((selection) => selection.count > 0)
    .map((selection) => ({
      roomType: baseRoomTypes.find(
        (rt: RoomType) => String(rt.id) === String(selection.roomTypeId)
      ),
      count: selection.count,
    }))
    .filter((item): item is { roomType: RoomType; count: number } => Boolean(item.roomType));
  const availabilityMap: Record<string, RoomTypeAvailability> = {}; //contains
  if (roomTypeWithAvailableRooms) {
      roomTypeWithAvailableRooms.forEach((rt) => {
      availabilityMap[rt.roomTypeId] = rt;
    });
  }

  const mergedRoomTypes: RoomType[] = baseRoomTypes.map((rt: RoomType) => {
    const avail = availabilityMap[rt.id];
    const availableRooms = avail?.availableRooms ?? null;

    return {
      ...rt,
      availableRooms,
      isAvailable: (availableRooms ?? 0) > 0,
    };
  });

  const showDatesNotSelectedWarning = (event: React.MouseEvent<HTMLSelectElement>) => {
    if (checkIn && checkOut) {
      return;
    }

    event.preventDefault();
    setDatesNotSelectedError('Please select dates from the right sidebar first');
    scrollToError(errorRef);
  };

  const handleBookNow = () => {
    if (!checkIn || !checkOut || nights <= 0) {
      setDatesNotSelectedError('Please select check-in and check-out dates first');
      scrollToError(errorRef);
      return;
    }
    if (selectedRooms.length === 0) {
      setRoomsNotSelectedError('Please select a room type before booking.');
      scrollToError(errorRef);
      return;
    }
    if (!isAuthenticated) {
      setAuthenticationMode('login');
      return;
    }
    setRoomsNotSelectedError('');
    setBookingError(null);
    setBookingConfirmed(false);
    setConfirmationNumber('');
    setBookingModalOpen(true);
  };

  const handleConfirmBooking = async () => {
    if (!id || !checkIn || !checkOut || selectedRooms.length === 0 || nights <= 0) {
      return;
    }

    setBookingError(null);
    setRoomsNotSelectedError('');

    try {
      const createdBooking = await createBooking({
        hotelId: Number(id),
        checkInDate: formatDate(checkIn),
        checkOutDate: formatDate(checkOut),
        roomSelections: selectedRooms.map(({ roomType, count }) => ({
          roomTypeId: Number(roomType.id),
          quantity: count,
        })),
      }).unwrap();

      setConfirmationNumber(createdBooking.bookingNumber || `BK-${createdBooking.id}`);
      setBookingConfirmed(true);

      fetchAvailability({
        hotelId: Number(id),
        checkInDate: formatDate(checkIn),
        checkOutDate: formatDate(checkOut),
      });
    } catch (err) {
      setBookingError(getApiErrorMessage(err, 'Failed to confirm booking. Please try again.'));
    }
  };

  const handleCloseBookingModal = () => {
    if (isCreatingBooking) {
      return;
    }
    if (bookingConfirmed) {
      clearRoomSelections();
    }
    setBookingModalOpen(false);
    setBookingConfirmed(false);
    setConfirmationNumber('');
    setBookingError(null);
  };

  return (
    <div className="hotel-details-page">
      {allImages.length > 0 && (
        <div className="hotel-carousel-wrapper">
          <ImageCarousel images={allImages} alt={`${typedHotel.name} photo`} />
        </div>
      )}

      <div className="hotel-details-layout">
        <div className="hotel-main-content">
          <h1 className="hotel-title">{typedHotel.name}</h1>
          <p className="hotel-location">
            <MapPin size={16} className="location-icon" />
            {typedHotel.street}, {typedHotel.city}
          </p>

          <div className="description-section">
            <h2>About this property</h2>
            <p>{typedHotel.description}</p>
          </div>

          <HotelAmenities amenities={typedHotel.amenities ?? []} />

          <RoomTypesSection
            roomTypes={mergedRoomTypes}
            hasSelectedDates={Boolean(checkIn && checkOut)}
            showDatesNotSelectedWarning={showDatesNotSelectedWarning}
            errorRef={errorRef}
            tableRef={tableRef}
            availabilityLoading={availabilityLoading}
            datesNotSelectedError={datesNotSelectedError}
            roomsNotSelectedError={roomsNotSelectedError}
          />
        </div>

        <HotelBookingSidebar
          sidebarPrice={sidebarPrice}
          checkIn={checkIn}
          checkOut={checkOut}
          setDateRange={setDateRange}
          nights={nights}
          subtotal={subtotal}
          SERVICE_FEE={SERVICE_FEE}
          total={total}
          handleBookNow={handleBookNow}
        />
      </div>

      {authenticationMode !== null && (
        <Modal
          isOpen={true}
          onClose={() => setAuthenticationMode(null)}
          size={authenticationMode === 'signup' ? 'lg' : 'md'}
        >
          {authenticationMode === 'login' ? (
            <LoginForm
              onSuccess={() => setAuthenticationMode(null)}
              onSwitchToSignup={() => setAuthenticationMode('signup')}
            />
          ) : (
            <SignupForm
              onSuccess={() => setAuthenticationMode(null)}
              onSwitchToLogin={() => setAuthenticationMode('login')}
            />
          )}
        </Modal>
      )}

      <Modal
        isOpen={bookingModalOpen}
        onClose={handleCloseBookingModal}
        size="lg"
        className="booking-confirmation-modal"
      >
        <HotelBookingConfirmation
          hotelName={typedHotel.name}
          selectedRooms={selectedRooms}
          checkIn={checkIn}
          checkOut={checkOut}
          nights={nights}
          total={total}
          handleConfirmBooking={handleConfirmBooking}
          paymentInProgress={isCreatingBooking}
          bookingConfirmed={bookingConfirmed}
          confirmationNumber={confirmationNumber}
          bookingError={bookingError}
          onCancel={handleCloseBookingModal}
          onDone={handleCloseBookingModal}
        />
      </Modal>
    </div>
  );
};

export default HotelDetailsPage;
