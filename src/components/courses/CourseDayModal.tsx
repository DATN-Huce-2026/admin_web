import { App, Form, InputNumber, Modal, Typography } from "antd";
import dayjs from "dayjs";
import { useEffect, useState } from "react";

import { coursesApi } from "../../api/coursesApi";
import { extractApiErrorMessage } from "../../api/axiosClient";
import type { Course, CourseExerciseInput } from "../../types/course";
import type { Exercise } from "../../types/exercise";
import { toExercisePayload } from "./CourseCreateModal";
import { ExerciseListFields } from "./ExerciseListFields";

export interface CourseDayTarget {
  day: number;
  isNew: boolean;
  exercises: Partial<CourseExerciseInput>[];
}

interface CourseDayFormValues {
  day: number;
  exercises: CourseExerciseInput[];
}

interface CourseDayModalProps {
  course: Course;
  target: CourseDayTarget | null;
  exercises: Exercise[];
  onCancel: () => void;
  onSaved: (course: Course) => void;
}

export function firstEditableDay(course: Course): number {
  const tomorrow = dayjs().startOf("day").add(1, "day");
  return Math.max(1, tomorrow.diff(dayjs(course.start_date), "day") + 1);
}

export function CourseDayModal({ course, target, exercises, onCancel, onSaved }: CourseDayModalProps) {
  const { message } = App.useApp();
  const [form] = Form.useForm<CourseDayFormValues>();
  const [saving, setSaving] = useState(false);
  const dayNumber = Form.useWatch("day", form);
  const minDay = firstEditableDay(course);

  useEffect(() => {
    if (target) {
      form.resetFields();
      form.setFieldsValue({ day: target.day, exercises: target.exercises });
    }
  }, [form, target]);

  const handleSubmit = async (values: CourseDayFormValues) => {
    setSaving(true);
    try {
      const updated = await coursesApi.replaceDay(
        course.id,
        values.day,
        toExercisePayload(values.exercises),
      );
      message.success(values.exercises?.length ? "Đã lưu bài tập của ngày." : "Đã chuyển thành ngày nghỉ.");
      onSaved(updated);
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể lưu ngày tập."));
    } finally {
      setSaving(false);
    }
  };

  const date = dayNumber
    ? dayjs(course.start_date).add(dayNumber - 1, "day").format("DD/MM/YYYY")
    : null;

  return (
    <Modal
      title={target?.isNew ? "Thêm ngày tập" : `Sửa ngày ${target?.day ?? ""}`}
      open={target !== null}
      onOk={() => form.submit()}
      onCancel={onCancel}
      okText="Lưu"
      cancelText="Hủy"
      confirmLoading={saving}
      width={820}
      destroyOnHidden
    >
      <Form<CourseDayFormValues> form={form} layout="vertical" onFinish={handleSubmit}>
        <Form.Item
          label="Ngày thứ"
          name="day"
          rules={[{ required: true, message: "Nhập ngày." }]}
          extra={
            <>
              {date && <span>Ngày tập: {date}. </span>}
              Chỉ sửa được các ngày từ ngày {minDay} trở đi.
            </>
          }
        >
          <InputNumber min={minDay} max={365} disabled={!target?.isNew} />
        </Form.Item>
        <ExerciseListFields name="exercises" exercises={exercises} allowEmpty />
        <Typography.Paragraph type="secondary" style={{ marginTop: 8, marginBottom: 0 }}>
          Xoá hết bài tập để chuyển ngày này thành ngày nghỉ.
        </Typography.Paragraph>
      </Form>
    </Modal>
  );
}
