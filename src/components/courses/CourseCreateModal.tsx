import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { App, Button, Card, DatePicker, Flex, Form, Input, InputNumber, Modal, Typography } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useEffect, useState } from "react";

import { coursesApi } from "../../api/coursesApi";
import { extractApiErrorMessage } from "../../api/axiosClient";
import type { Course, CourseExerciseInput } from "../../types/course";
import type { Exercise } from "../../types/exercise";
import { ExerciseListFields } from "./ExerciseListFields";

interface CourseDayFormValue {
  day: number;
  exercises: CourseExerciseInput[];
}

interface CourseFormValues {
  name: string;
  start_date: Dayjs;
  notes?: string;
  days: CourseDayFormValue[];
}

export function toExercisePayload(rows: CourseExerciseInput[] | undefined): CourseExerciseInput[] {
  return (rows ?? []).map((row) => ({
    exercise_id: row.exercise_id,
    target_reps: row.target_reps,
    pass_score: row.pass_score ?? null,
    notes: row.notes?.trim() || null,
  }));
}

interface CourseCreateModalProps {
  open: boolean;
  patientId: number;
  exercises: Exercise[];
  onCancel: () => void;
  onCreated: (course: Course) => void;
}

export function CourseCreateModal({
  open,
  patientId,
  exercises,
  onCancel,
  onCreated,
}: CourseCreateModalProps) {
  const { message } = App.useApp();
  const [form] = Form.useForm<CourseFormValues>();
  const [saving, setSaving] = useState(false);
  const startDate = Form.useWatch("start_date", form);
  const watchedDays = Form.useWatch("days", form) as CourseDayFormValue[] | undefined;

  useEffect(() => {
    if (open) {
      form.resetFields();
      form.setFieldsValue({
        start_date: dayjs().startOf("day"),
        days: [{ day: 1, exercises: [{ target_reps: 10 } as CourseExerciseInput] }],
      });
    }
  }, [form, open]);

  const handleSubmit = async (values: CourseFormValues) => {
    const dayNumbers = values.days.map((day) => day.day);
    if (new Set(dayNumbers).size !== dayNumbers.length) {
      message.error("Mỗi ngày của khóa chỉ được khai báo một lần.");
      return;
    }
    setSaving(true);
    try {
      const course = await coursesApi.create({
        patient_id: patientId,
        name: values.name.trim(),
        start_date: values.start_date.format("YYYY-MM-DD"),
        notes: values.notes?.trim() || null,
        days: values.days
          .map((day) => ({ day: day.day, exercises: toExercisePayload(day.exercises) }))
          .sort((a, b) => a.day - b.day),
      });
      message.success("Đã giao khóa học.");
      onCreated(course);
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể giao khóa học."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Giao khóa học"
      open={open}
      onOk={() => form.submit()}
      onCancel={onCancel}
      okText="Giao khóa học"
      cancelText="Hủy"
      confirmLoading={saving}
      width={900}
      destroyOnHidden
    >
      <Form<CourseFormValues> form={form} layout="vertical" onFinish={handleSubmit}>
        <Flex gap={12} wrap="wrap">
          <Form.Item
            label="Tên khóa học"
            name="name"
            rules={[{ required: true, whitespace: true, message: "Nhập tên khóa học." }]}
            style={{ flex: "1 1 320px" }}
          >
            <Input maxLength={150} placeholder="Ví dụ: Phục hồi gối giai đoạn 1" />
          </Form.Item>
          <Form.Item
            label="Ngày bắt đầu"
            name="start_date"
            rules={[{ required: true, message: "Chọn ngày bắt đầu." }]}
          >
            <DatePicker
              format="DD/MM/YYYY"
              disabledDate={(current) => current.isBefore(dayjs().startOf("day"), "day")}
            />
          </Form.Item>
        </Flex>
        <Form.Item label="Ghi chú cho bệnh nhân" name="notes">
          <Input.TextArea rows={2} />
        </Form.Item>

        <Typography.Text strong>Giáo án theo ngày</Typography.Text>
        <Typography.Paragraph type="secondary" style={{ marginBottom: 12 }}>
          Ngày 1 là ngày bắt đầu. Ngày không khai báo là ngày nghỉ.
        </Typography.Paragraph>

        <Form.List
          name="days"
          rules={[
            {
              validator: async (_, value: unknown[] | undefined) => {
                if (!value?.length) {
                  throw new Error("Thêm ít nhất một ngày tập.");
                }
              },
            },
          ]}
        >
          {(fields, { add, remove }, { errors }) => (
            <>
              {fields.map((field) => {
                const dayNumber = watchedDays?.[field.name]?.day;
                const date =
                  startDate && dayNumber ? startDate.add(dayNumber - 1, "day").format("DD/MM/YYYY") : null;
                return (
                  <Card
                    key={field.key}
                    size="small"
                    style={{ marginBottom: 12 }}
                    title={
                      <Flex align="center" gap={8}>
                        <span>Ngày</span>
                        <Form.Item
                          name={[field.name, "day"]}
                          rules={[{ required: true, message: "Nhập ngày." }]}
                          style={{ marginBottom: 0 }}
                        >
                          <InputNumber min={1} max={365} style={{ width: 80 }} />
                        </Form.Item>
                        {date && <Typography.Text type="secondary">({date})</Typography.Text>}
                      </Flex>
                    }
                    extra={
                      <Button
                        size="small"
                        icon={<DeleteOutlined />}
                        onClick={() => remove(field.name)}
                        aria-label="Xoá ngày"
                      />
                    }
                  >
                    <ExerciseListFields name={[field.name, "exercises"]} exercises={exercises} />
                  </Card>
                );
              })}
              <Button
                type="dashed"
                icon={<PlusOutlined />}
                block
                onClick={() => {
                  const days = (form.getFieldValue("days") ?? []) as CourseDayFormValue[];
                  const next = days.reduce((max, day) => Math.max(max, day?.day ?? 0), 0) + 1;
                  add({ day: next, exercises: [{ target_reps: 10 }] });
                }}
              >
                Thêm ngày
              </Button>
              <Form.ErrorList errors={errors} />
            </>
          )}
        </Form.List>
      </Form>
    </Modal>
  );
}
