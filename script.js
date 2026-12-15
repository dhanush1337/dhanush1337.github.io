// ---------- Theme toggle ----------
const toggle = document.querySelector("#theme-toggle");

// On load: apply the saved theme, if any
if (localStorage.getItem("theme") === "light") {
  document.body.classList.add("light");
  toggle.textContent = "🌙";
}

toggle.addEventListener("click", () => {
  const isLight = document.body.classList.toggle("light");
  toggle.textContent = isLight ? "🌙" : "☀️";
  localStorage.setItem("theme", isLight ? "light" : "dark");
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