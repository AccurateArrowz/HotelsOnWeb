import { z } from 'zod';

/**
 * Room selection schema for bookings
 */
export const roomTypeSelectionsSchema = z.array(z.object({
  roomTypeId: z.number().int().positive('Room Type ID must be a positive integer'),
  quantity: z.number().int().positive('Quantity must be at least 1'),
}));

/**
 * Create booking request schema
 */
export const createBookingSchema = z.object({
  body: z.object({
    hotelId: z.number().int().positive('Hotel ID must be a positive integer'),
    checkInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Check-in date must be in YYYY-MM-DD format'),
    checkOutDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Check-out date must be in YYYY-MM-DD format'),
    specialRequests: z.string().max(500, 'Special requests must not exceed 500 characters').optional(),
    roomSelections: roomTypeSelectionsSchema.min(1, 'At least one room type must be selected'),
  }).refine((data) => {
    const checkIn = new Date(data.checkInDate);
    const checkOut = new Date(data.checkOutDate);
    return checkOut > checkIn;
  }, {
    message: 'Check-out date must be after check-in date',
    path: ['checkOutDate'],
  }),
});

/**
 * Payment request schema
 */
export const paymentSchema = z.object({
  body: z.object({
    paymentMethod: z.string().min(1, 'Payment method is required').max(50, 'Payment method must not exceed 50 characters'),
  }),
});

/**
 * Inferred types from schemas
 */
export type RoomSelections = z.infer<typeof roomTypeSelectionsSchema>;
export type CreateBookingInput = z.infer<typeof createBookingSchema>['body'];
export type PaymentInput = z.infer<typeof paymentSchema>['body'];
