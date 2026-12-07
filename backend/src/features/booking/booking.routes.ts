import { Router } from 'express';
import { BookingController } from './booking.controller';
import { authenticateToken } from '@/middleware/auth.middleware';
import { validate } from '@/common';
import { createBookingSchema } from '@hotelsonweb/shared';

const router = Router();
const bookingController = new BookingController();

/**
 * Public routes
 */

/**
 * GET /bookings/hotel/:hotelId
 * Get bookings by hotel
 */
router.get('/hotel/:hotelId', bookingController.getBookingsByHotel);

/**
 * GET /bookings/:id
 * Get booking by ID
 */
router.get('/:id', bookingController.getBookingById);

/**
 * Protected routes
 */

/**
 * GET /bookings
 * Get bookings by user
 */
router.get('/', authenticateToken, bookingController.getBookingsByUser);

/**
 * POST /bookings
 * Create new booking
 */
router.post('/', [authenticateToken, validate({body: createBookingSchema})], bookingController.createBooking);

/**
 * PUT /bookings/:id
 * Update booking
 */
router.put('/:id', authenticateToken, bookingController.updateBooking);

/**
 * POST /bookings/:id/cancel
 * Cancel booking
 */
router.post('/:id/cancel', authenticateToken, bookingController.cancelBooking);

/**
 * POST /bookings/:id/confirm
 * Confirm booking
 */
router.post('/:id/confirm', authenticateToken, bookingController.confirmBooking);

/**
 * POST /bookings/:id/complete
 * Complete booking
 */
router.post('/:id/complete', authenticateToken, bookingController.completeBooking);

export default router;
