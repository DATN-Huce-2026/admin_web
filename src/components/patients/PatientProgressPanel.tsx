import {
  App,
  Button,
  Card,
  Col,
  DatePicker,
  Descriptions,
  Empty,
  Row,
  Space,
  Statistic,
  Table,
  Tag,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs, { type Dayjs } from "dayjs";
import { useCallback, useEffect, useState } from "react";

import { careApi } from "../../api/careApi";
import { extractApiErrorMessage } from "../../api/axiosClient";
import type { PatientReport, WorkoutSession } from "../../types/care";
import { formatDateTime } from "../../utils/formatters";
import { SESSION_STATUS_META } from "../../utils/statusLabels";
import { ReviewStatusTag } from "../sessions/ReviewStatusTag";
import { SessionDetailDrawer } from "../sessions/SessionDetailDrawer";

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
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);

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
        const meta = SESSION_STATUS_META[status];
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
      title: "Bác sĩ đánh giá",
      key: "review",
      width: 140,
      render: (_, row) => <ReviewStatusTag status={row.review_status} result={row.review_result} />,
    },
    {
      title: "",
      key: "details",
      width: 110,
      render: (_, row) => (
        <Button size="small" onClick={() => setSelectedSessionId(row.id)}>
          Chi tiết
        </Button>
      ),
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
          scroll={{ x: 1050 }}
          locale={{ emptyText: "Chưa có buổi tập" }}
        />
      </Card>

      <SessionDetailDrawer
        sessionId={selectedSessionId}
        onClose={() => setSelectedSessionId(null)}
        onReviewed={(updated) =>
          setSessions((current) =>
            current.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)),
          )
        }
      />
    </div>
  );
}
