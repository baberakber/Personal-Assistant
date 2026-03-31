export default function PersonalLoading() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-7 w-40 bg-[var(--muted-bg)] rounded" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="card p-5 space-y-3">
            <div className="h-4 w-20 bg-[var(--muted-bg)] rounded" />
            <div className="h-6 w-28 bg-[var(--muted-bg)] rounded" />
            <div className="h-3 w-16 bg-[var(--muted-bg)] rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
