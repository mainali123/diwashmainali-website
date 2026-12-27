import * as T from "./three.min.js";
const field = document.querySelector(".field"),
  main = document.querySelector("main");
const tiles = [...field.children],
  slots = [...document.querySelectorAll("#links article")];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const layout = [
  [0.615, 0.31, 0.229, -0.2],
  [0.868, 0.53, 0.245, 0.18],
  [0.585, 0.725, 0.178, 0.13],
  [0.863, 0.114, 0.085, 0.2],
  [0.45, 0.59, 0.091, -0.25],
  [0.757, 0.858, 0.088, 0.19],
  [0.975, 0.265, 0.07, -0.12],
];
const rendererCanvas = document.createElement("canvas");
const gl = rendererCanvas.getContext("webgl2", {
  alpha: true,
  antialias: true,
});
const render = gl ? start() : null;
let frame = 0,
  last = 0,
  width,
  travel,
  small,
  wall,
  floor,
  heading;
let wake = 0,
  floating = false,
  letters = [];
window.addEventListener("gravity", () => {
  if (reduced.matches) return;
  floating = !floating;
  if (floating && scrollY) {
    scrollTo({ top: 0, behavior: "instant" });
    measure();
  }
  bodies.forEach((b, i) => {
    b.vx = Math.cos(i * 2) * 210;
    b.vy = Math.sin(i * 2) * 210;
  });
  schedule();
});
slots.forEach((slot, i) => {
  slot.onpointermove = (e) => {
    const rect = slot.getBoundingClientRect();
    bodies[i].pull = (e.clientX - rect.left - rect.width / 2) * 0.14;
    schedule();
  };
  slot.onpointerleave = () => {
    bodies[i].pull = 0;
    schedule();
  };
});
function schedule() {
  wake = performance.now();
  if (!frame) frame = requestAnimationFrame(tick);
}
const bodies = tiles.map((el, i) => {
  const body = { el, i, vx: 0, vy: 0, angle: 0, held: false };
  let start,
    dragged = false;
  el.ondragstart = () => false;
  el.onpointerdown = (e) => {
    dragged = false;
    if (reduced.matches || e.pointerType === "touch" || e.button !== 0) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    start = [e.pageX, e.pageY, body.x, body.y];
    body.held = true;
    body.time = e.timeStamp;
    body.thrown = 0;
    el.style.zIndex = 9;
  };
  el.onpointermove = (e) => {
    if (!body.held) return;
    const dx = e.pageX - start[0],
      dy = e.pageY - start[1];
    if (Math.hypot(dx, dy) > 5) dragged = true;
    if (!dragged) return;
    const x = start[2] + dx,
      y = start[3] + dy;
    const rate = 1000 / Math.max(8, e.timeStamp - body.time);
    body.time = e.timeStamp;
    body.vx = clamp((x - body.x) * rate, -1600, 1600);
    body.vy = clamp((y - body.y) * rate, -1600, 1600);
    body.x = x;
    body.y = y;
    schedule();
  };
  el.onlostpointercapture = () => {
    body.held = false;
    if (performance.now() - body.time > 100) body.vx = body.vy = 0;
    else if (dragged) body.thrown = performance.now() + 340;
    el.style.zIndex = "";
    schedule();
  };
  el.onclick = (e) => {
    if (dragged && e.detail) {
      e.preventDefault();
      dragged = false;
    }
  };
  return body;
});
function measure() {
  const rect = main.getBoundingClientRect();
  letters = [];
  const range = document.createRange();
  for (const node of document.querySelector("h1").childNodes) {
    if (node.nodeType !== 3) continue;
    for (let i = 0; i < node.length; i++) {
      if (!node.data[i].trim()) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const r = range.getBoundingClientRect();
      letters.push([
        r.left + r.width / 2 - rect.left,
        r.top + r.height / 2 - rect.top,
        r.width * 0.43,
      ]);
    }
  }
  width = rect.width;
  small = innerWidth <= 760;
  const intro = (heading = document.querySelector(".intro").offsetHeight);
  floor = document.querySelector("#links").offsetTop;
  const actions = document.querySelector(".actions").getBoundingClientRect();
  wall = {
    x: actions.right - rect.left + 12,
    y: actions.bottom - rect.top + 12,
  };
  travel = small
    ? wall.y + 60
    : Math.max(intro * 0.85, floor - innerHeight * 0.56);
  bodies.forEach((b, i) => {
    const [x, y, size, angle] = layout[i],
      slot = slots[i % 3].getBoundingClientRect();
    const startSize = small
      ? Math.min(146, width * [0.29, 0.32, 0.265, 0.108, 0.108, 0.11, 0.1][i])
      : Math.min(size * width, size * intro * 1.72);
    const endSize = small
      ? Math.min(104, width * 0.24)
      : Math.min(150, width * 0.106);
    b.start = small
      ? [
          width * [0.186, 0.504, 0.823, 0.32, 0.69, 0.04, 0.94][i],
          Math.min(245, width * 0.46) *
            [0.49, 0.54, 0.47, 0.16, 0.84, 0.92, 0.12][i],
          startSize,
          angle,
        ]
      : [x * width, y * intro, startSize, angle];
    b.end =
      i < 3
        ? [
            slot.left - rect.left + (small ? width * 0.128 : endSize * 0.54),
            slot.top - rect.top + (small ? slot.height / 2 : -endSize * 0.68),
            endSize,
            0,
          ]
        : [
            width * (small ? 0.12 + (i - 3) * 0.24 : 0.67 + (i - 3) * 0.091),
            intro + (small ? -62 : width * (0.07 + 0.08 * (i % 2))),
            startSize * 0.86,
            -angle,
          ];
    b.x = b.start[0];
    b.y = b.start[1];
    b.vx = b.vy = 0;
  });
  last = 0;
  schedule();
}
// Resolve contacts in document coordinates; grabbed tiles act as moving obstacles.
function contacts() {
  for (let i = 0; i < bodies.length; i++)
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i],
        b = bodies[j],
        x = b.x - a.x,
        y = b.y - a.y;
      const d = Math.hypot(x, y) || 0.01,
        penetration = (a.size + b.size) * 0.525 - d;
      if (penetration <= 0) continue;
      const nx = x / d,
        ny = y / d;
      const impulse =
        Math.max(0, (a.vx - b.vx) * nx + (a.vy - b.vy) * ny) * 1.45;
      for (const [body, weight] of [
        [a, b.held ? -1 : -0.5],
        [b, a.held ? 1 : 0.5],
      ]) {
        if (body.held) continue;
        body.x += nx * penetration * weight;
        body.y += ny * penetration * weight;
        body.vx += nx * impulse * weight;
        body.vy += ny * impulse * weight;
      }
    }
}
function tick(now) {
  frame = 0;
  const dt = Math.min(0.04, (now - last) / 1000),
    snap = !last || reduced.matches;
  last = now;
  const progress = clamp(scrollY / Math.max(1, travel), 0, 1);
  let moving = false;
  for (const b of bodies) {
    let p = clamp((progress - (b.i % 3) * 0.045) / 0.9, 0, 1);
    if (small) p = scrollY > Math.min(210, width * 0.44) ? 1 : 0;
    if (reduced.matches) p = scrollY > travel * 0.4 ? 1 : 0;
    const t = p * p * (3 - 2 * p);
    const [x, y, size, angle] = b.start.map((v, j) => v + (b.end[j] - v) * t);
    b.size = size;
    b.tx = x + Math.sin(p * Math.PI) * (b.i % 2 ? 1 : -1) * width * 0.085;
    if (!small && y < wall.y + size * 0.56)
      b.tx = Math.max(b.tx, wall.x + size * 0.56);
    // On narrow screens the controls span the page. Re-enter above the
    // destination instead of covering the controls during the crossing.
    if (small && p !== b.landed) {
      b.x = x;
      b.y = y - (p ? 72 : 20);
      b.vx = 0;
      b.vy = 0;
    }
    b.landed = p;
    b.ty = y;
    if (!small && !reduced.matches && b.pull) {
      b.tx += b.pull * t;
      b.ty -= 12 * t;
    }
    b.angle = angle + Math.sin(p * Math.PI * 2) * 0.38;
    if (snap) {
      b.x = b.tx;
      b.y = y;
      b.vx = b.vy = 0;
    }
  }
  for (let step = 0; step < 4 && !snap; step++) {
    const h = dt / 4;
    for (const b of bodies) {
      if (b.held) continue;
      const free = floating && !progress;
      if (free || now < b.thrown) {
        const radius = b.size * 0.46;
        const bottom = small ? Math.min(245, width * 0.46) : heading;
        if (free) b.y = clamp(b.y, radius, bottom - radius);
        if ((b.x <= radius && b.vx < 0) || (b.x >= width - radius && b.vx > 0))
          b.vx *= -0.88;
        if ((b.y <= radius && b.vy < 0) || (b.y >= bottom - radius && b.vy > 0))
          b.vy *= -0.88;
        for (const [x, y, r] of letters) {
          const dx = b.x - x,
            dy = b.y - y,
            d = Math.hypot(dx, dy) || 1;
          if (d >= r + radius) continue;
          const k = Math.min(0, (b.vx * dx + b.vy * dy) / d);
          b.vx -= (1.85 * k * dx) / d;
          b.vy -= (1.85 * k * dy) / d;
          b.x += (dx * (r + radius - d)) / d;
          b.y += (dy * (r + radius - d)) / d;
        }
      } else {
        b.vx += ((b.tx - b.x) * 150 - 16 * b.vx) * h;
        b.vy += ((b.ty - b.y) * 150 - 16 * b.vy) * h;
      }
      const before = b.y;
      b.x += b.vx * h;
      b.y += b.vy * h;
      // The top of the project heading acts as a temporary shelf.
      const shelf = heading - b.size * 0.5;
      if (
        !small &&
        progress < 0.69 &&
        b.x < width * 0.54 &&
        before <= shelf &&
        b.y > shelf
      ) {
        b.y = shelf;
        b.vy *= -0.54;
        b.vx += 120;
      }
    }
    contacts();
  }
  for (const b of bodies) {
    const { el, size, i } = b;
    b.x = clamp(b.x, size * 0.42, width - size * 0.42);
    b.y = clamp(b.y, size * 0.39, floor + innerHeight);
    const tilt = b.angle + clamp(b.vx * 0.00045, -0.45, 0.45);
    el.style.width = el.style.height = size + "px";
    el.style.transform =
      "translate3d(" +
      (b.x - size / 2) +
      "px," +
      (b.y - size / 2) +
      "px,0) rotate(" +
      tilt +
      "rad)";
    el.style.visibility = "visible";
    if (
      !b.held &&
      Math.hypot(b.vx, b.vy) > 1.5 &&
      (now - wake < 1800 || (floating && !progress))
    )
      moving = true;
    if (i < 3 && render && !gl.isContextLost()) {
      const turn =
        (reduced.matches ? 0 : progress * 3.9) +
        tilt +
        clamp(b.vy * 0.00045, -0.75, 0.75);
      if (b.prev === undefined || Math.abs(turn - b.prev) > 0.008) {
        render(i, turn, progress);
        b.prev = turn;
      }
    }
  }
  if (moving) frame = requestAnimationFrame(tick);
}
new ResizeObserver(measure).observe(main);
window.addEventListener("resize", measure);
window.addEventListener("scroll", schedule, { passive: true });
reduced.onchange = measure;
measure();
function start() {
  document.documentElement.classList.add("has-3d");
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
  // Analytic studio reflections keep the three finishes independent of environment textures.
  function lacquer(base, edge) {
    return new T.ShaderMaterial({
      uniforms: {
        bodyTint: { value: new T.Color(base) },
        edgeTint: { value: new T.Color(edge) },
      },
      vertexShader: `varying vec3 N;
        void main(){N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform vec3 bodyTint,edgeTint;
        varying vec3 N;
        float softbox(float d,float size){return exp(-d*d/size);}
        void main(){
          vec3 n=normalize(N),r=reflect(vec3(0.,0.,-1.),n);
          float rim=pow(1.-abs(n.z),2.);
          float light=dot(n,normalize(vec3(-.65,.85,.45)))*.5+.5;
          vec3 dye=mix(bodyTint,edgeTint,smoothstep(-.72,.95,n.x+.58*n.y));
          vec3 c=dye*(.08+1.18*light*light);
          c+=dye*softbox(r.y+.55*r.x-.26,.026)*1.4;
          c+=mix(dye,vec3(1.),.64)*softbox(r.y-.35*r.x-.62,.009)*1.05;
          c+=edgeTint*softbox(r.y-.23*r.x+.72,.025)*1.1;
          c+=vec3(.9,.85,1.)*softbox(r.x+.84,.002)*.74;
          c+=vec3(.28,.36,.5)*softbox(r.y+.16*sin(4.*r.x)+.15,.0015); c+=rim*(edgeTint+.38);
          c=c/(.93+.43*c);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    });
  }
  const models = tiles.slice(0, 3).map(() => new T.Group());
  const [knot, fold, orbit] = models;
  // A closed trefoil, a helicoid of pages, and a vortex of independent rings.
  knot.add(
    new T.Mesh(
      new T.TorusKnotGeometry(1.01, 0.36, 240, 48, 2, 3),
      lacquer(0x4831fd, 0xff67dc),
    ),
  );
  const leaf = new T.RoundedBoxGeometry(2.36, 0.068, 1.48, 2, 0.033);
  const gold = lacquer(0xe4490a, 0xffab32);
  for (let i = 0; i < 25; i++) {
    const t = i / 24 - 0.5;
    const page = new T.Mesh(leaf, gold);
    page.position.y = t * 2.26;
    page.rotation.y = t * 2.94;
    fold.add(page);
  }
  const ring = new T.TorusGeometry(1.04, 0.066, 16, 96);
  const glass = lacquer(0x0859ed, 0x35ffdf);
  for (let i = 0; i < 22; i++) {
    const theta = (i * Math.PI) / 11;
    const arc = new T.Mesh(ring, glass);
    arc.position.set(
      0.66 * Math.cos(theta),
      0.66 * Math.sin(theta),
      0.17 * Math.sin(3 * theta),
    );
    arc.rotation.set(0, 0, theta);
    arc.rotateX(0.91);
    orbit.add(arc);
  }
  const base = [
    [0.27, -0.22, 0.23],
    [0.42, 0.26, -0.43],
    [0.47, -0.24, 0.18],
  ];

  const contexts = tiles
    .slice(0, 3)
    .map((el) => el.querySelector("canvas").getContext("2d"));
  rendererCanvas.addEventListener("webglcontextrestored", () => {
    bodies.forEach((b) => (b.prev = undefined));
    schedule();
  });
  return (i, turn, p) => {
    const model = models[i],
      [x, y, z] = base[i];
    model.rotation.set(
      x + 0.34 * Math.sin(turn),
      y + turn * (i === 1 ? -0.75 : 1),
      z + turn * 0.33,
    );
    model.scale.setScalar(0.94);
    if (i === 1)
      fold.children.forEach(
        (page, j) =>
          (page.rotation.y =
            (j / 24 - 0.5) * (2.94 + Math.sin(p * Math.PI) * 3.4)),
      );
    scene.add(model);
    renderer.render(scene, camera);
    scene.remove(model);
    const ctx = contexts[i];
    ctx.clearRect(0, 0, 560, 420);
    ctx.drawImage(rendererCanvas, 0, 0);
    ctx.canvas.style.background = "none";
  };
}
