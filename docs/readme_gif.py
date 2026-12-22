"""Build the README images from the frames written by docs/readme_shots.js.

    python docs/readme_gif.py <frames dir>

Writes docs/images/site_tour.gif (home, team, player, zones, game, each with a Japanese caption) and
docs/images/site_index.png (the first page).
Only screenshots of the public site are used; no number is typed here.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FRAMES = [
    ("f1.png", "① 大会の結果から始まる"),
    ("f2.png", "② 国ごとの試合と全選手の成績"),
    ("f3.png", "③ 選手: 大会の成績と、大会前のMLB成績"),
    ("f4.png", "④ コース別・左右別・球種別の得意と苦手"),
    ("f5.png", "⑤ 試合: 得点につながった打席"),
]
WIDTH = 820
BAR = 54
FONT = "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc"


def main(src: Path) -> None:
    out = Path(__file__).resolve().parent / "images"
    out.mkdir(exist_ok=True)
    font = ImageFont.truetype(FONT, 26)
    frames = []
    for name, caption in FRAMES:
        im = Image.open(src / name).convert("RGB")
        im = im.resize((WIDTH, round(im.height * WIDTH / im.width)), Image.LANCZOS)
        canvas = Image.new("RGB", (WIDTH, im.height + BAR), (29, 78, 137))
        canvas.paste(im, (0, BAR))
        ImageDraw.Draw(canvas).text((18, BAR // 2), caption, font=font, fill="white", anchor="lm")
        frames.append(canvas)
    pal = [f.quantize(colors=128, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE) for f in frames]
    durations = [2600] * (len(pal) - 1) + [4000]
    pal[0].save(out / "site_tour.gif", save_all=True, append_images=pal[1:], duration=durations,
                loop=0, optimize=True)

    idx = Image.open(src / "index.png").convert("RGB")
    idx = idx.resize((1600, round(idx.height * 1600 / idx.width)), Image.LANCZOS)
    idx.quantize(colors=96, method=Image.Quantize.MEDIANCUT).save(out / "site_index.png", optimize=True)
    for f in ("site_tour.gif", "site_index.png"):
        print(f, (out / f).stat().st_size, "bytes")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
