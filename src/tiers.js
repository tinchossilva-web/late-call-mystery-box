// Única fuente de verdad de niveles y probabilidades. `weight` suma 100.
export const TIERS = [
  { id: 'comun', label: 'Común', name: 'Llamada perdida', weight: 62, line: 'Sonó una vez y cortó.' },
  { id: 'raro', label: 'Raro', name: 'Número oculto', weight: 26, line: 'Alguien llama y no quiere decir quién es.' },
  { id: 'epico', label: 'Épico', name: 'Larga distancia', weight: 10, line: 'Viene de lejos y llega con ruido.' },
  { id: 'secreto', label: 'Secreto', name: 'Llamada a deshora', weight: 2, line: 'La única que tenías que atender.' },
];

export const byId = Object.fromEntries(TIERS.map((t) => [t.id, t]));

/** Entero uniforme en [0, max) sin sesgo de módulo. */
export function randomInt(max) {
  const limit = Math.floor(2 ** 32 / max) * max;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf); while (buf[0] >= limit);
  return buf[0] % max;
}

export function draw(roll = randomInt(100)) {
  let acc = 0;
  for (const t of TIERS) if (roll < (acc += t.weight)) return t;
  return TIERS[0];
}

// Sin 0/O/1/I para que el código se pueda dictar.
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
export const serial = () =>
  'LC-' + Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
