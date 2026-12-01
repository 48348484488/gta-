# GTA Android Native — milestone 0.1

Separate C++17/Android NDK port of the existing GTA game. The TypeScript web game is not modified.

## Build

From repository root:
- Node 20+, Python 3 + Pillow, JDK 17, Gradle 8.9, Android SDK 35, NDK 27.2.12479018, CMake 3.22.1.
- `npx --yes tsx@4.19.3 android/tools/export-city.ts`
- `python android/tools/prepare-assets.py`
- `g++ -std=c++17 android/tests/core_test.cpp -o /tmp/gta-core-test && /tmp/gta-core-test`
- `gradle -p android :app:assembleDebug`

APK: android/app/build/outputs/apk/debug/app-debug.apk. ARM64 only. No WebView.

## Current scope
Exports original roads, blocks, building footprints and obstacle rectangles at build time. Native C++ simulation, collision, movement, jump and ammo state; actual 3D geometry rendered by OpenGL ES 1.x; original asphalt/roof and temporary original game protagonist card; touch controls, camera rotation and independently animated 3D debug skeleton.
The visual card is NOT yet attached to individual bones. Firing changes ammo/pose only, not a complete combat system. Roofs are simplified; interior rendering, story, vehicles, NPCs, zombies, original police AI and mission parity remain unported. The approved Urban Pixel master sheet is not yet in this repository. Do not treat this milestone as a finished GTA port.

## Next
Use exact approved master art with modular per-view cards and pivots; replace fixed-function GL with ES 3 renderer, depth-aware skeletal cards and shadow proxy; migrate original city streaming/vehicles/NPCs/mission state with parity tests from tests/engine.test.ts. Validate real ARM64 phone.
