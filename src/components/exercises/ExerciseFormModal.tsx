import { Alert, Form, Input, Modal } from "antd";
import { useEffect, useState } from "react";

import { extractApiErrorMessage } from "../../api/axiosClient";
import { exercisesApi } from "../../api/exercisesApi";
import type { Exercise } from "../../types/exercise";
import { notBlankRule, optionalHttpUrlRule } from "../../utils/validators";

interface ExerciseFormValues {
  code: string;
  name: string;
  description?: string;
  guide_url?: string;
}

interface ExerciseFormModalProps {
  open: boolean;
  editingExercise: Exercise | null;
  onCancel: () => void;
  onSaved: (exercise: Exercise, isEdit: boolean) => void;
}

export function ExerciseFormModal({
  open,
  editingExercise,
  onCancel,
  onSaved,
}: ExerciseFormModalProps) {
  const [form] = Form.useForm<ExerciseFormValues>();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isEdit = editingExercise !== null;

  useEffect(() => {
    if (!open) {
      return;
    }
    setErrorMessage(null);
    if (editingExercise) {
      form.setFieldsValue({
        code: editingExercise.code,
        name: editingExercise.name,
        description: editingExercise.description ?? "",
        guide_url: editingExercise.guide_url ?? "",
      });
    } else {
      form.resetFields();
    }
  }, [open, editingExercise, form]);

  const handleSubmit = async (values: ExerciseFormValues) => {
    setErrorMessage(null);
    setSubmitting(true);
    const payload = {
      code: values.code.trim().toLowerCase(),
      name: values.name.trim(),
      description: values.description?.trim() || null,
      guide_url: values.guide_url?.trim() || null,
    };

    try {
      const saved = editingExercise
        ? await exercisesApi.update(editingExercise.id, payload)
        : await exercisesApi.create(payload);
      onSaved(saved, isEdit);
    } catch (error) {
      setErrorMessage(
        extractApiErrorMessage(
          error,
          isEdit ? "Không thể cập nhật bài tập." : "Không thể thêm bài tập mới.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={isEdit ? "Chỉnh sửa bài tập" : "Thêm bài tập mẫu"}
      open={open}
      onOk={() => form.submit()}
      onCancel={onCancel}
      okText={isEdit ? "Lưu thay đổi" : "Thêm bài tập"}
      cancelText="Hủy"
      confirmLoading={submitting}
      mask={{ closable: false }}
      destroyOnHidden
    >
      {errorMessage && (
        <Alert type="error" title={errorMessage} showIcon style={{ marginBottom: 16 }} />
      )}

      <Form<ExerciseFormValues> form={form} layout="vertical" onFinish={handleSubmit}>
        <Form.Item
          label="Mã bài tập (AI Code)"
          name="code"
          extra="Khớp với nhãn trả về của model AI (ví dụ: squat, arm_raise)."
          rules={[
            { required: true, message: "Vui lòng nhập mã bài tập." },
            { max: 64, message: "Mã bài tập tối đa 64 ký tự." },
            {
              pattern: /^[a-zA-Z0-9_-]+$/,
              message: "Chỉ cho phép chữ cái không dấu, số và ký tự _ -",
            },
          ]}
        >
          <Input placeholder="vd: squat" />
        </Form.Item>

        <Form.Item
          label="Tên bài tập"
          name="name"
          rules={[
            { required: true, message: "Vui lòng nhập tên bài tập." },
            { max: 150, message: "Tên bài tập tối đa 150 ký tự." },
            notBlankRule("Tên bài tập không được chỉ gồm khoảng trắng."),
          ]}
        >
          <Input placeholder="vd: Squat phục hồi khớp gối" />
        </Form.Item>

        <Form.Item label="Mô tả hướng dẫn" name="description">
          <Input.TextArea rows={3} placeholder="Mô tả tư thế chuẩn, lưu ý khi tập..." />
        </Form.Item>

        <Form.Item
          label="Link video/ảnh minh họa"
          name="guide_url"
          rules={[
            { max: 500, message: "Đường dẫn tối đa 500 ký tự." },
            optionalHttpUrlRule("Đường dẫn phải bắt đầu bằng http:// hoặc https://"),
          ]}
        >
          <Input placeholder="https://..." />
        </Form.Item>
      </Form>
    </Modal>
  );
}
