import shutil
import subprocess
import unittest

from tools.check_public import ROOT


@unittest.skipUnless(shutil.which("node"), "Node.js is not installed")
class DoorNodeTests(unittest.TestCase):
    def test_door_package_tests_pass(self):
        version = subprocess.run(["node", "--version"], capture_output=True, text=True, check=True).stdout.strip()
        self.assertGreaterEqual(int(version.lstrip("v").split(".")[0]), 20, "the door needs Node.js 20 or later")
        result = subprocess.run(["node", "--test", "door/test/door.test.mjs"], cwd=ROOT, capture_output=True, text=True, timeout=120)
        self.assertEqual(result.returncode, 0, result.stdout[-2000:] + result.stderr[-2000:])


if __name__ == "__main__":
    unittest.main()
