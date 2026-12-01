import { Link } from "@tanstack/react-router";
import { AuthStatus } from "@/components/AuthStatus";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useUi } from "@/i18n/languageContext";

export function SiteHeader() {
  const t = useUi();

  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-surface/95 backdrop-blur-[2px]">
      <div className="mx-auto flex h-14 max-w-[1360px] items-stretch px-0 sm:h-20">
        <div className="flex shrink-0 items-center gap-1 whitespace-nowrap border-r border-rule px-2 sm:gap-2.5 sm:px-5">
          <Link
            to="/"
            aria-label="LearnElectronics home"
            className="flex shrink-0 items-center transition-opacity hover:opacity-80"
          >
            <img
              src="/learnelectronics-logo.png"
              alt="LearnElectronics"
              className="h-10 w-[72px] object-contain sm:h-16 sm:w-[114px]"
            />
          </Link>
          <span className="label text-[8px] text-muted-foreground sm:text-[10px]">made by</span>
          <a
            href="https://ahmethaktanaygunes.vercel.app"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit Ahmet Haktan Ay Güneş's portfolio"
            title="Ahmet Haktan Ay Güneş"
            className="flex shrink-0 items-center transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-signal"
          >
            <img
              src="/portfolio-logo.png"
              alt="Ahmet Haktan Ay Güneş"
              className="h-5 w-10 object-contain sm:h-6 sm:w-12"
            />
          </a>
        </div>

        <div className="ml-auto flex shrink-0 items-stretch">
          <Link
            to="/"
            hash="curriculum"
            className="flex items-center whitespace-nowrap border-l border-rule px-4 text-[13px] text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
          >
            {t.navLessons}
          </Link>
          <Link
            to="/calculators"
            className="hidden items-center whitespace-nowrap border-l border-rule px-4 text-[13px] text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground sm:flex"
          >
            {t.navCalculators}
          </Link>
          <div className="flex items-center border-l border-rule px-3">
            <LanguageSwitcher />
          </div>
          <AuthStatus />
        </div>
      </div>
    </header>
  );
}
