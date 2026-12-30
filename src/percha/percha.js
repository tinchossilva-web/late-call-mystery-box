import { PIEZAS } from './piezas.js';
import '../tema-boton.js';

const $ = (id) => document.getElementById(id);
const rack = $('rack'), caption = $('caption'), panel = $('open');
const src = (id, view) => `/ropa/${id}-${view}.webp`;
const label = (p) => p.color ? `${p.name} ${p.color.toLowerCase()}` : p.name;
const CATALOGO = PIEZAS.filter((p) => !p.of);
const PERCHERO = CATALOGO.filter((p) => p.rack);
let current = PIEZAS[0];

$('ticker').innerHTML = '<span>Late Call®</span><span>who is calling?</span>'.repeat(24);

const slots = PERCHERO.map((p, i) => {
  const li = document.createElement('li');
  li.className = p.dark ? 'slot black' : p.veiled ? 'slot veiled' : 'slot';
  li.style.setProperty('--i', i);
  li.innerHTML = `<button type="button"><span class="turn"><img class="side" alt="" draggable="false"><img class="front" alt="" draggable="false"></span></button>`;
  const button = li.firstElementChild;
  button.setAttribute('aria-label', p.name);
  li.querySelector('.side').src = src(p.id, 'costado');
  li.querySelector('.front').src = src(p.id, 'frente');
  button.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && face(i));
  button.addEventListener('focus', () => button.matches(':focus-visible') && face(i));
  // Con el dedo, el primer toque la da vuelta y el segundo la abre
  button.addEventListener('click', () => li.classList.contains('on') ? open(p) : face(i));
  rack.append(li);
  return li;
});
rack.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && face(-1));

function face(i) {
  slots.forEach((s, n) => s.classList.toggle('on', n === i));
  caption.classList.toggle('on', i >= 0);
  if (i < 0) return;
  caption.textContent = PERCHERO[i].name;
  follow(i, performance.now() + 700);
}
// El nombre acompaña a la prenda mientras las vecinas le hacen lugar
let raf;
function follow(i, until) {
  cancelAnimationFrame(raf);
  const r = slots[i].getBoundingClientRect(), half = caption.offsetWidth / 2 + 12;
  caption.style.left = `${Math.min(innerWidth - half, Math.max(half, r.left + r.width / 2))}px`;
  if (performance.now() < until) raf = requestAnimationFrame(() => follow(i, until));
}
function side(back) {
  $('o-piece').classList.toggle('flip', back);
  $('o-f').setAttribute('aria-pressed', !back);
  $('o-b').setAttribute('aria-pressed', back);
}
function step(n) {
  const i = CATALOGO.findIndex((p) => p.id === (current.of ?? current.id));
  show(CATALOGO[(i + n + CATALOGO.length) % CATALOGO.length]);
}
function show(p) {
  current = p;
  $('o-front').src = src(p.id, 'frente'); $('o-front').alt = `${label(p)}, de frente`;
  $('o-back').src = src(p.id, 'espalda'); $('o-back').alt = `${label(p)}, de espalda`;
  $('o-piece').classList.toggle('black', !!p.dark);
  $('o-name').textContent = p.name;
  $('o-sold').textContent = p.sold ?? '';
  side(false);
  const piece = $('o-piece'); piece.style.animation = 'none'; void piece.offsetWidth; piece.style.animation = '';
  const family = PIEZAS.filter((q) => p.color && q.name === p.name);
  $('o-tags').replaceChildren(...family.map((q) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = `tag ${q.dark ? 'dark' : ''}`; b.textContent = q.color;
    b.setAttribute('aria-pressed', q === p);
    b.onclick = () => { show(q); $('o-tags').querySelector('[aria-pressed="true"]').focus(); };
    return b;
  }));
  history.replaceState(history.state, '', `?prenda=${p.id}`);
}

/* La prenda abierta vive en la dirección: se puede compartir y el botón Atrás la cierra */
function open(p) {
  history.pushState({ prenda: true }, '', location.href);
  show(p);
  panel.showModal();
  $('o-name').focus({ preventScroll: true });
}
function close() {
  if (history.state?.prenda) history.back(); else { panel.close(); history.replaceState(null, '', location.pathname); }
}
addEventListener('popstate', () => { if (panel.open) panel.close(); });
panel.addEventListener('close', () => face(-1));
panel.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
$('o-close').onclick = close;
$('o-prev').onclick = () => step(-1);
$('o-next').onclick = () => step(1);
$('o-f').onclick = () => side(false);
$('o-b').onclick = () => side(true);
panel.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') step(-1);
  if (e.key === 'ArrowRight') step(1);
});
// Deslizar con el dedo pasa de prenda
let x0 = null;
$('o-piece').addEventListener('pointerdown', (e) => { x0 = e.pointerType === 'mouse' ? null : e.clientX; });
$('o-piece').addEventListener('pointerup', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 45) step(-Math.sign(e.clientX - x0)); x0 = null; });

/* ---------- Catálogo ---------- */
$('pieces').append(...CATALOGO.map((p) => {
  const li = document.createElement('li');
  li.innerHTML = '<button type="button"><span class="pic"><img alt="" loading="lazy"><img alt="" loading="lazy"></span><span class="cap"></span></button>';
  if (p.dark) li.className = 'black';
  if (p.veiled) li.className = 'veiled';
  const [a, b] = li.querySelectorAll('img');
  a.src = src(p.id, 'frente'); b.src = src(p.id, 'espalda');
  li.querySelector('.cap').textContent = p.name;
  if (p.sold) li.querySelector('.cap').append(' ', Object.assign(document.createElement('span'), { className: 'sold', textContent: p.sold }));
  li.firstElementChild.onclick = () => open(p);
  return li;
}));

const asked = PIEZAS.find((p) => p.id === new URLSearchParams(location.search).get('prenda'));
if (asked) { history.replaceState(null, '', location.pathname); open(asked); }
