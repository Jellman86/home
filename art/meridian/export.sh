#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
blender -b --factory-startup -P art/meridian/ship.py
npx --yes gltfpack@1.3.0 -i art/meridian/raw.glb -o static/models/meridian.glb -c -kn -km -vp 16
HOME=/tmp blender -b --factory-startup -P art/meridian/tender.py
npx --yes gltfpack@1.3.0 -i art/meridian/raw-tender.glb -o static/models/tender.glb -c -vp 14
HOME=/tmp blender -b --factory-startup -P art/meridian/traffic.py
npx --yes gltfpack@1.3.0 -i art/meridian/raw-traffic.glb -o static/models/traffic.glb -c -kn -vp 14
