import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockTransactionObj = { id: 'tx-1' };
const mockTransaction = vi.fn(async (cb: (t: unknown) => Promise<unknown>) => cb(mockTransactionObj));

vi.mock('@/config/database', () => ({
  getSequelize: () => ({
    transaction: mockTransaction,
  }),
}));

const mockBookingCreate = vi.fn();
const mockBookingFindByPk = vi.fn();
const mockBookingFindAll = vi.fn();
const mockBookingRoomBulkCreate = vi.fn();
const mockRoomTypeFindAll = vi.fn();

vi.mock('@/features/booking/models/Booking', () => ({
  default: {
    create: (...args: unknown[]) => mockBookingCreate(...args),
    findByPk: (...args: unknown[]) => mockBookingFindByPk(...args),
    findAll: (...args: unknown[]) => mockBookingFindAll(...args),
  },
}));

vi.mock('@/features/booking/models/BookingRoom', () => ({
  default: {
    bulkCreate: (...args: unknown[]) => mockBookingRoomBulkCreate(...args),
  },
}));

vi.mock('@/features/roomType/models/RoomType', () => ({
  default: {
    findAll: (...args: unknown[]) => mockRoomTypeFindAll(...args),
  },
}));

const mockRepoFindOverlapping = vi.fn();
const mockRepoFindById = vi.fn();
const mockRepoUpdate = vi.fn();

vi.mock('./booking.repository', () => ({
  BookingRepository: class MockBookingRepository {
    findOverlappingBookings = (...args: unknown[]) => mockRepoFindOverlapping(...args);
    findById = (...args: unknown[]) => mockRepoFindById(...args);
    update = (...args: unknown[]) => mockRepoUpdate(...args);
    findByUserId = vi.fn();
    findByHotelId = vi.fn();
    findByDateRange = vi.fn();
  },
}));

import { BookingService } from './booking.service';

describe('BookingService', () => {
  let service: BookingService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new BookingService();
  });

  describe('createBooking', () => {
    it('creates a booking and bookingRooms inside a transaction with accurate totalPrice', async () => {
      mockRoomTypeFindAll.mockResolvedValue([
        { id: 101, name: 'Deluxe', basePrice: '2500.00', rooms: [{ id: 1 }, { id: 2 }, { id: 3 }] },
        { id: 102, name: 'Suite', basePrice: 4000, rooms: [{ id: 4 }, { id: 5 }] },
      ]);
      mockRepoFindOverlapping.mockResolvedValue([]);
      mockBookingCreate.mockResolvedValue({ id: 55 });
      mockBookingRoomBulkCreate.mockResolvedValue([]);

      const createdRecord = {
        toJSON: () => ({
          id: 55,
          bookingNumber: 'BK-1234ABCD',
          userId: 7,
          hotelId: 10,
          checkInDate: '2026-12-10',
          checkOutDate: '2026-12-13',
          specialRequests: 'Late check-in',
          status: 'pending',
          totalPrice: 27000,
          paymentStatus: null,
          cancelledBy: null,
          cancellationReason: null,
          createdAt: '2026-12-06T00:00:00.000Z',
          updatedAt: '2026-12-06T00:00:00.000Z',
          bookingRooms: [],
        }),
      };
      mockBookingFindByPk.mockResolvedValue(createdRecord);

      const result = await service.createBooking({
        userId: 7,
        hotelId: 10,
        checkInDate: '2026-12-10',
        checkOutDate: '2026-12-13',
        specialRequests: 'Late check-in',
        roomSelections: [
          { roomTypeId: 101, quantity: 2 },
          { roomTypeId: 102, quantity: 1 },
        ],
      });

      // 3 nights * (2 * 2500 + 1 * 4000) = 27000
      expect(mockBookingCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 7,
          hotelId: 10,
          bookingNumber: expect.stringMatching(/^BK-[A-F0-9]{8}$/),
          totalPrice: 27000,
          totalAmount: 27000,
          status: 'pending',
        }),
        { transaction: mockTransactionObj }
      );
      expect(mockBookingRoomBulkCreate).toHaveBeenCalledWith(
        [
          {
            bookingId: 55,
            roomTypeId: 101,
            quantity: 2,
            pricePerNight: '2500.00',
            numberOfNights: 3,
            totalPrice: '15000.00',
          },
          {
            bookingId: 55,
            roomTypeId: 102,
            quantity: 1,
            pricePerNight: '4000',
            numberOfNights: 3,
            totalPrice: '12000.00',
          },
        ],
        { transaction: mockTransactionObj }
      );
      expect(result.id).toBe(55);
      expect(result.bookingNumber).toBe('BK-1234ABCD');
      expect(result.totalPrice).toBe(27000);
    });

    it('aggregates duplicate roomTypeId selections before checking availability', async () => {
      mockRoomTypeFindAll.mockResolvedValue([
        { id: 101, name: 'Deluxe', basePrice: 2000, rooms: [{ id: 1 }, { id: 2 }] },
      ]);
      mockRepoFindOverlapping.mockResolvedValue([]);

      await expect(
        service.createBooking({
          userId: 7,
          hotelId: 10,
          checkInDate: '2026-12-10',
          checkOutDate: '2026-12-12',
          roomSelections: [
            { roomTypeId: 101, quantity: 2 },
            { roomTypeId: 101, quantity: 1 },
          ],
        })
      ).rejects.toMatchObject({
        statusCode: 409,
        message: 'Only 2 room(s) available for Deluxe on the selected dates',
      });

      expect(mockBookingCreate).not.toHaveBeenCalled();
    });

    it('rejects when overlapping bookings leave insufficient rooms', async () => {
      mockRoomTypeFindAll.mockResolvedValue([
        { id: 101, name: 'Deluxe', basePrice: 2000, rooms: [{ id: 1 }, { id: 2 }] },
      ]);
      mockRepoFindOverlapping.mockResolvedValue([
        { bookingRooms: [{ roomTypeId: 101, quantity: 2 }] },
      ]);

      await expect(
        service.createBooking({
          userId: 7,
          hotelId: 10,
          checkInDate: '2026-12-10',
          checkOutDate: '2026-12-12',
          roomSelections: [{ roomTypeId: 101, quantity: 1 }],
        })
      ).rejects.toMatchObject({
        statusCode: 409,
        message: 'Only 0 room(s) available for Deluxe on the selected dates',
      });
    });

    it('rejects when checkOutDate is not after checkInDate', async () => {
      await expect(
        service.createBooking({
          userId: 7,
          hotelId: 10,
          checkInDate: '2026-12-12',
          checkOutDate: '2026-12-12',
          roomSelections: [{ roomTypeId: 101, quantity: 1 }],
        })
      ).rejects.toMatchObject({
        statusCode: 400,
        message: 'Check-out date must be after check-in date',
      });
    });

    it('rejects when a selected room type is inactive or does not belong to the hotel', async () => {
      mockRoomTypeFindAll.mockResolvedValue([]);

      await expect(
        service.createBooking({
          userId: 7,
          hotelId: 10,
          checkInDate: '2026-12-10',
          checkOutDate: '2026-12-12',
          roomSelections: [{ roomTypeId: 999, quantity: 1 }],
        })
      ).rejects.toMatchObject({
        statusCode: 400,
      });
    });
  });

  describe('confirmBooking & cancelBooking', () => {
    it('confirms a pending booking', async () => {
      mockRepoFindById
        .mockResolvedValueOnce({ id: 55, status: 'pending' })
        .mockResolvedValueOnce({
          toJSON: () => ({ id: 55, status: 'confirmed' }),
        });

      const result = await service.confirmBooking(55);
      expect(mockRepoUpdate).toHaveBeenCalledWith(55, { status: 'confirmed' });
      expect(result.status).toBe('confirmed');
    });

    it('throws 409 when confirming a non-pending booking', async () => {
      mockRepoFindById.mockResolvedValueOnce({ id: 55, status: 'cancelled' });

      await expect(service.confirmBooking(55)).rejects.toMatchObject({
        statusCode: 409,
        message: 'Only pending bookings can be confirmed',
      });
    });

    it('throws 409 when cancelling an already cancelled booking', async () => {
      mockRepoFindById.mockResolvedValueOnce({ id: 55, status: 'cancelled' });

      await expect(service.cancelBooking(55)).rejects.toMatchObject({
        statusCode: 409,
        message: 'Booking is already cancelled',
      });
    });
  });
});
