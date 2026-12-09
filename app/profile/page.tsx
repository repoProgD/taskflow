import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getPrisma } from "@/lib/prisma";
import { EmptyState } from "@/components/EmptyState";
import { PageSection } from "@/components/PageSection";

export const metadata: Metadata = {
  title: "Profile",
  description: "View your TaskFlow profile.",
};

export default function ProfilePage() {
  return (
    <div className="flex flex-col gap-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950">
          Profile
        </h1>
        <p className="max-w-3xl text-base leading-7 text-slate-600">
          Your account information.
        </p>
      </header>

      {/* Reads the session and the database, so it must be inside Suspense. */}
      <Suspense fallback={<ProfileSkeleton />}>
        <ProfileContent />
      </Suspense>
    </div>
  );
}

async function ProfileContent() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  // redirect() must stay outside try/catch, so the data is loaded here.
  let user: {
    name: string;
    email: string;
    bio: string | null;
    createdAt: Date;
  } | null = null;
  let failed = false;
  try {
    const prisma = getPrisma();
    // Never select passwordHash.
    user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { name: true, email: true, bio: true, createdAt: true },
    });
  } catch (error) {
    console.error("Profile failed to load:", error);
    failed = true;
  }

  if (failed) {
    return (
      <div
        role="alert"
        className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
      >
        We could not load your profile. Please try again later.
      </div>
    );
  }

  if (!user) {
    redirect("/login");
  }

  return (
    <>
      <PageSection
        title="Account information"
        description="Only you can see this information."
      >
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-medium text-slate-600">Name</dt>
            <dd className="mt-1 text-base text-slate-950">{user.name}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-slate-600">Email</dt>
            <dd className="mt-1 break-all text-base text-slate-950">
              {user.email}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-slate-600">Member since</dt>
            <dd className="mt-1 text-base text-slate-950">
              {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(
                user.createdAt,
              )}
            </dd>
          </div>
        </dl>
      </PageSection>

      <PageSection title="Bio">
        {user.bio ? (
          <p className="text-sm leading-6 text-slate-700">{user.bio}</p>
        ) : (
          <EmptyState
            title="No bio yet"
            message="Profile editing is not available yet."
          />
        )}
      </PageSection>
    </>
  );
}

function ProfileSkeleton() {
  return (
    <div role="status" aria-live="polite" className="space-y-4">
      <span className="sr-only">Loading profile…</span>
      <div className="h-32 animate-pulse rounded-lg bg-slate-200" />
    </div>
  );
}
