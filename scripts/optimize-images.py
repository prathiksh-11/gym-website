#!/usr/bin/env python3
"""Convert large JPEG/PNG images in src/assets to WebP and update imports.

Usage: python3 scripts/optimize-images.py [--min-kb 100]

- Longest side is capped at 1600 px (900 px for trainer portraits).
- A WebP is kept only if it is smaller than the original; the original is then
  deleted and every import in src/ is pointed at the .webp file.
"""
import argparse
import pathlib
import re

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
ASSETS = ROOT / "src" / "assets"
SRC = ROOT / "src"


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--min-kb", type=int, default=100)
    args = parser.parse_args()

    sources = [p for p in SRC.rglob("*.ts*") if p.is_file()]
    texts = {p: p.read_text(encoding="utf-8") for p in sources}
    saved = 0
    converted = 0

    for img in sorted(ASSETS.rglob("*")):
        if img.suffix.lower() not in {".jpg", ".jpeg", ".png"}:
            continue
        size = img.stat().st_size
        if size < args.min_kb * 1024:
            continue
        rel = img.relative_to(SRC).as_posix()  # e.g. assets/btm1/x.jpeg
        users = [p for p, t in texts.items() if rel in t]
        if not users:
            continue

        limit = 900 if "trainer" in img.name.lower() or "WhatsApp" in img.name else 1600
        out = img.with_suffix(".webp")
        with Image.open(img) as im:
            im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
            im.thumbnail((limit, limit))
            im.save(out, "WEBP", quality=80, method=6)
        if out.stat().st_size >= size:
            out.unlink()
            continue

        new_rel = out.relative_to(SRC).as_posix()
        for p in users:
            texts[p] = re.sub(re.escape(rel) + r"(?=['\"])", new_rel, texts[p])
            p.write_text(texts[p], encoding="utf-8")
        saved += size - out.stat().st_size
        converted += 1
        img.unlink()
        print(f"{rel} -> {out.name} ({size // 1024}K -> {out.stat().st_size // 1024}K)")

    print(f"Converted {converted} images, saved {saved / 1048576:.1f} MB")


if __name__ == "__main__":
    main()
