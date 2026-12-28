import { TIERS, byId, draw, randomInt, serial } from './tiers.js';
import { CURVE, DURATION, crossings } from './motion.js';
import { scheduleTicks, setSound, stopSound, unlock } from './audio.js';
import { code39 } from './barcode.js';
import { share } from './share.js';
import { PHOTO } from './photos.js';

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* modo privado */ } },
};

/* ---------- Cinta ---------- */

const COUNT = 58;   // ítems en el DOM
const START = 6;    // ítem bajo la aguja al arrancar
const LAND = 51;    // ítem ganador
const strip = $('strip');
const cards = Array.from({ length: COUNT }, () => {
  const el = document.createElement('div');
  el.innerHTML = '<img width="660" height="570" alt="" decoding="sync"><span></span><b></b>';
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
    el.firstElementChild.src = PHOTO[t.id];
    el.querySelector('span').textContent = `Caja [ ${t.name} ]`;
    el.querySelector('b').textContent = t.label;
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
  if ($('result').open) $('result').close();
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

  openCase();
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
  $('spin').removeAttribute('aria-disabled');
  $('spin').textContent = 'Abrir caja';
  $('live').textContent = '';
  busy = false;
}

/* La valija del video se abre al girar y vuelve a estar cerrada cuando se va el resultado. */
const film = $('film');

function openCase() {
  if (calm.matches) return;
  film.currentTime = 0;
  film.play().then(() => $('hero').classList.add('open'), () => { /* ahorro de batería: queda la foto */ });
}

function closeCase() {
  if (!busy) $('hero').classList.remove('open');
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
  $('r-img').src = PHOTO[tier.id];
  $('r-name').textContent = `Caja [ ${tier.name} ]`;
  $('r-line').textContent = tier.line;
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
    li.append(Object.assign(new Image(660, 570), { src: PHOTO[e.tier], alt: '' }));
    for (const text of [e.when, `Caja [ ${byId[e.tier].name} ]`, byId[e.tier].label, e.code]) {
      li.append(Object.assign(document.createElement('span'), { textContent: text }));
    }
    return li;
  }));
}

/* ---------- Arranque ---------- */

$('tiers').innerHTML = TIERS.map((t) => `
  <li><img src="${PHOTO[t.id]}" width="660" height="570" alt=""><h3>Caja [ ${t.name} ] ${t.label}</h3><p>${t.weight} %</p></li>`).join('');
const phrases = ['who is calling?', 'caja 000 [ cerrada ]', 'livinginyourmind', 'your signal’s been logged', 'we design to stay in your head'];
$('ticker').textContent = phrases.map((p) => `— ${p.toUpperCase()}   `).join('').repeat(6);

let sound = store.get('lc-sound', true);
const showSound = () => {
  setSound(sound);
  $('sound').setAttribute('aria-pressed', sound);
  $('sound').firstElementChild.textContent = sound ? 'sí' : 'no';
};
$('sound').onclick = () => { sound = !sound; store.set('lc-sound', sound); showSound(); };

$('spin').onclick = spin;
$('again').onclick = spin;
$('result').addEventListener('close', closeCase);
$('close').onclick = () => $('result').close();
$('result').onclick = (e) => { if (e.target === e.currentTarget) $('result').close(); };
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

renderCards();
place(position);
renderLog();
showSound();
