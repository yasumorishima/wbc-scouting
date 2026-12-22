"""Build the README images from the frames written by docs/readme_shots.js.

    python docs/readme_gif.py <frames dir>

Writes docs/images/replay.gif (the play that decided the final, in the site's 3D view) and
docs/images/site_index.png (the first page). Only pictures of the site are used; no number is typed here.
"""
import sys
from pathlib import Path

from PIL import Image

WIDTH, STEP = 560, 170


def main(src: Path) -> None:
    out = Path(__file__).resolve().parent / "images"
    frames = [Image.open(f).convert("RGB") for f in sorted(src.glob("r[0-9]*.png"))]
    frames = [f.resize((WIDTH, round(f.height * WIDTH / f.width)), Image.LANCZOS) for f in frames]
    # one palette for all frames, from a few of them
    some = frames[:: max(1, len(frames) // 6)]
    sheet = Image.new("RGB", (WIDTH, sum(f.height for f in some) + 480), (0, 0, 0))
    # flags, labels and lamps are small: their colours get a place in the palette, too
    accents = ("#ffcc00", "#00247d", "#cf142b", "#ffc857", "#ffffff", "#b22234", "#3c3b6e", "#4fd07a", "#ff5b4f", "#8c1c2e")
    for i, c in enumerate(accents):
        sheet.paste(c, (i * WIDTH // len(accents), sheet.height - 480, (i + 1) * WIDTH // len(accents), sheet.height))
    y = 0
    for f in some:
        sheet.paste(f, (0, y))
        y += f.height
    pal = sheet.quantize(colors=128, method=Image.Quantize.MEDIANCUT)
    gif = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
    gif[0].save(out / "replay.gif", save_all=True, append_images=gif[1:], duration=[STEP] * (len(gif) - 1) + [4000], loop=0, optimize=True)
    Image.open(src / "index.png").convert("RGB").resize((1000, 1000), Image.LANCZOS).save(out / "site_index.png", optimize=True)
    print(len(gif), "frames,", (out / "replay.gif").stat().st_size, "B")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
