import { Alert, Form, Input, Modal, Select } from "antd";
import { useEffect, useState } from "react";

import { extractApiErrorMessage } from "../../api/axiosClient";
import { usersApi } from "../../api/usersApi";
import { useAuth } from "../../contexts/AuthContext";
import type { User, UserCreateRequest, UserRole } from "../../types/user";
import { maxUtf8BytesRule, notBlankRule } from "../../utils/validators";

interface CreateUserModalProps {
  open: boolean;
  onCancel: () => void;
  onCreated: (user: User) => void;
  allowedRoles?: UserRole[];
}

export function CreateUserModal({
  open,
  onCancel,
  onCreated,
  allowedRoles,
}: CreateUserModalProps) {
  const [form] = Form.useForm<UserCreateRequest>();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { user } = useAuth();
  const availableRoles: UserRole[] = allowedRoles ??
    (user?.role === "doctor"
      ? ["patient"]
      : ["patient", "doctor", "admin"]);
  const roleLabels: Record<UserRole, string> = {
    patient: "Bệnh nhân",
    doctor: "Bác sĩ",
    admin: "Quản trị viên",
  };
  const roleOptions = availableRoles.map((role) => ({
    label: roleLabels[role],
    value: role,
  }));

  const initialRole = availableRoles[0] ?? "patient";

  useEffect(() => {
    if (open) {
      form.resetFields();
      form.setFieldsValue({ role: initialRole });
      setErrorMessage(null);
    }
  }, [open, form, initialRole]);

  const handleSubmit = async (values: UserCreateRequest) => {
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const created = await usersApi.create({
        username: values.username.trim().toLowerCase(),
        full_name: values.full_name.trim(),
        password: values.password,
        role: values.role,
      });
      onCreated(created);
    } catch (error) {
      setErrorMessage(extractApiErrorMessage(error, "Không thể tạo tài khoản."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="Tạo tài khoản mới"
      open={open}
      onOk={() => form.submit()}
      onCancel={onCancel}
      okText="Tạo tài khoản"
      cancelText="Hủy"
      confirmLoading={submitting}
      mask={{ closable: false }}
      destroyOnHidden
    >
      {errorMessage && (
        <Alert type="error" title={errorMessage} showIcon style={{ marginBottom: 16 }} />
      )}

      <Form<UserCreateRequest> form={form} layout="vertical" onFinish={handleSubmit}>
        <Form.Item
          label="Tên đăng nhập"
          name="username"
          rules={[
            { required: true, message: "Vui lòng nhập tên đăng nhập." },
            { min: 3, max: 50, message: "Tên đăng nhập từ 3 đến 50 ký tự." },
            {
              pattern: /^[a-zA-Z0-9_.-]+$/,
              message: "Chỉ cho phép chữ cái không dấu, số và ký tự _ . -",
            },
          ]}
        >
          <Input placeholder="vd: benhnhan_01" />
        </Form.Item>

        <Form.Item
          label="Họ và tên"
          name="full_name"
          rules={[
            { required: true, message: "Vui lòng nhập họ và tên." },
            { max: 120, message: "Họ và tên tối đa 120 ký tự." },
            notBlankRule("Họ và tên không được chỉ gồm khoảng trắng."),
          ]}
        >
          <Input placeholder="vd: Nguyễn Văn A" />
        </Form.Item>

        <Form.Item
          label="Mật khẩu"
          name="password"
          rules={[
            { required: true, message: "Vui lòng nhập mật khẩu." },
            { min: 6, message: "Mật khẩu tối thiểu 6 ký tự." },
            maxUtf8BytesRule(72, "Mật khẩu không được vượt quá 72 bytes."),
          ]}
        >
          <Input.Password placeholder="Tối thiểu 6 ký tự" />
        </Form.Item>

        <Form.Item
          label="Vai trò"
          name="role"
          rules={[{ required: true, message: "Vui lòng chọn vai trò." }]}
        >
          <Select options={roleOptions} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
