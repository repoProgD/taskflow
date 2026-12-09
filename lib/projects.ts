import { getPrisma } from "@/lib/prisma";

export async function getUserProjects(userId: string) {
  const prisma = getPrisma();
  const projects = await prisma.project.findMany({
    where: {
      members: { some: { userId } },
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      title: true,
      description: true,
      dueDate: true,
      ownerId: true,
    },
  });

  return projects.map(({ ownerId, ...project }) => ({
    ...project,
    isOwner: ownerId === userId,
  }));
}
