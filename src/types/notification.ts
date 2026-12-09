export type NotificationType =
  | "course_assigned"
  | "course_cancelled"
  | "daily_reminder"
  | "ai_result_ready"
  | "ai_result_failed"
  | "session_reviewed"
  | "video_submitted"
  | "video_needs_attention"
  | "session_missed";

export interface AppNotification {
  id: number;
  type: NotificationType | string;
  title: string;
  body: string;
  data: {
    session_id?: number;
    patient_id?: number;
    course_id?: number | null;
    day_index?: number | null;
    date?: string;
    review_result?: string;
  };
  read_at: string | null;
  created_at: string;
}
