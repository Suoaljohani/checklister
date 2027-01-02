/** check = item present ✓ / missing ✗; heading = section title only (no value). */
export type FieldType = "number" | "text" | "select" | "yesno" | "check" | "heading";

export type Field = {
  key: string;
  label_en: string;
  label_ar: string;
  type: FieldType;
  unit?: string;
  min?: number | null;
  max?: number | null;
  required: boolean;
  options?: string[];
  /** Expected quantity printed next to the item, e.g. "2 each". */
  qty?: string;
  /** check / yesno: open the camera when ticked and attach the photo. */
  photo?: boolean;
};

export type ShiftCode = "M" | "A" | "N";

/** A check window in hospital time, "HH:MM". End before start means it crosses midnight. */
export type ShiftWindow = { code: ShiftCode; start: string; end: string };

export type Department = {
  id: string;
  slug: string;
  name_en: string;
  name_ar: string;
  icon: string;
  sort: number;
  active: boolean;
  created_at: string;
};

export type Checklist = {
  id: string;
  department_id: string;
  title_en: string;
  title_ar: string;
  icon: string;
  color: string;
  fields: Field[];
  range_note: string;
  footer_note: string;
  orientation: "portrait" | "landscape";
  /** Report style. table = one row per entry; grid = items down the side, entries across (like the paper forms). */
  layout?: "table" | "grid" | null;
  /** Hash of the code staff must enter to open this checklist. Empty = not locked. Never sent to the browser. */
  lock_hash?: string;
  /** Sent to the browser instead of lock_hash. */
  locked?: boolean;
  /** Shift windows. Null or empty = not shift-controlled (works as before). */
  shifts?: ShiftWindow[] | null;
  /** Weekdays (0 = Sunday) it must be checked on. Null = every day, [] = missed checks are not marked. */
  required_days?: number[] | null;
  sort: number;
  active: boolean;
  created_at: string;
};

export type FieldValue = string | number | boolean | null;

export type Submission = {
  id: string;
  checklist_id: string;
  department_id: string;
  employee_name: string;
  employee_no: string;
  submitted_at: string;
  values: Record<string, FieldValue>;
  signature: string;
  /** Photos taken for fields, keyed by field key (JPEG data URLs). Left out of list views. */
  photos?: Record<string, string>;
  /** Shift-controlled checklists only: the shift and its operating date (YYYY-MM-DD). */
  shift_code?: ShiftCode | null;
  shift_date?: string | null;
  /** Report rows only, never stored: a required check nobody made (N/C). */
  missed?: boolean;
  flagged: boolean;
  note: string;
};

export type Settings = {
  header_en: string[];
  header_ar: string[];
  copyright_owner: string;
  timezone: string;
  admin_password_hash?: string;
};

export type Employee = {
  id: string;
  name: string;
  name_ar: string;
  employee_no: string;
  job_title: string;
  /** Never sent to the browser. */
  password_hash?: string;
  /** Shifts this employee may check. Null = all shifts. */
  allowed_shifts?: ShiftCode[] | null;
  /** Checklists counted in this employee's statistics. Null = all. Does not limit what they may check. */
  tracked_checklists?: string[] | null;
  active: boolean;
  sort: number;
  created_at: string;
};

/** A post in the staff news feed. Media files live in storage; only their paths are stored here. */
export type NewsPost = {
  id: string;
  kind: "image" | "video" | "text";
  caption: string;
  /** Storage path of the photo or video ("" for text posts). */
  media_path: string;
  /** Storage path of a video's cover image. */
  poster_path: string;
  width: number;
  height: number;
  /** Background colour for text posts. */
  bg: string;
  pinned: boolean;
  active: boolean;
  sort: number;
  created_at: string;
};

/** Admin note about a record. Must be confirmed before the employee's next check of that list. */
export type CheckNote = {
  id: string;
  submission_id: string;
  checklist_id: string;
  employee_id: string;
  /** When the check the note is about was made. */
  record_at: string;
  text: string;
  read_at: string | null;
  sort: number;
  created_at: string;
};

/** out = finishing the shift, in = starting it. */
export type HandoverRole = "out" | "in";

/** One nurse's side of a shift endorsement (see src/lib/handover.ts). */
export type Handover = {
  id: string;
  department_id: string;
  department_name: string;
  role: HandoverRole;
  employee_id: string;
  employee_name: string;
  employee_no: string;
  /** This nurse's own code, shown only on their phone. */
  code: string;
  expires_at: string;
  /** The row whose code this nurse typed. */
  peer_id: string | null;
  peer_at: string | null;
  attempts: number;
  cancelled: boolean;
  sort: number;
  created_at: string;
  updated_at: string;
};

export type EntityName = "departments" | "checklists" | "submissions" | "employees" | "news" | "shift_handovers" | "check_notes";

export type Stats = {
  generated_at: string;
  totals: { today: number; week: number; month: number; all: number; flagged_month: number };
  compliance_today: { done: number; expected: number };
  trend: { date: string; count: number; flagged: number }[];
  per_checklist: {
    id: string;
    title_en: string;
    title_ar: string;
    icon: string;
    color: string;
    department: string;
    department_id: string;
    done_today: boolean;
    month_count: number;
    last_at: string | null;
    series: { at: string; value: number | null }[];
    primary_label: string;
    primary_unit: string;
    min: number | null;
    max: number | null;
  }[];
  recent: {
    id: string;
    checklist: string;
    icon: string;
    color: string;
    employee_name: string;
    submitted_at: string;
    flagged: boolean;
    summary: string;
  }[];
  top_staff: { name: string; count: number }[];
};
