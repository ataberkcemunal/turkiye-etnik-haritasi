"""Kaynak harita görselini (webp/png/jpg) Node veri hattının okuyabileceği
ham PPM (P6) biçimine çevirir.

Kullanım:
    python tools/decode_source.py source/kaynak-harita.webp build/kaynak.ppm
"""
import sys
from pathlib import Path

from PIL import Image


def main() -> None:
    if len(sys.argv) != 3:
        sys.exit("kullanım: python tools/decode_source.py <girdi> <çıktı.ppm>")
    src, dst = Path(sys.argv[1]), Path(sys.argv[2])
    dst.parent.mkdir(parents=True, exist_ok=True)
    im = Image.open(src).convert("RGB")
    im.save(dst, format="PPM")
    print(f"{src} -> {dst} ({im.width}x{im.height})")


if __name__ == "__main__":
    main()
