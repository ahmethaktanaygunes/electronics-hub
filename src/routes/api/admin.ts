import { createFileRoute } from "@tanstack/react-router";

async function handle(request: Request) {
  const { getAdminDashboard } = await import("@/lib/admin-data");
  return getAdminDashboard(request);
}

export const Route = createFileRoute("/api/admin")({
  server: {
    handlers: {
      GET: ({ request }) => handle(request),
    },
  },
});
