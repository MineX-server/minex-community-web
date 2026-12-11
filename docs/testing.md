# Testing this repository

Run from the repository root with Python 3.10 or later:

```bash
python3 tools/check_public.py
python3 -m unittest discover -s tests -v
```

The door package has its own tests (Node.js 20 or later, no packages):

```bash
node --test door/test/door.test.mjs
```

`tests/test_door_node.py` runs them as part of the Python suite when Node.js is installed.
No third-party Python packages are required.
The test suite uses local fixtures and loopback HTTP connections.
It does not connect to MineX, GitHub, a wallet provider, or a blockchain.

## Public-content checks

The checker requires an explicit file inventory, rejects unexpected files and symlinks, refuses game files, prepared game data and archives even when listed, flags game file download addresses, checks local Markdown links, and flags common credential formats or private operational paths.
It excludes only Git metadata and conventional Python cache files/directories from the inventory.
A newly added public file must be reviewed and added to `PUBLIC_FILES.txt`.

Pattern matching cannot prove that a document contains no sensitive information.
Read the complete publication diff as well, including the content and history of a release candidate.
Do not run this checker over a production workspace and treat it as a publishing tool.

## Preview checks

The tests start the included server on a temporary loopback port.
They verify the preview page, the health response, response headers, missing routes, path traversal attempts, and unsupported write requests.
They also verify that the preview has no account form or game connection.

This is an installation smoke test, not a browser accessibility audit, performance benchmark, login integration test, or playable-client acceptance test.

## Door tests

They check the configuration rules, the signature checks (a key list from another root, an expired list, a swapped key, a tampered or replayed heartbeat answer, an answer for another door are all refused), the door's key file (mode 0600, never overwritten), every page's security headers, the landing page in each state (Play only when MineX says active; "pending approval" still explains), escaping of the community's text, the absence of any credential field, and the thin pilot's callback checks (state, issuer, code).
MineX's side of the protocol is tested in MineX's own repository, including a browser test of the whole link-door flow from a door on another site.

## Connected testing

Connected tests are specified in the [VPS test plan](vps-test-plan.md) and [roadmap](roadmap.md).
They require an explicitly designated environment and approved central installation.
Passing this repository's CI cannot grant installation approval or replace those tests.

## Reporting results

Include the commit, operating system, Python version, command, expected behavior, and actual result.
Use a minimal synthetic reproduction.
Use private reporting for sensitive findings as described in [SECURITY.md](../SECURITY.md).
