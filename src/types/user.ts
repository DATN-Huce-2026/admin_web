export type UserRole = "admin" | "doctor" | "patient";

export interface User {
  id: number;
  username: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_by_id: number | null;
  created_at: string;
}

export interface UserCreateRequest {
  username: string;
  full_name: string;
  password: string;
  role: UserRole;
}

export interface UserStatusUpdateRequest {
  is_active: boolean;
}

export interface ListUsersParams {
  skip?: number;
  limit?: number;
  role?: UserRole;
}
