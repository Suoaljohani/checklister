export type MaintenanceReport = {
  id: string;
  department_id: string;
  department_name: string;
  device_name: string;
  description: string;
  photo_data_url?: string;
  urgency: "routine" | "urgent";
  status: "new" | "maintenance_contacted" | "in_progress" | "resolved";
  reporter_id: string;
  reporter_name: string;
  admin_note: string;
  sort: number;
  created_at: string;
  updated_at: string;
};

export type EntityName = "departments" | "checklists" | "submissions" | "employees" | "news" | "maintenance_reports";

export type Stats = {
  generated_at: string;
  totals: { today: number; week: number; month: number; all: number; flagged_month: number };
  compliance_today: { done: number; expected: number };