import {
  LockOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  UnlockOutlined,
} from "@ant-design/icons";
import { App, Button, Card, Flex, Input, Popconfirm, Select, Table, Tag, Tooltip } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useCallback, useEffect, useMemo, useState } from "react";

import { extractApiErrorMessage } from "../api/axiosClient";
import { usersApi } from "../api/usersApi";
import { PageHeader } from "../components/PageHeader";
import { CreateUserModal } from "../components/users/CreateUserModal";
import { useAuth } from "../contexts/AuthContext";
import type { User, UserRole } from "../types/user";
import { formatDateTime } from "../utils/formatters";

type RoleFilter = UserRole | "all";

const ROLE_META: Record<UserRole, { label: string; color: string }> = {
  admin: { label: "Quản trị viên", color: "blue" },
  doctor: { label: "Bác sĩ", color: "purple" },
  patient: { label: "Bệnh nhân", color: "cyan" },
};

const ROLE_FILTER_OPTIONS: { label: string; value: RoleFilter }[] = [
  { label: "Tất cả vai trò", value: "all" },
  { label: "Bệnh nhân", value: "patient" },
  { label: "Bác sĩ", value: "doctor" },
  { label: "Quản trị viên", value: "admin" },
];

export function UsersPage() {
  const { message } = App.useApp();
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [searchText, setSearchText] = useState("");
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState<number | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await usersApi.list({
        role: roleFilter === "all" ? undefined : roleFilter,
      });
      setUsers(data);
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể tải danh sách tài khoản."));
    } finally {
      setLoading(false);
    }
  }, [roleFilter, message]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const filteredUsers = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();
    if (!keyword) {
      return users;
    }
    return users.filter(
      (item) =>
        item.username.toLowerCase().includes(keyword) ||
        item.full_name.toLowerCase().includes(keyword),
    );
  }, [users, searchText]);

  const handleToggleStatus = async (target: User) => {
    const nextActive = !target.is_active;
    setUpdatingUserId(target.id);
    try {
      const updated = await usersApi.updateStatus(target.id, { is_active: nextActive });
      setUsers((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      message.success(
        nextActive
          ? `Đã mở khóa tài khoản '${updated.username}'.`
          : `Đã khóa tài khoản '${updated.username}'.`,
      );
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể cập nhật trạng thái tài khoản."));
    } finally {
      setUpdatingUserId(null);
    }
  };

  const columns: ColumnsType<User> = [
    {
      title: "ID",
      dataIndex: "id",
      width: 70,
    },
    {
      title: "Tên đăng nhập",
      dataIndex: "username",
      render: (value: string) => <strong>{value}</strong>,
    },
    {
      title: "Họ và tên",
      dataIndex: "full_name",
    },
    {
      title: "Vai trò",
      dataIndex: "role",
      width: 150,
      render: (role: UserRole) => {
        const meta = ROLE_META[role];
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: "Trạng thái",
      dataIndex: "is_active",
      width: 130,
      render: (isActive: boolean) => (
        <Tag color={isActive ? "success" : "error"}>
          {isActive ? "Hoạt động" : "Đã khóa"}
        </Tag>
      ),
    },
    {
      title: "Ngày tạo",
      dataIndex: "created_at",
      width: 170,
      render: (value: string) => formatDateTime(value),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 140,
      render: (_, record) => {
        const isSelf = record.id === currentUser?.id;
        const actionLabel = record.is_active ? "Khóa" : "Mở khóa";
        const confirmTitle = record.is_active
          ? `Khóa tài khoản '${record.username}'?`
          : `Mở khóa tài khoản '${record.username}'?`;

        if (isSelf) {
          return (
            <Tooltip title="Không thể khóa tài khoản đang đăng nhập">
              <Button size="small" icon={<LockOutlined />} disabled>
                Khóa
              </Button>
            </Tooltip>
          );
        }

        return (
          <Popconfirm
            title={confirmTitle}
            onConfirm={() => handleToggleStatus(record)}
            okText="Xác nhận"
            cancelText="Hủy"
          >
            <Button
              size="small"
              danger={record.is_active}
              icon={record.is_active ? <LockOutlined /> : <UnlockOutlined />}
              loading={updatingUserId === record.id}
            >
              {actionLabel}
            </Button>
          </Popconfirm>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Quản lý Tài khoản"
        subtitle="Tạo tài khoản admin, bác sĩ, bệnh nhân và quản lý trạng thái truy cập"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateModalOpen(true)}>
            Tạo tài khoản
          </Button>
        }
      />

      <Card>
        <Flex wrap="wrap" gap={12} style={{ marginBottom: 16 }}>
          <Input
            placeholder="Tìm theo tên đăng nhập hoặc họ tên..."
            prefix={<SearchOutlined />}
            allowClear
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: 280 }}
          />
          <Select<RoleFilter>
            value={roleFilter}
            onChange={setRoleFilter}
            options={ROLE_FILTER_OPTIONS}
            style={{ width: 180 }}
          />
          <Button icon={<ReloadOutlined />} onClick={() => void fetchUsers()} loading={loading}>
            Làm mới
          </Button>
        </Flex>

        <Table<User>
          rowKey="id"
          columns={columns}
          dataSource={filteredUsers}
          loading={loading}
          pagination={{ pageSize: 10, showSizeChanger: true }}
          scroll={{ x: 800 }}
        />
      </Card>

      <CreateUserModal
        open={createModalOpen}
        onCancel={() => setCreateModalOpen(false)}
        onCreated={(created) => {
          setCreateModalOpen(false);
          message.success(`Đã tạo tài khoản '${created.username}'.`);
          void fetchUsers();
        }}
      />
    </div>
  );
}
