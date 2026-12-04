// app/api/projects/[id]/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(
    _request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    // Only signed-in users can read a project.
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // In Next 16, params is a Promise and must be awaited.
    const { id } = await params;

    try {
        // Only members can read the project. Non-members get the same 404 as a
        // missing project, so the API does not reveal which ids exist.
        const project = await prisma.project.findFirst({
            where: {
                id,
                members: { some: { userId: session.user.id } },
            },
        });

        if (!project) {
            return NextResponse.json(
                { error: "Project not found" },
                { status: 404 },
            );
        }

        return NextResponse.json(project, { status: 200 });
    } catch (error) {
        console.error("GET /api/projects/[id] failed:", error);

        return NextResponse.json(
            { error: "Could not fetch project" },
            { status: 500 },
        );
    }
}

export async function PATCH(
    request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    // Only signed-in users can update projects.
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return NextResponse.json(
            { error: "Request body must be valid JSON" },
            { status: 400 },
        );
    }

    const { title, description } = (body ?? {}) as Record<string, unknown>;

    // Only the fields present in the body are updated.
    const data: { title?: string; description?: string } = {};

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
        if (typeof description !== "string" || description.trim() === "") {
            return NextResponse.json(
                { error: "description must be a non-empty string" },
                { status: 400 },
            );
        }
        data.description = description.trim();
    }

    if (Object.keys(data).length === 0) {
        return NextResponse.json(
            { error: "No valid fields to update" },
            { status: 400 },
        );
    }

    try {
        // Non-members get the same 404 as a missing project.
        const membership = await prisma.projectMember.findUnique({
            where: {
                projectId_userId: { projectId: id, userId: session.user.id },
            },
            select: { role: true },
        });
        if (!membership) {
            return NextResponse.json(
                { error: "Project not found" },
                { status: 404 },
            );
        }

        // Members can read the project, but only the owner can edit it.
        if (membership.role !== "OWNER") {
            return NextResponse.json(
                { error: "Only the project owner can update the project" },
                { status: 403 },
            );
        }

        const updated = await prisma.project.update({
            where: { id },
            data,
        });

        return NextResponse.json(updated, { status: 200 });
    } catch (error) {
        console.error("PATCH /api/projects/[id] failed:", error);

        return NextResponse.json(
            { error: "Could not update project" },
            { status: 500 },
        );
    }
}

export async function DELETE(
    _request: Request,
    { params }: { params: Promise<{ id: string }> },
) {
    // Only signed-in users can delete projects.
    const session = await auth();
    if (!session?.user?.id) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    try {
        // Non-members get the same 404 as a missing project.
        const membership = await prisma.projectMember.findUnique({
            where: {
                projectId_userId: { projectId: id, userId: session.user.id },
            },
            select: { role: true },
        });
        if (!membership) {
            return NextResponse.json(
                { error: "Project not found" },
                { status: 404 },
            );
        }

        // Only the owner can delete the project.
        if (membership.role !== "OWNER") {
            return NextResponse.json(
                { error: "Only the project owner can delete the project" },
                { status: 403 },
            );
        }

        // Tasks and memberships are removed by onDelete: Cascade.
        await prisma.project.delete({ where: { id } });

        return new NextResponse(null, { status: 204 });
    } catch (error) {
        console.error("DELETE /api/projects/[id] failed:", error);

        return NextResponse.json(
            { error: "Could not delete project" },
            { status: 500 },
        );
    }
}