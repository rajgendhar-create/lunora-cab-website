# Lunora Cab — Ask Lunora (Gemini AI + Gemini TTS) Setup

This folder holds the secure Cloudflare Worker proxy (`worker.js`) so your **`GEMINI_API_KEY`** is **never** exposed in `lunoracab.com` or GitHub.

- **Chat model:** `gemini-helium` (`POST /v1/interactions`)
- **Voice (TTS) model:** `gemini-3.8-flash-lite-tts` (`POST /v1beta/interactions`, voice `Kore`)
- **Security:** CORS restricted to `https://lunoracab.com` (and `www` / local preview `127.0.0.1:8790`), max 500 chars chat / 320 chars TTS, zero API key in client code.

## 4-Step Setup (Free Cloudflare Dashboard — No Terminal Needed)

1. **Create a Gemini API Key:** Go to <https://aistudio.google.com/apikey>, create a key, and copy it. *(Do NOT paste the key into chat or GitHub.)*
2. **Create a Cloudflare Worker:** Log in to <https://dash.cloudflare.com/> → **Workers & Pages** → **Create** → **Create Worker** → name it `lunora-ai` → **Deploy**.
3. **Paste `worker.js`:** Click **Edit code**, replace all code with the contents of `cloudflare-worker/worker.js`, and click **Deploy**.
4. **Add the Secret Key:** In your Worker → **Settings** → **Variables and Secrets** → **Add**:
   - Type: **Secret**
   - Name: `GEMINI_API_KEY`
   - Value: *(paste your Gemini API key)*
   - Click **Deploy**.
5. **Send your Worker URL:** Copy your `https://lunora-ai.<your-subdomain>.workers.dev` URL and share it in chat. We will paste it into `data/site.json` (`brand.geminiWorkerUrl`), rebuild, and push `lunoracab.com` live!

## Optional Variables
- `TTS_VOICE` — default `Kore` (warm, clear prebuilt voice). You can try other preset voices from the Gemini Voices library.
- `CHAT_MODEL` — default `gemini-helium`.
- `TTS_MODEL` — default `gemini-3.8-flash-lite-tts`.
- `ALLOWED_ORIGINS` — comma-separated allowed website origins.

## Quick Health Check
Open `https://YOUR-WORKER-URL/health` in a browser. You should see:
`{"ok":true,"configured":true,"chatModel":"gemini-helium","ttsModel":"gemini-3.8-flash-lite-tts","ttsVoice":"Kore"}`
