"""英語版ルールブックの下地を、最終の入稿データから描いて build/rulebook-en/src/ に置く。

    ../project-edgeworth-homepage/.venv/bin/python -B tools/rulebook-en/draw-underlay.py

（ワークツリーからは、専用サイトの場所を合わせて相対パスを書き換える。README の「下地を描く」）

専用サイトの tools/rulebook.py を読み込み、日本語版の PDF と同じ絵（塗り足しなし、1749×2481、エラッタの直しと
図のカードの差し替えを含む）を描く。サイトのリポジトリには何も書かない（rulebook.py は実行せず import するだけ）。
描いた絵は、data/rulebooks/ のページ画像（塗り足しあり、288 dpi）と同じ画素寸法・座標に合わせて貼る。
原稿の座標はそのまま使える。仕上がり枠の外は、元のページ画像のまま（PDF には出ない）。
"""
import os
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

sys.dont_write_bytecode = True      # サイトのリポジトリに __pycache__ を作らない
ROOT = Path(__file__).resolve().parents[2]
# 環境変数 HOMEPAGE_DIR がなければ、上の階層にある project-edgeworth-homepage を使う（ワークツリーの中からでも見つかる）
HOMEPAGE = Path(os.environ["HOMEPAGE_DIR"]) if "HOMEPAGE_DIR" in os.environ else next(
    (p / "project-edgeworth-homepage" for p in ROOT.parents if (p / "project-edgeworth-homepage").is_dir()), None)
if not HOMEPAGE or not (HOMEPAGE / "tools/rulebook.py").exists():
    sys.exit("専用サイトのリポジトリ（project-edgeworth-homepage）が見つかりません。環境変数 HOMEPAGE_DIR で指定してください。")
sys.path.insert(0, str(HOMEPAGE / "tools"))

from PIL import Image      # noqa: E402

import rulebook      # noqa: E402

PAGES_DIR = ROOT / "data/rulebooks"
OUT = ROOT / "build/rulebook-en/src"
BLEED_PX = 34                  # 元のページ画像の塗り足し（3 mm、288 dpi）
PAGE = (1679, 2382)            # 仕上がり（148×210 mm）を 288 dpi にした大きさ


def sheet(name, pages):
    canvas = Image.open(PAGES_DIR / name).convert("RGB")
    for i, n in enumerate(pages):
        pix = rulebook.draw(n)
        art = Image.frombytes("RGB", (pix.width, pix.height), pix.samples).resize(PAGE, Image.LANCZOS)
        canvas.paste(art, (BLEED_PX + PAGE[0] * i, BLEED_PX))
    canvas.save(OUT / name)
    return name


SHEETS = {
    **{f"p{n}@4x.png": [n] for n in (*range(1, 10), 12, 13, 20, 21, 26, 27, 28)},
    **{f"p{n}&{n + 1}@4x.png": [n, n + 1] for n in (10, 14, 16, 18, 22, 24)},
}

if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(4) as pool:
        for done in pool.map(sheet, SHEETS, SHEETS.values()):
            print(done)
    print(f"{OUT.relative_to(ROOT)}/ に {len(SHEETS)} 枚")
