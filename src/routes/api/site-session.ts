import { createFileRoute } from "@tanstack/react-router";

async function handle(request: Request) {
  const { recordSiteSession } = await import("@/lib/admin-data");
  return recordSiteSession(request);
}

export const Route = createFileRoute("/api/site-session")({
  server: {
    handlers: {
      POST: ({ request }) => handle(request),
    },
  },
});
