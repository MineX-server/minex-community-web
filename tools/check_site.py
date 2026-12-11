#!/usr/bin/env python3
"""Check that a community website still serves MineX's own client files unchanged.

Give it the website's address and a SHA256SUMS manifest (lines of "<sha256>  <path>").
It downloads each listed file once and compares its SHA-256. It prints "unchanged" when
every file matches and "ALERT" with the changed paths otherwise (exit code 1).

Limits: a website can show one thing to this checker and another to a player, so a pass
is a signal, not proof. The real protection is on MineX's side: sign-in and anything that
moves value happen on MineX's own website, never inside a community page.
"""
import argparse
import hashlib
import ipaddress
import re
import sys
from pathlib import Path, PurePosixPath
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

MAX_BYTES = 64 * 1024 * 1024
# A generic browser user agent: a site that recognises the checker could serve it a clean copy.
USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"
LINE = re.compile(r"^([0-9a-fA-F]{64}) [ *]?(\S.*)$")


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def parse_manifest(text):
    entries = []
    for number, raw in enumerate(text.splitlines(), 1):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        match = LINE.match(line)
        if not match:
            raise ValueError(f"line {number}: expected '<sha256>  <path>'")
        digest, name = match.group(1).lower(), match.group(2)
        path = PurePosixPath(name)
        if path.is_absolute() or ".." in path.parts or "\\" in name or path.as_posix() != name:
            raise ValueError(f"line {number}: invalid path")
        entries.append((digest, name))
    if not entries:
        raise ValueError("manifest lists no files")
    return entries


def is_loopback(host):
    if host == "localhost":
        return True
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return False


def base_url(url):
    parts = urlsplit(url)
    if parts.scheme not in ("https", "http") or not parts.hostname:
        raise ValueError("the website address must start with https://")
    if parts.scheme == "http" and not is_loopback(parts.hostname):
        raise ValueError("plain http is only accepted for a local test address")
    if parts.username or parts.password or parts.query or parts.fragment:
        raise ValueError("the website address must not carry credentials, a query or a fragment")
    return url if url.endswith("/") else url + "/"


def fetch_digest(opener, url, timeout):
    request = Request(url, headers={"User-Agent": USER_AGENT, "Cache-Control": "no-cache"})
    with opener.open(request, timeout=timeout) as response:
        digest = hashlib.sha256()
        size = 0
        while True:
            chunk = response.read(65536)
            if not chunk:
                break
            size += len(chunk)
            if size > MAX_BYTES:
                raise ValueError("file is larger than the checker accepts")
            digest.update(chunk)
        return digest.hexdigest()


def check_site(url, manifest_text, timeout=15):
    """Return a list of (path, problem) for every file that is not served unchanged."""
    base = base_url(url)
    opener = build_opener(NoRedirect)
    problems = []
    for expected, name in parse_manifest(manifest_text):
        target = urljoin(base, quote(name))
        try:
            actual = fetch_digest(opener, target, timeout)
        except HTTPError as error:
            problems.append((name, f"HTTP {error.code}"))
            continue
        except (URLError, OSError, ValueError) as error:
            problems.append((name, f"not readable ({getattr(error, 'reason', error)})"))
            continue
        if actual != expected:
            problems.append((name, "changed"))
    return problems


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("url", help="the community website, for example https://play.example.invalid/")
    parser.add_argument("manifest", type=Path, help="SHA256SUMS of the MineX client release")
    parser.add_argument("--timeout", type=float, default=15)
    args = parser.parse_args(argv)
    try:
        problems = check_site(args.url, args.manifest.read_text(encoding="utf-8"), args.timeout)
    except (OSError, ValueError) as error:
        print(f"error: {error}", file=sys.stderr)
        return 2
    if not problems:
        print("unchanged: every listed file matches the release")
        return 0
    for name, problem in problems:
        print(f"ALERT: {name}: {problem}")
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
