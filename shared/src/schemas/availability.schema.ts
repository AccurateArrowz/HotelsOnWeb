// availability.schema.ts
import { z } from 'zod';

export const availabilityQuerySchema = z
  .object({
    checkInDate: z.string().date(),
    checkOutDate: z.string().date(),
  })
  .refine((query) => query.checkOutDate > query.checkInDate, {
    message: 'Check-out must be after check-in',
    path: ['checkOutDate'],
  });

export type AvailabilityQuery = z.infer<typeof availabilityQuerySchema>;