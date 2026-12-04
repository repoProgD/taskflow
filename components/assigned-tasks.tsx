// components/assigned-tasks.tsx
"use client";

import { useState } from "react";
import type { AssignedTask } from "@/lib/dashboard";
import { EmptyState } from "@/components/empty-state";

const STATUS_LABEL: Record<AssignedTask["status"], string> = {
    TODO: "To do",
    IN_PROGRESS: "In progress",
    COMPLETED: "Completed",
};

// Open tasks first: IN_PROGRESS, then TODO.
const ACTIVE_ORDER = { IN_PROGRESS: 0, TODO: 1 } as const;

export function AssignedTasks({ tasks }: { tasks: AssignedTask[] }) {
    const [showCompleted, setShowCompleted] = useState(false);

    const active = tasks
        .filter((t) => t.status !== "COMPLETED")
        .sort(
            (a, b) =>
                ACTIVE_ORDER[a.status as "IN_PROGRESS" | "TODO"] -
                ACTIVE_ORDER[b.status as "IN_PROGRESS" | "TODO"],
        );
    const completed = tasks.filter((t) => t.status === "COMPLETED");

    if (tasks.length === 0) {
        return (
            <EmptyState
                title="No tasks assigned to you"
                message="Tasks assigned to you will show up here."
            />
        );
    }

    return (
        <div className="space-y-4">
            {active.length === 0 ? (
                <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    You have no active tasks.
                </p>
            ) : (
                <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
                    {active.map((task) => (
                        <TaskRow key={task.id} task={task} />
                    ))}
                </ul>
            )}

            {completed.length > 0 && (
                <div className="space-y-3">
                    <button
                        type="button"
                        onClick={() => setShowCompleted((v) => !v)}
                        aria-expanded={showCompleted}
                        aria-controls="completed-tasks"
                        className="rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950 focus-visible:ring-offset-2 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900 dark:focus-visible:ring-zinc-50"
                    >
                        {showCompleted
                            ? "Hide completed"
                            : `Show completed (${completed.length})`}
                    </button>

                    <ul
                        id="completed-tasks"
                        hidden={!showCompleted}
                        className="divide-y divide-zinc-200 rounded-lg border border-zinc-200 opacity-70 dark:divide-zinc-800 dark:border-zinc-800"
                    >
                        {completed.map((task) => (
                            <TaskRow key={task.id} task={task} />
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
}

function TaskRow({ task }: { task: AssignedTask }) {
    return (
        <li className="flex items-center justify-between gap-4 p-3">
            <div className="min-w-0">
                <p className="truncate text-sm font-medium text-zinc-950 dark:text-zinc-50">
                    {task.title}
                </p>
                <p className="truncate text-xs text-zinc-600 dark:text-zinc-400">
                    {task.projectTitle}
                </p>
            </div>
            <span className="shrink-0 rounded-full border border-zinc-300 px-2 py-0.5 text-xs font-medium text-zinc-700 dark:border-zinc-700 dark:text-zinc-300">
                {STATUS_LABEL[task.status]}
            </span>
        </li>
    );
}
