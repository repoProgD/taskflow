import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { auth } from "@/auth";
import { logout } from "@/lib/auth-actions";
import { NavLink } from "@/components/NavLink";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/projects", label: "Projects" },
  { href: "/profile", label: "Profile" },
];

export function SiteHeader() {
  return (
    <header className="border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Link
          href="/"
          className="text-lg font-semibold tracking-tight text-slate-950"
        >
          TaskFlow
        </Link>
        <nav aria-label="Primary" className="flex flex-wrap items-center gap-4">
          <Suspense fallback={<NavItemsFallback />}>
            {navItems.map((item) => (
              <NavLink
                key={item.href}
                href={item.href}
                className="text-sm font-medium text-slate-700 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                activeClassName="text-primary"
              >
                {item.label}
              </NavLink>
            ))}
          </Suspense>
          <Suspense fallback={<SignInLink />}>
            <SessionActions />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}

function NavItemsFallback() {
  return navItems.map((item) => (
    <Link
      key={item.href}
      href={item.href}
      className="text-sm font-medium text-slate-700 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
    >
      {item.label}
    </Link>
  ));
}

function SignInLink() {
  return (
    <Link
      href="/login"
      className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
    >
      Sign in
    </Link>
  );
}

async function SessionActions() {
  await connection();
  const session = await auth();

  if (!session?.user) {
    return <SignInLink />;
  }

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-slate-600">Signed in</span>
      <form action={logout}>
        <button
          type="submit"
          className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-900 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}
