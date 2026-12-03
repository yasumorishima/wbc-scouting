"""Build the README images from the frames written by docs/readme_shots.js.

    python docs/readme_gif.py <frames dir>

Writes docs/images/site_tour.gif (index -> Japan batters -> Ohtani -> heat map -> spray chart,
each frame with a Japanese caption) and docs/images/site_index.png (the index page).
Only screenshots of the public site are used; no number is typed here.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FRAMES = [
    ("f1_index.png", "① 目次: 国と「打者／投手」を選ぶ"),
    ("f2_team.png", "② チームの概要（日本の打者）"),
    ("f3_player.png", "③ 左のメニューで選手を選ぶ（例: 大谷翔平）"),
    ("f4_heatmap.png", "④ コース別の打率（どこが得意・苦手か）"),
    ("f5_spray.png", "⑤ 打球がどこへ飛んだか（守備位置の参考）"),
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
        canvas = Image.new("RGB", (WIDTH, im.height + BAR), (214, 48, 49))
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
