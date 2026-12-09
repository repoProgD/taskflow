"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import type { Project, Task, TaskStatus } from "@/lib/taskflow";

export type WorkspaceProject = Pick<
  Project,
  "id" | "title" | "description" | "dueDate"
> & { isOwner: boolean };

export interface ProjectDraft {
  id?: string;
  title: string;
  description: string;
  dueDate: Date | null;
  isOwner?: boolean;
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
  updateProject: (project: WorkspaceProject) => void;
  removeProject: (projectId: string) => void;
  addTask: (draft: TaskDraft) => void;
  updateTask: (
    taskId: string,
    updates: Pick<Task, "title" | "description" | "status">,
  ) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function TaskFlowProvider({
  children,
  initialProjects = [],
}: {
  children: ReactNode;
  initialProjects?: WorkspaceProject[];
}) {
  const [projects, setProjects] = useState<WorkspaceProject[]>(initialProjects);
  const [tasks, setTasks] = useState<Task[]>([]);

  function addProject(draft: ProjectDraft) {
    // Keep the id from the database when there is one.
    const project = {
      ...draft,
      id: draft.id ?? crypto.randomUUID(),
      isOwner: draft.isOwner ?? true,
    };
    setProjects((current) => [...current, project]);
    return project;
  }

  function loadProjects(next: WorkspaceProject[]) {
    setProjects(next);
  }

  function updateProject(project: WorkspaceProject) {
    setProjects((current) =>
      current.map((item) => (item.id === project.id ? project : item)),
    );
  }

  function removeProject(projectId: string) {
    setProjects((current) =>
      current.filter((project) => project.id !== projectId),
    );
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
      value={{
        projects,
        tasks,
        addProject,
        loadProjects,
        updateProject,
        removeProject,
        addTask,
        updateTask,
      }}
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
