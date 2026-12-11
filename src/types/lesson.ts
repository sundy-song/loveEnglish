export type Bilingual = {
  en: string;
  zh: string;
};

export type Point = {
  x: number;
  y: number;
};

export type Hotspot = {
  id: string;
  target: Point;
  label: Point;
  word: string;
  ipa: string;
  chinese: string;
  shortLabel: Bilingual;
  phrase: Bilingual;
  example: Bilingual;
  confidence: "high" | "medium" | "low";
  note?: Bilingual;
};

export type LessonContent = {
  id: string;
  brand: string;
  title: Bilingual;
  subtitle: Bilingual;
  image: {
    src: string;
    alt: Bilingual;
    aspectRatio: string;
  };
  scene: Bilingual;
  hotspots: Hotspot[];
  vocabulary: Bilingual[];
  phrases: Bilingual[];
  patterns: Bilingual[];
  speakPrompt: Bilingual & { tips: string[] };
  studyTip: Bilingual;
  builtIn?: boolean;
  createdAt?: string;
};

export type AnalyzePhotoSuccess = {
  ok: true;
  mode: "vision";
  model: string;
  title: Bilingual;
  scene: Bilingual;
  vocabulary: Bilingual[];
  phrases: Bilingual[];
  patterns: Bilingual[];
  speakPrompt: LessonContent["speakPrompt"];
  hotspots: Hotspot[];
  studyTip: Bilingual;
};

export type AnalyzePhotoFailure = {
  ok: false;
  mode: "manual";
  code:
    | "missing_key"
    | "unauthorized"
    | "bad_request"
    | "upstream"
    | "parse"
    | "network"
    | "aborted"
    | "timeout";
  message: Bilingual;
};

export type AnalyzePhotoResult = AnalyzePhotoSuccess | AnalyzePhotoFailure;
