// lib/dashboard.ts
import { prisma } from "@/lib/prisma";

export type ProjectSummary = {
    id: string;
    title: string;
    total: number;
    todo: number;
    inProgress: number;
    completed: number;
};

export type AssignedTask = {
    id: string;
    title: string;
    status: "TODO" | "IN_PROGRESS" | "COMPLETED";
    projectId: string;
    projectTitle: string;
};

export type DashboardData = {
    projects: ProjectSummary[];
    assignedTasks: AssignedTask[];
};

export async function getDashboardData(userId: string): Promise<DashboardData> {
    // Only projects where the user is a member (the owner is also a member).
    const projects = await prisma.project.findMany({
        where: { members: { some: { userId } } },
        orderBy: { createdAt: "desc" },
        select: {
            id: true,
            title: true,
            tasks: { select: { status: true } },
        },
    });

    const projectSummaries: ProjectSummary[] = projects.map((project) => ({
        id: project.id,
        title: project.title,
        total: project.tasks.length,
        todo: project.tasks.filter((t) => t.status === "TODO").length,
        inProgress: project.tasks.filter((t) => t.status === "IN_PROGRESS")
            .length,
        completed: project.tasks.filter((t) => t.status === "COMPLETED").length,
    }));

    // Open tasks assigned to the user, limited to projects they belong to.
    const assigned = await prisma.task.findMany({
        where: {
            assigneeId: userId,
            project: { members: { some: { userId } } },
        },
        orderBy: { updatedAt: "desc" },
        select: {
            id: true,
            title: true,
            status: true,
            projectId: true,
            project: { select: { title: true } },
        },
    });

    const assignedTasks: AssignedTask[] = assigned.map((task) => ({
        id: task.id,
        title: task.title,
        status: task.status,
        projectId: task.projectId,
        projectTitle: task.project.title,
    }));

    return { projects: projectSummaries, assignedTasks };
}