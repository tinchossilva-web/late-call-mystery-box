"""Limpia la sombra de los renders sobre blanco y los exporta a WebP con transparencia."""
import sys
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]
a = np.asarray(Image.open(src).convert('RGBA')).astype(np.float32)
alpha = a[..., 3] / 255
h, w = alpha.shape
yy, xx = np.mgrid[0:h, 0:w]
edge = np.clip(np.minimum.reduce([xx, w - 1 - xx, yy, h - 1 - yy]) / 90, 0, 1)
solid = np.clip((alpha - 0.9) / 0.08, 0, 1)
shadow = np.clip((alpha - 0.2) / 0.8, 0, 1) * edge
a[..., 3] = 255 * (solid * alpha + (1 - solid) * shadow)
Image.fromarray(a.clip(0, 255).astype(np.uint8)).resize((w * 3 // 4, h * 3 // 4), Image.LANCZOS).save(out, quality=88, method=6)
