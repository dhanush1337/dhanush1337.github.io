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