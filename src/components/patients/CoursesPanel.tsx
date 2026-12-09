import { EditOutlined, PlusOutlined, StopOutlined } from "@ant-design/icons";
import {
  Alert,
  App,
  Button,
  Card,
  Descriptions,
  Empty,
  Flex,
  Progress,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs from "dayjs";
import { useCallback, useEffect, useMemo, useState } from "react";

import { coursesApi } from "../../api/coursesApi";
import { extractApiErrorMessage } from "../../api/axiosClient";
import { exercisesApi } from "../../api/exercisesApi";
import type { Course, CourseDay, CourseItem } from "../../types/course";
import type { Exercise } from "../../types/exercise";
import { formatDate, formatDateTime } from "../../utils/formatters";
import { COURSE_ITEM_STATUS_META, COURSE_STATUS_META } from "../../utils/statusLabels";
import { CourseCreateModal } from "../courses/CourseCreateModal";
import { CourseDayModal, firstEditableDay, type CourseDayTarget } from "../courses/CourseDayModal";
import { CourseInfoModal } from "../courses/CourseInfoModal";
import { ReviewStatusTag } from "../sessions/ReviewStatusTag";
import { SessionDetailDrawer } from "../sessions/SessionDetailDrawer";

interface CoursesPanelProps {
  patientId: number;
  doctorId: number | null;
  initialCourseId?: number | null;
}

function CourseItemRow({
  item,
  onOpenSession,
}: {
  item: CourseItem;
  onOpenSession: (sessionId: number) => void;
}) {
  const meta = COURSE_ITEM_STATUS_META[item.status];
  return (
    <div style={{ padding: "6px 0" }}>
      <Flex align="center" gap={8} wrap="wrap">
        <Tag color="geekblue">{item.exercise_code}</Tag>
        <Typography.Text strong>{item.exercise_name}</Typography.Text>
        <Typography.Text type="secondary">
          {item.valid_reps}/{item.target_reps} rep
          {item.pass_score !== null ? ` · đạt từ ${item.pass_score} điểm` : ""}
        </Typography.Text>
        <Tag color={meta.color}>{meta.label}</Tag>
      </Flex>
      {item.notes && (
        <Typography.Text type="secondary" style={{ display: "block", fontSize: 12 }}>
          {item.notes}
        </Typography.Text>
      )}
      {item.sessions.length > 0 && (
        <Flex gap={6} wrap="wrap" style={{ marginTop: 4 }}>
          {item.sessions.map((session) => (
            <Button key={session.id} size="small" onClick={() => onOpenSession(session.id)}>
              <Space size={4}>
                <span>Video #{session.id}</span>
                <span>{session.score === null ? "—" : `${session.score.toFixed(1)}đ`}</span>
                {session.needs_attention && <Tag color="red">Chú ý</Tag>}
                <ReviewStatusTag status={session.review_status} result={session.review_result} />
              </Space>
            </Button>
          ))}
        </Flex>
      )}
    </div>
  );
}

export function CoursesPanel({ patientId, doctorId, initialCourseId }: CoursesPanelProps) {
  const { message, modal } = App.useApp();
  const [courses, setCourses] = useState<Course[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(initialCourseId ?? null);
  const [createOpen, setCreateOpen] = useState(false);
  const [dayTarget, setDayTarget] = useState<CourseDayTarget | null>(null);
  const [infoCourse, setInfoCourse] = useState<Course | null>(null);
  const [sessionId, setSessionId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [rows, exerciseRows] = await Promise.all([
        coursesApi.listByPatient(patientId),
        exercisesApi.list({ limit: 200 }),
      ]);
      setCourses(rows);
      setExercises(exerciseRows);
      setSelectedId((current) => {
        if (current && rows.some((row) => row.id === current)) {
          return current;
        }
        return (rows.find((row) => row.status === "active") ?? rows[0])?.id ?? null;
      });
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể tải khóa học hoặc danh mục bài tập."));
    } finally {
      setLoading(false);
    }
  }, [message, patientId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (initialCourseId) {
      setSelectedId(initialCourseId);
    }
  }, [initialCourseId]);

  const course = useMemo(
    () => courses.find((row) => row.id === selectedId) ?? null,
    [courses, selectedId],
  );
  const hasActiveCourse = courses.some((row) => row.status === "active");
  const today = dayjs().format("YYYY-MM-DD");

  const replaceCourse = (updated: Course) => {
    setCourses((current) => {
      const exists = current.some((row) => row.id === updated.id);
      return exists
        ? current.map((row) => (row.id === updated.id ? updated : row))
        : [updated, ...current];
    });
    setSelectedId(updated.id);
  };

  const confirmCancel = (target: Course) => {
    modal.confirm({
      title: `Huỷ khóa "${target.name}"?`,
      content:
        "Các bài từ hôm nay trở đi sẽ bị huỷ và biến khỏi lịch tập của bệnh nhân. Kết quả các ngày đã qua vẫn được giữ.",
      okText: "Huỷ khóa",
      okButtonProps: { danger: true },
      cancelText: "Không",
      onOk: async () => {
        try {
          replaceCourse(await coursesApi.cancel(target.id));
          message.success("Đã huỷ khóa học.");
        } catch (error) {
          message.error(extractApiErrorMessage(error, "Không thể huỷ khóa học."));
        }
      },
    });
  };

  const refreshSelected = async () => {
    if (!course) {
      return;
    }
    try {
      replaceCourse(await coursesApi.get(course.id));
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể tải lại khóa học."));
    }
  };

  const dayColumns: ColumnsType<CourseDay> = [
    {
      title: "Ngày",
      key: "day",
      width: 140,
      render: (_, row) => (
        <Space direction="vertical" size={0}>
          <Typography.Text strong>Ngày {row.day}</Typography.Text>
          <Typography.Text type="secondary">
            {formatDate(row.date)}
            {row.date === today ? " · Hôm nay" : ""}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      width: 120,
      render: (status: CourseDay["status"]) => (
        <Tag color={COURSE_ITEM_STATUS_META[status].color}>{COURSE_ITEM_STATUS_META[status].label}</Tag>
      ),
    },
    {
      title: "Bài tập và video đã nộp",
      key: "items",
      render: (_, row) =>
        row.items.map((item) => (
          <CourseItemRow key={item.prescription_id} item={item} onOpenSession={setSessionId} />
        )),
    },
    {
      title: "",
      key: "actions",
      width: 90,
      render: (_, row) =>
        course?.status === "active" && row.date > today ? (
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() =>
              setDayTarget({
                day: row.day,
                isNew: false,
                exercises: row.items
                  .filter((item) => item.status !== "cancelled")
                  .map((item) => ({
                    exercise_id: item.exercise_id,
                    target_reps: item.target_reps,
                    pass_score: item.pass_score,
                    notes: item.notes,
                  })),
              })
            }
          >
            Sửa
          </Button>
        ) : null,
    },
  ];

  return (
    <Card
      title="Khóa học"
      extra={
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setCreateOpen(true)}
          disabled={!doctorId || hasActiveCourse}
        >
          Giao khóa học
        </Button>
      }
      loading={loading && courses.length === 0}
    >
      {!doctorId && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message="Phân công bác sĩ cho bệnh nhân trước khi giao khóa học."
        />
      )}
      {hasActiveCourse && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message="Bệnh nhân đang có một khóa học. Muốn giao khóa mới thì khóa hiện tại phải kết thúc hoặc bị huỷ."
        />
      )}

      {courses.length === 0 ? (
        <Empty description="Bệnh nhân chưa có khóa học nào" />
      ) : (
        <>
          <Select
            style={{ width: "100%", maxWidth: 560, marginBottom: 16 }}
            value={selectedId ?? undefined}
            onChange={setSelectedId}
            options={courses.map((row) => ({
              value: row.id,
              label: `${row.name} · ${COURSE_STATUS_META[row.status].label} · ${formatDate(row.start_date)} – ${formatDate(row.end_date)}`,
            }))}
          />

          {course && (
            <>
              <Flex justify="space-between" align="start" wrap="wrap" gap={12}>
                <Descriptions size="small" column={{ xs: 1, md: 3 }} style={{ flex: "1 1 600px" }}>
                  <Descriptions.Item label="Trạng thái">
                    <Tag color={COURSE_STATUS_META[course.status].color}>
                      {COURSE_STATUS_META[course.status].label}
                    </Tag>
                  </Descriptions.Item>
                  <Descriptions.Item label="Thời gian">
                    {formatDate(course.start_date)} – {formatDate(course.end_date)} ({course.total_days} ngày)
                  </Descriptions.Item>
                  <Descriptions.Item label="Hôm nay">
                    {course.current_day ? `Ngày ${course.current_day}/${course.total_days}` : "—"}
                  </Descriptions.Item>
                  <Descriptions.Item label="Bác sĩ">{course.doctor_full_name ?? "—"}</Descriptions.Item>
                  <Descriptions.Item label="Bỏ lỡ">{course.missed_items} bài</Descriptions.Item>
                  <Descriptions.Item label="Giao lúc">{formatDateTime(course.created_at)}</Descriptions.Item>
                  {course.cancelled_at && (
                    <Descriptions.Item label="Huỷ lúc">{formatDateTime(course.cancelled_at)}</Descriptions.Item>
                  )}
                  {course.notes && <Descriptions.Item label="Ghi chú">{course.notes}</Descriptions.Item>}
                </Descriptions>
                {course.status === "active" && (
                  <Space wrap>
                    <Button icon={<EditOutlined />} onClick={() => setInfoCourse(course)}>
                      Sửa thông tin
                    </Button>
                    <Button
                      icon={<PlusOutlined />}
                      onClick={() =>
                        setDayTarget({
                          day: Math.max(
                            firstEditableDay(course),
                            course.days.reduce((max, day) => Math.max(max, day.day), 0) + 1,
                          ),
                          isNew: true,
                          exercises: [{ target_reps: 10 }],
                        })
                      }
                    >
                      Thêm ngày
                    </Button>
                    <Button danger icon={<StopOutlined />} onClick={() => confirmCancel(course)}>
                      Huỷ khóa
                    </Button>
                  </Space>
                )}
              </Flex>

              <div style={{ margin: "8px 0 16px", maxWidth: 560 }}>
                <Typography.Text type="secondary">
                  Hoàn thành {course.completed_items}/{course.total_items} bài
                </Typography.Text>
                <Progress
                  percent={course.total_items ? Math.round((course.completed_items * 100) / course.total_items) : 0}
                />
              </div>

              <Table<CourseDay>
                rowKey="day"
                columns={dayColumns}
                dataSource={course.days}
                pagination={false}
                scroll={{ x: 900 }}
                rowClassName={(row) => (row.date === today ? "ant-table-row-selected" : "")}
              />
            </>
          )}
        </>
      )}

      <CourseCreateModal
        open={createOpen}
        patientId={patientId}
        exercises={exercises}
        onCancel={() => setCreateOpen(false)}
        onCreated={(created) => {
          setCreateOpen(false);
          replaceCourse(created);
        }}
      />
      {course && (
        <CourseDayModal
          course={course}
          target={dayTarget}
          exercises={exercises}
          onCancel={() => setDayTarget(null)}
          onSaved={(updated) => {
            setDayTarget(null);
            replaceCourse(updated);
          }}
        />
      )}
      <CourseInfoModal
        course={infoCourse}
        onCancel={() => setInfoCourse(null)}
        onSaved={(updated) => {
          setInfoCourse(null);
          replaceCourse(updated);
        }}
      />
      <SessionDetailDrawer
        sessionId={sessionId}
        onClose={() => setSessionId(null)}
        onReviewed={() => void refreshSelected()}
      />
    </Card>
  );
}
