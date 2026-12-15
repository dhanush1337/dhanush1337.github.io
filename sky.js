const canvas = document.querySelector("#sky");
const ctx = canvas.getContext("2d");   // the "pen" we draw with
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let w = 0, h = 0;
let stars = [];
const meteors = [];

// ---------- Setup: size the canvas and scatter the stars ----------
function setup() {
  const dpr = window.devicePixelRatio || 1;   // phones pack 2-3 pixels per CSS pixel
  w = window.innerWidth;
  h = window.innerHeight;
  canvas.width = w * dpr;      // real pixel size, so it stays sharp on phones
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);   // lets us keep drawing in CSS pixels

  ctx.fillStyle = "#e6edf3";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";

  // Fewer stars on small screens keeps phones smooth
  const count = Math.min(250, Math.floor((w * h) / 6000));
  stars = Array.from({ length: count }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: Math.random() * 1.2 + 0.3,               // radius
    phase: Math.random() * Math.PI * 2,         // where in its twinkle cycle
    speed: Math.random() * 0.03 + 0.01,         // how fast it twinkles
  }));
}

// ---------- Stars ----------
function drawStars(dt) {
  for (const s of stars) {
    s.phase += s.speed * dt;
    ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(s.phase));   // fades in and out
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------- Shooting stars ----------
function spawnMeteor() {
  meteors.push({
    x: w * (0.3 + Math.random() * 0.9),
    y: -20,
    angle: Math.PI * (0.70 + Math.random() * 0.1),   // heading down and to the left
    speed: 9 + Math.random() * 6,
    len: 90 + Math.random() * 90,                    // tail length
  });
}

function drawMeteors(dt) {
  for (let i = meteors.length - 1; i >= 0; i--) {
    const m = meteors[i];
    m.x += Math.cos(m.angle) * m.speed * dt;
    m.y += Math.sin(m.angle) * m.speed * dt;

    // The tail is the head's position minus the direction times the length
    const tx = m.x - Math.cos(m.angle) * m.len;
    const ty = m.y - Math.sin(m.angle) * m.len;

    // A gradient from bright white to transparent makes the streak fade
    const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
    g.addColorStop(0, "rgba(255, 255, 255, 0.95)");
    g.addColorStop(1, "rgba(120, 190, 255, 0)");
    ctx.strokeStyle = g;
    ctx.beginPath();
    ctx.moveTo(m.x, m.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    // Remove it once it has left the screen
    if (m.x < -m.len || m.y > h + m.len) meteors.splice(i, 1);
  }
}

// ---------- The animation loop ----------
let last = performance.now();

function frame(now) {
  const dt = Math.min((now - last) / 16.67, 3);   // 1 = one frame at 60fps
  last = now;

  ctx.clearRect(0, 0, w, h);
  drawStars(dt);

  if (meteors.length < 8 && Math.random() < 0.02 * dt) spawnMeteor();
  drawMeteors(dt);

  requestAnimationFrame(frame);   // "call me again before the next screen refresh"
}

// ---------- Start ----------
setup();
if (reduceMotion) {
  drawStars(0);                    // static stars, no movement
} else {
  requestAnimationFrame(frame);
}

window.addEventListener("resize", () => {
  // Phones fire "resize" when the address bar hides on scroll. Ignore those small
  // height changes, or the stars would be regenerated and flicker mid-scroll.
  const widthChanged = window.innerWidth !== w;
  const bigHeightChange = Math.abs(window.innerHeight - h) > 150;
  if (!widthChanged && !bigHeightChange) return;
  setup();
  if (reduceMotion) drawStars(0);
});