# Late Call®, catálogo visual y Mystery Box

Perchero y catálogo de Late Call (`index.html`), con modo claro y oscuro. No vende: muestra las prendas.

La Mystery Box (`mystery-box.html`) y el video de portada (`pendiente/`) están en el repo pero no se publican por ahora.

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
| Prendas del perchero: orden, nombres y colores | `src/percha/piezas.js` |
| Fotos de las prendas | `public/ropa/<id>-{frente,costado,espalda}.webp`, con el gancho centrado y arriba de todo |
| Perchero, catálogo y prenda elegida | `src/percha/` |
| Niveles, nombres y probabilidades | `src/tiers.js` (`weight` tiene que sumar 100) |
| Duración y curva del giro | `src/motion.js` |
| Sonidos | `src/audio.js` |
| Colores, tipografía y grano | `src/base.css` |
| Aspecto de la Mystery Box | `src/box.css` |
| Prendas tapadas de cada nivel | `src/media/` |
| Modo oscuro | bloque `data-theme` de `src/base.css`, `public/tema.js` y `src/tema-boton.js` |
| Imagen para compartir | `src/share.js` |
| Cinta y resultado de la Mystery Box | `src/main.js` |
| Textos | `index.html` y `mystery-box.html` |
| Publicación y cabeceras de seguridad | `vercel.json` |

## Cómo funciona

- El resultado se sortea **antes** de girar, con las probabilidades de `src/tiers.js`. La animación solo lo revela, y las prendas de relleno salen con las mismas probabilidades.
- La cinta es una sola animación de `transform` con `cubic-bezier(0.14, 0, 0.1, 1)` durante 7,6 segundos.
- Los ticks se calculan invirtiendo esa misma curva y se agendan en el reloj de audio, así que no dependen de los frames.
- Si la persona pidió menos movimiento en su sistema, el resultado aparece con un fundido.

## Antes de usarla con premios o plata

El sorteo corre en el navegador, así que cualquiera puede alterarlo, y las series no quedan registradas en ningún lado. Con premios reales el sorteo y las series tienen que pasar a un servidor, y conviene consultar las reglas de sorteos que correspondan.

## Volver a renderizar la valija

Solo hace falta si cambia el modelo, el logo o los materiales. Usa Blender como paquete de Python (3.13) y `ffmpeg`.

```bash
pip install bpy scikit-image pillow
for t in comun raro epico secreto; do
  python render/case.py still $t /tmp/$t.png 110
  python render/finish.py /tmp/$t.png src/media/$t.webp
done
mkdir -p /tmp/hero && python render/case.py hero /tmp/hero 0 30 36 1600
sh render/film.sh /tmp/hero
```

## Dependencias

- [Vite](https://vite.dev) para compilar (MIT)
- [Archivo](https://github.com/Omnibus-Type/Archivo), servida desde el propio sitio con Fontsource (OFL)
- [Blender](https://www.blender.org) (`bpy`), solo para generar las imágenes; no se carga en la web

No usa librerías de animación: la cinta y el audio son APIs del navegador.
