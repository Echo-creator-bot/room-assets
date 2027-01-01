import { http } from "./http";

export type RoomStatus = "available" | "booked" | "maintenance";

export interface RoomDto {
  id: string;
  code: string;
  name: string;
  nameEn?: string | null;
  capacity: number;
  equipment: string[];
  equipmentEn?: string[];
  status: RoomStatus;
}

export interface RoomsResponseDto {
  items: RoomDto[];
  page: number;
  total: number;
}

export async function fetchRooms(page = 1): Promise<RoomsResponseDto> {
  const { data } = await http.get<RoomsResponseDto>("/rooms", { params: { page } });
  return data;
}

export async function createRoom(payload: {
  code: string;
  name: string;
  nameEn?: string;
  capacity: number;
  equipment?: string[];
  equipmentEn?: string[];
  status?: string;
}): Promise<RoomDto> {
  const { data } = await http.post<RoomDto>("/rooms", payload);
  return data;
}

export async function updateRoom(
  id: string,
  payload: {
    code?: string;
    name?: string;
    nameEn?: string;
    capacity?: number;
    equipment?: string[];
    equipmentEn?: string[];
    status?: string;
  }
): Promise<RoomDto> {
  const { data } = await http.patch<RoomDto>(`/rooms/${id}`, payload);
  return data;
}

export async function deleteRoom(id: string): Promise<void> {
  await http.delete(`/rooms/${id}`);
}