import type {
  PatientProfile,
  PatientProfileUpdate,
  PatientReport,
  PatientSummary,
  Prescription,
  PrescriptionCreateRequest,
  PrescriptionUpdateRequest,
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

  async listPrescriptions(patientId: number): Promise<Prescription[]> {
    const { data } = await axiosClient.get<Prescription[]>(
      `/api/patients/${patientId}/prescriptions`,
    );
    return data;
  },

  async createPrescription(payload: PrescriptionCreateRequest): Promise<Prescription> {
    const { data } = await axiosClient.post<Prescription>("/api/prescriptions", payload);
    return data;
  },

  async updatePrescription(
    prescriptionId: number,
    payload: PrescriptionUpdateRequest,
  ): Promise<Prescription> {
    const { data } = await axiosClient.patch<Prescription>(
      `/api/prescriptions/${prescriptionId}`,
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

  async updateSessionNotes(sessionId: number, notes: string | null): Promise<WorkoutSession> {
    const { data } = await axiosClient.patch<WorkoutSession>(
      `/api/sessions/${sessionId}/notes`,
      { notes },
    );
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
