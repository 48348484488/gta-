#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p build/host
javac -d build/host src/dev/valepaz/game/{Mesh,AssetPack,Terrain,Vegetation,Cabin,Climate,SurfaceDetail,SceneChunks,Waterfall,Fauna}.java tests/{ExportValley,CheckValley,CheckChunks,CheckFauna,CheckAssets}.java
java -cp build/host dev.valepaz.game.CheckAssets
java -cp build/host dev.valepaz.game.CheckValley
java -cp build/host dev.valepaz.game.CheckChunks
java -cp build/host dev.valepaz.game.CheckFauna build/host
java -cp build/host dev.valepaz.game.ExportValley build/host
mkdir -p build/original
java -Dvale.originalAssets=true -cp build/host dev.valepaz.game.ExportValley build/original
python3 tests/egl_preview.py
