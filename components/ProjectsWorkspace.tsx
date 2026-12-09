"use client";

import Link from "next/link";
import { useEffect, useState, type SubmitEvent } from "react";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/EmptyState";
import { FormField } from "@/components/FormField";
import {
  useTaskFlow,
  type WorkspaceProject,
} from "@/components/TaskFlowProvider";

interface ProjectErrors {
  title?: string;
  description?: string;
}

interface ProjectResponse {
  id: string;
  title: string;
  description: string;
  dueDate: string | null;
  isOwner?: boolean;
}

interface ProjectsWorkspaceProps {
  initialProjects: WorkspaceProject[];
}

function formatDueDate(date: Date) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(date);
}

export function ProjectsWorkspace({ initialProjects }: ProjectsWorkspaceProps) {
  const { projects, addProject, loadProjects, updateProject, removeProject } =
    useTaskFlow();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [errors, setErrors] = useState<ProjectErrors>({});
  const [notice, setNotice] = useState("");
  const [noticeIsError, setNoticeIsError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(
    null,
  );

  // Initialize the global context with the projects loaded by the server.
  useEffect(() => {
    loadProjects(initialProjects);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialProjects]);

  function resetForm() {
    setTitle("");
    setDescription("");
    setDueDate("");
    setEditingProjectId(null);
    setErrors({});
  }

  function beginEdit(project: WorkspaceProject) {
    setEditingProjectId(project.id);
    setTitle(project.title);
    setDescription(project.description);
    setDueDate(
      project.dueDate
        ? `${project.dueDate.getFullYear()}-${String(
            project.dueDate.getMonth() + 1,
          ).padStart(
            2,
            "0",
          )}-${String(project.dueDate.getDate()).padStart(2, "0")}`
        : "",
    );
    setErrors({});
    setNotice("");
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const nextErrors: ProjectErrors = {};
    if (!title.trim()) nextErrors.title = "Enter a project title.";
    if (!description.trim()) {
      nextErrors.description = "Enter a project description.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setNotice("");
      return;
    }

    setSubmitting(true);
    setNotice("");
    setNoticeIsError(false);

    try {
      const response = await fetch(
        editingProjectId
          ? `/api/projects/${editingProjectId}`
          : "/api/projects",
        {
          method: editingProjectId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: title.trim(),
            description: description.trim(),
            dueDate: dueDate
              ? new Date(`${dueDate}T12:00:00`).toISOString()
              : null,
          }),
        },
      );

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setNoticeIsError(true);
        setNotice(
          body?.error ??
            `Could not ${editingProjectId ? "update" : "create"} the project.`,
        );
        return;
      }

      const created: ProjectResponse = await response.json();
      const currentProject = projects.find((item) => item.id === created.id);
      const project: WorkspaceProject = {
        id: created.id,
        title: created.title,
        description: created.description,
        dueDate: created.dueDate ? new Date(created.dueDate) : null,
        isOwner: created.isOwner ?? currentProject?.isOwner ?? true,
      };
      if (editingProjectId) {
        updateProject(project);
      } else {
        addProject(project);
      }
      resetForm();
      setNotice(editingProjectId ? "Project updated." : "Project created.");
    } catch {
      setNoticeIsError(true);
      setNotice("Could not reach the server. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function requestError(response: Response) {
    return response.json().catch(() => null) as Promise<{
      error?: string;
    } | null>;
  }

  async function handleDelete(projectId: string, projectTitle: string) {
    if (
      !window.confirm(
        `Delete "${projectTitle}"? Its tasks and memberships will also be deleted.`,
      )
    ) {
      return;
    }

    setDeletingProjectId(projectId);
    setNotice("");
    setNoticeIsError(false);
    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const body = await requestError(response);
        throw new Error(body?.error ?? "Could not delete the project.");
      }
      removeProject(projectId);
      if (editingProjectId === projectId) resetForm();
      setNotice("Project deleted.");
    } catch (error) {
      setNoticeIsError(true);
      setNotice(
        error instanceof Error ? error.message : "Could not reach the server.",
      );
    } finally {
      setDeletingProjectId(null);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.8fr)]">
      <section aria-labelledby="project-list-heading" className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2
              id="project-list-heading"
              className="text-xl font-semibold text-slate-950"
            >
              Your projects
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Projects are saved to the database.
            </p>
          </div>

          <span className="text-sm text-slate-600">
            {projects.length} {projects.length === 1 ? "project" : "projects"}
          </span>
        </div>

        {projects.length === 0 ? (
          <EmptyState
            title="No projects yet"
            message="Create a project to see it listed here."
          />
        ) : (
          <ul className="divide-y divide-slate-200 border-y border-slate-200">
            {projects.map((project) => (
              <li key={project.id} className="py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <Link
                    href={`/projects/${project.id}`}
                    className="min-w-0 flex-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="font-semibold text-slate-950">
                        {project.title}
                      </h3>
                      {project.dueDate ? (
                        <span className="text-sm text-slate-600">
                          Due {formatDueDate(project.dueDate)}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 text-sm leading-6 text-slate-600">
                      {project.description}
                    </p>
                  </Link>
                  {project.isOwner ? (
                    <div className="flex shrink-0 gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        className="min-h-9 px-3 py-1 text-xs"
                        disabled={submitting || deletingProjectId !== null}
                        onClick={() => beginEdit(project)}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        className="min-h-9 px-3 py-1 text-xs text-red-700"
                        disabled={submitting || deletingProjectId !== null}
                        onClick={() => handleDelete(project.id, project.title)}
                      >
                        {deletingProjectId === project.id
                          ? "Deleting…"
                          : "Delete"}
                      </Button>
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="create-project-heading" className="space-y-4">
        <div>
          <h2
            id="create-project-heading"
            className="text-xl font-semibold text-slate-950"
          >
            {editingProjectId ? "Edit project" : "Create a project"}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Title and description are required.
          </p>
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          <FormField
            id="project-title"
            name="title"
            label="Title"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              if (errors.title) {
                setErrors((current) => ({ ...current, title: undefined }));
              }
            }}
            error={errors.title}
          />

          <div className="space-y-2">
            <label
              htmlFor="project-description"
              className="block text-sm font-medium text-slate-900"
            >
              Description
            </label>
            <textarea
              id="project-description"
              name="description"
              rows={3}
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                if (errors.description) {
                  setErrors((current) => ({
                    ...current,
                    description: undefined,
                  }));
                }
              }}
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={
                errors.description ? "project-description-error" : undefined
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 outline-none transition focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
            />
            {errors.description ? (
              <p
                id="project-description-error"
                className="text-sm text-red-700"
              >
                {errors.description}
              </p>
            ) : null}
          </div>

          <FormField
            id="project-due-date"
            name="dueDate"
            label="Due date (optional)"
            type="date"
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
          />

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
              {submitting
                ? editingProjectId
                  ? "Saving…"
                  : "Creating…"
                : editingProjectId
                  ? "Save changes"
                  : "Create project"}
            </Button>
            {editingProjectId ? (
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
