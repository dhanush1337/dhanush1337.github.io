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