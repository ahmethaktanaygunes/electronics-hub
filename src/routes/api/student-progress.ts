import { createFileRoute } from "@tanstack/react-router";

async function handle(request: Request) {
  const { saveStudentProgress } = await import("@/lib/admin-data");
  return saveStudentProgress(request);
}

export const Route = createFileRoute("/api/student-progress")({
  server: {
    handlers: {
      POST: ({ request }) => handle(request),
    },
  },
});
