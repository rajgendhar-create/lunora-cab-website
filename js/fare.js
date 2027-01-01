// Lunora Cab — Live Fare Calculator (Reads Single-Source window.LUNORA_DATA)
(() => {
  const tripEl = document.getElementById("tripType");
  if (!tripEl) return;

  const D = window.LUNORA_DATA;
  const vehicleEl = document.getElementById("vehicleType");
  const qtyWrap = document.getElementById("qtyWrap");
  const qtyLabel = document.getElementById("qtyLabel");
  const qtyEl = document.getElementById("qtyInput");
  const dateEl = document.getElementById("travelDate");
  const pickupEl = document.getElementById("pickupArea");
  const fareDisplay = document.getElementById("fareDisplay");
  const fareNote = document.getElementById("fareNote");
  const bookBtn = document.getElementById("bookCalcBtn");
  const waBtn = document.getElementById("waCalcBtn");

  const vehicleName = (id) => {
    const f = D.fleet.find((x) => x.id === id);
    return f ? f.name : id;
  };
  const tripName = (id) => {
    const t = D.trips.find((x) => x.id === id);
    return t ? t.label : id;
  };

  function normalizeQty(trip) {
    const raw = Number(qtyEl.value);
    if (trip === "hourly") {
      qtyEl.min = "1";
      qtyEl.max = "24";
      if (!qtyEl.value || Number.isNaN(raw) || raw < 1 || raw > 24) qtyEl.value = 4;
    } else if (trip === "outstation") {
      qtyEl.min = String(D.policies.outstationMinKm);
      qtyEl.removeAttribute("max");
      if (!qtyEl.value || Number.isNaN(raw) || raw < D.policies.outstationMinKm) {
        qtyEl.value = 250;
      }
    }
  }

  function updateFare() {
    const trip = tripEl.value;
    const vehicle = vehicleEl.value;
    const travelDate = dateEl.value || "Flexible";
    const pickup = pickupEl.value.trim() || "Indore";

    if (trip === "hourly") {
      qtyWrap.classList.remove("hidden");
      qtyLabel.textContent = `Hours (includes ${D.policies.hourlyKmPerHr} km/hr)`;
      qtyEl.min = "1";
      qtyEl.max = "24";
    } else if (trip === "outstation") {
      qtyWrap.classList.remove("hidden");
      qtyLabel.textContent = `Total Kilometres (min ${D.policies.outstationMinKm} km)`;
      qtyEl.min = String(D.policies.outstationMinKm);
      qtyEl.removeAttribute("max");
    } else {
      qtyWrap.classList.add("hidden");
    }

    const base = D.rates[trip] ? D.rates[trip][vehicle] : null;
    const rawQty = Number(qtyEl.value);
    let fareText = "";
    let qtyNote = "";

    if (base === null) {
      fareText = "Custom Quote";
      fareNote.textContent = `${vehicleName(vehicle)} fare for this route is confirmed on Call (${D.brand.callPhone}) or WhatsApp (${D.brand.whatsappPhone}).`;
    } else if (trip === "hourly") {
      const hrs = Math.min(24, Math.max(1, Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 4));
      fareText = `₹${(base * hrs).toLocaleString("en-IN")}`;
      qtyNote = ` (${hrs} hr)`;
      fareNote.textContent = `${hrs} hr × ₹${base}/hr (includes ${hrs * D.policies.hourlyKmPerHr} km · extra ₹${D.policies.extraKmRate}/km). Confirm toll & waiting on WhatsApp.`;
    } else if (trip === "fullday") {
      fareText = `₹${base.toLocaleString("en-IN")}`;
      fareNote.textContent = `Includes ${D.policies.fullDayKm} km · Extra ₹${D.policies.extraKmRate}/km · ₹${D.policies.fullDayAdvance.toLocaleString("en-IN")} booking advance.`;
    } else if (trip === "outstation") {
      const minKm = D.policies.outstationMinKm;
      const km = Math.max(minKm, Number.isFinite(rawQty) && rawQty > 0 ? rawQty : minKm);
      const minTag = qtyEl.value && rawQty < minKm ? ` Minimum ${minKm} km billing applied.` : "";
      fareText = `₹${(base * km).toLocaleString("en-IN")}`;
      qtyNote = ` (${km} km)`;
      fareNote.textContent = `${km} km × ₹${base}/km.${minTag} Confirm toll, parking & return wait time on WhatsApp.`;
    } else {
      fareText = `₹${base.toLocaleString("en-IN")}`;
      fareNote.textContent = "Confirm one-way / round-trip, toll, parking & waiting time on WhatsApp before booking.";
    }

    fareDisplay.textContent = fareText;
    const msg =
      `Hi ${D.brand.name}! I want to book:\n` +
      `• Trip: ${tripName(trip)}${qtyNote}\n` +
      `• Vehicle: ${vehicleName(vehicle)}\n` +
      `• Estimate: ${fareText}\n` +
      `• Date: ${travelDate}\n` +
      `• Pickup: ${pickup}`;
    const qs = new URLSearchParams({
      vehicle,
      drop: tripName(trip) + qtyNote,
      pickup: pickup === "Indore" ? "" : pickup,
      fare: fareText,
    });
    if (dateEl.value) qs.set("date", dateEl.value);
    if (bookBtn) bookBtn.href = `book.html?${qs.toString()}`;
    if (waBtn) waBtn.href = `https://wa.me/${D.brand.whatsappDigits}?text=${encodeURIComponent(msg)}`;
  }

  tripEl.addEventListener("change", () => {
    normalizeQty(tripEl.value);
    updateFare();
  });
  qtyEl.addEventListener("blur", () => {
    normalizeQty(tripEl.value);
    updateFare();
  });
  [tripEl, vehicleEl, qtyEl, dateEl, pickupEl].forEach((el) => {
    el.addEventListener("input", updateFare);
    el.addEventListener("change", updateFare);
  });
  updateFare();
})();
