import {
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Descriptions,
  Drawer,
  Empty,
  Input,
  Row,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs, { type Dayjs } from "dayjs";
import { useCallback, useEffect, useState } from "react";

import { careApi } from "../../api/careApi";
import { extractApiErrorMessage } from "../../api/axiosClient";
import type {
  PatientReport,
  WorkoutAttempt,
  WorkoutSession,
  WorkoutSessionDetail,
} from "../../types/care";
import { formatDateTime } from "../../utils/formatters";

const STATUS_META: Record<WorkoutSession["status"], { label: string; color: string }> = {
  in_progress: { label: "Đang tập", color: "processing" },
  processing: { label: "Đang xử lý", color: "processing" },
  completed: { label: "Hoàn tất", color: "success" },
  failed: { label: "Thất bại", color: "error" },
};

interface PatientProgressPanelProps {
  patientId: number;
}

export function PatientProgressPanel({ patientId }: PatientProgressPanelProps) {
  const { message } = App.useApp();
  const [from, setFrom] = useState<Dayjs>(dayjs().subtract(29, "day").startOf("day"));
  const [to, setTo] = useState<Dayjs>(dayjs().startOf("day"));
  const [report, setReport] = useState<PatientReport | null>(null);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<WorkoutSessionDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    return () => {
      if (videoUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(videoUrl);
      }
    };
  }, [videoUrl]);

  const loadProgress = useCallback(async () => {
    if (to.diff(from, "day") > 92 || to.isBefore(from, "day")) {
      message.error("Chọn khoảng ngày hợp lệ, tối đa 93 ngày.");
      return;
    }
    setLoading(true);
    try {
      const [summary, rows] = await Promise.all([
        careApi.getPatientReport(patientId, from.format("YYYY-MM-DD"), to.format("YYYY-MM-DD")),
        careApi.listPatientSessions(patientId, { skip: 0, limit: 200 }),
      ]);
      setReport(summary);
      setSessions(rows);
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể tải tiến độ bệnh nhân."));
    } finally {
      setLoading(false);
    }
  }, [from, message, patientId, to]);

  useEffect(() => {
    void loadProgress();
  }, [loadProgress]);

  const openSession = async (session: WorkoutSession) => {
    setDetailLoading(true);
    setDetail(null);
    setVideoUrl(null);
    try {
      const result = await careApi.getSession(session.id);
      setDetail(result);
      setNotes(result.notes ?? "");
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể tải chi tiết buổi tập."));
    } finally {
      setDetailLoading(false);
    }
  };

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

  const saveNotes = async () => {
    if (!detail) {
      return;
    }
    setSavingNotes(true);
    try {
      const updated = await careApi.updateSessionNotes(detail.id, notes.trim() || null);
      setDetail((current) => (current ? { ...current, notes: updated.notes } : current));
      setSessions((current) =>
        current.map((item) => (item.id === updated.id ? { ...item, notes: updated.notes } : item)),
      );
      message.success("Đã lưu ghi chú cho buổi tập.");
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể lưu ghi chú."));
    } finally {
      setSavingNotes(false);
    }
  };

  const sessionColumns: ColumnsType<WorkoutSession> = [
    {
      title: "Thời điểm",
      dataIndex: "created_at",
      width: 180,
      render: (value: string) => formatDateTime(value),
    },
    {
      title: "Bài tập",
      key: "exercise",
      render: (_, row) => row.expected_exercise_code ?? row.detected_exercise_code ?? "Tự do",
    },
    {
      title: "Chế độ",
      dataIndex: "mode",
      width: 130,
      render: (mode: WorkoutSession["mode"]) => (mode === "realtime" ? "Realtime" : "Video"),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      width: 130,
      render: (status: WorkoutSession["status"]) => {
        const meta = STATUS_META[status];
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: "Điểm",
      dataIndex: "score",
      width: 90,
      render: (score: number | null) => (score === null ? "—" : score.toFixed(1)),
    },
    {
      title: "Rep hợp lệ",
      key: "reps",
      width: 120,
      render: (_, row) => `${row.valid_reps}/${row.total_reps}`,
    },
    {
      title: "",
      key: "details",
      width: 110,
      render: (_, row) => <Button size="small" onClick={() => void openSession(row)}>Chi tiết</Button>,
    },
  ];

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
      dataIndex: "verdict",
      width: 130,
      render: (value: string | null, row) => (
        <Tag color={row.passed === true ? "success" : row.passed === false ? "error" : "default"}>
          {value ?? row.skipped_reason ?? "Chưa chấm"}
        </Tag>
      ),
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
        const detailMessage = row.error_detail?.message;
        return typeof detailMessage === "string" ? detailMessage : row.error_type ?? "—";
      },
    },
  ];

  const errorRows = (map: Record<string, number>) =>
    Object.entries(map).map(([name, count]) => ({ key: name, name, count }));

  return (
    <div>
      <Card
        title="Báo cáo tiến độ"
        extra={
          <Space wrap>
            <DatePicker.RangePicker
              value={[from, to]}
              format="DD/MM/YYYY"
              onChange={(dates) => {
                if (dates?.[0] && dates[1]) {
                  setFrom(dates[0].startOf("day"));
                  setTo(dates[1].startOf("day"));
                }
              }}
            />
            <Button type="primary" onClick={() => void loadProgress()} loading={loading}>
              Tải báo cáo
            </Button>
          </Space>
        }
      >
        {report ? (
          <>
            <Row gutter={[16, 16]}>
              <Col xs={12} md={6}><Statistic title="Buổi tập hoàn tất" value={report.total_sessions} /></Col>
              <Col xs={12} md={6}><Statistic title="Rep hợp lệ" value={report.valid_reps} /></Col>
              <Col xs={12} md={6}>
                <Statistic
                  title="Tỷ lệ đúng"
                  value={report.correct_rate_percent ?? "—"}
                  suffix={report.correct_rate_percent === null ? undefined : "%"}
                  precision={1}
                />
              </Col>
              <Col xs={12} md={6}>
                <Statistic
                  title="Tuân thủ phác đồ"
                  value={report.adherence_percent ?? "—"}
                  suffix={report.adherence_percent === null ? undefined : "%"}
                  precision={1}
                />
              </Col>
            </Row>

            <Descriptions size="small" style={{ marginTop: 20 }} column={{ xs: 1, md: 3 }}>
              <Descriptions.Item label="Điểm trung bình">
                {report.average_score === null ? "—" : report.average_score.toFixed(1)}
              </Descriptions.Item>
              <Descriptions.Item label="Rep đúng">
                {report.correct_reps}/{report.valid_reps}
              </Descriptions.Item>
              <Descriptions.Item label="Bài theo lịch hoàn tất">
                {report.completed_exercises}/{report.scheduled_exercises}
              </Descriptions.Item>
            </Descriptions>

            <Table
              style={{ marginTop: 20 }}
              rowKey="date"
              size="small"
              title={() => "Tiến độ theo ngày"}
              dataSource={report.daily}
              pagination={{ pageSize: 7 }}
              columns={[
                { title: "Ngày", dataIndex: "date" },
                { title: "Buổi tập", dataIndex: "sessions" },
                { title: "Rep hợp lệ", dataIndex: "valid_reps" },
                { title: "Rep đúng", dataIndex: "correct_reps" },
                {
                  title: "Điểm TB",
                  dataIndex: "average_score",
                  render: (value: number | null) => (value === null ? "—" : value.toFixed(1)),
                },
              ]}
            />

            <Row gutter={16} style={{ marginTop: 16 }}>
              {[
                ["Lỗi", report.error_types],
                ["Bộ phận", report.body_parts],
                ["Mức độ", report.severities],
              ].map(([title, values]) => (
                <Col xs={24} md={8} key={title as string}>
                  <Table
                    size="small"
                    pagination={false}
                    title={() => title as string}
                    rowKey="key"
                    dataSource={errorRows(values as Record<string, number>)}
                    columns={[
                      { title: "Nhóm", dataIndex: "name" },
                      { title: "Số lần", dataIndex: "count", width: 80 },
                    ]}
                    locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có dữ liệu" /> }}
                  />
                </Col>
              ))}
            </Row>
          </>
        ) : (
          <Empty description="Chưa có báo cáo cho khoảng ngày đã chọn" />
        )}
      </Card>

      <Card title="Lịch sử buổi tập" style={{ marginTop: 16 }}>
        <Table<WorkoutSession>
          rowKey="id"
          columns={sessionColumns}
          dataSource={sessions}
          loading={loading}
          pagination={{ pageSize: 8 }}
          scroll={{ x: 900 }}
          locale={{ emptyText: "Chưa có buổi tập" }}
        />
      </Card>

      <Drawer
        title={detail ? `Buổi tập #${detail.id}` : "Chi tiết buổi tập"}
        open={Boolean(detail) || detailLoading}
        onClose={() => {
          setDetail(null);
          setVideoUrl(null);
        }}
        width={850}
        loading={detailLoading}
      >
        {detail && (
          <>
            <Descriptions bordered size="small" column={{ xs: 1, md: 2 }}>
              <Descriptions.Item label="Thời điểm">{formatDateTime(detail.created_at)}</Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                <Tag color={STATUS_META[detail.status].color}>{STATUS_META[detail.status].label}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Bài tập">
                {detail.expected_exercise_code ?? detail.detected_exercise_code ?? "Tự do"}
              </Descriptions.Item>
              <Descriptions.Item label="Điểm">
                {detail.score === null ? "—" : detail.score.toFixed(1)}
              </Descriptions.Item>
              <Descriptions.Item label="Rep hợp lệ">
                {detail.valid_reps}/{detail.total_reps}
              </Descriptions.Item>
              <Descriptions.Item label="Phác đồ">
                {detail.prescription_id ? `#${detail.prescription_id}` : "Tập tự do"}
              </Descriptions.Item>
            </Descriptions>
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
            <Card size="small" title="Ghi chú bác sĩ" style={{ marginTop: 20 }}>
              <Input.TextArea
                rows={4}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Nhận xét hoặc hướng dẫn tiếp theo..."
              />
              <Button
                type="primary"
                style={{ marginTop: 12 }}
                loading={savingNotes}
                onClick={() => void saveNotes()}
              >
                Lưu ghi chú
              </Button>
            </Card>
          </>
        )}
      </Drawer>
    </div>
  );
}
