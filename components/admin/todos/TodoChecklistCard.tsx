"use client";

import React from "react";
import { ArrowRight, CalendarClock, Check, CheckCircle2, Clock, Lock } from "lucide-react";
import { Avatar } from "@/components/admin/shared/Avatar";
import {
  TODO_CATEGORY_META,
  TODO_TEAM_META,
  deriveTaskStatus,
  getAssigneeById,
  type AdminTodoTask,
} from "@/lib/admin-todos-mock-data";

export interface TodoTeamMetaEntry {
  name: string;
  shortName: string;
  dotClass: string;
  colorHex?: string;
}

interface TodoChecklistCardProps {
  task: AdminTodoTask;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onOpenTask: (task: AdminTodoTask) => void;
  teamMetaMap?: Record<string, TodoTeamMetaEntry>;
  readOnly?: boolean;
}

function SegmentedProgressRing({
  done,
  total,
}: {
  done: number;
  total: number;
}) {
  const count = Math.max(1, total);
  const size = 40;
  const center = size / 2;
  const radius = 15;
  const circumference = 2 * Math.PI * radius;
  const gap = count > 1 ? 3.2 : 0;
  const segLen = Math.max(2, circumference / count - gap);
  const degPerSeg = 360 / count;
  const allCompleted = total > 0 && done === total;

  return (
    <div
      className="relative flex h-10 w-10 shrink-0 items-center justify-center"
      aria-label={`${done} of ${total} subtasks completed`}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="h-10 w-10" aria-hidden="true">
        {allCompleted && (
          <circle cx={center} cy={center} r={radius - 1.5} fill="#ECFDF5" />
        )}
        {Array.from({ length: count }).map((_, i) => {
          const isCompleted = total > 0 && i < done;
          const rotateDeg = -90 + i * degPerSeg;
          const strokeColor = allCompleted
            ? "#10B981"
            : isCompleted
            ? "#12161E"
            : "#E2E8F0";
          return (
            <circle
              key={i}
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeDasharray={`${segLen} ${circumference}`}
              transform={`rotate(${rotateDeg} ${center} ${center})`}
            />
          );
        })}
      </svg>
      {allCompleted ? (
        <Check
          className="absolute h-4 w-4 stroke-[2.75] text-emerald-600"
          aria-hidden="true"
        />
      ) : (
        <span className="absolute text-xs font-semibold tabular-nums text-slate-900">
          {done}
        </span>
      )}
    </div>
  );
}

export function TodoChecklistCard({
  task,
  onToggleSubtask,
  onOpenTask,
  teamMetaMap,
  readOnly = false,
}: TodoChecklistCardProps) {
  const totalCount = task.subtasks.length;
  const doneCount = task.subtasks.filter((s) => s.done).length;
  const status = deriveTaskStatus(task.subtasks);
  const lead = getAssigneeById(task.leadAssigneeId);
  const assignees = task.assigneeIds
    .map((id) => getAssigneeById(id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));
  const categoryMeta = TODO_CATEGORY_META[task.category];
  const teamMeta = (teamMetaMap ?? TODO_TEAM_META)[task.teamId];

  const statusPill =
    status === "completed"
      ? {
          label: "Completed",
          cls: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80",
          icon: <CheckCircle2 className="h-3 w-3" aria-hidden="true" />,
        }
      : status === "in-progress"
      ? {
          label: "In progress",
          cls: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/80",
          icon: <Clock className="h-3 w-3" aria-hidden="true" />,
        }
      : {
          label: "Upcoming",
          cls: "bg-sky-50 text-[#234B84] ring-1 ring-inset ring-sky-200/80",
          icon: <CalendarClock className="h-3 w-3" aria-hidden="true" />,
        };

  return (
    <article className="flex flex-col justify-between rounded-[24px] border border-slate-200/80 bg-slate-100/75 p-1.5 transition hover:border-slate-300/90">
      {/* Elevated Inner White Card */}
      <div className="flex-1 rounded-[19px] bg-white p-5 shadow-2xs ring-1 ring-slate-200/40">
        {/* Card Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <SegmentedProgressRing done={doneCount} total={totalCount} />

            <div className="min-w-0">
              <h3 className="truncate text-[15.5px] font-semibold tracking-tight text-slate-900">
                {task.title}
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusPill.cls}`}
                >
                  {statusPill.icon}
                  {statusPill.label}
                </span>
                <span className="text-xs font-medium text-slate-400">
                  Due {task.dueLabel}
                </span>
              </div>
            </div>
          </div>

          {/* Overlapping Assignee Avatars */}
          <div className="flex shrink-0 -space-x-2" aria-label="Task assignees">
            {assignees.slice(0, 3).map((person) => (
              <Avatar
                key={person.id}
                name={person.name}
                src={person.avatarUrl}
                size="sm"
                fallbackGradient={person.avatarGradient}
                className="ring-2 ring-white"
              />
            ))}
          </div>
        </div>

        {/* Team + Category Micro-Tags */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {teamMeta && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/80 bg-slate-50/80 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
              <span
                className={`h-1.5 w-1.5 rounded-full ${teamMeta.dotClass}`}
                style={
                  "colorHex" in teamMeta &&
                  typeof teamMeta.colorHex === "string"
                    ? { backgroundColor: teamMeta.colorHex }
                    : undefined
                }
                aria-hidden="true"
              />
              {teamMeta.shortName}
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${categoryMeta.pillClass}`}
          >
            {categoryMeta.label}
          </span>
          {task.priority === "high" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200/70">
              High priority
            </span>
          )}
          {readOnly && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
              <Lock className="h-2.5 w-2.5" aria-hidden="true" />
              {task.teamId === "general" ? "Admin only" : "View-only"}
            </span>
          )}
        </div>

        {/* Divider */}
        <div className="my-3.5 border-t border-slate-100" />

        {/* Subtasks Checklist */}
        {task.subtasks.length === 0 ? (
          <p className="py-2 text-xs text-slate-400">No subtasks added yet.</p>
        ) : (
          <div className="space-y-1">
            {task.subtasks.map((sub) => {
              const subAssignee = getAssigneeById(sub.assigneeId);
              return (
                <button
                  key={sub.id}
                  type="button"
                  role="checkbox"
                  aria-checked={sub.done}
                  onClick={() => onToggleSubtask(task.id, sub.id)}
                  className={`group flex w-full items-center justify-between gap-2.5 rounded-xl px-2 py-1.5 text-left transition focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    readOnly
                      ? "cursor-not-allowed opacity-70"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition ${
                        sub.done
                          ? "border-[#11151C] bg-[#11151C] text-white"
                          : "border-slate-300 bg-white text-transparent group-hover:border-slate-500"
                      }`}
                    >
                      <Check
                        className="h-2.5 w-2.5 stroke-[3]"
                        aria-hidden="true"
                      />
                    </span>
                    <span
                      className={`truncate text-[13px] transition ${
                        sub.done
                          ? "font-normal text-slate-400 line-through decoration-slate-300"
                          : "font-medium text-slate-800"
                      }`}
                    >
                      {sub.title}
                    </span>
                  </span>

                  {subAssignee && (
                    <Avatar
                      name={subAssignee.name}
                      src={subAssignee.avatarUrl}
                      size="xs"
                      fallbackGradient={subAssignee.avatarGradient}
                      className="opacity-85 group-hover:opacity-100"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Recessed Footer Tray */}
      <div className="flex items-center justify-between px-3.5 py-2.5 text-xs">
        <span className="text-slate-500">
          Assigned to{" "}
          <span className="font-semibold text-slate-800">
            {lead?.name ?? "Main Admin"}
          </span>
        </span>
        <button
          type="button"
          onClick={() => onOpenTask(task)}
          className="inline-flex items-center gap-1 font-semibold text-slate-800 transition hover:text-[#234B84] focus-visible:outline-2 focus-visible:outline-slate-900"
        >
          Open
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
