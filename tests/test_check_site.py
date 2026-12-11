import contextlib
import functools
import hashlib
import io
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import tempfile
import threading
import unittest

from tools.check_site import base_url, check_site, main, parse_manifest


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class CheckSiteTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.site = Path(self.temp.name)
        (self.site / "pkg").mkdir()
        self.files = {"index.html": b"<!doctype html><title>client</title>", "pkg/engine.js": b"export const x = 1;\n"}
        for name, body in self.files.items():
            (self.site / name).write_bytes(body)
        self.manifest = "".join(f"{hashlib.sha256(body).hexdigest()}  {name}\n" for name, body in self.files.items())
        handler = functools.partial(QuietHandler, directory=str(self.site))
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.url = f"http://127.0.0.1:{self.server.server_port}/"

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join(timeout=2)
        self.temp.cleanup()

    def test_unchanged_site_passes(self):
        self.assertEqual(check_site(self.url, self.manifest, timeout=3), [])

    def test_modified_page_is_reported(self):
        (self.site / "index.html").write_bytes(b"<!doctype html><script>steal()</script>")
        self.assertEqual(check_site(self.url, self.manifest, timeout=3), [("index.html", "changed")])

    def test_missing_file_is_reported(self):
        (self.site / "pkg/engine.js").unlink()
        self.assertEqual(check_site(self.url, self.manifest, timeout=3), [("pkg/engine.js", "HTTP 404")])

    def test_command_line_exit_codes(self):
        manifest = self.site / "SHA256SUMS"
        manifest.write_text(self.manifest)
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            self.assertEqual(main([self.url, str(manifest), "--timeout", "3"]), 0)
        self.assertIn("unchanged", output.getvalue())
        (self.site / "index.html").write_bytes(b"changed")
        output = io.StringIO()
        with contextlib.redirect_stdout(output):
            self.assertEqual(main([self.url, str(manifest), "--timeout", "3"]), 1)
        self.assertIn("ALERT: index.html: changed", output.getvalue())

    def test_manifest_cannot_leave_the_site(self):
        digest = "0" * 64
        for name in ("../secret", "/etc/passwd", "a\\b"):
            with self.assertRaises(ValueError):
                parse_manifest(f"{digest}  {name}\n")
        with self.assertRaises(ValueError):
            parse_manifest("# only a comment\n")

    def test_remote_address_must_be_https_without_credentials(self):
        with self.assertRaises(ValueError):
            base_url("http://play.example.invalid/")
        with self.assertRaises(ValueError):
            base_url("https://" + "user:pass" + "@play.example.invalid/")
        with self.assertRaises(ValueError):
            base_url("file:///etc/")
        self.assertEqual(base_url("https://play.example.invalid"), "https://play.example.invalid/")


if __name__ == "__main__":
    unittest.main()
