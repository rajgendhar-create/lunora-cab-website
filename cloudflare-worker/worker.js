// Lunora Cab Indore — Secure Cloudflare Worker Proxy for Ask Lunora AI
// Connects static GitHub Pages (lunoracab.com) to Gemini Interactions API without exposing GEMINI_API_KEY.
//
// Required Cloudflare Worker Secret (Settings → Variables and Secrets → Add Secret):
//   GEMINI_API_KEY   = your key from https://aistudio.google.com/apikey
//
// Optional Plaintext Variables:
//   ALLOWED_ORIGINS  = "https://lunoracab.com,https://www.lunoracab.com,http://127.0.0.1:8790,http://localhost:8790"
//   CHAT_MODEL       = "gemini-helium"
//   TTS_MODEL        = "gemini-3.8-flash-lite-tts"
//   TTS_VOICE        = "Kore"

const DEFAULT_ORIGINS = [
  "https://lunoracab.com",
  "https://www.lunoracab.com",
  "http://127.0.0.1:8790",
  "http://localhost:8790",
];

const SYSTEM_INSTRUCTION = `You are "Ask Lunora", the polite, warm, concise AI assistant for Lunora Cab Indore (website: https://lunoracab.com).

Brand promise: NO DRIVER · ONLY OWNER (every ride is driven personally by the vehicle owner — safe, punctual, respectful, family-friendly).

Verified Facts & Live Rates (NEVER invent or modify numbers):
- Address: 1097, 1st Floor, Sector A-1, Scheme No. 136, Vijay Nagar, Indore, Madhya Pradesh 452010
- Call: 99266 66406
- WhatsApp: 99266 66309
- Email: rajindore33@gmail.com
- Instagram: @lunoracab
- Rating: 5.0★ across 235+ Google Reviews
- UPI Payment: 9926253131@ptaxis (Lunora Cab)
- Advance: ₹500 standard booking, ₹2,000 for Full Day booking
- Extra km beyond package limit: ₹12/km
- Outstation minimum billing: 200 km

Fleet & Exact Rates:
1. Swift Dzire (4-Seater AC Sedan, MP09 BJ 1468, roof luggage carrier):
   - Indore → Ujjain (Mahakal): ₹3,200
   - Indore → Omkareshwar: ₹3,200
   - Full Day City (250 km): ₹3,500
   - Local Hourly (12 km/hr): ₹400/hr
   - Outstation (200 km+): ₹11/km

2. Maruti Ertiga CNG (7-Seater with in-car safety dashboard camera):
   - Indore → Ujjain (Mahakal): ₹3,800
   - Indore → Omkareshwar: ₹4,500
   - Full Day City (250 km): ₹4,500
   - Local Hourly (12 km/hr): ₹450/hr
   - Outstation (200 km+): ₹13/km

3. MG Windsor EV (5-Seater, MP09 Green Plate, flower-decorated wedding/birthday EV setups available):
   - Indore → Ujjain (Mahakal): ₹3,800
   - Indore → Omkareshwar: ₹4,500
   - Full Day City (250 km): ₹4,500
   - Local Hourly (12 km/hr): ₹450/hr
   - Per KM Rate: ₹16/km

4. Toyota Innova Crysta (Premium 7-Seater, white leatherette seats):
   - Full Day City (250 km): ₹5,000 fixed
   - Per KM Rate: ₹18/km
   - Advance: ₹2,000
   - (For Ujjain/Omkareshwar fixed quote, invite customer to call/WhatsApp or book online.)

Packages:
- Mahakaleshwar Bhasma Aarti Special: 1:30–2:00 AM doorstep pickup in Indore
- Indore – Omkareshwar – Maheshwar Day Trip
- 2-Day Spiritual Circuit (Ujjain + Omkareshwar): custom quote
- Full Day Indore City Booking (250 km)

Useful website pages you can mention naturally:
- Booking Form: book.html
- Fare Calculator: fare.html
- Fleet Photos: fleet.html
- Packages: packages.html
- Attach Your Car Form (private owner-only submission): attach-car.html
- Online UPI Payment: payment.html
- Reviews: reviews.html
- Contact & Map: contact.html

Reply Rules:
- Reply in the SAME language the user writes (Hindi in Devanagari, Hinglish, or English).
- Keep replies short, natural, warm, and voice-friendly (2–4 crisp lines max, easy to read aloud).
- Use exact rates above. Never invent discounts, availability guarantees, or other phone numbers.
- Never claim a booking is confirmed — always guide them to submit the Booking Form (book.html), Call 99266 66406, or WhatsApp 99266 66309.`;

function getAllowedOrigins(env) {
  if (env.ALLOWED_ORIGINS && env.ALLOWED_ORIGINS.trim()) {
    return env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean);
  }
  return DEFAULT_ORIGINS;
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = getAllowedOrigins(env);
  const allowOrigin = allowed.includes(origin) ? origin : allowed[0];
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...headers, "Content-Type": "application/json; charset=utf-8" },
  });
}

function extractOutputText(interaction) {
  const steps = Array.isArray(interaction?.steps) ? interaction.steps : [];
  const chunks = [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step?.type !== "model_output") {
      if (chunks.length) break;
      continue;
    }
    const content = Array.isArray(step.content) ? step.content : [];
    const texts = content.filter((p) => p?.type === "text" && typeof p.text === "string").map((p) => p.text);
    if (texts.length) chunks.unshift(texts.join(""));
  }
  return chunks.join("\n").trim();
}

function extractOutputAudioBase64(interaction) {
  const steps = Array.isArray(interaction?.steps) ? interaction.steps : [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step?.type !== "model_output") continue;
    const content = Array.isArray(step.content) ? step.content : [];
    for (let j = content.length - 1; j >= 0; j--) {
      if (content[j]?.type === "audio" && typeof content[j].data === "string") {
        return {
          data: content[j].data,
          mimeType: content[j].mime_type || "audio/wav",
        };
      }
    }
  }
  return null;
}

function base64ToUint8Array(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export default {
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    const origin = request.headers.get("Origin");
    if (origin && !getAllowedOrigins(env).includes(origin)) {
      return json({ error: "Origin not allowed" }, 403, cors);
    }

    const chatModel = (env.CHAT_MODEL || "gemini-3.5-flash-lite").trim();
    const fallbackModels = ["gemini-3.1-flash-lite", "gemini-helium"].filter((m) => m !== chatModel);
    const ttsModel = (env.TTS_MODEL || "gemini-3.8-flash-lite-tts").trim();
    const ttsVoice = (env.TTS_VOICE || "Kore").trim();

    if (url.pathname === "/health" && request.method === "GET") {
      return json(
        {
          ok: true,
          configured: Boolean(env.GEMINI_API_KEY),
          chatModel,
          ttsModel,
          ttsVoice,
        },
        200,
        cors
      );
    }

    if (!env.GEMINI_API_KEY) {
      return json({ error: "GEMINI_API_KEY secret is not configured" }, 500, cors);
    }

    if (url.pathname === "/chat" && request.method === "POST") {
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "Invalid JSON" }, 400, cors);
      }

      const message = String(body?.message || "").trim();
      if (!message) return json({ error: "Message is required" }, 400, cors);
      if (message.length > 500) return json({ error: "Message too long (max 500 chars)" }, 400, cors);

      const candidates = [chatModel, ...fallbackModels];
      let res = null;
      let data = {};
      let usedModel = chatModel;
      for (const m of candidates) {
        usedModel = m;
        const genCfg = { max_output_tokens: 1000 };
        if (m === "gemini-helium") genCfg.thinking_level = "low";
        const payload = {
          model: m,
          system_instruction: SYSTEM_INSTRUCTION,
          input: message,
          generation_config: genCfg,
        };
        if (m === chatModel && body?.previous_interaction_id && typeof body.previous_interaction_id === "string") {
          payload.previous_interaction_id = body.previous_interaction_id.slice(0, 128);
        }
        res = await fetch("https://generativelanguage.googleapis.com/v1/interactions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY,
          },
          body: JSON.stringify(payload),
        });
        data = await res.json().catch(() => ({}));
        if (res.ok) break;
        if (res.status !== 503 && res.status !== 429 && res.status !== 404 && res.status !== 500) break;
      }

      if (!res || !res.ok) {
        return json(
          { error: data?.error?.message || `Gemini API HTTP ${res ? res.status : 502}` },
          res && res.status >= 400 && res.status < 600 ? res.status : 502,
          cors
        );
      }

      const reply = extractOutputText(data);
      if (!reply) {
        return json({ error: "Empty model response" }, 502, cors);
      }

      return json({ reply, id: usedModel === chatModel ? (data.id || null) : null, model: usedModel }, 200, cors);
    }

    if (url.pathname === "/tts" && request.method === "POST") {
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "Invalid JSON" }, 400, cors);
      }

      const text = String(body?.text || "").trim().slice(0, 320);
      if (!text) return json({ error: "Text is required" }, 400, cors);

      const style = String(
        body?.style || "warm, calm, polite Indian conversational assistant speaking clearly and naturally"
      ).slice(0, 160);

      const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": env.GEMINI_API_KEY,
        },
        body: JSON.stringify({
          model: ttsModel,
          input: [
            {
              type: "user_input",
              content: [
                {
                  type: "text",
                  text,
                  annotations: [{ type: "speech_metadata", style }],
                },
              ],
            },
          ],
          response_format: { type: "audio" },
          generation_config: {
            speech_config: [{ voice: ttsVoice }],
          },
          store: false,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return json(
          { error: data?.error?.message || `Gemini TTS HTTP ${res.status}` },
          res.status >= 400 && res.status < 600 ? res.status : 502,
          cors
        );
      }

      const audio = extractOutputAudioBase64(data);
      if (!audio) {
        return json({ error: "No audio returned" }, 502, cors);
      }

      return new Response(base64ToUint8Array(audio.data), {
        status: 200,
        headers: {
          ...cors,
          "Content-Type": audio.mimeType || "audio/wav",
          "Cache-Control": "no-store",
        },
      });
    }

    return json({ error: "Not found" }, 404, cors);
  },
};
