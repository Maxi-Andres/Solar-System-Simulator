"""Decodes a HiRISE orthophoto, JPEG 2000, into its 8-bit pixels, a line after another, for
hirise.mjs to read (Node has no JPEG 2000 decoder; Pillow's has OpenJPEG).

usage: python -I jp2raw.py <in.JP2> <out.raw>
"""
import sys

from PIL import Image

Image.MAX_IMAGE_PIXELS = None

source, target = sys.argv[1], sys.argv[2]
with Image.open(source) as image:
    if image.mode != 'L':
        raise SystemExit(f'{source}: {image.mode}, not 8-bit grey')
    image.load()
    with open(target, 'wb') as out:
        out.write(image.tobytes())
    print(f'{source}: {image.width} x {image.height}')
