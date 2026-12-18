"""Run after editing the bank to refresh the standalone GitHub Pages entry."""
from pathlib import Path
from hashlib import sha256

root = Path(__file__).resolve().parent
html = (root / "index.html").read_text()
assert "<header" not in html and 'id="score"' not in html
for asset in ["style.css", "app.js", "data.js", "explanations.js"]:
    digest = sha256((root / asset).read_bytes()).hexdigest()[:12]
    html = html.replace(asset + "?v=plain1", asset).replace(asset + '"', asset + '?v=' + digest + '"')
(root / "practice.html").write_text("<!-- Generated from index.html by build_embed.py -->\n" + html)
