// Lunora Cab — Ask Lunora AI Widget
// - When data/site.json brand.geminiWorkerUrl is set: uses secure Cloudflare Worker proxy
//   (gemini-helium for smart bilingual chat + gemini-3.8-flash-lite-tts for natural Gemini voice).
// - When geminiWorkerUrl is empty or temporarily unreachable: falls back cleanly to verified
//   local single-source answers (window.LUNORA_DATA) + browser hi-IN speechSynthesis.
(() => {
  const toggleBtn = document.getElementById("aiChatToggle");
  const panel = document.getElementById("aiChatPanel");
  if (!toggleBtn || !panel) return;

  const D = window.LUNORA_DATA;
  const closeBtn = document.getElementById("aiChatClose");
  const msgs = document.getElementById("aiMessages");
  const form = document.getElementById("aiForm");
  const input = document.getElementById("aiInput");
  const R = D.rates;
  const P = D.policies;
  const WORKER_URL = (D.brand.geminiWorkerUrl || "").trim().replace(/\/+$/, "");

  let lastInteractionId = null;
  let activeAudio = null;
  let activeAudioUrl = null;
  let isSending = false;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatAiText(raw, places) {
    // Safe HTML formatter for Gemini plain-text / light markdown replies (XSS-safe).
    let s = escapeHtml(raw);
    s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    s = s.replace(
      /(https:\/\/(?:www\.google\.com\/maps[^\s<)"']*|www\.google\.com\/search\?[^\s<)"']+|maps\.google\.com\/[^\s<)"']+|maps\.app\.goo\.gl\/[^\s<)"']+))/gi,
      (u) => {
        const clean = u.replace(/[.,;:]+$/, "");
        const tail = u.slice(clean.length);
        return `<a href="${clean}" target="_blank" rel="noopener noreferrer">Open on Google Maps</a>${tail}`;
      }
    );
    s = s.replace(
      /\b(book|fare|fleet|packages|reviews|attach-car|payment|contact)\.html\b/g,
      (_, p) => `<a href="${p}.html">${p}.html</a>`
    );
    s = s.replace(
      /\b99266\s?66309\b/g,
      `<a href="https://wa.me/${D.brand.whatsappDigits}" target="_blank" rel="noopener noreferrer">99266 66309</a>`
    );
    s = s.replace(
      /\b99266\s?66406\b/g,
      `<a href="tel:${D.brand.callPhoneE164}">99266 66406</a>`
    );
    if (Array.isArray(places) && places.length) {
      const links = places
        .filter((p) => p && typeof p.url === "string" && /^https:\/\/(www\.)?(google\.com|maps\.google\.com|maps\.app\.goo\.gl)\//i.test(p.url))
        .map((p) => `<a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.name || "Google Maps")}</a>`);
      if (links.length) {
        s += `\n\n<small>Google Maps: ${links.join(" · ")}</small>`;
      }
    }
    return s;
  }

  function replyFor(rawText) {
    const q = rawText.toLowerCase();
    const waUrl = `https://wa.me/${D.brand.whatsappDigits}?text=${encodeURIComponent("Hi Lunora Cab, " + rawText)}`;
    const wa = `<a href="${waUrl}" target="_blank" rel="noopener noreferrer">WhatsApp ${D.brand.whatsappPhone}</a>`;
    const link = (href, label) => `<a href="${href}">${label}</a>`;

    if (/(innova|crysta|इन्नोवा|क्रिस्टा)/.test(q) && !/(dzire|ertiga|windsor|all|rate|list|chart)/.test(q)) {
      return `<strong>Toyota Innova Crysta (7-Seater):</strong>\n• Per KM: <strong>₹${R.outstation.innova}/km</strong>\n• Full Day (${P.fullDayKm} km): <strong>₹${R.fullday.innova.toLocaleString("en-IN")} fixed</strong>\n• Advance: ₹${P.fullDayAdvance.toLocaleString("en-IN")}\n\n${link("fleet.html", "View Fleet")} · ${wa}`;
    }
    if (/(windsor|ev\b|electric|विंडसर|इलेक्ट्रिक)/.test(q) && !/(dzire|ertiga|innova|wedding|shaadi|shadi|dulha|birthday|bday|all|rate|list)/.test(q)) {
      return `<strong>MG Windsor EV (Green Plate):</strong>\n• Per Day (${P.fullDayKm} km): <strong>₹${R.fullday.windsor.toLocaleString("en-IN")}</strong>\n• Per KM: <strong>₹${R.outstation.windsor}/km</strong>\n• Ujjain ₹${R.ujjain.windsor.toLocaleString("en-IN")} · Omkareshwar ₹${R.omkareshwar.windsor.toLocaleString("en-IN")}\n• Local Hourly: ₹${R.hourly.windsor}/hr (${P.hourlyKmPerHr} km)\n\n${link("fleet.html", "View Fleet")} · ${wa}`;
    }
    if (/(ertiga|अर्टिगा|7 ?seater)/.test(q) && !/(dzire|windsor|innova|all|rate|list)/.test(q)) {
      return `<strong>Maruti Ertiga CNG (7-Seater · Safety Cam):</strong>\n• Ujjain ₹${R.ujjain.ertiga.toLocaleString("en-IN")} · Omkareshwar ₹${R.omkareshwar.ertiga.toLocaleString("en-IN")}\n• Full Day (${P.fullDayKm} km): ₹${R.fullday.ertiga.toLocaleString("en-IN")}\n• Hourly: ₹${R.hourly.ertiga}/hr (${P.hourlyKmPerHr} km) · Outstation ₹${R.outstation.ertiga}/km\n\n${link("fleet.html", "View Fleet")} · ${wa}`;
    }
    if (/(dzire|desire|swift|डिज़ायर|स्विफ्ट|sedan)/.test(q) && !/(ertiga|windsor|innova|all|rate|list)/.test(q)) {
      return `<strong>Swift Dzire (Sedan):</strong>\n• Ujjain ₹${R.ujjain.dzire.toLocaleString("en-IN")} · Omkareshwar ₹${R.omkareshwar.dzire.toLocaleString("en-IN")}\n• Full Day (${P.fullDayKm} km): ₹${R.fullday.dzire.toLocaleString("en-IN")}\n• Hourly: ₹${R.hourly.dzire}/hr (${P.hourlyKmPerHr} km) · Outstation ₹${R.outstation.dzire}/km\n\n${link("fare.html", "Fare Calculator")} · ${wa}`;
    }
    if (/(ujjain|mahakal|bhasma|उज्जैन|महाकाल|भस्म)/.test(q)) {
      return `<strong>Indore → Ujjain (Mahakal Darshan):</strong>\n• Dzire: <strong>₹${R.ujjain.dzire.toLocaleString("en-IN")}</strong>\n• Ertiga CNG: <strong>₹${R.ujjain.ertiga.toLocaleString("en-IN")}</strong>\n• MG Windsor EV: <strong>₹${R.ujjain.windsor.toLocaleString("en-IN")}</strong>\n• Innova Crysta: ₹${R.outstation.innova}/km · Full Day ₹${R.fullday.innova.toLocaleString("en-IN")}\n\nEarly Bhasma Aarti pickup available (${D.brand.tagline}). ${wa}`;
    }
    if (/(omkar|maheshwar|mandu|outstation|circuit|ओंकारेश्वर|महेश्वर|मांडू|आउटस्टेशन)/.test(q)) {
      return `<strong>Omkareshwar &amp; Outstation MP:</strong>\n• Omkareshwar: Dzire ₹${R.omkareshwar.dzire.toLocaleString("en-IN")} · Ertiga / Windsor EV ₹${R.omkareshwar.ertiga.toLocaleString("en-IN")}\n• Outstation (${P.outstationMinKm} km+): Dzire ₹${R.outstation.dzire}/km · Ertiga CNG ₹${R.outstation.ertiga}/km · Windsor EV ₹${R.outstation.windsor}/km · Innova ₹${R.outstation.innova}/km\n\n${link("packages.html", "Tour Packages")} · ${wa}`;
    }
    if (/(local|hourly|full ?day|airport|city|घंटा|लोकल|एयरपोर्ट|फुल ?डे)/.test(q)) {
      return `<strong>Indore Local, Full Day (${P.fullDayKm} km) &amp; Airport:</strong>\n• Dzire: ₹${R.hourly.dzire}/hr · Day ₹${R.fullday.dzire.toLocaleString("en-IN")}\n• Ertiga CNG: ₹${R.hourly.ertiga}/hr · Day ₹${R.fullday.ertiga.toLocaleString("en-IN")}\n• Windsor EV: ₹${R.hourly.windsor}/hr · Day ₹${R.fullday.windsor.toLocaleString("en-IN")} · ₹${R.outstation.windsor}/km\n• Innova Crysta: Day ₹${R.fullday.innova.toLocaleString("en-IN")} fixed · ₹${R.outstation.innova}/km\n• Extra km: ₹${P.extraKmRate}/km · Full Day advance: ₹${P.fullDayAdvance.toLocaleString("en-IN")}\n\n${link("fare.html", "Fare Calculator")} · ${wa}`;
    }
    if (/(wedding|shaadi|shadi|dulha|birthday|bday|surprise|शादी|दूल्हा|बर्थडे)/.test(q)) {
      return `<strong>Wedding &amp; Birthday EV Setups:</strong>\n• Flower-decorated MG Windsor EV for dulha / wedding entry\n• Late-night safe Birthday Boot Surprise EV setup\n• Innova Crysta VIP fleet (₹${R.outstation.innova}/km · Day ₹${R.fullday.innova.toLocaleString("en-IN")})\n\n${link("fleet.html", "See Real Setups")} · ${wa}`;
    }
    if (/(attach|partner|register|apni gadi|gaadi jod|car jod|अटैच|पार्टनर)/.test(q)) {
      return `<strong>Attach Your Car With Lunora Cab:</strong>\nUpload your name, mobile, vehicle details &amp; Owner + Car photos privately (sent to owner Gmail &amp; WhatsApp only).\n\n${link("attach-car.html", "Open Attach Cab Page")}`;
    }
    if (/(upi|pay|advance|qr|address|location|pata|kahan|where|scheme|vijay nagar|पता|कहाँ|पेमेंट|एडवांस)/.test(q)) {
      return `<strong>Address &amp; Payment:</strong>\n${D.brand.address}\n\n• UPI: <strong>${D.brand.upiId}</strong> (${D.brand.upiName})\n• Advance: ₹${P.standardAdvance} standard · ₹${P.fullDayAdvance.toLocaleString("en-IN")} Full Day\n\n${link("payment.html", "Open Payment Page")} · ${link("contact.html", "Map & Contact")}`;
    }
    if (/(review|rating|trust|safe|camera|owner|driver|google|रिव्यू|सेफ|कैमरा|ओनर)/.test(q)) {
      return `<strong>${D.brand.rating}★ across ${D.brand.reviewCount} Google Reviews</strong>\n• ${D.brand.tagline} — owner drives personally\n• In-car safety camera in Ertiga CNG\n\n${link("reviews.html", "Read Reviews")} · ${wa}`;
    }
    if (/(rate|price|fare|kitna|kiraya|tariff|chart|list|km|रेट|किराया|कितना)/.test(q)) {
      return `<strong>Current Rate Card (${D.brand.name}):</strong>\n• Dzire: Ujjain ₹${R.ujjain.dzire.toLocaleString("en-IN")} · Day ₹${R.fullday.dzire.toLocaleString("en-IN")} · ₹${R.outstation.dzire}/km\n• Ertiga CNG: Ujjain ₹${R.ujjain.ertiga.toLocaleString("en-IN")} · Day ₹${R.fullday.ertiga.toLocaleString("en-IN")} · ₹${R.outstation.ertiga}/km\n• Windsor EV: Ujjain ₹${R.ujjain.windsor.toLocaleString("en-IN")} · Day ₹${R.fullday.windsor.toLocaleString("en-IN")} · ₹${R.outstation.windsor}/km\n• Innova Crysta: Day ₹${R.fullday.innova.toLocaleString("en-IN")} · ₹${R.outstation.innova}/km\n• Extra km: ₹${P.extraKmRate}/km\n\n${link("fare.html", "Fare Calculator")} · ${wa}`;
    }
    if (/(book|number|phone|call|whatsapp|email|gmail|contact|नंबर|कॉल|बुक)/.test(q)) {
      return `<strong>Contact ${D.brand.fullName}:</strong>\n• WhatsApp: ${wa}\n• Call: <a href="tel:${D.brand.callPhoneE164}">${D.brand.callPhone}</a>\n• Email: ${D.brand.email}\n\n${link("book.html", "Open Booking Form")}`;
    }
    return `Namaste! Ask me about rates (Dzire, Ertiga CNG, Windsor EV ₹${R.outstation.windsor}/km, Innova Crysta ₹${R.outstation.innova}/km), Ujjain/Omkareshwar packages, Wedding EV, Attach Your Car, or UPI payment.\n\nQuick links: ${link("book.html", "Book Cab")} · ${wa}`;
  }

  function addMsg(htmlText, cls) {
    const div = document.createElement("div");
    div.className = `ai-msg ${cls}`;
    if (cls === "user") div.textContent = htmlText;
    else div.innerHTML = htmlText;
    msgs.appendChild(div);
    msgs.scrollTop = msgs.scrollHeight;
    return div;
  }

  function setOpen(open) {
    panel.classList.toggle("hidden", !open);
    toggleBtn.setAttribute("aria-expanded", String(open));
    if (open && !msgs.children.length) {
      addMsg(
        `Namaste! Welcome to <strong>${D.brand.fullName}</strong> (${D.brand.tagline}). Ask in Hindi or English about fares, routes, fleet, or booking.`,
        "bot"
      );
    }
  }

  function stripHtml(h) {
    const tmp = document.createElement("div");
    tmp.innerHTML = h;
    return (tmp.textContent || tmp.innerText || "").replace(/\s+/g, " ").trim();
  }

  function stopAudio() {
    if (activeAudio) {
      try {
        activeAudio.pause();
        activeAudio.currentTime = 0;
      } catch {}
      activeAudio = null;
    }
    if (activeAudioUrl) {
      URL.revokeObjectURL(activeAudioUrl);
      activeAudioUrl = null;
    }
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    }
  }

  function speakFallback(plain) {
    if (!("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(plain.slice(0, 280));
      u.lang = "hi-IN";
      u.rate = 1.02;
      window.speechSynthesis.speak(u);
    } catch {}
  }

  async function speakText(html) {
    stopAudio();
    const plain = stripHtml(html).slice(0, 320);
    if (!plain) return;

    if (WORKER_URL) {
      try {
        const res = await fetch(`${WORKER_URL}/tts`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: plain }),
        });
        if (res.ok) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          activeAudio = audio;
          activeAudioUrl = url;
          audio.addEventListener("ended", stopAudio, { once: true });
          audio.addEventListener("error", () => {
            stopAudio();
            speakFallback(plain);
          }, { once: true });
          await audio.play();
          return;
        }
      } catch {}
    }
    speakFallback(plain);
  }

  let speakReplies = false;
  const voiceToggle = document.getElementById("aiVoiceToggle");
  const micBtn = document.getElementById("aiMicBtn");
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (voiceToggle) {
    voiceToggle.addEventListener("click", () => {
      speakReplies = !speakReplies;
      voiceToggle.setAttribute("aria-pressed", String(speakReplies));
      if (!speakReplies) stopAudio();
    });
  }

  async function askGemini(message) {
    const res = await fetch(`${WORKER_URL}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message,
        previous_interaction_id: lastInteractionId,
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data || !data.reply) throw new Error("Empty reply");
    if (data.id) lastInteractionId = data.id;
    return formatAiText(data.reply, data.places);
  }

  async function handleAsk(text, fromVoice = false) {
    const clean = text.trim();
    if (!clean || isSending) return;
    addMsg(clean, "user");

    if (!WORKER_URL) {
      const reply = replyFor(clean);
      addMsg(reply, "bot");
      if (fromVoice || speakReplies) speakText(reply);
      return;
    }

    isSending = true;
    const thinkingEl = addMsg("Thinking…", "bot");
    let replyHtml = "";
    try {
      replyHtml = await askGemini(clean);
    } catch {
      replyHtml = replyFor(clean);
    } finally {
      isSending = false;
    }
    thinkingEl.innerHTML = replyHtml;
    msgs.scrollTop = msgs.scrollHeight;
    if (fromVoice || speakReplies) speakText(replyHtml);
  }

  if (SpeechRec && micBtn) {
    micBtn.classList.remove("hidden");
    const rec = new SpeechRec();
    rec.lang = "hi-IN";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    let listening = false;

    const setListening = (on) => {
      listening = on;
      micBtn.classList.toggle("listening", on);
      input.placeholder = on ? "Listening… speak now" : "Ask or speak in Hindi / English…";
    };

    rec.addEventListener("result", (ev) => {
      const heard = ev.results?.[0]?.[0]?.transcript || "";
      if (heard) {
        input.value = "";
        handleAsk(heard, true);
      }
    });
    rec.addEventListener("end", () => setListening(false));
    rec.addEventListener("error", () => {
      setListening(false);
      addMsg("Mic access unavailable or nothing heard. You can type your question or tap a quick button below.", "bot");
    });

    micBtn.addEventListener("click", () => {
      if (listening) {
        rec.stop();
      } else {
        stopAudio();
        try {
          setListening(true);
          rec.start();
        } catch {
          setListening(false);
        }
      }
    });
  }

  toggleBtn.addEventListener("click", () => setOpen(panel.classList.contains("hidden")));
  closeBtn.addEventListener("click", () => {
    setOpen(false);
    stopAudio();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.classList.contains("hidden")) setOpen(false);
  });
  panel.querySelectorAll(".ai-chip").forEach((chip) => {
    chip.addEventListener("click", () => handleAsk(chip.dataset.q || chip.textContent));
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = input.value;
    input.value = "";
    handleAsk(val);
  });
})();
