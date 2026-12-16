export {
  bookingsApi,
  useGetUserBookingsQuery,
  useLazyGetUserBookingsQuery,
  useGetHotelBookingsQuery,
  useGetBookingByIdQuery,
  useCreateBookingMutation,
  useProcessPaymentMutation,
  useCancelBookingMutation,
} from './bookingsApi';
export type { Booking, BookingRoom, CreateBookingRequest, CreateBookingResponse, PaymentRequest, PaymentResponse } from './bookingsApi';
