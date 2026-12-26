import { Vector3, Matrix4 } from "./three.min.js";

// A small axonometric study of a temple square. Coordinates are in model units.
const city = document.querySelector("#city");
const canvas = document.createElement("canvas");
canvas.style.cssText = "width:100%;height:100%;display:block";
city.append(canvas);
const c = canvas.getContext("2d");
const ink = "#214b9c",
  paper = "#faf9f5",
  shade = "#d9e3f4";
const matrix = new Matrix4(),
  point = new Vector3();
const project = ([x, y, z]) => {
  point.set(x, y, z).applyMatrix4(matrix);
  return [point.x, point.y];
};
function path(vertices, fill = null, width = 0.85) {
  c.beginPath();
  for (const v of vertices) c.lineTo(...project(v));
  if (fill) {
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }
  c.lineWidth = width;
  c.stroke();
}
function ring(x, y, z, w, d = w) {
  return [
    [x - w, y, z - d],
    [x + w, y, z - d],
    [x + w, y, z + d],
    [x - w, y, z + d],
  ];
}
function walls(bottom, top, front = paper, side = shade) {
  for (const i of [1, 2])
    path(
      [bottom[i], bottom[i + 1], top[i + 1], top[i]],
      i === 1 ? side : front,
    );
}
function box(x, y, z, w, d, h, front = paper, side = shade) {
  const top = ring(x, y + h, z, w, d);
  walls(ring(x, y, z, w, d), top, front, side);
  path(top, paper);
}
function windows(x, y, z, w, d, n) {
  for (const side of [false, true]) {
    const half = side ? d : w;
    const count = side ? Math.max(2, Math.round((n * d) / w)) : n;
    const at = (u, v) => (side ? [x + w, y + v, z + u] : [x + u, y + v, z + d]);
    for (let i = 0; i < count; i++) {
      const mid = ((2 * i + 1) * half) / count - half,
        s = (half / count) * 0.53;
      path(
        [at(mid - s, 0), at(mid + s, 0), at(mid + s, 8), at(mid - s, 8)],
        side ? ink : shade,
        0.65,
      );
      path([at(mid, 0), at(mid, 8)], null, 0.65);
      path([at(mid - s, 5), at(mid + s, 5)], null, 0.65);
    }
  }
}
function house(x, z, w, d, n) {
  box(x, 0, z, w, d, 16 * n);
  for (let i = 0; i < n; i++) {
    windows(x, i * 16 + 3, z, w, d, Math.round(w / 5));
    box(x, i * 16 + 14, z, w + 1, d + 1, 1);
  }
  const y = n * 16;
  box(x, y, z, w + 2, d + 2, 2);
  box(x - w * 0.32, y + 2, z - d * 0.4, w * 0.48, d * 0.4, 9);
  box(x - w * 0.32, y + 11, z - d * 0.4, w * 0.48 + 1, d * 0.4 + 1, 1);
  box(x + w * 0.5, y + 2, z + d * 0.28, 4, 4, 7, ink, ink);
  path(
    [
      [x, y + 2, z],
      [x, y + 25, z],
    ],
    null,
    0.7,
  );
}
function roof(y, w, t, h) {
  const outer = ring(0, y, 0, w),
    inner = ring(0, y + h, 0, t);
  const middle = ring(0, y + h * 0.23, 0, w * 0.64 + t * 0.36);
  for (const p of outer) p[1] += 3;
  walls(ring(0, y - 1, 0, w), outer, ink, ink);
  walls(outer, middle);
  walls(middle, inner);
  const mix = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f);
  for (const side of [1, 2]) {
    for (let i = 1; i < w * 0.8; i++) {
      const f = i / (w * 0.8),
        line = [outer, middle, inner].map((r) => mix(r[side], r[side + 1], f));
      path(line, null, side === 1 ? 0.95 : 0.52);
    }
  }
  path(inner, paper);
}
function temple() {
  for (let i = 0; i < 7; i++) box(0, i * 4, 0, 55 - i * 4, 55 - i * 4, 4);
  let y = 28;
  for (const [w, h, b, t] of [
    [27, 33, 44, 23],
    [21, 25, 36, 17],
    [15, 21, 28, 11],
    [10, 16, 21, 2],
  ]) {
    box(0, y, 0, w, w, h, shade, ink);
    windows(0, y + 5, 0, w, w, Math.ceil(w / 4));
    for (let i = -w; i <= w; i += w / 2) {
      box(i, y, w + 2, 1, 1, h);
      path(
        [
          [i, y + h - 11, w + 2],
          [i, y + h, w + 11],
        ],
        null,
        1.8,
      );
      path(
        [
          [w, y + h - 11, i],
          [w + 11, y + h, i],
        ],
        null,
        1.8,
      );
    }
    box(0, y + h - 4, 0, w + 4, w + 4, 2);
    y += h;
    roof(y, b, t, 18);
    y += 18;
  }
  for (let j = 0; j < 5; j++)
    box(0, y + j * 3, 0, 4 - j * 0.65, 4 - j * 0.65, 2);
  path(
    [
      [0, y + 12, 0],
      [0, y + 30, 0],
      [1, y + 12, 0],
    ],
    ink,
  );
}
const blocks = [
  [-125, -18, 22, 18, 3],
  [-86, -51, 16, 20, 4],
  [-46, -87, 20, 14, 3],
  [0, -92, 19, 17, 3],
  [45, -83, 20, 18, 4],
  [83, -58, 15, 17, 3],
  [119, -34, 17, 19, 3],
  [-119, 25, 17, 20, 2],
  [-82, 9, 18, 19, 3],
  [68, -22, 11, 12, 2],
  [107, 9, 22, 17, 3],
  [149, 10, 16, 17, 2],
  [-72, 54, 20, 17, 2],
  [129, 55, 17, 15, 2],
];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let angle = 0,
  target = 0,
  frame = 0,
  visible = true;
function draw() {
  frame = 0;
  if (!visible) return;
  angle += 0.16 * (target - angle);
  const yaw = 0.56 + angle;
  const a = Math.cos(yaw),
    b = Math.sin(yaw);
  matrix.set(a, 0, -b, 0, b * 0.39, -0.92, a * 0.39, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  c.setTransform(
    canvas.width / 420,
    0,
    0,
    canvas.height / 300,
    canvas.width * 0.52,
    canvas.height * 0.71,
  );
  c.clearRect(-230, -230, 460, 340);
  c.strokeStyle = ink;
  c.lineJoin = "round";
  for (let j = -8; j <= 8; j++) {
    const l = 160 - Math.abs(j) * 10;
    path(
      [
        [-l, 0, j * 12],
        [l, 0, j * 12],
      ],
      null,
      0.32,
    );
    path(
      [
        [j * 14, 0, -l * 0.69],
        [j * 14, 0, l * 0.69],
      ],
      null,
      0.32,
    );
  }
  const order = blocks.map((row) => [row[0] * b + row[1] * a, row]);
  order.push([0, null]);
  for (const [, row] of order.sort(([x], [y]) => x - y))
    row ? house(...row) : temple();
  if (Math.abs(target - angle) > 0.0007) schedule();
}
function schedule() {
  if (!frame && visible) frame = requestAnimationFrame(draw);
}
let pointer = 0;
function update() {
  target = reduced.matches
    ? 0
    : pointer * 0.07 + Math.min(1, Math.max(0, scrollY / innerHeight)) * 0.24;
  schedule();
}
city.addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch" || reduced.matches) return;
  const rect = city.getBoundingClientRect();
  pointer = (2 * (e.clientX - rect.left)) / rect.width - 1;
  update();
});
city.addEventListener("pointerleave", () => {
  pointer = 0;
  update();
});
reduced.onchange = update;
addEventListener(
  "scroll",
  () => {
    if (visible && !reduced.matches) update();
  },
  { passive: true },
);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  if (visible) update();
}).observe(city);
new ResizeObserver(() => {
  canvas.width = Math.round(city.clientWidth * Math.min(2, devicePixelRatio));
  canvas.height = Math.round((canvas.width * 300) / 420);
  schedule();
}).observe(city);
