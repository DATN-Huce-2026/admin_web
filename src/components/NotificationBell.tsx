import { BellOutlined } from "@ant-design/icons";
import { App, Badge, Button, Empty, Flex, List, Popover, Spin, Typography } from "antd";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { extractApiErrorMessage } from "../api/axiosClient";
import { notificationsApi } from "../api/notificationsApi";
import type { AppNotification } from "../types/notification";
import { formatDateTime } from "../utils/formatters";

const POLL_INTERVAL_MS = 60_000;
const LIST_LIMIT = 30;

function notificationTarget(notification: AppNotification): string | null {
  const { session_id, patient_id, course_id } = notification.data;
  if (
    (notification.type === "video_submitted" || notification.type === "video_needs_attention") &&
    session_id
  ) {
    return `/reviews?session=${session_id}`;
  }
  if (notification.type === "session_missed" && patient_id) {
    return `/patients/${patient_id}?tab=courses${course_id ? `&course=${course_id}` : ""}`;
  }
  return null;
}

export function NotificationBell() {
  const { message } = App.useApp();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);

  const refreshCount = useCallback(async () => {
    try {
      setUnread(await notificationsApi.unreadCount());
    } catch {
      setUnread(0);
    }
  }, []);

  useEffect(() => {
    void refreshCount();
    const timer = window.setInterval(() => void refreshCount(), POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [refreshCount]);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await notificationsApi.list({ limit: LIST_LIMIT }));
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể tải thông báo."));
    } finally {
      setLoading(false);
    }
  }, [message]);

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (next) {
      void loadList();
      void refreshCount();
    }
  };

  const handleClick = async (notification: AppNotification) => {
    if (!notification.read_at) {
      try {
        const updated = await notificationsApi.markRead(notification.id);
        setItems((current) => current.map((item) => (item.id === updated.id ? updated : item)));
        setUnread((count) => Math.max(0, count - 1));
      } catch (error) {
        message.error(extractApiErrorMessage(error, "Không thể đánh dấu đã đọc."));
      }
    }
    const target = notificationTarget(notification);
    if (target) {
      setOpen(false);
      navigate(target);
    }
  };

  const markAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      const now = new Date().toISOString();
      setItems((current) => current.map((item) => ({ ...item, read_at: item.read_at ?? now })));
      setUnread(0);
    } catch (error) {
      message.error(extractApiErrorMessage(error, "Không thể đánh dấu đã đọc."));
    }
  };

  const content = (
    <div style={{ width: 380 }}>
      <Flex justify="space-between" align="center" style={{ marginBottom: 8 }}>
        <Typography.Text strong>Thông báo</Typography.Text>
        <Button type="link" size="small" disabled={unread === 0} onClick={() => void markAllRead()}>
          Đánh dấu tất cả đã đọc
        </Button>
      </Flex>
      <Spin spinning={loading}>
        {items.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có thông báo" />
        ) : (
          <List
            style={{ maxHeight: 420, overflowY: "auto" }}
            dataSource={items}
            renderItem={(item) => (
              <List.Item
                onClick={() => void handleClick(item)}
                style={{
                  cursor: "pointer",
                  padding: "10px 8px",
                  background: item.read_at ? undefined : "#e6f4ff",
                  borderRadius: 6,
                }}
              >
                <List.Item.Meta
                  title={
                    <Flex justify="space-between" gap={8}>
                      <span>{item.title}</span>
                      {!item.read_at && <Badge status="processing" />}
                    </Flex>
                  }
                  description={
                    <>
                      <div style={{ color: "#344054" }}>{item.body}</div>
                      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                        {formatDateTime(item.created_at)}
                      </Typography.Text>
                    </>
                  }
                />
              </List.Item>
            )}
          />
        )}
      </Spin>
    </div>
  );

  return (
    <Popover
      content={content}
      trigger="click"
      placement="bottomRight"
      open={open}
      onOpenChange={handleOpenChange}
    >
      <Badge count={unread} size="small" overflowCount={99}>
        <Button icon={<BellOutlined />} aria-label="Thông báo" />
      </Badge>
    </Popover>
  );
}
