// Lunora Cab — Booking & Attach Car Forms (Web3Forms Gmail + WhatsApp + Side-by-Side Photo Stitcher)
(() => {
  const D = window.LUNORA_DATA;

  async function sendToWeb3Forms(subject, fields, attachmentBlob, attachmentName) {
    const fd = new FormData();
    fd.append("access_key", D.brand.web3FormsKey);
    fd.append("from_name", `${D.brand.name} Website`);
    fd.append("subject", subject);
    fd.append("botcheck", "");
    Object.entries(fields).forEach(([k, v]) => fd.append(k, String(v ?? "")));
    if (attachmentBlob) {
      fd.append("attachment", attachmentBlob, attachmentName || "attachment.jpg");
    }
    const res = await fetch(D.brand.web3FormsEndpoint, { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && Boolean(data.success), message: data.message || "" };
  }

  function renderStatus(el, html, kind) {
    if (!el) return;
    el.innerHTML = html;
    el.classList.remove("hidden", "status-warn", "status-err");
    if (kind === "warn") el.classList.add("status-warn");
    if (kind === "err") el.classList.add("status-err");
  }

  function buildLinks(waUrl, mailUrl) {
    return (
      `<div class="status-actions">` +
      `<a class="btn btn-wa btn-sm" href="${waUrl}" target="_blank" rel="noopener noreferrer">Send on WhatsApp (${D.brand.whatsappPhone})</a>` +
      `<a class="btn btn-outline btn-sm" href="${mailUrl}">Open in Gmail</a>` +
      `</div>`
    );
  }

  // Customer Enquiry / Booking Form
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
      window.open(waUrl, "_blank", "noopener,noreferrer");
      renderStatus(
        statusEl,
        (ok
          ? `Booking sent to ${D.brand.email}. Tap below to confirm instantly on WhatsApp.`
          : `Could not auto-send email right now. Please tap WhatsApp or Gmail below to send your enquiry.`) +
          buildLinks(waUrl, mailUrl),
        ok ? "" : "warn"
      );
    });
  }

  // Dedicated Attach Your Car + Photo Upload Form
  const driverForm = document.getElementById("driverRegForm");
  if (!driverForm) return;

  const photoImgs = { owner: null, car: null };

  function compressImage(file, maxSide = 1024, quality = 0.78) {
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
          resolve({ img, dataUrl: canvas.toDataURL("image/jpeg", quality) });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function stitchPhotos(ownerImg, carImg) {
    return new Promise((resolve) => {
      if (!ownerImg && !carImg) return resolve(null);
      const h = 560;
      const pad = 16;
      const labelH = 34;
      const wOf = (im) => Math.max(260, Math.round((im.width / im.height) * h));
      const w1 = ownerImg ? wOf(ownerImg) : 0;
      const w2 = carImg ? wOf(carImg) : 0;
      const totalW = pad + w1 + (ownerImg && carImg ? pad : 0) + w2 + pad;
      const canvas = document.createElement("canvas");
      canvas.width = totalW;
      canvas.height = h + labelH + pad * 2;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#143a28";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = "bold 18px sans-serif";
      ctx.fillStyle = "#f7eed9";
      let x = pad;
      if (ownerImg) {
        ctx.drawImage(ownerImg, x, pad + labelH, w1, h);
        ctx.fillText("OWNER / DRIVER PHOTO", x, pad + 22);
        x += w1 + pad;
      }
      if (carImg) {
        ctx.drawImage(carImg, x, pad + labelH, w2, h);
        ctx.fillText("CAR PHOTO", x, pad + 22);
      }
      canvas.toBlob((blob) => resolve(blob), "image/jpeg", 0.78);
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
        const out = await compressImage(file);
        photoImgs[key] = out.img;
        preview.innerHTML = "";
        const el = document.createElement("img");
        el.src = out.dataUrl;
        el.alt = key === "owner" ? "Owner photo preview" : "Car photo preview";
        preview.appendChild(el);
      } catch {
        photoImgs[key] = null;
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

    const msg =
      `NEW CAR ATTACH REQUEST — ${D.brand.name}\n` +
      `• Owner/Driver: ${name}\n• Mobile: ${phone}\n• Car Model: ${model}\n` +
      `• Vehicle No.: ${carNumber}\n• Fuel: ${fuel}\n• Availability: ${availability}\n` +
      `• City: ${city}\n• Notes: ${notes}`;
    const waUrl = `https://wa.me/${D.brand.whatsappDigits}?text=${encodeURIComponent(msg)}`;
    const mailUrl = `mailto:${D.brand.email}?subject=${encodeURIComponent(`Car Attach: ${model} (${carNumber})`)}&body=${encodeURIComponent(msg)}`;
    const btn = document.getElementById("dSubmitBtn");
    const statusEl = document.getElementById("dStatus");

    btn.disabled = true;
    renderStatus(statusEl, "Uploading registration & photos securely…");

    const combinedBlob = await stitchPhotos(photoImgs.owner, photoImgs.car);
    const fileSlug = `lunora_${carNumber.replace(/[^A-Za-z0-9]/g, "") || "partner"}.jpg`;
    let ok = false;
    let errText = "";
    try {
      const res = await sendToWeb3Forms(
        `New Car Attach: ${model} (${carNumber})`,
        {
          "Form Type": "Car Owner Photo Registration",
          "Owner / Driver Name": name,
          Mobile: phone,
          "Car Model": model,
          "Vehicle Number": carNumber,
          "Fuel Type": fuel,
          Availability: availability,
          City: city,
          Notes: notes,
        },
        combinedBlob,
        fileSlug
      );
      ok = res.ok;
      errText = res.message;
    } catch {}

    btn.disabled = false;
    window.open(waUrl, "_blank", "noopener,noreferrer");
    renderStatus(
      statusEl,
      (ok
        ? `Submitted to owner Gmail (${D.brand.email})${combinedBlob ? " with attached photo(s)" : ""}. Tap WhatsApp below to share RC/DL directly too.`
        : `Email upload did not complete${errText ? " (" + errText + ")" : ""}. Please send details & photos via WhatsApp or Gmail below.`) +
        buildLinks(waUrl, mailUrl),
      ok ? "" : "warn"
    );
  });
})();
