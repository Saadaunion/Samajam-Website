import type { StudentRecord } from "@/lib/students-mock-data";

const STORAGE_KEY = "samajam.team.portal.students.v1";

export function readStoredTeamStudents(): StudentRecord[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StudentRecord[]) : null;
  } catch {
    return null;
  }
}

export function storeTeamStudents(students: StudentRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(students));
  } catch {
    // Session storage can be unavailable in private or restricted contexts.
  }
}
