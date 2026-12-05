"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { Project, Task, TaskStatus } from "@/lib/taskflow";

export type WorkspaceProject = Pick<
    Project,
    "id" | "title" | "description" | "dueDate"
>;

export interface ProjectDraft {
    id?: string;
    title: string;
    description: string;
    dueDate: Date | null;
}

export interface TaskDraft {
    projectId: string;
    title: string;
    description: string | null;
    status: TaskStatus;
}

interface WorkspaceContextValue {
    projects: WorkspaceProject[];
    tasks: Task[];
    addProject: (draft: ProjectDraft) => WorkspaceProject;
    loadProjects: (projects: WorkspaceProject[]) => void;
    addTask: (draft: TaskDraft) => void;
    updateTask: (
        taskId: string,
        updates: Pick<Task, "title" | "description" | "status">,
    ) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function TaskFlowProvider({ children }: { children: ReactNode }) {
    const [projects, setProjects] = useState<WorkspaceProject[]>([]);
    const [tasks, setTasks] = useState<Task[]>([]);

    function addProject(draft: ProjectDraft) {
        // Keep the id from the database when there is one.
        const project = { ...draft, id: draft.id ?? crypto.randomUUID() };
        setProjects((current) => [...current, project]);
        return project;
    }

    function loadProjects(next: WorkspaceProject[]) {
        setProjects(next);
    }

    function addTask(draft: TaskDraft) {
        setTasks((current) => [
            ...current,
            { id: crypto.randomUUID(), ...draft, assigneeId: null },
        ]);
    }

    function updateTask(
        taskId: string,
        updates: Pick<Task, "title" | "description" | "status">,
    ) {
        setTasks((current) =>
            current.map((task) =>
                task.id === taskId ? { ...task, ...updates } : task,
            ),
        );
    }

    return (
        <WorkspaceContext.Provider
            value={{ projects, tasks, addProject, loadProjects, addTask, updateTask }}
        >
            {children}
        </WorkspaceContext.Provider>
    );
}

export function useTaskFlow() {
    const workspace = useContext(WorkspaceContext);

    if (!workspace) {
        throw new Error("useTaskFlow must be used within TaskFlowProvider");
    }

    return workspace;
}