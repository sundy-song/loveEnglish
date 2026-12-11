import breakfastData from "@/data/breakfast-bowl.json";
import { BREAKFAST_BOWL_IMAGE_SRC } from "@/data/breakfast-image";
import { listStoredLessons } from "@/lib/storage";
import type { LessonContent } from "@/types/lesson";

export const BUILTIN_BREAKFAST_ID = "breakfast-bowl-demo";

const builtinBreakfast: LessonContent = {
  ...(breakfastData as LessonContent),
  builtIn: true,
  image: {
    ...(breakfastData as LessonContent).image,
    // Data URL keeps the built-in photo in a text-only git tree.
    src: BREAKFAST_BOWL_IMAGE_SRC,
  },
};

/** Stable server snapshot for useSyncExternalStore */
export const SERVER_LIBRARY_SNAPSHOT: LessonContent[] = [builtinBreakfast];

export function getBuiltInBreakfast(): LessonContent {
  return builtinBreakfast;
}

export function getLessonById(id: string): LessonContent | null {
  if (id === BUILTIN_BREAKFAST_ID) return builtinBreakfast;
  return listStoredLessons().find((l) => l.id === id) ?? null;
}

let libraryCache: LessonContent[] | null = null;
let libraryStoredRef: LessonContent[] | null = null;

export function listLibraryLessons(): LessonContent[] {
  const stored = listStoredLessons();
  if (libraryCache && libraryStoredRef === stored) return libraryCache;
  libraryStoredRef = stored;
  libraryCache = [builtinBreakfast, ...stored];
  return libraryCache;
}

export function offsetLabel(target: { x: number; y: number }) {
  const x =
    target.x < 50 ? Math.max(8, target.x - 14) : Math.min(92, target.x + 14);
  const y =
    target.y < 40 ? Math.max(8, target.y - 10) : Math.min(90, target.y + 10);
  return { x, y };
}

/** Spread label anchors so sparse magazine callouts do not stack. */
export function layoutHotspotLabels(
  items: Array<{ target: { x: number; y: number } }>,
): Array<{ x: number; y: number }> {
  const placed: Array<{ x: number; y: number }> = [];
  const minDist = 11;

  for (const item of items) {
    const preferLeft = item.target.x < 50;
    const candidates = [
      {
        x: preferLeft
          ? Math.max(7, item.target.x - 16)
          : Math.min(93, item.target.x + 16),
        y: Math.max(8, Math.min(90, item.target.y - 8)),
      },
      {
        x: preferLeft
          ? Math.max(7, item.target.x - 16)
          : Math.min(93, item.target.x + 16),
        y: Math.max(8, Math.min(90, item.target.y + 10)),
      },
      {
        x: item.target.x,
        y: item.target.y < 50
          ? Math.max(7, item.target.y - 14)
          : Math.min(92, item.target.y + 14),
      },
      offsetLabel(item.target),
    ];

    let chosen = candidates[0]!;
    let best = -1;
    for (const c of candidates) {
      const dist = Math.min(
        ...placed.map((p) => Math.hypot(p.x - c.x, p.y - c.y)),
        999,
      );
      if (dist > best) {
        best = dist;
        chosen = c;
      }
    }

    // Nudge vertically if still too close.
    let guard = 0;
    while (
      placed.some((p) => Math.hypot(p.x - chosen.x, p.y - chosen.y) < minDist) &&
      guard < 8
    ) {
      chosen = {
        ...chosen,
        y: Math.max(7, Math.min(93, chosen.y + (guard % 2 === 0 ? 8 : -8))),
      };
      guard += 1;
    }

    placed.push(chosen);
  }

  return placed;
}

export function buildStudyFieldsFromHotspots(
  hotspots: LessonContent["hotspots"],
  title: LessonContent["title"],
): Pick<
  LessonContent,
  "vocabulary" | "phrases" | "patterns" | "scene" | "speakPrompt" | "studyTip"
> {
  const vocabulary = hotspots.map((h) => ({
    en: h.word,
    zh: h.chinese,
  }));
  const phrases = hotspots
    .filter((h) => h.phrase.en.trim())
    .map((h) => h.phrase);
  const tipWords = hotspots.slice(0, 3).map((h) => h.word);

  return {
    vocabulary,
    phrases:
      phrases.length > 0
        ? phrases
        : [{ en: "in this photo", zh: "在这张照片里" }],
    patterns: hotspots.slice(0, 3).map((h) => ({
      en: h.example.en || `I can see ${h.word} in this photo.`,
      zh: h.example.zh || `这张照片里有${h.chinese}。`,
    })),
    scene: {
      en: `This photo is about “${title.en}”. Look at the labels and describe what you notice.`,
      zh: `这张照片关于「${title.zh}」。看看标注，试着描述你看到的东西。`,
    },
    speakPrompt: {
      en: `Describe one thing in this photo using a word you just learned.`,
      zh: `用刚学的一个词，描述照片里的一样东西。`,
      tips: tipWords.length ? tipWords : ["in this photo"],
    },
    studyTip: {
      en: "Learn the phrase in a real situation, not on its own.",
      zh: "别只背单词，要记住它在真实情境里怎么用。",
    },
  };
}
