import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { useSession } from "@/lib/auth-client";
import { ADMIN_EMAIL } from "@/lib/admin-access";

type SavedAnswer = {
  prompt: string;
  correct: boolean;
  revealed: boolean;
  attempts: number;
  responses: string[];
};

type StudentProgressRow = {
  id: string;
  name: string;
  email: string;
  registeredAt: string;
  lessonId: string | null;
  currentStep: number | null;
  totalSteps: number | null;
  completed: boolean | null;
  answers: Record<string, SavedAnswer> | null;
  progressUpdatedAt: string | null;
};

type DailyUsage = {
  day: string;
  sessions: number;
  tevitSessions: number;
  anonymousSessions: number;
  tevitPageViews: number;
  activeSeconds: number;
};

type HourlyUsage = {
  hour: string;
  sessions: number;
  tevitSessions: number;
  anonymousSessions: number;
  activeSeconds: number;
};

type CountryUsage = {
  countryCode: string;
  sessions: number;
};

type RecentSession = {
  id: string;
  startedAt: string;
  lastSeenAt: string;
  activeSeconds: number;
  pageViews: number;
  currentPath: string;
  countryCode: string;
  isActive: boolean;
  studentName: string | null;
  studentEmail: string | null;
};

type AdminDashboardData = {
  students: StudentProgressRow[];
  dailyUsage: DailyUsage[];
  hourlyUsage: HourlyUsage[];
  countries: CountryUsage[];
  recentSessions: RecentSession[];
  retentionDays: number;
  generatedAt: string;
};

export const Route = createFileRoute("/admin")({
  component: AdminPage,
});

function AdminPage() {
  const { data: session, isPending } = useSession();
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isPending) return;
    if (!session) {
      setData(null);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError(null);
    void fetch("/api/admin", { cache: "no-store" })
      .then(async (response) => {
        if (response.status === 401 || response.status === 403) {
          throw new Error("Bu panel yalnızca yetkili yönetici hesabına açıktır.");
        }
        if (!response.ok) throw new Error(`Panel verisi alınamadı (${response.status}).`);
        return (await response.json()) as AdminDashboardData;
      })
      .then((result) => {
        if (active) setData(result);
      })
      .catch((reason: unknown) => {
        console.error("Could not load the administrator dashboard.", reason);
        if (active) {
          setError(reason instanceof Error ? reason.message : "Panel verisi alınamadı.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isPending, session]);

  const studentGroups = useMemo(() => {
    const groups = new Map<
      string,
      { student: StudentProgressRow; progress: StudentProgressRow[] }
    >();
    for (const row of data?.students ?? []) {
      const current = groups.get(row.id);
      if (current) {
        if (row.lessonId) current.progress.push(row);
      } else {
        groups.set(row.id, {
          student: row,
          progress: row.lessonId ? [row] : [],
        });
      }
    }
    return [...groups.values()];
  }, [data?.students]);

  const totals = useMemo(
    () =>
      (data?.dailyUsage ?? []).reduce(
        (sum, day) => ({
          sessions: sum.sessions + day.sessions,
          anonymousSessions: sum.anonymousSessions + day.anonymousSessions,
          tevitPageViews: sum.tevitPageViews + day.tevitPageViews,
          activeSeconds: sum.activeSeconds + day.activeSeconds,
        }),
        { sessions: 0, anonymousSessions: 0, tevitPageViews: 0, activeSeconds: 0 },
      ),
    [data?.dailyUsage],
  );

  const adminUser = session?.user.email.trim().toLowerCase() === ADMIN_EMAIL;

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="label text-glow">LearnElectronics · ADMIN</p>
            <h1 className="mt-1 text-[26px] font-semibold tracking-tight">Yönetim paneli</h1>
            <p className="mt-1 text-[13px] text-muted-foreground">
              TEVİT öğrenci çalışmaları ve anonim site kullanımı
            </p>
          </div>
          {data && (
            <span className="label text-muted-foreground">
              Son 30 gün · yenilendi {formatDateTime(data.generatedAt)}
            </span>
          )}
        </div>

        {isPending || loading ? (
          <p className="panel px-5 py-6 text-[14px] text-muted-foreground">Panel yükleniyor…</p>
        ) : !session ? (
          <AccessMessage>
            Yönetim panelini açmak için giriş yapın.{" "}
            <Link to="/login" className="text-glow underline">
              Giriş yap
            </Link>
          </AccessMessage>
        ) : !adminUser || error ? (
          <AccessMessage>
            {error ?? "Bu panel yalnızca yetkili yönetici hesabına açıktır."}
          </AccessMessage>
        ) : data ? (
          <div className="space-y-8">
            <section aria-label="Site kullanım özeti">
              <div className="grid grid-cols-2 border-t border-l border-rule lg:grid-cols-4">
                <Metric label="TEVİT öğrencisi" value={studentGroups.length} />
                <Metric label="Anonim oturum" value={totals.anonymousSessions} />
                <Metric label="Tüm oturumlar" value={totals.sessions} />
                <Metric label="TEVİT sayfa geçişi" value={totals.tevitPageViews} />
              </div>
              <p className="mt-2 text-[12px] text-muted-foreground">
                Süreler görünür sekmede geçirilen yaklaşık aktif zamandır. TEVİT olmayan
                ziyaretçiler hesaplarıyla veya sayfa geçmişleriyle ilişkilendirilmez. Bu analitik
                kayıtlarda IP adresi tutulmaz; oturum kayıtları {data.retentionDays} gün saklanır.
                Oturum sayısı kişi değil, sekme bazlı anonim tarayıcı oturumudur.
              </p>
            </section>

            <section className="space-y-3">
              <SectionHeading title="TEVİT öğrencileri ve çalışmaları" />
              {studentGroups.length === 0 ? (
                <div className="panel px-5 py-6 text-[13px] text-muted-foreground">
                  Henüz TEVİT öğrencisi işaretlenmiş hesap yok.
                </div>
              ) : (
                <div className="space-y-3">
                  {studentGroups.map(({ student, progress }) => (
                    <article key={student.id} className="panel">
                      <div className="panel-head">
                        <span className="truncate">{student.name}</span>
                        <span className="value text-[11px] text-glow">
                          {progress.length} ders kaydı
                        </span>
                      </div>
                      <div className="px-4 py-4">
                        <div className="flex flex-wrap justify-between gap-2 text-[13px]">
                          <span>{student.email}</span>
                          <span className="text-muted-foreground">
                            Kayıt: {formatDateTime(student.registeredAt)}
                          </span>
                        </div>
                        {progress.length === 0 ? (
                          <p className="mt-3 border-t border-rule pt-3 text-[13px] text-muted-foreground">
                            Henüz kaydedilmiş ders çalışması yok.
                          </p>
                        ) : (
                          <div className="mt-3 space-y-2 border-t border-rule pt-3">
                            {progress.map((item) => (
                              <ProgressDetails key={item.lessonId} progress={item} />
                            ))}
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-3">
              <SectionHeading title="Saatlik girişler · UTC · son 7 gün" />
              <div className="panel overflow-x-auto">
                <table className="w-full min-w-[650px] text-left text-[13px]">
                  <thead className="border-b border-rule text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Saat</th>
                      <th className="px-4 py-3 font-medium">Anonim oturum</th>
                      <th className="px-4 py-3 font-medium">TEVİT oturumu</th>
                      <th className="px-4 py-3 font-medium">Aktif süre</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.hourlyUsage.map((hour) => (
                      <tr key={hour.hour} className="border-b border-rule last:border-0">
                        <td className="px-4 py-3">{hour.hour}</td>
                        <td className="px-4 py-3">{hour.anonymousSessions}</td>
                        <td className="px-4 py-3">{hour.tevitSessions}</td>
                        <td className="px-4 py-3">{formatDuration(hour.activeSeconds)}</td>
                      </tr>
                    ))}
                    {data.hourlyUsage.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground">
                          Son 7 günde giriş kaydı yok.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="space-y-3">
              <SectionHeading title="Günlük kullanım · UTC" />
              <div className="panel overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-[13px]">
                  <thead className="border-b border-rule text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Gün</th>
                      <th className="px-4 py-3 font-medium">Anonim oturum</th>
                      <th className="px-4 py-3 font-medium">TEVİT oturumu</th>
                      <th className="px-4 py-3 font-medium">TEVİT sayfa geçişi</th>
                      <th className="px-4 py-3 font-medium">Aktif süre</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.dailyUsage.map((day) => (
                      <tr key={day.day} className="border-b border-rule last:border-0">
                        <td className="px-4 py-3">{day.day}</td>
                        <td className="px-4 py-3">{day.anonymousSessions}</td>
                        <td className="px-4 py-3">{day.tevitSessions}</td>
                        <td className="px-4 py-3">{day.tevitPageViews}</td>
                        <td className="px-4 py-3">{formatDuration(day.activeSeconds)}</td>
                      </tr>
                    ))}
                    {data.dailyUsage.length === 0 && (
                      <tr>
                        <td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">
                          Henüz kullanım verisi yok.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap gap-2">
                {data.countries.map((country) => (
                  <span key={country.countryCode} className="label border border-rule px-2 py-1">
                    {countryName(country.countryCode)} · {country.sessions}
                  </span>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <SectionHeading title="Son oturumlar" />
              <div className="panel overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-[13px]">
                  <thead className="border-b border-rule text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Ziyaretçi</th>
                      <th className="px-4 py-3 font-medium">Giriş saati</th>
                      <th className="px-4 py-3 font-medium">Aktif süre</th>
                      <th className="px-4 py-3 font-medium">TEVİT sayfa geçişi</th>
                      <th className="px-4 py-3 font-medium">TEVİT son sayfası</th>
                      <th className="px-4 py-3 font-medium">Ülke</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentSessions.map((visit) => (
                      <tr key={visit.id} className="border-b border-rule last:border-0">
                        <td className="px-4 py-3">
                          {visit.studentName ? (
                            <span>
                              <span className="block">{visit.studentName}</span>
                              <span className="text-[11px] text-muted-foreground">
                                {visit.studentEmail}
                              </span>
                            </span>
                          ) : (
                            <span className="text-muted-foreground">Anonim ziyaretçi</span>
                          )}
                        </td>
                        <td className="px-4 py-3">{formatDateTime(visit.startedAt)}</td>
                        <td className="px-4 py-3">
                          {formatDuration(visit.activeSeconds)}
                          {isSessionActive(visit) && (
                            <span className="ml-1 text-trace">· aktif</span>
                          )}
                        </td>
                        <td className="px-4 py-3">{visit.studentName ? visit.pageViews : "—"}</td>
                        <td className="px-4 py-3 font-mono text-[11px]">
                          {visit.studentName ? visit.currentPath : "—"}
                        </td>
                        <td className="px-4 py-3">{countryName(visit.countryCode)}</td>
                      </tr>
                    ))}
                    {data.recentSessions.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">
                          Henüz oturum kaydı yok.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="text-[12px] text-muted-foreground">
                Toplam ölçülen aktif süre: {formatDuration(totals.activeSeconds)}.
              </p>
            </section>
          </div>
        ) : (
          <AccessMessage>Panel verisi bulunamadı.</AccessMessage>
        )}
      </main>
    </div>
  );
}

function AccessMessage({ children }: { children: ReactNode }) {
  return <div className="panel px-5 py-6 text-[14px] text-muted-foreground">{children}</div>;
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="-mt-px -ml-px border-t border-l border-rule bg-surface px-4 py-4">
      <div className="label">{label}</div>
      <div className="value mt-2 text-[26px] text-glow">{value.toLocaleString("tr-TR")}</div>
    </div>
  );
}

function SectionHeading({ title }: { title: string }) {
  return <h2 className="label border-b border-rule pb-2 text-glow">{title}</h2>;
}

function ProgressDetails({ progress }: { progress: StudentProgressRow }) {
  const answers = Object.entries(progress.answers ?? {});
  const percent =
    progress.totalSteps && progress.currentStep !== null
      ? Math.min(
          100,
          Math.round(
            ((progress.currentStep + (progress.completed ? 1 : 0)) / progress.totalSteps) * 100,
          ),
        )
      : 0;

  return (
    <details className="border border-rule bg-surface">
      <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 px-3 py-3 text-[13px]">
        <span>
          Ders {progress.lessonId} · {progress.completed ? "Tamamlandı" : `${percent}% ilerleme`}
        </span>
        <span className="text-[11px] text-muted-foreground">
          {progress.currentStep !== null && progress.totalSteps
            ? `Adım ${progress.currentStep + 1}/${progress.totalSteps}`
            : "İlerleme yok"}
          {progress.progressUpdatedAt ? ` · ${formatDateTime(progress.progressUpdatedAt)}` : ""}
        </span>
      </summary>
      <div className="space-y-3 border-t border-rule px-3 py-3">
        {answers.length === 0 ? (
          <p className="text-[12px] text-muted-foreground">Henüz cevap kaydedilmedi.</p>
        ) : (
          answers.map(([id, answer]) => (
            <div key={id} className="border-l-2 border-glow/50 pl-3">
              <p className="text-[13px]">{answer.prompt}</p>
              <p className="mt-1 text-[12px] text-muted-foreground">
                Cevaplar: {answer.responses.length ? answer.responses.join(" → ") : "boş"}
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {answer.correct ? "Doğru" : answer.revealed ? "Çözüm açıldı" : "Yanlış"} ·{" "}
                {answer.attempts} deneme · {id}
              </p>
            </div>
          ))
        )}
      </div>
    </details>
  );
}

function formatDuration(seconds: number): string {
  const totalMinutes = Math.floor(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? `${hours} sa ${minutes} dk` : `${minutes} dk`;
}

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" });
}

function isSessionActive(visit: RecentSession): boolean {
  return visit.isActive && Date.now() - new Date(visit.lastSeenAt).getTime() <= 90_000;
}

function countryName(code: string): string {
  if (code === "ZZ") return "Bilinmeyen ülke";
  return new Intl.DisplayNames(["tr"], { type: "region" }).of(code) ?? code;
}
