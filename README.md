# Late Call® Mystery Box

Ruleta de apertura de caja, estilo Counter-Strike. Es una versión de prueba: no cobra, no entrega premios y no muestra prendas.

## Correrla

Necesita Node 22 o más nuevo.

```bash
npm install
npm run dev      # desarrollo
npm test         # probabilidades, curva, ticks y código de barras
npm run build    # genera dist/
```

## Dónde se toca cada cosa

| Quiero cambiar | Archivo |
|---|---|
| Niveles, nombres y probabilidades | `src/tiers.js` (`weight` tiene que sumar 100) |
| Duración y curva del giro | `src/motion.js` |
| Sonidos | `src/audio.js` |
| Colores, tipografía y tamaños | `src/style.css` |
| Trama de puntos | `src/halftone.js` |
| Imagen para compartir | `src/share.js` |
| Cinta, resultado y registro | `src/main.js` |
| Textos | `index.html` |
| Publicación y cabeceras de seguridad | `vercel.json` |

## Cómo funciona

- El resultado se sortea **antes** de girar, con las probabilidades que se muestran en la página. La animación solo lo revela, y las cartas de relleno salen con las mismas probabilidades.
- La cinta es una sola animación de `transform` con `cubic-bezier(0.14, 0, 0.1, 1)` durante 7,6 segundos.
- Los ticks se calculan invirtiendo esa misma curva y se agendan en el reloj de audio, así que no dependen de los frames.
- Si la persona pidió menos movimiento en su sistema, el resultado aparece con un fundido.
- El registro de llamadas queda solo en el navegador de cada persona.

## Antes de usarla con premios o plata

El sorteo corre en el navegador, así que cualquiera puede alterarlo, y las series no quedan registradas en ningún lado. Con premios reales el sorteo y las series tienen que pasar a un servidor, y conviene consultar las reglas de sorteos que correspondan.

## Dependencias

- [Vite](https://vite.dev) para compilar (MIT)
- [Archivo](https://github.com/Omnibus-Type/Archivo) y [Share Tech Mono](https://fonts.google.com/specimen/Share+Tech+Mono), servidas desde el propio sitio con Fontsource (OFL)

No usa librerías de animación: la cinta, la caja 3D y el audio son CSS y APIs del navegador.
