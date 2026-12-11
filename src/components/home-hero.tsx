"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ImagePlus } from "lucide-react";
import { BREAKFAST_BOWL_IMAGE_SRC } from "@/data/breakfast-image";
import { BUILTIN_BREAKFAST_ID } from "@/lib/lessons";

export function HomeHero() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <section className="relative overflow-hidden rounded-[1.6rem] bg-[var(--ink)] shadow-[0_30px_80px_rgba(20,28,22,0.28)] sm:rounded-[2rem]">
        <div className="relative min-h-[78vh] sm:min-h-[72vh]">
          <Image
            src={BREAKFAST_BOWL_IMAGE_SRC}
            alt="Breakfast bowl lifestyle photo"
            fill
            priority
            sizes="100vw"
            unoptimized
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/25" />

          <div className="relative z-10 flex min-h-[78vh] flex-col justify-end px-5 py-8 sm:min-h-[72vh] sm:px-10 sm:py-12 lg:px-14">
            <p className="font-[family-name:var(--font-display)] text-4xl tracking-tight text-white sm:text-5xl lg:text-6xl">
              loveEnglish
            </p>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-white/90 sm:text-lg">
              任意一张生活照，变成可点的中英杂志课。
              <span className="mt-1 block text-white/75 sm:mt-0 sm:inline sm:before:content-['_|_']">
                Any life photo becomes a clickable Chinese–English lesson.
              </span>
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:items-center">
              <Link
                href={`/lesson/${BUILTIN_BREAKFAST_ID}`}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[var(--paper)] px-6 text-sm font-medium text-[var(--ink)] transition-colors hover:bg-white"
              >
                开始早餐课 · Start breakfast
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/create"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/35 bg-white/10 px-6 text-sm font-medium text-white transition-colors hover:bg-white/20"
              >
                <ImagePlus className="h-4 w-4" />
                上传生活照 · Upload a photo
              </Link>
            </div>

            <p className="mt-5 text-xs text-white/65 sm:text-sm">
              傻瓜上手：点一次就进成品课 · One tap into a finished lesson
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
