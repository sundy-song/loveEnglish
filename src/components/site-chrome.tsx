import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type SiteChromeProps = {
  children: ReactNode;
  className?: string;
};

export function SiteChrome({ children, className }: SiteChromeProps) {
  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <div className="atmosphere" aria-hidden />
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 pt-4 sm:gap-4 sm:px-6 sm:pt-5 lg:px-8">
        <Link
          href="/"
          className="font-[family-name:var(--font-display)] text-xl tracking-tight text-[var(--ink)] sm:text-2xl"
        >
          loveEnglish
        </Link>
        <nav className="flex items-center gap-0.5 text-sm text-[var(--muted)] sm:gap-1">
          <Link
            href="/library"
            className="rounded-md px-2.5 py-1.5 transition-colors hover:bg-[var(--mist)] hover:text-[var(--ink)] sm:px-3"
          >
            <span className="sm:hidden">词库</span>
            <span className="hidden sm:inline">词库 · Library</span>
          </Link>
          <Link
            href="/create"
            className="rounded-md px-2.5 py-1.5 transition-colors hover:bg-[var(--mist)] hover:text-[var(--ink)] sm:px-3"
          >
            <span className="sm:hidden">上传</span>
            <span className="hidden sm:inline">上传 · Upload</span>
          </Link>
        </nav>
      </header>
      <div className={cn("relative z-10", className)}>{children}</div>
    </div>
  );
}
