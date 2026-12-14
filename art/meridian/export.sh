#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
blender -b --factory-startup -P art/meridian/ship.py
npx --yes gltfpack@1.3.0 -i art/meridian/raw.glb -o static/models/meridian.glb -c -kn -km -vp 16
