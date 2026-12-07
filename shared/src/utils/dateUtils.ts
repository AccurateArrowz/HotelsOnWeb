import { differenceInCalendarDays } from 'date-fns';

/**
 * Date utility functions for consistent date handling across the application.
 */

export const parseLocalDate = (dateStr: string): Date => {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const formatDate = (date: Date | null | undefined): string => {
  if (!date) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const calculateNights = (
  checkInDate: Date | string,
  checkOutDate: Date | string
): number => {
  if (!checkInDate || !checkOutDate) return 0;

  const checkIn =
    typeof checkInDate === 'string' ? parseLocalDate(checkInDate) : checkInDate;
  const checkOut =
    typeof checkOutDate === 'string'
      ? parseLocalDate(checkOutDate)
      : checkOutDate;

  return differenceInCalendarDays(checkOut, checkIn);
};
