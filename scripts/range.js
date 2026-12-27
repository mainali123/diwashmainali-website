import * as T from "./three.min.js";
import { paintLight } from "./light.js";
const light = document.querySelector("#light");
new ResizeObserver(() => paintLight(light)).observe(light);
const links = [...document.querySelectorAll("#products article>a:first-child")];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const showcase = document.querySelector(".showcase");
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
let distance = 1,
  limit = 0;
function measure() {
  const rect = showcase.getBoundingClientRect();
  limit = scrollY + rect.bottom;
  distance = Math.max(1, limit - innerHeight * 0.23);
}
new ResizeObserver(measure).observe(document.body);
measure();
const rendererCanvas = document.createElement("canvas");
const gl = rendererCanvas.getContext("webgl2", {
  antialias: true,
  alpha: true,
});
if (gl) start();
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
          c+=rim*(edgeTint+.38);
          c=c/(.93+.43*c);
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    });
  }
  const models = links.map(() => new T.Group());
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
    const drag = { x: 0, y: 0, vx: 0, vy: 0 };
    state.drag = drag;
    let start,
      dragged = false;
    canvas.onpointerdown = (e) => {
      dragged = false;
      if (reduced.matches || e.button !== 0 || e.pointerType === "touch")
        return;
      e.preventDefault();
      start = { x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onlostpointercapture = () => {
      start = null;
      schedule();
    };
    canvas.ondragstart = () => false;
    a.onclick = (e) => {
      if (dragged && e.detail && e.target === canvas) {
        e.preventDefault();
        dragged = false;
      }
    };
    a.onpointermove = (e) => {
      if (reduced.matches || e.pointerType === "touch") return;
      const rect = a.getBoundingClientRect();
      state.u = clamp((e.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5);
      state.v = clamp((e.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5);
      state.zoom = 1;
      if (start) {
        const x = e.clientX - start.x,
          y = e.clientY - start.y;
        if (Math.hypot(x, y) > 6) dragged = true;
        if (dragged) {
          drag.x = clamp(x, -110, 110);
          drag.y = clamp(y, -70, 60);
          drag.vx = drag.vy = 0;
        }
      }
      schedule();
    };
    state.held = () => !!start;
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
  reduced.addEventListener("change", schedule);
  const startTime = performance.now();
  rendererCanvas.addEventListener("webglcontextlost", () =>
    links.forEach((a) =>
      a.querySelector("canvas").style.removeProperty("background"),
    ),
  );
  rendererCanvas.addEventListener("webglcontextrestored", schedule);
  let last = startTime,
    position = 0,
    speed = 0;
  function draw(now) {
    frame = 0;
    if (gl.isContextLost()) return;
    const dt = clamp((now - last) / 1000, 0.001, 0.04);
    last = now;
    const target = reduced.matches ? 0 : clamp(scrollY / distance, 0, 1);
    // Critically damped camera with independent spring returns for dragging.
    const error = position - target;
    const step = (speed + 14 * error) * dt;
    position = target + (error + step) * Math.exp(-14 * dt);
    speed = (speed - 14 * step) * Math.exp(-14 * dt);
    if (reduced.matches) {
      position = speed = 0;
    }
    const scroll = position;
    let moving = Math.abs(position - target) + Math.abs(speed) > 0.002;
    light.style.transform =
      "translateY(" + scroll * innerHeight * 0.055 + "px)";
    light.style.opacity = 1 - clamp(scroll * 2, 0, 1);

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
      const drag = s.drag;
      if (!s.held()) {
        for (const key of ["x", "y"]) {
          const v = "v" + key;
          drag[v] += -drag[key] * 175 * dt;
          drag[v] *= Math.exp(-10 * dt);
          drag[key] += drag[v] * dt;
          if (Math.abs(drag[key]) + Math.abs(drag[v]) > 0.1) moving = true;
        }
      }
      const pulse = Math.sin(scroll * Math.PI);
      const kick = clamp(speed, -2, 2);
      const small = innerWidth <= 760;
      const dx = drag.x + (small ? 0 : (1 - i) * pulse * 15);
      const dy =
        drag.y +
        (small ? 5 : 15) * (kick * 0.55 - pulse * (i === 1 ? 1.5 : 0.6));
      s.ctx.canvas.style.translate = small ? "none" : dx + "px " + dy + "px";
      s.ctx.canvas.style.scale = small ? 1 : 1 + pulse * 0.16;
      const model = models[i],
        [x, y, z] = base[i];
      model.rotation.set(
        x + 0.6 * s.y + scroll * 1.1 + drag.y * 0.014,
        y +
          s.x * 0.95 +
          intro * 1.8 +
          scroll * (i === 1 ? -3.6 : 3.9) +
          drag.x * 0.014,
        z + intro * 0.5 + kick * 0.19 + scroll * (i - 1) * 1.4,
      );
      model.scale.setScalar(
        (small ? pulse * 0.06 : 0) + (i === 1 ? 0.94 : 1.01) + s.z * 0.07 - intro * 0.45,
      );
      if (i === 1)
        fold.children.forEach((page, j) => {
          page.rotation.y = (j / 24 - 0.5) * (2.94 + s.z * 1.3 + pulse * 3.6);
        });
      if (i === 2) orbit.rotation.z += s.z * 0.52 + scroll * 4.2;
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
      if (!reduced.matches && scrollY < limit) schedule();
    },
    { passive: true },
  );
  schedule();
}
