// app/api/tasks/[id]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { TaskStatus } from "@/generated/prisma/client";

const VALID_STATUSES = Object.values(TaskStatus);

export async function PATCH(
    request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    // Only signed-in users can update tasks.
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: taskId } = await params;

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { error: "Request body must be valid JSON" },
            { status: 400 },
        );
    }

    const { title, description, status, assigneeId } = (body ?? {}) as Record<
        string,
        unknown
    >;

    // Only the fields present in the body are updated.
    const data: {
        title?: string;
        description?: string | null;
        status?: TaskStatus;
        assigneeId?: string | null;
    } = {};

    if (title !== undefined) {
        if (typeof title !== "string" || title.trim() === "") {
            return NextResponse.json(
                { error: "title must be a non-empty string" },
                { status: 400 },
            );
        }
        data.title = title.trim();
    }
    if (description !== undefined) {
        if (description !== null && typeof description !== "string") {
            return NextResponse.json(
                { error: "description must be a string or null" },
                { status: 400 },
            );
        }
        data.description =
            typeof description === "string" && description.trim() !== ""
                ? description.trim()
                : null;
    }
    if (status !== undefined) {
        if (!VALID_STATUSES.includes(status as TaskStatus)) {
            return NextResponse.json(
                {
                    error: `status must be one of: ${VALID_STATUSES.join(", ")}`,
                },
                { status: 400 },
            );
        }
        data.status = status as TaskStatus;
    }
    if (assigneeId !== undefined) {
        if (assigneeId !== null && typeof assigneeId !== "string") {
            return NextResponse.json(
                { error: "assigneeId must be a string or null" },
                { status: 400 },
            );
        }
        data.assigneeId = assigneeId;
    }

    if (Object.keys(data).length === 0) {
        return NextResponse.json(
            { error: "No valid fields to update" },
            { status: 400 },
        );
    }

    try {
        // The task must exist and the user must be a member of its project
        // (404 in both cases, so the task's existence is not revealed).
        const task = await prisma.task.findUnique({
            where: { id: taskId },
            select: { projectId: true },
        });
        if (!task) {
            return NextResponse.json(
                { error: "Task not found" },
                { status: 404 },
            );
        }

        const membership = await prisma.projectMember.findUnique({
            where: {
                projectId_userId: {
                    projectId: task.projectId,
                    userId: session.user.id,
                },
            },
            select: { id: true },
        });
        if (!membership) {
            return NextResponse.json(
                { error: "Task not found" },
                { status: 404 },
            );
        }

        // The new assignee, if any, must also be a member of the project.
        if (typeof data.assigneeId === "string") {
            const assigneeMembership = await prisma.projectMember.findUnique({
                where: {
                    projectId_userId: {
                        projectId: task.projectId,
                        userId: data.assigneeId,
                    },
                },
                select: { id: true },
            });
            if (!assigneeMembership) {
                return NextResponse.json(
                    { error: "assigneeId must be a member of the project" },
                    { status: 400 },
                );
            }
        }

        const updated = await prisma.task.update({
            where: { id: taskId },
            data,
            include: {
                assignee: { select: { id: true, name: true, image: true } },
            },
        });

        return NextResponse.json(updated, { status: 200 });
    } catch (error) {
        console.error("PATCH /api/tasks/[id] failed:", error);

        return NextResponse.json(
            { error: "Could not update task" },
            { status: 500 },
        );
    }
}

export async function DELETE(
    _request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    // Only signed-in users can delete tasks.
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: taskId } = await params;

    try {
        // The task must exist and the user must be a member of its project
        // (404 in both cases, so the task's existence is not revealed).
        const task = await prisma.task.findUnique({
            where: { id: taskId },
            select: { projectId: true },
        });
        if (!task) {
            return NextResponse.json(
                { error: "Task not found" },
                { status: 404 },
            );
        }

        const membership = await prisma.projectMember.findUnique({
            where: {
                projectId_userId: {
                    projectId: task.projectId,
                    userId: session.user.id,
                },
            },
            select: { id: true },
        });
        if (!membership) {
            return NextResponse.json(
                { error: "Task not found" },
                { status: 404 },
            );
        }

        await prisma.task.delete({ where: { id: taskId } });

        return new NextResponse(null, { status: 204 });
    } catch (error) {
        console.error("DELETE /api/tasks/[id] failed:", error);

        return NextResponse.json(
            { error: "Could not delete task" },
            { status: 500 },
        );
    }
}