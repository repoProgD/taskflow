import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getDashboardData, type DashboardData } from "@/lib/dashboard";
import { EmptyState } from "@/components/empty-state";
import { PageSection } from "@/components/page-section";
import { AssignedTasks } from "@/components/assigned-tasks";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "View TaskFlow project summaries and task progress.",
};

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950">
          Dashboard
        </h1>
        <p className="max-w-3xl text-base leading-7 text-slate-600">
          Progress for the projects you belong to.
        </p>
      </header>

      {/* Reads the session and the database, so it must be inside Suspense. */}
      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </div>
  );
}

async function DashboardContent() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  // redirect() must stay outside try/catch, so the data is loaded here.
  let data: DashboardData | null = null;
  try {
    data = await getDashboardData(session.user.id);
  } catch (error) {
    console.error("Dashboard failed to load:", error);
  }

  if (!data) {
    return (
      <div
        role="alert"
        className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
      >
        We could not load your dashboard. Please try again later.
      </div>
    );
  }

  return (
    <>
      <PageSection
        title="Project overview"
        description="Total, completed and incomplete tasks for each project you can access."
      >
        {data.projects.length === 0 ? (
          <EmptyState
            title="No projects yet"
            message="When you create or join a project, its progress will show up here."
          />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.projects.map((project) => {
              const percent =
                project.total === 0
                  ? 0
                  : Math.round((project.completed / project.total) * 100);

              return (
                <li
                  key={project.id}
                  className="rounded-lg border border-slate-200 bg-white p-4"
                >
                  <h3 className="font-medium text-slate-950">
                    {project.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    {project.total === 0
                      ? "No tasks yet"
                      : `${project.completed} of ${project.total} tasks completed`}
                  </p>

                  <div
                    role="progressbar"
                    aria-label={`${project.title} progress`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={percent}
                    className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200"
                  >
                    <div
                      className="h-full bg-indigo-600 transition-all"
                      style={{ width: `${percent}%` }}
                    />
                  </div>

                  <dl className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                    <div className="flex gap-1">
                      <dt>To do:</dt>
                      <dd>{project.todo}</dd>
                    </div>
                    <div className="flex gap-1">
                      <dt>In progress:</dt>
                      <dd>{project.inProgress}</dd>
                    </div>
                    <div className="flex gap-1">
                      <dt>Completed:</dt>
                      <dd>{project.completed}</dd>
                    </div>
                  </dl>
                </li>
              );
            })}
          </ul>
        )}
      </PageSection>

      <PageSection
        title="My tasks"
        description="Tasks assigned to you. Completed tasks are hidden by default."
      >
        <AssignedTasks tasks={data.assignedTasks} />
      </PageSection>
    </>
  );
}

function DashboardSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <span className="sr-only">Loading dashboard...</span>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-32 animate-pulse rounded-lg bg-slate-200"
          />
        ))}
      </div>
    </div>
  );
}
