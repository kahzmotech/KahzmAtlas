#!/usr/bin/env bash
# Fetch the regional basemap: a Protomaps PMTiles extract of OpenStreetMap data.
# Needs the open-source `pmtiles` CLI (https://github.com/protomaps/go-pmtiles/releases).
# The extract is ~36 MB for Delhi and is gitignored; in production host it on R2 or a GitHub Release.
#
#   npm run basemap                 # Delhi, latest daily build
#   BUILD=20261213 npm run basemap  # pin a specific build for reproducibility
set -euo pipefail

cd "$(dirname "$0")/.."
command -v pmtiles >/dev/null || { echo "Install the pmtiles CLI first: https://github.com/protomaps/go-pmtiles/releases" >&2; exit 1; }

if [[ -z "${BUILD:-}" ]]; then
	BUILD=$(curl -fsSL https://build-metadata.protomaps.dev/builds.json | python3 -c 'import json,sys; print(json.load(sys.stdin)[-1]["key"].removesuffix(".pmtiles"))')
fi
echo "Protomaps build: $BUILD"

# Delhi NCT bounding box with a small margin (west,south,east,north). Must match data/regions/IN-DL.yaml.
BBOX="76.80,28.38,77.40,28.92"
mkdir -p static/basemap
pmtiles extract "https://build.protomaps.com/${BUILD}.pmtiles" static/basemap/delhi.pmtiles --bbox="$BBOX" --maxzoom=15
echo "Wrote static/basemap/delhi.pmtiles (record the build date in data/regions/IN-DL.yaml)"
