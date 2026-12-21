import { http } from "./http";

export async function fetchFavorites(userId: string): Promise<string[]> {
  const { data } = await http.get<string[]>(`/users/${userId}/favorites`);
  return data;
}

export async function addFavorite(userId: string, roomId: string): Promise<void> {
  await http.post(`/users/${userId}/favorites/${roomId}`);
}

export async function removeFavorite(userId: string, roomId: string): Promise<void> {
  await http.delete(`/users/${userId}/favorites/${roomId}`);
}