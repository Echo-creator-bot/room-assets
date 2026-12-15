import { http } from "./http";

export interface BookingDto {
  id: string;
  roomId: string;
  userId: string;
  startTime: string;
  endTime: string;
  room?: {
    id: string;
    code: string;
    name: string;
  };
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    login: string;
  };
}

export interface BookingsResponseDto {
  items: BookingDto[];
  page: number;
  total: number;
}

export async function fetchBookings(page = 1): Promise<BookingsResponseDto> {
  const { data } = await http.get<BookingsResponseDto>("/bookings", { params: { page } });
  return data;
}

export async function createBooking(payload: {
  roomId: string;
  userId: string;
  startTime: string;
  endTime: string;
}): Promise<BookingDto> {
  const { data } = await http.post<BookingDto>("/bookings", payload);
  return data;
}

export async function deleteBooking(id: string): Promise<void> {
  await http.delete(`/bookings/${id}`);
}
export async function updateBooking(
  id: string,
  payload: {
    userName?: string;
    startTime?: string;
    endTime?: string;
  }
): Promise<BookingDto> {
  const { data } = await http.patch<BookingDto>(`/bookings/${id}`, payload);
  return data;
}