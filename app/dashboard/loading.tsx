export default function DashboardLoading() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-8 w-48 bg-[var(--muted-bg)] rounded" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="card p-6 space-y-3">
            <div className="h-5 w-24 bg-[var(--muted-bg)] rounded" />
            <div className="h-4 w-full bg-[var(--muted-bg)] rounded" />
            <div className="h-4 w-2/3 bg-[var(--muted-bg)] rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
