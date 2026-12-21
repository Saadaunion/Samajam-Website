"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TeamAttendanceSection } from "@/components/team/TeamAttendanceSection";
import { CalendarManagementClient } from "@/components/admin/calendar/CalendarManagementClient";
import { TeamOverviewSection } from "@/components/team/TeamOverviewSection";
import { TeamPortalShell } from "@/components/team/TeamPortalShell";
import { TeamSettingsSection } from "@/components/team/TeamSettingsSection";
import { TeamStudentsSection } from "@/components/team/TeamStudentsSection";
import { TeamTodosSection } from "@/components/team/TeamTodosSection";
import { deriveTaskStatus, type TodoCategory, type TodoPriority } from "@/lib/admin-todos-mock-data";
import { INITIAL_PASSED_SESSIONS, type AttendanceStatus } from "@/lib/attendance-mock-data";
import { INITIAL_CALENDAR_EVENTS } from "@/lib/calendar-engine";
import {
  useBulkStudentStatusMutation,
  useCreateStudentMutation,
  useStudentsQuery,
  useUpdateStudentMutation,
} from "@/lib/hooks/useStudents";
import { useTeamMeQuery } from "@/lib/hooks/useTeamMe";
import {
  useTeamSettingsQuery,
  useUpdateTeamSettingsMutation,
} from "@/lib/hooks/useTeamSettings";
import {
  useAddSubtaskMutation,
  useCreateTodoMutation,
  useDeleteTodoMutation,
  useTodosQuery,
  useToggleSubtaskMutation,
  useUpdateTodoMutation,
} from "@/lib/hooks/useTodos";
import type { StudentRecord } from "@/lib/students-mock-data";
import {
  DEFAULT_TEAM_PORTAL_SETTINGS,
  DEFAULT_TEAM_PORTAL_TEAM_ID,
  type TeamPortalSection,
  type TeamPortalSettings,
} from "@/lib/team-portal-data";
import {
  INITIAL_LEADERS,
  INITIAL_MANAGED_TEAMS,
} from "@/lib/teams-mock-data";

function formatDueLabel(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return `${Number(match[3])} ${months[Number(match[2]) - 1]}`;
}

export function TeamPortalClient({
  initialSection,
}: {
  initialSection: TeamPortalSection;
}) {
  const router = useRouter();
  const { data: meData, isLoading: isMeLoading } = useTeamMeQuery();
  const [activeSection, setActiveSection] =
    useState<TeamPortalSection>(initialSection);
  const [syncedSection, setSyncedSection] =
    useState<TeamPortalSection>(initialSection);

  if (initialSection !== syncedSection) {
    setSyncedSection(initialSection);
    setActiveSection(initialSection);
  }

  const [teamId, setTeamId] = useState(
    () => meData?.team?.id ?? meData?.teams?.[0]?.id ?? DEFAULT_TEAM_PORTAL_TEAM_ID
  );

  useEffect(() => {
    if (meData?.team?.id) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTeamId(meData.team.id);
    }
  }, [meData?.team?.id]);

  const [sessions] = useState(() => INITIAL_PASSED_SESSIONS);
  const [events] = useState(() => INITIAL_CALENDAR_EVENTS);
  const [attendanceStatuses, setAttendanceStatuses] = useState<
    Record<string, AttendanceStatus>
  >({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  }, []);

  const scopedTeams = useMemo(
    () =>
      meData?.teams && meData.teams.length > 0
        ? meData.teams
        : INITIAL_MANAGED_TEAMS,
    [meData?.teams]
  );

  const scopedLeaders = useMemo(
    () =>
      meData?.leaders && meData.leaders.length > 0
        ? meData.leaders
        : INITIAL_LEADERS,
    [meData?.leaders]
  );

  const team = useMemo(() => {
    if (meData?.role === "leader" && meData.team) {
      return meData.team;
    }
    return scopedTeams.find((item) => item.id === teamId) ?? scopedTeams[0];
  }, [meData?.role, meData?.team, scopedTeams, teamId]);

  const activeLeader = useMemo(() => {
    if (meData?.role === "leader" && meData.leader) {
      return meData.leader;
    }
    const primaryId = team.leaderIds[0];
    return (
      scopedLeaders.find((leader) => leader.id === primaryId) ??
      scopedLeaders[0]
    );
  }, [meData?.role, meData?.leader, team.leaderIds, scopedLeaders]);

  const {
    data: studentsData,
    isLoading: isStudentsLoading,
    isFetching: isStudentsFetching,
  } = useStudentsQuery();
  const createStudentMutation = useCreateStudentMutation();
  const updateStudentMutation = useUpdateStudentMutation();
  const bulkStudentStatusMutation = useBulkStudentStatusMutation();

  const effectiveStudents = useMemo(
    () => studentsData ?? meData?.students ?? [],
    [studentsData, meData?.students]
  );

  const scopedTodoTeamId =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      team.id
    )
      ? team.id
      : undefined;

  const {
    data: todosData,
    isLoading: isTodosLoading,
    isFetching: isTodosFetching,
  } = useTodosQuery(scopedTodoTeamId);
  const todos = useMemo(() => todosData ?? [], [todosData]);
  const createTodoMutation = useCreateTodoMutation();
  const updateTodoMutation = useUpdateTodoMutation();
  const deleteTodoMutation = useDeleteTodoMutation();
  const addSubtaskMutation = useAddSubtaskMutation();
  const toggleSubtaskMutation = useToggleSubtaskMutation(scopedTodoTeamId);

  const {
    data: fetchedSettings,
    isLoading: isSettingsLoading,
    isFetching: isSettingsFetching,
  } = useTeamSettingsQuery(team.id);
  const updateSettingsMutation = useUpdateTeamSettingsMutation(team.id);

  const settings = useMemo<TeamPortalSettings>(
    () =>
      fetchedSettings ?? {
        ...DEFAULT_TEAM_PORTAL_SETTINGS,
        motto: team.motto,
      },
    [fetchedSettings, team.motto]
  );

  const badges = useMemo(() => {
    const teamStudents = effectiveStudents.filter(
      (student) => student.active && student.teamId === team.id
    );
    const openTodos = todos.filter(
      (task) =>
        (task.teamId === team.id || task.teamId === "general") &&
        deriveTaskStatus(task.subtasks) !== "completed"
    );
    return {
      students: teamStudents.length,
      todos: openTodos.length,
    };
  }, [effectiveStudents, todos, team.id]);

  const navigate = useCallback(
    (section: TeamPortalSection) => {
      setActiveSection(section);
      router.push(`/team/${section}`, { scroll: false });
    },
    [router]
  );

  const handleSelectTeam = useCallback(
    (nextTeamId: string) => {
      if (meData?.role === "leader") return;
      setTeamId(nextTeamId);
      const nextTeam = (meData?.teams ?? INITIAL_MANAGED_TEAMS).find(
        (item) => item.id === nextTeamId
      );
      if (nextTeam) {
        showToast(`Previewing ${nextTeam.name}`);
      }
    },
    [meData?.role, meData?.teams, showToast]
  );

  const handleCreateStudent = useCallback(
    (input: {
      name: string;
      admissionNo: string;
      className: string;
      avatarUrl?: string;
    }) => {
      createStudentMutation.mutate(
        {
          name: input.name,
          admissionNo: input.admissionNo,
          className: input.className,
          teamId: team.id,
          avatarUrl: input.avatarUrl,
        },
        {
          onSuccess: () => {
            showToast(`${input.name} added to ${team.name}`);
          },
          onError: (err) => {
            showToast(
              err instanceof Error ? err.message : "Failed to add student"
            );
          },
        }
      );
    },
    [createStudentMutation, showToast, team.id, team.name]
  );

  const handleUpdateStudent = useCallback(
    (
      studentId: string,
      patch: {
        name?: string;
        admissionNo?: string;
        className?: string;
        avatarUrl?: string | null;
      }
    ) => {
      const existing = effectiveStudents.find(
        (student) => student.id === studentId
      );
      updateStudentMutation.mutate(
        { id: studentId, ...patch },
        {
          onSuccess: () => {
            showToast(
              `Updated ${patch.name ?? existing?.name ?? "student"}`
            );
          },
          onError: (err) => {
            showToast(
              err instanceof Error ? err.message : "Failed to update student"
            );
          },
        }
      );
    },
    [effectiveStudents, updateStudentMutation, showToast]
  );

  const handleSetStudentsActive = useCallback(
    (studentIds: string[], active: boolean) => {
      if (studentIds.length === 0) return;
      bulkStudentStatusMutation.mutate(
        { ids: studentIds, active },
        {
          onSuccess: () => {
            showToast(
              `${studentIds.length} student(s) marked ${active ? "Active" : "Inactive"}`
            );
          },
          onError: (err) => {
            showToast(
              err instanceof Error ? err.message : "Failed to update status"
            );
          },
        }
      );
    },
    [bulkStudentStatusMutation, showToast]
  );

  const handleIncrementRole = useCallback(
    (studentId: string) => {
      const student = effectiveStudents.find((item) => item.id === studentId);
      if (!student) return;
      updateStudentMutation.mutate(
        { id: studentId, rolesCount: student.rolesCount + 1 },
        {
          onSuccess: () => {
            showToast(
              `Logged a stage role for ${student.name.replace(/ \(.*\)$/, "")}`
            );
          },
          onError: (err) => {
            showToast(
              err instanceof Error ? err.message : "Failed to log stage role"
            );
          },
        }
      );
    },
    [effectiveStudents, updateStudentMutation, showToast]
  );

  const handleToggleSubtask = useCallback(
    (taskId: string, subtaskId: string) => {
      const task = todos.find((item) => item.id === taskId);
      const subtask = task?.subtasks.find((item) => item.id === subtaskId);
      if (!task || !subtask) return;
      toggleSubtaskMutation.mutate(
        { todoId: taskId, subtaskId, done: !subtask.done },
        {
          onError: (err) => {
            showToast(
              err instanceof Error ? err.message : "Failed to update subtask"
            );
          },
        }
      );
    },
    [todos, toggleSubtaskMutation, showToast]
  );

  const handleAddTask = useCallback(
    (input: {
      title: string;
      description: string;
      category: TodoCategory;
      priority: TodoPriority;
      dueDate: string;
      checklist: string[];
    }) => {
      createTodoMutation.mutate(
        {
          title: input.title,
          description: input.description,
          category: input.category,
          teamId: team.id,
          priority: input.priority,
          dueDate: input.dueDate,
          leadAssigneeId: activeLeader?.id ?? team.leaderIds[0] ?? "admin",
          subtasks:
            input.checklist.length > 0
              ? input.checklist
              : ["Review the requirements"],
        },
        {
          onError: (err) => {
            showToast(
              err instanceof Error ? err.message : "Failed to create task"
            );
          },
        }
      );
    },
    [team.id, team.leaderIds, activeLeader?.id, createTodoMutation, showToast]
  );

  const handleSetStatus = useCallback(
    (sessionId: string, studentId: string, status: AttendanceStatus) => {
      setAttendanceStatuses((prev) => ({
        ...prev,
        [`${sessionId}:${studentId}`]: status,
      }));
    },
    []
  );

  const handleSetManyStatuses = useCallback(
    (sessionId: string, studentIds: string[], status: AttendanceStatus) => {
      setAttendanceStatuses((prev) => {
        const next = { ...prev };
        for (const studentId of studentIds) {
          next[`${sessionId}:${studentId}`] = status;
        }
        return next;
      });
    },
    []
  );

  const handleSaveAttendance = useCallback(
    (sessionId: string) => {
      const session = sessions.find((item) => item.id === sessionId);
      showToast(
        `Attendance saved${session ? ` for ${session.dateShort}` : ""}`
      );
    },
    [sessions, showToast]
  );

  const handleUpdateTask = useCallback(
    (input: {
      id: string;
      title: string;
      description: string;
      priority: TodoPriority;
      dueDate: string;
    }) => {
      updateTodoMutation.mutate(input, {
        onSuccess: () => {
          showToast(`Updated "${input.title}"`);
        },
        onError: (err) => {
          showToast(err instanceof Error ? err.message : "Failed to update task");
        },
      });
    },
    [updateTodoMutation, showToast]
  );

  const handleDeleteTask = useCallback(
    (taskId: string) => {
      deleteTodoMutation.mutate(taskId, {
        onSuccess: () => {
          showToast("Task deleted");
        },
        onError: (err) => {
          showToast(err instanceof Error ? err.message : "Failed to delete task");
        },
      });
    },
    [deleteTodoMutation, showToast]
  );

  const handleAddSubtask = useCallback(
    (taskId: string, title: string) => {
      addSubtaskMutation.mutate(
        {
          todoId: taskId,
          title,
          assigneeId: activeLeader?.id ?? team.leaderIds[0] ?? "admin",
        },
        {
          onError: (err) => {
            showToast(
              err instanceof Error ? err.message : "Failed to add subtask"
            );
          },
        }
      );
    },
    [addSubtaskMutation, activeLeader?.id, team.leaderIds, showToast]
  );

  const handleUpdateSettings = useCallback(() => {
    // Draft edits are managed inside TeamSettingsSection until Save is clicked.
  }, []);

  const handleSaveSettings = useCallback(
    (nextSettings?: TeamPortalSettings) => {
      const payload = nextSettings ?? settings;
      updateSettingsMutation.mutate(payload, {
        onSuccess: () => {
          showToast(`${team.name} preferences saved`);
        },
        onError: (err) => {
          showToast(
            err instanceof Error ? err.message : "Failed to save settings"
          );
        },
      });
    },
    [settings, updateSettingsMutation, showToast, team.name]
  );

  if (isMeLoading && !meData) {
    return (
      <div className="min-h-screen w-full bg-[#F2F3F6] p-4 lg:flex lg:h-screen lg:gap-4">
        <div className="hidden h-full w-[250px] shrink-0 animate-pulse rounded-2xl bg-white/80 lg:block" />
        <div className="flex-1 animate-pulse rounded-[28px] bg-white/80 p-8">
          <div className="h-8 w-56 rounded bg-slate-200" />
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="h-28 rounded-2xl bg-slate-100" />
            <div className="h-28 rounded-2xl bg-slate-100" />
            <div className="h-28 rounded-2xl bg-slate-100" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <TeamPortalShell
      team={team}
      teams={scopedTeams}
      activeLeader={activeLeader}
      activeSection={activeSection}
      badges={badges}
      onSelectSection={navigate}
      onSelectTeam={handleSelectTeam}
      toastMessage={toastMessage}
    >
      {activeSection === "overview" && (
        <TeamOverviewSection
          team={team}
          leaders={scopedLeaders}
          students={effectiveStudents}
          todos={todos}
          sessions={sessions}
          events={events}
          targetAttendancePct={settings.targetAttendancePct}
          onNavigate={navigate}
          onShowToast={showToast}
        />
      )}

      {activeSection === "students" && (
        <TeamStudentsSection
          key={team.id}
          team={team}
          students={effectiveStudents}
          isLoading={isStudentsLoading && effectiveStudents.length === 0}
          isFetching={isStudentsFetching}
          onCreateStudent={handleCreateStudent}
          onUpdateStudent={handleUpdateStudent}
          onSetStudentsActive={handleSetStudentsActive}
          onIncrementRole={handleIncrementRole}
          onShowToast={showToast}
          onNavigate={navigate}
        />
      )}

      {activeSection === "attendance" && (
        <TeamAttendanceSection
          key={team.id}
          team={team}
          leaders={scopedLeaders}
          students={effectiveStudents}
          sessions={sessions}
          statuses={attendanceStatuses}
          onSetStatus={handleSetStatus}
          onSetManyStatuses={handleSetManyStatuses}
          onSave={handleSaveAttendance}
          onShowToast={showToast}
        />
      )}

      {activeSection === "calendar" && (
        <CalendarManagementClient
          variant="team"
          team={team}
          onShowToast={showToast}
          onNavigate={navigate}
        />
      )}

      {activeSection === "todos" && (
        <TeamTodosSection
          key={team.id}
          team={team}
          leaders={scopedLeaders}
          tasks={todos}
          isMainAdmin={meData?.role === "admin"}
          isLoading={isTodosLoading && !todosData}
          isFetching={isTodosFetching}
          onToggleSubtask={handleToggleSubtask}
          onAddTask={handleAddTask}
          onUpdateTask={handleUpdateTask}
          onDeleteTask={handleDeleteTask}
          onAddSubtask={handleAddSubtask}
          onShowToast={showToast}
          onNavigate={navigate}
        />
      )}

      {activeSection === "settings" && (
        <TeamSettingsSection
          key={team.id}
          team={team}
          leaders={scopedLeaders}
          settings={settings}
          isLoading={isSettingsLoading && !fetchedSettings}
          isFetching={isSettingsFetching}
          isSaving={updateSettingsMutation.isPending}
          onUpdate={handleUpdateSettings}
          onSave={handleSaveSettings}
          onNavigate={navigate}
        />
      )}
    </TeamPortalShell>
  );
}
