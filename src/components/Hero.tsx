import { Link } from "@tanstack/react-router";
import { LESSONS, lessonText } from "@/data/lessons";
import { useLanguage, useUi } from "@/i18n/languageContext";

export function Hero() {
  const t = useUi();
  const { lang } = useLanguage();

  return (
    <section id="top" className="relative overflow-hidden border-b border-rule">
      <div className="relative mx-auto grid max-w-[1360px] grid-cols-1 lg:grid-cols-2">
        <div className="flex flex-col justify-center border-rule px-5 py-12 sm:px-8 md:py-14 lg:border-r lg:px-8 lg:py-16 xl:px-12">
          <p className="label text-signal">{t.heroEyebrow}</p>
          <h1
            id="hero-title"
            className="mt-5 text-[clamp(2rem,3.4vw,3rem)] leading-[1.03] font-semibold tracking-[-0.045em]"
          >
            <HighlightedLine text={t.heroTitleLineOne} accent={t.heroTitleAccentOne} />
            <HighlightedLine text={t.heroTitleLineTwo} accent={t.heroTitleAccentTwo} />
          </h1>
          <p className="mt-5 max-w-[56ch] text-[15px] leading-relaxed text-muted-foreground md:text-[16px]">
            {t.heroLead}
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/"
              hash="curriculum"
              className="btn btn-active h-12 min-h-12 gap-2 px-5 text-[12px] sm:px-6"
            >
              {t.heroCtaStart}
              <ArrowRight />
            </Link>
            <Link
              to="/calculators"
              className="btn h-12 min-h-12 gap-2 px-5 text-[12px] text-foreground sm:px-6"
            >
              {t.heroCtaTools}
              <ArrowRight />
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 border-t border-rule pt-5">
            {[t.heroHighlightLessons, t.heroHighlightCalculators, t.heroHighlightPractical].map(
              (highlight) => (
                <span
                  key={highlight}
                  className="flex items-center gap-2 font-mono text-[10px] tracking-[0.04em] text-muted-foreground uppercase"
                >
                  <span className="h-1.5 w-1.5 shrink-0 bg-trace" aria-hidden="true" />
                  {highlight}
                </span>
              ),
            )}
          </div>
        </div>

        <div className="graticule bg-surface px-4 py-8 sm:px-6 lg:px-5 lg:py-12 xl:px-8">
          <div className="panel border-rule-strong shadow-[0_0_32px_-24px_var(--signal)]">
            <div className="panel-head">
              <span>{t.navLessons}</span>
              <Link
                to="/"
                hash="curriculum"
                className="text-signal transition-colors hover:text-foreground"
              >
                {t.curriculumTitle}
              </Link>
            </div>
            <ol className="divide-y divide-rule">
              {LESSONS.slice(0, 3).map((lesson) => {
                const text = lessonText(lesson, lang);
                const content = (
                  <>
                    <span className="value w-10 shrink-0 text-[16px] font-semibold text-signal">
                      {lesson.id}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14px] font-semibold tracking-tight">
                        {text.title}
                      </span>
                      <span className="mt-1 block text-[12px] leading-relaxed text-muted-foreground">
                        {text.summary}
                      </span>
                      <span className="label mt-2 block">
                        {lesson.minutes} {t.minAbbrev} · {t.levels[lesson.level]}
                      </span>
                    </span>
                    <ArrowRight />
                  </>
                );

                return (
                  <li key={lesson.id}>
                    {lesson.published ? (
                      <Link
                        to="/lessons/$lessonId"
                        params={{ lessonId: lesson.slug }}
                        className="flex items-start gap-3 px-4 py-4 transition-colors hover:bg-surface-2"
                      >
                        {content}
                      </Link>
                    ) : (
                      <div className="flex items-start gap-3 px-4 py-4 opacity-60">{content}</div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

function HighlightedLine({ text, accent }: { text: string; accent: string }) {
  const accentStart = text.indexOf(accent);

  if (accentStart < 0 || !accent) {
    return <span className="block">{text}</span>;
  }

  return (
    <span className="block">
      {text.slice(0, accentStart)}
      <span className="text-signal">{accent}</span>
      {text.slice(accentStart + accent.length)}
    </span>
  );
}

function ArrowRight() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="mt-1 h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <path d="M2.5 8h10M8.5 4l4 4-4 4" />
    </svg>
  );
}
