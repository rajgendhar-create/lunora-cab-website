// Lunora Cab — Shared Owner Dashboard Helpers
// SECURITY: Zero customer/driver records, keys, or passwords are stored in public GitHub code.
// Connection URL & Owner Secret Key stay strictly in this browser tab's sessionStorage and clear on Lock / tab close.

const SESSION_URL_KEY = "lunora_owner_api_url";
const SESSION_TOKEN_KEY = "lunora_owner_api_key";
const SESSION_DEMO_KEY = "lunora_owner_demo_mode";

function getOwnerConfig() {
  return {
    url: (sessionStorage.getItem(SESSION_URL_KEY) || "").trim(),
    key: (sessionStorage.getItem(SESSION_TOKEN_KEY) || "").trim(),
    demo: sessionStorage.getItem(SESSION_DEMO_KEY) === "1",
  };
}

function saveOwnerConfig(url, key) {
  sessionStorage.setItem(SESSION_URL_KEY, url.trim());
  sessionStorage.setItem(SESSION_TOKEN_KEY, key.trim());
  sessionStorage.removeItem(SESSION_DEMO_KEY);
}

function enableDemoMode(on) {
  if (on) sessionStorage.setItem(SESSION_DEMO_KEY, "1");
  else sessionStorage.removeItem(SESSION_DEMO_KEY);
}

function clearOwnerConfig() {
  sessionStorage.removeItem(SESSION_URL_KEY);
  sessionStorage.removeItem(SESSION_TOKEN_KEY);
  sessionStorage.removeItem(SESSION_DEMO_KEY);
}

function esc(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeTel(phone) {
  return String(phone || "").replace(/[^0-9+]/g, "");
}

function safeWa(phone, text) {
  const digits = String(phone || "").replace(/[^0-9]/g, "");
  const full = digits.length === 10 ? "91" + digits : digits;
  return `https://wa.me/${full}?text=${encodeURIComponent(text || "Hi from Lunora Cab Indore")}`;
}

function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return esc(iso);
  return d.toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
}

function exportCsv(filename, headers, rows) {
  const lines = [headers.join(",")];
  for (const row of rows) {
    lines.push(
      row
        .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
        .join(",")
    );
  }
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}

// Clearly labeled SAMPLE placeholders ONLY used when owner clicks "Preview Demo Data"
const DEMO_BOOKINGS = [
  {
    id: "DEMO-B1",
    timestamp: new Date().toISOString(),
    name: "Sample Customer A",
    phone: "0000000001",
    pickup: "Vijay Nagar, Indore",
    drop: "Ujjain Mahakal Darshan",
    vehicle: "MG Windsor EV",
    travelDateTime: "Tomorrow 04:00 AM",
    notes: "Sample demo row — not real customer data",
    status: "New",
  },
  {
    id: "DEMO-B2",
    timestamp: new Date(Date.now() - 86400000).toISOString(),
    name: "Sample Customer B",
    phone: "0000000002",
    pickup: "Indore Airport",
    drop: "Omkareshwar",
    vehicle: "Maruti Ertiga CNG",
    travelDateTime: "2 Jan 2027, 07:30 AM",
    notes: "Sample demo row — round trip family",
    status: "Confirmed",
  },
];

const DEMO_CARS = [
  {
    id: "DEMO-C1",
    timestamp: new Date().toISOString(),
    name: "Sample Owner A",
    phone: "0000000011",
    model: "Maruti Ertiga CNG 2024",
    carNumber: "MP09 XX 0001",
    fuel: "CNG",
    availability: "Full Time",
    city: "Indore",
    notes: "Sample demo row — not real partner data",
    ownerPhotoUrl: "images/11_owner_lunora_polo.jpg",
    carPhotoUrl: "images/06_ertiga_cng_side.jpg",
    status: "Pending",
  },
  {
    id: "DEMO-C2",
    timestamp: new Date(Date.now() - 172800000).toISOString(),
    name: "Sample Owner B",
    phone: "0000000012",
    model: "MG Windsor EV 2025",
    carNumber: "MP09 XX 0002",
    fuel: "EV / Electric",
    availability: "Wedding & Events Only",
    city: "Indore",
    notes: "Sample demo row — green plate EV",
    ownerPhotoUrl: "",
    carPhotoUrl: "images/01_mg_windsor_ev_front.jpg",
    status: "Approved",
  },
];

async function fetchOwnerRecords(kind) {
  const cfg = getOwnerConfig();
  if (cfg.demo) {
    return {
      ok: true,
      demo: true,
      records: kind === "bookings" ? DEMO_BOOKINGS.slice() : DEMO_CARS.slice(),
    };
  }
  if (!cfg.url || !cfg.key) {
    return { ok: false, unconfigured: true, records: [] };
  }
  const sep = cfg.url.includes("?") ? "&" : "?";
  const reqUrl = `${cfg.url}${sep}action=list&kind=${encodeURIComponent(kind)}&key=${encodeURIComponent(cfg.key)}`;
  const res = await fetch(reqUrl);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || "Invalid Owner URL or Secret Key");
  }
  return { ok: true, demo: false, records: Array.isArray(data.records) ? data.records : [] };
}

async function updateOwnerStatus(kind, rowIndex, newStatus) {
  const cfg = getOwnerConfig();
  if (cfg.demo) return { ok: true, demo: true };
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({
      action: "update_status",
      kind,
      rowIndex,
      status: newStatus,
      key: cfg.key,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) {
    throw new Error(data.error || "Status update failed");
  }
  return { ok: true };
}

function renderLockBanner(containerId, onReload) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const cfg = getOwnerConfig();
  const isConnected = Boolean(cfg.url && cfg.key);
  el.classList.toggle("connected", isConnected);

  if (isConnected) {
    el.innerHTML = `
      <div class="lock-head">
        <strong>🔒 Private Owner Mode Connected (Live Data)</strong>
        <div class="row-actions">
          <button type="button" id="refreshDashBtn" class="btn btn-outline btn-sm">Refresh Data</button>
          <button type="button" id="lockDashBtn" class="btn btn-primary btn-sm">Lock &amp; Clear Session</button>
        </div>
      </div>
      <small class="muted">Connected only in this browser tab (cleared automatically when locked or closed). Public visitors cannot see this data.</small>
    `;
    el.querySelector("#refreshDashBtn").addEventListener("click", onReload);
    el.querySelector("#lockDashBtn").addEventListener("click", () => {
      clearOwnerConfig();
      location.reload();
    });
    return;
  }

  el.innerHTML = `
    <div class="lock-head">
      <strong>🔐 Owner-Only Login Required ${cfg.demo ? '<span class="demo-badge">DEMO PREVIEW</span>' : ""}</strong>
      <div class="row-actions">
        <button type="button" id="toggleDemoBtn" class="btn-mini">${cfg.demo ? "Exit Demo" : "Preview Demo Data"}</button>
      </div>
    </div>
    <p class="muted small" style="margin:0 0 0.75rem;">Public visitors cannot view any customer bookings, phone numbers, or driver photos. Paste your private <strong>Google Apps Script Web App URL</strong> &amp; <strong>OWNER ADMIN_KEY</strong> below to unlock real data.</p>
    <form id="ownerConnectForm" class="lock-form">
      <input id="ownerUrlInput" type="url" required placeholder="https://script.google.com/macros/s/.../exec" value="${esc(cfg.url)}" />
      <input id="ownerKeyInput" type="password" required placeholder="Owner ADMIN_KEY" value="${esc(cfg.key)}" />
      <button type="submit" class="btn btn-primary btn-sm">Unlock</button>
      <button type="button" id="clearOwnerBtn" class="btn btn-outline btn-sm">Clear</button>
    </form>
  `;
  el.querySelector("#toggleDemoBtn").addEventListener("click", () => {
    enableDemoMode(!cfg.demo);
    location.reload();
  });
  el.querySelector("#clearOwnerBtn").addEventListener("click", () => {
    clearOwnerConfig();
    location.reload();
  });
  el.querySelector("#ownerConnectForm").addEventListener("submit", (e) => {
    e.preventDefault();
    saveOwnerConfig(
      el.querySelector("#ownerUrlInput").value,
      el.querySelector("#ownerKeyInput").value
    );
    location.reload();
  });
}
