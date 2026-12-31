// Lunora Cab — Core UI (Sticky Header, Mobile Drawer, PWA Install, UPI Copy)
(() => {
  // Subtle elevation on scroll
  const header = document.getElementById("siteHeader");
  if (header) {
    const syncScroll = () => header.classList.toggle("scrolled", window.scrollY > 12);
    window.addEventListener("scroll", syncScroll, { passive: true });
    syncScroll();
  }

  // Mobile slide-out navigation drawer
  const menuBtn = document.getElementById("menuToggleBtn");
  const drawer = document.getElementById("mobileDrawer");
  const backdrop = document.getElementById("drawerBackdrop");
  const closeDrawerBtn = document.getElementById("drawerCloseBtn");

  function setDrawer(open) {
    if (!drawer || !backdrop) return;
    drawer.classList.toggle("hidden", !open);
    backdrop.classList.toggle("hidden", !open);
    if (menuBtn) menuBtn.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  }

  if (menuBtn && drawer) {
    menuBtn.addEventListener("click", () => setDrawer(true));
    if (closeDrawerBtn) closeDrawerBtn.addEventListener("click", () => setDrawer(false));
    if (backdrop) backdrop.addEventListener("click", () => setDrawer(false));
    drawer.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setDrawer(false)));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !drawer.classList.contains("hidden")) setDrawer(false);
    });
  }

  // Copy UPI ID helper
  const copyBtn = document.getElementById("copyUpiBtn");
  const upiText = document.getElementById("upiIdText");
  if (copyBtn && upiText) {
    copyBtn.addEventListener("click", async () => {
      const id = upiText.textContent.trim();
      try {
        await navigator.clipboard.writeText(id);
        copyBtn.textContent = "Copied";
        setTimeout(() => (copyBtn.textContent = "Copy"), 2000);
      } catch {
        window.prompt("Copy UPI ID:", id);
      }
    });
  }

  // PWA Service Worker & Install App Modal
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
    installBtn.disabled = true;
  }

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    if (installBtn) {
      installBtn.textContent = "App Installed";
      installBtn.disabled = true;
    }
  });

  const closeModal = () => installModal && installModal.classList.add("hidden");
  if (installClose) installClose.addEventListener("click", closeModal);
  if (installOk) installOk.addEventListener("click", closeModal);
  if (installModal) {
    installModal.addEventListener("click", (e) => {
      if (e.target === installModal) closeModal();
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
})();
