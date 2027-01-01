// Lunora Cab — Booking & Attach Car Forms
// - No forced WhatsApp popup hijacking the user's screen on submit!
// - Customer Booking Form -> Web3Forms -> owner Gmail (rajindore33@gmail.com)
// - Attach Car Form -> uses free file-upload endpoint (data/site.json attachCarEndpoint, e.g. Getform)
//   for Owner + Car photos when configured; until then, sends all text details quietly via Web3Forms
//   and honestly offers an optional WhatsApp button to attach photos directly.
(() => {
  const D = window.LUNORA_DATA;

  async function sendToWeb3Forms(subject, fields) {
    const fd = new FormData();
    fd.append("access_key", D.brand.web3FormsKey);
    fd.append("from_name", `${D.brand.name} Website`);
    fd.append("subject", subject);
    fd.append("botcheck", "");
    Object.entries(fields).forEach(([k, v]) => fd.append(k, String(v ?? "")));
    const res = await fetch(D.brand.web3FormsEndpoint, { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && Boolean(data.success), message: data.message || "" };
  }

  async function sendToFileEndpoint(endpoint, fields, ownerBlob, carBlob, slug) {
    const fd = new FormData();
    Object.entries(fields).forEach(([k, v]) => fd.append(k, String(v ?? "")));
    if (ownerBlob) fd.append("owner_photo", ownerBlob, `${slug}_owner.jpg`);
    if (carBlob) fd.append("car_photo", carBlob, `${slug}_car.jpg`);
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: fd,
    });
    return { ok: res.ok, message: res.ok ? "" : `HTTP ${res.status}` };
  }

  function renderStatus(el, html, kind) {
    if (!el) return;
    el.innerHTML = html;
    el.classList.remove("hidden", "status-warn", "status-err");
    if (kind === "warn") el.classList.add("status-warn");
    if (kind === "err") el.classList.add("status-err");
  }

  function optionalActions(waUrl, mailUrl, waLabel) {
    return (
      `<div class="status-actions">` +
      `<a class="btn btn-wa btn-sm" href="${waUrl}" target="_blank" rel="noopener noreferrer">${waLabel || `Chat on WhatsApp (${D.brand.whatsappPhone})`}</a>` +
      `<a class="btn btn-outline btn-sm" href="${mailUrl}">Open in Gmail</a>` +
      `</div>`
    );
  }

  // ---------- 1. Customer Enquiry / Booking Form ----------
  const custForm = document.getElementById("customerForm");
  if (custForm) {
    // Auto-prefill when user clicks Book on a specific car, package, or fare calculator
    const params = new URLSearchParams(window.location.search);
    const vParam = (params.get("vehicle") || "").toLowerCase();
    if (vParam) {
      const targetCar = D.fleet.find((f) => f.id === vParam || f.name.toLowerCase() === vParam);
      const sel = document.getElementById("custVehicle");
      if (targetCar && sel) {
        sel.value = targetCar.name;
      }
    }
    const dropParam = params.get("drop");
    if (dropParam && document.getElementById("custDrop")) {
      document.getElementById("custDrop").value = dropParam;
    }
    const pickupParam = params.get("pickup");
    if (pickupParam && document.getElementById("custPickup")) {
      document.getElementById("custPickup").value = pickupParam;
    }
    const fareParam = params.get("fare");
    if (fareParam && document.getElementById("custNotes")) {
      document.getElementById("custNotes").value = `Estimated base fare: ${fareParam}`;
    }
    const dateParam = params.get("date");
    if (dateParam && document.getElementById("custDateTime")) {
      document.getElementById("custDateTime").value = `${dateParam}T09:00`;
    }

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
        `NEW CUSTOMER BOOKING — ${D.brand.name}\n` +
        `• Name: ${name}\n• Phone: ${phone}\n• Pickup: ${pickup}\n` +
        `• Drop: ${drop}\n• Vehicle: ${vehicle}\n• Date & Time: ${dt}\n• Notes: ${notes}`;
      const waUrl = `https://wa.me/${D.brand.whatsappDigits}?text=${encodeURIComponent(msg)}`;
      const mailUrl = `mailto:${D.brand.email}?subject=${encodeURIComponent(`New Booking: ${pickup} to ${drop}`)}&body=${encodeURIComponent(msg)}`;
      const btn = custForm.querySelector('button[type="submit"]');
      const statusEl = document.getElementById("custFormMsg");

      btn.disabled = true;
      renderStatus(statusEl, "Sending booking enquiry securely…");
      let ok = false;
      try {
        const res = await sendToWeb3Forms(`New Booking: ${name} (${pickup} → ${drop})`, {
          "Form Type": "Customer Booking Enquiry",
          Name: name,
          Mobile: phone,
          Pickup: pickup,
          "Drop / Route": drop,
          Vehicle: vehicle,
          "Travel Date & Time": dt,
          Notes: notes,
        });
        ok = res.ok;
      } catch {}

      btn.disabled = false;
      if (ok) {
        custForm.reset();
        renderStatus(
          statusEl,
          `<strong>Booking enquiry submitted!</strong> Details have been sent privately to Lunora Cab. We will call or message you shortly.` +
            optionalActions(waUrl, mailUrl, "Optional: Send on WhatsApp"),
          ""
        );
      } else {
        renderStatus(
          statusEl,
          `Could not auto-send email right now. Please tap below to send your enquiry directly.` +
            optionalActions(waUrl, mailUrl),
          "warn"
        );
      }
    });
  }

  // ---------- 2. Dedicated Attach Your Car + Photo Upload Form ----------
  const driverForm = document.getElementById("driverRegForm");
  if (!driverForm) return;

  const photoBlobs = { owner: null, car: null };

  function compressToBlob(file, maxSide = 1024, quality = 0.78) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Read failed"));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Invalid image"));
        img.onload = () => {
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(
            (blob) => {
              if (!blob) return reject(new Error("Compression failed"));
              resolve({ blob, dataUrl: canvas.toDataURL("image/jpeg", quality) });
            },
            "image/jpeg",
            quality
          );
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function bindPhoto(inputId, previewId, key) {
    const input = document.getElementById(inputId);
    const preview = document.getElementById(previewId);
    if (!input || !preview) return;
    input.addEventListener("change", async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      try {
        const out = await compressToBlob(file);
        photoBlobs[key] = out.blob;
        preview.innerHTML = "";
        const el = document.createElement("img");
        el.src = out.dataUrl;
        el.alt = key === "owner" ? "Owner photo preview" : "Car photo preview";
        preview.appendChild(el);
      } catch {
        photoBlobs[key] = null;
        preview.textContent = "Could not read photo — please try another image.";
      }
    });
  }

  bindPhoto("ownerPhotoInput", "ownerPhotoPreview", "owner");
  bindPhoto("carPhotoInput", "carPhotoPreview", "car");

  driverForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("dName").value.trim();
    const phone = document.getElementById("dPhone").value.trim();
    const model = document.getElementById("dModel").value.trim();
    const carNumber = document.getElementById("dNumber").value.trim().toUpperCase();
    const fuel = document.getElementById("dFuel").value;
    const availability = document.getElementById("dAvail").value;
    const city = document.getElementById("dCity").value.trim() || "Indore";
    const notes = document.getElementById("dNotes").value.trim() || "—";

    const fields = {
      "Form Type": "Car Owner Photo Registration",
      "Owner / Driver Name": name,
      Mobile: phone,
      "Car Model": model,
      "Vehicle Number": carNumber,
      "Fuel Type": fuel,
      Availability: availability,
      City: city,
      Notes: notes,
    };

    const hasPhotos = Boolean(photoBlobs.owner || photoBlobs.car);
    const fileEndpoint = (D.brand.attachCarEndpoint || "").trim();
    const slug = carNumber.replace(/[^A-Za-z0-9]/g, "") || "partner";
    const msg =
      `CAR ATTACH REGISTRATION — ${D.brand.name}\n` +
      `• Owner/Driver: ${name}\n• Mobile: ${phone}\n• Car Model: ${model}\n` +
      `• Vehicle No.: ${carNumber}\n• Fuel: ${fuel}\n• Availability: ${availability}\n` +
      `• City: ${city}\n• Notes: ${notes}`;
    const waUrl = `https://wa.me/${D.brand.whatsappDigits}?text=${encodeURIComponent(msg)}`;
    const mailUrl = `mailto:${D.brand.email}?subject=${encodeURIComponent(`Car Attach: ${model} (${carNumber})`)}&body=${encodeURIComponent(msg)}`;
    const btn = document.getElementById("dSubmitBtn");
    const statusEl = document.getElementById("dStatus");

    btn.disabled = true;
    renderStatus(statusEl, "Submitting registration securely…");

    let ok = false;
    let photosUploaded = false;
    let errText = "";

    try {
      if (fileEndpoint) {
        const res = await sendToFileEndpoint(fileEndpoint, fields, photoBlobs.owner, photoBlobs.car, slug);
        ok = res.ok;
        photosUploaded = res.ok && hasPhotos;
        errText = res.message;
      } else {
        // Web3Forms Free Plan accepts text only (file attachments require Pro or Getform Free).
        const res = await sendToWeb3Forms(`New Car Attach: ${model} (${carNumber})`, {
          ...fields,
          "Photo Status": hasPhotos
            ? "User selected photo(s); connect Getform free endpoint in data/site.json to receive attachments directly."
            : "No photo selected",
        });
        ok = res.ok;
        errText = res.message;
      }
    } catch {
      errText = "Network error";
    }

    btn.disabled = false;

    if (ok && (!hasPhotos || photosUploaded)) {
      driverForm.reset();
      photoBlobs.owner = null;
      photoBlobs.car = null;
      const op = document.getElementById("ownerPhotoPreview");
      const cp = document.getElementById("carPhotoPreview");
      if (op) op.innerHTML = "";
      if (cp) cp.innerHTML = "";
      renderStatus(
        statusEl,
        `<strong>Registration submitted!</strong> Your details${photosUploaded ? " and photos" : ""} were sent privately to Lunora Cab.` +
          optionalActions(waUrl, mailUrl, "Optional: Chat on WhatsApp"),
        ""
      );
    } else if (ok && hasPhotos && !photosUploaded) {
      // Honest notice: text arrived in owner Gmail, photo needs Getform OR optional WhatsApp send
      renderStatus(
        statusEl,
        `<strong>Your details have been submitted to Lunora Cab!</strong> Auto photo upload is being enabled — if you want to share your car/owner photo right now, please tap below (optional).` +
          optionalActions(waUrl, mailUrl, `Send Photo on WhatsApp (${D.brand.whatsappPhone})`),
        "warn"
      );
    } else {
      renderStatus(
        statusEl,
        `Submission failed${errText ? " (" + errText + ")" : ""}. Please tap below to send directly.` +
          optionalActions(waUrl, mailUrl),
        "warn"
      );
    }
  });
})();
