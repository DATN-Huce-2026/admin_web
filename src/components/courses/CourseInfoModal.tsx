import { App, Form, Input, Modal } from "antd";
import { useEffect, useState } from "react";

import { coursesApi } from "../../api/coursesApi";
import { extractApiErrorMessage } from "../../api/axiosClient";
import type { Course } from "../../types/course";

interface CourseInfoFormValues {
  name: string;
  notes?: string;
}

interface CourseInfoModalProps {
  course: Course | null;
  onCancel: () => void;
  onSaved: (course: Course) => void;
}

export function CourseInfoModal({ course, onCancel, onSaved }: CourseInfoModalProps) {
  const { message } = App.useApp();
  const [form] = Form.useForm<CourseInfoFormValues>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (course) {
      form.setFieldsValue({ name: course.name, notes: course.notes ?? "" });
    }
  }, [course, form]);

  const handleSubmit = async (values: CourseInfoFormValues) => {
    if (!course) {
      return;
    }
    setSaving(true);
    try {
      const updated = await coursesApi.update(course.id, {
        name: values.name.trim(),
        notes: values.notes?.trim() || null,
      });
      message.success("Đã cập nhật khóa học.");
      onSaved(updated);
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể cập nhật khóa học."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="Sửa thông tin khóa học"
      open={course !== null}
      onOk={() => form.submit()}
      onCancel={onCancel}
      okText="Lưu"
      cancelText="Hủy"
      confirmLoading={saving}
      destroyOnHidden
    >
      <Form<CourseInfoFormValues> form={form} layout="vertical" onFinish={handleSubmit}>
        <Form.Item
          label="Tên khóa học"
          name="name"
          rules={[{ required: true, whitespace: true, message: "Nhập tên khóa học." }]}
        >
          <Input maxLength={150} />
        </Form.Item>
        <Form.Item label="Ghi chú cho bệnh nhân" name="notes">
          <Input.TextArea rows={3} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
