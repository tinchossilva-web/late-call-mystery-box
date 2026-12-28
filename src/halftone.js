/** Dibuja una trama de puntos a 45°. `field(u, v)` devuelve 0..1 con u, v en -1..1. */
export function halftone(ctx, w, h, cell, color, field) {
  ctx.fillStyle = color;
  ctx.beginPath();
  const size = Math.min(w, h) / 2;
  const half = cell / 2;
  for (let row = 0, y = 0; y < h + cell; row++, y += half) {
    for (let x = row % 2 ? half : 0; x < w + cell; x += cell) {
      const r = Math.min(1, Math.max(0, field((x - w / 2) / size, (y - h / 2) / size))) * cell * 0.52;
      if (r < 0.35) continue;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, 7);
    }
  }
  ctx.fill();
}

/** Esfera iluminada desde arriba a la izquierda. */
export const sphere = (radius = 0.8, lx = -0.5, ly = -0.6) => (u, v) => {
  const d = Math.hypot(u, v) / radius;
  if (d > 1) return 0;
  const z = Math.sqrt(1 - d * d);
  const lz = Math.sqrt(1 - lx * lx - ly * ly);
  return 0.1 + 0.9 * Math.max(0, (u / radius) * lx + (v / radius) * ly + z * lz);
};

/** Ondas de señal que se apagan hacia afuera. */
export const rings = (n = 4, radius = 0.95) => (u, v) => {
  const d = Math.hypot(u, v) / radius;
  return d > 1 ? 0 : (0.5 + 0.5 * Math.cos(d * n * Math.PI * 2)) * (1 - d * 0.7);
};
