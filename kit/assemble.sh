#!/usr/bin/env bash
# kit/assemble.sh: put together a community copy of MineX's web game from its public pieces (kit/README.md).
#
#   kit/assemble.sh --door ID [--build] [--work DIR] [--out DIR] [--dry-run]
#
# 1. Fetches Horizon web at the commit pinned in kit/pieces.json and checks it is that commit.
# 2. Applies MineX's engine layer (kit/engine-patches/*.patch) when it has been published.
# 3. With --build: runs Horizon web's own build and package scripts. They need the game resources that Horizon web's
#    guide describes; this kit never fetches, prepares or ships them.
# 4. Copies the package into the site folder, adds MineX's page layer (kit/minex-layer/public/) when published, and
#    writes minex-config.json for the door.
# Nothing here is deleted: the site folder must be new or empty; the work folder new, empty or made by this script.
set -euo pipefail

KIT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORK="$KIT_DIR/work"
OUT="$KIT_DIR/out/site"
DOOR=""
NAME=""
ENTRANCE="wss://play.minex.gg"
SIGN_IN="https://minex.gg"
BUILD=0
DRY=0

usage() {
  sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//'
  echo
  echo "Options: --door ID (from MineX), --name \"Your community\" (shown in the menu), --build,"
  echo "         --work DIR (default kit/work), --out DIR (default kit/out/site),"
  echo "         --dry-run (print the steps only, no network, nothing written)"
}

while [ $# -gt 0 ]; do
  case "$1" in
    --door) DOOR="${2:-}"; shift 2 ;;
    --name) NAME="${2:-}"; shift 2 ;;
    --work) WORK="${2:-}"; shift 2 ;;
    --out) OUT="${2:-}"; shift 2 ;;
    --entrance) ENTRANCE="${2:-}"; shift 2 ;;
    --build) BUILD=1; shift ;;
    --dry-run) DRY=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $1" >&2; usage >&2; exit 2 ;;
  esac
done

if [ -z "$DOOR" ]; then
  if [ "$DRY" = 1 ]; then DOOR="your-door"; else echo "Missing --door ID: MineX gives it when it registers your site." >&2; exit 2; fi
fi
if ! [[ "$DOOR" =~ ^[a-z0-9][a-z0-9-]{1,62}$ ]]; then
  echo "The door id has lowercase letters, digits and hyphens only." >&2; exit 2
fi
if [ ${#NAME} -gt 40 ] || [[ "$NAME" =~ [\<\>\"] ]]; then
  echo "The community name has at most 40 characters and no < > or quotes." >&2; exit 2
fi
if ! [[ "$ENTRANCE" =~ ^wss://[a-z0-9.-]+(:[0-9]+)?$ ]]; then
  echo "The entrance must be a wss:// address with no path." >&2; exit 2
fi

# The engine's source and commit, from kit/pieces.json.
read -r ENGINE_SRC ENGINE_REF < <(python3 -I - "$KIT_DIR/pieces.json" <<'PY'
import json, sys
pieces = {p["id"]: p for p in json.load(open(sys.argv[1], encoding="utf-8"))["pieces"]}
engine = pieces["engine"]
print(engine["source"], engine["ref"])
PY
)
if ! [[ "$ENGINE_REF" =~ ^[0-9a-f]{40}$ ]] || ! [[ "$ENGINE_SRC" =~ ^https://github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$ ]]; then
  echo "kit/pieces.json: the engine needs a GitHub address and a full commit." >&2; exit 2
fi

shopt -s nullglob
PATCHES=("$KIT_DIR"/engine-patches/*.patch)
shopt -u nullglob
LAYER="$KIT_DIR/minex-layer/public"
SHADERS_SRC="$KIT_DIR/minex-layer/shaders-src"
ENGINE_DIR="$WORK/horizon-web"
PACKAGE="$ENGINE_DIR/web/out/horizon-web"

step() { printf '\n==> %s\n' "$*"; }
note() { printf '    %s\n' "$*"; }
run() {
  if [ "$DRY" = 1 ]; then printf '    $ %s\n' "$*"; else "$@"; fi
}
usable_dir() {  # new, empty, or holding the given marker file
  [ ! -e "$1" ] || [ -z "$(ls -A "$1")" ] || [ -f "$1/$2" ]
}

step "Engine: Horizon web at ${ENGINE_REF:0:12}"
note "Source: $ENGINE_SRC"
if [ -d "$ENGINE_DIR/.git" ] && [ -f "$ENGINE_DIR/.minex-kit-base" ]; then
  [ "$(cat "$ENGINE_DIR/.minex-kit-base")" = "$ENGINE_REF" ] || { echo "$ENGINE_DIR holds another commit: pick a new --work folder." >&2; exit 1; }
  note "Already fetched in $ENGINE_DIR."
else
  usable_dir "$ENGINE_DIR" ".minex-kit-base" || { echo "$ENGINE_DIR is not empty: pick a new --work folder." >&2; exit 1; }
  run mkdir -p "$ENGINE_DIR"
  run git -C "$ENGINE_DIR" init -q
  run git -C "$ENGINE_DIR" remote add origin "$ENGINE_SRC"
  run git -C "$ENGINE_DIR" fetch -q --depth 1 origin "$ENGINE_REF"
  run git -C "$ENGINE_DIR" checkout -q --detach FETCH_HEAD
  if [ "$DRY" = 0 ]; then
    [ "$(git -C "$ENGINE_DIR" rev-parse HEAD)" = "$ENGINE_REF" ] || { echo "The fetched engine is not the pinned commit." >&2; exit 1; }
    echo "$ENGINE_REF" > "$ENGINE_DIR/.minex-kit-base"
    note "Checked: HEAD is the pinned commit."
  fi
fi

step "MineX engine layer"
if [ ${#PATCHES[@]} -eq 0 ]; then
  note "Not published yet: the engine stays plain Horizon web (no MineX menu hooks, no Gather panel hooks)."
elif [ -f "$ENGINE_DIR/.minex-kit-patched" ]; then
  note "Already applied."
else
  note "${#PATCHES[@]} patches from kit/engine-patches/"
  run git -C "$ENGINE_DIR" -c user.name="minex-kit" -c user.email="kit@example.invalid" am -q --3way "${PATCHES[@]}"
  [ "$DRY" = 1 ] || touch "$ENGINE_DIR/.minex-kit-patched"
fi

step "Build (Horizon web's own scripts)"
if [ "$BUILD" = 1 ]; then
  note "Needs the game resources prepared as Horizon web's guide (web/README.md) says. This kit does not provide them."
  if [ "$DRY" = 1 ]; then
    printf '    $ (cd %s && web/build.sh && python3 web/package.py --no-build)\n' "$ENGINE_DIR"
  else
    (cd "$ENGINE_DIR" && web/build.sh && python3 web/package.py --no-build)
  fi
else
  note "Skipped (add --build once your resources are ready)."
fi

step "Site folder: $OUT"
if [ "$DRY" = 0 ] && [ ! -d "$PACKAGE" ]; then
  echo "No package in $PACKAGE yet: run again with --build." >&2; exit 1
fi
if [ -e "$OUT" ] && [ -n "$(ls -A "$OUT")" ]; then
  echo "$OUT is not empty: pick a new --out folder or empty it yourself, so old files never mix with new ones." >&2; exit 1
fi
run mkdir -p "$OUT"
run cp -a "$PACKAGE/." "$OUT/"
if [ -d "$LAYER" ]; then
  note "Adding MineX's page layer from kit/minex-layer/public/"
  run cp -a "$LAYER/." "$OUT/"
  if [ -d "$SHADERS_SRC" ]; then
    note "Packing the shader packs from their sources (kit/minex-layer/shaders-src/)"
    if [ "$DRY" = 1 ]; then
      printf '    $ pack %s/<pack> -> %s/shaders/<pack>.hshader\n' "$SHADERS_SRC" "$OUT"
    else
      python3 -I - "$SHADERS_SRC" "$OUT/shaders" <<'PY'
import sys, zipfile
from pathlib import Path
src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
for pack in sorted(p for p in src.iterdir() if p.is_dir()):
    with zipfile.ZipFile(out / f"{pack.name}.hshader", "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(p for p in pack.rglob("*") if p.is_file()):
            info = zipfile.ZipInfo(f.relative_to(pack).as_posix(), date_time=(2026, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, f.read_bytes())
PY
    fi
  fi
else
  note "MineX's page layer is not published yet: the site is plain Horizon web for now."
fi
if [ "$DRY" = 1 ]; then
  note "minex-config.json: door $DOOR, name '$NAME', entrance $ENTRANCE, sign-in $SIGN_IN"
else
  python3 -I - "$OUT/minex-config.json" "$DOOR" "$ENTRANCE" "$SIGN_IN" "$ENGINE_REF" "${#PATCHES[@]}" "$NAME" <<'PY'
import json, sys
path, door, entrance, sign_in, ref, patches, name = sys.argv[1:]
config = {"door": door, "name": name, "entrance": entrance, "signIn": sign_in, "realm": "smp", "via": "gather",
          "engine": {"ref": ref, "minexPatches": int(patches)}}
with open(path, "w", encoding="utf-8") as out:
    json.dump(config, out, indent=2)
    out.write("\n")
PY
  touch "$OUT/.minex-kit-site"
fi

step "Pieces that do not come from this kit"
python3 -I - "$KIT_DIR/pieces.json" <<'PY'
import json, sys
data = json.load(open(sys.argv[1], encoding="utf-8"))
for piece in data["pieces"]:
    if piece["status"] in ("operator", "minex-service", "not-included"):
        print(f"    [{piece['status']}] {piece['name']}")
PY

step "Next"
note "Serve $OUT with the headers in kit/serve/ (COOP and COEP), over HTTPS on the domain MineX registered."
note "Players can join once MineX opens $ENTRANCE and activates door '$DOOR' (kit/lado-minex.md)."
