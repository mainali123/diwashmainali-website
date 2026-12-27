import * as T from "./three.min.js";
const stage = document.querySelector(".stage"),
  host = stage.querySelector(".sculpture"),
  story = stage.parentElement;
const chapters = [...stage.querySelectorAll(".chapter")],
  next = stage.querySelector("#next");
const reduce = matchMedia(
  "(prefers-reduced-motion: reduce), (max-height:510px)",
);
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(30, 1, 0.1, 60);
const count = 180,
  mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial({ roughness: 0.33, metalness: 0.21 }),
    count,
  );
mesh.frustumCulled = false;
scene.add(mesh, new T.HemisphereLight(0xffffff, 0xb9bdff, 1.8));
for (const [x, y, z, power] of [
  [-4, 6, 3, 2.4],
  [3, 2, -3, 3.4],
]) {
  const light = new T.DirectionalLight(0xffffff, power);
  light.position.set(x, y, z);
  scene.add(light);
}
const canvas = document.createElement("canvas");
let renderer, ctx;
try {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true });
  if (gl)
    renderer = new T.WebGLRenderer({
      canvas,
      context: gl,
      alpha: true,
      antialias: true,
    });
} catch {}
if (!renderer) ctx = canvas.getContext("2d");
host.append(canvas);
const model = new T.Object3D(),
  color = new T.Color(),
  { sin, cos, PI } = Math;
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const mix = (x, y, t) => x + (y - x) * t;
const poses = Array.from({ length: count }, (_, i) => {
  const t = i / count,
    a = t * 2 * PI,
    side = i < 90 ? -1 : 1,
    q = (i % 90) / 90;
  const col = i % 15,
    row = Math.floor(i / 15),
    x = col - 7,
    z = row - 5.5;
  const seed = Math.abs(sin(i * 45.72));
  const high =
    0.16 +
    Math.exp(-(x * x + z * z) / 20) * (0.32 + seed ** 6 * 2.65) +
    seed * 0.35;
  const sweep = 0.045 + 0.19 * q + 0.83 * q ** 8;
  // Position, rotation, dimensions, then colour along the cobalt-to-ice ramp.
  const shapes = [
    [
      2.28 * cos(a),
      1.01 * sin(2 * a),
      1.15 * sin(a),
      a * 0.5,
      -a,
      0,
      0.044,
      1.28,
      0.83,
      0.48 + 0.46 * cos(a * 3),
    ],
    [
      side * 1.17 * cos(sweep),
      1.17 * sin(sweep) - 0.53,
      0,
      0,
      0,
      side * sweep,
      2.34,
      0.014,
      2.95,
      0.16 + 0.82 * q,
    ],
    [
      (t - 0.5) * 5.25,
      0.55 * sin(3 * PI * t),
      0.77 * cos(3 * PI * t),
      0.5 * cos(3 * PI * t),
      -0.5 + 0.95 * sin(3 * PI * t),
      0.12,
      0.017,
      1.9,
      1.26,
      0.48 + 0.47 * cos(5 * PI * t),
    ],
    [
      x * 0.31,
      high * 0.5 - 0.82,
      z * 0.31,
      0,
      0,
      0,
      0.22,
      high,
      0.23,
      0.2 + 0.72 * seed,
    ],
  ];
  const tier = Math.floor(i / 60),
    slot = i % 60;
  shapes.push([
    ((slot % 10) - 4.5) * 0.41,
    (tier - 1) * 1.05,
    (Math.floor(slot / 10) - 2.5) * 0.42,
    0,
    0,
    0,
    0.38,
    0.25,
    0.39,
    0.15 + tier * 0.32,
  ]);
  shapes.push(shapes[0]);
  return shapes;
});
const palette = [0x101b88, 0x2946ed, 0x698aff, 0xc4e6ff].map(
  (n) => new T.Color(n),
);
let entrance = 0,
  progress = 0,
  current = -1,
  pointer = 0,
  aim = 0,
  frame = 0,
  visible = true,
  previous = 0,
  time = 0;
const buttons = chapters.map((chapter, i) => {
  const button = document.createElement("button");
  button.setAttribute("aria-label", chapter.firstElementChild.textContent);
  button.onclick = () => go(i);
  stage.querySelector(".steps").append(button);
  return button;
});
function go(i) {
  if (i === chapters.length) {
    document.querySelector("#products").scrollIntoView();
    return;
  }
  if (reduce.matches) {
    progress = i;
    paint();
    return;
  }
  scrollTo({
    top:
      story.offsetTop +
      ((story.offsetHeight - stage.offsetHeight) * i) / (chapters.length - 1),
    behavior: "smooth",
  });
}
next.onclick = () => go(current + 1);
const page = stage.querySelector(".paper"),
  glyphs = stage.querySelector(".glyphs");
const narrow = matchMedia("(max-width:760px)");
const boundary = stage.querySelector(".boundary");
boundary.onclick = () => {
  const show = boundary.getAttribute("aria-pressed") !== "true";
  boundary.setAttribute("aria-pressed", show);
  boundary.textContent = (show ? "Hide" : "Show") + " illustrative boundary";
  stage.classList.toggle("show-border", show);
};
stage.querySelector(".begin").onclick = () => go(1);
page
  .querySelectorAll("button")
  .forEach(
    (b) =>
      (b.onclick = () =>
        b.setAttribute(
          "aria-pressed",
          b.getAttribute("aria-pressed") !== "true",
        )),
  );
let eventYear = 0;
const events = stage.querySelectorAll(".events button");
events.forEach(
  (b, i) =>
    (b.onclick = () => {
      eventYear = i;
      events.forEach((item, j) => item.setAttribute("aria-pressed", j === i));
      stage.querySelector("#finding").textContent = i
        ? "COVID-19 also surfaced in the archive. Changes in language captured the pandemic as it unfolded."
        : "The 2015 earthquake left a detectable signal in the language of the archive.";
      paint();
    }),
);
const slips = document.createElement("div");
slips.className = "slips";
slips.setAttribute("aria-hidden", "true");
stage.append(slips);
for (const year of [2010, 2012, 2015, 2018, 2020, 2025]) {
  const sheet = document.createElement("div");
  sheet.innerHTML = '<b lang="ne">समाचार</b><small>' + year + "</small><i></i>";
  slips.append(sheet);
}
const words = [
  "शहर",
  "घर",
  "बाटो",
  "समाचार",
  "नेपाल",
  "भाषा",
  "नगर",
  "गाउँ",
  "शब्द",
  "सीमा",
  "कथा",
  "नक्सा",
];
for (const word of words) {
  const el = document.createElement("span");
  el.textContent = word;
  glyphs.append(el);
}
function paint() {
  const index = Math.min(chapters.length - 2, Math.floor(progress)),
    part = progress - index;
  const active = Math.round(progress);
  if (active !== current) {
    current = active;
    stage.dataset.scene = active;
    page.inert = active !== 1;
    buttons.forEach((button, i) =>
      button.setAttribute("aria-current", i === active),
    );
    next.textContent = [
      reduce.matches ? "Next chapter →" : "Scroll to explore ↓",
      "The archive ↓",
      "The map ↓",
      "The engineering ↓",
      "Full circle ↓",
      "Projects ↓",
    ][active];
  }
  chapters.forEach((chapter, i) => {
    const d = i - progress;
    chapter.style.visibility = i === active ? "visible" : "hidden";
    chapter.style.opacity = 1 - ease((Math.abs(d) - 0.22) / 0.24);
    chapter.style.transform = "translateY(" + d * 55 + "px)";
  });
  const blend = ease((part - 0.1) / 0.8);
  const position = [1, -1, 1, -1, 1, 0];
  const shift = mix(position[index], position[index + 1], blend);
  const mobile = narrow.matches;
  const dx = mobile ? 0 : shift * stage.clientWidth * 0.258;
  const finale = mobile ? 0 : ease((progress - 4.12) / 0.78);
  host.style.transform =
    "translate3d(" +
    dx +
    "px," +
    finale * stage.clientHeight * 0.16 +
    "px,0) scale(" +
    (1 - finale * 0.32) +
    ")";
  const turn = ease(progress);
  const dissolve = ease((progress - 1.16) / 0.63);
  page.style.transform =
    "translate(-50%,-50%) translateX(" +
    dx +
    "px) perspective(900px) rotateY(" +
    ((1 - turn) * -17 + dissolve * 78) +
    "deg) rotateZ(" +
    ((1 - turn) * 9 - dissolve * 22) +
    "deg) scale(" +
    (1 - dissolve * 0.48 - 0.16 * (1 - turn)) +
    ")";
  page.style.opacity =
    (1 - dissolve) * (reduce.matches ? 1 : ease(entrance * 1.6));
  const spread = ease((progress - 1.13) / 0.86);
  const collapse = ease((progress - 2.12) / 0.71);
  slips.style.transform = "translateX(" + dx + "px)";
  slips.style.opacity = spread * (1 - collapse);
  Array.from(slips.children).forEach((el, i) => {
    const pos = i - 2.5,
      focus = i === (eventYear ? 4 : 2);
    const x = pos * host.clientWidth * 0.132 * spread * (1 - collapse);
    const y = sin(pos * 1.5) * host.clientWidth * 0.068 * spread;
    el.style.transform =
      "translate(-50%,-50%) translate(" +
      x +
      "px," +
      y +
      "px) rotate(" +
      pos * 6 +
      "deg) scale(" +
      (focus ? 1.2 : 0.87) +
      ") rotateX(" +
      collapse * 80 +
      "deg)";
    el.classList.toggle("selected", focus);
  });
  glyphs.style.transform = "translateX(" + dx + "px)";
  glyphs.style.opacity = spread * (1 - ease((progress - 2.12) / 0.73));
  Array.from(glyphs.children).forEach((el, i) => {
    const a = (i * PI) / 6 + spread * 0.55 + eventYear * 0.35;
    el.style.transform =
      "translate(-50%,-50%) translate(" +
      cos(a) * spread * host.clientWidth * 0.425 +
      "px," +
      sin(a) *
        spread *
        Math.min(host.clientHeight * 0.41, host.clientWidth * 0.34) +
      "px)";
  });
  host.style.opacity =
    1 - 0.64 * ease(progress) * (1 - dissolve) - 0.34 * spread * (1 - collapse);
  camera.position.z =
    Math.max(9.8, 12.7 / camera.aspect) * (1 - 0.13 * sin(PI * blend));
  const angles = [0.32, 0.56, 0.13, 0.53, 0.43, 0.32],
    turns = [-0.32, -0.38, -0.23, 0.68, -0.47, -0.32];
  mesh.rotation.set(
    mix(angles[index], angles[index + 1], blend),
    mix(turns[index], turns[index + 1], blend) +
      pointer * 0.23 +
      sin(time * 0.00042) * 0.035 +
      sin(blend * PI) * 0.74,
    0,
  );
  for (let i = 0; i < count; i++) {
    const from = poses[i][index],
      to = poses[i][index + 1],
      t = ease((part - 0.07 - (0.24 * i) / count) / 0.62);
    const v = (j) => mix(from[j], to[j], t);
    const burst =
      sin(t * PI) + (1 - ease((entrance - (i / count) * 0.28) / 0.72)) * 1.45;
    model.position.set(
      v(0) + burst * 0.56 * cos(i),
      v(1) + burst * 0.76 * sin(i * 2),
      v(2) + burst * sin(i * 0.3),
    );
    model.rotation.set(v(3) + burst * 1.2, v(4) + burst * 0.7, v(5));
    model.scale.set(v(6), v(7), v(8));
    model.updateMatrix();
    mesh.setMatrixAt(i, model.matrix);
    const k = v(9) * 3,
      n = Math.min(2, Math.floor(k));
    color.copy(palette[n]).lerp(palette[n + 1], k - n);
    mesh.setColorAt(i, color);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
  if (renderer) renderer.render(scene, camera);
  else drawFallback();
}
// Use the same geometry and camera on devices without WebGL2.
const corners = Array.from(
  { length: 8 },
  (_, i) => new T.Vector3((i & 1) - 0.5, ((i >> 1) & 1) - 0.5, (i >> 2) - 0.5),
);
function drawFallback() {
  const w = canvas.width,
    h = canvas.height,
    m = new T.Matrix4(),
    view = new T.Matrix4(),
    faces = [];
  mesh.updateMatrixWorld();
  camera.updateMatrixWorld();
  view
    .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    .multiply(mesh.matrixWorld);
  for (let i = 0; i < count; i++) {
    mesh.getMatrixAt(i, m);
    m.premultiply(view);
    mesh.getColorAt(i, color);
    const points = corners.map((v) => v.clone().applyMatrix4(m));
    for (const [j, ids] of [
      [0, 2, 3, 1],
      [4, 5, 7, 6],
      [0, 4, 6, 2],
      [1, 3, 7, 5],
      [0, 1, 5, 4],
      [2, 6, 7, 3],
    ].entries()) {
      const p = ids.map((k) => points[k]),
        [a, b, c] = p;
      if ((b.x - a.x) * (c.y - a.y) < (c.x - a.x) * (b.y - a.y)) continue;
      faces.push({
        p,
        z: (a.z + c.z) / 2,
        fill: color
          .clone()
          .multiplyScalar([0.5, 1, 0.65, 0.52, 0.4, 1.4][j])
          .getStyle(),
      });
    }
  }
  ctx.clearRect(0, 0, w, h);
  for (const face of faces.sort((a, b) => b.z - a.z)) {
    ctx.fillStyle = face.fill;
    ctx.beginPath();
    for (const v of face.p)
      ctx.lineTo(((1 + v.x) * w) / 2, ((1 - v.y) * h) / 2);
    ctx.fill();
  }
}
function resize() {
  const w = host.clientWidth,
    h = host.clientHeight,
    d = Math.min(devicePixelRatio, 1.6, Math.sqrt(920000 / (w * h)));
  if (renderer) {
    renderer.setPixelRatio(d);
    renderer.setSize(w, h, false);
  } else {
    canvas.width = w * d;
    canvas.height = h * d;
  }
  camera.aspect = w / h;
  camera.position.z = Math.max(9.5, 12.7 / camera.aspect);
  camera.updateProjectionMatrix();
  schedule();
}
function tick(now) {
  frame = 0;
  if (!visible || document.hidden) return;
  if (!reduce.matches) {
    entrance = Math.min(1, entrance + Math.min(55, now - previous) / 950);
    progress =
      (chapters.length - 1) *
      clamp(
        (scrollY - story.offsetTop) /
          Math.max(1, story.offsetHeight - stage.offsetHeight),
      );
    pointer += (aim - pointer) * 0.12;
    time += Math.min(50, now - previous);
  }
  if (reduce.matches || progress > 0.02) entrance = 1;
  previous = now;
  paint();
  if (!reduce.matches && (entrance < 1 || Math.abs(aim - pointer) > 0.002))
    schedule();
}
function schedule() {
  if (!frame) frame = requestAnimationFrame(tick);
}
addEventListener(
  "scroll",
  () => {
    if (!reduce.matches) schedule();
  },
  { passive: true },
);
stage.addEventListener("pointerleave", () => {
  aim = 0;
  schedule();
});
stage.addEventListener("pointermove", (e) => {
  if (e.pointerType === "mouse" && !reduce.matches) {
    aim = (e.clientX / innerWidth) * 2 - 1;
    schedule();
  }
});
new ResizeObserver(resize).observe(host);
new IntersectionObserver(([e]) => {
  visible = e.isIntersecting;
  schedule();
}).observe(stage);
document.addEventListener("visibilitychange", schedule);
reduce.onchange = () => {
  progress = pointer = aim = time = 0;
  schedule();
};
resize();
