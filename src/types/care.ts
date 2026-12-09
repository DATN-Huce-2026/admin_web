import type { User } from "./user";

export interface PatientSummary {
  user: User;
  doctor_id: number | null;
}

export interface PatientProfile {
  patient_id: number;
  doctor_id: number | null;
  doctor_full_name: string | null;
  diagnosis: string | null;
  injury_history: string | null;
  treatment_goals: string | null;
  safety_notes: string | null;
}

export interface PatientProfileUpdate {
  doctor_id?: number | null;
  diagnosis?: string | null;
  injury_history?: string | null;
  treatment_goals?: string | null;
  safety_notes?: string | null;
}

export interface Prescription {
  id: number;
  patient_id: number;
  doctor_id: number;
  exercise_id: number;
  course_id: number | null;
  day_index: number | null;
  exercise_code: string;
  exercise_name: string;
  guide_url: string | null;
  guide_image_url: string | null;
  guide_video_url: string | null;
  target_reps: number;
  sets: number;
  rest_seconds: number;
  weekdays: number[];
  start_date: string;
  end_date: string;
  pass_score: number | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
}

export interface PlanItem {
  prescription: Prescription;
  status: "not_started" | "in_progress" | "completed";
  valid_reps: number;
  target_total_reps: number;
}

export interface DailyProgress {
  date: string;
  sessions: number;
  valid_reps: number;
  correct_reps: number;
  average_score: number | null;
}

export interface PatientReport {
  patient_id: number;
  from_date: string;
  to_date: string;
  total_sessions: number;
  valid_reps: number;
  correct_reps: number;
  correct_rate_percent: number | null;
  average_score: number | null;
  scheduled_exercises: number;
  completed_exercises: number;
  adherence_percent: number | null;
  error_types: Record<string, number>;
  body_parts: Record<string, number>;
  severities: Record<string, number>;
  daily: DailyProgress[];
}

export type SessionMode = "realtime" | "offline_video";
export type SessionStatus = "in_progress" | "processing" | "completed" | "failed";
export type ReviewStatus = "pending" | "reviewed";
export type ReviewResult = "passed" | "needs_retry";

export interface WorkoutSession {
  id: number;
  user_id: number;
  exercise_id: number | null;
  prescription_id: number | null;
  pass_score: number | null;
  expected_exercise_code: string | null;
  detected_exercise_code: string | null;
  mode: SessionMode;
  status: SessionStatus;
  score: number | null;
  is_correct: boolean | null;
  total_reps: number;
  valid_reps: number;
  correct_reps: number;
  wrong_exercise_reps: number;
  large_error_reps: number;
  needs_attention: boolean;
  errors_detail: Record<string, unknown>[];
  duration_seconds: number;
  video_url: string | null;
  error_message: string | null;
  notes: string | null;
  review_status: ReviewStatus | null;
  review_result: ReviewResult | null;
  reviewed_by_id: number | null;
  reviewed_at: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface WorkoutAttempt {
  id: number;
  session_id: number;
  attempt_index: number;
  duration_seconds: number;
  visible_ratio: number;
  skipped_reason: string | null;
  detected_exercise_code: string | null;
  exercise_name: string | null;
  exercise_confidence: number | null;
  verdict: string | null;
  passed: boolean | null;
  score: number | null;
  grade: string | null;
  correctness: number | null;
  quality: number | null;
  error_type: string | null;
  body_part: string | null;
  severity: string | null;
  error_detail: Record<string, unknown> | null;
  warnings: string[];
  raw_assessment: Record<string, unknown> | null;
  created_at: string;
}

export interface WorkoutSessionDetail extends WorkoutSession {
  attempts: WorkoutAttempt[];
}

export interface SessionVideoUrl {
  video_url: string;
  expires_in: number | null;
  storage_backend: string;
}

export interface SessionReviewRequest {
  result: ReviewResult;
  comment: string | null;
}

export interface ReviewQueueItem {
  session: WorkoutSession;
  patient_id: number;
  patient_full_name: string;
  exercise_name: string | null;
  course_id: number | null;
  course_name: string | null;
  day_index: number | null;
  scheduled_date: string | null;
}

export interface ListReviewQueueParams {
  review_status?: ReviewStatus;
  patient_id?: number;
  skip?: number;
  limit?: number;
}
