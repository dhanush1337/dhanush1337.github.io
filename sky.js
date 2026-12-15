const canvas = document.querySelector("#sky");
const ctx = canvas.getContext("2d");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isLight = () => document.body.classList.contains("light");

let w = 0, h = 0;
let stars = [];
let birds = [];
const meteors = [];

// ---------- Setup ----------
function setup() {
  const dpr = window.devicePixelRatio || 1;
  w = window.innerWidth;
  h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineWidth = 2;
  ctx.lineCap = "round";

  const count = Math.min(250, Math.floor((w * h) / 6000));
  stars = Array.from({ length: count }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: Math.random() * 1.2 + 0.3,
    phase: Math.random() * Math.PI * 2,
    speed: Math.random() * 0.03 + 0.01,
  }));

  const birdCount = Math.max(4, Math.min(9, Math.floor(w / 180)));
  birds = Array.from({ length: birdCount }, makeBird);
}

// ---------- Stars (dark theme) ----------
function drawStars(dt) {
  ctx.fillStyle = "#e6edf3";
  for (const s of stars) {
    s.phase += s.speed * dt;
    ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(s.phase));
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------- Shooting stars (dark theme) ----------
function spawnMeteor() {
  meteors.push({
    x: w * (0.3 + Math.random() * 0.9),
    y: -20,
    angle: Math.PI * (0.70 + Math.random() * 0.1),
    speed: 9 + Math.random() * 6,
    len: 90 + Math.random() * 90,
  });
}

function drawMeteors(dt) {
  for (let i = meteors.length - 1; i >= 0; i--) {
    const m = meteors[i];
    m.x += Math.cos(m.angle) * m.speed * dt;
    m.y += Math.sin(m.angle) * m.speed * dt;

    const tx = m.x - Math.cos(m.angle) * m.len;
    const ty = m.y - Math.sin(m.angle) * m.len;

    const g = ctx.createLinearGradient(m.x, m.y, tx, ty);
    g.addColorStop(0, "rgba(255, 255, 255, 0.95)");
    g.addColorStop(1, "rgba(120, 190, 255, 0)");
    ctx.strokeStyle = g;
    ctx.beginPath();
    ctx.moveTo(m.x, m.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    if (m.x < -m.len || m.y > h + m.len) meteors.splice(i, 1);
  }
}

// ---------- Birds (light theme) ----------
function makeBird() {
  const size = 7 + Math.random() * 9;            // wingspan in px
  return {
    x: Math.random() * w,
    y: h * (0.08 + Math.random() * 0.4),         // upper half of the sky
    size,
    speed: 0.5 + size * 0.07,                    // bigger = closer = faster
    phase: Math.random() * Math.PI * 2,          // where in the wing beat
    flap: 0.12 + Math.random() * 0.06,           // wing-beat speed
    bob: Math.random() * Math.PI * 2,            // gentle up-and-down drift
  };
}

function drawBirds(dt) {
  ctx.strokeStyle = "#1e3a4c";
  for (const b of birds) {
    b.x += b.speed * dt;
    b.phase += b.flap * dt;
    b.bob += 0.02 * dt;

    // Flew off the right edge? Re-enter from the left at a new height
    if (b.x > w + 40) {
      b.x = -40;
      b.y = h * (0.08 + Math.random() * 0.4);
    }

    const y = b.y + Math.sin(b.bob) * 6;
    const flap = Math.sin(b.phase) * b.size * 0.55;   // wing tips swing up and down

    ctx.globalAlpha = 0.45 + (b.size / 16) * 0.5;     // small birds look farther away
    ctx.lineWidth = 1 + b.size / 10;

    // Two curves meeting at the body make the classic bird "M" shape
    ctx.beginPath();
    ctx.moveTo(b.x - b.size, y - flap);
    ctx.quadraticCurveTo(b.x - b.size * 0.4, y - b.size * 0.45, b.x, y);
    ctx.quadraticCurveTo(b.x + b.size * 0.4, y - b.size * 0.45, b.x + b.size, y - flap);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.lineWidth = 2;    // restore, because the meteors rely on it
}

// ---------- Draw whichever scene matches the theme ----------
function render(dt) {
  ctx.clearRect(0, 0, w, h);
  if (isLight()) {
    drawBirds(dt);
  } else {
    drawStars(dt);
    if (meteors.length < 3 && Math.random() < 0.006 * dt) spawnMeteor();
    drawMeteors(dt);
  }
}

// ---------- Animation loop ----------
let last = performance.now();

function frame(now) {
  const dt = Math.min((now - last) / 16.67, 3);
  last = now;
  render(dt);
  requestAnimationFrame(frame);
}

// ---------- Start ----------
setup();
if (reduceMotion) {
  render(0);   // a still picture, no movement
  // With no animation loop, redraw when the theme class changes
  new MutationObserver(() => render(0))
    .observe(document.body, { attributes: true, attributeFilter: ["class"] });
} else {
  requestAnimationFrame(frame);
}

window.addEventListener("resize", () => {
  const widthChanged = window.innerWidth !== w;
  const bigHeightChange = Math.abs(window.innerHeight - h) > 150;
  if (!widthChanged && !bigHeightChange) return;
  setup();
  if (reduceMotion) render(0);
});