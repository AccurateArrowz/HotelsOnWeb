import React, { useState } from 'react';
import { BadgeCheck, CreditCard, Banknote, ShieldCheck } from 'lucide-react';
import { RoomType, formatDate } from '@hotelsonweb/shared';

export interface SelectedRoomSummary {
  roomType: RoomType;
  count: number;
}

interface HotelBookingConfirmationProps {
  hotelName: string;
  selectedRooms: SelectedRoomSummary[];
  checkIn: Date | null;
  checkOut: Date | null;
  nights: number;
  total: number;
  handleConfirmBooking: () => void;
  paymentInProgress: boolean;
  bookingConfirmed: boolean;
  confirmationNumber: string;
  bookingError?: string | null;
  onCancel: () => void;
  onDone: () => void;
}

type PaymentMethod = 'credit_card' | 'bank_transfer';

export const HotelBookingConfirmation: React.FC<HotelBookingConfirmationProps> = ({
  hotelName,
  selectedRooms,
  checkIn,
  checkOut,
  nights,
  total,
  handleConfirmBooking,
  paymentInProgress,
  bookingConfirmed,
  confirmationNumber,
  bookingError,
  onCancel,
  onDone,
}) => {
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('credit_card');

  const roomsSummaryText =
    selectedRooms.length > 0
      ? selectedRooms
          .map(({ roomType, count }) => `${roomType.name} × ${count}`)
          .join(', ')
      : 'No rooms selected';

  return (
    <div className="booking-confirmation">
      <div className="booking-confirmation__hero">
        <div className="booking-confirmation__icon-wrap">
          {bookingConfirmed ? <BadgeCheck size={28} /> : <CreditCard size={28} />}
        </div>
        <div>
          <p className="booking-confirmation__eyebrow">
            {bookingConfirmed ? 'Booking confirmed' : 'Confirm your booking'}
          </p>
          <h2 className="booking-confirmation__title">
            {bookingConfirmed ? 'Your stay is locked in' : 'Choose a payment option'}
          </h2>
          <p className="booking-confirmation__subtitle">
            {bookingConfirmed
              ? 'Your booking has been saved to your account.'
              : 'Review the trip summary below, then confirm your booking.'}
          </p>
        </div>
      </div>

      <div className="booking-confirmation__grid">
        <section className="booking-confirmation__panel booking-confirmation__panel--summary">
          <h3>Trip summary</h3>
          <div className="booking-confirmation__line">
            <span>Hotel</span>
            <strong>{hotelName}</strong>
          </div>
          <div className="booking-confirmation__line">
            <span>Rooms</span>
            <strong>{roomsSummaryText}</strong>
          </div>
          <div className="booking-confirmation__line">
            <span>Dates</span>
            <strong>
              {checkIn && checkOut
                ? `${formatDate(checkIn)} → ${formatDate(checkOut)}`
                : 'Not selected'}
            </strong>
          </div>
          <div className="booking-confirmation__line">
            <span>Nights</span>
            <strong>{nights}</strong>
          </div>
          <div className="booking-confirmation__line booking-confirmation__line--total">
            <span>Total due</span>
            <strong>Rs.{total.toLocaleString()}</strong>
          </div>
        </section>

        <section className="booking-confirmation__panel">
          {!bookingConfirmed ? (
            <>
              <h3>Payment method</h3>
              <div className="payment-options">
                <button
                  type="button"
                  className={`payment-option ${
                    paymentMethod === 'credit_card' ? 'payment-option--active' : ''
                  }`}
                  onClick={() => setPaymentMethod('credit_card')}
                  disabled={paymentInProgress}
                >
                  <CreditCard size={18} />
                  <span>
                    <strong>Credit card</strong>
                    <small>Pay on confirmation</small>
                  </span>
                </button>
                <button
                  type="button"
                  className={`payment-option ${
                    paymentMethod === 'bank_transfer' ? 'payment-option--active' : ''
                  }`}
                  onClick={() => setPaymentMethod('bank_transfer')}
                  disabled={paymentInProgress}
                >
                  <Banknote size={18} />
                  <span>
                    <strong>Bank transfer</strong>
                    <small>Pay at property / transfer</small>
                  </span>
                </button>
              </div>

              <div className="booking-confirmation__note">
                <ShieldCheck size={18} />
                <span>Your reservation will be saved immediately upon confirmation.</span>
              </div>

              {bookingError && (
                <div className="error-message" role="alert" style={{ marginBottom: '0.75rem' }}>
                  {bookingError}
                </div>
              )}

              <div className="booking-confirmation__actions">
                <button
                  type="button"
                  className="secondary-button booking-confirmation__secondary"
                  onClick={onCancel}
                  disabled={paymentInProgress}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="primary-button booking-confirmation__primary"
                  onClick={handleConfirmBooking}
                  disabled={paymentInProgress || selectedRooms.length === 0 || nights <= 0}
                >
                  {paymentInProgress
                    ? 'Confirming...'
                    : `Confirm & Pay Rs.${total.toLocaleString()}`}
                </button>
              </div>
            </>
          ) : (
            <div className="booking-confirmation__success">
              <div className="booking-confirmation__success-badge">
                <BadgeCheck size={30} />
              </div>
              <h3>Booking confirmed</h3>
              <p>
                Confirmation number <strong>{confirmationNumber}</strong>
              </p>
              <p>
                {roomsSummaryText} at {hotelName} is reserved for your dates.
              </p>
              <div className="booking-confirmation__success-actions">
                <button
                  type="button"
                  className="primary-button booking-confirmation__primary"
                  onClick={onDone}
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
