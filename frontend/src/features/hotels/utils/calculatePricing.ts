import { RoomType } from '@hotelsonweb/shared';
import { RoomSelections } from '../context/RoomSelectionsContext';

export type CalculatePricingArgs = {
  roomSelections: RoomSelections;
  roomTypes: RoomType[];
  nights: number;
  serviceFee?: number;
};

export type PricingBreakdown = {
  perNightTotal: number;
  subtotal: number;
  serviceFee: number;
  total: number;
};

const roundCurrency = (amount: number): number =>
  Math.round((amount + Number.EPSILON) * 100) / 100;

export function calculatePricing({
  roomSelections,
  roomTypes,
  nights,
  serviceFee = 0,
}: CalculatePricingArgs): PricingBreakdown {
  const safeNights = Number.isFinite(nights) && nights > 0 ? nights : 0;
  const safeServiceFee =
    Number.isFinite(serviceFee) && serviceFee > 0 ? roundCurrency(serviceFee) : 0;

  let perNightTotal = 0;

  for (const roomSelection of roomSelections) {
    if (!roomSelection || roomSelection.count <= 0) continue;

    const roomType = roomTypes.find(
      (rt) => String(rt.id) === String(roomSelection.roomTypeId)
    );
    if (!roomType) continue;

    const unitPrice = Number(roomType.basePrice);
    if (!Number.isFinite(unitPrice) || unitPrice < 0) continue;

    perNightTotal += unitPrice * roomSelection.count;
  }

  perNightTotal = roundCurrency(perNightTotal);
  const subtotal = roundCurrency(perNightTotal * safeNights);
  const total = subtotal > 0 ? roundCurrency(subtotal + safeServiceFee) : 0;

  return {
    perNightTotal,
    subtotal,
    serviceFee: safeServiceFee,
    total,
  };
}

export default calculatePricing;
