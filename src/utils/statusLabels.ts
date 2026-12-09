import type { ReviewResult, SessionStatus } from "../types/care";
import type { CourseItemStatus, CourseStatus } from "../types/course";

interface TagMeta {
  label: string;
  color: string;
}

export const SESSION_STATUS_META: Record<SessionStatus, TagMeta> = {
  in_progress: { label: "Đang tập", color: "processing" },
  processing: { label: "Đang xử lý", color: "processing" },
  completed: { label: "Hoàn tất", color: "success" },
  failed: { label: "Thất bại", color: "error" },
};

export const REVIEW_RESULT_META: Record<ReviewResult, TagMeta> = {
  passed: { label: "Đạt", color: "success" },
  needs_retry: { label: "Cần tập lại", color: "warning" },
};

export const COURSE_STATUS_META: Record<CourseStatus, TagMeta> = {
  active: { label: "Đang tập", color: "processing" },
  completed: { label: "Đã kết thúc", color: "success" },
  cancelled: { label: "Đã huỷ", color: "default" },
};

export const COURSE_ITEM_STATUS_META: Record<CourseItemStatus, TagMeta> = {
  upcoming: { label: "Chưa tới", color: "default" },
  not_started: { label: "Chưa tập", color: "blue" },
  in_progress: { label: "Đang tập", color: "processing" },
  completed: { label: "Hoàn thành", color: "success" },
  missed: { label: "Bỏ lỡ", color: "error" },
  cancelled: { label: "Đã huỷ", color: "default" },
};
