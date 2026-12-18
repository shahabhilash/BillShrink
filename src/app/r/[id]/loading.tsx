export default function ReportLoading() {
  return (
    <main
      id="main-content"
      role="status"
      aria-label="Loading optimization report"
      className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="h-10 w-80 animate-pulse rounded-md bg-muted" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="h-28 animate-pulse rounded-lg bg-muted" />
        <div className="h-28 animate-pulse rounded-lg bg-muted" />
        <div className="h-28 animate-pulse rounded-lg bg-muted" />
      </div>
      <div className="h-72 w-full animate-pulse rounded-lg bg-muted" />
    </main>
  );
}
