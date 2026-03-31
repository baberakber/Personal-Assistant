import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import Link from "next/link";

export default async function HomePage() {
  const session = await getSession();
  if (session?.user) redirect("/dashboard");
  return (
    <div className="min-h-screen flex flex-col md:flex-row md:items-center md:justify-between p-8 md:px-12 lg:px-20 gap-12 md:gap-16">
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden>
        <div className="absolute -top-32 -right-32 w-[420px] h-[420px] rounded-full bg-[var(--primary)]/10 blur-3xl" />
        <div className="absolute top-1/2 -left-32 w-80 h-80 rounded-full bg-[var(--primary)]/6 blur-3xl" />
        <div className="absolute bottom-20 right-1/4 w-64 h-64 rounded-full bg-[var(--foreground)]/[0.03] blur-2xl" />
      </div>
      <div className="relative flex-1 max-w-xl md:max-w-none">
        <h1
          className="font-display text-4xl sm:text-5xl font-bold text-[var(--foreground)] tracking-tight mb-5 opacity-0 animate-fade-in-up animate-delay-1"
        >
          Xerostop Personal Assistant
        </h1>
        <p className="text-[var(--muted)] text-lg mb-10 leading-relaxed max-w-lg opacity-0 animate-fade-in-up animate-delay-2">
          Manage personal and business finances in one place. Track expenses, goals, and tasks with a clean, professional dashboard.
        </p>
        <div className="flex gap-4 flex-wrap opacity-0 animate-fade-in-up animate-delay-3">
          <Link
            href="/login"
            className="btn-primary inline-flex items-center justify-center px-8 py-3 rounded-app-sm text-base"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="btn-secondary inline-flex items-center justify-center px-8 py-3 rounded-app-sm text-base"
          >
            Register
          </Link>
        </div>
      </div>
      <div className="relative hidden lg:block flex-1 max-w-md" aria-hidden>
        <div className="absolute inset-0 border border-[var(--border)] rounded-[var(--radius-lg)] bg-[var(--card)]/80 shadow-[var(--shadow-lg)] rotate-3 translate-x-4 translate-y-2" />
        <div className="absolute inset-0 border border-[var(--border)] rounded-[var(--radius-lg)] bg-[var(--card)]/90 shadow-[var(--shadow-md)] -rotate-2 -translate-x-2 -translate-y-1" />
        <div className="relative border border-[var(--border)] rounded-[var(--radius-lg)] bg-[var(--card)] p-6 shadow-[var(--shadow)]">
          <p className="font-display text-sm font-semibold text-[var(--muted)] uppercase tracking-wider mb-3">Dashboard</p>
          <div className="space-y-3">
            {["Personal", "Business"].map((label, i) => (
              <div key={label} className="flex items-center gap-3 py-2 px-3 rounded-[var(--radius-sm)] bg-[var(--muted-bg)]">
                <span className="w-2 h-2 rounded-full bg-[var(--primary)]" />
                <span className="text-sm font-medium text-[var(--foreground)]">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
