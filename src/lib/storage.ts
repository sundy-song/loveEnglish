import type { LessonContent } from "@/types/lesson";

const STORAGE_KEY = "loveenglish.lessons.v1";
export const LESSONS_CHANGED_EVENT = "loveenglish:lessons-changed";

let cachedList: LessonContent[] | null = null;

function canUseStorage() {
  return typeof window !== "undefined" && !!window.localStorage;
}

function emitChange() {
  cachedList = null;
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(LESSONS_CHANGED_EVENT));
}

export function listStoredLessons(): LessonContent[] {
  if (!canUseStorage()) return [];
  if (cachedList) return cachedList;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedList = [];
      return cachedList;
    }
    const parsed = JSON.parse(raw) as LessonContent[];
    cachedList = Array.isArray(parsed) ? parsed : [];
    return cachedList;
  } catch {
    cachedList = [];
    return cachedList;
  }
}

export function getStoredLesson(id: string): LessonContent | null {
  return listStoredLessons().find((l) => l.id === id) ?? null;
}

export function saveLesson(lesson: LessonContent): void {
  if (!canUseStorage()) return;
  const others = listStoredLessons().filter((l) => l.id !== lesson.id);
  const next = [
    {
      ...lesson,
      builtIn: false,
      createdAt: lesson.createdAt ?? new Date().toISOString(),
    },
    ...others,
  ];
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  emitChange();
}

export function deleteStoredLesson(id: string): void {
  if (!canUseStorage()) return;
  const next = listStoredLessons().filter((l) => l.id !== id);
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  emitChange();
}

export function subscribeLessons(onStoreChange: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => {
    cachedList = null;
    onStoreChange();
  };
  window.addEventListener(LESSONS_CHANGED_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(LESSONS_CHANGED_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}
