#!/bin/sh
# Arma el video y la foto de portada a partir de los cuadros. Suma el halo de la luz interior.
set -e
cd "$(dirname "$0")/.."
GLOW="format=gbrp,split[a][b];[b]colorlevels=rimin=0.55:gimin=0.55:bimin=0.55,scale=iw/4:-2,gblur=sigma=24,scale=1600:900[g];[a][g]blend=all_mode=screen:all_opacity=1,format=yuv420p"
ffmpeg -v error -y -framerate 24 -i "$1/%03d.png" -vf "$GLOW" -c:v libx264 -preset veryslow -crf 19 -movflags +faststart -an src/media/hero.mp4
# La foto sale del propio video para que el paso de una a otro no se note.
ffmpeg -v error -y -i src/media/hero.mp4 -frames:v 1 -c:v libwebp -quality 90 src/media/hero.webp
