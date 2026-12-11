"use client";

import Image from "next/image";
import type { Hotspot, LessonContent } from "@/types/lesson";
import { cn } from "@/lib/utils";

type PhotoStageProps = {
  lesson: LessonContent;
  activeId: string | null;
  onSelect: (id: string) => void;
};

export function PhotoStage({ lesson, activeId, onSelect }: PhotoStageProps) {
  const unoptimized =
    lesson.image.src.startsWith("data:") ||
    lesson.image.src.startsWith("blob:");

  return (
    <div className="relative w-full overflow-hidden rounded-[1.25rem] bg-[var(--ink)] shadow-[0_24px_60px_rgba(20,28,22,0.26)] sm:rounded-[1.75rem] sm:shadow-[0_30px_80px_rgba(20,28,22,0.28)]">
      <div className="relative aspect-[4/5] w-full sm:aspect-[5/6]">
        <Image
          src={lesson.image.src}
          alt={lesson.image.alt.en}
          fill
          priority
          unoptimized={unoptimized}
          sizes="(max-width: 768px) 100vw, 55vw"
          className="object-cover"
        />

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/30" />

        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 p-3 sm:gap-4 sm:p-6">
          <div className="min-w-0">
            <p className="font-[family-name:var(--font-display)] text-xl tracking-tight text-white drop-shadow sm:text-3xl">
              {lesson.brand}
            </p>
            <p className="mt-1 max-w-[14rem] text-[11px] leading-snug text-white/80 sm:max-w-[16rem] sm:text-sm">
              <span className="sm:hidden">{lesson.subtitle.zh}</span>
              <span className="hidden sm:inline">
                {lesson.subtitle.zh}
                <span className="mx-1.5 opacity-50">·</span>
                {lesson.subtitle.en}
              </span>
            </p>
          </div>
          <p className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[9px] uppercase tracking-[0.16em] text-white/90 backdrop-blur-sm sm:px-3 sm:text-[10px] sm:tracking-[0.18em]">
            {lesson.builtIn ? "Built-in" : "My lesson"}
          </p>
        </div>

        <svg
          className="absolute inset-0 z-10 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden
        >
          {lesson.hotspots.map((spot) => (
            <LeaderLine
              key={`line-${spot.id}`}
              hotspot={spot}
              active={activeId === spot.id}
            />
          ))}
        </svg>

        {lesson.hotspots.map((spot) => (
          <HotspotMarker
            key={spot.id}
            hotspot={spot}
            active={activeId === spot.id}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
}

function LeaderLine({
  hotspot,
  active,
}: {
  hotspot: Hotspot;
  active: boolean;
}) {
  return (
    <g className={cn(active ? "opacity-100" : "opacity-65")}>
      <line
        x1={hotspot.target.x}
        y1={hotspot.target.y}
        x2={hotspot.label.x}
        y2={hotspot.label.y}
        stroke={active ? "#f4efe6" : "rgba(244,239,230,0.7)"}
        strokeWidth={active ? 0.35 : 0.2}
        vectorEffect="non-scaling-stroke"
      />
      <circle
        cx={hotspot.target.x}
        cy={hotspot.target.y}
        r={active ? 1.2 : 0.9}
        fill={active ? "#f4efe6" : "rgba(244,239,230,0.9)"}
      />
      <circle
        cx={hotspot.target.x}
        cy={hotspot.target.y}
        r={active ? 2.5 : 2.1}
        fill="none"
        stroke={active ? "rgba(244,239,230,0.95)" : "rgba(244,239,230,0.5)"}
        strokeWidth={0.25}
        vectorEffect="non-scaling-stroke"
        className={cn(active && "animate-pulse")}
      />
    </g>
  );
}

function HotspotMarker({
  hotspot,
  active,
  onSelect,
}: {
  hotspot: Hotspot;
  active: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <>
      <button
        type="button"
        aria-label={`${hotspot.shortLabel.en} / ${hotspot.shortLabel.zh}`}
        aria-pressed={active}
        onClick={() => onSelect(hotspot.id)}
        className={cn(
          "absolute z-20 h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full sm:h-7 sm:w-7",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80",
        )}
        style={{
          left: `${hotspot.target.x}%`,
          top: `${hotspot.target.y}%`,
        }}
      />
      <button
        type="button"
        onClick={() => onSelect(hotspot.id)}
        className={cn(
          "absolute z-30 max-w-[30vw] -translate-x-1/2 -translate-y-1/2 rounded-full px-2 py-1 text-left shadow-sm backdrop-blur-md transition sm:max-w-none sm:px-2.5",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80",
          active
            ? "bg-[var(--paper)] text-[var(--ink)] scale-105"
            : "bg-black/50 text-white hover:bg-black/60",
        )}
        style={{
          left: `${hotspot.label.x}%`,
          top: `${hotspot.label.y}%`,
        }}
      >
        <span className="block truncate text-[10px] font-medium leading-tight tracking-wide sm:text-xs">
          {hotspot.shortLabel.en}
        </span>
        <span
          className={cn(
            "block truncate text-[9px] leading-tight sm:text-[10px]",
            active ? "text-[var(--muted)]" : "text-white/75",
          )}
        >
          {hotspot.shortLabel.zh}
        </span>
      </button>
    </>
  );
}
