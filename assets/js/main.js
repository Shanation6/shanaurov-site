/**
 * ГЕОРГИЙ ШАНАУРОВ — ОСНОВНОЙ СКРИПТ
 * Прогрессивное улучшение: весь контент доступен без JS и без GSAP.
 * Анимации — GSAP + ScrollTrigger (локальные файлы в assets/vendor).
 */

const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE_POINTER = window.matchMedia("(pointer: fine)").matches;

document.addEventListener("DOMContentLoaded", () => {
  initStarfield();
  initMobileMenu();
  initFaqAccordion();
  initScrollSpy();
  initCurrentYear();
  initBackToTop();
  initHeaderState();
  initAnimations();
});

/* ==========================================================================
   ЗВЁЗДНОЕ ПОЛЕ (canvas): мерцание, параллакс при скролле, редкие метеоры
   ========================================================================== */
function initStarfield() {
  const canvas = document.getElementById("starfield");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let stars = [];
  let meteors = [];
  let width = 0;
  let height = 0;
  let dpr = 1;
  let running = false;
  let nextMeteorAt = 0;

  function buildStars() {
    const isMobile = window.innerWidth < 768;
    const count = Math.min(isMobile ? 110 : 230, Math.floor((width * height) / (isMobile ? 6500 : 8500)));
    stars = [];
    for (let i = 0; i < count; i++) {
      const layer = [0.12, 0.3, 0.55][i % 3];
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.4 + Math.random() * (layer > 0.4 ? 1.3 : 0.8),
        layer,
        baseAlpha: 0.25 + Math.random() * 0.6,
        twinkleSpeed: 0.4 + Math.random() * 1.4,
        phase: Math.random() * Math.PI * 2,
        tint: Math.random() < 0.12 ? "157, 176, 255" : Math.random() < 0.06 ? "78, 225, 193" : "237, 241, 250"
      });
    }
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildStars();
    if (REDUCED_MOTION) drawStatic();
  }

  function drawStatic() {
    ctx.clearRect(0, 0, width, height);
    for (const s of stars) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${s.tint}, ${s.baseAlpha})`;
      ctx.fill();
    }
  }

  function spawnMeteor(now) {
    const startX = width * (0.25 + Math.random() * 0.7);
    meteors.push({
      x: startX,
      y: -20,
      vx: -(2.4 + Math.random() * 2.2),
      vy: 2.6 + Math.random() * 2,
      life: 1,
      born: now
    });
    nextMeteorAt = now + 6000 + Math.random() * 7000;
  }

  function frame(now) {
    if (!running) return;
    ctx.clearRect(0, 0, width, height);
    const scrollY = window.scrollY || 0;
    const t = now / 1000;

    for (const s of stars) {
      const alpha = s.baseAlpha * (0.62 + 0.38 * Math.sin(t * s.twinkleSpeed + s.phase));
      let y = (s.y - scrollY * s.layer) % height;
      if (y < 0) y += height;
      ctx.beginPath();
      ctx.arc(s.x, y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${s.tint}, ${alpha.toFixed(3)})`;
      ctx.fill();
    }

    if (now >= nextMeteorAt && meteors.length < 2) spawnMeteor(now);
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.x += m.vx;
      m.y += m.vy;
      m.life -= 0.012;
      if (m.life <= 0 || m.y > height + 60 || m.x < -80) {
        meteors.splice(i, 1);
        continue;
      }
      const tailX = m.x - m.vx * 16;
      const tailY = m.y - m.vy * 16;
      const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
      grad.addColorStop(0, `rgba(237, 241, 250, ${(0.85 * m.life).toFixed(3)})`);
      grad.addColorStop(1, "rgba(237, 241, 250, 0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();
    }

    requestAnimationFrame(frame);
  }

  function start() {
    if (running || REDUCED_MOTION) return;
    running = true;
    nextMeteorAt = performance.now() + 3500;
    requestAnimationFrame(frame);
  }
  function stop() { running = false; }

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 150);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  resize();
  start();
}

/* ==========================================================================
   ШАПКА: состояние при скролле + прогресс-бар
   ========================================================================== */
function initHeaderState() {
  const header = document.querySelector(".site-header");
  const bar = document.getElementById("scroll-progress-bar");
  if (!header || !bar) return;

  let ticking = false;
  function update() {
    ticking = false;
    const scrollY = window.scrollY || 0;
    header.classList.toggle("is-scrolled", scrollY > 8);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(scrollY / max, 1) : 0})`;
  }
  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
}

/* ==========================================================================
   МОБИЛЬНОЕ МЕНЮ (ARIA, Escape, блокировка скролла)
   ========================================================================== */
function initMobileMenu() {
  const toggleBtn = document.getElementById("mobile-menu-toggle");
  const mobileMenu = document.getElementById("mobile-menu");
  if (!toggleBtn || !mobileMenu) return;
  const navLinks = mobileMenu.querySelectorAll("a");

  function setMenuState(isOpen) {
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
    mobileMenu.setAttribute("aria-hidden", String(!isOpen));
    mobileMenu.classList.toggle("is-open", isOpen);
    toggleBtn.setAttribute("aria-label", isOpen ? "Закрыть меню" : "Открыть меню");
    document.body.style.overflow = isOpen ? "hidden" : "";
  }

  toggleBtn.addEventListener("click", () => {
    setMenuState(toggleBtn.getAttribute("aria-expanded") !== "true");
  });
  navLinks.forEach((link) => link.addEventListener("click", () => setMenuState(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && toggleBtn.getAttribute("aria-expanded") === "true") {
      setMenuState(false);
      toggleBtn.focus();
    }
  });
}

/* ==========================================================================
   FAQ: аккуратный single-open поверх нативного <details>
   ========================================================================== */
function initFaqAccordion() {
  const faqItems = document.querySelectorAll(".faq-item");
  faqItems.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (item.open) {
        faqItems.forEach((other) => {
          if (other !== item && other.open) other.open = false;
        });
      }
    });
  });
}

/* ==========================================================================
   SCROLLSPY: подсветка активного пункта навигации
   ========================================================================== */
function initScrollSpy() {
  const sections = document.querySelectorAll("section[id]");
  const navLinks = document.querySelectorAll(".desktop-nav .nav-link");
  if (!sections.length || !navLinks.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute("id");
        navLinks.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
        });
      }
    });
  }, { rootMargin: "-20% 0px -60% 0px", threshold: 0 });

  sections.forEach((section) => observer.observe(section));
}

function initCurrentYear() {
  const yearEl = document.getElementById("current-year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
}

function initBackToTop() {
  document.querySelectorAll('a[href="#top"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, left: 0, behavior: REDUCED_MOTION ? "auto" : "smooth" });
      if (window.history && window.history.pushState) {
        window.history.pushState(null, "", window.location.pathname + window.location.search);
      }
    });
  });
}

/* ==========================================================================
   GSAP: входная хореография hero + scroll-анимации
   ========================================================================== */
function initAnimations() {
  if (REDUCED_MOTION || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  /* --- Hero: появление при загрузке --- */
  const heroTl = gsap.timeline({ defaults: { ease: "power3.out" } });
  heroTl
    .from('[data-hero="badge"]', { y: 24, opacity: 0, duration: 0.7 })
    .from(".hero-line-inner", { yPercent: 115, duration: 1.05, stagger: 0.14, ease: "power4.out" }, "-=0.4")
    .from('[data-hero="desc"]', { y: 28, opacity: 0, duration: 0.8 }, "-=0.65")
    .from('[data-hero="actions"]', { y: 24, opacity: 0, duration: 0.7 }, "-=0.55")
    .from('[data-hero="tags"]', { y: 16, opacity: 0, duration: 0.6 }, "-=0.5")
    .from('[data-hero="visual"]', { scale: 0.88, opacity: 0, duration: 1.15 }, "-=0.9")
    .from('[data-hero="hint"]', { opacity: 0, duration: 0.8 }, "-=0.5");

  /* --- Универсальные reveal-анимации --- */
  gsap.utils.toArray("[data-reveal]").forEach((el) => {
    const dir = el.getAttribute("data-reveal");
    const vars = { opacity: 0, duration: 0.95, ease: "power3.out" };
    if (dir === "left") vars.x = -64;
    else if (dir === "right") vars.x = 64;
    else vars.y = 44;
    vars.scrollTrigger = { trigger: el, start: "top 86%", once: true };
    gsap.from(el, vars);
  });

  /* --- Стаггер-группы (карточки цен, принципы, FAQ) --- */
  gsap.utils.toArray("[data-stagger]").forEach((group) => {
    gsap.from(group.children, {
      y: 36,
      opacity: 0,
      duration: 0.8,
      stagger: 0.1,
      ease: "power3.out",
      scrollTrigger: { trigger: group, start: "top 84%", once: true }
    });
  });

  /* --- Параллакс скриншотов внутри браузерных фреймов --- */
  gsap.utils.toArray("[data-parallax]").forEach((img) => {
    gsap.fromTo(img,
      { yPercent: -7, scale: 1.12 },
      {
        yPercent: 7,
        scale: 1.12,
        ease: "none",
        scrollTrigger: {
          trigger: img.closest(".browser-frame"),
          start: "top bottom",
          end: "bottom top",
          scrub: 0.6
        }
      }
    );
  });

  /* --- Линия процесса: заполнение по скроллу (горизонталь / вертикаль) --- */
  const mm = gsap.matchMedia();
  mm.add("(min-width: 769px)", () => {
    gsap.fromTo("#process-line-fill", { scaleX: 0 }, {
      scaleX: 1,
      ease: "none",
      scrollTrigger: { trigger: "#process-track", start: "top 78%", end: "bottom 45%", scrub: 0.5 }
    });
  });
  mm.add("(max-width: 768px)", () => {
    gsap.fromTo("#process-line-fill", { scaleY: 0 }, {
      scaleY: 1,
      ease: "none",
      scrollTrigger: { trigger: "#process-track", start: "top 75%", end: "bottom 55%", scrub: 0.5 }
    });
  });
  gsap.from("[data-step]", {
    y: 30,
    opacity: 0,
    duration: 0.75,
    stagger: 0.14,
    ease: "power3.out",
    scrollTrigger: { trigger: "#process-track", start: "top 82%", once: true }
  });

  /* --- Параллакс туманностей --- */
  gsap.to(".nebula-a", { yPercent: 22, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 1.2 } });
  gsap.to(".nebula-b", { yPercent: -16, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 1.6 } });
  gsap.to(".nebula-c", { yPercent: 12, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 1 } });

  /* --- Магнитные кнопки и 3D-tilt карточек: только точный курсор --- */
  if (FINE_POINTER) {
    document.querySelectorAll("[data-magnetic]").forEach((btn) => {
      const xTo = gsap.quickTo(btn, "x", { duration: 0.4, ease: "power3.out" });
      const yTo = gsap.quickTo(btn, "y", { duration: 0.4, ease: "power3.out" });
      btn.addEventListener("pointermove", (e) => {
        const rect = btn.getBoundingClientRect();
        xTo((e.clientX - rect.left - rect.width / 2) * 0.18);
        yTo((e.clientY - rect.top - rect.height / 2) * 0.28);
      });
      btn.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
    });

    document.querySelectorAll("[data-tilt]").forEach((card) => {
      const frame = card.querySelector(".browser-frame");
      if (!frame) return;
      const rXTo = gsap.quickTo(frame, "rotationX", { duration: 0.5, ease: "power3.out" });
      const rYTo = gsap.quickTo(frame, "rotationY", { duration: 0.5, ease: "power3.out" });
      const yTo = gsap.quickTo(frame, "y", { duration: 0.5, ease: "power3.out" });
      gsap.set(frame, { transformPerspective: 1100 });
      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        rXTo(-py * 4.5);
        rYTo(px * 5.5);
        yTo(-6);
      });
      card.addEventListener("pointerleave", () => { rXTo(0); rYTo(0); yTo(0); });
    });
  }

  window.addEventListener("load", () => ScrollTrigger.refresh());
}