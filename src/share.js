import logoUrl from './wordmark-negro.png';
import { code39 } from './barcode.js';
import { PHOTO } from './photos.js';

const load = async (src) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
};

/** Imagen 1080 × 1350 del resultado, lista para historia o feed. */
export async function resultImage({ tier, code, when }) {
  const W = 1080, H = 1350, x = 70, inner = W - x * 2;
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = canvas.getContext('2d');
  const [logo, photo] = await Promise.all([
    load(logoUrl), load(PHOTO[tier.id]),
    document.fonts.load('800 100px "Archivo Variable"'), document.fonts.load('400 30px "Archivo Variable"'),
  ]);
  const wall = c.createRadialGradient(W / 2, 0, 0, W / 2, 300, 1300);
  wall.addColorStop(0, '#fff'); wall.addColorStop(0.4, '#f0f1f2'); wall.addColorStop(1, '#d8d9dc');
  c.fillStyle = wall;
  c.fillRect(0, 0, W, H);
  const bar = c.createLinearGradient(0, 176, 0, 188);
  [[0, '#b9b8b8'], [0.25, '#fff'], [0.7, '#a9a8a8'], [1, '#c9c8c7']].forEach(([p, k]) => bar.addColorStop(p, k));
  const ph = 750, pw = (ph * photo.naturalWidth) / photo.naturalHeight;
  c.save(); c.shadowColor = 'rgb(20 22 28 / 0.2)'; c.shadowBlur = 40; c.shadowOffsetY = 24;
  c.drawImage(photo, (W - pw) / 2, 170, pw, ph); c.restore();
  c.fillStyle = bar;
  c.fillRect(0, 176, W, 12);
  c.fillStyle = '#101012';
  const lw = 240;
  c.drawImage(logo, (W - lw) / 2, 56, lw, (lw * logo.naturalHeight) / logo.naturalWidth);

  c.font = '400 32px "Archivo Variable", sans-serif';
  c.fillText(tier.name, x, 990);
  c.font = '800 118px "Archivo Variable", sans-serif';
  c.fillText(tier.label, x - 6, 1120);
  c.font = '400 32px "Archivo Variable", sans-serif';
  c.textAlign = 'right';
  [code, 'Lote 000, prueba', when].forEach((t, i) => c.fillText(t, W - x, 980 + i * 50));
  const { width, bars } = code39(code);
  bars.forEach(([bx, bw]) => c.fillRect(x + (bx / width) * inner, 1190, (bw / width) * inner, 90));
  return new Promise((ok) => canvas.toBlob(ok, 'image/png'));
}

/** Comparte con el menú del teléfono; si no existe, baja la imagen. Devuelve el mensaje a mostrar. */
export async function share(result) {
  const blob = await resultImage(result);
  const file = new File([blob], `late-call-${result.code}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ files: [file], text: `Me tocó ${result.tier.label} en la Mystery Box de Late Call®` });
      return '';
    } catch (err) {
      if (err.name === 'AbortError') return '';
    }
  }
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return 'Bajamos la imagen de tu llamada.';
}
