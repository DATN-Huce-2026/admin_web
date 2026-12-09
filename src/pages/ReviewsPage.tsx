import { ReloadOutlined } from "@ant-design/icons";
import { App, Button, Card, Segmented, Space, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";

import { careApi } from "../api/careApi";
import { extractApiErrorMessage } from "../api/axiosClient";
import { PageHeader } from "../components/PageHeader";
import { ReviewStatusTag } from "../components/sessions/ReviewStatusTag";
import { SessionDetailDrawer } from "../components/sessions/SessionDetailDrawer";
import type { ReviewQueueItem, ReviewStatus } from "../types/care";
import { formatDate, formatDateTime } from "../utils/formatters";
import { SESSION_STATUS_META } from "../utils/statusLabels";

const QUEUE_LIMIT = 200;

export function ReviewsPage() {
  const { message } = App.useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [reviewStatus, setReviewStatus] = useState<ReviewStatus>("pending");
  const [rows, setRows] = useState<ReviewQueueItem[]>([]);
  const [loading, setLoading] = useState(false);
  const sessionParam = Number(searchParams.get("session")) || null;
  const [sessionId, setSessionId] = useState<number | null>(sessionParam);

  useEffect(() => {
    if (sessionParam) {
      setSessionId(sessionParam);
    }
  }, [sessionParam]);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await careApi.listReviewQueue({ review_status: reviewStatus, limit: QUEUE_LIMIT }));
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể tải danh sách video."));
    } finally {
      setLoading(false);
    }
  }, [message, reviewStatus]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const closeDrawer = () => {
    setSessionId(null);
    if (searchParams.has("session")) {
      searchParams.delete("session");
      setSearchParams(searchParams, { replace: true });
    }
  };

  const columns: ColumnsType<ReviewQueueItem> = [
    {
      title: "Nộp lúc",
      key: "created_at",
      width: 160,
      render: (_, row) => formatDateTime(row.session.created_at),
    },
    {
      title: "Bệnh nhân",
      key: "patient",
      width: 200,
      render: (_, row) => (
        <Link
          to={`/patients/${row.patient_id}?tab=courses${row.course_id ? `&course=${row.course_id}` : ""}`}
          state={{ patientName: row.patient_full_name }}
        >
          {row.patient_full_name}
        </Link>
      ),
    },
    {
      title: "Bài tập",
      key: "exercise",
      render: (_, row) => row.exercise_name ?? row.session.detected_exercise_code ?? "—",
    },
    {
      title: "Khóa học",
      key: "course",
      width: 220,
      render: (_, row) =>
        row.course_name ? (
          <Space direction="vertical" size={0}>
            <span>{row.course_name}</span>
            <Typography.Text type="secondary">
              Ngày {row.day_index}
              {row.scheduled_date ? ` · ${formatDate(row.scheduled_date)}` : ""}
            </Typography.Text>
          </Space>
        ) : (
          <Typography.Text type="secondary">Tập tự do</Typography.Text>
        ),
    },
    {
      title: "Kết quả AI",
      key: "score",
      width: 170,
      render: (_, row) => (
        <Space size={4} wrap>
          {row.session.status === "failed" ? (
            <Tag color={SESSION_STATUS_META.failed.color}>{SESSION_STATUS_META.failed.label}</Tag>
          ) : (
            <span>{row.session.score === null ? "—" : `${row.session.score.toFixed(1)} điểm`}</span>
          )}
          {row.session.needs_attention && <Tag color="red">Cần chú ý</Tag>}
        </Space>
      ),
    },
    {
      title: "Rep hợp lệ",
      key: "reps",
      width: 100,
      render: (_, row) => `${row.session.valid_reps}/${row.session.total_reps}`,
    },
    {
      title: "Kết luận",
      key: "review",
      width: 130,
      render: (_, row) => (
        <ReviewStatusTag status={row.session.review_status} result={row.session.review_result} />
      ),
    },
    {
      title: "",
      key: "action",
      width: 130,
      render: (_, row) => (
        <Button
          size="small"
          type={reviewStatus === "pending" ? "primary" : "default"}
          onClick={() => setSessionId(row.session.id)}
        >
          {reviewStatus === "pending" ? "Xem & đánh giá" : "Xem"}
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Đánh giá video"
        subtitle="Video bệnh nhân đã nộp và đã được AI chấm. Video cần chú ý được xếp lên đầu."
        extra={
          <Button icon={<ReloadOutlined />} onClick={() => void loadQueue()} loading={loading}>
            Làm mới
          </Button>
        }
      />
      <Card>
        <Segmented<ReviewStatus>
          style={{ marginBottom: 16 }}
          value={reviewStatus}
          onChange={setReviewStatus}
          options={[
            { label: "Chờ đánh giá", value: "pending" },
            { label: "Đã đánh giá", value: "reviewed" },
          ]}
        />
        <Table<ReviewQueueItem>
          rowKey={(row) => row.session.id}
          columns={columns}
          dataSource={rows}
          loading={loading}
          pagination={{ pageSize: 20 }}
          scroll={{ x: 1150 }}
          locale={{
            emptyText:
              reviewStatus === "pending" ? "Không có video nào chờ đánh giá" : "Chưa có video nào được đánh giá",
          }}
        />
      </Card>
      <SessionDetailDrawer
        sessionId={sessionId}
        onClose={closeDrawer}
        onReviewed={() => void loadQueue()}
      />
    </div>
  );
}
