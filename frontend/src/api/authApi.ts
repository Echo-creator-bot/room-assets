import { http } from "./http";

export interface AuthUserDto {
  id: string;
  login: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  occupation?: string | null;
  locale?: string;
  theme?: string;
  emailVerified?: boolean;
}

export async function register(payload: {
  login: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  occupation?: string;
}): Promise<AuthUserDto> {
  const { data } = await http.post<AuthUserDto>("/auth/register", payload);
  return data;
}

export async function login(payload: {
  login: string;
  password: string;
}): Promise<AuthUserDto> {
  const { data } = await http.post<AuthUserDto>("/auth/login", payload);
  return data;
}

export async function fetchMe(id: string): Promise<AuthUserDto> {
  const { data } = await http.get<AuthUserDto>(`/auth/me/${id}`);
  return data;
}

export async function updateUser(
  id: string,
  payload: {
    firstName?: string;
    lastName?: string;
    occupation?: string;
    locale?: string;
    theme?: string;
  }
): Promise<AuthUserDto> {
  const { data } = await http.patch<AuthUserDto>(`/users/${id}`, payload);
  return data;
}