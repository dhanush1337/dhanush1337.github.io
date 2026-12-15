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