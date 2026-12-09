import type { ReviewResult, ReviewStatus, SessionStatus } from "./care";

export type CourseStatus = "active" | "completed" | "cancelled";

export type CourseItemStatus =
  | "upcoming"
  | "not_started"
  | "in_progress"
  | "completed"
  | "missed"
  | "cancelled";

export interface CourseExerciseInput {
  exercise_id: number;
  target_reps: number;
  pass_score?: number | null;
  notes?: string | null;
}

export interface CourseDayInput {
  day: number;
  exercises: CourseExerciseInput[];
}

export interface CourseCreateRequest {
  patient_id: number;
  name: string;
  start_date: string;
  notes: string | null;
  days: CourseDayInput[];
}

export interface CourseUpdateRequest {
  name?: string;
  notes?: string | null;
}

export interface CourseSessionBrief {
  id: number;
  status: SessionStatus;
  score: number | null;
  valid_reps: number;
  correct_reps: number;
  needs_attention: boolean;
  review_status: ReviewStatus | null;
  review_result: ReviewResult | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface CourseItem {
  prescription_id: number;
  exercise_id: number;
  exercise_code: string;
  exercise_name: string;
  guide_url: string | null;
  guide_image_url: string | null;
  guide_video_url: string | null;
  target_reps: number;
  pass_score: number | null;
  notes: string | null;
  status: CourseItemStatus;
  valid_reps: number;
  sessions: CourseSessionBrief[];
}

export interface CourseDay {
  day: number;
  date: string;
  status: CourseItemStatus;
  items: CourseItem[];
}

export interface Course {
  id: number;
  patient_id: number;
  doctor_id: number | null;
  doctor_full_name: string | null;
  name: string;
  notes: string | null;
  start_date: string;
  end_date: string;
  status: CourseStatus;
  total_days: number;
  current_day: number | null;
  total_items: number;
  completed_items: number;
  missed_items: number;
  cancelled_at: string | null;
  created_at: string;
  days: CourseDay[];
}
