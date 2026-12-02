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
  common_errors?: string;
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
        common_errors: JSON.stringify(editingExercise.common_errors ?? {}, null, 2),
      });
    } else {
      form.resetFields();
      form.setFieldsValue({ common_errors: "{}" });
    }
  }, [open, editingExercise, form]);

  const handleSubmit = async (values: ExerciseFormValues) => {
    setErrorMessage(null);
    setSubmitting(true);

    try {
      const parsedErrors: unknown = JSON.parse(values.common_errors?.trim() || "{}");
      if (
        !parsedErrors ||
        typeof parsedErrors !== "object" ||
        Array.isArray(parsedErrors) ||
        Object.values(parsedErrors).some((value) => typeof value !== "string")
      ) {
        throw new Error('"Lỗi thường gặp" phải là object JSON có giá trị dạng chuỗi.');
      }
      const payload = {
        code: values.code.trim().toUpperCase(),
        name: values.name.trim(),
        description: values.description?.trim() || null,
        guide_url: values.guide_url?.trim() || null,
        common_errors: parsedErrors as Record<string, string>,
      };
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
          extra="Mã bài phải khớp nhãn mà AI runtime hỗ trợ; thêm vào danh mục không tự bổ sung bài vào model."
          rules={[
            { required: true, message: "Vui lòng nhập mã bài tập." },
            { max: 64, message: "Mã bài tập tối đa 64 ký tự." },
            {
              pattern: /^[a-zA-Z0-9_-]+$/,
              message: "Chỉ cho phép chữ cái không dấu, số và ký tự _ -",
            },
          ]}
        >
          <Input placeholder="vd: ELK" />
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

        <Form.Item
          label="Mô tả lỗi thường gặp (JSON)"
          name="common_errors"
          extra='Ví dụ: { "Error1": "Chưa nâng tay đủ cao" }'
          rules={[{ required: true, message: "Nhập object JSON, hoặc dùng {} nếu chưa có." }]}
        >
          <Input.TextArea rows={5} spellCheck={false} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
