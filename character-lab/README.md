# Adrian Character Lab V1
Standalone Android app, package com.urbanpixel.characterlab, in isolated character-lab branch. It can be installed alongside GTA Native. The game branch remains unchanged.

## Run
Requires JDK 17, Gradle 8.9, Android SDK 35, NDK 27.2.12479018, CMake 3.22.1 and Python/Pillow. Run:
```sh
python3 character-lab/tools/export_rig.py
gradle -p character-lab :app:assembleDebug
```
CI builds ARM64 and x86_64 separately. No city export, Bun, Playwright, audio, NPC or traffic required. Assets and minimal generated metadata use the same V11 build script as GTA. C++ includes the actual shared rig/posture/camera headers from android/app/src/main/cpp.

## Controls
Select idle, walk, run, jump, crouch walk, aim/fire, reload or armed walk. Playback 0.25x to 2x, timeline scrub, pause and +/-1 frame at 30 Hz. Orbit 360 degrees, character heading and bounded distance. Toggle shadows, clean grid or obstacle scene. Debug bones, pivots and texture mesh. Compare legacy projection (left) vs V11 (right) with identical atlas and pose, or display intact static source art. This is not a comparison of two independently compiled game versions.

## Visual review gate
CI captures 10 fixed poses and saves actual Android screenshots, not generated concepts. A passing build/geometry test does not approve art quality. Review front/back/profile, frame sequence, feet, shoulders, elbows, hips, knee bends, weapon attachment and shadow before accepting. Do not integrate experimental rig changes into the game without visual approval.

## MVP limits
Existing V11 procedural animations retained as baseline (not new professional animations). In-place animation only; obstacles are visual references, not physical collision or ledge tests. Camera orbit/zoom only, no new collision avoidance. No custom modular art editor, hitbox physics, GIF export, new mocap or production animations yet. Subsequent versions should work on this branch and compare against V1 before porting shared changes. 

## V2 — gait experiment
Adds authored eight-phase torso/hip keys, explicit stance/swing trajectories, continuous foot path and IK for walk, run, crouch and armed walk. V1 remains selectable. The new comparison mode uses the same V11 mesh and camera on both sides and differs only in animation. The scene remains in-place: stance checks measure virtual forward root motion, not actual walking on terrain. Foot targets represent ankle joints, not guaranteed pixel-perfect sole contact. Existing art, jump, aim and reload remain unchanged. CI checks 24,582 pose samples and captures 15 Android screenshots; it also renders 12 CPU contact sheets (96 poses) using the C++ projected surfaces and UVs, with approximate affine texture interpolation, no lighting/shadows/depth occlusion parity claim. V1's emulator job was cancelled; visual approval remains outstanding. No changes to android-native.

V2 validation candidate: compare all gait evidence before any approval or integration.
