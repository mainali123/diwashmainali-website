// Draw the filaments once. Only the composite moves with the camera.
export function paintLight(canvas) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  const ratio = Math.min(devicePixelRatio, 1.6, Math.sqrt(2800000 / (w * h)));
  if (
    !w ||
    !h ||
    (canvas.width === Math.round(w * ratio) &&
      canvas.height === Math.round(h * ratio))
  )
    return;
  canvas.width = Math.round(w * ratio);
  canvas.height = Math.round(h * ratio);
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  let seed = 717;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const { sin, cos, PI } = Math;
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 410; i++) {
    const t = rand(),
      p = rand(),
      angle = PI * 2 * t;
    const band = i < 310;
    const k = sin(angle) * (0.3 + 0.7 * p);
    const y = band ? 0.76 + k * 0.19 : 0.9 + k * 0.05;
    const end = band ? 0.15 + k * 0.21 : 0.49 + k * 0.08;
    ctx.beginPath();
    ctx.moveTo(-0.02 * w, y * h);
    ctx.bezierCurveTo(
      0.24 * w,
      (0.79 - k * 0.14) * h,
      0.36 * w,
      (1.1 + k * 0.19) * h,
      0.55 * w,
      (0.7 + k * 0.06) * h,
    );
    ctx.bezierCurveTo(
      0.69 * w,
      (0.36 - k * 0.23) * h,
      0.85 * w,
      (0.86 + k * 0.23) * h,
      w * 1.02,
      end * h,
    );
    const hot = i % 17 === 0;
    ctx.lineWidth = hot ? 0.95 : rand() * 0.75 + 0.25;
    ctx.strokeStyle = hot
      ? "rgba(255,189,99,.59)"
      : i % 3
        ? "rgba(255,86,12,.113)"
        : "rgba(255,176,66,.12)";
    ctx.stroke();
  }
  for (let i = 0; i < 1600; i++) {
    const x = rand(),
      y = rand();
    const strength = Math.max(0, (x - 0.28) * 1.22, y - 0.74);
    const r = rand() ** 4 * 1.15 + 0.1;
    ctx.fillStyle = "rgba(255,187,102," + rand() * strength * 0.9 + ")";
    ctx.beginPath();
    ctx.arc(x * w, y * h, r, 0, 2 * PI);
    ctx.fill();
  }
}
