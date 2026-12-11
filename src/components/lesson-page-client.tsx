"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { LessonView } from "@/components/lesson-view";
import { SiteChrome } from "@/components/site-chrome";
import {
  BUILTIN_BREAKFAST_ID,
  getBuiltInBreakfast,
  getLessonById,
} from "@/lib/lessons";
import { subscribeLessons } from "@/lib/storage";

export function LessonPageClient() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const lesson = useSyncExternalStore(
    subscribeLessons,
    () => (id ? getLessonById(id) : null),
    () => (id === BUILTIN_BREAKFAST_ID ? getBuiltInBreakfast() : null),
  );
  // getBuiltInBreakfast() returns a stable module singleton.

  if (!lesson) {
    return (
      <SiteChrome>
        <main className="mx-auto max-w-6xl px-4 py-16">
          <p className="text-[11px] uppercase tracking-[0.22em] text-[var(--muted)]">
            Missing · 找不到
          </p>
          <h1 className="mt-2 font-[family-name:var(--font-display)] text-3xl text-[var(--ink)] sm:text-4xl">
            Lesson not found
          </h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--muted)]">
            找不到这节课。可能已被删除，或不在本机浏览器。早餐课始终可用。
            This lesson is missing or was deleted from this browser. The breakfast
            lesson is always available.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/lesson/breakfast-bowl-demo"
              className="inline-flex h-10 items-center rounded-md bg-[var(--ink)] px-4 text-sm font-medium text-[var(--paper)]"
            >
              打开早餐课 · Breakfast
            </Link>
            <Link
              href="/library"
              className="inline-flex h-10 items-center rounded-md border border-[var(--line)] px-4 text-sm font-medium text-[var(--ink)]"
            >
              回词库 · Library
            </Link>
            <Link
              href="/create"
              className="inline-flex h-10 items-center rounded-md border border-[var(--line)] px-4 text-sm font-medium text-[var(--ink)]"
            >
              上传新照片 · Upload
            </Link>
          </div>
        </main>
      </SiteChrome>
    );
  }

  return (
    <SiteChrome>
      <LessonView lesson={lesson} />
    </SiteChrome>
  );
}
