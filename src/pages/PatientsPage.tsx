import { PlusOutlined, ReloadOutlined, SearchOutlined } from "@ant-design/icons";
import { App, Button, Card, Flex, Input, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { careApi } from "../api/careApi";
import { extractApiErrorMessage } from "../api/axiosClient";
import { CreateUserModal } from "../components/users/CreateUserModal";
import { PageHeader } from "../components/PageHeader";
import type { PatientSummary } from "../types/care";
import type { User } from "../types/user";
import { formatDateTime } from "../utils/formatters";

export function PatientsPage() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [patients, setPatients] = useState<PatientSummary[]>([]);
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const loadPatients = useCallback(async () => {
    setLoading(true);
    try {
      const result = await careApi.listPatients({
        search: appliedSearch || undefined,
        limit: 200,
        skip: 0,
      });
      setPatients(result);
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể tải danh sách bệnh nhân."));
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, message]);

  useEffect(() => {
    void loadPatients();
  }, [loadPatients]);

  const openPatient = (patient: PatientSummary) => {
    navigate(`/patients/${patient.user.id}`, {
      state: { patientName: patient.user.full_name },
    });
  };

  const columns: ColumnsType<PatientSummary> = [
    {
      title: "ID",
      dataIndex: ["user", "id"],
      width: 75,
    },
    {
      title: "Bệnh nhân",
      key: "name",
      render: (_, record) => (
        <Button type="link" style={{ padding: 0 }} onClick={() => openPatient(record)}>
          {record.user.full_name}
        </Button>
      ),
    },
    {
      title: "Tên đăng nhập",
      dataIndex: ["user", "username"],
    },
    {
      title: "Bác sĩ phụ trách",
      dataIndex: "doctor_id",
      width: 180,
      render: (doctorId: number | null) =>
        doctorId ? <Tag color="purple">Bác sĩ #{doctorId}</Tag> : <Tag>Chưa phân công</Tag>,
    },
    {
      title: "Trạng thái tài khoản",
      dataIndex: ["user", "is_active"],
      width: 170,
      render: (active: boolean) => (
        <Tag color={active ? "success" : "error"}>{active ? "Hoạt động" : "Đã khóa"}</Tag>
      ),
    },
    {
      title: "Ngày tạo",
      dataIndex: ["user", "created_at"],
      width: 170,
      render: (value: string) => formatDateTime(value),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 120,
      render: (_, record) => (
        <Button size="small" onClick={() => openPatient(record)}>
          Xem hồ sơ
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Bệnh nhân"
        subtitle="Hồ sơ, phác đồ và tiến độ phục hồi của bệnh nhân"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
            Tạo bệnh nhân
          </Button>
        }
      />

      <Card>
        <Flex wrap="wrap" gap={12} style={{ marginBottom: 16 }}>
          <Input.Search
            placeholder="Tìm theo tên hoặc tên đăng nhập..."
            prefix={<SearchOutlined />}
            allowClear
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onSearch={(value) => setAppliedSearch(value.trim())}
            style={{ width: 320 }}
          />
          <Button icon={<ReloadOutlined />} onClick={() => void loadPatients()} loading={loading}>
            Làm mới
          </Button>
        </Flex>

        {patients.length === 200 && (
          <Typography.Text type="secondary" style={{ display: "block", marginBottom: 12 }}>
            Đang hiển thị tối đa 200 kết quả. Hãy nhập từ khóa để thu hẹp danh sách.
          </Typography.Text>
        )}

        <Table<PatientSummary>
          rowKey={(record) => record.user.id}
          columns={columns}
          dataSource={patients}
          loading={loading}
          pagination={{ pageSize: 10, showSizeChanger: true }}
          scroll={{ x: 900 }}
          onRow={(record) => ({ onDoubleClick: () => openPatient(record) })}
        />
      </Card>

      <CreateUserModal
        open={createOpen}
        allowedRoles={["patient"]}
        onCancel={() => setCreateOpen(false)}
        onCreated={(created: User) => {
          setCreateOpen(false);
          message.success(`Đã tạo bệnh nhân '${created.full_name}'.`);
          void loadPatients();
        }}
      />
    </div>
  );
}
