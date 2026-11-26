"""One-off: download each tool's icon from its own site, rasterise to a 512x512 transparent PNG in static/logos."""
import io
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urljoin, urlparse

import requests
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools_data import AI_TOOLS  # noqa: E402

OUT = Path(__file__).resolve().parents[1] / "static" / "logos"
OUT.mkdir(parents=True, exist_ok=True)
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 13_0) AppleWebKit/537.36 Chrome/124 Safari/537.36"}
LINK_RX = re.compile(r"<link[^>]+>", re.I)


def get(url):
    try:
        r = requests.get(url, headers=UA, timeout=10, allow_redirects=True)
        return r if r.ok else None
    except requests.RequestException:
        return None


def decode(data: bytes, url: str):
    head = data[:400].lstrip().lower()
    try:
        if head.startswith(b"<svg") or b"<svg" in head or url.lower().split("?")[0].endswith(".svg"):
            import cairosvg
            data = cairosvg.svg2png(bytestring=data, output_width=512)
        img = Image.open(io.BytesIO(data))
        if getattr(img, "n_frames", 1) > 1 or img.format == "ICO":
            sizes = getattr(img, "ico", None)
            if sizes:
                img = sizes.getimage(max(sizes.sizes()))
        return img.convert("RGBA")
    except Exception:
        return None


def candidates(site):
    dom = urlparse(site).netloc
    urls = []
    page = get(site)
    if page is not None and "html" in page.headers.get("content-type", ""):
        for tag in LINK_RX.findall(page.text[:200000]):
            rel = re.search(r'rel=["\']([^"\']+)', tag, re.I)
            href = re.search(r'href=["\']([^"\']+)', tag, re.I)
            if rel and href and "icon" in rel.group(1).lower() and "mask" not in rel.group(1).lower():
                urls.append(urljoin(page.url, href.group(1)))
    urls += [f"https://{dom}/apple-touch-icon.png", f"https://www.google.com/s2/favicons?domain={dom}&sz=256",
             f"https://icons.duckduckgo.com/ip3/{dom}.ico", f"https://{dom}/favicon.ico"]
    return urls


def fetch(tool):
    best = None
    for u in candidates(tool["website"]):
        r = get(u)
        if r is None:
            continue
        img = decode(r.content, u)
        if img is None or img.getbbox() is None:
            continue
        if best is None or min(img.size) > min(best.size):
            best = img
        if min(best.size) >= 256:
            break
    if best is None or min(best.size) < 32:
        return tool["name"], None
    box = best.getbbox()
    best = best.crop(box)
    scale = 512 / max(best.size)
    best = best.resize((max(1, round(best.width * scale)), max(1, round(best.height * scale))), Image.LANCZOS)
    canvas = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    canvas.paste(best, ((512 - best.width) // 2, (512 - best.height) // 2), best)
    canvas.save(OUT / tool["logo_file"], "PNG")
    return tool["name"], min(best.size)


if __name__ == "__main__":
    only = set(sys.argv[1:])
    todo = [t for t in AI_TOOLS if (not only or t["name"] in only)]
    with ThreadPoolExecutor(12) as ex:
        for name, size in ex.map(fetch, todo):
            print(("OK  " if size else "MISS"), name, size or "")
