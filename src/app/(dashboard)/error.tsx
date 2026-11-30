"use client";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm text-red-600">Something went wrong: {error.message}</p>
      <button
        className="rounded border px-3 py-1 text-sm"
        onClick={reset}
        type="button"
      >
        Try again
      </button>
    </div>
  );
}
