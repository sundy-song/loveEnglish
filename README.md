# loveEnglish

把生活照片变成可点的中英学习页。

Turn a life photo into a clickable Chinese–English lesson.

## Run locally

```bash
npm install
npm run dev
```

Dev server defaults to port `4317`.

Photo recognition needs `OPENROUTER_API_KEY` in the host environment (never commit it). Without a key, the built-in breakfast lesson and manual labeling still work — we never fake vision.
