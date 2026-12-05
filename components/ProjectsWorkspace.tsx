"use client";

import Link from "next/link";
import { useEffect, useState, type SubmitEvent } from "react";
import { Button } from "@/components/Button";
import { EmptyState } from "@/components/empty-state";
import { FormField } from "@/components/FormField";
import {
    useTaskFlow,
    type WorkspaceProject,
} from "@/components/TaskFlowProvider";

interface ProjectErrors {
    title?: string;
    description?: string;
}

type LoadState = "loading" | "ready" | "error";

interface ProjectResponse {
    id: string;
    title: string;
    description: string;
    dueDate: string | null;
}

function formatDueDate(date: Date) {
    return new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(date);
}

export function ProjectsWorkspace() {
    const { projects, addProject, loadProjects } = useTaskFlow();
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [dueDate, setDueDate] = useState("");
    const [errors, setErrors] = useState<ProjectErrors>({});
    const [notice, setNotice] = useState("");
    const [noticeIsError, setNoticeIsError] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [loadState, setLoadState] = useState<LoadState>("loading");
    const [reloadKey, setReloadKey] = useState(0);

    // Load the user's projects from the database on mount (and on retry).
    useEffect(() => {
        let cancelled = false;

        async function load() {
            try {
                const response = await fetch("/api/projects");
                if (!response.ok) throw new Error(`Status ${response.status}`);

                const data: ProjectResponse[] = await response.json();
                if (cancelled) return;

                const loaded: WorkspaceProject[] = data.map((project) => ({
                    id: project.id,
                    title: project.title,
                    description: project.description,
                    dueDate: project.dueDate ? new Date(project.dueDate) : null,
                }));
                loadProjects(loaded);
                setLoadState("ready");
            } catch {
                if (!cancelled) setLoadState("error");
            }
        }

        load();
        return () => {
            cancelled = true;
        };
        // loadProjects changes on every render; depending on it would loop.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [reloadKey]);

    function retryLoad() {
        setLoadState("loading");
        setReloadKey((key) => key + 1);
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
            const response = await fetch("/api/projects", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: title.trim(),
                    description: description.trim(),
                    dueDate: dueDate || undefined,
                }),
            });

            if (!response.ok) {
                const body = await response.json().catch(() => null);
                setNoticeIsError(true);
                setNotice(body?.error ?? "Could not create the project.");
                return;
            }

            const created: ProjectResponse = await response.json();
            addProject({
                id: created.id,
                title: created.title,
                description: created.description,
                dueDate: created.dueDate ? new Date(created.dueDate) : null,
            });
            setTitle("");
            setDescription("");
            setDueDate("");
            setErrors({});
            setNotice("Project created.");
        } catch {
            setNoticeIsError(true);
            setNotice("Could not reach the server. Try again.");
        } finally {
            setSubmitting(false);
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
                    {loadState === "ready" ? (
                        <span className="text-sm text-slate-500">
                            {projects.length}{" "}
                            {projects.length === 1 ? "project" : "projects"}
                        </span>
                    ) : null}
                </div>

                {loadState === "loading" ? (
                    <p role="status" className="text-sm text-slate-600">
                        Loading projects…
                    </p>
                ) : loadState === "error" ? (
                    <div
                        role="alert"
                        className="space-y-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
                    >
                        <p>We could not load your projects.</p>
                        <Button type="button" onClick={retryLoad}>
                            Try again
                        </Button>
                    </div>
                ) : projects.length === 0 ? (
                    <EmptyState
                        title="No projects yet"
                        message="Create a project to see it listed here."
                    />
                ) : (
                    <ul className="divide-y divide-slate-200 border-y border-slate-200">
                        {projects.map((project) => (
                            <li key={project.id} className="py-4">
                                <Link
                                    href={`/projects/${project.id}`}
                                    className="block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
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
                        Create a project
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
                        className={`min-h-5 text-sm ${noticeIsError ? "text-red-700" : "text-emerald-800"
                            }`}
                    >
                        {notice}
                    </p>
                    <Button type="submit" disabled={submitting}>
                        {submitting ? "Creating…" : "Create project"}
                    </Button>
                </form>
            </section>
        </div>
    );
}