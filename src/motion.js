// Curva de la cinta: arranca casi quieta, pega el tirón y se queda sin aire.
export const CURVE = [0.14, 0.0, 0.1, 1];
export const DURATION = 7600;

const poly = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;

function invert(a, b, v) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (poly(a, b, mid) < v) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Progreso (0..1) para un tiempo normalizado: igual a cubic-bezier() de CSS. */
export const ease = (x, [x1, y1, x2, y2] = CURVE) => poly(y1, y2, invert(x1, x2, x));
/** Inversa: en qué momento se alcanza un progreso dado. */
export const timeAt = (y, [x1, y1, x2, y2] = CURVE) => poly(x1, x2, invert(y1, y2, y));

/** Instantes (ms) en que el borde de cada ítem cruza la aguja, entre dos posiciones. */
export function crossings(from, to, duration = DURATION) {
  const out = [];
  for (let edge = Math.ceil(from); edge <= Math.floor(to); edge++) {
    out.push(timeAt((edge - from) / (to - from)) * duration);
  }
  return out;
}
