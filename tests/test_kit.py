import json
import re
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
KIT = ROOT / "kit"
STATUSES = {"public", "operator", "minex-layer", "minex-pending", "minex-service", "not-included"}


class KitPiecesTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads((KIT / "pieces.json").read_text(encoding="utf-8"))
        cls.pieces = {piece["id"]: piece for piece in cls.data["pieces"]}

    def test_every_piece_is_complete(self):
        self.assertEqual(set(self.data["statuses"]), STATUSES)
        self.assertEqual(len(self.pieces), len(self.data["pieces"]), "duplicate piece id")
        for piece in self.data["pieces"]:
            for field in ("id", "name", "source", "licence", "status", "provider"):
                self.assertIn(field, piece, piece.get("id"))
            self.assertIn(piece["status"], STATUSES, piece["id"])
            if piece["status"] == "not-included":
                self.assertTrue(piece.get("alternative"), piece["id"])

    def test_engine_is_pinned_to_a_full_commit(self):
        engine = self.pieces["engine"]
        self.assertEqual(engine["status"], "public")
        self.assertRegex(engine["ref"], r"^[0-9a-f]{40}$")
        self.assertRegex(engine["source"], r"^https://github\.com/[\w.-]+/[\w.-]+$")

    def test_game_resources_never_come_from_minex(self):
        resources = self.pieces["game-resources"]
        self.assertEqual(resources["status"], "operator")
        self.assertIn("Never from MineX", resources["provider"])

    def test_restricted_pieces_ship_nothing(self):
        layer = KIT / "minex-layer" / "public"
        for piece_id in ("typing-indicator", "move-animations"):
            self.assertEqual(self.pieces[piece_id]["status"], "not-included")
        if layer.exists():
            names = {path.name.lower() for path in layer.rglob("*")}
            for word in ("watut", "punchy", ".mxp"):
                self.assertFalse(any(word in name for name in names), word)

    def test_layer_checksums_match_the_files(self):
        import hashlib
        layer = KIT / "minex-layer" / "public"
        listed = {}
        for line in (KIT / "minex-layer" / "SHA256SUMS").read_text(encoding="utf-8").splitlines():
            digest, name = line.split("  ", 1)
            listed[name] = digest
        actual = {p.relative_to(layer).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest() for p in layer.rglob("*") if p.is_file()}
        self.assertEqual(listed, actual, "run: (cd kit/minex-layer/public && find . -type f | sed 's#^./##' | sort | xargs sha256sum > ../SHA256SUMS)")


class AssembleTests(unittest.TestCase):
    def run_script(self, *args):
        return subprocess.run(["bash", str(KIT / "assemble.sh"), *args], capture_output=True, text=True, timeout=30)

    def test_dry_run_prints_the_plan_and_writes_nothing(self):
        before = sorted(path.name for path in KIT.iterdir())
        result = self.run_script("--dry-run", "--door", "test-door")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("484c3a56fa9c", result.stdout)
        self.assertIn("[operator] Prepared game resources", result.stdout)
        self.assertIn("door test-door, name '', entrance wss://play.minex.gg", result.stdout)
        self.assertEqual(sorted(path.name for path in KIT.iterdir()), before)

    def test_bad_door_and_entrance_are_refused(self):
        self.assertEqual(self.run_script("--dry-run", "--door", "Bad Door").returncode, 2)
        self.assertEqual(self.run_script("--dry-run", "--door", "ok", "--entrance", "ws://x").returncode, 2)
        self.assertEqual(self.run_script("--door", "").returncode, 2)

    def test_script_never_deletes(self):
        text = (KIT / "assemble.sh").read_text(encoding="utf-8")
        self.assertIsNone(re.search(r"\brm\s", text))


if __name__ == "__main__":
    unittest.main()
