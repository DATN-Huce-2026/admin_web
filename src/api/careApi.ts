import type {
  ListReviewQueueParams,
  PatientProfile,
  PatientProfileUpdate,
  PatientReport,
  PatientSummary,
  ReviewQueueItem,
  SessionReviewRequest,
  SessionVideoUrl,
  WorkoutSession,
  WorkoutSessionDetail,
} from "../types/care";
import { axiosClient } from "./axiosClient";

export interface ListPatientsParams {
  search?: string;
  skip?: number;
  limit?: number;
}

export const careApi = {
  async listPatients(params?: ListPatientsParams): Promise<PatientSummary[]> {
    const { data } = await axiosClient.get<PatientSummary[]>("/api/patients", { params });
    return data;
  },

  async getPatientProfile(patientId: number): Promise<PatientProfile> {
    const { data } = await axiosClient.get<PatientProfile>(
      `/api/patients/${patientId}/profile`,
    );
    return data;
  },

  async updatePatientProfile(
    patientId: number,
    payload: PatientProfileUpdate,
  ): Promise<PatientProfile> {
    const { data } = await axiosClient.patch<PatientProfile>(
      `/api/patients/${patientId}/profile`,
      payload,
    );
    return data;
  },

  async listPatientSessions(
    patientId: number,
    params?: { skip?: number; limit?: number },
  ): Promise<WorkoutSession[]> {
    const { data } = await axiosClient.get<WorkoutSession[]>(
      `/api/patients/${patientId}/sessions`,
      { params },
    );
    return data;
  },

  async getSession(sessionId: number): Promise<WorkoutSessionDetail> {
    const { data } = await axiosClient.get<WorkoutSessionDetail>(
      `/api/sessions/${sessionId}`,
    );
    return data;
  },

  async getSessionVideoUrl(sessionId: number): Promise<SessionVideoUrl> {
    const { data } = await axiosClient.get<SessionVideoUrl>(
      `/api/sessions/${sessionId}/video-url`,
    );
    return data;
  },

  async getSessionVideoBlob(sessionId: number): Promise<Blob> {
    const { data } = await axiosClient.get<Blob>(`/api/sessions/${sessionId}/video`, {
      responseType: "blob",
    });
    return data;
  },

  async reviewSession(sessionId: number, payload: SessionReviewRequest): Promise<WorkoutSession> {
    const { data } = await axiosClient.put<WorkoutSession>(
      `/api/sessions/${sessionId}/review`,
      payload,
    );
    return data;
  },

  async listReviewQueue(params?: ListReviewQueueParams): Promise<ReviewQueueItem[]> {
    const { data } = await axiosClient.get<ReviewQueueItem[]>("/api/sessions/reviews", {
      params,
    });
    return data;
  },

  async getPatientReport(
    patientId: number,
    from: string,
    to: string,
  ): Promise<PatientReport> {
    const { data } = await axiosClient.get<PatientReport>(
      `/api/patients/${patientId}/report`,
      { params: { from, to } },
    );
    return data;
  },
};
