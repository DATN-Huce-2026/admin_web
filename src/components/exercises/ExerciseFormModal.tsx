import { UploadOutlined } from "@ant-design/icons";
import { Alert, Button, Form, Image, Input, Modal, Typography, Upload } from "antd";
import type { UploadFile } from "antd/es/upload/interface";
import { useEffect, useState } from "react";

import { extractApiErrorMessage } from "../../api/axiosClient";
import { exercisesApi } from "../../api/exercisesApi";
import { env } from "../../config/env";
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

function getMediaHref(path: string): string {
  return new URL(path, env.apiBaseUrl).toString();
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
  const [imageFileList, setImageFileList] = useState<UploadFile[]>([]);
  const [videoFileList, setVideoFileList] = useState<UploadFile[]>([]);
  const [pendingExercise, setPendingExercise] = useState<Exercise | null>(null);

  const isEdit = editingExercise !== null;

  useEffect(() => {
    if (!open) {
      return;
    }
    setErrorMessage(null);
    setImageFileList([]);
    setVideoFileList([]);
    setPendingExercise(null);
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

    const image = imageFileList[0]?.originFileObj;
    const video = videoFileList[0]?.originFileObj;
    const hasSelectedMedia = Boolean(image || video);
    let mediaUploadFailed = false;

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

      let saved: Exercise;
      if (editingExercise) {
        saved = await exercisesApi.update(editingExercise.id, payload);
      } else if (pendingExercise) {
        saved = await exercisesApi.update(pendingExercise.id, payload);
      } else {
        saved = await exercisesApi.create(payload);
        if (hasSelectedMedia) {
          setPendingExercise(saved);
        }
      }

      if (hasSelectedMedia) {
        try {
          saved = await exercisesApi.uploadMedia(saved.id, { image, video });
        } catch (error) {
          mediaUploadFailed = true;
          if (!editingExercise) {
            setPendingExercise(saved);
          }
          throw error;
        }
      }

      setPendingExercise(null);
      onSaved(saved, isEdit);
    } catch (error) {
      const apiMessage = extractApiErrorMessage(
        error,
        isEdit ? "Không thể cập nhật bài tập." : "Không thể thêm bài tập mới.",
      );
      setErrorMessage(
        mediaUploadFailed
          ? `Thông tin bài tập đã lưu nhưng tải media chưa thành công: ${apiMessage}. Chọn Lưu thay đổi để thử lại.`
          : apiMessage,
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
          label="Link hướng dẫn bên ngoài"
          name="guide_url"
          rules={[
            { max: 500, message: "Đường dẫn tối đa 500 ký tự." },
            optionalHttpUrlRule("Đường dẫn phải bắt đầu bằng http:// hoặc https://"),
          ]}
        >
          <Input placeholder="https://..." />
        </Form.Item>

        <Form.Item label="Ảnh hướng dẫn" extra="JPG, PNG hoặc WebP; tối đa 10 MB.">
          {editingExercise?.guide_image_url && (
            <div style={{ marginBottom: 8 }}>
              <Typography.Text type="secondary">Ảnh hiện tại</Typography.Text>
              <br />
              <Image
                src={getMediaHref(editingExercise.guide_image_url)}
                alt={`Hướng dẫn ${editingExercise.name}`}
                width={120}
              />
            </div>
          )}
          <Upload
            accept="image/jpeg,image/png,image/webp"
            beforeUpload={() => false}
            fileList={imageFileList}
            maxCount={1}
            onChange={({ fileList }) => setImageFileList(fileList.slice(-1))}
          >
            <Button icon={<UploadOutlined />}>Chọn ảnh</Button>
          </Upload>
        </Form.Item>

        <Form.Item label="Video hướng dẫn" extra="MP4, WebM, MOV, AVI hoặc MKV.">
          {editingExercise?.guide_video_url && (
            <div style={{ marginBottom: 8 }}>
              <Typography.Link
                href={getMediaHref(editingExercise.guide_video_url)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Xem video hiện tại
              </Typography.Link>
            </div>
          )}
          <Upload
            accept="video/mp4,video/webm,video/quicktime,video/x-msvideo,video/x-matroska"
            beforeUpload={() => false}
            fileList={videoFileList}
            maxCount={1}
            onChange={({ fileList }) => setVideoFileList(fileList.slice(-1))}
          >
            <Button icon={<UploadOutlined />}>Chọn video</Button>
          </Upload>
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
