const root = document.documentElement, button = document.getElementById('theme');
const system = matchMedia('(prefers-color-scheme: dark)');
const saved = () => { try { return localStorage.getItem('lc-tema'); } catch { return null; } };

function paint(theme) {
  const dark = theme === 'dark';
  root.dataset.theme = theme;
  button.textContent = dark ? 'Claro' : 'Oscuro';
  button.setAttribute('aria-label', dark ? 'Claro, cambiar a modo claro' : 'Oscuro, cambiar a modo oscuro');
  document.querySelector('meta[name="theme-color"]').content = dark ? '#1a1a1d' : '#f3f4f5';
}
button.onclick = () => {
  const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('lc-tema', next); } catch { /* modo privado */ }
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(() => paint(next));
  else paint(next);
};
system.addEventListener('change', (e) => { if (!saved()) paint(e.matches ? 'dark' : 'light'); });
paint(root.dataset.theme);
