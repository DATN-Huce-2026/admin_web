import type {
  ListUsersParams,
  User,
  UserCreateRequest,
  UserStatusUpdateRequest,
} from "../types/user";
import { axiosClient } from "./axiosClient";

const DEFAULT_LIST_LIMIT = 200;

export const usersApi = {
  async list(params?: ListUsersParams): Promise<User[]> {
    const { data } = await axiosClient.get<User[]>("/api/users", {
      params: { limit: DEFAULT_LIST_LIMIT, ...params },
    });
    return data;
  },

  async create(payload: UserCreateRequest): Promise<User> {
    const { data } = await axiosClient.post<User>("/api/users", payload);
    return data;
  },

  async updateStatus(userId: number, payload: UserStatusUpdateRequest): Promise<User> {
    const { data } = await axiosClient.patch<User>(`/api/users/${userId}/status`, payload);
    return data;
  },
};
