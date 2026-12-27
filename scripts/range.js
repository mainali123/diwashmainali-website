import { paintLight } from "./light.js";
import { Matrix4 } from "./three.min.js";
const get = (s) => document.querySelector(s);
const stage = get(".stage"),
  scenes = [...document.querySelectorAll(".scene")],
  panels = [...stage.children];
const light = document.createElement("canvas");
light.className = "light";
light.setAttribute("aria-hidden", "true");
const demo = get(".console"),
  verify = get(".verify"),
  reader = get(".paper");
for (let i = 0; i < 47; i++) {
  const bar = document.createElement("i");
  bar.style.height =
    12 + Math.abs(Math.sin(i * 0.27) * Math.cos(i * 5)) * 84 + "%";
  bar.style.animationDelay = i * 9 + "ms";
  get(".graph").append(bar);
}
verify.onclick = () => {
  const allowed = demo.classList.toggle("allowed");
  demo.querySelector(".box").textContent = allowed ? "✓" : "";
  demo.querySelector(".verdict").textContent = allowed
    ? "Verified · Reset"
    : "Verify visitor";
  demo.querySelector(".log span").textContent = allowed ? "Allow" : "Challenge";
};
for (const [key, cls] of [
  [".tone", "cool"],
  [".type", "large"],
]) {
  const b = get(key);
  b.onclick = () =>
    b.setAttribute("aria-pressed", reader.classList.toggle(cls));
}
const lines = [...reader.querySelectorAll(".passage button")];
lines.forEach(
  (line) =>
    (line.onclick = () => {
      line.setAttribute(
        "aria-pressed",
        line.getAttribute("aria-pressed") !== "true",
      );
      const n = lines.filter(
        (l) => l.getAttribute("aria-pressed") === "true",
      ).length;
      reader.querySelector(".saved").textContent =
        n + " highlight" + (n === 1 ? "" : "s");
    }),
);
const tabs = [...document.querySelectorAll(".tabs button")];
tabs.forEach(
  (b, i) =>
    (b.onclick = () => {
      tabs.forEach((tab, j) => {
        tab.setAttribute("aria-pressed", j === i);
        panels[2].children[j].dataset.slot = (3 + j - i) % 3;
      });
    }),
);
tabs[0].click();

// Transform real DOM interfaces in camera space so text and controls stay native.
const compact = matchMedia("(max-width:800px)"),
  reduced = matchMedia("(prefers-reduced-motion: reduce)");
const copies = panels.map((panel) => {
  const clone = panel.cloneNode(true);
  clone.inert = true;
  clone.setAttribute("aria-hidden", "true");
  return clone;
});
// x, y, depth, yaw, roll, scale and opacity for each shot
const shots = [
  [
    [-0.14, 0.06, 24, 0.22, -0.105, 0.79, 1],
    [0.09, -0.11, -82, -0.23, 0.16, 0.86, 1],
    [0.32, 0.09, 60, -0.25, 0.12, 0.76, 1],
  ],
  [
    [0, -0.04, 0, 0, 0, 1, 1],
    [0.26, -0.3, -320, -0.7, 0.32, 0.66, 0],
    [0.52, 0.3, -180, -0.65, 0.27, 0.7, 0],
  ],
  [
    [-0.44, 0.48, -320, 0.75, -0.32, 0.6, 0],
    [0, 0, 0, 0, 0, 1, 1],
    [0.38, -0.32, -240, -0.3, 0.45, 0.68, 0],
  ],
  [
    [-0.35, 0.28, -290, 0.44, 0, 0.55, 0],
    [-0.2, -0.6, -260, 0.8, -0.3, 0.65, 0],
    [0, 0, 0, 0, 0, 1, 1],
  ],
];
const transform = new Matrix4(),
  rotation = new Matrix4();
let frame = 0,
  anchors = [],
  width,
  height,
  items,
  aimX = 0,
  aimY = 0,
  mouseX = 0,
  mouseY = 0;
function layout() {
  if (compact.matches) scenes[0].append(stage);
  else if (stage.parentElement !== get("#story")) get("#story").prepend(stage);
  items = compact.matches ? copies : panels;
  panels.forEach((panel, i) => {
    if (compact.matches) {
      scenes[i + 1].append(panel);
      panel.removeAttribute("style");
      panel.inert = false;
      for (const img of panel.querySelectorAll("img")) img.style.opacity = "";
    }
  });
  stage.replaceChildren(light, ...items);
  measure();
}
function measure() {
  paintLight(light);
  width = stage.clientWidth;
  height = stage.clientHeight;
  anchors = scenes.map(
    (s) =>
      s.getBoundingClientRect().top + scrollY + (s.offsetHeight - height) / 2,
  );
  request();
}
function request() {
  if (!frame) frame = requestAnimationFrame(render);
}
function render() {
  frame = 0;
  const y = scrollY;
  mouseX += (aimX - mouseX) * 0.14;
  mouseY += (aimY - mouseY) * 0.14;
  if (Math.abs(aimX - mouseX) + Math.abs(aimY - mouseY) > 0.003) request();
  let k = 0;
  if (!compact.matches) while (k < 2 && y >= anchors[k + 1]) k++;
  let t = compact.matches
    ? 0
    : Math.max(
        0,
        Math.min(1, (y - anchors[k]) / (anchors[k + 1] - anchors[k])),
      );
  // Hold the current product steady while its controls are in reach.
  t = Math.max(0, Math.min(1, (t - 0.16) / 0.68));
  t = reduced.matches ? Math.round(t) : t * t * (3 - 2 * t);
  const intro = k === 0 ? 1 - t : 0;
  const path = k + t;
  const drift = reduced.matches ? 0 : 1;
  light.style.transform =
    "translate3d(" +
    -mouseX * drift * 14 +
    "px," +
    drift * (mouseY * 12 - Math.sin(path * 2.2) * height * 0.11) +
    "px,0) scale(" +
    (1 + path * 0.14) +
    ")";
  light.style.opacity = 0.53 + intro * 0.47;
  light.style.filter =
    path > 1 ? "hue-rotate(" + (path - 1) * 95 + "deg)" : "none";
  items.forEach((panel, i) => {
    const [x, v, z, yaw, roll, size, opacity] = shots[k][i].map(
      (a, j) => a + (shots[k + 1][i][j] - a) * t,
    );
    const factor = compact.matches ? 0.88 : 1;
    const drift = intro * (reduced.matches ? 0 : 1);
    transform
      .makeRotationY(yaw + drift * mouseX * 0.08)
      .multiply(rotation.makeRotationX(-mouseY * drift * 0.06))
      .multiply(rotation.makeRotationZ(roll));
    transform.scale({ x: size * factor, y: size * factor, z: size * factor });
    transform.setPosition(
      (x + drift * mouseX * 0.016) * width,
      (v + drift * mouseY * 0.013) * height,
      z,
    );
    panel.style.transform = "matrix3d(" + transform.elements.join(",") + ")";
    panel.style.opacity = Math.min(1, opacity * 1.95);
    panel.style.zIndex = Math.round(1000 + z);
    panel.inert =
      compact.matches || opacity < 0.75 || (intro > 0.48 && i !== 0);
    panel.style.visibility = opacity < 0.005 ? "hidden" : "visible";
    if (i === 2)
      for (const img of panel.children)
        img.style.opacity = img.dataset.slot === "0" ? 1 : 1 - intro;
  });
}
addEventListener(
  "scroll",
  () => {
    if (!compact.matches) request();
  },
  { passive: true },
);
addEventListener("pointermove", (e) => {
  if (compact.matches || reduced.matches || scrollY > height) return;
  aimX = (e.clientX / innerWidth) * 2 - 1;
  aimY = (e.clientY / innerHeight) * 2 - 1;
  request();
});
compact.onchange = layout;
reduced.onchange = request;
layout();
if (!reduced.matches && scrollY === 0 && !location.hash) {
  light.animate(
    [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }],
    { duration: 1150, easing: "cubic-bezier(.2,.72,.3,1)" },
  );
  items.forEach((panel, i) => {
    const x = [-18, 28, 105][i],
      y = [105, -125, 65][i];
    panel.animate(
      [
        {
          translate: x + "px " + y + "px",
          rotate: (i - 1) * 18 + "deg",
          scale: ".7",
          opacity: 0,
        },
        { translate: "0px 0px", rotate: "0deg", scale: "1", opacity: 1 },
      ],
      {
        duration: 900,
        delay: [120, 0, 230][i],
        fill: "backwards",
        easing: "cubic-bezier(.18,.8,.18,1)",
      },
    );
  });
}
const observer = new ResizeObserver(measure);
[stage, ...scenes].forEach((el) => observer.observe(el));

// On small screens the stack is a preview. Its controls live in the full demos.
stage.addEventListener("click", () => {
  if (compact.matches) scenes[1].scrollIntoView();
});
