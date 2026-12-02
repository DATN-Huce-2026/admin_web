import {
  Alert,
  App,
  Button,
  Card,
  Checkbox,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Select,
  Space,
  Switch,
  Table,
  Tag,
} from "antd";
import type { ColumnsType } from "antd/es/table";
import dayjs, { type Dayjs } from "dayjs";
import { useCallback, useEffect, useState } from "react";

import { careApi } from "../../api/careApi";
import { extractApiErrorMessage } from "../../api/axiosClient";
import { exercisesApi } from "../../api/exercisesApi";
import type { Exercise } from "../../types/exercise";
import type {
  Prescription,
  PrescriptionCreateRequest,
  PrescriptionUpdateRequest,
} from "../../types/care";
import { formatDateTime } from "../../utils/formatters";

const WEEKDAYS = [
  { label: "T2", value: 0 },
  { label: "T3", value: 1 },
  { label: "T4", value: 2 },
  { label: "T5", value: 3 },
  { label: "T6", value: 4 },
  { label: "T7", value: 5 },
  { label: "CN", value: 6 },
];

interface PrescriptionFormValues {
  exercise_id: number;
  target_reps: number;
  sets: number;
  rest_seconds: number;
  weekdays: number[];
  start_date: Dayjs;
  end_date: Dayjs;
  pass_score?: number | null;
  notes?: string;
  is_active?: boolean;
}

interface PrescriptionEditorProps {
  open: boolean;
  patientId: number;
  exercises: Exercise[];
  editing: Prescription | null;
  onCancel: () => void;
  onSaved: () => void;
}

function PrescriptionEditor({
  open,
  patientId,
  exercises,
  editing,
  onCancel,
  onSaved,
}: PrescriptionEditorProps) {
  const { message } = App.useApp();
  const [form] = Form.useForm<PrescriptionFormValues>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    if (editing) {
      form.setFieldsValue({
        exercise_id: editing.exercise_id,
        target_reps: editing.target_reps,
        sets: editing.sets,
        rest_seconds: editing.rest_seconds,
        weekdays: editing.weekdays,
        start_date: dayjs(editing.start_date),
        end_date: dayjs(editing.end_date),
        pass_score: editing.pass_score ?? undefined,
        notes: editing.notes ?? "",
        is_active: editing.is_active,
      });
    } else {
      form.resetFields();
      const today = dayjs().startOf("day");
      form.setFieldsValue({
        target_reps: 10,
        sets: 1,
        rest_seconds: 0,
        weekdays: [],
        start_date: today,
        end_date: today.add(27, "day"),
        notes: "",
        is_active: true,
      });
    }
  }, [editing, form, open]);

  const handleSubmit = async (values: PrescriptionFormValues) => {
    if (values.end_date.isBefore(values.start_date, "day")) {
      form.setFields([{ name: "end_date", errors: ["Ngày kết thúc phải bằng hoặc sau ngày bắt đầu."] }]);
      return;
    }

    const payload: PrescriptionCreateRequest = {
      patient_id: patientId,
      exercise_id: values.exercise_id,
      target_reps: values.target_reps,
      sets: values.sets,
      rest_seconds: values.rest_seconds,
      weekdays: values.weekdays ?? [],
      start_date: values.start_date.format("YYYY-MM-DD"),
      end_date: values.end_date.format("YYYY-MM-DD"),
      pass_score: values.pass_score ?? null,
      notes: values.notes?.trim() || null,
    };

    setSaving(true);
    try {
      if (editing) {
        const updates: PrescriptionUpdateRequest = {
          target_reps: payload.target_reps,
          sets: payload.sets,
          rest_seconds: payload.rest_seconds,
          weekdays: payload.weekdays,
          start_date: payload.start_date,
          end_date: payload.end_date,
          pass_score: payload.pass_score,
          notes: payload.notes,
          is_active: values.is_active,
        };
        await careApi.updatePrescription(editing.id, {
          ...updates,
        });
      } else {
        await careApi.createPrescription(payload);
      }
      message.success(editing ? "Đã cập nhật phác đồ." : "Đã tạo phác đồ.");
      onSaved();
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể lưu phác đồ."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={editing ? "Cập nhật phác đồ" : "Tạo phác đồ tập"}
      open={open}
      onOk={() => form.submit()}
      onCancel={onCancel}
      okText={editing ? "Lưu thay đổi" : "Tạo phác đồ"}
      cancelText="Hủy"
      confirmLoading={saving}
      width={680}
      destroyOnHidden
    >
      <Form<PrescriptionFormValues> form={form} layout="vertical" onFinish={handleSubmit}>
        <Form.Item
          label="Bài tập"
          name="exercise_id"
          rules={[{ required: true, message: "Chọn bài tập." }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="Chọn bài tập"
            disabled={Boolean(editing)}
            options={exercises.map((exercise) => ({
              value: exercise.id,
              label: `${exercise.code} — ${exercise.name}`,
            }))}
          />
          {editing && (
            <div style={{ color: "#667085", marginTop: -18, marginBottom: 16 }}>
              Không thể đổi bài tập của phác đồ đã tạo.
            </div>
          )}
        </Form.Item>

        <Space size="middle" wrap style={{ display: "flex" }}>
          <Form.Item
            label="Số lần mỗi hiệp"
            name="target_reps"
            rules={[{ required: true, message: "Nhập số lần." }]}
          >
            <InputNumber min={1} max={100} />
          </Form.Item>
          <Form.Item label="Số hiệp" name="sets" rules={[{ required: true }]}>
            <InputNumber min={1} max={20} />
          </Form.Item>
          <Form.Item label="Nghỉ giữa hiệp (giây)" name="rest_seconds" rules={[{ required: true }]}>
            <InputNumber min={0} max={3600} />
          </Form.Item>
        </Space>

        <Form.Item label="Ngày tập trong tuần" name="weekdays">
          <Checkbox.Group options={WEEKDAYS} />
        </Form.Item>
        <div style={{ color: "#667085", marginTop: -16, marginBottom: 16 }}>
          Bỏ chọn tất cả nghĩa là tập mỗi ngày.
        </div>

        <Space size="middle" wrap style={{ display: "flex" }}>
          <Form.Item
            label="Ngày bắt đầu"
            name="start_date"
            rules={[{ required: true, message: "Chọn ngày bắt đầu." }]}
          >
            <DatePicker format="DD/MM/YYYY" />
          </Form.Item>
          <Form.Item
            label="Ngày kết thúc"
            name="end_date"
            rules={[{ required: true, message: "Chọn ngày kết thúc." }]}
          >
            <DatePicker format="DD/MM/YYYY" />
          </Form.Item>
          <Form.Item label="Ngưỡng đạt điểm (0–100)" name="pass_score">
            <InputNumber min={0} max={100} placeholder="Mặc định hệ thống" />
          </Form.Item>
        </Space>

        <Form.Item label="Ghi chú" name="notes">
          <Input.TextArea rows={3} />
        </Form.Item>

        {editing && (
          <Form.Item label="Đang áp dụng" name="is_active" valuePropName="checked">
            <Switch />
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
}

interface PrescriptionsPanelProps {
  patientId: number;
  doctorId: number | null;
}

export function PrescriptionsPanel({ patientId, doctorId }: PrescriptionsPanelProps) {
  const { message } = App.useApp();
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Prescription | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [rows, exerciseRows] = await Promise.all([
        careApi.listPrescriptions(patientId),
        exercisesApi.list({ limit: 200 }),
      ]);
      setPrescriptions(rows);
      setExercises(exerciseRows);
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể tải phác đồ hoặc danh mục bài tập."));
    } finally {
      setLoading(false);
    }
  }, [message, patientId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setEditorOpen(true);
  };

  const columns: ColumnsType<Prescription> = [
    {
      title: "Bài tập",
      key: "exercise",
      render: (_, row) => (
        <Space direction="vertical" size={0}>
          <strong>{row.exercise_name}</strong>
          <Tag color="geekblue">{row.exercise_code}</Tag>
        </Space>
      ),
    },
    {
      title: "Liều tập",
      key: "dose",
      width: 140,
      render: (_, row) => `${row.target_reps} lần × ${row.sets} hiệp`,
    },
    {
      title: "Lịch",
      dataIndex: "weekdays",
      width: 150,
      render: (days: number[]) =>
        days.length ? days.map((day) => WEEKDAYS[day]?.label).join(", ") : "Mỗi ngày",
    },
    {
      title: "Thời hạn",
      key: "dates",
      width: 190,
      render: (_, row) => `${row.start_date} → ${row.end_date}`,
    },
    {
      title: "Ngưỡng điểm",
      dataIndex: "pass_score",
      width: 120,
      render: (score: number | null) => (score === null ? "Mặc định" : score),
    },
    {
      title: "Trạng thái",
      dataIndex: "is_active",
      width: 120,
      render: (active: boolean) => (
        <Tag color={active ? "success" : "default"}>{active ? "Đang áp dụng" : "Đã dừng"}</Tag>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 100,
      render: (_, row) => (
        <Button
          size="small"
          onClick={() => {
            setEditing(row);
            setEditorOpen(true);
          }}
        >
          Sửa
        </Button>
      ),
    },
  ];

  return (
    <Card
      title="Phác đồ tập"
      extra={
        <Button type="primary" onClick={openCreate} disabled={!doctorId}>
          Tạo phác đồ
        </Button>
      }
    >
      {!doctorId && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message="Phân công bác sĩ cho bệnh nhân trước khi tạo phác đồ."
        />
      )}
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        message="Mã bài trong danh mục phải được AI runtime hỗ trợ mới có thể bắt đầu phiên được chỉ định."
      />
      <Table<Prescription>
        rowKey="id"
        columns={columns}
        dataSource={prescriptions}
        loading={loading}
        pagination={{ pageSize: 8 }}
        scroll={{ x: 1000 }}
      />
      <div style={{ color: "#667085", marginTop: 8 }}>
        Phác đồ gần nhất được tạo: {prescriptions[0] ? formatDateTime(prescriptions[0].created_at) : "—"}
      </div>
      <PrescriptionEditor
        open={editorOpen}
        patientId={patientId}
        exercises={exercises}
        editing={editing}
        onCancel={() => setEditorOpen(false)}
        onSaved={() => {
          setEditorOpen(false);
          void loadData();
        }}
      />
    </Card>
  );
}
