"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import { DetailPanel } from "@/components/detail-panel";
import { PhotoStage } from "@/components/photo-stage";
import { StudyPage } from "@/components/study-page";
import type { LessonContent } from "@/types/lesson";
import { cn } from "@/lib/utils";

type LessonViewProps = {
  lesson: LessonContent;
};

export function LessonView({ lesson }: LessonViewProps) {
  const firstId = lesson.hotspots[0]?.id ?? null;
  const [activeId, setActiveId] = useState<string | null>(firstId);

  const activeIndex = useMemo(
    () => lesson.hotspots.findIndex((h) => h.id === activeId),
    [activeId, lesson.hotspots],
  );
  const activeHotspot =
    activeIndex >= 0 ? lesson.hotspots[activeIndex] ?? null : null;

  function selectByOffset(delta: number) {
    if (lesson.hotspots.length === 0) return;
    const base = activeIndex >= 0 ? activeIndex : 0;
    const next =
      (base + delta + lesson.hotspots.length) % lesson.hotspots.length;
    setActiveId(lesson.hotspots[next]!.id);
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-3 sm:px-6 sm:pb-16 sm:pt-4 lg:px-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-0.5 sm:mb-4 sm:gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--muted)] transition-colors hover:text-[var(--ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="sm:hidden">首页</span>
          <span className="hidden sm:inline">首页 · Home</span>
        </Link>
        <p className="text-[11px] text-[var(--muted)] sm:text-xs">
          {lesson.builtIn ? "内置课 · Built-in" : "我的课 · My lesson"}
        </p>
      </div>

      <section className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,0.85fr)] lg:gap-8">
        <div className="space-y-3 sm:space-y-4">
          <div className="animate-fade-up">
            <PhotoStage
              lesson={lesson}
              activeId={activeId}
              onSelect={setActiveId}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 animate-fade-up-delay">
            <p className="text-xs text-[var(--muted)] sm:text-sm">
              点标注学单词 · Tap a label
            </p>
            <a
              href="#study"
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--line)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--mist)]"
            >
              学习页
              <ArrowDown className="h-3.5 w-3.5" />
            </a>
          </div>

          {lesson.hotspots.length > 1 ? (
            <div className="mobile-only flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--paper)]/70 px-2 py-1.5">
              <button
                type="button"
                className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-sm text-[var(--ink)] hover:bg-[var(--mist)]"
                onClick={() => selectByOffset(-1)}
              >
                <ChevronLeft className="h-4 w-4" />
                上一个
              </button>
              <p className="text-[11px] tabular-nums text-[var(--muted)]">
                {Math.max(activeIndex, 0) + 1} / {lesson.hotspots.length}
              </p>
              <button
                type="button"
                className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-sm text-[var(--ink)] hover:bg-[var(--mist)]"
                onClick={() => selectByOffset(1)}
              >
                下一个
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          ) : null}
        </div>

        {/* Desktop side panel */}
        <div className="desktop-only sticky top-6 animate-fade-up-delay-2">
          <DetailPanel
            hotspot={activeHotspot}
            onClose={() => setActiveId(null)}
            onPrev={
              lesson.hotspots.length > 1 ? () => selectByOffset(-1) : undefined
            }
            onNext={
              lesson.hotspots.length > 1 ? () => selectByOffset(1) : undefined
            }
          />
        </div>
      </section>

      {/* Mobile detail sheet */}
      <div
        className={cn(
          "mobile-only fixed inset-x-0 bottom-0 z-40",
          "border-t border-[var(--line)] bg-[var(--paper)]/95 shadow-[0_-12px_40px_rgba(28,36,28,0.12)] backdrop-blur-md",
          "pb-[max(0.75rem,env(safe-area-inset-bottom))] transition-transform duration-300",
          activeHotspot ? "translate-y-0" : "translate-y-[110%]",
        )}
      >
        <div className="mx-auto max-h-[55vh] max-w-6xl overflow-y-auto px-4 pt-2">
          <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-[var(--line-strong)]" />
          <DetailPanel
            hotspot={activeHotspot}
            onClose={() => setActiveId(null)}
            compact
            onPrev={
              lesson.hotspots.length > 1 ? () => selectByOffset(-1) : undefined
            }
            onNext={
              lesson.hotspots.length > 1 ? () => selectByOffset(1) : undefined
            }
            className="border-0 bg-transparent p-0 shadow-none"
          />
        </div>
      </div>

      <div className="mt-10 sm:mt-14 animate-fade-up-delay-3">
        <StudyPage lesson={lesson} />
      </div>
    </main>
  );
}
