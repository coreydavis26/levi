"""Local-only web server for the LEVI cybersecurity learning dashboard."""

from __future__ import annotations

import json
import os
import platform
import shutil
import socket
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse


BASE_DIR = Path(__file__).resolve().parent
DEMO_DATA_PATH = BASE_DIR / "data" / "demo_data.json"
STARTED_AT = time.monotonic()


def load_demo_data() -> dict:
    """Read the static, clearly labeled example records."""
    with DEMO_DATA_PATH.open(encoding="utf-8") as data_file:
        return json.load(data_file)


def get_system_status() -> dict:
    """Return basic read-only details about the computer running LEVI."""
    disk = shutil.disk_usage(BASE_DIR)
    try:
        interfaces = len(socket.if_nameindex())
    except OSError:
        interfaces = None

    try:
        load_average = round(os.getloadavg()[0], 2)
    except (AttributeError, OSError):
        load_average = None

    return {
        "state": "ONLINE",
        "platform": f"{platform.system()} {platform.release()}",
        "python": platform.python_version(),
        "cpu_count": os.cpu_count(),
        "interface_count": interfaces,
        "load_average_1m": load_average,
        "disk_free_bytes": disk.free,
        "disk_total_bytes": disk.total,
        "uptime_seconds": int(time.monotonic() - STARTED_AT),
        "updated_at": time.strftime("%Y-%m-%d %H:%M:%S %Z"),
    }


class LeviHandler(BaseHTTPRequestHandler):
    """Serve LEVI's page, static files, and read-only JSON endpoints."""

    def do_GET(self) -> None:  # noqa: N802 - BaseHTTPRequestHandler API name
        path = urlparse(self.path).path
        if path == "/":
            self.send_file(BASE_DIR / "templates" / "index.html", "text/html; charset=utf-8")
        elif path == "/api/status":
            self.send_json(get_system_status())
        elif path == "/api/demo":
            self.send_json(load_demo_data())
        elif path.startswith("/static/"):
            self.serve_static(path.removeprefix("/static/"))
        else:
            self.send_error(404, "Not found")

    def serve_static(self, relative_path: str) -> None:
        root = (BASE_DIR / "static").resolve()
        requested = (root / relative_path).resolve()
        if root not in requested.parents or not requested.is_file():
            self.send_error(404, "Not found")
            return
        content_type = "text/plain; charset=utf-8"
        if requested.suffix == ".css":
            content_type = "text/css; charset=utf-8"
        elif requested.suffix == ".js":
            content_type = "text/javascript; charset=utf-8"
        self.send_file(requested, content_type)

    def send_file(self, file_path: Path, content_type: str) -> None:
        try:
            content = file_path.read_bytes()
        except OSError:
            self.send_error(404, "Not found")
            return
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(content)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(content)

    def send_json(self, value: dict) -> None:
        content = json.dumps(value).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(content)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(content)

    def log_message(self, format_string: str, *args: object) -> None:
        print(f"[LEVI] {self.address_string()} - {format_string % args}")


def main() -> None:
    port = int(os.environ.get("LEVI_PORT", "8765"))
    server = ThreadingHTTPServer(("127.0.0.1", port), LeviHandler)
    print(f"LEVI is running at http://127.0.0.1:{port}")
    print("Local-only mode. Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nLEVI stopped.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
