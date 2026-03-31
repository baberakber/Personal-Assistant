import Link from "next/link";

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <h1
        className="page-heading font-display text-2xl font-bold text-[var(--foreground)]"
      >
        Dashboard
      </h1>
      <p className="text-[var(--muted)] text-sm leading-relaxed max-w-xl">
        Choose what you want to manage today: your personal finances or your businesses.
      </p>
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-6">
        <Link
          href="/dashboard/personal"
          className="card card-hover group relative block p-7 overflow-hidden"
        >
          <div
            aria-hidden
            className="absolute -left-24 -top-24 h-56 w-56 rounded-full bg-[var(--primary)] opacity-10 blur-2xl transition-opacity duration-300 group-hover:opacity-20"
          />
          <div
            aria-hidden
            className="absolute -right-20 -bottom-20 h-56 w-56 rounded-full bg-[var(--muted-bg)] opacity-60 blur-3xl"
          />
          <div aria-hidden className="absolute inset-x-0 top-0 h-1 bg-[var(--primary)] opacity-30" />

          <div className="relative space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="relative h-11 w-11">
                  <div
                    aria-hidden
                    className="absolute inset-0 rounded-xl bg-[var(--primary)] opacity-10"
                  />
                  <div className="relative z-10 h-full w-full flex items-center justify-center text-[var(--primary)]">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                    >
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  </div>
                </div>
                <div>
                  <h2 className="font-display text-lg font-semibold text-[var(--foreground)]">
                    Personal
                  </h2>
                  <p className="text-[var(--muted)] text-sm leading-relaxed mt-1">
                    Track expenses, budgets, notes, and savings goals.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <span className="text-xs px-2 py-1 rounded-full bg-[var(--muted-bg)] text-[var(--muted)] border border-[var(--border)]">
                Expenses
              </span>
              <span className="text-xs px-2 py-1 rounded-full bg-[var(--muted-bg)] text-[var(--muted)] border border-[var(--border)]">
                Budgets
              </span>
              <span className="text-xs px-2 py-1 rounded-full bg-[var(--muted-bg)] text-[var(--muted)] border border-[var(--border)]">
                Notes
              </span>
            </div>
          </div>
        </Link>
        <Link
          href="/dashboard/business"
          className="card card-hover group relative block p-7 overflow-hidden"
        >
          <div
            aria-hidden
            className="absolute -left-24 -top-24 h-56 w-56 rounded-full bg-[var(--primary)] opacity-10 blur-2xl transition-opacity duration-300 group-hover:opacity-20"
          />
          <div
            aria-hidden
            className="absolute -right-20 -bottom-20 h-56 w-56 rounded-full bg-[var(--muted-bg)] opacity-60 blur-3xl"
          />
          <div aria-hidden className="absolute inset-x-0 top-0 h-1 bg-[var(--primary)] opacity-30" />

          <div className="relative space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="relative h-11 w-11">
                  <div
                    aria-hidden
                    className="absolute inset-0 rounded-xl bg-[var(--primary)] opacity-10"
                  />
                  <div className="relative z-10 h-full w-full flex items-center justify-center text-[var(--primary)]">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                    >
                      <path d="M16 16v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4" />
                      <rect x="2" y="6" width="20" height="10" rx="2" />
                      <path d="M4 6V4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2" />
                      <path d="M9 12h6" />
                    </svg>
                  </div>
                </div>
                <div>
                  <h2 className="font-display text-lg font-semibold text-[var(--foreground)]">
                    Business
                  </h2>
                  <p className="text-[var(--muted)] text-sm leading-relaxed mt-1">
                    Manage businesses, assets, expenses, investments, and P&amp;L.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <span className="text-xs px-2 py-1 rounded-full bg-[var(--muted-bg)] text-[var(--muted)] border border-[var(--border)]">
                Assets
              </span>
              <span className="text-xs px-2 py-1 rounded-full bg-[var(--muted-bg)] text-[var(--muted)] border border-[var(--border)]">
                Expenses
              </span>
              <span className="text-xs px-2 py-1 rounded-full bg-[var(--muted-bg)] text-[var(--muted)] border border-[var(--border)]">
                Investments
              </span>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
