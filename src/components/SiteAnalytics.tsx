import { useLocation } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "@/lib/auth-client";

type SessionEvent = "view" | "heartbeat" | "pause" | "resume" | "identify";

type TrackedLocation = {
  path: string;
  userId: string | null;
};

const SESSION_STORAGE_KEY = "le.site-session";

export function SiteAnalytics() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const { data: session, isPending } = useSession();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const lastTracked = useRef<TrackedLocation | null>(null);
  const pathRef = useRef(pathname);
  const userId = session?.user.id ?? null;
  const isTevitStudent = session?.user.isTevitStudent === true;

  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    try {
      const savedId = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
      const id = savedId ?? window.crypto.randomUUID();
      if (!savedId) window.sessionStorage.setItem(SESSION_STORAGE_KEY, id);
      setSessionId(id);
    } catch (error) {
      console.error("Could not initialize anonymous site analytics.", error);
    }
  }, []);

  const send = useCallback(
    (event: SessionEvent, path: string) => {
      if (!sessionId) return;
      void fetch("/api/site-session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: sessionId, event, path }),
        keepalive: event === "pause",
      })
        .then((response) => {
          if (!response.ok) {
            throw new Error(`Site session tracking failed with status ${response.status}`);
          }
        })
        .catch((error: unknown) => {
          console.error("Could not record site usage.", error);
        });
    },
    [sessionId],
  );

  useEffect(() => {
    if (isPending || !sessionId) return;

    const previous = lastTracked.current;
    if (!previous || previous.path !== pathname) {
      if (!previous || isTevitStudent) send("view", isTevitStudent ? pathname : "/");
    } else if (previous.userId !== userId) {
      send("identify", isTevitStudent ? pathname : "/");
    }
    lastTracked.current = { path: pathname, userId };
  }, [isPending, isTevitStudent, pathname, send, sessionId, userId]);

  useEffect(() => {
    if (!sessionId) return;

    const onVisibilityChange = () => {
      send(document.visibilityState === "visible" ? "resume" : "pause", pathRef.current);
    };
    const onPageHide = () => send("pause", pathRef.current);
    const onPageShow = () => send("resume", pathRef.current);
    const heartbeat = window.setInterval(() => {
      if (document.visibilityState === "visible") send("heartbeat", pathRef.current);
    }, 30_000);

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.clearInterval(heartbeat);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      send("pause", pathRef.current);
    };
  }, [send, sessionId]);

  return null;
}
