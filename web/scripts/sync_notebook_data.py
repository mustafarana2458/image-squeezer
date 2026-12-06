"""Copy the notebook figures into the web app and export the numbers the slides animate.

Run from the project root after executing the notebook:
    python web/scripts/sync_notebook_data.py

Outputs
    web/public/deck/*.png         notebook figures used on the results slides
    web/src/slides/deckData.json  metrics table + PSNR/ratio curve (same image & method as the notebook)
"""
import csv
import json
import shutil
from pathlib import Path

import numpy as np
from skimage import data
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
FIG_SRC = ROOT / "notebook" / "outputs"
FIG_DST = ROOT / "web" / "public" / "deck"
JSON_DST = ROOT / "web" / "src" / "slides" / "deckData.json"

FIG_DST.mkdir(parents=True, exist_ok=True)
for png in sorted(FIG_SRC.glob("*.png")):
    shutil.copy2(png, FIG_DST / png.name)
    print("copied", png.name)

# Metrics table exactly as computed in the notebook
with open(FIG_SRC / "metrics.csv", newline="") as f:
    table = [{k: float(v) for k, v in row.items()} for row in csv.DictReader(f)]

# Dense trade-off curve (same image and maths as notebook Section 9)
img = Image.fromarray(data.astronaut())
img.thumbnail((512, 512))
rgb = np.asarray(img, dtype=np.float64)
gray = rgb @ np.array([0.299, 0.587, 0.114])
m, n = gray.shape
U, s, Vt = np.linalg.svd(gray, full_matrices=False)
energy = np.cumsum(s**2) / np.sum(s**2)
curve = []
for k in list(range(1, 20)) + list(range(20, 101, 5)) + list(range(110, 411, 20)):
    Ak = np.clip((U[:, :k] * s[:k]) @ Vt[:k], 0, 255)
    mse = float(np.mean((gray - Ak) ** 2))
    curve.append({
        "k": k,
        "psnr": round(10 * np.log10(255**2 / mse), 3),
        "ratio": round(m * n / (k * (m + n + 1)), 4),
        "energy": round(float(energy[k - 1]) * 100, 4),
    })

out = {
    "image": {"name": "astronaut", "m": m, "n": n},
    "breakEven": m * n / (m + n + 1),
    "table": table,
    "curve": curve,
    "sigma": [round(float(v), 3) for v in s],
}
JSON_DST.parent.mkdir(parents=True, exist_ok=True)
JSON_DST.write_text(json.dumps(out, indent=1))
print("wrote", JSON_DST.relative_to(ROOT), f"({len(curve)} curve points, {len(table)} table rows)")
