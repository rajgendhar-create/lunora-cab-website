const WHATSAPP_NUMBER = "919926666406";

const RATES = {
  ujjain: { dzire: 3200, ertiga: 3800, windsor: 3800, innova: null },
  omkareshwar: { dzire: 3200, ertiga: 4500, windsor: 4500, innova: null },
  fullday: { dzire: 3500, ertiga: 4500, windsor: 4500, innova: null },
  hourly: { dzire: 400, ertiga: 450, windsor: 450, innova: null },
  outstation: { dzire: 11, ertiga: 11, windsor: 11, innova: null },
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

function updateFare() {
  const trip = document.getElementById("tripType").value;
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
    if (Number(qtyInput.value) > 24 || Number(qtyInput.value) < 1) qtyInput.value = 4;
  } else if (trip === "outstation") {
    qtyWrap.classList.remove("hidden");
    qtyLabel.textContent = "Total Kilometres (min 200 km)";
    if (Number(qtyInput.value) < 200) qtyInput.value = 250;
  } else {
    qtyWrap.classList.add("hidden");
  }

  const base = RATES[trip][vehicle];
  let fareText = "";
  if (base === null) {
    fareText = "Custom Quote";
    fareNote.textContent = "Toyota Innova Crysta fare is shared instantly on Call / WhatsApp (99266 66406).";
  } else if (trip === "hourly") {
    const hrs = Math.max(1, Number(qtyInput.value) || 4);
    fareText = `₹${(base * hrs).toLocaleString("en-IN")}`;
    fareNote.textContent = `${hrs} hr × ₹${base}/hr (includes ${hrs * 12} km; extra ₹12/km). Confirm toll/waiting on WhatsApp.`;
  } else if (trip === "fullday") {
    fareText = `₹${base.toLocaleString("en-IN")}`;
    fareNote.textContent = "Includes 250 km · Extra ₹12/km · ₹2,000 booking advance. Confirm toll, parking & waiting on WhatsApp.";
  } else if (trip === "outstation") {
    const km = Math.max(200, Number(qtyInput.value) || 200);
    fareText = `₹${(base * km).toLocaleString("en-IN")}`;
    fareNote.textContent = `${km} km × ₹${base}/km (200 km+ base rate). Confirm toll, parking & exact car rate on WhatsApp.`;
  } else {
    fareText = `₹${base.toLocaleString("en-IN")}`;
    fareNote.textContent = "Confirm one-way / round-trip, toll, parking & waiting time on WhatsApp before booking.";
  }

  fareDisplay.textContent = fareText;
  const msg =
    `Hi Lunora Cab! I want to book:\n` +
    `• Trip: ${TRIP_LABELS[trip]}\n` +
    `• Vehicle: ${VEHICLE_LABELS[vehicle]}\n` +
    `• Estimate: ${fareText}\n` +
    `• Date: ${travelDate}\n` +
    `• Pickup: ${pickup}`;
  bookBtn.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
}

document.addEventListener("DOMContentLoaded", () => {
  ["tripType", "vehicleType", "qtyInput", "travelDate", "pickupArea"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("input", updateFare);
      el.addEventListener("change", updateFare);
    }
  });
  updateFare();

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
    const waLink = `<a href="${waUrl}" target="_blank" rel="noopener noreferrer">WhatsApp 99266 66406</a>`;

    if (/(ujjain|mahakal|bhasma)/.test(q)) {
      return `Indore → Ujjain (Mahakal Darshan) rates:\n• Swift Dzire: ₹3,200\n• Ertiga CNG (7-Seater): ₹3,800\n• MG Windsor EV: ₹3,800\n• Innova Crysta: Custom quote\n\nNO DRIVER · ONLY OWNER (early 1:30–2:00 AM Bhasma Aarti pickup available). Confirm toll/parking & book: ${waLink}`;
    }
    if (/(omkar|maheshwar|mandu|outstation|km)/.test(q)) {
      return `Indore → Omkareshwar rates:\n• Swift Dzire: ₹3,200\n• Ertiga CNG / MG Windsor EV: ₹4,500\n• Outstation MP (200 km+): ₹11/km base rate\n• Extra km (beyond package limit): ₹12/km\n\nBook or check exact round-trip quote: ${waLink}`;
    }
    if (/(local|hourly|full day|fullday|airport|city)/.test(q)) {
      return `Indore Local & Airport:\n• Swift Dzire: ₹400/hr (12 km) · Full Day ₹3,500 (250 km)\n• Ertiga / Windsor EV: ₹450/hr (12 km) · Full Day ₹4,500 (250 km)\n• Extra km: ₹12/km beyond included limit\n• Full Day booking advance: ₹2,000\n• 24×7 Indore Airport pickup & drop\n\nCheck live availability: ${waLink}`;
    }
    if (/(wedding|shaadi|shadi|dulha|birthday|bday|surprise|innova|crysta)/.test(q)) {
      return `Special Occasions & Premium Fleet:\n• Wedding / Dulha Car: Flower-decorated MG Windsor EV\n• Birthday Boot Surprise: MP09 Green-plate EV\n• Toyota Innova Crysta (7-Seater): Plush white seats for VIP/family\n\nGet your custom quote: ${waLink}`;
    }
    if (/(upi|pay|advance|qr|address|location|pata|kahan|where)/.test(q)) {
      return `Address:\n1097, 1st floor, sector-A-1, scheme no. 136, Vijay Nagar, Indore, Madhya Pradesh 452010\n\nUPI Advance: ₹500 standard trip / ₹2,000 Full Day booking (9926253131@ptaxis — Lunora Cab, Paytm/All UPI). Please confirm cab availability first on ${waLink}.`;
    }
    if (/(review|rating|trust|safe|camera|owner|driver)/.test(q)) {
      return `Lunora Cab Indore is rated 5.0★ across 235+ Google Reviews!\n• NO DRIVER · ONLY OWNER drives personally\n• In-car safety camera in Ertiga CNG\n• Clean, verified real MP09 fleet\n\nBook safely on ${waLink}.`;
    }
    return `Namaste! I can help with Indore Cab rates (Ujjain from ₹3,200, Omkareshwar from ₹3,200, Full Day from ₹3,500 for 250 km, extra ₹12/km, ₹11/km outstation), MG Windsor EV, Toyota Innova Crysta, Ertiga CNG, wedding/birthday EV bookings, or address.\n\nFor instant confirmation, tap ${waLink} or call 99266 66406.`;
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
});
