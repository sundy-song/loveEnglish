"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { analyzePhoto } from "@/lib/analyze-photo";
import { compressImageDataUrl } from "@/lib/compress-image";
import {
  buildStudyFieldsFromHotspots,
  offsetLabel,
} from "@/lib/lessons";
import { saveLesson } from "@/lib/storage";
import type {
  AnalyzePhotoFailure,
  AnalyzePhotoResult,
  Bilingual,
  Hotspot,
  LessonContent,
} from "@/types/lesson";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type AnalyzePhase = "idle" | "early" | "waiting" | "slow";

const ANALYZE_PHASE_COPY: Record<
  Exclude<AnalyzePhase, "idle">,
  { zh: string; en: string }
> = {
  early: {
    zh: "正在看图写课…请稍候。",
    en: "Reading the photo and writing your lesson…",
  },
  waiting: {
    zh: "还在识别中，请再等一会儿…",
    en: "Still recognizing — almost there…",
  },
  slow: {
    zh: "比平时慢。可继续等待，或取消后手动标注。",
    en: "Taking longer than usual. Keep waiting, or cancel and label by hand.",
  },
};

type DraftHotspot = {
  id: string;
  target: { x: number; y: number };
  label: { x: number; y: number };
  word: string;
  chinese: string;
  ipa: string;
  phraseEn: string;
  phraseZh: string;
  exampleEn: string;
  exampleZh: string;
  confidence: Hotspot["confidence"];
  noteEn?: string;
  noteZh?: string;
};

type StatusBanner = {
  kind: "info" | "warn" | "ok" | "work";
  zh: string;
  en: string;
  code?: AnalyzePhotoFailure["code"];
  action?: "retry" | "manual" | "none";
};

function emptyDraft(
  target: { x: number; y: number },
  index: number,
): DraftHotspot {
  return {
    id: `label-${Date.now()}-${index}`,
    target,
    label: offsetLabel(target),
    word: "",
    chinese: "",
    ipa: "",
    phraseEn: "",
    phraseZh: "",
    exampleEn: "",
    exampleZh: "",
    confidence: "medium",
  };
}

function hotspotToDraft(h: Hotspot): DraftHotspot {
  return {
    id: h.id,
    target: h.target,
    label: h.label,
    word: h.word,
    chinese: h.chinese,
    ipa: h.ipa,
    phraseEn: h.phrase.en,
    phraseZh: h.phrase.zh,
    exampleEn: h.example.en,
    exampleZh: h.example.zh,
    confidence: h.confidence,
    noteEn: h.note?.en,
    noteZh: h.note?.zh,
  };
}

export function CreateLesson() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [titleEn, setTitleEn] = useState("My photo");
  const [titleZh, setTitleZh] = useState("我的照片");
  const [sceneEn, setSceneEn] = useState("");
  const [sceneZh, setSceneZh] = useState("");
  const [studyExtras, setStudyExtras] = useState<{
    vocabulary: Bilingual[];
    phrases: Bilingual[];
    patterns: Bilingual[];
    speakPrompt: LessonContent["speakPrompt"];
    studyTip: Bilingual;
  } | null>(null);
  const [drafts, setDrafts] = useState<DraftHotspot[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [banner, setBanner] = useState<StatusBanner | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzePhase, setAnalyzePhase] = useState<AnalyzePhase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const analyzeAbortRef = useRef<AbortController | null>(null);

  const active = drafts.find((d) => d.id === activeId) ?? null;
  const onFileRef = useRef<(file: File | undefined) => void>(() => {});

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/analyze/status")
      .then((r) => r.json())
      .then(
        (data: {
          configured?: boolean;
          message?: { zh?: string; en?: string };
        }) => {
          if (cancelled) return;
          setBanner({
            kind: data.configured ? "ok" : "warn",
            zh:
              data.message?.zh ||
              (data.configured
                ? "识图已就绪。"
                : "未配置识图密钥。可手动标注，不会假装识别。"),
            en:
              data.message?.en ||
              (data.configured
                ? "Vision is ready."
                : "Vision key missing. Manual labels only — no fake recognition."),
            action: data.configured ? "none" : "manual",
            code: data.configured ? undefined : "missing_key",
          });
        },
      )
      .catch(() => {
        if (!cancelled) {
          setBanner({
            kind: "warn",
            zh: "无法确认识图状态。上传后仍可手动标注。",
            en: "Could not check vision status. You can still label manually.",
            action: "manual",
          });
        }
      });
    return () => {
      cancelled = true;
      analyzeAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!analyzing) {
      setAnalyzePhase("idle");
      return;
    }
    setAnalyzePhase("early");
    const t1 = window.setTimeout(() => setAnalyzePhase("waiting"), 8_000);
    const t2 = window.setTimeout(() => setAnalyzePhase("slow"), 20_000);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [analyzing]);

  useEffect(() => {
    if (!analyzing || analyzePhase === "idle") return;
    const copy = ANALYZE_PHASE_COPY[analyzePhase];
    setBanner({
      kind: "work",
      zh: copy.zh,
      en: copy.en,
      action: analyzePhase === "slow" ? "manual" : "none",
    });
  }, [analyzing, analyzePhase]);

  function cancelAnalyze() {
    analyzeAbortRef.current?.abort("user");
  }

  async function runAnalyze(dataUrl: string) {
    analyzeAbortRef.current?.abort();
    const controller = new AbortController();
    analyzeAbortRef.current = controller;

    setAnalyzing(true);
    setBanner({
      kind: "work",
      zh: ANALYZE_PHASE_COPY.early.zh,
      en: ANALYZE_PHASE_COPY.early.en,
      action: "none",
    });
    setError(null);

    try {
      const compressed = await compressImageDataUrl(dataUrl);
      if (controller.signal.aborted) return;

      const result: AnalyzePhotoResult = await analyzePhoto(compressed, {
        signal: controller.signal,
      });

      if (!result.ok) {
        setBanner({
          kind: "warn",
          zh: result.message.zh,
          en: result.message.en,
          code: result.code,
          action:
            result.code === "missing_key" ||
            result.code === "unauthorized" ||
            result.code === "aborted"
              ? "manual"
              : "retry",
        });
        // Keep any manual drafts; clear only vision extras.
        setStudyExtras(null);
        return;
      }

      setTitleEn(result.title.en);
      setTitleZh(result.title.zh);
      setSceneEn(result.scene.en);
      setSceneZh(result.scene.zh);
      setStudyExtras({
        vocabulary: result.vocabulary,
        phrases: result.phrases,
        patterns: result.patterns,
        speakPrompt: result.speakPrompt,
        studyTip: result.studyTip,
      });
      const nextDrafts = result.hotspots.map(hotspotToDraft);
      setDrafts(nextDrafts);
      setActiveId(nextDrafts[0]?.id ?? null);
      setBanner({
        kind: "ok",
        zh: `识别完成（${result.hotspots.length} 个标注）。可编辑或删除后打开课程。`,
        en: `Recognition done (${result.hotspots.length} labels). Edit or remove, then open the lesson.`,
        action: "none",
      });
    } finally {
      if (analyzeAbortRef.current === controller) {
        analyzeAbortRef.current = null;
      }
      setAnalyzing(false);
    }
  }

  async function onFile(file: File | undefined) {
    if (!file) {
      setError("请选择图片文件 · Please choose an image file.");
      return;
    }
    const looksLikeImage =
      file.type.startsWith("image/") ||
      /\.(jpe?g|png|gif|webp|heic|bmp)$/i.test(file.name);
    if (!looksLikeImage) {
      setError("请选择图片文件 · Please choose an image file.");
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = async () => {
      const raw = String(reader.result);
      const dataUrl = await compressImageDataUrl(raw);
      setImageSrc(dataUrl);
      setDrafts([]);
      setActiveId(null);
      setStudyExtras(null);
      await runAnalyze(dataUrl);
    };
    reader.onerror = () => {
      setError("读图失败 · Could not read that image.");
    };
    reader.readAsDataURL(file);
  }

  useEffect(() => {
    onFileRef.current = onFile;
  });

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    const handle = () => {
      const file = el.files?.[0];
      if (file) onFileRef.current(file);
    };
    el.addEventListener("change", handle);
    el.addEventListener("input", handle);
    return () => {
      el.removeEventListener("change", handle);
      el.removeEventListener("input", handle);
    };
  }, []);

  useEffect(() => {
    const onCustom = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (typeof detail === "string" && detail.startsWith("data:image")) {
        setImageSrc(detail);
        setDrafts([]);
        setActiveId(null);
        void runAnalyze(detail);
      }
    };
    window.addEventListener("loveenglish:load-image", onCustom);
    return () => window.removeEventListener("loveenglish:load-image", onCustom);
  }, []);

  function placeOnPhoto(e: React.MouseEvent<HTMLDivElement>) {
    if (!imageSrc || analyzing) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;
    const draft = emptyDraft({ x, y }, drafts.length + 1);
    setDrafts((prev) => [...prev, draft]);
    setActiveId(draft.id);
  }

  function updateActive(patch: Partial<DraftHotspot>) {
    if (!activeId) return;
    setDrafts((prev) =>
      prev.map((d) => (d.id === activeId ? { ...d, ...patch } : d)),
    );
  }

  function removeActive() {
    if (!activeId) return;
    setDrafts((prev) => prev.filter((d) => d.id !== activeId));
    setActiveId(null);
  }

  function handleSave() {
    if (!imageSrc) {
      setError("先上传一张照片 · Upload a photo first.");
      return;
    }
    const valid = drafts.filter((d) => d.word.trim() && d.chinese.trim());
    if (valid.length === 0) {
      setError("至少保存一个英文+中文标注 · Need at least one EN + CN label.");
      return;
    }

    const hotspots: Hotspot[] = valid.map((d) => ({
      id: d.id,
      target: d.target,
      label: d.label,
      word: d.word.trim(),
      ipa: d.ipa.trim() || `(say: ${d.word.trim()})`,
      chinese: d.chinese.trim(),
      shortLabel: {
        en: d.word.trim().split(/\s+/)[0] ?? d.word.trim(),
        zh: d.chinese.trim(),
      },
      phrase: {
        en: d.phraseEn.trim() || d.word.trim(),
        zh: d.phraseZh.trim() || d.chinese.trim(),
      },
      example: {
        en:
          d.exampleEn.trim() ||
          `In this photo I can see ${d.word.trim()}.`,
        zh:
          d.exampleZh.trim() ||
          `这张照片里有${d.chinese.trim()}。`,
      },
      confidence: d.confidence,
      note:
        d.noteEn || d.noteZh
          ? { en: d.noteEn || "", zh: d.noteZh || "" }
          : undefined,
    }));

    const title = {
      en: titleEn.trim() || "My photo",
      zh: titleZh.trim() || "我的照片",
    };
    const fallbackStudy = buildStudyFieldsFromHotspots(hotspots, title);
    const lesson: LessonContent = {
      id: `user-${Date.now()}`,
      brand: "loveEnglish",
      title,
      subtitle: {
        en: "Tap anything in the photo to learn it.",
        zh: "点照片里的东西，学地道表达。",
      },
      image: {
        src: imageSrc,
        alt: {
          en: title.en,
          zh: title.zh,
        },
        aspectRatio: "4 / 5",
      },
      hotspots,
      scene: {
        en: sceneEn.trim() || fallbackStudy.scene.en,
        zh: sceneZh.trim() || fallbackStudy.scene.zh,
      },
      vocabulary: studyExtras?.vocabulary?.length
        ? studyExtras.vocabulary
        : fallbackStudy.vocabulary,
      phrases: studyExtras?.phrases?.length
        ? studyExtras.phrases
        : fallbackStudy.phrases,
      patterns: studyExtras?.patterns?.length
        ? studyExtras.patterns
        : fallbackStudy.patterns,
      speakPrompt: studyExtras?.speakPrompt || fallbackStudy.speakPrompt,
      studyTip: studyExtras?.studyTip || fallbackStudy.studyTip,
      builtIn: false,
      createdAt: new Date().toISOString(),
    };

    startTransition(() => {
      saveLesson(lesson);
      router.push(`/lesson/${lesson.id}`);
    });
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
      <div className="mb-6 max-w-2xl">
        <p className="text-[11px] uppercase tracking-[0.22em] text-[var(--muted)]">
          Create · 创建课
        </p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl text-[var(--ink)]">
          Label your photo
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          上传生活照；有密钥时自动识图写课，没有密钥就手动标注——绝不假装识别。
          Upload a life photo. With a key we analyze it; without one, label by
          hand — never fake recognition.
        </p>
      </div>

      {banner ? (
        <div
          role="status"
          className={cn(
            "mb-6 rounded-2xl border px-4 py-3 text-sm leading-relaxed",
            banner.kind === "warn" &&
              "border-[var(--accent)]/30 bg-[var(--accent-soft)] text-[var(--ink)]",
            banner.kind === "ok" &&
              "border-[var(--sage)]/30 bg-[var(--sage-soft)] text-[var(--ink)]",
            banner.kind === "work" &&
              "border-[var(--line)] bg-[var(--paper)] text-[var(--ink)]",
            banner.kind === "info" &&
              "border-[var(--line)] bg-[var(--mist)] text-[var(--ink)]",
          )}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{banner.zh}</p>
              <p className="mt-1 text-[var(--muted)]">{banner.en}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {analyzing ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={cancelAnalyze}
                >
                  <X className="h-3.5 w-3.5" />
                  取消识图 · Cancel
                </Button>
              ) : null}
              {!analyzing && banner.action === "retry" && imageSrc ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void runAnalyze(imageSrc)}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  再识一次 · Retry
                </Button>
              ) : null}
              {!analyzing && banner.action === "manual" ? (
                <p className="text-xs text-[var(--muted)] sm:pt-1.5">
                  点照片放标注 · Tap photo to label
                </p>
              ) : null}
            </div>
          </div>
        </div>
      ) : (
        <div
          role="status"
          className="mb-6 rounded-2xl border border-dashed border-[var(--line)] bg-[var(--mist)]/50 px-4 py-3 text-sm text-[var(--muted)]"
        >
          正在检查识图状态… · Checking vision status…
        </div>
      )}

      {!imageSrc ? (
        <label
          htmlFor="loveenglish-photo-upload"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void onFile(e.dataTransfer.files?.[0]);
          }}
          className="flex w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-[1.5rem] border border-dashed border-[var(--line-strong)] bg-[var(--paper)]/70 px-6 py-16 text-center transition-colors hover:bg-[var(--mist)] sm:py-20"
        >
          <Upload className="h-8 w-8 text-[var(--accent)]" />
          <p className="font-[family-name:var(--font-display)] text-2xl text-[var(--ink)]">
            Drop a photo here
          </p>
          <p className="text-sm text-[var(--muted)]">
            或点击选择 · or click to choose
          </p>
          <p className="mt-2 max-w-sm text-xs leading-relaxed text-[var(--muted)]">
            空状态：还没有照片。上传后有密钥会自动识图；没有密钥就手动点图标注。
            Empty: no photo yet. With a key we recognize it; without one, label by
            hand.
          </p>
        </label>
      ) : null}

      {!imageSrc ? (
        <p className="mt-4 text-center text-xs text-[var(--muted)]">
          想先体验？打开{" "}
          <Link
            href="/lesson/breakfast-bowl-demo"
            className="underline underline-offset-2 hover:text-[var(--ink)]"
          >
            早餐课 · breakfast lesson
          </Link>
        </p>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(280px,0.9fr)]">
          <div className="space-y-3">
            <div
              role="button"
              tabIndex={0}
              onClick={placeOnPhoto}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.currentTarget.click();
              }}
              className="relative aspect-[4/5] w-full cursor-crosshair overflow-hidden rounded-[1.4rem] bg-[var(--ink)] shadow-[0_24px_60px_rgba(20,28,22,0.25)]"
            >
              <Image
                src={imageSrc}
                alt="Upload preview"
                fill
                unoptimized
                className="object-cover"
                sizes="(max-width: 1024px) 100vw, 55vw"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
              {drafts.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveId(d.id);
                  }}
                  className={cn(
                    "absolute z-10 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white",
                    activeId === d.id ? "bg-[var(--accent)]" : "bg-white/90",
                  )}
                  style={{ left: `${d.target.x}%`, top: `${d.target.y}%` }}
                  aria-label={d.word || "label"}
                />
              ))}
              {analyzing ? (
                <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/45 px-6 text-center text-white backdrop-blur-[2px]">
                  <Loader2 className="h-8 w-8 animate-spin" />
                  <p className="font-[family-name:var(--font-display)] text-2xl">
                    {analyzePhase === "slow"
                      ? "还在识别…"
                      : analyzePhase === "waiting"
                        ? "继续看图中"
                        : "正在看图写课"}
                  </p>
                  <p className="max-w-xs text-sm text-white/80">
                    {analyzePhase === "slow"
                      ? "Taking longer than usual — wait or cancel"
                      : analyzePhase === "waiting"
                        ? "Still reading the photo…"
                        : "Reading the photo · writing your lesson"}
                  </p>
                  {analyzePhase === "slow" ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="pointer-events-auto border-white/40 bg-white/10 text-white hover:bg-white/20"
                      onClick={(e) => {
                        e.stopPropagation();
                        cancelAnalyze();
                      }}
                    >
                      <X className="h-3.5 w-3.5" />
                      取消 · Cancel
                    </Button>
                  ) : null}
                </div>
              ) : drafts.length === 0 ? (
                <p className="pointer-events-none absolute bottom-3 left-3 right-3 rounded-xl bg-black/50 px-3 py-2 text-[11px] leading-relaxed text-white backdrop-blur-sm sm:right-auto sm:max-w-xs">
                  还没有标注。点照片放点，再填英文和中文。
                  <br />
                  No labels yet — tap the photo, then fill EN + CN.
                </p>
              ) : (
                <p className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/45 px-3 py-1 text-[11px] text-white backdrop-blur-sm">
                  点照片放标注 · Tap to place a label
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <label
                htmlFor="loveenglish-photo-upload"
                className="inline-flex h-8 cursor-pointer items-center rounded-md border border-[var(--line)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--mist)]"
              >
                换一张 · Change photo
              </label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={analyzing || !imageSrc}
                onClick={() => {
                  if (imageSrc) void runAnalyze(imageSrc);
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                再识一次 · Retry
              </Button>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label="Title EN"
                value={titleEn}
                onChange={setTitleEn}
                placeholder="My photo"
              />
              <Field
                label="标题 中文"
                value={titleZh}
                onChange={setTitleZh}
                placeholder="我的照片"
              />
            </div>
            <Field
              label="Scene EN"
              value={sceneEn}
              onChange={setSceneEn}
              placeholder="Short scene description"
            />
            <Field
              label="场景 中文"
              value={sceneZh}
              onChange={setSceneZh}
              placeholder="简短场景描述"
            />

            {active ? (
              <div className="space-y-3 border-t border-[var(--line)] pt-4">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[var(--muted)]">
                    Edit label · 编辑标注
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={removeActive}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </Button>
                </div>
                <Field
                  label="English word *"
                  value={active.word}
                  onChange={(v) => updateActive({ word: v })}
                  placeholder="fig"
                />
                <Field
                  label="中文 *"
                  value={active.chinese}
                  onChange={(v) => updateActive({ chinese: v })}
                  placeholder="无花果"
                />
                <Field
                  label="IPA / pronunciation (optional)"
                  value={active.ipa}
                  onChange={(v) => updateActive({ ipa: v })}
                  placeholder="/fɪɡ/"
                />
                <Field
                  label="Natural phrase EN"
                  value={active.phraseEn}
                  onChange={(v) => updateActive({ phraseEn: v })}
                  placeholder="fresh figs"
                />
                <Field
                  label="自然短语 中文"
                  value={active.phraseZh}
                  onChange={(v) => updateActive({ phraseZh: v })}
                  placeholder="新鲜无花果"
                />
                <Field
                  label="Example EN"
                  value={active.exampleEn}
                  onChange={(v) => updateActive({ exampleEn: v })}
                  placeholder="I tucked a few fresh figs on the left."
                />
                <Field
                  label="例句 中文"
                  value={active.exampleZh}
                  onChange={(v) => updateActive({ exampleZh: v })}
                  placeholder="左边放了几片新鲜无花果。"
                />
              </div>
            ) : (
              <div className="space-y-2 border-t border-dashed border-[var(--line)] pt-4">
                <p className="font-[family-name:var(--font-display)] text-lg text-[var(--ink)]">
                  {drafts.length === 0 ? "No labels yet" : "Select a label"}
                </p>
                <p className="text-sm text-[var(--muted)]">
                  {drafts.length === 0
                    ? "点照片添加第一个标注，再在这里填英文和中文。Tap the photo to add the first label, then fill EN + CN here."
                    : "点照片上的圆点来编辑；也可以继续加点。Tap a dot on the photo to edit, or add another."}
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-2 border-t border-[var(--line)] pt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={analyzing}
                onClick={() => {
                  const draft = emptyDraft({ x: 50, y: 50 }, drafts.length + 1);
                  setDrafts((prev) => [...prev, draft]);
                  setActiveId(draft.id);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Add center label
              </Button>
              <Button
                type="button"
                size="lg"
                className="ml-auto"
                disabled={pending || analyzing}
                onClick={handleSave}
              >
                <Save className="h-4 w-4" />
                保存并打开 · Save & open
              </Button>
            </div>
            {error ? (
              <p className="text-sm text-[var(--accent)]" role="alert">
                {error}
              </p>
            ) : null}
            <p className="text-xs text-[var(--muted)]">
              {drafts.filter((d) => d.word && d.chinese).length} /{" "}
              {drafts.length} labels ready · 个标注可保存
            </p>
          </div>
        </div>
      )}

      <input
        id="loveenglish-photo-upload"
        ref={inputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          void onFile(file);
          e.target.value = "";
        }}
      />
    </main>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-xs text-[var(--muted)]">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-md border border-[var(--line)] bg-white/70 px-3 text-[var(--ink)] outline-none ring-[var(--accent)] focus:ring-2"
      />
    </label>
  );
}
