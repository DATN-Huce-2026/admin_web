import { Tag } from "antd";

import type { ReviewResult, ReviewStatus } from "../../types/care";
import { REVIEW_RESULT_META } from "../../utils/statusLabels";

interface ReviewStatusTagProps {
  status: ReviewStatus | null;
  result: ReviewResult | null;
}

export function ReviewStatusTag({ status, result }: ReviewStatusTagProps) {
  if (status === "reviewed" && result) {
    const meta = REVIEW_RESULT_META[result];
    return <Tag color={meta.color}>{meta.label}</Tag>;
  }
  if (status === "pending") {
    return <Tag color="gold">Chờ đánh giá</Tag>;
  }
  return <span>—</span>;
}
