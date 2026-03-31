export default function BusinessLoading() {
  return (
    <div className="animate-pulse space-y-6">
      <div className="flex items-center justify-between">
        <div className="h-8 w-36 bg-[var(--muted-bg)] rounded" />
        <div className="h-10 w-32 bg-[var(--muted-bg)] rounded-lg" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="card p-6 space-y-3">
            <div className="h-5 w-32 bg-[var(--muted-bg)] rounded" />
            <div className="h-4 w-full bg-[var(--muted-bg)] rounded" />
            <div className="h-4 w-1/2 bg-[var(--muted-bg)] rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
