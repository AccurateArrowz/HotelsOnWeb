import { Router } from 'express';
import { availabilityQuerySchema } from '@hotelsonweb/shared';
import { AvailabilityController } from './availability.controller';
import { validate } from '@/common';


const router = Router({ mergeParams: true });
const availabilityController = new AvailabilityController();

/**
 * GET /hotels/:hotelId/availability
 * Get room availability for a hotel across a date range
 */
router.get('/', validate({query: availabilityQuerySchema}),  availabilityController.getHotelAvailability);

export default router;
