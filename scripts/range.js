import * as T from "./three.min.js";
import { paintLight } from "./light.js";
const light = document.querySelector("#light");
new ResizeObserver(() => paintLight(light)).observe(light);
const links = [...document.querySelectorAll("#products article>a:first-child")];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const rendererCanvas = document.createElement("canvas");
const gl = rendererCanvas.getContext("webgl2", {
  antialias: true,
  alpha: true,
});
if (gl) start();
function start() {
  const renderer = new T.WebGLRenderer({
    canvas: rendererCanvas,
    context: gl,
    antialias: true,
    alpha: true,
  });
  renderer.setSize(560, 420, false);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-2.6, 2.6, 1.95, -1.95, 0.1, 40);
  camera.position.z = 10;
  scene.add(new T.HemisphereLight(0xfffaff, 0x9d98be, 1.6));
  for (const [x, y, z, intensity] of [
    [-4, 6, 4, 2.25],
    [3, 3, -4, 3.5],
    [5, -2, 3, 0.9],
  ]) {
    const lamp = new T.DirectionalLight(0xffffff, intensity);
    lamp.position.set(x, y, z);
    scene.add(lamp);
  }
  const models = links.map(() => new T.Group());
  function piece(group, geo, color, x, y, z) {
    const mesh = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ color, roughness: 0.27, metalness: 0.16 }),
    );
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  function box(g, color, x, y, z, w, h, d, r = 0.035) {
    return piece(g, new T.RoundedBoxGeometry(w, h, d, 3, r), color, x, y, z);
  }
  const [lock, book, news] = models;
  // Layered shield with a raised bevel and recessed keyhole.
  function relief(shape, color, scale, z, depth, bevel) {
    const geo = new T.ExtrudeGeometry(shape, {
      depth,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 5,
    });
    const part = piece(lock, geo, color, 0, 0, z);
    part.scale.set(scale, scale, 1);
  }
  const shield = new T.Shape();
  shield.moveTo(0, 1.52);
  shield.lineTo(1.33, 1.02);
  shield.lineTo(1.33, 0.22);
  shield.quadraticCurveTo(1.33, -0.98, 0, -1.62);
  shield.quadraticCurveTo(-1.33, -0.98, -1.33, 0.22);
  shield.lineTo(-1.33, 1.02);
  shield.closePath();
  relief(shield, 0x4923a7, 1, -0.34, 0.4, 0.105);
  relief(shield, 0xc2aeff, 0.96, 0.1, 0.075, 0.055);
  relief(shield, 0x6836df, 0.85, 0.2, 0.07, 0.045);
  const facet = new T.Shape();
  facet.moveTo(0, 1.52);
  facet.lineTo(1.33, 1.02);
  facet.lineTo(1.33, 0.22);
  facet.quadraticCurveTo(1.33, -0.98, 0, -1.62);
  facet.closePath();
  relief(facet, 0x5020bb, 0.85, 0.316, 0.005, 0);
  const key = new T.Shape();
  key.absarc(0, 0.27, 0.34, -1.04, Math.PI + 1.04, false);
  key.lineTo(-0.23, -0.51);
  key.lineTo(0.23, -0.51);
  key.closePath();
  relief(key, 0xdacaff, 1, 0.325, 0.045, 0.037);
  relief(key, 0x1b103f, 0.95, 0.402, 0.01, 0.008);
  // A bound volume, with individual curved leaves and a ribbon.
  for (const side of [-1, 1]) {
    const half = new T.Group();
    book.add(half);
    half.scale.x = side;
    box(half, 0x166958, 0.85, 0, -0.25, 1.78, 2.55, 0.21, 0.09);
    for (let j = 0; j < 6; j++) {
      const s = new T.Shape(),
        rise = 0.1 + j * 0.038;
      s.moveTo(0, 0);
      s.bezierCurveTo(0.44, rise, 0.91, rise, 1.59, rise * 0.52);
      s.lineTo(1.59, rise * 0.52 - 0.045);
      s.bezierCurveTo(0.91, rise - 0.045, 0.44, rise - 0.045, 0, -0.045);
      s.closePath();
      const leaf = piece(
        half,
        new T.ExtrudeGeometry(s, { depth: 2.32, bevelEnabled: false }),
        j === 5 ? 0xfff5d9 : 0xe3c797,
        0,
        1.16,
        -0.09 + j * 0.06,
      );
      leaf.rotation.x = Math.PI / 2;
    }
    for (let i = 0; i < 6; i++)
      box(
        half,
        0xc8ae85,
        0.77,
        0.56 - i * 0.22,
        0.44,
        i === 5 ? 0.72 : 1.02,
        0.043,
        0.025,
      );
  }
  box(book, 0xd9471f, 1.19, 0.19, 0.48, 0.21, 2.5, 0.045);
  box(book, 0x104840, 0, 0, -0.16, 0.23, 2.56, 0.37, 0.1);
  // Newsprint with a raised globe and latitude lines
  for (let i = 2; i >= 0; i--) {
    const g = new T.Group();
    news.add(g);
    g.rotation.z = -i * 0.13;
    g.position.set(i * 0.19 - 0.19, i * 0.075, -i * 0.19);
    box(g, 0xfff4e1, 0, 0, 0, 2.56, 2.7, 0.17, 0.1);
    if (i) continue;
    box(g, 0xd72437, 0, 1, 0.12, 2.22, 0.29, 0.095);
    box(g, 0x232e46, 0, 0.59, 0.12, 2.21, 0.085, 0.05);
    const globe = new T.Group();
    g.add(globe);
    globe.position.set(-0.58, -0.13, 0.18);
    globe.rotation.z = -0.26;
    piece(globe, new T.SphereGeometry(0.54, 36, 24), 0x1766ce, 0, 0, 0);
    for (let n = 0; n < 5; n++) {
      piece(
        globe,
        new T.TorusGeometry(0.544, 0.016, 8, 48),
        0xc7eeff,
        0,
        0,
        0,
      ).rotation.y = (n * Math.PI) / 5;
    }
    for (const y of [-0.28, 0, 0.28]) {
      piece(
        globe,
        new T.TorusGeometry(Math.sqrt(0.544 ** 2 - y ** 2), 0.016, 8, 48),
        0xc7eeff,
        0,
        y,
        0,
      ).rotation.x = Math.PI / 2;
    }
    for (let j = 0; j < 5; j++)
      box(g, 0x3c4553, 0.61, 0.29 - j * 0.216, 0.12, 1, 0.09, 0.05);
    for (const y of [-0.89, -1.1])
      box(g, 0x4c4553, 0, y, 0.12, 2.21, 0.087, 0.056);
  }
  const base = [
    [0.17, -0.4, -0.12],
    [0.47, 0.28, -0.22],
    [0.22, -0.43, 0.13],
  ];
  const states = links.map((a, i) => {
    const canvas = a.querySelector("canvas");
    canvas.width = 560;
    canvas.height = 420;
    const state = {
      ctx: canvas.getContext("2d"),
      x: 0,
      y: 0,
      z: 0,
      u: 0,
      v: 0,
      zoom: 0,
    };
    a.onpointermove = (e) => {
      if (reduced.matches || e.pointerType === "touch") return;
      const rect = a.getBoundingClientRect();
      state.u = (e.clientX - rect.left) / rect.width - 0.5;
      state.v = (e.clientY - rect.top) / rect.height - 0.5;
      state.zoom = 1;
      schedule();
    };
    a.onpointerleave = () => {
      state.u = state.v = state.zoom = 0;
      schedule();
    };
    return state;
  });
  let frame = 0;
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  const startTime = performance.now();
  rendererCanvas.addEventListener("webglcontextlost", () =>
    links.forEach((a) =>
      a.querySelector("canvas").style.removeProperty("background"),
    ),
  );
  function draw(now) {
    frame = 0;
    const scroll = reduced.matches ? 0 : Math.min(scrollY / innerHeight, 1);
    let moving = false;
    states.forEach((s, i) => {
      const intro =
        reduced.matches || scrollY
          ? 0
          : Math.max(0, 1 - Math.max(0, now - startTime - i * 85) / 780) ** 3;
      s.x += (s.u - s.x) * 0.16;
      s.y += (s.v - s.y) * 0.16;
      s.z += (s.zoom - s.z) * 0.16;
      if (
        intro ||
        Math.abs(s.zoom - s.z) + Math.abs(s.u - s.x) + Math.abs(s.v - s.y) >
          0.003
      )
        moving = true;
      const model = models[i],
        [x, y, z] = base[i];
      model.rotation.set(
        x + 0.6 * s.y + scroll * 0.38,
        y + s.x * 0.95 + intro * 1.8 + scroll * (i === 1 ? -0.75 : 0.75),
        z + intro * 0.5,
      );
      model.scale.setScalar(
        (i === 1 ? 1.04 : 0.94) + s.z * 0.07 - intro * 0.45,
      );
      scene.add(model);
      renderer.render(scene, camera);
      scene.remove(model);
      s.ctx.clearRect(0, 0, 560, 420);
      s.ctx.drawImage(rendererCanvas, 0, 0);
      s.ctx.canvas.style.background = "none";
    });
    if (moving) schedule();
  }
  addEventListener(
    "scroll",
    () => {
      if (!reduced.matches && scrollY < innerHeight * 1.25) schedule();
    },
    { passive: true },
  );
  schedule();
}
