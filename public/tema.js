// Va antes que los estilos para que la página no parpadee en claro. Sin elección guardada, sigue al sistema.
(function () {
  var saved;
  try { saved = localStorage.getItem('lc-tema'); } catch (e) { /* modo privado */ }
  document.documentElement.dataset.theme = saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
})();
