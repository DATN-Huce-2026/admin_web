import {
  Alert,
  App,
  Button,
  Card,
  Descriptions,
  Drawer,
  Input,
  Radio,
  Table,
  Tag,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import { useEffect, useState } from "react";

import { careApi } from "../../api/careApi";
import { extractApiErrorMessage } from "../../api/axiosClient";
import type {
  ReviewResult,
  WorkoutAttempt,
  WorkoutSession,
  WorkoutSessionDetail,
} from "../../types/care";
import { formatDateTime } from "../../utils/formatters";
import { SESSION_STATUS_META } from "../../utils/statusLabels";
import { ReviewStatusTag } from "./ReviewStatusTag";

const WRONG_EXERCISE = "WrongExercise";

function attemptTag(attempt: WorkoutAttempt) {
  if (attempt.skipped_reason || attempt.passed === null) {
    return <Tag>{attempt.skipped_reason ?? "Chưa chấm"}</Tag>;
  }
  if (attempt.passed) {
    return <Tag color="success">{attempt.verdict ?? "Đúng"}</Tag>;
  }
  if (attempt.error_type === WRONG_EXERCISE) {
    return <Tag color="orange">Sai bài</Tag>;
  }
  return <Tag color="error">{attempt.verdict ?? "Sai"}</Tag>;
}

const attemptColumns: ColumnsType<WorkoutAttempt> = [
  { title: "Rep", dataIndex: "attempt_index", width: 70 },
  {
    title: "Bài nhận diện",
    dataIndex: "detected_exercise_code",
    width: 130,
    render: (value: string | null) => value ?? "—",
  },
  {
    title: "Kết quả",
    key: "verdict",
    width: 150,
    render: (_, row) => attemptTag(row),
  },
  {
    title: "Điểm",
    dataIndex: "score",
    width: 90,
    render: (value: number | null) => (value === null ? "—" : value.toFixed(1)),
  },
  {
    title: "Lỗi",
    key: "error",
    render: (_, row) => {
      const detailMessage = row.error_detail?.message ?? row.error_detail?.description;
      return typeof detailMessage === "string" ? detailMessage : row.error_type ?? "—";
    },
  },
];

interface SessionDetailDrawerProps {
  sessionId: number | null;
  onClose: () => void;
  onReviewed?: (session: WorkoutSession) => void;
}

export function SessionDetailDrawer({ sessionId, onClose, onReviewed }: SessionDetailDrawerProps) {
  const { message } = App.useApp();
  const [detail, setDetail] = useState<WorkoutSessionDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    return () => {
      if (videoUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(videoUrl);
      }
    };
  }, [videoUrl]);

  useEffect(() => {
    setDetail(null);
    setVideoUrl(null);
    if (sessionId === null) {
      return;
    }
    let cancelled = false;
    setLoading(true);
    careApi
      .getSession(sessionId)
      .then((session) => {
        if (cancelled) {
          return;
        }
        setDetail(session);
        setResult(session.review_result);
        setComment(session.notes ?? "");
      })
      .catch((error) => {
        if (!cancelled) {
          message.error(extractApiErrorMessage(error, "Không thể tải chi tiết buổi tập."));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [message, sessionId]);

  const loadVideo = async () => {
    if (!detail) {
      return;
    }
    setVideoLoading(true);
    try {
      const link = await careApi.getSessionVideoUrl(detail.id);
      if (link.storage_backend === "local") {
        const video = await careApi.getSessionVideoBlob(detail.id);
        setVideoUrl(URL.createObjectURL(video));
      } else {
        setVideoUrl(link.video_url);
      }
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể tải video buổi tập."));
    } finally {
      setVideoLoading(false);
    }
  };

  const saveReview = async () => {
    if (!detail || !result) {
      message.warning("Chọn kết luận Đạt hoặc Cần tập lại.");
      return;
    }
    setSaving(true);
    try {
      const updated = await careApi.reviewSession(detail.id, {
        result,
        comment: comment.trim() || null,
      });
      setDetail((current) => (current ? { ...current, ...updated } : current));
      message.success("Đã lưu kết luận.");
      onReviewed?.(updated);
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể lưu kết luận."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      title={detail ? `Buổi tập #${detail.id}` : "Chi tiết buổi tập"}
      open={sessionId !== null}
      onClose={onClose}
      size={850}
      loading={loading}
    >
      {detail && (
        <>
          <Descriptions bordered size="small" column={{ xs: 1, md: 2 }}>
            <Descriptions.Item label="Thời điểm">{formatDateTime(detail.created_at)}</Descriptions.Item>
            <Descriptions.Item label="Trạng thái">
              <Tag color={SESSION_STATUS_META[detail.status].color}>
                {SESSION_STATUS_META[detail.status].label}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Bài tập">
              {detail.expected_exercise_code ?? detail.detected_exercise_code ?? "Tự do"}
            </Descriptions.Item>
            <Descriptions.Item label="Điểm AI">
              {detail.score === null ? "—" : detail.score.toFixed(1)}
            </Descriptions.Item>
            <Descriptions.Item label="Rep hợp lệ">
              {detail.valid_reps}/{detail.total_reps}
            </Descriptions.Item>
            <Descriptions.Item label="Rep sai bài / lỗi nặng">
              {detail.wrong_exercise_reps} / {detail.large_error_reps}
            </Descriptions.Item>
            <Descriptions.Item label="Đánh giá">
              <ReviewStatusTag status={detail.review_status} result={detail.review_result} />
            </Descriptions.Item>
            <Descriptions.Item label="Đánh giá lúc">
              {detail.reviewed_at ? formatDateTime(detail.reviewed_at) : "—"}
            </Descriptions.Item>
          </Descriptions>
          {detail.needs_attention && (
            <Alert
              type="warning"
              showIcon
              style={{ marginTop: 12 }}
              message="Buổi tập cần chú ý: điểm thấp hoặc nhiều rep lỗi nặng."
            />
          )}
          {detail.error_message && (
            <Typography.Paragraph type="danger" style={{ marginTop: 12 }}>
              {detail.error_message}
            </Typography.Paragraph>
          )}
          {detail.video_url && (
            <Card
              size="small"
              title="Video buổi tập"
              extra={
                <Button size="small" loading={videoLoading} onClick={() => void loadVideo()}>
                  {videoUrl ? "Tải lại video" : "Xem video"}
                </Button>
              }
              style={{ marginTop: 16 }}
            >
              {videoUrl ? (
                <video controls src={videoUrl} style={{ display: "block", width: "100%" }} />
              ) : (
                <Typography.Text type="secondary">Video được tải khi bấm “Xem video”.</Typography.Text>
              )}
            </Card>
          )}
          <Table<WorkoutAttempt>
            style={{ marginTop: 20 }}
            rowKey="id"
            title={() => "Kết quả từng rep"}
            columns={attemptColumns}
            dataSource={detail.attempts}
            pagination={false}
            scroll={{ x: 700 }}
            expandable={{
              expandedRowRender: (attempt) =>
                attempt.warnings.length ? (
                  <ul>{attempt.warnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul>
                ) : (
                  <Typography.Text type="secondary">Không có cảnh báo.</Typography.Text>
                ),
            }}
          />
          {detail.review_status !== null ? (
            <Card size="small" title="Kết luận của bác sĩ" style={{ marginTop: 20 }}>
              <Radio.Group
                value={result}
                onChange={(event) => setResult(event.target.value as ReviewResult)}
                options={[
                  { label: "Đạt", value: "passed" },
                  { label: "Cần tập lại", value: "needs_retry" },
                ]}
                optionType="button"
                buttonStyle="solid"
              />
              <Input.TextArea
                rows={4}
                style={{ marginTop: 12 }}
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Nhận xét chuyên môn cho bệnh nhân..."
              />
              <Button
                type="primary"
                style={{ marginTop: 12 }}
                loading={saving}
                onClick={() => void saveReview()}
              >
                {detail.review_status === "reviewed" ? "Cập nhật kết luận" : "Lưu kết luận"}
              </Button>
            </Card>
          ) : (
            <Typography.Paragraph type="secondary" style={{ marginTop: 20 }}>
              {detail.mode === "realtime"
                ? "Buổi tập realtime không có bước bác sĩ đánh giá."
                : "Video đang được AI chấm, chưa thể đánh giá."}
            </Typography.Paragraph>
          )}
        </>
      )}
    </Drawer>
  );
}
