import { useRouteError, Link, isRouteErrorResponse } from "react-router";

export function ErrorView() {
  const err = useRouteError();
  const status = isRouteErrorResponse(err) ? err.status : 500;
  const message = isRouteErrorResponse(err)
    ? err.statusText
    : err instanceof Error
      ? err.message
      : "Unexpected error";
  return (
    <main className="min-h-screen flex items-center justify-center bg-white px-6">
      <div className="max-w-md text-center">
        <p className="text-micro text-[color:var(--color-gray-500)]">
          {status}
        </p>
        <h1 className="h-section mt-2">Something broke.</h1>
        <p className="mt-3 text-[color:var(--color-gray-600)]">{message}</p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center rounded-md bg-[color:var(--color-ink)] px-3 py-1.5 text-sm font-medium text-white"
        >
          Back to overview
        </Link>
      </div>
    </main>
  );
}
