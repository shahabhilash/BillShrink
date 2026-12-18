export default function CalculateLoading() {
  return (
    <main
      id="main-content"
      role="status"
      aria-label="Loading calculator"
      className="mx-auto w-full max-w-5xl space-y-6 px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="h-10 w-72 animate-pulse rounded-md bg-muted" />
      <div className="h-44 w-full animate-pulse rounded-lg bg-muted" />
      <div className="h-72 w-full animate-pulse rounded-lg bg-muted" />
    </main>
  );
}
