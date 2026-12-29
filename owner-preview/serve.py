#!/usr/bin/env python3
"""Private, owner-authenticated Malachite staging gateway for Render."""
from __future__ import annotations

import base64
import datetime as dt
import hashlib
import hmac
import json
import os
from pathlib import Path
import re
import shutil
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.error import HTTPError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / ".owner-preview-public"
TEST_PROJECT = "sbawknyxcjslvhknomkd"
TEST_URL = "https://sbawknyxcjslvhknomkd.supabase.co"
TEST_KEY = "sb_publishable_rXT4ztk4NLX-PeK2spwzqg_UcKMnRD5"
PROD_PROJECT = "tscsmemsvgacqioncash"
PROD_KEY = "sb_publishable_XDpqSzsPNeVduv6aGyjuoA_suakeFN0"
STATIC_SUFFIXES = {".html", ".js", ".css", ".webmanifest", ".svg", ".png", ".jpg", ".jpeg", ".webp", ".gif", ".ico", ".woff", ".woff2", ".ttf", ".json"}
EXCLUDED_FILES = {"upload-campaign-videos.html", "robots.txt", "sitemap.xml"}
EXCLUDED_DIRS = {".git", ".github", ".owner-preview-public", "android", "docs", "scripts", "supabase", "node_modules", ".vercel", ".render"}

def require_test_environment() -> None:
    if os.environ.get("MALACHITE_TEST_PROJECT_ID") != TEST_PROJECT:
        raise SystemExit("Refusing to build: MALACHITE_TEST_PROJECT_ID must be the isolated test project.")
    if os.environ.get("MALACHITE_TEST_SUPABASE_URL") != TEST_URL:
        raise SystemExit("Refusing to build: Supabase URL is not the isolated test project.")
    if os.environ.get("MALACHITE_PAYMENTS_ENABLED", "false").lower() != "false":
        raise SystemExit("Refusing to build: real payments must remain disabled.")
    username = os.environ.get("MALACHITE_OWNER_USER", "").strip()
    password = os.environ.get("MALACHITE_OWNER_PASSWORD", "")
    session_secret = os.environ.get("MALACHITE_OWNER_SESSION_SECRET", "")
    if len(username) < 3 or len(password) < 28 or len(session_secret) < 32:
        raise SystemExit("Refusing to build: owner login or session-signing credentials are missing or too weak.")

def build() -> None:
    require_test_environment()
    if not (ROOT / "index.html").is_file() or not (ROOT / "app-core.js").is_file():
        raise SystemExit("Candidate app entry files are missing.")
    if PUBLIC.exists():
        shutil.rmtree(PUBLIC)
    PUBLIC.mkdir(parents=True)

    for path in ROOT.iterdir():
        if path.is_file() and path.suffix.lower() in STATIC_SUFFIXES and path.name not in EXCLUDED_FILES and not path.name.startswith("."):
            shutil.copy2(path, PUBLIC / path.name)
        elif path.is_dir() and path.name in {"assets", "icons"}:
            shutil.copytree(path, PUBLIC / path.name, dirs_exist_ok=True)

    core_path = PUBLIC / "app-core.js"
    core = core_path.read_text(encoding="utf-8")
    core, replacements = re.subn(r"(?m)^var malCallPreviewHost=.*?;\s*$", "var malCallPreviewHost=true;", core, count=1)
    if replacements != 1:
        raise SystemExit("Could not force the test-only Supabase selector in app-core.js.")
    core, url_count = re.subn(r"(?m)^var malSupabaseUrl=.*?;$", "var malSupabaseUrl='" + TEST_URL + "';", core, count=1)
    core, key_count = re.subn(r"(?m)^var malSupabaseAnonKey=.*?;$", "var malSupabaseAnonKey='" + TEST_KEY + "';", core, count=1)
    if url_count != 1 or key_count != 1:
        raise SystemExit("Could not replace both Supabase configuration constants with test-only values.")
    # The welcome animation currently points to a production Storage object. Keep the local SVG poster and disable that external media request.
    core = core.replace("https://" + PROD_PROJECT + ".supabase.co/storage/v1/object/public/malachite-campaign-media/animation-accueil.mp4", "data:video/mp4;base64,")
    if TEST_PROJECT not in core or TEST_KEY not in core:
        raise SystemExit("Candidate app-core.js does not contain the expected test Supabase configuration.")
    if PROD_PROJECT in core or PROD_KEY in core:
        raise SystemExit("Production Supabase configuration remains in the built client.")
    core_path.write_text(core, encoding="utf-8")

    # Remove production canonical/preconnect hints and mark the private preview non-indexable.
    index_path = PUBLIC / "index.html"
    html = index_path.read_text(encoding="utf-8")
    html = re.sub(r"<link[^>]+rel=['\"]canonical['\"][^>]*>", "", html, flags=re.I)
    html = re.sub(r"<meta[^>]+property=['\"]og:url['\"][^>]*>", "", html, flags=re.I)
    html = re.sub(r"<meta[^>]+name=['\"]robots['\"][^>]*>", '<meta name="robots" content="noindex,nofollow,noarchive">', html, flags=re.I)
    html = html.replace('href="https://' + PROD_PROJECT + '.supabase.co"', 'href="' + TEST_URL + '"')
    html = html.replace("</head>", '<meta name="malachite-preview" content="owner-private"><meta name="malachite-preview-commit" content="' + (os.environ.get("VERCEL_GIT_COMMIT_SHA") or os.environ.get("RENDER_GIT_COMMIT", "local-build")) + '"></head>')
    index_path.write_text(html, encoding="utf-8")

    # Private owner preview: do not cache protected app documents or assets.
    # Keep push/notification handlers, preserve the explicit SKIP_WAITING update action,
    # and remove any previous Malachite app caches when the owner accepts this worker.
    worker = PUBLIC / "sw.js"
    if worker.exists():
        sw = worker.read_text(encoding="utf-8")
        install_marker = 'self.addEventListener("install", (event) => {'
        message_marker = 'self.addEventListener("message", (event) => {'
        activate_marker = 'self.addEventListener("activate", (event) => {'
        fetch_marker = 'self.addEventListener("fetch", (event) => {'
        notification_marker = 'self.addEventListener("notificationclick", (event) => {'
        install_start = sw.find(install_marker)
        message_start = sw.find(message_marker, install_start)
        activate_start = sw.find(activate_marker, message_start)
        fetch_start = sw.find(fetch_marker, activate_start)
        notification_start = sw.find(notification_marker, fetch_start)
        if min(install_start, message_start, activate_start, fetch_start, notification_start) < 0:
            raise SystemExit("Could not safely isolate the private service-worker cache handlers.")
        safe_install = '''self.addEventListener("install", (event) => {
  event.waitUntil(Promise.resolve());
});

'''
        safe_activate = '''self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter((key) => key.startsWith("malachite-static-") || key.startsWith("malachite-owner-"))
        .map((key) => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

'''
        sw = sw[:install_start] + safe_install + sw[message_start:activate_start] + safe_activate + sw[notification_start:]
        if "self.addEventListener(\"push\"" not in sw or "self.addEventListener(\"notificationclick\"" not in sw:
            raise SystemExit("Private service worker lost push or notification-click handling.")
        if any(marker in sw for marker in ("caches.open(", "cache.put(", "cache.match(")):
            raise SystemExit("Private service worker still contains an app asset cache path.")
        worker.write_text(sw, encoding="utf-8")

    # The live marketing pages reference production campaign MP4s. Do not request those from a private test build.
    # Keep the surrounding video elements but replace only production MP4 sources with an empty local data URI.
    text_suffixes = {".js", ".mjs", ".html", ".css", ".json", ".webmanifest", ".xml", ".txt"}
    for asset in PUBLIC.rglob("*"):
        if not asset.is_file() or asset.suffix.lower() not in text_suffixes:
            continue
        source = asset.read_text(encoding="utf-8", errors="replace")
        safe_source = re.sub(
            r"""https://""" + re.escape(PROD_PROJECT) + r"""\.supabase\.co/storage/v1/object/public/malachite-campaign-media/[^\s"\x27<>]+\.mp4(?:\?[^\s"\x27<>]*)?""",
            "data:video/mp4;base64,",
            source,
            flags=re.I,
        )
        if safe_source != source:
            asset.write_text(safe_source, encoding="utf-8")

    # Fail closed if any shipped text asset contains a production project reference or secret.
    for asset in PUBLIC.rglob("*"):
        if not asset.is_file() or asset.suffix.lower() not in text_suffixes:
            continue
        source = asset.read_text(encoding="utf-8", errors="replace")
        relative = str(asset.relative_to(PUBLIC))
        if PROD_PROJECT in source or PROD_KEY in source:
            raise SystemExit("Production Supabase reference detected in shipped asset: " + relative)
        if re.search(r"sb_secret_[A-Za-z0-9_-]+|service_role|SUPABASE_SERVICE_ROLE_KEY|BEGIN (RSA |EC )?PRIVATE KEY", source, re.I):
            raise SystemExit("Possible server secret detected in shipped asset: " + relative)
        if re.search(r"MAL_PAYMENTS_ENABLED\s*=\s*true|paymentsEnabled\s*:\s*true", source, re.I):
            raise SystemExit("Real payment activation detected in shipped asset: " + relative)

    sha = os.environ.get("VERCEL_GIT_COMMIT_SHA") or (os.environ.get("VERCEL_GIT_COMMIT_SHA") or os.environ.get("RENDER_GIT_COMMIT", "local-build"))
    version = {
        "application": "Malachite",
        "version": "owner-preview-" + sha[:12],
        "commit": sha,
        "branch": os.environ.get("VERCEL_GIT_COMMIT_REF") or os.environ.get("RENDER_GIT_BRANCH", "stabilisation-2027-safe-base"),
        "built_at_utc": dt.datetime.now(dt.timezone.utc).isoformat(),
        "supabase_project": TEST_PROJECT,
        "payments_enabled": False,
        "checks": {"test_project_forced": True, "production_reference_absent": True, "owner_gateway_required": True}
    }
    (PUBLIC / "preview-version.json").write_text(json.dumps(version, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Private preview build prepared:", json.dumps(version, ensure_ascii=False))

class OwnerHandler(SimpleHTTPRequestHandler):
    server_version = "MalachiteOwnerPreview"
    sys_version = ""

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PUBLIC), **kwargs)

    def _authorized(self) -> bool:
        if self.path.split("?", 1)[0] == "/healthz":
            return True
        username = os.environ.get("MALACHITE_OWNER_USER", "")
        password = os.environ.get("MALACHITE_OWNER_PASSWORD", "")
        expected = "Basic " + base64.b64encode((username + ":" + password).encode()).decode()
        supplied = self.headers.get("Authorization", "")
        return bool(username and password) and hmac.compare_digest(supplied, expected)

    def _guard(self) -> bool:
        if self._authorized():
            return True
        self.send_response(401)
        self.send_header("WWW-Authenticate", 'Basic realm="Malachite private preview", charset="UTF-8"')
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", "0")
        self.end_headers()
        return False

    def _headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Permissions-Policy", "camera=(self), microphone=(self), geolocation=(self)")
        self.send_header("X-Robots-Tag", "noindex, nofollow, noarchive")
        self.send_header("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
        self.send_header("Cache-Control", "no-store, private, max-age=0")

    def end_headers(self):
        self._headers()
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)
        return None

    def translate_path(self, path):
        translated = Path(super().translate_path(path))
        try:
            translated.resolve().relative_to(PUBLIC.resolve())
        except ValueError:
            return str(PUBLIC / "__not_found__")
        if any(part.startswith(".") for part in translated.relative_to(PUBLIC).parts):
            return str(PUBLIC / "__not_found__")
        return str(translated)

    def do_GET(self):
        if not self._guard():
            return
        if self.path.split("?", 1)[0] == "/healthz":
            payload = json.dumps({"status": "ok", "service": "malachite-owner-preview"}).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
            return
        super().do_GET()

    def do_HEAD(self):
        if not self._guard():
            return
        super().do_HEAD()

    def do_POST(self):
        self.send_error(405)

    def do_PUT(self):
        self.send_error(405)

    def do_DELETE(self):
        self.send_error(405)

    def log_message(self, fmt, *args):
        print("preview:", fmt % args)

def serve() -> None:
    require_test_environment()
    if not (PUBLIC / "index.html").is_file():
        build()
    port = int(os.environ.get("PORT", "10000"))
    server = ThreadingHTTPServer(("0.0.0.0", port), OwnerHandler)
    print("Malachite owner-only preview listening on", port)
    server.serve_forever()

def self_test() -> None:
    require_test_environment()
    if not (PUBLIC / "index.html").is_file():
        build()
    server = ThreadingHTTPServer(("127.0.0.1", 0), OwnerHandler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base = "http://127.0.0.1:" + str(server.server_port)
    try:
        from http.client import HTTPConnection
        for path, expected in [("/", 401), ("/app-core.js", 401), ("/supabase/migrations/anything.sql", 401)]:
            connection = HTTPConnection("127.0.0.1", server.server_port, timeout=3)
            connection.request("GET", path, headers={"Connection": "close"})
            response = connection.getresponse()
            status = response.status
            response.read()
            connection.close()
            if status != expected:
                raise SystemExit("Unauthenticated request returned " + str(status) + " for " + path)
        token = base64.b64encode((os.environ["MALACHITE_OWNER_USER"] + ":" + os.environ["MALACHITE_OWNER_PASSWORD"]).encode()).decode()
        request = Request(base + "/", headers={"Authorization": "Basic " + token})
        with urlopen(request, timeout=3) as response:
            if response.status != 200 or b"Malachite" not in response.read(250000):
                raise SystemExit("Authenticated application entry failed.")
        for path in ["/supabase/migrations/anything.sql", "/scripts/validate.mjs", "/.github/workflows/ci.yml", "/upload-campaign-videos.html"]:
            request = Request(base + path, headers={"Authorization": "Basic " + token})
            try:
                urlopen(request, timeout=3)
                raise SystemExit("Internal source path unexpectedly served: " + path)
            except HTTPError as exc:
                if exc.code != 404:
                    raise SystemExit("Internal path returned unexpected status " + str(exc.code) + ": " + path)
        request = Request(base + "/healthz")
        with urlopen(request, timeout=3) as response:
            if response.status != 200:
                raise SystemExit("Health endpoint failed.")
        print("Owner preview gateway self-test: PASS (401 unauthenticated, 200 authenticated, internal paths 404).")
    finally:
        server.shutdown()
        server.server_close()

if __name__ == "__main__":
    command = sys.argv[1] if len(sys.argv) > 1 else "serve"
    if command == "build":
        build()
    elif command == "self-test":
        self_test()
    elif command == "serve":
        serve()
    else:
        raise SystemExit("Usage: python3 owner-preview/serve.py [build|self-test|serve]")
