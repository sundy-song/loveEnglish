import { requireIdentity } from "../../../../cursor/identity";
import {
  DEFAULT_OPENROUTER_VISION_MODEL,
  VISION_SYSTEM_PROMPT,
  parseVisionJson,
  visionRawToLessonParts,
} from "@/lib/vision-schema";
import type { Bilingual, Hotspot, LessonContent } from "@/types/lesson";

type AnalyzeSuccess = {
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

type AnalyzeFailure = {
  ok: false;
  code:
    | "missing_key"
    | "unauthorized"
    | "bad_request"
    | "upstream"
    | "parse";
  message: Bilingual;
};

function json(data: AnalyzeSuccess | AnalyzeFailure, status = 200) {
  return Response.json(data, { status });
}

export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") {
    return json(
      {
        ok: false,
        code: "bad_request",
        message: {
          zh: "跨站请求已拒绝。",
          en: "Cross-site request blocked.",
        },
      },
      403,
    );
  }

  const identity = await requireIdentity(request);
  if (identity instanceof Response) {
    return json(
      {
        ok: false,
        code: "unauthorized",
        message: {
          zh: "识图需要登录后的访问。早餐课与手动标注仍可用。",
          en: "Photo recognition needs a signed-in viewer. Breakfast and manual labels still work.",
        },
      },
      identity.status || 401,
    );
  }

  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    return json(
      {
        ok: false,
        code: "missing_key",
        message: {
          zh: "未配置识图密钥（OPENROUTER_API_KEY）。早餐课仍可学；也可手动点图标注。",
          en: "Vision key is not configured (OPENROUTER_API_KEY). The breakfast lesson still works; you can also label manually.",
        },
      },
      503,
    );
  }

  let body: { image?: unknown };
  try {
    body = (await request.json()) as { image?: unknown };
  } catch {
    return json(
      {
        ok: false,
        code: "bad_request",
        message: {
          zh: "请求无效。",
          en: "Invalid request body.",
        },
      },
      400,
    );
  }

  const image =
    typeof body.image === "string" ? body.image.trim() : "";
  if (!image.startsWith("data:image/")) {
    return json(
      {
        ok: false,
        code: "bad_request",
        message: {
          zh: "请上传有效的图片。",
          en: "Please send a valid image data URL.",
        },
      },
      400,
    );
  }

  // Keep payload modest for cost/latency.
  if (image.length > 6_500_000) {
    return json(
      {
        ok: false,
        code: "bad_request",
        message: {
          zh: "图片太大，请换一张稍小的照片。",
          en: "Image is too large — try a smaller photo.",
        },
      },
      400,
    );
  }

  const model =
    process.env.OPENROUTER_VISION_MODEL?.trim() ||
    DEFAULT_OPENROUTER_VISION_MODEL;

  let upstream: Response;
  try {
    upstream = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://loveenglish.app",
        "X-Title": "loveEnglish",
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: VISION_SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Create a magazine-style Chinese↔English photo lesson for this image. Return JSON only.",
              },
              {
                type: "image_url",
                image_url: { url: image },
              },
            ],
          },
        ],
      }),
    });
  } catch {
    return json(
      {
        ok: false,
        code: "upstream",
        message: {
          zh: "识图服务暂时连不上，请稍后重试，或先手动标注。",
          en: "Could not reach the vision service. Try again later, or label manually.",
        },
      },
      502,
    );
  }

  const upstreamText = await upstream.text();
  if (!upstream.ok) {
    return json(
      {
        ok: false,
        code: "upstream",
        message: {
          zh: "识图失败。早餐课仍可打开；也可手动点图标注。",
          en: "Vision request failed. The breakfast lesson still works; you can also label manually.",
        },
      },
      502,
    );
  }

  let content = "";
  try {
    const parsed = JSON.parse(upstreamText) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    content = parsed.choices?.[0]?.message?.content?.trim() || "";
  } catch {
    return json(
      {
        ok: false,
        code: "parse",
        message: {
          zh: "识图结果无法解析，请改用手动标注。",
          en: "Could not parse the vision response — use manual labels.",
        },
      },
      502,
    );
  }

  if (!content) {
    return json(
      {
        ok: false,
        code: "parse",
        message: {
          zh: "识图没有返回内容，请改用手动标注。",
          en: "Vision returned empty content — use manual labels.",
        },
      },
      502,
    );
  }

  try {
    const raw = parseVisionJson(content);
    const parts = visionRawToLessonParts(raw);
    if (parts.hotspots.length === 0 && parts.vocabulary.length === 0) {
      return json(
        {
          ok: false,
          code: "parse",
          message: {
            zh: "没识别出可靠内容。请手动点图标注，不要假装识别。",
            en: "Nothing reliable was recognized. Label manually — we will not invent objects.",
          },
        },
        422,
      );
    }

    return json({
      ok: true,
      mode: "vision",
      model,
      ...parts,
      studyTip: {
        en: "Learn the phrase in a real situation, not on its own.",
        zh: "别只背单词，要记住它在真实情境里怎么用。",
      },
    });
  } catch {
    return json(
      {
        ok: false,
        code: "parse",
        message: {
          zh: "识图结果格式不对，请改用手动标注。",
          en: "Vision JSON was invalid — use manual labels.",
        },
      },
      502,
    );
  }
}
