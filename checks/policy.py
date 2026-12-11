"""Check the published tree before a deploy."""

import re
from pathlib import Path

base = Path(__file__).resolve().parents[1] / "site"
value = "noindex, nofollow, noarchive, nosnippet"
assert (base / "robots.txt").read_text().splitlines() == [
    "User-agent: *",
    "Disallow: /",
]
assert value in (base.parent / "hosting/server.js").read_text()
assert (base / "index.html").exists() and (base / "404.html").exists()
for page in base.rglob("*.html"):
    html = page.read_text()
    assert '<meta name="robots" content="' + value + '">' in html.split("</head>")[0], (
        page
    )
    for ref in re.findall(r'(?:src|href)="([^"#]+)"', html):
        if not ref.startswith("https://") and ref != "/":
            assert (base / ref.lstrip("/")).is_file(), ref
print("Crawler policy and page references OK")
