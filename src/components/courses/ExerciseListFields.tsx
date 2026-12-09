import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { Button, Flex, Form, Input, InputNumber, Select } from "antd";

import type { Exercise } from "../../types/exercise";

interface ExerciseListFieldsProps {
  name: string | (string | number)[];
  exercises: Exercise[];
  allowEmpty?: boolean;
}

export function ExerciseListFields({ name, exercises, allowEmpty = false }: ExerciseListFieldsProps) {
  const options = exercises.map((exercise) => ({
    value: exercise.id,
    label: `${exercise.code} — ${exercise.name}`,
  }));

  return (
    <Form.List
      name={name}
      rules={
        allowEmpty
          ? undefined
          : [
              {
                validator: async (_, value: unknown[] | undefined) => {
                  if (!value?.length) {
                    throw new Error("Thêm ít nhất một bài tập.");
                  }
                },
              },
            ]
      }
    >
      {(fields, { add, remove }, { errors }) => (
        <>
          {fields.map((field) => (
            <Flex key={field.key} gap={8} align="start" wrap="wrap">
              <Form.Item
                name={[field.name, "exercise_id"]}
                rules={[
                  { required: true, message: "Chọn bài tập." },
                  ({ getFieldValue }) => ({
                    validator: async (_, value: number | undefined) => {
                      const path = Array.isArray(name) ? name : [name];
                      const rows = (getFieldValue(path) ?? []) as { exercise_id?: number }[];
                      if (value && rows.filter((row) => row?.exercise_id === value).length > 1) {
                        throw new Error("Bài tập bị trùng trong ngày.");
                      }
                    },
                  }),
                ]}
                style={{ flex: "1 1 260px", marginBottom: 8 }}
              >
                <Select showSearch optionFilterProp="label" placeholder="Chọn bài tập" options={options} />
              </Form.Item>
              <Form.Item
                name={[field.name, "target_reps"]}
                rules={[{ required: true, message: "Nhập số rep." }]}
                style={{ marginBottom: 8 }}
              >
                <InputNumber min={1} max={100} suffix="rep" style={{ width: 120 }} />
              </Form.Item>
              <Form.Item name={[field.name, "pass_score"]} style={{ marginBottom: 8 }}>
                <InputNumber min={0} max={100} placeholder="Điểm đạt" style={{ width: 110 }} />
              </Form.Item>
              <Form.Item name={[field.name, "notes"]} style={{ flex: "1 1 180px", marginBottom: 8 }}>
                <Input placeholder="Ghi chú" />
              </Form.Item>
              <Button
                icon={<DeleteOutlined />}
                onClick={() => remove(field.name)}
                aria-label="Xoá bài tập"
              />
            </Flex>
          ))}
          <Button
            type="dashed"
            icon={<PlusOutlined />}
            onClick={() => add({ target_reps: 10 })}
            style={{ marginBottom: 8 }}
          >
            Thêm bài tập
          </Button>
          <Form.ErrorList errors={errors} />
        </>
      )}
    </Form.List>
  );
}
