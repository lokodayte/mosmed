// ─────────────────────────────────────────────────────────────────────────────
// MOSMED — main.js
// Language switching, scroll animations, mobile nav
// ─────────────────────────────────────────────────────────────────────────────

(function () {
  "use strict";

  // ── Language detection & persistence ────────────────────────────────────────

  const SUPPORTED = ["en", "ru", "am"];
  const STORAGE_KEY = "mosmed_lang";

  // Lang codes used in lang= attributes
  const LANG_ATTR = { en: "en", ru: "ru", am: "hy" };

  function detectLang() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && SUPPORTED.includes(saved)) return saved;

    // Browser preference
    const browser = (navigator.language || navigator.userLanguage || "en")
      .toLowerCase()
      .split("-")[0];
    if (browser === "hy" || browser === "am") return "am";
    if (browser === "ru") return "ru";
    return "en";
  }

  let currentLang = detectLang();

  // ── Apply translations ───────────────────────────────────────────────────────

  function applyLang(lang) {
    currentLang = lang;
    localStorage.setItem(STORAGE_KEY, lang);
    document.documentElement.lang = LANG_ATTR[lang];

    // Update every element with data-i18n attribute
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (!translations[key]) return;
      let text = translations[key][lang] || translations[key]["en"] || "";

      // Handle {year} substitution
      text = text.replace("{year}", new Date().getFullYear());

      // Preserve line breaks in address
      if (el.getAttribute("data-i18n-html") === "true") {
        el.innerHTML = text.replace(/\n/g, "<br>");
      } else {
        el.textContent = text;
      }
    });

    // Update placeholder attributes
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (translations[key]) {
        el.placeholder = translations[key][lang] || translations[key]["en"];
      }
    });

    // Update aria-label attributes
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria");
      if (translations[key]) {
        el.setAttribute("aria-label", translations[key][lang] || translations[key]["en"]);
      }
    });

    // Show/hide elements based on language
    document.querySelectorAll("[data-lang-show]").forEach((el) => {
      const langs = el.getAttribute("data-lang-show").split(" ");
      el.style.display = langs.includes(lang) ? "" : "none";
    });

    // Update alt attributes
    document.querySelectorAll("[data-i18n-alt]").forEach((el) => {
      const key = el.getAttribute("data-i18n-alt");
      if (translations[key]) {
        el.alt = translations[key][lang] || translations[key]["en"];
      }
    });

    // Update iframe title
    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      const key = el.getAttribute("data-i18n-title");
      if (translations[key]) {
        el.title = translations[key][lang] || translations[key]["en"];
      }
    });

    // Active state on switcher buttons
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.classList.toggle("lang-btn--active", btn.dataset.lang === lang);
      btn.setAttribute("aria-pressed", btn.dataset.lang === lang);
    });
  }

  // ── Mobile navigation ────────────────────────────────────────────────────────

  function initMobileNav() {
    const toggle = document.getElementById("nav-toggle");
    const menu = document.getElementById("nav-menu");
    if (!toggle || !menu) return;

    toggle.addEventListener("click", () => {
      const open = menu.classList.toggle("nav-menu--open");
      toggle.setAttribute("aria-expanded", open);
      toggle.classList.toggle("nav-toggle--open", open);
    });

    // Close menu when a link is clicked
    menu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menu.classList.remove("nav-menu--open");
        toggle.setAttribute("aria-expanded", false);
        toggle.classList.remove("nav-toggle--open");
      });
    });

    // Close on outside click
    document.addEventListener("click", (e) => {
      if (!toggle.contains(e.target) && !menu.contains(e.target)) {
        menu.classList.remove("nav-menu--open");
        toggle.setAttribute("aria-expanded", false);
        toggle.classList.remove("nav-toggle--open");
      }
    });
  }

  // ── Smooth scroll ────────────────────────────────────────────────────────────

  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", (e) => {
        const target = document.querySelector(anchor.getAttribute("href"));
        if (!target) return;
        e.preventDefault();
        const headerH = document.getElementById("site-header")?.offsetHeight || 0;
        const top = target.getBoundingClientRect().top + window.scrollY - headerH;
        window.scrollTo({ top, behavior: "smooth" });
      });
    });
  }

  // ── Sticky header shadow ─────────────────────────────────────────────────────

  function initHeaderShadow() {
    const header = document.getElementById("site-header");
    if (!header) return;
    const onScroll = () => {
      header.classList.toggle("header--scrolled", window.scrollY > 10);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  // ── Scroll-triggered fade-in ─────────────────────────────────────────────────

  function initScrollAnimations() {
    const els = document.querySelectorAll(".fade-in");
    if (!els.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("fade-in--visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    els.forEach((el) => observer.observe(el));
  }

  // ── Logo fallback ────────────────────────────────────────────────────────────

  function initLogoFallback() {
    document.querySelectorAll(".logo-img").forEach((img) => {
      img.addEventListener("error", () => {
        img.style.display = "none";
        const fallback = img.nextElementSibling;
        if (fallback && fallback.classList.contains("logo-fallback")) {
          fallback.style.display = "block";
        }
      });
    });
  }

  // ── Photo lightbox ───────────────────────────────────────────────────────────
  // Buttons with data-lightbox="<group>" data-full="<image>" data-caption="<i18n key>"
  // open #lightbox (a <dialog>). Esc closes (native), ←/→ step through the group.
  // The caption carries data-i18n, so applyLang() keeps it in the current language.

  function initLightbox() {
    const dlg = document.getElementById("lightbox");
    if (!dlg || typeof dlg.showModal !== "function") return;
    const img = dlg.querySelector(".lightbox-img");
    const cap = dlg.querySelector(".lightbox-caption");
    const prev = dlg.querySelector(".lightbox-prev");
    const next = dlg.querySelector(".lightbox-next");
    let items = [];
    let idx = 0;
    let opener = null;

    function t(key) {
      const entry = translations[key];
      return entry ? entry[currentLang] || entry.en || "" : "";
    }

    function show(i) {
      idx = (i + items.length) % items.length;
      const item = items[idx];
      const key = item.dataset.caption;
      img.src = item.dataset.full;
      cap.setAttribute("data-i18n", key);
      img.setAttribute("data-i18n-alt", key);
      cap.textContent = t(key);
      img.alt = t(key);
    }

    document.querySelectorAll("[data-lightbox]").forEach((btn) => {
      btn.addEventListener("click", () => {
        items = Array.from(document.querySelectorAll('[data-lightbox="' + btn.dataset.lightbox + '"]'));
        opener = btn;
        const multi = items.length > 1;
        prev.hidden = !multi;
        next.hidden = !multi;
        show(items.indexOf(btn));
        dlg.showModal();
      });
    });

    prev.addEventListener("click", () => show(idx - 1));
    next.addEventListener("click", () => show(idx + 1));
    dlg.querySelector(".lightbox-close").addEventListener("click", () => dlg.close());

    dlg.addEventListener("keydown", (e) => {
      if (items.length < 2) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); show(idx - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); show(idx + 1); }
    });

    // Click on the dark area around the photo closes
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg || e.target.classList.contains("lightbox-inner")) dlg.close();
    });

    dlg.addEventListener("close", () => {
      if (opener) opener.focus();
    });
  }

  // ── Init ─────────────────────────────────────────────────────────────────────

  function init() {
    // Wire up language buttons
    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => applyLang(btn.dataset.lang));
    });

    applyLang(currentLang);
    initMobileNav();
    initSmoothScroll();
    initHeaderShadow();
    initScrollAnimations();
    initLogoFallback();
    initLightbox();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
