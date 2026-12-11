"use client";

import { ChevronLeft, ChevronRight, Volume2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Hotspot } from "@/types/lesson";
import { cn } from "@/lib/utils";

type DetailPanelProps = {
  hotspot: Hotspot | null;
  onClose: () => void;
  className?: string;
  compact?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
};

function speak(text: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = 0.92;
  window.speechSynthesis.speak(utterance);
}

export function DetailPanel({
  hotspot,
  onClose,
  className,
  compact = false,
  onPrev,
  onNext,
}: DetailPanelProps) {
  if (!hotspot) {
    return (
      <aside
        className={cn(
          "flex min-h-[180px] flex-col justify-center rounded-2xl border border-dashed border-[var(--line)] bg-[var(--paper)]/70 px-5 py-7 text-center sm:min-h-[220px] sm:px-6 sm:py-8",
          className,
        )}
      >
        <p className="font-[family-name:var(--font-display)] text-xl text-[var(--ink)] sm:text-2xl">
          Tap a label
        </p>
        <p className="mt-2 text-sm text-[var(--muted)]">
          点照片上的标注，看单词、短语和例句
        </p>
      </aside>
    );
  }

  return (
    <aside
      className={cn(
        "relative overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--paper)] px-4 py-4 shadow-[0_18px_50px_rgba(28,36,28,0.08)] sm:px-6 sm:py-6",
        compact && "rounded-none border-0 shadow-none",
        className,
      )}
      aria-live="polite"
    >
      {!compact ? (
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[var(--accent-soft)] blur-2xl" />
      ) : null}

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--muted)] sm:text-[11px] sm:tracking-[0.22em]">
            Photo word · 照片词汇
          </p>
          <h2
            className={cn(
              "mt-1.5 font-[family-name:var(--font-display)] leading-none text-[var(--ink)]",
              compact ? "text-2xl" : "text-3xl sm:text-4xl",
            )}
          >
            {hotspot.word}
          </h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {hotspot.ipa}
            <span className="mx-2 text-[var(--line-strong)]">·</span>
            {hotspot.chinese}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {onPrev ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Previous"
              onClick={onPrev}
              className={cn("desktop-only", compact && "hidden")}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          ) : null}
          {onNext ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Next"
              onClick={onNext}
              className={cn("desktop-only", compact && "hidden")}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          ) : null}
          <Button
            type="button"
            variant="soft"
            size="icon"
            aria-label="Listen"
            onClick={() => speak(hotspot.word)}
          >
            <Volume2 className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Close"
            onClick={onClose}
            className={cn(!compact && "mobile-only")}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {hotspot.confidence === "low" || hotspot.note ? (
        <p className="relative mt-3 rounded-lg bg-[var(--mist)] px-3 py-2 text-xs leading-relaxed text-[var(--muted)] sm:mt-4">
          {hotspot.confidence === "low" ? (
            <>
              Looks like · 看起来像
              {hotspot.note ? <> — {hotspot.note.zh || hotspot.note.en}</> : null}
            </>
          ) : (
            <>
              Note · 说明：{hotspot.note?.en} / {hotspot.note?.zh}
            </>
          )}
        </p>
      ) : null}

      <div
        className={cn(
          "relative space-y-3 border-t border-[var(--line)] pt-4 sm:space-y-4 sm:pt-5",
          compact ? "mt-3" : "mt-4 sm:mt-5",
        )}
      >
        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--muted)] sm:text-[11px] sm:tracking-[0.18em]">
            Natural phrase · 自然短语
          </p>
          <p
            className={cn(
              "mt-1 font-[family-name:var(--font-display)] text-[var(--ink)]",
              compact ? "text-lg" : "text-xl",
            )}
          >
            {hotspot.phrase.en}
          </p>
          <p className="mt-1 text-sm text-[var(--muted)]">{hotspot.phrase.zh}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2.5"
            onClick={() => speak(hotspot.phrase.en)}
          >
            <Volume2 className="h-3.5 w-3.5" />
            Listen · 听一听
          </Button>
        </div>

        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-[var(--muted)] sm:text-[11px] sm:tracking-[0.18em]">
            In this photo · 这张照片里
          </p>
          <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--ink)] sm:text-[15px]">
            {hotspot.example.en}
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">
            {hotspot.example.zh}
          </p>
        </div>
      </div>
    </aside>
  );
}
