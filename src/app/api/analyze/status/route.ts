import { DEFAULT_OPENROUTER_VISION_MODEL } from "@/lib/vision-schema";

/** Key presence only — never returns the secret. */
export async function GET() {
  const configured = Boolean(process.env.OPENROUTER_API_KEY?.trim());
  return Response.json({
    configured,
    model: configured
      ? process.env.OPENROUTER_VISION_MODEL?.trim() ||
        DEFAULT_OPENROUTER_VISION_MODEL
      : null,
    message: configured
      ? {
          zh: "识图已就绪。上传照片后会自动分析。",
          en: "Vision is ready. Upload a photo to analyze.",
        }
      : {
          zh: "未配置识图密钥（OPENROUTER_API_KEY）。早餐课仍可学；上传后可手动点图标注，不会假装识别。发布后识图还需登录访问。",
          en: "Vision key is not configured (OPENROUTER_API_KEY). Breakfast still works; after upload you can label manually — we will not fake recognition. After publish, recognition also needs a signed-in viewer.",
        },
  });
}
