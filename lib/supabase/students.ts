import type { StudentRecord } from "@/lib/students-mock-data";

export interface StudentRow {
  id: string;
  admission_no: string;
  name: string;
  class_name: string;
  team_id: string | null;
  active: boolean;
  attendance_pct: number;
  days_present: number;
  total_days: number;
  roles_count: number;
  avatar_url: string | null;
}

export const STUDENT_SELECT_COLUMNS =
  "id, admission_no, name, class_name, team_id, active, attendance_pct, days_present, total_days, roles_count, avatar_url";

export function mapStudentRow(row: StudentRow): StudentRecord {
  return {
    id: row.id,
    admissionNo: row.admission_no,
    name: row.name,
    className: row.class_name,
    teamId: row.team_id ?? "",
    active: row.active,
    attendancePct: row.attendance_pct,
    daysPresent: row.days_present,
    totalDays: row.total_days,
    rolesCount: row.roles_count,
    avatarUrl: row.avatar_url ?? undefined,
  };
}
