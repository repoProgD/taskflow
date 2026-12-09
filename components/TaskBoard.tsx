"use client";

import Link from "next/link";
import { useEffect, useState, type SubmitEvent } from "react";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { FormField } from "@/components/FormField";
import {
  isTaskStatus,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
} from "@/lib/taskflow";
import type { TaskStatus } from "@/lib/taskflow";

interface TaskBoardProps {
  projectId: string;
}

interface ProjectResponse {
  id: string;
  title: string;
  description: string;
}

interface TaskResponse {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  assigneeId: string | null;
  assignee: { id: string; name: string; image: string | null } | null;
}

type LoadState = "loading" | "ready" | "not-found" | "error";

export function TaskBoard({ projectId }: TaskBoardProps) {
  const [project, setProject] = useState<ProjectResponse | null>(null);
  const [tasks, setTasks] = useState<TaskResponse[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [reloadKey, setReloadKey] = useState(0);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<TaskStatus>("TODO");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [titleError, setTitleError] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeIsError, setNoticeIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);

  // Load the project and its tasks from the API on mount (and on retry).
  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [projectRes, tasksRes] = await Promise.all([
          fetch(`/api/projects/${projectId}`),
          fetch(`/api/projects/${projectId}/tasks`),
        ]);

        if (cancelled) return;

        if (projectRes.status === 404 || tasksRes.status === 404) {
          setLoadState("not-found");
          return;
        }
        if (!projectRes.ok || !tasksRes.ok) {
          setLoadState("error");
          return;
        }

        const projectData: ProjectResponse = await projectRes.json();
        const tasksData: TaskResponse[] = await tasksRes.json();
        if (cancelled) return;

        setProject(projectData);
        setTasks(tasksData);
        setLoadState("ready");
      } catch {
        if (!cancelled) setLoadState("error");
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [projectId, reloadKey]);

  function retryLoad() {
    setLoadState("loading");
    setReloadKey((key) => key + 1);
  }

  const tasksByStatus: Record<TaskStatus, TaskResponse[]> = {
    TODO: tasks.filter((task) => task.status === "TODO"),
    IN_PROGRESS: tasks.filter((task) => task.status === "IN_PROGRESS"),
    COMPLETED: tasks.filter((task) => task.status === "COMPLETED"),
  };

  function resetForm() {
    setTitle("");
    setDescription("");
    setStatus("TODO");
    setEditingTaskId(null);
    setTitleError("");
    setNotice("");
    setNoticeIsError(false);
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    if (!title.trim()) {
      setTitleError("Enter a task title.");
      setNotice("");
      return;
    }

    if (editingTaskId) {
      setSubmitting(true);
      setNotice("");
      try {
        const response = await fetch(`/api/tasks/${editingTaskId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim() || null,
            status,
          }),
        });

        if (!response.ok) {
          const body = await response.json().catch(() => null);
          setTitleError(body?.error ?? "Could not update the task.");
          return;
        }

        const updated: TaskResponse = await response.json();
        setTasks((current) =>
          current.map((task) => (task.id === updated.id ? updated : task)),
        );
        resetForm();
        setNotice("Task updated.");
      } catch {
        setTitleError("Could not reach the server. Try again.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    setNotice("");
    try {
      const response = await fetch(`/api/projects/${projectId}/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || undefined,
          status,
        }),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setTitleError(body?.error ?? "Could not create the task.");
        return;
      }

      const created: TaskResponse = await response.json();
      setTasks((current) => [...current, created]);
      resetForm();
      setNotice("Task created.");
    } catch {
      setTitleError("Could not reach the server. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function beginEdit(task: TaskResponse) {
    setTitle(task.title);
    setDescription(task.description ?? "");
    setStatus(task.status);
    setEditingTaskId(task.id);
    setTitleError("");
    setNotice("");
  }

  async function changeTaskStatus(task: TaskResponse, nextStatus: string) {
    if (!isTaskStatus(nextStatus) || nextStatus === task.status) return;

    const previous = task.status;
    setNotice("");
    setNoticeIsError(false);
    // Optimistic update: show the change right away.
    setTasks((current) =>
      current.map((item) =>
        item.id === task.id ? { ...item, status: nextStatus } : item,
      ),
    );

    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!response.ok) throw new Error(`Status ${response.status}`);
    } catch {
      // Roll back if the server did not accept the change.
      setTasks((current) =>
        current.map((item) =>
          item.id === task.id ? { ...item, status: previous } : item,
        ),
      );
      setNoticeIsError(true);
      setNotice("Could not update the task status.");
    }
  }

  async function deleteTask(task: TaskResponse) {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;

    setDeletingTaskId(task.id);
    setNotice("");
    setNoticeIsError(false);
    try {
      const response = await fetch(`/api/tasks/${task.id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error(`Status ${response.status}`);
      setTasks((current) => current.filter((item) => item.id !== task.id));
      if (editingTaskId === task.id) resetForm();
      setNotice("Task deleted.");
    } catch {
      setNoticeIsError(true);
      setNotice("Could not delete the task. Try again.");
    } finally {
      setDeletingTaskId(null);
    }
  }

  if (loadState === "loading") {
    return (
      <p role="status" className="text-sm text-slate-600">
        Loading project…
      </p>
    );
  }

  if (loadState === "error") {
    return (
      <div
        role="alert"
        className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
      >
        <p>We could not load this project.</p>
        <Button type="button" onClick={retryLoad}>
          Try again
        </Button>
      </div>
    );
  }

  if (loadState === "not-found" || !project) {
    return (
      <div className="space-y-4">
        <EmptyState
          title="Project not found"
          message="This project does not exist or you are not a member of it."
        />
        <Link
          href="/projects"
          className="inline-flex min-h-10 items-center rounded-lg px-3 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
        >
          Back to projects
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Link
            href="/projects"
            className="text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
          >
            Projects
          </Link>
          <h1 className="text-3xl font-semibold text-slate-950">
            {project.title}
          </h1>
          <p className="max-w-3xl text-sm leading-6 text-slate-600">
            {project.description}
          </p>
        </div>
        <span className="text-sm text-slate-600">
          {tasks.length} {tasks.length === 1 ? "task" : "tasks"}
        </span>
      </header>

      <section aria-labelledby="task-board-heading" className="space-y-4">
        <div>
          <h2
            id="task-board-heading"
            className="text-xl font-semibold text-slate-950"
          >
            Task board
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Tasks are loaded from the database. Creating, editing and changing
            the status of tasks is saved.
          </p>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {TASK_STATUSES.map((columnStatus) => {
            const columnTasks = tasksByStatus[columnStatus];

            return (
              <section
                key={columnStatus}
                aria-labelledby={`column-${columnStatus}`}
                className="min-w-0 border-t-2 border-slate-300 pt-3"
              >
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3
                    id={`column-${columnStatus}`}
                    className="font-semibold text-slate-950"
                  >
                    {TASK_STATUS_LABELS[columnStatus]}
                  </h3>
                  <span className="text-sm text-slate-600">
                    {columnTasks.length}
                  </span>
                </div>

                {columnTasks.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-300 px-3 py-4 text-sm text-slate-600">
                    No tasks
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {columnTasks.map((task) => (
                      <li
                        key={task.id}
                        className="space-y-3 rounded-lg border border-slate-200 bg-white p-4"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h4 className="break-words font-medium text-slate-950">
                              {task.title}
                            </h4>
                            {task.description ? (
                              <p className="mt-1 break-words text-sm leading-5 text-slate-600">
                                {task.description}
                              </p>
                            ) : null}
                          </div>
                          <Badge status={task.status} />
                        </div>

                        <p className="text-xs text-slate-600">
                          Assignee: {task.assignee?.name ?? "Unassigned"}
                        </p>

                        <div className="space-y-2">
                          <label
                            htmlFor={`status-${task.id}`}
                            className="block text-xs font-medium text-slate-700"
                          >
                            Status
                          </label>
                          <select
                            id={`status-${task.id}`}
                            value={task.status}
                            disabled={deletingTaskId === task.id}
                            onChange={(event) =>
                              changeTaskStatus(task, event.currentTarget.value)
                            }
                            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
                          >
                            {TASK_STATUSES.map((option) => (
                              <option key={option} value={option}>
                                {TASK_STATUS_LABELS[option]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="secondary"
                            className="min-h-9 px-3 py-1 text-xs"
                            disabled={submitting || deletingTaskId !== null}
                            onClick={() => beginEdit(task)}
                          >
                            Edit task
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            className="min-h-9 px-3 py-1 text-xs text-red-700"
                            disabled={submitting || deletingTaskId !== null}
                            onClick={() => deleteTask(task)}
                          >
                            {deletingTaskId === task.id
                              ? "Deleting…"
                              : "Delete task"}
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      </section>

      <section
        aria-labelledby="task-form-heading"
        className="max-w-2xl space-y-4"
      >
        <div>
          <h2
            id="task-form-heading"
            className="text-xl font-semibold text-slate-950"
          >
            {editingTaskId ? "Edit task" : "Create a task"}
          </h2>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          <FormField
            id="task-title"
            name="title"
            label="Title"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              if (titleError) setTitleError("");
            }}
            error={titleError}
            required
            disabled={submitting}
          />

          <div className="space-y-2">
            <label
              htmlFor="task-description"
              className="block text-sm font-medium text-slate-900"
            >
              Description (optional)
            </label>
            <textarea
              id="task-description"
              name="description"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              disabled={submitting}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 outline-none transition focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="task-status"
              className="block text-sm font-medium text-slate-900"
            >
              Status
            </label>
            <select
              id="task-status"
              name="status"
              value={status}
              disabled={submitting}
              onChange={(event) => {
                if (isTaskStatus(event.currentTarget.value)) {
                  setStatus(event.currentTarget.value);
                }
              }}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
            >
              {TASK_STATUSES.map((option) => (
                <option key={option} value={option}>
                  {TASK_STATUS_LABELS[option]}
                </option>
              ))}
            </select>
          </div>
          <p
            aria-live="polite"
            className={`min-h-5 text-sm ${
              noticeIsError ? "text-red-700" : "text-emerald-800"
            }`}
          >
            {notice}
          </p>

          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={submitting}>
              {editingTaskId
                ? "Save changes"
                : submitting
                  ? "Creating…"
                  : "Create task"}
            </Button>
            {editingTaskId ? (
              <Button
                type="button"
                variant="secondary"
                disabled={submitting}
                onClick={resetForm}
              >
                Cancel
              </Button>
            ) : null}
          </div>
        </form>
      </section>
    </div>
  );
}
