import logoUrl from './wordmark-negro.png';
import { code39 } from './barcode.js';

const PAPER = { comun: ['#c9ccd0', '#c9ccd0'], raro: ['#ffffff', '#ffffff'], epico: ['#f4f6f8', '#8d9299'], secreto: ['#90c0f8', '#90c0f8'] };

/** Imagen 1080 × 1350 del ticket, lista para historia o feed. */
export async function ticketImage({ tier, code, when }) {
  const W = 1080, H = 1350, x = 190, w = W - x * 2, y = 110, h = H - y * 2;
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = canvas.getContext('2d');
  const logo = new Image();
  logo.src = logoUrl;
  await Promise.all([logo.decode(), document.fonts.load('800 100px "Archivo Variable"'), document.fonts.load('30px "Share Tech Mono"')]);

  c.fillStyle = '#08090a';
  c.fillRect(0, 0, W, H);
  const paper = c.createLinearGradient(x, y, x + w, y + h);
  PAPER[tier.id].forEach((color, i) => paper.addColorStop(i, color));
  c.fillStyle = paper;
  c.fillRect(x, y, w, h);
  c.fillStyle = '#08090a';

  const pad = 60, inner = w - pad * 2;
  c.drawImage(logo, x + pad, y + 60, 380, (380 * logo.naturalHeight) / logo.naturalWidth);
  const { width, bars } = code39(code);
  bars.forEach(([bx, bw]) => c.fillRect(x + pad + (bx / width) * inner, y + 210, (bw / width) * inner, 120));

  c.font = '34px "Share Tech Mono", monospace';
  c.fillText(`[ ${tier.name} ]`, x + pad, y + 420);
  c.font = '800 200px "Archivo Variable", sans-serif';
  c.fontStretch = 'extra-condensed';
  const label = tier.label.toUpperCase();
  c.save();
  c.translate(x + pad - 6, y + 640);
  c.scale(inner / c.measureText(label).width, 1.15);
  c.fillText(label, 0, 0);
  c.restore();

  c.font = '34px "Share Tech Mono", monospace';
  [['Serie', code], ['Lote', '000 [ prueba ]'], ['Hora', when], ['Probabilidad', `${tier.weight} %`]].forEach(([k, v], i) => {
    c.textAlign = 'left';
    c.fillText(k, x + pad, y + 760 + i * 58);
    c.textAlign = 'right';
    c.fillText(v, x + w - pad, y + 760 + i * 58);
  });
  c.textAlign = 'center';
  c.fillText('who is calling?', W / 2, y + h - 60);
  return new Promise((ok) => canvas.toBlob(ok, 'image/png'));
}

/** Comparte con el menú del teléfono; si no existe, baja la imagen. Devuelve el mensaje a mostrar. */
export async function share(result) {
  const blob = await ticketImage(result);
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
  return 'Bajamos la imagen de tu ticket.';
}
