#!/usr/bin/env python3
"""Build a public-only Malachite preview isolated from production Supabase."""
from pathlib import Path
import shutil
import sys

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "vercel-staging-site"
REPLACEMENTS = {
    "tscsmemsvgacqioncash": "sbawknyxcjslvhknomkd",
    "sb_publishable_XDpqSzsPNeVduv6aGyjuoA_suakeFN0": "sb_publishable_rXT4ztk4NLX-PeK2spwzqg_UcKMnRD5",
}
SKIP = {".git", "node_modules", "android", "supabase", ".github", "scripts", "docs", "render-site", "vercel-staging-site", ".vercel"}
TEXT_EXT = {".html", ".js", ".css", ".json", ".webmanifest", ".txt", ".xml", ".svg"}
ASSET_EXT = {".html", ".js", ".css", ".json", ".webmanifest", ".txt", ".xml", ".svg", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".ico", ".woff", ".woff2", ".ttf", ".otf", ".mp4", ".webm", ".mp3", ".ogg", ".pdf", ".wasm"}

counts = {k: 0 for k in REPLACEMENTS}
for path in ROOT.rglob("*"):
    if not path.is_file() or any(part in SKIP for part in path.relative_to(ROOT).parts):
        continue
    if path.suffix.lower() not in TEXT_EXT:
        continue
    try:
        source = path.read_text(encoding="utf-8")
    except (UnicodeDecodeError, OSError):
        continue
    for old, new in REPLACEMENTS.items():
        counts[old] += source.count(old)
        source = source.replace(old, new)
    path.write_text(source, encoding="utf-8")

if not all(counts.values()):
    raise SystemExit(f"STAGING GUARD: expected production Supabase values not found: {counts}")

for path in ROOT.rglob("*"):
    if not path.is_file() or any(part in SKIP for part in path.relative_to(ROOT).parts):
        continue
    if path.suffix.lower() not in TEXT_EXT:
        continue
    try:
        source = path.read_text(encoding="utf-8")
    except (UnicodeDecodeError, OSError):
        continue
    if any(old in source for old in REPLACEMENTS):
        raise SystemExit(f"STAGING GUARD: production Supabase value remains in {path}")

index = ROOT / "index.html"
html = index.read_text(encoding="utf-8")
html = html.replace('<meta name="robots" content="index,follow">', '<meta name="robots" content="noindex,nofollow">')
html = html.replace('<link rel="canonical" href="https://famousnadroj-sys.github.io/malachite/">', "")
html = html.replace('<meta property="og:url" content="https://famousnadroj-sys.github.io/malachite/">', "")
style = '<style>#mal-staging-banner{position:sticky;top:0;z-index:2147483000;background:#7c2d12;color:#fff;text-align:center;padding:9px 12px;font:700 12px/1.4 system-ui;letter-spacing:.02em}</style>'
banner = '<div id="mal-staging-banner" role="status">MALACHITE · APERÇU DE TEST · DONNÉES DE TEST UNIQUEMENT · PAIEMENTS DÉSACTIVÉS</div>'
if 'id="mal-staging-banner"' not in html:
    html = html.replace("</head>", style + "</head>", 1)
    pos = html.lower().find("<body")
    end = html.find(">", pos)
    if pos < 0 or end < 0:
        raise SystemExit("STAGING GUARD: malformed index.html body")
    html = html[:end + 1] + banner + html[end + 1:]
index.write_text(html, encoding="utf-8")

if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir(parents=True)
excluded = {"vercel.json", "sitemap.xml", "upload-campaign-videos.html"}
for item in ROOT.iterdir():
    if item.is_file() and item.suffix.lower() in ASSET_EXT and item.name not in excluded:
        shutil.copy2(item, OUT / item.name)
for folder in ("assets", "icons"):
    source = ROOT / folder
    if source.is_dir():
        shutil.copytree(source, OUT / folder)
(OUT / "robots.txt").write_text("User-agent: *\\nDisallow: /\\n", encoding="utf-8")
required = ["index.html", "decouvrir.html", "avatar-builder.html", "app-core.js", "malachite-business.js", "malachite-stories.js", "malachite-groups.js", "calls.js", "sw.js", "manifest.webmanifest"]
missing = [name for name in required if not (OUT / name).is_file()]
if missing:
    raise SystemExit(f"STAGING GUARD: missing public runtime files: {missing}")
print(f"STAGING BUILD PASSED: files={sum(1 for p in OUT.rglob('*') if p.is_file())}; isolated Supabase refs; production refs replaced={counts}")
