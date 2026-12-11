# loveEnglish

把生活照片变成可点的中英学习页。Turn a life photo into a clickable Chinese–English lesson.

v1 is **photo learning only** (Chinese ↔ English). No comics, video player, auth, or database.

**Live:** [https://loveenglish.sundysong.com](https://loveenglish.sundysong.com) (Cloudflare Workers via OpenNext)

## Run locally

```bash
npm install
npm run dev
```

Open [http://127.0.0.1:4317](http://127.0.0.1:4317) (dev binds port **4317**).

Preview the Workers runtime locally:

```bash
npm run preview
```

## Deploy (Cloudflare Workers)

```bash
npx wrangler login
npm run deploy
```

Custom domain `loveenglish.sundysong.com` is configured in `wrangler.jsonc`. Optional vision secret (never commit):

```bash
npx wrangler secret put OPENROUTER_API_KEY
```

## What’s included

| Path | What |
| --- | --- |
| `/` | Home — one-tap breakfast lesson + upload |
| `/lesson/breakfast-bowl-demo` | Built-in clickable breakfast lesson + study page |
| `/create` | Upload a photo, tap to place labels, type EN+CN, save |
| `/library` | Built-in + localStorage lessons (delete your own) |

Lesson content shape: `src/data/breakfast-bowl.json` and `src/types/lesson.ts`.

### Vision (optional)

Server route `POST /api/analyze` calls OpenRouter with `process.env.OPENROUTER_API_KEY` (Worker secret; never sent from the browser).  
Optional model override: `OPENROUTER_VISION_MODEL` (default `deepseek/deepseek-v4.1-flash-1017`).  
Without a key, upload stays manual — no fake recognition. Status: `GET /api/analyze/status`.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS · OpenNext Cloudflare (`@opennextjs/cloudflare`) · Cloudflare Workers · localStorage for user lessons · OpenRouter vision (optional)
