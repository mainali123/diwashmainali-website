import { PerspectiveCamera, Vector3, Matrix4 } from "./three.min.js";
const canvas = document.querySelector("header canvas"),
  ctx = canvas.getContext("2d");
const motion = document.querySelector("#motion"),
  reduce = matchMedia("(prefers-reduced-motion: reduce)");
const header = canvas.parentElement;
const copy = header.querySelector(".copy");
const camera = new PerspectiveCamera(60, 1, 0.1, 100);
const projection = new Matrix4();
const point = new Vector3();
const horizon = document.createElement("div");
horizon.className = "horizon";
canvas.after(horizon);
let w,
  h,
  scale,
  stars,
  layers = [],
  paused = reduce.matches,
  visible = true,
  frame,
  offset = 0,
  tilt = 0,
  target = 0,
  pitch = 0,
  previous = 0,
  elapsed = 0,
  progress = 0;
const depth = [9, 5.2, 3.3];
const focal = Math.sqrt(3) / 2;
const { sin, abs } = Math;
let seed;
function random() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
// Integer hash keeps the surface deterministic without trigonometry per vertex.
function val(i, j) {
  let n = Math.imul(i, 374761393) + Math.imul(j, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function noise(x, z) {
  const a = Math.floor(x),
    b = Math.floor(z),
    u = x - a,
    v = z - b;

  return (
    (1 - v) * ((1 - u) * val(a, b) + u * val(a + 1, b)) +
    v * ((1 - u) * val(a, b + 1) + u * val(a + 1, b + 1))
  );
}
// Project each ridge once and retain the illuminated contour lines for parallax.
let generation = 0;
async function ridge(layer, version) {
  let start = performance.now();
  const sheet = document.createElement("canvas");
  sheet.className = "ridge";
  sheet.setAttribute("aria-hidden", "true");
  sheet.width = (w + 80) * scale;
  sheet.height = h * 0.58 * scale;
  const c = sheet.getContext("2d");
  c.scale(scale, scale);
  c.translate(40, -h * 0.42);
  const camera = new PerspectiveCamera(60, w / h, 0.1, 50);
  const projection = new Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  );
  const point = new Vector3(),
    cols = Math.min(950, Math.ceil(w / 1.8) + 60),
    rows = layer === 1 ? 108 : 48;
  const peak = (x, p, width) => Math.max(0, 1 - abs(x - p) / width);
  for (let j = 0; j < rows; j++) {
    if (performance.now() - start > 6) {
      if (globalThis.scheduler?.yield) await scheduler.yield();
      else await new Promise((resolve) => setTimeout(resolve, 0));
      if (version !== generation) return null;
      start = performance.now();
    }
    const depth = j / rows,
      distance = 6 - depth * 2.2;
    const dots = [];
    c.beginPath();
    for (let i = 0; i <= cols; i++) {
      const x = (i / cols - 0.5) * 1.24;
      const t = (x * 6) / distance,
        z = depth * 3 + layer * 8;
      let rough = 0;
      for (let f = 6; f < 500; f *= 2)
        rough += (noise(t * f, z * f * 0.12) - 0.5) * Math.pow(6 / f, 0.78);
      const height = [
        0.13 * peak(t, -0.27, 0.24) + 0.11 * peak(t, 0.2, 0.24) + 0.055 * rough,
        0.265 * peak(t, -0.39, 0.33) +
          0.295 * peak(t, 0.36, 0.29) +
          0.105 * peak(t, 0.15, 0.18) +
          0.095 * rough,
        0.12 * peak(t, -0.27, 0.4) + 0.18 * peak(t, 0.48, 0.45) + 0.09 * rough,
      ][layer];
      const y = 0.3 + layer * 0.066 - height + depth * 0.14;
      point
        .set(((x * 6 * w) / h) * 1.1547, -y * 6 * 1.1547, -distance)
        .applyMatrix4(projection);
      const px = ((point.x + 1) * w) / 2,
        py = ((1 - point.y) * h) / 2;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
      dots.push([px, py]);
    }
    c.lineTo(w + 80, h * 2);
    c.lineTo(-80, h * 2);
    c.closePath();
    c.fillStyle = ["#42291d", "#170f0e", "#0b0b0e"][layer];
    c.fill();
    c.strokeStyle =
      "rgba(255,163,75," + (layer === 1 ? 0.47 : 0.31) * (1 - depth) + ")";
    c.lineWidth = 0.7;
    c.stroke();
    for (const [x, y] of dots) {
      if (random() < 0.52) continue;
      c.fillStyle = "#ffcc83";
      c.globalAlpha = random() * (1 - depth);
      const r = random() * 1.8;
      c.fillRect(x, y, r, r);
    }
    c.globalAlpha = 1;
  }
  return sheet;
}
async function setup() {
  const width = canvas.clientWidth,
    height = canvas.clientHeight;
  if (!width || !height || (width === w && height === h)) return;
  w = width;
  h = height;
  seed = 143;
  scale = Math.min(devicePixelRatio, 2, Math.sqrt(2400000 / (w * h)));
  const skyScale = Math.min(scale, 1.25);
  canvas.width = w * skyScale;
  canvas.height = h * skyScale;
  ctx.setTransform(skyScale, 0, 0, skyScale, 0, 0);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  stars = Array.from(
    { length: Math.min(440, Math.round((w * h) / 3250)) },
    () => {
      const z = 2.4 + random() * 11;
      return {
        x: ((random() - 0.5) * camera.aspect * z) / focal,
        y: ((0.5 - random() * 0.84) * z) / focal,
        z: -z,
        r: random() ** 4 * 0.97 + 0.28,
        phase: random() * 6.28,
      };
    },
  );
  const version = ++generation;
  const next = [];
  for (let i = 0; i < depth.length; i++) {
    const layer = await ridge(i, version);
    if (!layer || version !== generation) return;
    next.push(layer);
  }
  layers.forEach((layer) => layer.remove());
  layers = next;
  horizon.after(...layers);
  dispatchEvent(new Event("terrainready"));
  render(0);
}
let dark = document.documentElement.classList.contains("dark");
function render(dt) {
  const follow = 1 - Math.exp(-dt / 120);
  offset += (target - offset) * follow;
  tilt += (pitch - tilt) * follow;
  progress = paused ? 0 : Math.min(1, Math.max(0, scrollY / h));
  const travel = progress * (2 - progress);
  // A short push through the valley. Each painted plane stays anchored at its base.
  camera.position.set(
    offset * Math.min(0.082, 125 / h),
    tilt * 0.036,
    -travel * 1.25,
  );
  camera.updateMatrixWorld();
  projection.multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  );
  layers.forEach((layer, i) => {
    const distance = depth[i];
    point.set(0, 0, -distance).applyMatrix4(projection);
    const zoom = distance / (distance + camera.position.z);
    const dx =
      (point.x * h * camera.aspect) / 2 + sin(elapsed * 0.00034 + i) * 1.8;
    const dy = (-point.y * h) / 2 + travel * h * (0.21 - 0.045 * i);
    layer.style.transform =
      "translate3d(" + dx + "px," + dy + "px,0) scale(" + zoom + ")";
  });
  copy.style.transform = "translate3d(0," + progress * h * 0.22 + "px,0)";
  copy.style.opacity = Math.max(0, 1.25 - progress * 4.5);
  copy.style.pointerEvents = progress > 0.275 ? "none" : "";

  horizon.style.opacity = travel;
  horizon.style.transform = "translate3d(0," + -travel * h * 0.06 + "px,0)";
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = dark ? "#ffe0b4" : "#975315";
  for (const star of stars) {
    point
      .set(star.x, star.y + sin(elapsed * 0.00045 + star.phase) * 0.02, star.z)
      .applyMatrix4(projection);
    const x = ((point.x + 1) * w) / 2,
      y = ((1 - point.y) * h) / 2 + progress * h * 0.34;
    if (x < 0 || x > w || y > h || y < 0) continue;
    const radius = (star.r * star.z) / (star.z - camera.position.z);
    ctx.globalAlpha = 0.48 + 0.32 * sin(star.phase + elapsed * 0.001);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (travel > 0.01) sunrise(travel);
}
// The sun rises out of the valley as the camera approaches. Two tilted
// orbits share its center, with ascending nodes at different angles.
function sunrise(travel) {
  const cx = w / 2 - offset * 6,
    cy = h * (0.88 - 0.28 * travel);
  const radius = Math.min(w * 0.068, h * 0.057) * (0.65 + travel * 0.35);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = Math.min(1, travel * 1.6);
  const sun = ctx.createLinearGradient(0, -radius, 0, radius);
  sun.addColorStop(0, dark ? "#fff3c5" : "#ea973b");
  sun.addColorStop(1, dark ? "#ff9b42" : "#c45322");
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  for (const direction of [-1, 1]) {
    const angle = direction * (0.26 + travel * 0.32);
    const major = radius * (direction === 1 ? 3.6 : 2.7);
    const minor = major * 0.23;
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.ellipse(0, 0, major, minor, 0, 0, Math.PI * 2);
    ctx.strokeStyle = dark ? "#ffc17a70" : "#98420070";
    ctx.lineWidth = 0.8;
    ctx.stroke();
    const phase = direction * (elapsed * 0.0004 + travel * 4);
    ctx.beginPath();
    ctx.arc(Math.cos(phase) * major, sin(phase) * minor, 2.3, 0, Math.PI * 2);
    ctx.fillStyle = dark ? "#ffe7a3" : "#ad5613";
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
function tick(now) {
  const dt = Math.min(50, now - previous);
  // Reserve full refresh rate for input. Idle starlight changes slowly.
  if (
    dt >= 32 ||
    Math.abs(target - offset) + Math.abs(pitch - tilt) > 0.003 ||
    Math.abs(scrollY / h - progress) > 0.0001
  ) {
    previous = now;
    elapsed += dt;
    render(dt);
  }
  frame = requestAnimationFrame(tick);
}
function sync() {
  cancelAnimationFrame(frame);
  document.documentElement.classList.toggle("motion-off", paused);
  motion.hidden = false;
  motion.textContent = paused ? "▷" : "Ⅱ";
  motion.setAttribute(
    "aria-label",
    paused ? "Play animations" : "Pause animations",
  );
  if (paused) {
    target = pitch = offset = tilt = 0;
  }
  if (!visible || document.hidden) return;
  render(0);
  previous = performance.now();
  if (!paused) frame = requestAnimationFrame(tick);
}
motion.onclick = () => {
  paused = !paused;
  sync();
};
reduce.onchange = () => {
  paused = reduce.matches;
  sync();
};
header.addEventListener("pointermove", (e) => {
  if (paused || e.pointerType === "touch") return;
  target = (e.clientX / w) * 2 - 1;
  pitch = ((e.clientY + scrollY) / h) * 2 - 1;
});
header.addEventListener("pointerleave", () => {
  target = pitch = 0;
});
addEventListener("themechange", () => {
  dark = document.documentElement.classList.contains("dark");
  render(0);
});
document.addEventListener("visibilitychange", sync);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  sync();
}).observe(header);
let timer;
new ResizeObserver(() => {
  clearTimeout(timer);
  timer = setTimeout(setup, 140);
}).observe(header);
setup();
sync();
