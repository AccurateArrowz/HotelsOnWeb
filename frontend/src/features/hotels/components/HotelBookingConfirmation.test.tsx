import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { HotelBookingConfirmation } from './HotelBookingConfirmation';
import type { RoomType } from '@hotelsonweb/shared';

const roomType: RoomType = {
  id: '1',
  hotelId: 10,
  name: 'Deluxe Room',
  description: null,
  basePrice: 3000,
  isActive: true,
  adults: 2,
  children: 1,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  availableRooms: 3,
  isAvailable: true,
};

afterEach(() => {
  cleanup();
});

describe('HotelBookingConfirmation', () => {
  it('renders trip summary and triggers confirmation handler', () => {
    const handleConfirmBooking = vi.fn();
    const onCancel = vi.fn();

    render(
      <HotelBookingConfirmation
        hotelName="Himalaya View Hotel"
        selectedRooms={[{ roomType, count: 2 }]}
        checkIn={new Date(2026, 11, 10)}
        checkOut={new Date(2026, 11, 12)}
        nights={2}
        total={12000}
        handleConfirmBooking={handleConfirmBooking}
        paymentInProgress={false}
        bookingConfirmed={false}
        confirmationNumber=""
        onCancel={onCancel}
        onDone={vi.fn()}
      />
    );

    expect(screen.getByText('Himalaya View Hotel')).toBeInTheDocument();
    expect(screen.getByText('Deluxe Room × 2')).toBeInTheDocument();
    expect(screen.getByText('Rs.12,000')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /confirm & pay/i }));
    expect(handleConfirmBooking).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('shows server error message when bookingError is provided', () => {
    render(
      <HotelBookingConfirmation
        hotelName="Himalaya View Hotel"
        selectedRooms={[{ roomType, count: 1 }]}
        checkIn={new Date(2026, 11, 10)}
        checkOut={new Date(2026, 11, 12)}
        nights={2}
        total={6000}
        handleConfirmBooking={vi.fn()}
        paymentInProgress={false}
        bookingConfirmed={false}
        confirmationNumber=""
        bookingError="Only 0 room(s) available for Deluxe Room on the selected dates"
        onCancel={vi.fn()}
        onDone={vi.fn()}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Only 0 room(s) available for Deluxe Room on the selected dates'
    );
  });

  it('displays confirmation number and calls onDone when confirmed', () => {
    const onDone = vi.fn();

    render(
      <HotelBookingConfirmation
        hotelName="Himalaya View Hotel"
        selectedRooms={[{ roomType, count: 1 }]}
        checkIn={new Date(2026, 11, 10)}
        checkOut={new Date(2026, 11, 12)}
        nights={2}
        total={6000}
        handleConfirmBooking={vi.fn()}
        paymentInProgress={false}
        bookingConfirmed={true}
        confirmationNumber="BK-42"
        onCancel={vi.fn()}
        onDone={onDone}
      />
    );

    expect(screen.getByText('BK-42')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /done/i }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
