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
// Build the same DM monogram as the masthead from short, extruded strokes.
function stroke(x, y, u, v, t, n) {
  return [
    mix(x, u, t),
    mix(y, v, t),
    0,
    0,
    0,
    Math.atan2(v - y, u - x),
    Math.hypot(u - x, v - y) / n + 0.025,
    0.37,
    0.59,
    0.32 + 0.48 * t,
  ];
}
function monogram(i) {
  if (i < 30) return stroke(-2.24, -1.16, -2.24, 1.16, i / 29, 30);
  if (i < 50)
    return stroke(
      -2.24,
      i < 40 ? 1.16 : -1.16,
      -1.49,
      i < 40 ? 1.16 : -1.16,
      (i % 10) / 9,
      10,
    );
  if (i < 100) {
    const a = ((i - 50) / 49 - 0.5) * Math.PI;
    return [
      -1.49 + 1.16 * cos(a),
      1.16 * sin(a),
      0,
      0,
      0,
      a + Math.PI / 2,
      0.1,
      0.37,
      0.59,
      0.55 + 0.25 * sin(a),
    ];
  }
  const nodes = [
    [-0.12, -1.16],
    [-0.12, 1.16],
    [1.14, -0.36],
    [2.4, 1.16],
    [2.4, -1.16],
  ];
  const k = Math.floor((i - 100) / 20);
  return stroke(...nodes[k], ...nodes[k + 1], (i % 20) / 19, 20);
}
function shield(i) {
  if (i >= 144) {
    const t = i - 144,
      short = t < 13;
    return [
      ...stroke(
        ...(short ? [-0.78, 0.13, -0.2, -0.45] : [-0.2, -0.45, 0.86, 0.7]),
        short ? t / 12 : (t - 13) / 22,
        short ? 13 : 23,
      ).slice(0, 2),
      0.56,
      0,
      0,
      short ? -0.785 : 0.826,
      0.11,
      0.25,
      0.14,
      1,
    ];
  }
  const x = (i / 143 - 0.5) * 3.42,
    r = Math.abs(x) / 1.71;
  const top = 2.04 - 0.59 * Math.sin((r * Math.PI) / 2),
    base = -2.04 + 1.68 * (1 - Math.sqrt(1 - r * r)) + 0.37 * r;
  return [
    x,
    (top + base) / 2,
    0.23 - 0.53 * r * r,
    0,
    0,
    0,
    0.025,
    top - base,
    0.45,
    0.1 + 0.5 * r + 0.13 * (x > 0),
  ];
}
const poses = Array.from({ length: count }, (_, i) => {
  const side = i < 90 ? -1 : 1,
    q = (i % 90) / 90;
  const sweep = 0.045 + 0.19 * q + 0.83 * q ** 8;
  const book = [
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
  ];
  const layer = Math.floor(i / 60) - 1;
  const phone = [
    layer * 0.9 + ((i % 60) / 59 - 0.5) * 1.82,
    0,
    -Math.abs(layer) * 0.6,
    0,
    -layer * 0.23,
    -layer * 0.19,
    0.033,
    3.52,
    0.21,
    0.21 + 0.48 * ((i % 60) / 60),
  ];
  return [monogram(i), shield(i), book, phone];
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
  phone = stage.querySelector(".phone");
const narrow = matchMedia("(max-width:760px)");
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
const tabs = stage.querySelectorAll(".events button");
tabs.forEach(
  (button, index) =>
    (button.onclick = () => {
      tabs.forEach((tab, i) => {
        tab.setAttribute("aria-pressed", i === index);
        phone.children[i].dataset.slot = (3 + i - index) % 3;
        phone.children[i].setAttribute("aria-hidden", i !== index);
      });
    }),
);
tabs[0].click();
function paint() {
  const index = Math.min(chapters.length - 2, Math.floor(progress)),
    part = progress - index;
  const active = Math.round(progress);
  if (active !== current) {
    current = active;
    stage.dataset.scene = active;
    page.inert = active !== 2;
    phone.inert = active !== 3;
    buttons.forEach((button, i) =>
      button.setAttribute("aria-current", i === active),
    );
    next.textContent = [
      "Enigma ↓",
      "Pustakalaya ↓",
      "MisinfoNepal ↓",
      "Project links ↓",
    ][active];
  }
  chapters.forEach((chapter, i) => {
    const d = i - progress;
    chapter.style.visibility = i === active ? "visible" : "hidden";
    chapter.style.opacity = 1 - ease((Math.abs(d) - 0.22) / 0.24);
    chapter.style.transform = "translateY(" + d * 55 + "px)";
  });
  const blend = ease((part - 0.1) / 0.8);
  const dx = narrow.matches
    ? 0
    : cos(PI * (index + blend)) * stage.clientWidth * 0.258;
  host.style.transform = "translateX(" + dx + "px)";
  const reading = ease((progress - 1.52) / 0.41);
  const news = ease((progress - 2.46) / 0.44);
  page.style.transform =
    "translate(-50%,-50%) translateX(" +
    dx +
    "px) perspective(900px) rotateY(" +
    ((1 - reading) * -70 + news * 78) +
    "deg) scale(" +
    (reading * 0.8 + 0.08) +
    ")";
  page.style.opacity = reading * (1 - news);
  phone.style.transform =
    "translateX(" +
    dx +
    "px) perspective(900px) rotateY(" +
    (1 - news) * 65 +
    "deg)";
  phone.style.opacity = news;
  host.style.opacity = 1 - 0.24 * reading - 0.76 * news;
  camera.position.z =
    Math.max(10.2, 11.4 / camera.aspect) * (1 - 0.09 * sin(PI * blend));
  const angles = [0.12, 0.08, 0.62, 0.06],
    turns = [-0.24, -0.23, -0.34, 0];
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
