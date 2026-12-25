import { and, desc, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { siteSession, studentLessonProgress, user } from "@/db/schema";
import { ADMIN_EMAIL } from "@/lib/admin-access";
import { auth } from "@/lib/auth";

const SESSION_RETENTION_DAYS = 90;
const MAX_ACTIVE_GAP_SECONDS = 90;

const sessionEventSchema = z
  .object({
    id: z.string().uuid(),
    event: z.enum(["view", "heartbeat", "pause", "resume", "identify"]),
    path: z
      .string()
      .min(1)
      .max(200)
      .startsWith("/")
      .refine((path) => !path.startsWith("//")),
  })
  .strict();

const savedAnswerSchema = z
  .object({
    prompt: z.string().max(500),
    correct: z.boolean(),
    revealed: z.boolean(),
    attempts: z.number().int().min(0).max(100),
    responses: z.array(z.string().max(4000)).max(100),
  })
  .strict();

const studentProgressSchema = z
  .object({
    lessonId: z.string().regex(/^\d{2}$/),
    currentStep: z.number().int().min(0).max(300),
    totalSteps: z.number().int().min(1).max(300),
    completed: z.boolean(),
    answers: z
      .record(z.string(), savedAnswerSchema)
      .refine((answers) => Object.keys(answers).length <= 100),
  })
  .strict()
  .refine((progress) => progress.currentStep < progress.totalSteps);

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function hasSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  return origin !== null && origin === new URL(request.url).origin;
}

async function parseRequestBody<T>(
  request: Request,
  schema: z.ZodType<T>,
): Promise<{ data: T } | { response: Response }> {
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return { response: jsonResponse({ error: "Expected application/json." }, 415) };
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 100_000) {
    return { response: jsonResponse({ error: "Request body is too large." }, 413) };
  }

  const reader = request.body?.getReader();
  if (!reader) return { response: jsonResponse({ error: "Request body is required." }, 400) };
  const chunks: Uint8Array[] = [];
  let byteLength = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    byteLength += value.byteLength;
    if (byteLength > 100_000) {
      await reader.cancel();
      return { response: jsonResponse({ error: "Request body is too large." }, 413) };
    }
    chunks.push(value);
  }

  let parsed: unknown;
  try {
    const bytes = new Uint8Array(byteLength);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    parsed = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return { response: jsonResponse({ error: "Invalid JSON request body." }, 400) };
  }

  const result = schema.safeParse(parsed);
  return result.success
    ? { data: result.data }
    : { response: jsonResponse({ error: "Invalid request data." }, 400) };
}

async function tevitUserId(request: Request): Promise<string | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return null;

  const [account] = await db
    .select({ id: user.id, isTevitStudent: user.isTevitStudent })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1);

  return account?.isTevitStudent ? account.id : null;
}

function countryFromRequest(request: Request): string {
  const country = request.headers.get("cf-ipcountry")?.toUpperCase();
  return country && /^[A-Z]{2}$/.test(country) ? country : "ZZ";
}

export async function recordSiteSession(request: Request): Promise<Response> {
  if (!hasSameOrigin(request)) return jsonResponse({ error: "Forbidden." }, 403);

  const parsed = await parseRequestBody(request, sessionEventSchema);
  if ("response" in parsed) return parsed.response;

  const { id, event, path } = parsed.data;
  const now = new Date();
  const countryCode = countryFromRequest(request);
  const userId = await tevitUserId(request);
  const [existing] = await db.select().from(siteSession).where(eq(siteSession.id, id)).limit(1);

  if (!existing) {
    if (event !== "view") return jsonResponse({ error: "Session has not started." }, 409);

    await db
      .delete(siteSession)
      .where(
        sql`${siteSession.startedAt} < ${new Date(Date.now() - SESSION_RETENTION_DAYS * 86_400_000)}`,
      );
    await db
      .insert(siteSession)
      .values({
        id,
        userId,
        countryCode,
        currentPath: userId ? path : "/",
        startedAt: now,
        lastSeenAt: now,
        activeSeconds: 0,
        pageViews: userId ? 1 : 0,
        isActive: true,
      })
      .onConflictDoNothing();
    return jsonResponse({ recorded: true });
  }

  const activeDelta = existing.isActive
    ? Math.max(
        0,
        Math.min(
          MAX_ACTIVE_GAP_SECONDS,
          Math.floor((now.getTime() - existing.lastSeenAt.getTime()) / 1000),
        ),
      )
    : 0;
  const set: Partial<typeof siteSession.$inferInsert> = {
    lastSeenAt: now,
    activeSeconds: existing.activeSeconds + activeDelta,
    countryCode: existing.countryCode === "ZZ" ? countryCode : existing.countryCode,
  };

  if (event === "pause") set.isActive = false;
  if (event === "resume") set.isActive = true;
  if (event === "view") {
    if (userId) {
      set.currentPath = path;
      set.pageViews = existing.pageViews + 1;
    }
    set.isActive = true;
  }
  if (userId) {
    set.userId = userId;
    if (event === "identify") {
      set.currentPath = path;
      set.pageViews = existing.pageViews + 1;
    }
  }

  await db.update(siteSession).set(set).where(eq(siteSession.id, id));
  return jsonResponse({ recorded: true });
}

export async function saveStudentProgress(request: Request): Promise<Response> {
  if (!hasSameOrigin(request)) return jsonResponse({ error: "Forbidden." }, 403);

  const parsed = await parseRequestBody(request, studentProgressSchema);
  if ("response" in parsed) return parsed.response;

  const userId = await tevitUserId(request);
  if (!userId) return jsonResponse({ error: "TEVİT student account required." }, 403);

  const now = new Date();
  await db
    .insert(studentLessonProgress)
    .values({
      userId,
      ...parsed.data,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [studentLessonProgress.userId, studentLessonProgress.lessonId],
      set: {
        currentStep: parsed.data.currentStep,
        totalSteps: parsed.data.totalSteps,
        completed: parsed.data.completed,
        answers: parsed.data.answers,
        updatedAt: now,
      },
    });

  return jsonResponse({ saved: true });
}

export async function getAdminDashboard(request: Request): Promise<Response> {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return jsonResponse({ error: "Sign-in required." }, 401);

  const [account] = await db
    .select({ email: user.email })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1);
  if (account?.email.trim().toLowerCase() !== ADMIN_EMAIL) {
    return jsonResponse({ error: "Administrator access required." }, 403);
  }

  const since = new Date(Date.now() - 30 * 86_400_000);
  const students = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      registeredAt: user.createdAt,
      lessonId: studentLessonProgress.lessonId,
      currentStep: studentLessonProgress.currentStep,
      totalSteps: studentLessonProgress.totalSteps,
      completed: studentLessonProgress.completed,
      answers: studentLessonProgress.answers,
      progressUpdatedAt: studentLessonProgress.updatedAt,
    })
    .from(user)
    .leftJoin(studentLessonProgress, eq(studentLessonProgress.userId, user.id))
    .where(eq(user.isTevitStudent, true))
    .orderBy(desc(studentLessonProgress.updatedAt), user.name);

  const dailyUsage = await db
    .select({
      day: sql<string>`to_char(${siteSession.startedAt} at time zone 'UTC', 'YYYY-MM-DD')`,
      sessions: sql<number>`count(*)::int`,
      tevitSessions: sql<number>`count(*) filter (where ${siteSession.userId} is not null)::int`,
      anonymousSessions: sql<number>`count(*) filter (where ${siteSession.userId} is null)::int`,
      tevitPageViews: sql<number>`coalesce(sum(${siteSession.pageViews}), 0)::int`,
      activeSeconds: sql<number>`coalesce(sum(${siteSession.activeSeconds}), 0)::int`,
    })
    .from(siteSession)
    .where(gte(siteSession.startedAt, since))
    .groupBy(sql`1`);

  const hourlyUsage = await db
    .select({
      hour: sql<string>`to_char(${siteSession.startedAt} at time zone 'UTC', 'YYYY-MM-DD HH24:00')`,
      sessions: sql<number>`count(*)::int`,
      tevitSessions: sql<number>`count(*) filter (where ${siteSession.userId} is not null)::int`,
      anonymousSessions: sql<number>`count(*) filter (where ${siteSession.userId} is null)::int`,
      activeSeconds: sql<number>`coalesce(sum(${siteSession.activeSeconds}), 0)::int`,
    })
    .from(siteSession)
    .where(gte(siteSession.startedAt, new Date(Date.now() - 7 * 86_400_000)))
    .groupBy(sql`1`);

  const countries = await db
    .select({
      countryCode: siteSession.countryCode,
      sessions: sql<number>`count(*)::int`,
    })
    .from(siteSession)
    .where(gte(siteSession.startedAt, since))
    .groupBy(siteSession.countryCode)
    .orderBy(sql`count(*) desc`);

  const recentSessions = await db
    .select({
      id: siteSession.id,
      startedAt: siteSession.startedAt,
      lastSeenAt: siteSession.lastSeenAt,
      activeSeconds: siteSession.activeSeconds,
      pageViews: siteSession.pageViews,
      currentPath: siteSession.currentPath,
      countryCode: siteSession.countryCode,
      isActive: siteSession.isActive,
      studentName: user.name,
      studentEmail: user.email,
    })
    .from(siteSession)
    .leftJoin(user, and(eq(siteSession.userId, user.id), eq(user.isTevitStudent, true)))
    .where(gte(siteSession.startedAt, since))
    .orderBy(desc(siteSession.startedAt))
    .limit(200);

  return jsonResponse({
    students,
    dailyUsage: dailyUsage.sort((a, b) => b.day.localeCompare(a.day)),
    hourlyUsage: hourlyUsage.sort((a, b) => b.hour.localeCompare(a.hour)),
    countries,
    recentSessions,
    retentionDays: SESSION_RETENTION_DAYS,
    generatedAt: new Date().toISOString(),
  });
}
