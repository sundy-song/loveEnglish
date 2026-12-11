import type { AnalyzePhotoResult } from "@/types/lesson";

type AnalyzePhotoFailureCode =
  | "missing_key"
  | "unauthorized"
  | "bad_request"
  | "upstream"
  | "parse"
  | "network"
  | "aborted"
  | "timeout";

export type AnalyzePhotoOptions = {
  signal?: AbortSignal;
  /** Client-side soft timeout in ms. Defaults to 45000. */
  timeoutMs?: number;
};

/**
 * Client seam: POST /api/analyze (OpenRouter on the server).
 * Never sends or reads API keys in the browser.
 */
export async function analyzePhoto(
  imageDataUrl: string,
  options: AnalyzePhotoOptions = {},
): Promise<AnalyzePhotoResult> {
  const timeoutMs = options.timeoutMs ?? 45_000;
  const controller = new AbortController();
  let timedOut = false;
  const onAbort = () => controller.abort();
  options.signal?.addEventListener("abort", onAbort);

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: imageDataUrl }),
      signal: controller.signal,
    });

    let data: unknown = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }

    if (data && typeof data === "object" && "ok" in data) {
      const typed = data as AnalyzePhotoResult;
      if (typed.ok === true) return typed;
      return {
        ok: false,
        mode: "manual",
        code: typed.code,
        message: typed.message,
      };
    }

    // Identity gate returns { error, reason } without our bilingual envelope.
    if (res.status === 401 || res.status === 403) {
      return {
        ok: false,
        mode: "manual",
        code: "unauthorized",
        message: {
          zh: "识图需要登录后的访问。早餐课与手动标注仍可用。",
          en: "Photo recognition needs a signed-in viewer. Breakfast and manual labels still work.",
        },
      };
    }

    if (res.status === 503) {
      return {
        ok: false,
        mode: "manual",
        code: "missing_key",
        message: {
          zh: "未配置识图密钥。早餐课仍可学；也可手动点图标注。",
          en: "Vision key is not configured. Breakfast still works; you can label manually.",
        },
      };
    }

    return {
      ok: false,
      mode: "manual",
      code: "upstream" as AnalyzePhotoFailureCode,
      message: {
        zh: "识图失败，请手动标注。",
        en: "Vision failed — please label manually.",
      },
    };
  } catch (err) {
    if (
      (err instanceof DOMException && err.name === "AbortError") ||
      controller.signal.aborted
    ) {
      return {
        ok: false,
        mode: "manual",
        code: timedOut ? "timeout" : "aborted",
        message: timedOut
          ? {
              zh: "识图超时。可点「再识一次」，或直接手动标注——不会假装识别。",
              en: "Recognition timed out. Retry, or label by hand — we never fake vision.",
            }
          : {
              zh: "已取消识图。点照片手动标注即可。",
              en: "Recognition cancelled. Tap the photo to label manually.",
            },
      };
    }

    return {
      ok: false,
      mode: "manual",
      code: "network",
      message: {
        zh: "网络异常，识图未完成。请稍后重试或手动标注。",
        en: "Network error during vision. Retry later or label manually.",
      },
    };
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", onAbort);
  }
}
