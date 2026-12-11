import type { Bilingual, Hotspot, LessonContent } from "@/types/lesson";
import { layoutHotspotLabels, offsetLabel } from "@/lib/lessons";

/** Raw JSON shape we ask the vision model to return (coordinates 0–1). */
export type VisionHotspotRaw = {
  word?: string;
  chinese?: string;
  ipa?: string;
  phrase?: { en?: string; zh?: string };
  example?: { en?: string; zh?: string };
  x?: number;
  y?: number;
  confidence?: number;
  /** When false / omitted with low confidence, do not place a photo dot. */
  includePoint?: boolean;
  note?: { en?: string; zh?: string };
};

export type VisionLessonRaw = {
  title?: { en?: string; zh?: string };
  scene?: { en?: string; zh?: string };
  vocabulary?: Array<{ en?: string; zh?: string }>;
  phrases?: Array<{ en?: string; zh?: string }>;
  patterns?: Array<{ en?: string; zh?: string }>;
  speakPrompt?: { en?: string; zh?: string; tips?: string[] };
  hotspots?: VisionHotspotRaw[];
};

export const VISION_SYSTEM_PROMPT = `You are a bilingual lifestyle magazine editor for Chinese↔English learners.
Look at ONE lifestyle photo and return ONLY valid JSON (no markdown fences).

Goals:
- Sound like a beautiful lifestyle magazine study page, not an object-detector dump.
- Name what is clearly visible; when unsure, use conservative wording ("looks like…") and lower confidence.
- Hotspot coordinates x,y are normalized 0–1 relative to the image (0,0 = top-left). Place dots on the object, not empty background.
- Prefer 4–8 sparse, learnable labels — never crowd the photo; space points apart.
- If you cannot locate an object confidently, set includePoint to false (omit the photo dot) rather than pointing at the wrong place.
- Every hotspot needs English word + Chinese. Phrases and examples must fit THIS photo (mention where things sit: left, right, top…).
- Title should feel editorial (short, evocative), scene 2–4 sentences EN + matching CN.

JSON schema:
{
  "title": { "en": string, "zh": string },
  "scene": { "en": string, "zh": string },
  "vocabulary": [{ "en": string, "zh": string }],
  "phrases": [{ "en": string, "zh": string }],
  "patterns": [{ "en": string, "zh": string }],
  "speakPrompt": { "en": string, "zh": string, "tips": string[] },
  "hotspots": [{
    "word": string,
    "chinese": string,
    "ipa": string,
    "phrase": { "en": string, "zh": string },
    "example": { "en": string, "zh": string },
    "x": number,
    "y": number,
    "confidence": number,
    "includePoint": boolean,
    "note": { "en": string, "zh": string }
  }]
}`;

function clamp01(n: number) {
  if (!Number.isFinite(n)) return 0.5;
  return Math.min(1, Math.max(0, n));
}

function bi(
  value: { en?: string; zh?: string } | undefined,
  fallbackEn: string,
  fallbackZh: string,
): Bilingual {
  return {
    en: (value?.en || fallbackEn).trim(),
    zh: (value?.zh || fallbackZh).trim(),
  };
}

function confidenceLevel(n: number): Hotspot["confidence"] {
  if (n >= 0.75) return "high";
  if (n >= 0.5) return "medium";
  return "low";
}

export function parseVisionJson(text: string): VisionLessonRaw {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced?.[1]?.trim() ?? trimmed;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) {
    throw new Error("Model did not return JSON");
  }
  return JSON.parse(raw.slice(start, end + 1)) as VisionLessonRaw;
}

export function visionRawToLessonParts(raw: VisionLessonRaw): {
  title: Bilingual;
  scene: Bilingual;
  vocabulary: Bilingual[];
  phrases: Bilingual[];
  patterns: Bilingual[];
  speakPrompt: LessonContent["speakPrompt"];
  hotspots: Hotspot[];
} {
  const title = bi(raw.title, "My photo", "我的照片");
  const scene = bi(
    raw.scene,
    "Look at the labels and describe what you notice in this photo.",
    "看看标注，试着描述这张照片里的内容。",
  );

  const staged: Array<{
    index: number;
    item: VisionHotspotRaw;
    word: string;
    chinese: string;
    confidence: number;
    level: Hotspot["confidence"];
    target: { x: number; y: number };
  }> = [];

  for (const [index, item] of (raw.hotspots ?? []).entries()) {
    const word = (item.word || "").trim();
    const chinese = (item.chinese || "").trim();
    if (!word || !chinese) continue;

    const confidence = clamp01(
      typeof item.confidence === "number" ? item.confidence : 0.55,
    );
    const level = confidenceLevel(confidence);
    const x = clamp01(typeof item.x === "number" ? item.x : 0.5);
    const y = clamp01(typeof item.y === "number" ? item.y : 0.5);
    const placeDot =
      item.includePoint !== false &&
      confidence >= 0.45 &&
      Number.isFinite(item.x) &&
      Number.isFinite(item.y);

    if (!placeDot) continue;

    staged.push({
      index,
      item,
      word,
      chinese,
      confidence,
      level,
      target: {
        x: Math.round(x * 1000) / 10,
        y: Math.round(y * 1000) / 10,
      },
    });
  }

  // Drop near-duplicate dots that would crowd the photo.
  const spaced: typeof staged = [];
  for (const candidate of staged) {
    const tooClose = spaced.some(
      (s) =>
        Math.hypot(
          s.target.x - candidate.target.x,
          s.target.y - candidate.target.y,
        ) < 8,
    );
    if (!tooClose) spaced.push(candidate);
  }

  const labelPositions = layoutHotspotLabels(spaced);
  const hotspots: Hotspot[] = spaced.map((entry, i) => {
    const { item, word, chinese, level, target, index } = entry;
    const phrase = bi(item.phrase, word, chinese);
    let example = bi(
      item.example,
      `In this photo I can see ${word}.`,
      `这张照片里有${chinese}。`,
    );
    if (level === "low") {
      example = {
        en: example.en.startsWith("Looks like")
          ? example.en
          : `Looks like ${word} in this photo.`,
        zh: example.zh.includes("看起来像")
          ? example.zh
          : `看起来像是${chinese}。`,
      };
    }

    const note =
      item.note?.en || item.note?.zh
        ? bi(item.note, item.note?.en || "", item.note?.zh || "")
        : level === "low"
          ? {
              en: "Low confidence — wording kept conservative.",
              zh: "置信度偏低，用词偏保守。",
            }
          : undefined;

    return {
      id: `vision-${index}-${word.toLowerCase().replace(/\s+/g, "-")}`,
      target,
      label: labelPositions[i] ?? offsetLabel(target),
      word,
      ipa: (item.ipa || "").trim() || `(say: ${word})`,
      chinese,
      shortLabel: {
        en: word.split(/\s+/)[0] ?? word,
        zh: chinese,
      },
      phrase,
      example,
      confidence: level,
      note,
    };
  });

  const vocabularyFromHotspots = hotspots.map((h) => ({
    en: h.word,
    zh: h.chinese,
  }));
  const vocabulary =
    (raw.vocabulary ?? [])
      .map((v) => bi(v, "", ""))
      .filter((v) => v.en && v.zh)
      .concat(
        // Also surface items that had no reliable photo point
        (raw.hotspots ?? [])
          .filter((h) => {
            const conf =
              typeof h.confidence === "number" ? clamp01(h.confidence) : 0.55;
            const place =
              h.includePoint !== false &&
              conf >= 0.45 &&
              Number.isFinite(h.x) &&
              Number.isFinite(h.y);
            return !place && h.word && h.chinese;
          })
          .map((h) => ({
            en: String(h.word).trim(),
            zh: String(h.chinese).trim(),
          })),
      );

  const vocab =
    vocabulary.length > 0
      ? Array.from(
          new Map(vocabulary.map((v) => [`${v.en}::${v.zh}`, v])).values(),
        )
      : vocabularyFromHotspots;

  const phrases =
    (raw.phrases ?? [])
      .map((p) => bi(p, "", ""))
      .filter((p) => p.en && p.zh)
      .slice(0, 8) || [];
  const phrasesFinal =
    phrases.length > 0
      ? phrases
      : hotspots.map((h) => h.phrase).slice(0, 8);

  const patterns =
    (raw.patterns ?? [])
      .map((p) => bi(p, "", ""))
      .filter((p) => p.en && p.zh)
      .slice(0, 6) || [];
  const patternsFinal =
    patterns.length > 0
      ? patterns
      : hotspots.slice(0, 3).map((h) => h.example);

  const speakPrompt: LessonContent["speakPrompt"] = {
    en:
      raw.speakPrompt?.en?.trim() ||
      "Describe one thing in this photo using a word you just learned.",
    zh:
      raw.speakPrompt?.zh?.trim() ||
      "用刚学的一个词，描述照片里的一样东西。",
    tips:
      raw.speakPrompt?.tips?.filter(Boolean).slice(0, 4) ||
      hotspots.slice(0, 3).map((h) => h.word),
  };

  return {
    title,
    scene,
    vocabulary: vocab,
    phrases: phrasesFinal,
    patterns: patternsFinal,
    speakPrompt,
    hotspots,
  };
}

export const DEFAULT_OPENROUTER_VISION_MODEL =
  "deepseek/deepseek-v4.1-flash-1017";
