// Shown the instant a tab is tapped, while the server prepares the page.
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="animate-pulse space-y-6">
      <div className="h-8 w-40 rounded-lg bg-line" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-24 rounded-2xl border border-line bg-paper" />
        <div className="h-24 rounded-2xl border border-line bg-paper" />
      </div>
      <div className="h-48 rounded-2xl border border-line bg-paper" />
    </div>
  );
}
