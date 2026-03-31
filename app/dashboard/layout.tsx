import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import DashboardNav from "@/components/dashboard-nav";
import UserIdCopy from "@/components/user-id-copy";
import ThemeToggle from "@/components/theme-toggle";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  return (
    <div className="min-h-screen flex flex-col bg-[var(--background)]">
      <header className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--card)]/95 backdrop-blur-sm shadow-[var(--shadow-sm)]">
        <div className="absolute left-0 top-0 bottom-0 w-1 bg-[var(--primary)] rounded-r" aria-hidden />
        <div className="flex items-center justify-between gap-4 px-6 py-4 max-w-6xl mx-auto">
          <div className="flex items-center gap-8">
            <a
              href="/dashboard"
              className="font-display text-xl font-semibold tracking-tight text-[var(--foreground)] hover:opacity-90 transition-opacity"
            >
              Xerostop PA
            </a>
            <DashboardNav />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <ThemeToggle />
            <span className="h-4 w-px bg-[var(--border)]" aria-hidden />
            <span className="text-sm text-[var(--muted)] max-w-[180px] truncate" title={session.user.email ?? undefined}>
              {session.user.email}
            </span>
            <span className="h-4 w-px bg-[var(--border)]" aria-hidden />
            <UserIdCopy userId={session.user.id} />
            <a
              href="/api/auth/signout"
              className="text-sm text-[var(--muted)] hover:text-[var(--foreground)] transition-colors font-medium"
            >
              Sign out
            </a>
          </div>
        </div>
      </header>
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full">{children}</main>
    </div>
  );
}
