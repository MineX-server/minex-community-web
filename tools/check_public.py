#!/usr/bin/env python3
"""Check only this clean public package; never export a private workspace."""
import argparse
import os
from pathlib import Path, PurePosixPath
import re

ROOT = Path(__file__).resolve().parents[1]
PATTERNS = {
    "private operational path": re.compile(r"/(?:root|var/lib|var/www|etc/nginx)/"),
    "private key block": re.compile(r"-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----"),
    "GitHub credential": re.compile(r"(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{35,})"),
    "credential-bearing URL": re.compile(r"https?://[^\s/@:]+:[^\s/@]+@"),
    "live approval link": re.compile(r"https://[^\s]+/(?:sign|consent|withdraw)/[0-9a-f-]{36}\?t=", re.I),
    "production installation identifier": re.compile(r"\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b", re.I),
    "game file download address": re.compile(
        r"(?:piston-(?:meta|data)\.mojang\.com|launcher(?:meta)?\.mojang\.com|(?:resources\.download|libraries)\.minecraft\.net)", re.I
    ),
}

# This package never carries game files, prepared game data, or archives of them.
# These names are refused even when someone lists them in PUBLIC_FILES.txt.
GAME_FILE_SUFFIXES = (".jar", ".nbt", ".mca", ".mcr", ".ogg", ".tar.gz", ".tgz", ".zip")
GAME_FILE_NAMES = {"gameplay-facts.json", "pack.mcmeta", "version_manifest.json", "version_manifest_v2.json"}
GAME_FILE_DIRS = ({"assets", "minecraft"}, {"data", "minecraft"}, {".minecraft"}, {"horizon-client"})


# MineX's page layer for community copies may carry a few pictures and fonts: only these kinds, only in that folder,
# only when the file really is that kind (its first bytes), and small. Everything else must be text.
BINARY_ASSET_DIR = "kit/minex-layer/public/"
BINARY_MAGIC = {".png": (b"\x89PNG\r\n\x1a\n",), ".webp": (b"RIFF",), ".woff2": (b"wOF2",), ".ttf": (b"\x00\x01\x00\x00", b"true")}
BINARY_MAX_BYTES = 512 * 1024


def binary_asset_reason(item, relative):
    """None for an allowed picture or font; a reason for anything else that is not text."""
    suffix = PurePosixPath(relative).suffix.lower()
    if not relative.startswith(BINARY_ASSET_DIR) or suffix not in BINARY_MAGIC:
        return "unreadable or non-text content"
    data = item.read_bytes()
    if len(data) > BINARY_MAX_BYTES:
        return "binary asset too large"
    if not data.startswith(BINARY_MAGIC[suffix]) or (suffix == ".webp" and data[8:12] != b"WEBP"):
        return "binary asset is not what its name says"
    return None


def game_file_reason(relative):
    path = PurePosixPath(relative)
    name = path.name.lower()
    parts = {part.lower() for part in path.parts[:-1]}
    if name.endswith(GAME_FILE_SUFFIXES):
        return "game file or archive not allowed"
    if name in GAME_FILE_NAMES:
        return "game data file not allowed"
    if any(group <= parts for group in GAME_FILE_DIRS):
        return "game asset folder not allowed"
    return None


def inventory(root):
    lines = (root / "PUBLIC_FILES.txt").read_text(encoding="utf-8").splitlines()
    entries = [line for line in lines if line and not line.startswith("#")]
    if len(entries) != len(set(entries)):
        raise ValueError("duplicate public file entry")
    for name in entries:
        path = PurePosixPath(name)
        if path.is_absolute() or ".." in path.parts or "\\" in name or path.as_posix() != name:
            raise ValueError("invalid public file entry")
    return set(entries)


def check(root=ROOT):
    root = Path(root).resolve()
    errors = []
    try:
        expected = inventory(root)
    except (ValueError, OSError) as error:
        return [f"PUBLIC_FILES.txt: {error}"]
    actual = set()
    for folder, dirs, files in os.walk(root, followlinks=False):
        dirs[:] = [name for name in dirs if name not in (".git", "__pycache__")]
        for name in list(dirs):
            item = Path(folder) / name
            if item.is_symlink():
                errors.append(f"{item.relative_to(root)}: symlink not allowed")
                dirs.remove(name)
        for name in files:
            item = Path(folder) / name
            relative = item.relative_to(root).as_posix()
            if item.is_symlink():
                errors.append(f"{relative}: symlink not allowed")
                continue
            if name.endswith(".pyc"):
                continue
            reason = game_file_reason(relative)
            if reason:
                errors.append(f"{relative}: {reason}")
            actual.add(relative)
    for name in sorted(actual - expected):
        errors.append(f"{name}: unexpected file")
    for name in sorted(expected - actual):
        errors.append(f"{name}: missing public file")
    for name in sorted(actual & expected):
        item = root / name
        try:
            text = item.read_text(encoding="utf-8")
        except (OSError, UnicodeError):
            reason = binary_asset_reason(item, name) if item.is_file() else "unreadable or non-text content"
            if reason:
                errors.append(f"{name}: {reason}")
            continue
        for label, pattern in PATTERNS.items():
            if pattern.search(text):
                errors.append(f"{name}: {label}")
        if name.endswith(".md"):
            if text.count("```") % 2:
                errors.append(f"{name}: unclosed code fence")
            for target in re.findall(r"\]\(([^)]+)\)", text):
                if target.startswith(("https://", "http://", "#")):
                    continue
                target = target.split("#", 1)[0]
                resolved = (item.parent / target).resolve()
                if not resolved.is_relative_to(root) or not resolved.is_file():
                    errors.append(f"{name}: broken or non-local package link")
    return errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=ROOT)
    args = parser.parse_args()
    errors = check(args.root)
    if errors:
        for error in errors:
            print(error)
        raise SystemExit(1)
    print(f"PASS: {len(inventory(args.root))} public files; inventory, links, and content patterns checked.")
    print("Manual review of the publication diff is still required.")


if __name__ == "__main__":
    main()
