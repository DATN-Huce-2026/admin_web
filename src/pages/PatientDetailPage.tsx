import { ArrowLeftOutlined, ReloadOutlined } from "@ant-design/icons";
import { App, Alert, Button, Card, Tabs } from "antd";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";

import { careApi } from "../api/careApi";
import { extractApiErrorMessage } from "../api/axiosClient";
import { PatientProfilePanel } from "../components/patients/PatientProfilePanel";
import { PrescriptionsPanel } from "../components/patients/PrescriptionsPanel";
import { PatientProgressPanel } from "../components/patients/PatientProgressPanel";
import { PageHeader } from "../components/PageHeader";
import type { PatientProfile } from "../types/care";

interface PatientRouteState {
  patientName?: string;
}

export function PatientDetailPage() {
  const { message } = App.useApp();
  const { patientId: rawPatientId } = useParams();
  const patientId = Number(rawPatientId);
  const location = useLocation();
  const navigate = useNavigate();
  const routeState = location.state as PatientRouteState | null;
  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async () => {
    if (!Number.isSafeInteger(patientId) || patientId <= 0) {
      return;
    }
    setLoading(true);
    try {
      setProfile(await careApi.getPatientProfile(patientId));
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể tải hồ sơ bệnh nhân."));
    } finally {
      setLoading(false);
    }
  }, [message, patientId]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const patientName = useMemo(
    () => routeState?.patientName || `Bệnh nhân #${patientId}`,
    [patientId, routeState?.patientName],
  );

  if (!Number.isSafeInteger(patientId) || patientId <= 0) {
    return <Navigate to="/patients" replace />;
  }

  return (
    <div>
      <PageHeader
        title={patientName}
        subtitle={`Hồ sơ chăm sóc bệnh nhân #${patientId}`}
        extra={
          <>
            <Button icon={<ReloadOutlined />} onClick={() => void loadProfile()} loading={loading}>
              Làm mới
            </Button>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate("/patients")}>
              Danh sách bệnh nhân
            </Button>
          </>
        }
      />

      {loading && !profile ? (
        <Card loading />
      ) : profile ? (
        <Tabs
          items={[
            {
              key: "profile",
              label: "Hồ sơ điều trị",
              children: (
                <PatientProfilePanel
                  patientId={patientId}
                  profile={profile}
                  onSaved={setProfile}
                />
              ),
            },
            {
              key: "prescriptions",
              label: "Phác đồ tập",
              children: (
                <PrescriptionsPanel patientId={patientId} doctorId={profile.doctor_id} />
              ),
            },
            {
              key: "progress",
              label: "Buổi tập & tiến độ",
              children: <PatientProgressPanel patientId={patientId} />,
            },
          ]}
        />
      ) : (
        <Alert
          type="error"
          showIcon
          message="Không tải được bệnh nhân"
          description="Kiểm tra quyền truy cập hoặc thử tải lại hồ sơ."
          action={<Button onClick={() => void loadProfile()}>Thử lại</Button>}
        />
      )}
    </div>
  );
}
