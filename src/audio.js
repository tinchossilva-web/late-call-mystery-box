// Todo el sonido se sintetiza: no hay archivos que se puedan romper.
let ctx, master, noise;
let on = true;

export function setSound(value) {
  on = value;
  if (master) master.gain.setTargetAtTime(on ? 0.8 : 0, ctx.currentTime, 0.01);
}

/** Llamar siempre desde un gesto: los navegadores bloquean el audio si no. */
export function unlock() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!ctx) {
    ctx = new Ctx();
    master = ctx.createGain();
    master.gain.value = on ? 0.8 : 0;
    const limiter = ctx.createDynamicsCompressor();
    master.connect(limiter).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.25, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return ctx.resume();
}

function burst(at, freq, q, gain, decay) {
  const src = ctx.createBufferSource();
  const band = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  src.buffer = noise;
  band.type = 'bandpass';
  band.frequency.value = freq;
  band.Q.value = q;
  amp.gain.setValueAtTime(gain, at);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  src.connect(band).connect(amp).connect(master);
  src.start(at);
  src.stop(at + decay);
}

function tone(at, from, to, gain, decay, type = 'sine') {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + Math.min(decay, 0.12));
  amp.gain.setValueAtTime(0.0001, at);
  amp.gain.exponentialRampToValueAtTime(gain, at + 0.003);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + decay);
  osc.connect(amp).connect(master);
  osc.start(at);
  osc.stop(at + decay);
}

/**
 * Agenda los ticks de todo el giro de una vez, en el reloj del audio.
 * Así no dependen de los frames y nunca suenan tarde.
 */
export function scheduleTicks(times) {
  if (!ctx) return;
  const t0 = ctx.currentTime + 0.01;
  let last = -Infinity;
  times.forEach((ms, i) => {
    if (ms - last < 30) return;
    const slow = Math.min(1, (ms - (times[i - 1] ?? ms)) / 500); // 0 rápido, 1 por frenar
    last = ms;
    const at = t0 + ms / 1000;
    burst(at, 3400 - slow * 1500, 3, 0.22 + slow * 0.4, 0.022 + slow * 0.02);
    tone(at, 1500 - slow * 700, 700 - slow * 350, 0.035 + slow * 0.1, 0.03 + slow * 0.03, 'triangle');
  });
}

export function stopSound(tier) {
  if (!ctx) return;
  const at = ctx.currentTime;
  tone(at, 130, 44, 0.9, 0.34);
  burst(at, 900, 0.8, 0.55, 0.05);
  if (tier === 'raro' || tier === 'epico') {
    const partials = tier === 'epico' ? [523, 1187, 1862, 2741] : [523, 1187];
    partials.forEach((f, i) => tone(at + 0.02, f, f, 0.09 / (i + 1), 1.1 - i * 0.18));
  }
  if (tier === 'secreto') {
    // Tono de llamada argentino: 425 Hz.
    [0.3, 0.72].forEach((d) => {
      tone(at + d, 425, 425, 0.24, 0.34);
      tone(at + d, 850, 850, 0.05, 0.34);
    });
  }
}
