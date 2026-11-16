import type {
  Exercise,
  ExerciseCreateRequest,
  ExerciseUpdateRequest,
  ListExercisesParams,
} from "../types/exercise";
import { axiosClient } from "./axiosClient";

const DEFAULT_LIST_LIMIT = 200;

export const exercisesApi = {
  async list(params?: ListExercisesParams): Promise<Exercise[]> {
    const { data } = await axiosClient.get<Exercise[]>("/api/exercises", {
      params: { limit: DEFAULT_LIST_LIMIT, ...params },
    });
    return data;
  },

  async create(payload: ExerciseCreateRequest): Promise<Exercise> {
    const { data } = await axiosClient.post<Exercise>("/api/exercises", payload);
    return data;
  },

  async update(exerciseId: number, payload: ExerciseUpdateRequest): Promise<Exercise> {
    const { data } = await axiosClient.patch<Exercise>(`/api/exercises/${exerciseId}`, payload);
    return data;
  },
};
