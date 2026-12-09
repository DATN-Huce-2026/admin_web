import { ArrowLeftOutlined, ReloadOutlined } from "@ant-design/icons";
import { App, Alert, Button, Card, Tabs } from "antd";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { careApi } from "../api/careApi";
import { extractApiErrorMessage } from "../api/axiosClient";
import { PatientProfilePanel } from "../components/patients/PatientProfilePanel";
import { CoursesPanel } from "../components/patients/CoursesPanel";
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
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get("tab") ?? "profile";
  const initialCourseId = Number(searchParams.get("course")) || null;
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
          activeKey={activeTab}
          onChange={(key) => setSearchParams({ tab: key }, { replace: true, state: location.state })}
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
              key: "courses",
              label: "Khóa học",
              children: (
                <CoursesPanel
                  patientId={patientId}
                  doctorId={profile.doctor_id}
                  initialCourseId={initialCourseId}
                />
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
