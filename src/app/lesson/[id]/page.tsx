import { Suspense } from "react";
import { LessonPageClient } from "@/components/lesson-page-client";
import { SiteChrome } from "@/components/site-chrome";

export default function LessonPage() {
  return (
    <Suspense
      fallback={
        <SiteChrome>
          <main className="mx-auto max-w-6xl px-4 py-16 text-[var(--muted)]">
            Loading · 加载中…
          </main>
        </SiteChrome>
      }
    >
      <LessonPageClient />
    </Suspense>
  );
}
