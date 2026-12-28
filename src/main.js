import { TIERS, byId, draw, randomInt, serial } from './tiers.js';
import { CURVE, DURATION, crossings } from './motion.js';
import { scheduleTicks, setSound, stopSound, unlock } from './audio.js';
import { halftone, rings, sphere } from './halftone.js';
import { code39 } from './barcode.js';
import { share } from './share.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* modo privado */ } },
};

/* ---------- Trama: se dibuja una sola vez por nivel ---------- */

const ART = {
  comun: ['#6f757c', (u, v) => Math.max(0, 0.42 - Math.hypot(u, v - 0.1) * 0.42)],
  raro: ['#ffffff', sphere(0.82)],
  epico: ['#08090a', sphere(0.86, 0.5, 0.55)],
  secreto: ['#08090a', rings(3, 1)],
};

function paintArt() {
  const size = 440;
  for (const [id, [color, field]] of Object.entries(ART)) {
    const c = Object.assign(document.createElement('canvas'), { width: size, height: size });
    halftone(c.getContext('2d'), size, size, 20, color, field);
    c.toBlob((b) => document.documentElement.style.setProperty(`--art-${id}`, `url(${URL.createObjectURL(b)})`));
  }
}

function paintMoon() {
  const el = $('moon');
  const dpr = Math.min(2, devicePixelRatio || 1);
  const size = Math.round(el.clientWidth * dpr);
  if (!size || el.width === size) return;
  el.width = el.height = size;
  halftone(el.getContext('2d'), size, size, size / 46, '#dfe3e8', sphere(0.98, -0.62, -0.5));
}

/* ---------- Cinta ---------- */

const COUNT = 58;   // ítems en el DOM
const START = 6;    // ítem bajo la aguja al arrancar
const LAND = 51;    // ítem ganador
const strip = $('strip');
const cards = Array.from({ length: COUNT }, () => {
  const el = document.createElement('div');
  el.innerHTML = '<article><span></span><i></i><b></b></article>';
  strip.append(el);
  return el;
});
let items = cards.map(() => draw());
let position = START + 0.5; // en ítems: la parte decimal es dónde cae la aguja dentro de la carta

// Porcentaje del propio ancho: la cinta sigue centrada aunque cambie el tamaño de pantalla en pleno giro.
const at = (p) => `translate3d(${(-p / COUNT) * 100}%, 0, 0)`;

function renderCards() {
  cards.forEach((el, i) => {
    const t = items[i];
    if (el.dataset.tier === t.id) return;
    el.dataset.tier = t.id;
    el.querySelector('span').textContent = t.label;
    el.querySelector('b').textContent = t.name;
  });
}

function place(p) {
  position = p;
  strip.style.transform = at(p);
}

/** Pasa lo que se ve al principio de la cinta para que el giro siguiente arranque sin salto. */
function rewind(winner) {
  const here = Math.floor(position);
  items = items.map((_, i) => items[here - START + i] && i <= START * 2 ? items[here - START + i] : draw());
  items[LAND] = winner;
  renderCards();
  place(START + (position - here));
}

/* ---------- Giro ---------- */

let busy = false;
let current = null;

async function spin() {
  if (busy) return;
  busy = true;
  $('result').close();
  document.body.classList.add('spinning');
  $('spin').setAttribute('aria-disabled', 'true');
  $('spin').textContent = 'Llamando…';
  $('live').textContent = 'Girando';
  scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' });
  cards.forEach((c) => c.classList.remove('won'));

  // El resultado se decide acá, con las probabilidades publicadas. La animación solo lo muestra.
  const tier = draw();
  rewind(tier);
  const from = position;
  const to = LAND + 0.1 + randomInt(801) / 1000;

  // Si el navegador tarda en habilitar el audio, el giro no lo espera.
  await Promise.race([unlock(), new Promise((r) => setTimeout(r, 120))]);

  if (calm.matches) {
    await strip.animate({ opacity: [1, 0] }, 200).finished;
    place(to);
    await strip.animate({ opacity: [0, 1] }, 300).finished;
  } else {
    const times = crossings(from, to);
    const run = strip.animate({ transform: [at(from), at(to)] }, { duration: DURATION, easing: `cubic-bezier(${CURVE})`, fill: 'forwards' });
    scheduleTicks(times);
    flickNeedle(run, times);
    await run.finished;
    place(to);
    run.cancel();
  }

  stopSound(tier.id);
  navigator.vibrate?.(tier.id === 'secreto' ? [60, 80, 60, 80, 200] : 30);
  cards[LAND].classList.add('won');
  current = { tier, code: serial(), when: clock(new Date()) };
  await new Promise((r) => setTimeout(r, tier.id === 'secreto' ? 1200 : 650));
  remember();
  reveal();
  document.body.classList.remove('spinning');
  $('spin').removeAttribute('aria-disabled');
  $('spin').textContent = 'Abrir caja';
  $('live').textContent = '';
  busy = false;
}

/** La aguja cede con cada carta, como la lengüeta de una rueda. */
function flickNeedle(run, times) {
  const needle = $('needle').firstElementChild;
  let next = 0, last = -Infinity;
  const frame = () => {
    if (run.playState !== 'running') return;
    const now = run.currentTime ?? 0;
    let hit = false;
    while (next < times.length && times[next] <= now) { next++; hit = true; }
    if (hit && now - last > 70) {
      const gap = (times[next] ?? now + 600) - now;
      needle.animate({ transform: ['rotate(0)', `rotate(${gap > 200 ? 3 : 1.6}deg)`, 'rotate(0)'] }, { duration: Math.min(260, 90 + gap / 3), easing: 'ease-out' });
      last = now;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

const clock = (d) => d.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });

/* ---------- Resultado ---------- */

function drawCode(svg, text) {
  const { width, bars } = code39(text);
  svg.setAttribute('viewBox', `0 0 ${width} 10`);
  svg.innerHTML = `<path d="${bars.map(([x, w]) => `M${x} 0h${w}v10h-${w}z`).join('')}"/>`;
}

function reveal() {
  const { tier, code, when } = current;
  $('ticket').dataset.tier = tier.id;
  $('r-name').textContent = `[ ${tier.name} ]`;
  $('r-tier').textContent = tier.label;
  $('r-serial').textContent = code;
  $('r-time').textContent = when;
  $('r-odds').textContent = `${tier.weight} %`;
  $('toast').textContent = '';
  drawCode($('r-code'), code);
  $('result').showModal();
  $('r-tier').focus({ preventScroll: true });
}

/* ---------- Registro ---------- */

let log = store.get('lc-log', []).filter((e) => byId[e?.tier]);

function remember() {
  log = [{ tier: current.tier.id, code: current.code, when: current.when }, ...log].slice(0, 10);
  store.set('lc-log', log);
  renderLog();
}

function renderLog() {
  $('clear').hidden = !log.length;
  if (!log.length) {
    $('log').innerHTML = '<li class="empty">Todavía no llamó nadie. Abrí la primera caja.</li>';
    return;
  }
  $('log').replaceChildren(...log.map((e) => {
    const li = document.createElement('li');
    li.dataset.tier = e.tier;
    for (const text of [e.when, byId[e.tier].name, byId[e.tier].label, e.code]) {
      li.append(Object.assign(document.createElement('span'), { textContent: text }));
    }
    return li;
  }));
}

/* ---------- Arranque ---------- */

$('tiers').innerHTML = TIERS.map((t) => `
  <li data-tier="${t.id}"><strong>${t.weight}<small>%</small></strong><h3>${t.label}</h3><p>${t.name}. ${t.line}</p></li>`).join('');

let sound = store.get('lc-sound', true);
const showSound = () => {
  setSound(sound);
  $('sound').setAttribute('aria-pressed', sound);
  $('sound').firstElementChild.textContent = sound ? 'sí' : 'no';
};
$('sound').onclick = () => { sound = !sound; store.set('lc-sound', sound); showSound(); };

$('spin').onclick = spin;
$('again').onclick = spin;
$('close').onclick = () => $('result').close();
$('result').onclick = (e) => { if (e.target === $('result')) $('result').close(); };
$('clear').onclick = () => { log = []; store.set('lc-log', log); renderLog(); };
$('share').onclick = async () => {
  $('share').disabled = true;
  try { $('toast').textContent = await share(current); }
  catch { $('toast').textContent = 'No se pudo armar la imagen. Probá con una captura.'; }
  $('share').disabled = false;
};
addEventListener('keydown', (e) => {
  if (e.code !== 'Space' || e.repeat || $('result').open || e.target.closest('button, a')) return;
  e.preventDefault();
  spin();
});

// La caja acompaña apenas al mouse.
if (matchMedia('(hover: hover)').matches && !calm.matches) {
  addEventListener('pointermove', (e) => {
    $('box').style.setProperty('--turn', `${(e.clientX / innerWidth - 0.5) * 22}deg`);
  }, { passive: true });
}

paintArt();
new ResizeObserver(paintMoon).observe($('moon'));
renderCards();
place(position);
renderLog();
showSound();
