"use client";

import type { ReactNode } from "react";
import { Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LessonContent } from "@/types/lesson";

type StudyPageProps = {
  lesson: LessonContent;
};

function speak(text: string) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-US";
  utterance.rate = 0.92;
  window.speechSynthesis.speak(utterance);
}

export function StudyPage({ lesson }: StudyPageProps) {
  return (
    <section
      id="study"
      className="relative overflow-hidden rounded-[1.25rem] border border-[var(--line)] bg-[var(--paper)] px-4 py-7 sm:rounded-[1.5rem] sm:px-8 sm:py-10 lg:px-10"
    >
      <div className="pointer-events-none absolute inset-0 opacity-[0.35]">
        <div className="absolute -left-16 top-10 h-56 w-56 rounded-full bg-[var(--sage-soft)] blur-3xl" />
        <div className="absolute bottom-0 right-0 h-64 w-64 rounded-full bg-[var(--accent-soft)] blur-3xl" />
      </div>

      <div className="relative">
        <div className="flex flex-col gap-3 border-b border-[var(--line)] pb-5 sm:flex-row sm:items-end sm:justify-between sm:pb-6">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[var(--muted)] sm:text-[11px] sm:tracking-[0.22em]">
              Study page · 学习页
            </p>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-[2rem] leading-none tracking-tight text-[var(--ink)] sm:text-5xl">
              {lesson.title.en}
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)] sm:text-base">
              {lesson.title.zh}
            </p>
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-[var(--muted)]">
            同一张照片，杂志式复习 · Same photo, magazine layout
          </p>
        </div>

        {/* Scene first on mobile — one short reading before lists */}
        <div className="mobile-only mt-6">
          <StudyBlock index="01" titleEn="Describe the scene" titleZh="描述场景">
            <p className="text-[15px] leading-relaxed text-[var(--ink)]">
              {lesson.scene.en}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
              {lesson.scene.zh}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => speak(lesson.scene.en)}
            >
              <Volume2 className="h-3.5 w-3.5" />
              Listen · 听场景
            </Button>
          </StudyBlock>
        </div>

        <div className="mt-7 grid gap-8 lg:mt-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-7 sm:space-y-8">
            <StudyBlock index="02" titleEn="Key vocabulary" titleZh="核心词汇">
              <ul className="grid gap-2.5 sm:grid-cols-2 sm:gap-3">
                {lesson.vocabulary.map((item) => (
                  <li
                    key={item.en}
                    className="flex items-start justify-between gap-2 border-b border-[var(--line)] pb-2"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[var(--ink)]">{item.en}</p>
                      <p className="text-sm text-[var(--muted)]">{item.zh}</p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Listen to ${item.en}`}
                      className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--mist)] hover:text-[var(--ink)]"
                      onClick={() => speak(item.en)}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </StudyBlock>

            <StudyBlock index="03" titleEn="Natural phrases" titleZh="自然短语">
              <ul className="space-y-3">
                {lesson.phrases.map((item) => (
                  <li
                    key={item.en}
                    className="flex flex-col gap-1 rounded-xl bg-[var(--mist)]/60 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-4 sm:bg-transparent sm:px-0 sm:py-0"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-[var(--ink)]">{item.en}</p>
                        <p className="mt-0.5 text-sm text-[var(--muted)] sm:hidden">
                          {item.zh}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Listen to ${item.en}`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--mist)] hover:text-[var(--ink)]"
                        onClick={() => speak(item.en)}
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="hidden min-w-0 flex-1 text-sm text-[var(--muted)] sm:block sm:text-right">
                      {item.zh}
                    </p>
                  </li>
                ))}
              </ul>
            </StudyBlock>

            {lesson.patterns.length > 0 ? (
              <StudyBlock index="04" titleEn="Useful patterns" titleZh="好用句型">
                <ul className="space-y-3 sm:space-y-4">
                  {lesson.patterns.map((item) => (
                    <li
                      key={item.en}
                      className="rounded-xl border border-[var(--line)] px-3.5 py-3 sm:border-0 sm:px-0 sm:py-0"
                    >
                      <div className="flex items-start gap-2">
                        <p className="min-w-0 flex-1 text-[15px] leading-relaxed text-[var(--ink)]">
                          “{item.en}”
                        </p>
                        <button
                          type="button"
                          aria-label={`Listen to pattern`}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--mist)] hover:text-[var(--ink)]"
                          onClick={() => speak(item.en)}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="mt-1.5 text-sm text-[var(--muted)]">
                        {item.zh}
                      </p>
                    </li>
                  ))}
                </ul>
              </StudyBlock>
            ) : null}
          </div>

          <div className="space-y-6">
            <div className="desktop-only">
              <StudyBlock index="01" titleEn="Describe the scene" titleZh="描述场景">
                <p className="text-[15px] leading-relaxed text-[var(--ink)]">
                  {lesson.scene.en}
                </p>
                <p className="mt-4 text-sm leading-relaxed text-[var(--muted)]">
                  {lesson.scene.zh}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => speak(lesson.scene.en)}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Listen · 听场景
                </Button>
              </StudyBlock>
            </div>

            <div className="rounded-2xl bg-[var(--ink)] px-4 py-5 text-[var(--paper)] sm:px-5 sm:py-6">
              <p className="text-[10px] uppercase tracking-[0.18em] text-white/55 sm:text-[11px] sm:tracking-[0.2em]">
                05 · Speak prompt · 开口练
              </p>
              <p className="mt-3 font-[family-name:var(--font-display)] text-xl leading-snug sm:text-2xl">
                {lesson.speakPrompt.en}
              </p>
              <p className="mt-2 text-sm text-white/70">{lesson.speakPrompt.zh}</p>
              <div className="mt-4 flex flex-col gap-2 sm:mt-5 sm:flex-row sm:flex-wrap">
                {lesson.speakPrompt.tips.map((tip) => (
                  <span
                    key={tip}
                    className="rounded-md border border-white/15 bg-white/5 px-3 py-1.5 text-sm text-white/85 sm:px-2.5 sm:py-1 sm:text-xs"
                  >
                    {tip}
                  </span>
                ))}
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[var(--muted)]">
              Study tip · 学习提示：{lesson.studyTip.en} / {lesson.studyTip.zh}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function StudyBlock({
  index,
  titleEn,
  titleZh,
  children,
}: {
  index: string;
  titleEn: string;
  titleZh: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div className="mb-3.5 flex items-baseline gap-3 sm:mb-4">
        <span className="font-[family-name:var(--font-display)] text-xl text-[var(--accent)] sm:text-2xl">
          {index}
        </span>
        <div>
          <h3 className="text-base font-medium text-[var(--ink)] sm:text-lg">
            {titleEn}
          </h3>
          <p className="text-xs text-[var(--muted)]">{titleZh}</p>
        </div>
      </div>
      {children}
    </div>
  );
}
