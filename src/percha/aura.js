// La tira avanza de la persona al aura a medida que se baja. Con movimiento reducido se desliza a mano.
const box = document.getElementById('aura'), strip = document.getElementById('aura-strip');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const view = box.firstElementChild;
let due = false;
function place() {
  due = false;
  view.tabIndex = calm.matches ? 0 : -1;
  if (calm.matches) { strip.style.transform = ''; return; }
  const r = box.getBoundingClientRect();
  if (r.bottom < -200 || r.top > innerHeight + 200) return;
  const t = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - view.clientHeight)));
  // Son seis figuras parejas: en el celular arranca y termina con una centrada
  const w = strip.offsetWidth, v = view.clientWidth;
  const from = Math.max(0, w / 12 - v / 2), to = Math.max(0, Math.min(w - v, w * 11 / 12 - v / 2));
  strip.style.transform = `translate3d(${-(from + t * (to - from))}px,0,0)`;
}
const ask = () => { if (!due) { due = true; requestAnimationFrame(place); } };
addEventListener('scroll', ask, { passive: true });
addEventListener('resize', ask);
calm.addEventListener('change', ask);
place();
