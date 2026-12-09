import {
  EditOutlined,
  LinkOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { Alert, App, Button, Card, Flex, Input, Space, Table, Tag, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { extractApiErrorMessage } from "../api/axiosClient";
import { exercisesApi } from "../api/exercisesApi";
import { ExerciseFormModal } from "../components/exercises/ExerciseFormModal";
import { env } from "../config/env";
import { PageHeader } from "../components/PageHeader";
import type { Exercise } from "../types/exercise";
import { formatDateTime } from "../utils/formatters";
import { isSafeHttpUrl } from "../utils/validators";

export function ExercisesPage() {
  const { message } = App.useApp();

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);

  const fetchExercises = useCallback(async () => {
    setLoading(true);
    try {
      const data = await exercisesApi.list();
      setExercises(data);
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể tải danh sách bài tập."));
    } finally {
      setLoading(false);
    }
  }, [message]);

  useEffect(() => {
    void fetchExercises();
  }, [fetchExercises]);

  const filteredExercises = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();
    if (!keyword) {
      return exercises;
    }
    return exercises.filter(
      (item) =>
        item.code.toLowerCase().includes(keyword) || item.name.toLowerCase().includes(keyword),
    );
  }, [exercises, searchText]);

  const openCreateModal = () => {
    setEditingExercise(null);
    setModalOpen(true);
  };

  const openEditModal = (exercise: Exercise) => {
    setEditingExercise(exercise);
    setModalOpen(true);
  };

  const columns: ColumnsType<Exercise> = [
    {
      title: "ID",
      dataIndex: "id",
      width: 70,
    },
    {
      title: "Mã bài tập (AI)",
      dataIndex: "code",
      width: 170,
      render: (code: string) => <Tag color="geekblue">{code}</Tag>,
    },
    {
      title: "Tên bài tập",
      dataIndex: "name",
      render: (value: string) => <strong>{value}</strong>,
    },
    {
      title: "Mô tả",
      dataIndex: "description",
      ellipsis: true,
      render: (value: string | null) =>
        value ? value : <Typography.Text type="secondary">-</Typography.Text>,
    },
    {
      title: "Hướng dẫn",
      key: "guide_media",
      width: 180,
      render: (_, record) => {
        const links: ReactNode[] = [];
        if (record.guide_image_url) {
          links.push(
            <a
              key="image"
              href={new URL(record.guide_image_url, env.apiBaseUrl).toString()}
              target="_blank"
              rel="noopener noreferrer"
            >
              Ảnh
            </a>,
          );
        }
        if (record.guide_video_url) {
          links.push(
            <a
              key="video"
              href={new URL(record.guide_video_url, env.apiBaseUrl).toString()}
              target="_blank"
              rel="noopener noreferrer"
            >
              Video
            </a>,
          );
        }
        if (isSafeHttpUrl(record.guide_url)) {
          links.push(
            <a
              key="external"
              href={record.guide_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <LinkOutlined /> Link
            </a>,
          );
        }
        return links.length ? (
          <Space size="small">{links}</Space>
        ) : (
          <Typography.Text type="secondary">-</Typography.Text>
        );
      },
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
      width: 100,
      render: (_, record) => (
        <Button size="small" icon={<EditOutlined />} onClick={() => openEditModal(record)}>
          Sửa
        </Button>
      ),
    },
    {
      title: "Lỗi thường gặp",
      dataIndex: "common_errors",
      width: 130,
      render: (errors: Record<string, string> | null | undefined) => (
        <Tag>{Object.keys(errors ?? {}).length}</Tag>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Quản lý Bài tập mẫu"
        subtitle="Danh mục bài tập vật lý trị liệu và mã nhận diện tương ứng cho model AI"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
            Thêm bài tập
          </Button>
        }
      />

      <Card>
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message="Mã bài trong danh mục phải được mapping AI runtime hỗ trợ mới có thể dùng để chấm."
        />
        <Flex wrap="wrap" gap={12} style={{ marginBottom: 16 }}>
          <Input
            placeholder="Tìm theo mã bài tập hoặc tên..."
            prefix={<SearchOutlined />}
            allowClear
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            style={{ width: 280 }}
          />
          <Button
            icon={<ReloadOutlined />}
            onClick={() => void fetchExercises()}
            loading={loading}
          >
            Làm mới
          </Button>
        </Flex>

        <Table<Exercise>
          rowKey="id"
          columns={columns}
          dataSource={filteredExercises}
          loading={loading}
          pagination={{ pageSize: 10, showSizeChanger: true }}
          scroll={{ x: 800 }}
        />
      </Card>

      <ExerciseFormModal
        open={modalOpen}
        editingExercise={editingExercise}
        onCancel={() => setModalOpen(false)}
        onSaved={(saved, isEdit) => {
          setModalOpen(false);
          message.success(
            isEdit
              ? `Đã cập nhật bài tập '${saved.name}'.`
              : `Đã thêm bài tập '${saved.name}'.`,
          );
          void fetchExercises();
        }}
      />
    </div>
  );
}
