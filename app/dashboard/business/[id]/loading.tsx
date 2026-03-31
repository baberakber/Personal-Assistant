export default function BusinessDetailLoading() {
  return (
    <div className="animate-pulse space-y-4">
      <div className="h-7 w-40 bg-[var(--muted-bg)] rounded" />
      <div className="card p-5 space-y-3">
        <div className="h-4 w-full bg-[var(--muted-bg)] rounded" />
        <div className="h-4 w-3/4 bg-[var(--muted-bg)] rounded" />
        <div className="h-4 w-1/2 bg-[var(--muted-bg)] rounded" />
      </div>
      <div className="card overflow-hidden">
        <div className="h-10 w-full bg-[var(--muted-bg)]" />
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-12 w-full bg-[var(--muted-bg)] opacity-60 border-t border-[var(--border)]" />
        ))}
      </div>
    </div>
  );
}
