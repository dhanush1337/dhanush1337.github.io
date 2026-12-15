// ---------- Galaxies: painted once, then spun by CSS ----------

// Random number from roughly -1 to 1, bunched near 0 (a bell curve).
// Adding three dice rolls together is a cheap way to get one.
function gauss() {
  return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
}

function drawGalaxy(canvas) {
  const g = canvas.getContext("2d");
  const S = canvas.width;
  const mid = S / 2;          // the center
  const R = S * 0.46;         // radius of the galaxy
  const arms = Number(canvas.dataset.arms) || 2;
  const hue = Number(canvas.dataset.hue) || 220;

  g.globalCompositeOperation = "lighter";   // overlapping light ADDS up, like real glow

  // Pick a random spot along one of the spiral arms.
  const place = (i) => {
    const t = Math.pow(Math.random(), 1.5);    // 0 = center, 1 = rim; bunches stars inward
    const r = t * R;
    const angle =
        (i % arms) * (Math.PI * 2 / arms)      // which arm this star belongs to
      + t * 1.7 * Math.PI                      // the twist: farther out = rotated more
      + gauss() * (0.5 - 0.28 * t);            // scatter, tighter toward the rim
    return { x: mid + Math.cos(angle) * r, y: mid + Math.sin(angle) * r, t };
  };

  // 1. Bright, warm core
  const core = g.createRadialGradient(mid, mid, 0, mid, mid, S * 0.17);
  core.addColorStop(0, "rgba(255, 246, 220, 1)");
  core.addColorStop(0.3, "rgba(255, 200, 120, 0.55)");
  core.addColorStop(1, "rgba(255, 160, 80, 0)");
  g.fillStyle = core;
  g.fillRect(0, 0, S, S);

  // 2. Soft clouds of glowing gas along the arms
  for (let i = 0; i < 280; i++) {
    const p = place(i);
    const rad = 14 + Math.random() * 26;
    const fade = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad);
    fade.addColorStop(0, `hsla(${hue}, 80%, 60%, 0.07)`);
    fade.addColorStop(1, `hsla(${hue}, 80%, 60%, 0)`);
    g.fillStyle = fade;
    g.fillRect(p.x - rad, p.y - rad, rad * 2, rad * 2);
  }

  // 3. Thousands of individual stars
  for (let i = 0; i < 5500; i++) {
    const p = place(i);
    const pink = Math.random() < 0.03;                  // rare glowing star-forming regions
    const warm = Math.random() > p.t * 1.3;             // old yellow stars near the center
    const h = warm ? 42 : hue;
    g.fillStyle = pink
      ? "hsla(330, 90%, 70%, 0.9)"
      : `hsla(${h}, 85%, ${65 + Math.random() * 25}%, ${0.35 + Math.random() * 0.5})`;
    const size = pink ? 1.8 : 0.5 + Math.random() * 1.1;
    g.fillRect(p.x, p.y, size, size);
  }
}

document.querySelectorAll("canvas.galaxy").forEach(drawGalaxy);

// ---------- Parallax: far objects drift slower than near ones ----------
const cosmosReduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!cosmosReduceMotion) {
  const layers = document.querySelectorAll(".cosmic");
  let waiting = false;

  function shift() {
    const y = window.scrollY;
    layers.forEach((el) => {
      el.style.translate = `0 ${-y * el.dataset.depth}px`;
    });
    waiting = false;
  }

  window.addEventListener("scroll", () => {
    if (!waiting) {              // at most once per screen refresh
      waiting = true;
      requestAnimationFrame(shift);
    }
  }, { passive: true });
}