import { LockOutlined, UserOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Flex, Form, Input, Spin, Typography } from "antd";
import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";

import { extractApiErrorMessage } from "../api/axiosClient";
import { env } from "../config/env";
import { useAuth } from "../contexts/AuthContext";
import type { LoginRequest } from "../types/auth";

export function LoginPage() {
  const { user, isInitializing, login } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (isInitializing) {
    return (
      <Flex align="center" justify="center" style={{ minHeight: "100vh" }}>
        <Spin size="large" />
      </Flex>
    );
  }

  if (user) {
    return <Navigate to={user.role === "doctor" ? "/patients" : "/users"} replace />;
  }

  const handleFinish = async (values: LoginRequest) => {
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const signedInUser = await login(values);
      navigate(signedInUser.role === "doctor" ? "/patients" : "/users", { replace: true });
    } catch (error) {
      setErrorMessage(extractApiErrorMessage(error, "Đăng nhập thất bại. Vui lòng thử lại."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Flex
      align="center"
      justify="center"
      style={{ minHeight: "100vh", background: "#f5f7fa", padding: 16 }}
    >
      <Card style={{ width: "100%", maxWidth: 400, boxShadow: "0 4px 20px rgba(0,0,0,0.06)" }}>
        <Flex vertical gap={4} style={{ marginBottom: 24, textAlign: "center" }}>
          <Typography.Title level={3} style={{ margin: 0 }}>
            {env.appTitle}
          </Typography.Title>
          <Typography.Text type="secondary">
            Đăng nhập dành cho Quản trị viên / Bác sĩ
          </Typography.Text>
        </Flex>

        {errorMessage && (
          <Alert
            type="error"
            title={errorMessage}
            showIcon
            style={{ marginBottom: 16 }}
          />
        )}

        <Form<LoginRequest> layout="vertical" onFinish={handleFinish} autoComplete="off">
          <Form.Item
            label="Tên đăng nhập"
            name="username"
            rules={[{ required: true, message: "Vui lòng nhập tên đăng nhập." }]}
          >
            <Input prefix={<UserOutlined />} placeholder="Nhập tên đăng nhập" size="large" />
          </Form.Item>

          <Form.Item
            label="Mật khẩu"
            name="password"
            rules={[{ required: true, message: "Vui lòng nhập mật khẩu." }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="Nhập mật khẩu" size="large" />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, marginTop: 8 }}>
            <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
              Đăng nhập
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </Flex>
  );
}

