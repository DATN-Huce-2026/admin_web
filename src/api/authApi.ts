import type { LoginRequest, TokenResponse } from "../types/auth";
import type { User } from "../types/user";
import { axiosClient } from "./axiosClient";

export const authApi = {
  async login(payload: LoginRequest): Promise<TokenResponse> {
    const { data } = await axiosClient.post<TokenResponse>("/api/auth/login", payload);
    return data;
  },

  async getMe(): Promise<User> {
    const { data } = await axiosClient.get<User>("/api/auth/me");
    return data;
  },
};

