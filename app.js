const WHATSAPP_NUMBER = "919926666309";
const OWNER_EMAIL = "rajindore33@gmail.com";
const WEB3FORMS_ENDPOINT = "https://api.web3forms.com/submit";
const WEB3FORMS_KEY = "4adcb924-1e39-43f8-ac5b-cb2243faf90e";

const RATES = {
  ujjain: { dzire: 3200, ertiga: 3800, windsor: 3800, innova: null },
  omkareshwar: { dzire: 3200, ertiga: 4500, windsor: 4500, innova: null },
  fullday: { dzire: 3500, ertiga: 4500, windsor: 4500, innova: 5000 },
  hourly: { dzire: 400, ertiga: 450, windsor: 450, innova: null },
  outstation: { dzire: 11, ertiga: 11, windsor: 16, innova: 18 },
};

const VEHICLE_LABELS = {
  dzire: "Swift Dzire",
  ertiga: "Maruti Ertiga CNG (7-Seater)",
  windsor: "MG Windsor EV",
  innova: "Toyota Innova Crysta (7-Seater)",
};

const TRIP_LABELS = {
  ujjain: "Indore → Ujjain (Mahakal Darshan)",
  omkareshwar: "Indore → Omkareshwar",
  fullday: "Full Day City Booking (250 km)",
  hourly: "Local Hourly Rental (12 km/hr)",
  outstation: "Outstation MP (200 km+)",
};

function normalizeQtyForTrip(trip, qtyInput) {
  const raw = Number(qtyInput.value);
  if (trip === "hourly") {
    qtyInput.min = "1";
    qtyInput.max = "24";
    if (!qtyInput.value || Number.isNaN(raw) || raw < 1 || raw > 24) {
      qtyInput.value = 4;
    }
  } else if (trip === "outstation") {
    qtyInput.min = "200";
    qtyInput.removeAttribute("max");
    if (!qtyInput.value || Number.isNaN(raw) || raw < 200) {
      qtyInput.value = 250;
    }
  }
}

function updateFare() {
  const tripNode = document.getElementById("tripType");
  if (!tripNode) return;
  const trip = tripNode.value;
  const vehicle = document.getElementById("vehicleType").value;
  const qtyWrap = document.getElementById("qtyWrap");
  const qtyLabel = document.getElementById("qtyLabel");
  const qtyInput = document.getElementById("qtyInput");
  const fareDisplay = document.getElementById("fareDisplay");
  const fareNote = document.getElementById("fareNote");
  const bookBtn = document.getElementById("bookCalcBtn");
  const travelDate = document.getElementById("travelDate").value || "Flexible";
  const pickup = document.getElementById("pickupArea").value.trim() || "Indore";

  if (trip === "hourly") {
    qtyWrap.classList.remove("hidden");
    qtyLabel.textContent = "Hours (includes 12 km/hr)";
    qtyInput.min = "1";
    qtyInput.max = "24";
  } else if (trip === "outstation") {
    qtyWrap.classList.remove("hidden");
    qtyLabel.textContent = "Total Kilometres (min 200 km)";
    qtyInput.min = "200";
    qtyInput.removeAttribute("max");
  } else {
    qtyWrap.classList.add("hidden");
  }

  const base = RATES[trip][vehicle];
  const rawQty = Number(qtyInput.value);
  let fareText = "";
  let qtyNote = "";
  if (base === null) {
    fareText = "Custom Quote";
    fareNote.textContent = "Toyota Innova Crysta fare is shared instantly on Call (99266 66406) / WhatsApp (99266 66309).";
  } else if (trip === "hourly") {
    const hrs = Math.min(24, Math.max(1, Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 4));
    fareText = `₹${(base * hrs).toLocaleString("en-IN")}`;
    qtyNote = ` (${hrs} hr)`;
    fareNote.textContent = `${hrs} hr × ₹${base}/hr (includes ${hrs * 12} km; extra ₹12/km). Confirm toll/waiting on WhatsApp.`;
  } else if (trip === "fullday") {
    fareText = `₹${base.toLocaleString("en-IN")}`;
    fareNote.textContent = "Includes 250 km · Extra ₹12/km · ₹2,000 booking advance. Confirm toll, parking & waiting on WhatsApp.";
  } else if (trip === "outstation") {
    const km = Math.max(200, Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 200);
    const minNote = qtyInput.value && rawQty < 200 ? " Minimum 200 km billing applied." : "";
    fareText = `₹${(base * km).toLocaleString("en-IN")}`;
    qtyNote = ` (${km} km)`;
    fareNote.textContent = `${km} km × ₹${base}/km (200 km+ base rate).${minNote} Confirm toll, parking & exact car rate on WhatsApp.`;
  } else {
    fareText = `₹${base.toLocaleString("en-IN")}`;
    fareNote.textContent = "Confirm one-way / round-trip, toll, parking & waiting time on WhatsApp before booking.";
  }

  fareDisplay.textContent = fareText;
  const msg =
    `Hi Lunora Cab! I want to book:\n` +
    `• Trip: ${TRIP_LABELS[trip]}${qtyNote}\n` +
    `• Vehicle: ${VEHICLE_LABELS[vehicle]}\n` +
    `• Estimate: ${fareText}\n` +
    `• Date: ${travelDate}\n` +
    `• Pickup: ${pickup}`;
  bookBtn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
}

document.addEventListener("DOMContentLoaded", () => {
  const tripEl = document.getElementById("tripType");
  const qtyEl = document.getElementById("qtyInput");
  if (tripEl && qtyEl) {
    tripEl.addEventListener("change", () => {
      normalizeQtyForTrip(tripEl.value, qtyEl);
      if (tripEl) updateFare();
    });
    qtyEl.addEventListener("blur", () => {
      normalizeQtyForTrip(tripEl.value, qtyEl);
      if (tripEl) updateFare();
    });
  }
  ["tripType", "vehicleType", "qtyInput", "travelDate", "pickupArea"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("input", updateFare);
      el.addEventListener("change", updateFare);
    }
  });
  if (tripEl) updateFare();

  const copyBtn = document.getElementById("copyUpiBtn");
  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      const id = document.getElementById("upiIdText").textContent.trim();
      try {
        await navigator.clipboard.writeText(id);
        copyBtn.textContent = "Copied!";
        setTimeout(() => (copyBtn.textContent = "Copy"), 2000);
      } catch {
        prompt("Copy UPI ID:", id);
      }
    });
  }

  // Lunora Cab Smart Assistant (100% verified rates & booking facts, direct WhatsApp handoff)
  const toggleBtn = document.getElementById("aiChatToggle");
  const panel = document.getElementById("aiChatPanel");
  const closeBtn = document.getElementById("aiChatClose");
  const msgs = document.getElementById("aiMessages");
  const form = document.getElementById("aiForm");
  const input = document.getElementById("aiInput");

  function replyFor(rawText) {
    const q = rawText.toLowerCase();
    const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Hi Lunora Cab, " + rawText)}`;
    const waLink = `<a href="${waUrl}" target="_blank" rel="noopener noreferrer">WhatsApp 99266 66309</a>`;
    const pg = (href, label) => `<a href="${href}">${label}</a>`;

    // 1. Specific vehicle queries
    if (/(innova|crysta|इन्नोवा|क्रिस्टा)/.test(q) && !/(dzire|ertiga|windsor|all|sab|list|chart)/.test(q)) {
      return `<strong>Toyota Innova Crysta (7-Seater):</strong>\n• Per KM Rate: <strong>₹18/km</strong>\n• Full Day Booking: <strong>₹5,000 fixed</strong> (250 km · ₹2,000 advance)\n• Plush white seat covers — best for VIP, weddings & family tours\n\nSee photos: ${pg("fleet.html", "Fleet Page")} · Book: ${waLink}`;
    }
    if (/(windsor|ev\b|electric|विंडसर|इलेक्ट्रिक)/.test(q) && !/(dzire|ertiga|innova|wedding|shaadi|shadi|dulha|birthday|bday|all|sab|list|chart)/.test(q)) {
      return `<strong>MG Windsor EV (MP09 Green Plate):</strong>\n• Per Day / Full Day (250 km): <strong>₹4,500</strong> (₹2,000 advance)\n• Per KM Rate: <strong>₹16/km</strong>\n• Ujjain: <strong>₹3,800</strong> · Omkareshwar: <strong>₹4,500</strong>\n• Local Hourly: <strong>₹450/hr</strong> (12 km) · Extra <strong>₹12/km</strong>\n• Silent AC cabin, Wedding & Birthday EV setups available\n\nPhotos: ${pg("fleet.html", "Fleet Page")} · Book: ${waLink}`;
    }
    if (/(ertiga|अर्टिगा|7 ?seater|seven seater)/.test(q) && !/(dzire|windsor|innova|all|sab|list|chart)/.test(q)) {
      return `<strong>Maruti Ertiga CNG (7-Seater · In-Car Safety Camera):</strong>\n• Ujjain: <strong>₹3,800</strong> · Omkareshwar: <strong>₹4,500</strong>\n• Full Day (250 km): <strong>₹4,500</strong> (₹2,000 advance)\n• Local Hourly: <strong>₹450/hr</strong> (12 km) · Extra <strong>₹12/km</strong>\n• Outstation (200 km+): <strong>₹11/km</strong>\n\nPhotos: ${pg("fleet.html", "Fleet Page")} · Book: ${waLink}`;
    }
    if (/(dzire|desire|swift|डिज़ायर|स्विफ्ट|sedan)/.test(q) && !/(ertiga|windsor|innova|all|sab|list|chart)/.test(q)) {
      return `<strong>Swift Dzire (Sedan · 4 Seats):</strong>\n• Ujjain: <strong>₹3,200</strong> · Omkareshwar: <strong>₹3,200</strong>\n• Full Day (250 km): <strong>₹3,500</strong> (₹2,000 advance)\n• Local Hourly: <strong>₹400/hr</strong> (12 km) · Extra <strong>₹12/km</strong>\n• Outstation (200 km+): <strong>₹11/km</strong>\n\nCalculate: ${pg("fare.html", "Fare Calculator")} · Book: ${waLink}`;
    }

    // 2. Ujjain / Mahakal / Bhasma Aarti
    if (/(ujjain|mahakal|bhasma|उज्जैन|महाकाल|भस्म)/.test(q)) {
      return `<strong>Indore → Ujjain (Mahakal Darshan):</strong>\n• Swift Dzire: <strong>₹3,200</strong>\n• Ertiga CNG (7-Seater): <strong>₹3,800</strong>\n• MG Windsor EV: <strong>₹3,800</strong>\n• Toyota Innova Crysta: <strong>₹18/km</strong> · Full Day <strong>₹5,000 fixed</strong>\n\nNO DRIVER · ONLY OWNER (early 1:30–2:00 AM Bhasma Aarti pickup available). Toll/parking confirm karein: ${waLink}`;
    }

    // 3. Omkareshwar / Maheshwar / Mandu / 2-day circuit / Outstation
    if (/(omkar|maheshwar|mandu|circuit|jyotirling|outstation|ओंकारेश्वर|महेश्वर|मांडू|आउटस्टेशन)/.test(q)) {
      return `<strong>Omkareshwar &amp; Outstation MP Tours:</strong>\n• Indore → Omkareshwar: Dzire <strong>₹3,200</strong> · Ertiga / Windsor EV <strong>₹4,500</strong>\n• Outstation (200 km+): Dzire / Ertiga <strong>₹11/km</strong> · Windsor EV <strong>₹16/km</strong> · Innova Crysta <strong>₹18/km</strong>\n• 2-Day Spiritual Circuit (Ujjain + Omkareshwar): Custom quote\n\nPackages: ${pg("packages.html", "Tour Packages")} · Book: ${waLink}`;
    }

    // 4. Local / Hourly / Full Day / Airport
    if (/(local|hourly|full ?day|airport|city|घंटा|लोकल|एयरपोर्ट|फुल ?डे)/.test(q)) {
      return `<strong>Indore Local, Full Day &amp; Airport (24×7):</strong>\n• Swift Dzire: <strong>₹400/hr</strong> (12 km) · Full Day <strong>₹3,500</strong> (250 km)\n• Ertiga CNG: <strong>₹450/hr</strong> (12 km) · Full Day <strong>₹4,500</strong> (250 km)\n• MG Windsor EV: <strong>₹450/hr</strong> (12 km) · Full Day <strong>₹4,500</strong> (250 km) · <strong>₹16/km</strong>\n• Innova Crysta: Full Day <strong>₹5,000 fixed</strong> (250 km) · <strong>₹18/km</strong>\n• Extra km: <strong>₹12/km</strong> · Full Day advance: <strong>₹2,000</strong>\n\nEstimate: ${pg("fare.html", "Fare Calculator")} · ${waLink}`;
    }

    // 5. Wedding / Birthday / Special Occasions
    if (/(wedding|shaadi|shadi|dulha|birthday|bday|surprise|शादी|दूल्हा|बर्थडे|सरप्राइज़)/.test(q)) {
      return `<strong>Special Occasions — Lunora Cab Indore:</strong>\n• Wedding / Dulha Car: Flower-decorated <strong>MG Windsor EV</strong> (silent royal entry)\n• Birthday Boot Surprise: Late-night safe MP09 Green-plate EV setup\n• VIP / Family Fleet: <strong>Toyota Innova Crysta</strong> (₹18/km · Full Day ₹5,000 fixed)\n\nSee real setups: ${pg("fleet.html", "Fleet & Occasions")} · Book: ${waLink}`;
    }

    // 6. Attach Your Car / Partner Fleet
    if (/(attach|partner|register|apni gadi|gaadi jod|car jod|driver job|अटैच|पार्टनर|जोड़ना)/.test(q)) {
      return `<strong>Attach Your Car With Lunora Cab:</strong>\nApna naam, mobile, gaadi model, MP09 number aur <strong>Owner + Car photo</strong> yahan upload karein — data sirf owner ke private Gmail aur WhatsApp par jaata hai:\n\n→ ${pg("attach-car.html", "Open Attach Car Page")} · ${waLink}`;
    }

    // 7. UPI / Advance / Payment / QR / Address
    if (/(upi|pay|advance|qr|address|location|pata|kahan|where|scheme|vijay nagar|पता|कहाँ|पेमेंट|एडवांस)/.test(q)) {
      return `<strong>Address &amp; Payment:</strong>\n1097, 1st floor, sector-A-1, scheme no. 136, Vijay Nagar, Indore, MP 452010\n\n• UPI ID: <strong>9926253131@ptaxis</strong> (Lunora Cab · Paytm / All UPI)\n• Booking Advance: <strong>₹500</strong> standard · <strong>₹2,000</strong> Full Day\n\nScan QRs &amp; Map: ${pg("contact.html", "Contact & QR Page")} · Confirm availability first on ${waLink}`;
    }

    // 8. Reviews / Trust / Safety / Owner-Driven
    if (/(review|rating|trust|safe|camera|owner|driver|justdial|google|रिव्यू|सेफ|कैमरा|ओनर)/.test(q)) {
      return `<strong>Why Riders Trust Lunora Cab Indore:</strong>\n• <strong>5.0★ rated</strong> across <strong>235+ Google Reviews</strong>\n• <strong>NO DRIVER · ONLY OWNER</strong> drives personally\n• In-car safety camera in Ertiga CNG\n• 100% real MP09 fleet photos\n\nRead reviews: ${pg("reviews.html", "Reviews Page")} · ${waLink}`;
    }

    // 9. Complete Rate List / Fare Card
    if (/(rate|price|fare|kitna|kiraya|tariff|chart|list|km|रेट|किराया|प्राइस|कितना)/.test(q)) {
      return `<strong>Lunora Cab Latest Rate Card (Indore):</strong>\n• <strong>Swift Dzire:</strong> Ujjain ₹3,200 · Omkareshwar ₹3,200 · Day ₹3,500 (250 km) · ₹400/hr · ₹11/km\n• <strong>Ertiga CNG:</strong> Ujjain ₹3,800 · Omkareshwar ₹4,500 · Day ₹4,500 (250 km) · ₹450/hr · ₹11/km\n• <strong>MG Windsor EV:</strong> Ujjain ₹3,800 · Omkareshwar ₹4,500 · Day ₹4,500 (250 km) · ₹450/hr · <strong>₹16/km</strong>\n• <strong>Innova Crysta:</strong> Full Day <strong>₹5,000 fixed</strong> (250 km) · <strong>₹18/km</strong>\n• Extra km: ₹12/km · Full Day advance: ₹2,000\n\nOpen ${pg("fare.html", "Fare Calculator")} or book on ${waLink}`;
    }

    // 10. Booking / Phone / WhatsApp / Contact / Email
    if (/(book|number|phone|call|whatsapp|email|gmail|contact|नंबर|कॉल|बुक|संपर्क)/.test(q)) {
      return `<strong>Book Lunora Cab (24×7):</strong>\n• WhatsApp: ${waLink}\n• Call: <a href="tel:+919926666406">99266 66406</a>\n• Email: <strong>rajindore33@gmail.com</strong>\n• Online Form: ${pg("book.html", "Customer Booking Form")}`;
    }

    // Default helpful welcome
    return `Namaste! Main <strong>Lunora Cab Indore</strong> AI Assistant hoon (No Driver · Only Owner). Aap mujhse pooch sakte hain:\n• <strong>Latest Rates</strong> (Dzire, Ertiga, Windsor EV ₹16/km, Innova ₹18/km)\n• <strong>Ujjain / Omkareshwar / Tour Packages</strong>\n• <strong>Full Day, Hourly &amp; Airport Cab</strong>\n• <strong>Wedding / Birthday EV</strong> या <strong>Attach Your Car</strong>\n• <strong>Address, UPI (9926253131@ptaxis) &amp; Contact</strong>\n\nDirect booking: ${pg("book.html", "Booking Form")} · ${waLink} · Call 99266 66406`;
  }

  function addMsg(htmlText, cls) {
    const div = document.createElement("div");
    div.className = `ai-msg ${cls}`;
    if (cls === "user") div.textContent = htmlText;
    else div.innerHTML = htmlText;
    msgs.appendChild(div);
    msgs.scrollTop = msgs.scrollHeight;
  }

  function setOpen(open) {
    panel.classList.toggle("hidden", !open);
    toggleBtn.setAttribute("aria-expanded", String(open));
    if (open && !msgs.children.length) {
      addMsg(
        `Namaste! Welcome to <strong>Lunora Cab Indore</strong> (No Driver · Only Owner). Ask about rates, Ujjain/Omkareshwar trips, Innova Crysta, Wedding EV, or booking.`,
        "bot"
      );
    }
  }

  function handleAsk(text) {
    const clean = text.trim();
    if (!clean) return;
    addMsg(clean, "user");
    addMsg(replyFor(clean), "bot");
  }

  if (toggleBtn && panel) {
    toggleBtn.addEventListener("click", () => setOpen(panel.classList.contains("hidden")));
    closeBtn.addEventListener("click", () => setOpen(false));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !panel.classList.contains("hidden")) setOpen(false);
    });
    document.querySelectorAll(".ai-chip").forEach((chip) => {
      chip.addEventListener("click", () => handleAsk(chip.dataset.q || chip.textContent));
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      handleAsk(input.value);
      input.value = "";
    });
  }

  // PWA Service Worker & Install App flow (Android Chrome 1-tap + iPhone Safari guide)
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }

  const installBtn = document.getElementById("installAppBtn");
  const installModal = document.getElementById("installModal");
  const installClose = document.getElementById("installModalClose");
  const installOk = document.getElementById("installModalOk");
  let deferredPrompt = null;

  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;

  if (installBtn && isStandalone) {
    installBtn.textContent = "App Installed";
    installBtn.classList.add("installed");
    installBtn.disabled = true;
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (installBtn && !isStandalone) {
      installBtn.textContent = "Install App";
    }
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    if (installBtn) {
      installBtn.textContent = "App Installed";
      installBtn.classList.add("installed");
      installBtn.disabled = true;
    }
  });

  const closeInstallModal = () => installModal && installModal.classList.add("hidden");
  if (installClose) installClose.addEventListener("click", closeInstallModal);
  if (installOk) installOk.addEventListener("click", closeInstallModal);
  if (installModal) {
    installModal.addEventListener("click", (e) => {
      if (e.target === installModal) closeInstallModal();
    });
  }

  if (installBtn) {
    installBtn.addEventListener("click", async () => {
      if (isStandalone) return;
      if (deferredPrompt) {
        deferredPrompt.prompt();
        try {
          await deferredPrompt.userChoice;
        } catch {}
        deferredPrompt = null;
      } else if (installModal) {
        installModal.classList.remove("hidden");
      }
    });
  }

  async function sendToOwnerGmail(subject, fields) {
    const fd = new FormData();
    fd.append("access_key", WEB3FORMS_KEY);
    fd.append("from_name", "Lunora Cab Website");
    fd.append("subject", subject);
    fd.append("botcheck", "");
    Object.entries(fields).forEach(([k, v]) => fd.append(k, String(v ?? "")));
    const res = await fetch(WEB3FORMS_ENDPOINT, {
      method: "POST",
      body: fd,
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && Boolean(data.success), message: data.message || "" };
  }

  function setFormStatus(el, html, isWarn = false) {
    if (!el) return;
    el.innerHTML = html;
    el.classList.remove("hidden", "status-warn");
    if (isWarn) el.classList.add("status-warn");
  }

  // Customer Enquiry / Booking Form -> BOTH Gmail & WhatsApp
  const custForm = document.getElementById("customerForm");
  if (custForm) {
    custForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("custName").value.trim();
      const phone = document.getElementById("custPhone").value.trim();
      const pickup = document.getElementById("custPickup").value.trim();
      const drop = document.getElementById("custDrop").value.trim();
      const vehicle = document.getElementById("custVehicle").value;
      const dt = document.getElementById("custDateTime").value || "Flexible";
      const notes = document.getElementById("custNotes").value.trim() || "—";

      const msg =
        `NEW CUSTOMER BOOKING ENQUIRY — Lunora Cab\n` +
        `• Name: ${name}\n` +
        `• Phone: ${phone}\n` +
        `• Pickup: ${pickup}\n` +
        `• Drop / Route: ${drop}\n` +
        `• Vehicle: ${vehicle}\n` +
        `• Date & Time: ${dt}\n` +
        `• Notes: ${notes}`;
      const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
      const mailUrl = `mailto:${OWNER_EMAIL}?subject=${encodeURIComponent("New Customer Booking — Lunora Cab")}&body=${encodeURIComponent(msg)}`;
      const btn = custForm.querySelector('button[type="submit"]');
      const statusEl = document.getElementById("custFormMsg");
      if (btn) btn.disabled = true;

      let gmailNote = "Gmail ऑटो-सेंड पूरा नहीं हो पाया — नीचे Gmail या WhatsApp बटन दबाएँ";
      try {
        const gRes = await sendToOwnerGmail("New Customer Booking — Lunora Cab", {
          "Form Type": "Customer Booking Enquiry",
          Name: name,
          Mobile: phone,
          Pickup: pickup,
          "Drop / Route": drop,
          Vehicle: vehicle,
          "Travel Date & Time": dt,
          Notes: notes,
        });
        if (gRes.ok) {
          gmailNote = `✅ ${OWNER_EMAIL} पर सेव हो गया!`;
        } else if (/activat/i.test(gRes.message)) {
          gmailNote = `⚠️ ${OWNER_EMAIL} में 'Activate Form' क्लिक बाकी है — नीचे Gmail या WhatsApp दबाएँ`;
        }
      } catch {
        gmailNote = `⚠️ ऑटो-मेल नहीं पहुँचा — नीचे Gmail या WhatsApp बटन से तुरंत भेजें`;
      }

      if (btn) btn.disabled = false;
      window.open(waUrl, "_blank", "noopener,noreferrer");
      setFormStatus(
        statusEl,
        `${gmailNote}<br/><a href="${waUrl}" target="_blank" rel="noopener noreferrer" style="color:var(--gold);font-weight:800;text-decoration:underline;">📲 WhatsApp (99266 66309) →</a> &nbsp;|&nbsp; <a href="${mailUrl}" style="color:var(--accent);font-weight:800;text-decoration:underline;">✉️ Gmail (${OWNER_EMAIL}) →</a>`
      );
    });
  }

  // Attach Your Car Form -> BOTH Gmail & WhatsApp
  const carForm = document.getElementById("attachCarForm");
  if (carForm) {
    carForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const owner = document.getElementById("ownerName").value.trim();
      const phone = document.getElementById("ownerPhone").value.trim();
      const model = document.getElementById("carModel").value.trim();
      const fuel = document.getElementById("carFuel").value;
      const regNo = document.getElementById("carNumber").value.trim().toUpperCase();
      const avail = document.getElementById("carAvail").value;
      const notes = document.getElementById("carNotes").value.trim() || "—";

      const msg =
        `CAR ATTACH REQUEST — Lunora Cab Partner Fleet\n` +
        `• Owner/Driver: ${owner}\n` +
        `• Phone: ${phone}\n` +
        `• Car Model: ${model}\n` +
        `• Fuel Type: ${fuel}\n` +
        `• Vehicle No.: ${regNo}\n` +
        `• Availability: ${avail}\n` +
        `• Notes: ${notes}\n\n` +
        `(Attaching RC, DL, Insurance & car photos next)`;
      const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
      const mailUrl = `mailto:${OWNER_EMAIL}?subject=${encodeURIComponent(`New Car Attach: ${model} (${regNo}) — Lunora Cab`)}&body=${encodeURIComponent(msg)}`;
      const btn = carForm.querySelector('button[type="submit"]');
      const statusEl = document.getElementById("carFormMsg");
      if (btn) btn.disabled = true;

      let gmailNote = "Gmail ऑटो-सेंड पूरा नहीं हो पाया — नीचे Gmail या WhatsApp बटन दबाएँ";
      try {
        const gRes = await sendToOwnerGmail("New Car Attach Request — Lunora Cab", {
          "Form Type": "Car Attach Request",
          "Owner / Driver": owner,
          Mobile: phone,
          "Car Model": model,
          "Fuel Type": fuel,
          "Vehicle Number": regNo,
          Availability: avail,
          Notes: notes,
        });
        if (gRes.ok) {
          gmailNote = `✅ ${OWNER_EMAIL} पर सेव हो गया!`;
        } else if (/activat/i.test(gRes.message)) {
          gmailNote = `⚠️ ${OWNER_EMAIL} में 'Activate Form' क्लिक बाकी है — नीचे Gmail या WhatsApp दबाएँ`;
        }
      } catch {
        gmailNote = `⚠️ ऑटो-मेल नहीं पहुँचा — नीचे Gmail या WhatsApp बटन से तुरंत भेजें`;
      }

      if (btn) btn.disabled = false;
      window.open(waUrl, "_blank", "noopener,noreferrer");
      setFormStatus(
        statusEl,
        `${gmailNote}<br/><a href="${waUrl}" target="_blank" rel="noopener noreferrer" style="color:var(--gold);font-weight:800;text-decoration:underline;">📲 WhatsApp (99266 66309) →</a> &nbsp;|&nbsp; <a href="${mailUrl}" style="color:var(--accent);font-weight:800;text-decoration:underline;">✉️ Gmail (${OWNER_EMAIL}) →</a>`
      );
    });
  }
});
