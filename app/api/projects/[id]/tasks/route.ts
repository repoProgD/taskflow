// app/api/projects/[id]/tasks/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { TaskStatus } from "@/generated/prisma/client";

const VALID_STATUSES = Object.values(TaskStatus);

export async function GET(
    _request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    // Only signed-in users can read tasks.
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: projectId } = await params;

    try {
        // The user must be a member of the project (404 hides its existence).
        const membership = await prisma.projectMember.findUnique({
            where: {
                projectId_userId: { projectId, userId: session.user.id },
            },
            select: { id: true },
        });
        if (!membership) {
            return NextResponse.json(
                { error: "Project not found" },
                { status: 404 },
            );
        }

        const tasks = await prisma.task.findMany({
            where: { projectId },
            orderBy: { createdAt: "asc" },
            include: {
                assignee: { select: { id: true, name: true, image: true } },
            },
        });

        return NextResponse.json(tasks, { status: 200 });
    } catch (error) {
        console.error("GET /api/projects/[id]/tasks failed:", error);

        return NextResponse.json(
            { error: "Could not fetch tasks" },
            { status: 500 },
        );
    }
}

export async function POST(
    request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    // Only signed-in users can create tasks.
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: projectId } = await params;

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

    if (typeof title !== "string" || title.trim() === "") {
        return NextResponse.json(
            { error: "title is required" },
            { status: 400 },
        );
    }
    if (
        description !== undefined &&
        description !== null &&
        typeof description !== "string"
    ) {
        return NextResponse.json(
            { error: "description must be a string" },
            { status: 400 },
        );
    }
    if (
        status !== undefined &&
        !VALID_STATUSES.includes(status as TaskStatus)
    ) {
        return NextResponse.json(
            { error: `status must be one of: ${VALID_STATUSES.join(", ")}` },
            { status: 400 },
        );
    }
    if (
        assigneeId !== undefined &&
        assigneeId !== null &&
        typeof assigneeId !== "string"
    ) {
        return NextResponse.json(
            { error: "assigneeId must be a string" },
            { status: 400 },
        );
    }

    try {
        // The user must be a member of the project (404 hides its existence).
        const membership = await prisma.projectMember.findUnique({
            where: {
                projectId_userId: { projectId, userId: session.user.id },
            },
            select: { id: true },
        });
        if (!membership) {
            return NextResponse.json(
                { error: "Project not found" },
                { status: 404 },
            );
        }

        // The assignee, if any, must also be a member of this project.
        if (typeof assigneeId === "string") {
            const assigneeMembership = await prisma.projectMember.findUnique({
                where: {
                    projectId_userId: { projectId, userId: assigneeId },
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

        const task = await prisma.task.create({
            data: {
                title: title.trim(),
                description:
                    typeof description === "string" && description.trim() !== ""
                        ? description.trim()
                        : null,
                status: status as TaskStatus | undefined,
                projectId,
                assigneeId: typeof assigneeId === "string" ? assigneeId : null,
            },
            include: {
                assignee: { select: { id: true, name: true, image: true } },
            },
        });

        return NextResponse.json(task, { status: 201 });
    } catch (error) {
        console.error("POST /api/projects/[id]/tasks failed:", error);

        return NextResponse.json(
            { error: "Could not create task" },
            { status: 500 },
        );
    }
}