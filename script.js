// ---------- Theme toggle ----------
const toggle = document.querySelector("#theme-toggle");

// On load: apply the saved theme, if any
if (localStorage.getItem("theme") === "light") {
  document.body.classList.add("light");
  toggle.textContent = "🌙";
}

function applyTheme() {
  const isLight = document.body.classList.toggle("light");
  toggle.textContent = isLight ? "🌙" : "☀️";
  localStorage.setItem("theme", isLight ? "light" : "dark");
}

toggle.addEventListener("click", () => {
  // Progressive enhancement: animate only where the browser supports it
  const canAnimate =
    document.startViewTransition &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!canAnimate) {
    applyTheme();            // older browsers and reduced-motion users: instant switch
    return;
  }

  // Where does the ripple start? The center of the button.
  const box = toggle.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;

  // How big must the circle grow to cover the whole screen?
  // The distance from the button to the FARTHEST corner.
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  // 1. Browser screenshots the page ("old"), 2. runs applyTheme, 3. screenshots again ("new")
  const transition = document.startViewTransition(applyTheme);

  // 4. Once both screenshots exist, grow a circle that reveals the new one
  transition.ready.then(() => {
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${x}px ${y}px)`,
          `circle(${radius}px at ${x}px ${y}px)`,
        ],
      },
      {
        duration: 800,
        easing: "ease-in-out",
        pseudoElement: "::view-transition-new(root)",
      }
    );
  });
});

// ---------- Scroll reveal ----------
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
    }
  });
}, { threshold: 0.15 });

document.querySelectorAll("section").forEach((s) => observer.observe(s));

// ---------- Highlight the nav link of the section being read ----------
const navLinks = document.querySelectorAll(".links a");

const spy = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      navLinks.forEach((a) =>
        a.classList.toggle("active", a.getAttribute("href") === "#" + entry.target.id)
      );
    }
  });
}, { rootMargin: "-45% 0px -50% 0px" });   // a thin "tripwire" band at mid-screen

document.querySelectorAll("main section").forEach((s) => spy.observe(s));

(() => {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const topbar = document.querySelector(".topbar");

  // ---------- Scroll progress bar ----------
  let ticking = false;
  function updateProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? window.scrollY / max : 0;
    topbar.style.setProperty("--progress", ratio.toFixed(4));
    ticking = false;
  }
  window.addEventListener("scroll", () => {
    if (!ticking) {                       // at most once per screen refresh
      ticking = true;
      requestAnimationFrame(updateProgress);
    }
  }, { passive: true });
  window.addEventListener("resize", updateProgress);
  updateProgress();

  // ---------- Eased glide between sections ----------
  // Starts gently, speeds up in the middle, settles gently at the end
  const easeInOutCubic = (t) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  let glideFrame = null;

  function glideTo(targetY, onDone) {
    cancelAnimationFrame(glideFrame);
    const startY = window.scrollY;
    const distance = targetY - startY;

    if (prefersReduced || Math.abs(distance) < 2) {
      window.scrollTo(0, targetY);        // no animation for reduced-motion users
      if (onDone) onDone();
      return;
    }

    // Longer trips take a bit longer, but never more than 1.1 seconds
    const duration = Math.min(1100, 500 + Math.abs(distance) * 0.25);
    const t0 = performance.now();

    function step(now) {
      const p = Math.min((now - t0) / duration, 1);
      window.scrollTo(0, startY + distance * easeInOutCubic(p));
      if (p < 1) {
        glideFrame = requestAnimationFrame(step);
      } else if (onDone) {
        onDone();
      }
    }
    glideFrame = requestAnimationFrame(step);
  }

  // If the visitor grabs the scroll themselves, let go immediately
  ["wheel", "touchstart", "keydown"].forEach((evt) =>
    window.addEventListener(evt, () => cancelAnimationFrame(glideFrame), { passive: true })
  );

  // ---------- Hook up every in-page link ----------
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (e) => {
      const id = link.getAttribute("href").slice(1);
      const target = id ? document.getElementById(id) : null;
      if (!target) return;

      e.preventDefault();
      const y = Math.max(0, target.offsetTop - topbar.offsetHeight - 16);

      glideTo(y, () => {
        history.pushState(null, "", "#" + id);       // the URL updates, so Back works
        target.setAttribute("tabindex", "-1");        // keyboard and screen-reader users land here too
        target.focus({ preventScroll: true });

        const heading = target.querySelector("h2");   // heading lights up on arrival
        if (heading) {
          heading.classList.add("arrive");
          setTimeout(() => heading.classList.remove("arrive"), 1400);
        }
      });
    });
  });
})();

// ---------- Magnetic button ----------
(() => {
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!fine || reduce) return;      // touchscreens and reduced-motion users skip it

  document.querySelectorAll("[data-magnetic]").forEach((btn) => {
    const label = btn.querySelector(".mag-label");
    const REACH = 80;     // how many px outside the button the pull begins
    const PULL = 0.35;    // 0 = never moves, 1 = glued to the cursor
    let tx = 0, ty = 0, near = false;

    function apply() {
      btn.style.translate = `${tx}px ${ty}px`;
      if (label) label.style.translate = `${tx * 0.4}px ${ty * 0.4}px`;  // text drifts extra
    }

    function release() {
      tx = ty = 0;
      near = false;
      btn.classList.remove("pulling");
      apply();
    }

    window.addEventListener("pointermove", (e) => {
      const r = btn.getBoundingClientRect();
      // The button is already displaced, so measure from where it would rest.
      // Otherwise it would chase its own movement and jitter.
      const dx = e.clientX - (r.left + r.width / 2 - tx);
      const dy = e.clientY - (r.top + r.height / 2 - ty);

      // Distance from the button's EDGE (not its center), so wide buttons feel fair
      const outX = Math.max(Math.abs(dx) - r.width / 2, 0);
      const outY = Math.max(Math.abs(dy) - r.height / 2, 0);

      if (Math.hypot(outX, outY) < REACH) {
        near = true;
        btn.classList.add("pulling");
        tx = dx * PULL;
        ty = dy * PULL;
        apply();
      } else if (near) {
        release();       // left the zone: spring back
      }
    });

    document.documentElement.addEventListener("mouseleave", release);
  });
})();

// ---------- Gliding pill in the menu bar ----------
(() => {
  const menu = document.querySelector(".links");
  const items = [...menu.querySelectorAll("a")];
  const wide = window.matchMedia("(min-width: 641px)");

  const pill = document.createElement("span");
  pill.className = "pill";
  pill.setAttribute("aria-hidden", "true");
  menu.append(pill);

  let rest = null;        // the link of the section being read
  let hovering = false;

  function moveTo(link, instant = false) {
    if (!link || !wide.matches) {
      pill.style.opacity = 0;
      return;
    }
    if (instant) pill.classList.add("snap");        // jump without gliding
    pill.style.setProperty("--x", link.offsetLeft + "px");
    pill.style.setProperty("--w", link.offsetWidth + "px");
    if (instant) {
      void pill.offsetWidth;                        // force the browser to apply the jump now
      pill.classList.remove("snap");
    }
    pill.style.opacity = 1;
  }

  items.forEach((a) => {
    a.addEventListener("pointerenter", () => {
      hovering = true;
      // First appearance: pop into place. Afterwards: glide from link to link.
      moveTo(a, pill.style.opacity !== "1");
    });
    a.addEventListener("pointerdown", () => moveTo(a));   // taps glide too
    a.addEventListener("focus", () => moveTo(a));         // keyboard users get it as well
  });

  menu.addEventListener("pointerleave", () => {
    hovering = false;
    moveTo(rest);                                         // drift back to the current section
  });
  menu.addEventListener("focusout", (e) => {
    if (!menu.contains(e.relatedTarget)) moveTo(rest);
  });

  // Your scroll-spy code from earlier toggles the "active" class. Watch for it.
  new MutationObserver((records) => {
    if (records.every((r) => r.target === pill)) return;  // ignore our own class changes
    rest = items.find((a) => a.classList.contains("active")) || null;
    if (!hovering) moveTo(rest);
  }).observe(menu, { attributes: true, attributeFilter: ["class"], subtree: true });

  // Widths change when fonts finish loading or the window resizes
  const resettle = () => moveTo(rest, true);
  window.addEventListener("resize", resettle);
  document.fonts.ready.then(resettle);
})();

// ---------- Origin-aware menu (phones) ----------
(() => {
  const topbar = document.querySelector(".topbar");
  const menu = document.querySelector(".links");
  const btn = document.querySelector(".menu-btn");

  function setMenu(open) {
    if (open) {
      // Measure where the button sits relative to the panel, so the panel
      // grows from THAT point instead of from its own corner.
      const b = btn.getBoundingClientRect();
      const t = topbar.getBoundingClientRect();
      const originX = b.left - t.left + b.width / 2 - menu.offsetLeft;
      menu.style.setProperty("--ox", originX + "px");
    }
    menu.classList.toggle("open", open);
    btn.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", String(open));
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }

  btn.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("click", (e) => { if (!e.target.closest(".topbar")) setMenu(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("open")) {
      setMenu(false);
      btn.focus();                                    // hand focus back, for keyboard users
    }
  });
  window.addEventListener("resize", () => { if (window.innerWidth > 640) setMenu(false); });
})();

// ---------- Skeleton handoff for card images ----------
(() => {
  document.querySelectorAll("article img").forEach((img) => {
    const wrap = document.createElement("div");
    wrap.className = "media";
    img.replaceWith(wrap);
    wrap.append(img);

    if (img.complete) {                               // already cached: no flash of skeleton
      if (img.naturalWidth === 0) wrap.classList.add("failed");
      return;
    }
    wrap.classList.add("skeleton");
    img.addEventListener("load", () => wrap.classList.remove("skeleton"), { once: true });
    img.addEventListener("error", () => {
      wrap.classList.remove("skeleton");
      wrap.classList.add("failed");
    }, { once: true });
  });
})();