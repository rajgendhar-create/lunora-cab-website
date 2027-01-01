# Lunora Cab — Ask Lunora (Gemini AI + Gemini TTS) Setup

This folder holds the secure Cloudflare Worker proxy (`worker.js`) so your **`GEMINI_API_KEY`** is **never** exposed in `lunoracab.com` or GitHub.

- **Chat model:** `gemini-helium` (`POST /v1/interactions`)
- **Voice (TTS) model:** `gemini-3.8-flash-lite-tts` (`POST /v1beta/interactions`, voice `Kore`)
- **Security:** CORS restricted to `https://lunoracab.com` (and `www` / local preview `127.0.0.1:8790`), max 500 chars chat / 320 chars TTS, zero API key in client code.

## Option 1: GitHub Direct Deploy (Easiest — Already Configured!)
`wrangler.toml` is already added at both repo root and `cloudflare-worker/`.

1. In Cloudflare → **Workers & Pages** → **Create** → **Import a repository / Connect GitHub**.
2. Select **`rajgendhar-create/lunora-cab-website`** (branch `main`).
3. Leave Build command blank, Deploy command `npx wrangler deploy` (works with or without setting Root directory to `cloudflare-worker`), and click **Save and Deploy**.
4. After deploy, open **Settings → Variables and Secrets → Add**:
   - Type: **Secret**
   - Name: `GEMINI_API_KEY`
   - Value: *(paste a **NEW** key from https://aistudio.google.com/apikey — never paste it in chat)*
   - Click **Deploy**.
5. Share only your `https://lunora-ai.<your-subdomain>.workers.dev` URL!

## Option 2: Copy-Paste in Cloudflare Dashboard
1. Create a Worker named `lunora-ai` in <https://dash.cloudflare.com/>.
2. Click **Edit code**, paste `cloudflare-worker/worker.js`, click **Deploy**.
3. Add the **Secret** `GEMINI_API_KEY` under **Settings → Variables and Secrets**, then click **Deploy**.

## Quick Health Check
Open `https://YOUR-WORKER-URL/health` in a browser. You should see:
`{"ok":true,"configured":true,"chatModel":"gemini-helium","ttsModel":"gemini-3.8-flash-lite-tts","ttsVoice":"Kore"}`
