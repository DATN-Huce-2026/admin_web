import type {
  Course,
  CourseCreateRequest,
  CourseExerciseInput,
  CourseUpdateRequest,
} from "../types/course";
import { axiosClient } from "./axiosClient";

export const coursesApi = {
  async listByPatient(patientId: number): Promise<Course[]> {
    const { data } = await axiosClient.get<Course[]>(`/api/patients/${patientId}/courses`);
    return data;
  },

  async get(courseId: number): Promise<Course> {
    const { data } = await axiosClient.get<Course>(`/api/courses/${courseId}`);
    return data;
  },

  async create(payload: CourseCreateRequest): Promise<Course> {
    const { data } = await axiosClient.post<Course>("/api/courses", payload);
    return data;
  },

  async update(courseId: number, payload: CourseUpdateRequest): Promise<Course> {
    const { data } = await axiosClient.patch<Course>(`/api/courses/${courseId}`, payload);
    return data;
  },

  async replaceDay(
    courseId: number,
    day: number,
    exercises: CourseExerciseInput[],
  ): Promise<Course> {
    const { data } = await axiosClient.put<Course>(`/api/courses/${courseId}/days/${day}`, {
      exercises,
    });
    return data;
  },

  async cancel(courseId: number): Promise<Course> {
    const { data } = await axiosClient.post<Course>(`/api/courses/${courseId}/cancel`);
    return data;
  },
};
