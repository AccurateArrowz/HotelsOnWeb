import { baseApi } from '@app/store/baseApi';
import type { Booking as SharedBooking } from '@hotelsonweb/shared';

export interface BookingRoom {
  id: number;
  roomTypeId: number;
  roomId?: number;
  pricePerNight: number;
  numberOfNights: number;
  totalPrice: number;
  roomType?: {
    id: number;
    name: string;
    basePrice: number;
  };
  room?: {
    id: number;
    roomNumber: string;
  };
}

export interface Booking {
  id: number;
  userId: number;
  hotelId: number;
  bookingNumber: string;
  checkInDate: string;
  checkOutDate: string;
  totalAmount: number;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
  paymentMethod?: string;
  specialRequests?: string;
  cancelledAt?: string;
  cancelledBy?: number;
  createdAt: string;
  updatedAt: string;
  hotel?: {
    id: number;
    name: string;
    street: string;
    city: string;
    country: string;
  };
  bookingRooms?: BookingRoom[];
}

export interface CreateBookingRequest {
  hotelId: number;
  roomSelections: Array<{
    roomTypeId: number;
    quantity: number;
  }>;
  checkInDate: string;
  checkOutDate: string;
  specialRequests?: string;
}

export interface CreateBookingResponse {
  id: number;
  bookingNumber: string;
  hotelId: number;
  checkInDate: string;
  checkOutDate: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  hotel: {
    name: string;
    address: string;
    city: string;
  };
  bookingRooms: Array<{
    roomTypeId: number;
    pricePerNight: number;
    numberOfNights: number;
    totalPrice: number;
    roomType: {
      name: string;
      basePrice: number;
    };
  }>;
}

export interface PaymentRequest {
  paymentMethod: string;
}

export interface PaymentResponse {
  id: number;
  bookingNumber: string;
  paymentStatus: 'paid' | 'failed';
  status: string;
}

export const bookingsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUserBookings: builder.query<Booking[], void>({
      query: () => '/bookings/user',
      transformResponse: (response: { data: Booking[] }) => response.data,
      providesTags: (result) => {
        if (!result) return [{ type: 'Booking', id: 'LIST' }];
        return [
          { type: 'Booking', id: 'LIST' },
          ...result.map((booking) => ({ type: 'Booking' as const, id: booking.id })),
        ];
      },
    }),

    getHotelBookings: builder.query<Booking[], number>({
      query: (hotelId) => `/bookings/hotel/${hotelId}`,
      transformResponse: (response: { data: Booking[] }) => response.data,
      providesTags: (result, _error, hotelId) => [
        'Booking',
        { type: 'Booking', id: `HOTEL-${hotelId}` },
        ...(result ?? []).map((booking) => ({ type: 'Booking' as const, id: booking.id })),
      ],
    }),

    getBookingById: builder.query<Booking, number>({
      query: (id) => `/bookings/${id}`,
      transformResponse: (response: { data: Booking }) => response.data,
      providesTags: (_result, _error, id) => [{ type: 'Booking', id }],
    }),

    createBooking: builder.mutation<SharedBooking, CreateBookingRequest>({
      query: (body) => ({
        url: '/bookings',
        method: 'POST',
        body,
      }),
      transformResponse: (response: { data: SharedBooking }) => response.data,
      invalidatesTags: (_result, _error, { hotelId }) => [
        { type: 'Booking', id: 'LIST' },
        'Booking',
        { type: 'Hotel', id: hotelId },
      ],
    }),

    processPayment: builder.mutation<PaymentResponse, { id: number; paymentMethod: string }>({
      query: ({ id, paymentMethod }) => ({
        url: `/bookings/${id}/payment`,
        method: 'POST',
        body: { paymentMethod },
      }),
      transformResponse: (response: { data: PaymentResponse }) => response.data,
      invalidatesTags: (_result, _error, { id }) => [{ type: 'Booking', id }],
    }),

    cancelBooking: builder.mutation<PaymentResponse, number>({
      query: (id) => ({
        url: `/bookings/${id}/cancel`,
        method: 'PATCH',
      }),
      transformResponse: (response: { data: PaymentResponse }) => response.data,
      invalidatesTags: (_result, _error, id) => [{ type: 'Booking', id }],
    }),
  }),
});

export const {
  useGetUserBookingsQuery,
  useLazyGetUserBookingsQuery,
  useGetHotelBookingsQuery,
  useGetBookingByIdQuery,
  useCreateBookingMutation,
  useProcessPaymentMutation,
  useCancelBookingMutation,
} = bookingsApi;
