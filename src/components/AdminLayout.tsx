import {
  LogoutOutlined,
  MedicineBoxOutlined,
  TeamOutlined,
  UserOutlined,
  VideoCameraOutlined,
} from "@ant-design/icons";
import { Button, Flex, Layout, Menu, Tag, Typography } from "antd";
import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

import { env } from "../config/env";
import { useAuth } from "../contexts/AuthContext";
import { NotificationBell } from "./NotificationBell";

const { Header, Sider, Content } = Layout;

function getShortTitle(title: string): string {
  return title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

export function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const selectedMenuKey = location.pathname.startsWith("/patients")
    ? "/patients"
    : location.pathname;
  const menuItems = [
    {
      key: "/patients",
      icon: <UserOutlined />,
      label: "Bệnh nhân",
    },
    {
      key: "/reviews",
      icon: <VideoCameraOutlined />,
      label: "Đánh giá video",
    },
    ...(user?.role === "admin"
      ? [
          {
            key: "/users",
            icon: <TeamOutlined />,
            label: "Tài khoản",
          },
          {
            key: "/exercises",
            icon: <MedicineBoxOutlined />,
            label: "Bài tập",
          },
        ]
      : []),
  ];

  return (
    <Layout style={{ minHeight: "100vh" }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        theme="light"
        style={{ borderRight: "1px solid #f0f0f0" }}
      >
        <Flex
          align="center"
          justify="center"
          style={{
            height: 64,
            padding: "0 16px",
            borderBottom: "1px solid #f0f0f0",
          }}
        >
          <Typography.Text strong ellipsis style={{ fontSize: 15, color: "#1677ff" }}>
            {collapsed ? getShortTitle(env.appTitle) : env.appTitle}
          </Typography.Text>
        </Flex>
        <Menu
          mode="inline"
          selectedKeys={[selectedMenuKey]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{ borderInlineEnd: 0, marginTop: 8 }}
        />
      </Sider>

      <Layout>
        <Header
          style={{
            background: "#fff",
            padding: "0 24px",
            borderBottom: "1px solid #f0f0f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
          }}
        >
          <Flex align="center" gap={12}>
            <NotificationBell />
            <Typography.Text strong>{user?.full_name}</Typography.Text>
            <Tag color={user?.role === "doctor" ? "purple" : "blue"}>
              {user?.role === "doctor" ? "Bác sĩ" : "Admin"}
            </Tag>
            <Button icon={<LogoutOutlined />} onClick={logout}>
              Đăng xuất
            </Button>
          </Flex>
        </Header>

        <Content style={{ margin: 24 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
