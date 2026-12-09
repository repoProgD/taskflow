// app/api/projects/route.ts
import { NextResponse } from "next/server";
import { getPrisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  // Only signed-in users can read projects.
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  try {
    const prisma = getPrisma();
    // Only projects where the user is a member (the owner is also a member).
    const projects = await prisma.project.findMany({
      where: { members: { some: { userId } } },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(
      projects.map((project) => ({
        ...project,
        isOwner: project.ownerId === userId,
      })),
      { status: 200 },
    );
  } catch (error) {
    console.error("GET /api/projects failed:", error);

    return NextResponse.json(
      { error: "Could not fetch projects" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  // The owner is always the signed-in user, never a value from the body.
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const ownerId = session.user.id;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON" },
      { status: 400 },
    );
  }

  const { title, description, dueDate } = (body ?? {}) as Record<
    string,
    unknown
  >;

  if (typeof title !== "string" || title.trim() === "") {
    return NextResponse.json({ error: "title is required" }, { status: 400 });
  }
  if (typeof description !== "string" || description.trim() === "") {
    return NextResponse.json(
      { error: "description is required" },
      { status: 400 },
    );
  }

  let parsedDueDate: Date | null = null;
  if (dueDate !== undefined && dueDate !== null) {
    parsedDueDate = new Date(String(dueDate));
    if (Number.isNaN(parsedDueDate.getTime())) {
      return NextResponse.json(
        { error: "dueDate must be a valid date" },
        { status: 400 },
      );
    }
  }

  try {
    const prisma = getPrisma();
    // A stale session (deleted user) must not reach the foreign key.
    const owner = await prisma.user.findUnique({
      where: { id: ownerId },
      select: { id: true },
    });
    if (!owner) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const project = await prisma.project.create({
      data: {
        title: title.trim(),
        description: description.trim(),
        dueDate: parsedDueDate,
        ownerId,
        members: {
          create: { userId: ownerId, role: "OWNER" },
        },
      },
    });

    return NextResponse.json(project, { status: 201 });
  } catch (error) {
    console.error("POST /api/projects failed:", error);

    return NextResponse.json(
      { error: "Could not create project" },
      { status: 500 },
    );
  }
}
