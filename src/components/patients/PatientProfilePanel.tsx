import { App, Alert, Button, Card, Col, Form, Input, Row, Select, Space } from "antd";
import { useEffect, useState } from "react";

import { careApi } from "../../api/careApi";
import { extractApiErrorMessage } from "../../api/axiosClient";
import { usersApi } from "../../api/usersApi";
import { useAuth } from "../../contexts/AuthContext";
import type { PatientProfile, PatientProfileUpdate } from "../../types/care";
import type { User } from "../../types/user";

interface ProfileFormValues {
  doctor_id?: number | null;
  diagnosis?: string | null;
  injury_history?: string | null;
  treatment_goals?: string | null;
  safety_notes?: string | null;
}

interface PatientProfilePanelProps {
  patientId: number;
  profile: PatientProfile;
  onSaved: (profile: PatientProfile) => void;
}

export function PatientProfilePanel({
  patientId,
  profile,
  onSaved,
}: PatientProfilePanelProps) {
  const { message } = App.useApp();
  const { user } = useAuth();
  const [form] = Form.useForm<ProfileFormValues>();
  const [doctors, setDoctors] = useState<User[]>([]);
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [saving, setSaving] = useState(false);

  const isAdmin = user?.role === "admin";

  useEffect(() => {
    form.setFieldsValue({
      doctor_id: profile.doctor_id,
      diagnosis: profile.diagnosis,
      injury_history: profile.injury_history,
      treatment_goals: profile.treatment_goals,
      safety_notes: profile.safety_notes,
    });
  }, [form, profile]);

  useEffect(() => {
    if (!isAdmin) {
      return;
    }
    let cancelled = false;
    setLoadingDoctors(true);
    usersApi
      .list({ role: "doctor", limit: 200 })
      .then((items) => {
        if (!cancelled) {
          setDoctors(items.filter((item) => item.is_active));
        }
      })
      .catch((error) => {
        if (!cancelled) {
          message.error(extractApiErrorMessage(error, "Không thể tải danh sách bác sĩ."));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingDoctors(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isAdmin, message]);

  const handleSave = async (values: ProfileFormValues) => {
    const payload: PatientProfileUpdate = {
      diagnosis: values.diagnosis?.trim() || null,
      injury_history: values.injury_history?.trim() || null,
      treatment_goals: values.treatment_goals?.trim() || null,
      safety_notes: values.safety_notes?.trim() || null,
    };
    if (isAdmin) {
      payload.doctor_id = values.doctor_id ?? null;
    }

    setSaving(true);
    try {
      const updated = await careApi.updatePatientProfile(patientId, payload);
      onSaved(updated);
      message.success("Đã cập nhật hồ sơ bệnh nhân.");
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể lưu hồ sơ bệnh nhân."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title="Hồ sơ điều trị">
      {isAdmin && profile.doctor_id && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message="Đổi bác sĩ sẽ chuyển các phác đồ đang hoạt động sang bác sĩ mới; bỏ phân công sẽ ngừng các phác đồ đó."
        />
      )}

      <Form<ProfileFormValues> form={form} layout="vertical" onFinish={handleSave}>
        {isAdmin && (
          <Form.Item label="Bác sĩ phụ trách" name="doctor_id">
            <Select
              allowClear
              showSearch
              optionFilterProp="label"
              loading={loadingDoctors}
              placeholder="Chọn bác sĩ phụ trách"
              options={doctors.map((doctor) => ({
                value: doctor.id,
                label: `${doctor.full_name} (@${doctor.username})`,
              }))}
            />
          </Form.Item>
        )}

        {!profile.doctor_id && (
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            message="Bệnh nhân chưa được phân công bác sĩ. Cần phân công trước khi tạo phác đồ."
          />
        )}

        <Row gutter={16}>
          <Col xs={24} lg={12}>
            <Form.Item label="Chẩn đoán" name="diagnosis">
              <Input maxLength={500} placeholder="Chẩn đoán hoặc vấn đề cần phục hồi" />
            </Form.Item>
          </Col>
          <Col xs={24} lg={12}>
            <Form.Item label="Mục tiêu điều trị" name="treatment_goals">
              <Input placeholder="Mục tiêu phục hồi" />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item label="Tiền sử chấn thương" name="injury_history">
              <Input.TextArea rows={3} />
            </Form.Item>
          </Col>
          <Col xs={24}>
            <Form.Item label="Lưu ý an toàn" name="safety_notes">
              <Input.TextArea rows={3} placeholder="Giới hạn vận động, dấu hiệu cần dừng tập..." />
            </Form.Item>
          </Col>
        </Row>

        <Space>
          <Button type="primary" htmlType="submit" loading={saving}>
            Lưu hồ sơ
          </Button>
          {profile.doctor_full_name && (
            <span style={{ color: "#667085" }}>Bác sĩ hiện tại: {profile.doctor_full_name}</span>
          )}
        </Space>
      </Form>
    </Card>
  );
}
