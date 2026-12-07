import { describe, it, expect } from 'vitest';
import { calculatePricing } from './calculatePricing';
import type { RoomType } from '@hotelsonweb/shared';

const mockRoomTypes: RoomType[] = [
  {
    id: '1',
    hotelId: 10,
    name: 'Deluxe Room',
    description: null,
    basePrice: 2500,
    isActive: true,
    adults: 2,
    children: 1,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    availableRooms: 3,
    isAvailable: true,
  },
  {
    id: '2',
    hotelId: 10,
    name: 'Executive Suite',
    description: null,
    basePrice: 4200.5,
    isActive: true,
    adults: 2,
    children: 2,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    availableRooms: 2,
    isAvailable: true,
  },
];

describe('calculatePricing', () => {
  it('calculates per-night, subtotal, and total across multiple room selections', () => {
    const result = calculatePricing({
      roomSelections: [
        { roomTypeId: '1', count: 2 },
        { roomTypeId: '2', count: 1 },
      ],
      roomTypes: mockRoomTypes,
      nights: 3,
      serviceFee: 500,
    });

    expect(result).toEqual({
      perNightTotal: 9200.5,
      subtotal: 27601.5,
      serviceFee: 500,
      total: 28101.5,
    });
  });

  it('returns zero totals when nights is 0 or negative', () => {
    const result = calculatePricing({
      roomSelections: [{ roomTypeId: '1', count: 2 }],
      roomTypes: mockRoomTypes,
      nights: 0,
      serviceFee: 500,
    });

    expect(result).toEqual({
      perNightTotal: 5000,
      subtotal: 0,
      serviceFee: 500,
      total: 0,
    });
  });

  it('ignores unknown room types and non-positive counts', () => {
    const result = calculatePricing({
      roomSelections: [
        { roomTypeId: '999', count: 2 },
        { roomTypeId: '1', count: 0 },
        { roomTypeId: '2', count: -1 },
      ],
      roomTypes: mockRoomTypes,
      nights: 2,
    });

    expect(result).toEqual({
      perNightTotal: 0,
      subtotal: 0,
      serviceFee: 0,
      total: 0,
    });
  });
});
