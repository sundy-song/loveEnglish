"use client";

import { useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import {
  listLibraryLessons,
  SERVER_LIBRARY_SNAPSHOT,
} from "@/lib/lessons";
import { deleteStoredLesson, subscribeLessons } from "@/lib/storage";
import { Button } from "@/components/ui/button";

export function LibraryClient() {
  const lessons = useSyncExternalStore(
    subscribeLessons,
    listLibraryLessons,
    () => SERVER_LIBRARY_SNAPSHOT,
  );

  function handleDelete(id: string, title: string) {
    if (!window.confirm(`删除「${title}」？ / Delete this lesson?`)) return;
    deleteStoredLesson(id);
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[var(--muted)]">
          Library · 词库
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl text-[var(--ink)] sm:text-5xl">
          Your photo lessons
        </h1>
        <p className="mt-2 max-w-lg text-sm text-[var(--muted)]">
          早餐课永远在；你保存的课存在本机浏览器里。Breakfast stays built-in;
          your uploads live in this browser only.
        </p>
      </div>

      {lessons.length === 0 ? (
        <div className="rounded-[1.5rem] border border-dashed border-[var(--line-strong)] bg-[var(--paper)]/70 px-6 py-16 text-center">
          <p className="font-[family-name:var(--font-display)] text-2xl text-[var(--ink)]">
            No lessons yet
          </p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--muted)]">
            词库是空的。先打开早餐课，或上传一张照片手动标注。
            Library is empty — open breakfast, or upload a photo and label by hand.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/lesson/breakfast-bowl-demo"
              className="inline-flex h-10 items-center rounded-md bg-[var(--ink)] px-4 text-sm font-medium text-[var(--paper)]"
            >
              早餐课 · Breakfast
            </Link>
            <Link
              href="/create"
              className="inline-flex h-10 items-center rounded-md border border-[var(--line)] px-4 text-sm font-medium text-[var(--ink)]"
            >
              上传 · Upload
            </Link>
          </div>
        </div>
      ) : null}

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {lessons.map((lesson) => {
          const isData = lesson.image.src.startsWith("data:");
          return (
            <li
              key={lesson.id}
              className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--paper)]/80"
            >
              <Link href={`/lesson/${lesson.id}`} className="block">
                <div className="relative aspect-[4/5] bg-[var(--ink)]">
                  <Image
                    src={lesson.image.src}
                    alt={lesson.image.alt.en}
                    fill
                    unoptimized={isData}
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-16">
                    <p className="font-[family-name:var(--font-display)] text-xl text-white">
                      {lesson.title.en}
                    </p>
                    <p className="text-sm text-white/75">{lesson.title.zh}</p>
                  </div>
                  {lesson.builtIn ? (
                    <span className="absolute left-3 top-3 rounded-full bg-white/20 px-2.5 py-1 text-[10px] uppercase tracking-wider text-white backdrop-blur-sm">
                      Built-in
                    </span>
                  ) : null}
                </div>
              </Link>
              <div className="flex items-center justify-between gap-2 px-4 py-3">
                <p className="text-xs text-[var(--muted)]">
                  {lesson.hotspots.length} labels · 标注
                </p>
                {!lesson.builtIn ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-[var(--accent)]"
                    onClick={() => handleDelete(lesson.id, lesson.title.zh)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    删除
                  </Button>
                ) : (
                  <Link
                    href={`/lesson/${lesson.id}`}
                    className="text-xs font-medium text-[var(--ink)] underline-offset-2 hover:underline"
                  >
                    Open · 打开
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-10">
        <Link
          href="/create"
          className="inline-flex h-11 items-center rounded-full border border-[var(--line)] bg-[var(--paper)] px-5 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-[var(--mist)]"
        >
          上传新照片 · Upload a new photo
        </Link>
      </div>
    </main>
  );
}
