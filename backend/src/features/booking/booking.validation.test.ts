import { describe, it, expect, vi } from 'vitest';
import type { Request, Response } from 'express';
import { validate } from '@/middleware/validate.middleware';
import { createBookingSchema } from '@hotelsonweb/shared';

function createMockRes() {
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
  return res as unknown as Response & {
    status: ReturnType<typeof vi.fn>;
    json: ReturnType<typeof vi.fn>;
  };
}

describe('Booking request validation', () => {
  const middleware = validate({ body: createBookingSchema });

  it('passes valid booking payload to next()', () => {
    const req = {
      body: {
        hotelId: 10,
        checkInDate: '2026-12-10',
        checkOutDate: '2026-12-12',
        roomSelections: [{ roomTypeId: 1, quantity: 2 }],
      },
    } as Request;
    const res = createMockRes();
    const next = vi.fn();

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  it('returns 400 when roomSelections is empty or checkOutDate <= checkInDate', () => {
    const req = {
      body: {
        hotelId: 10,
        checkInDate: '2026-12-12',
        checkOutDate: '2026-12-10',
        roomSelections: [],
      },
    } as Request;
    const res = createMockRes();
    const next = vi.fn();

    middleware(req, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: 'Validation failed',
      })
    );
  });
});
