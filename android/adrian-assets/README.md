# Adrian Reyes — experimental articulated character

This directory contains the extracted 46-part PNG atlas, embedded as data URIs in atlas.json, and the character identity / source frame manifest. The existing approved prototype remains the default. The 170 whole-body frame entries are reference metadata, not native animation sequences; their 4096 x 4096 image stays in the separate asset ZIP and is not required for skeletal rendering.

## Candidate export

From repository root, with the original preview server already listening on 127.0.0.1:4173 and the existing CI dependencies installed:

```sh
ADRIAN_ATLAS=android/adrian-assets/atlas.json ADRIAN_PIXEL_SCALE=1 npx tsx android/tools/export-original.ts
```

The parts already have the intended integer 2x enlargement baked in. Do not apply an additional scale by default. Run the normal native host tests and Android build after this export. A successful articulated draw with the candidate must report `ARTICULATED_RENDER ... rig=adrian-candidate` in logcat; normal exports must report `rig=approved-prototype`. A log entry alone does not prove visual quality.

## Local asset checks

46 PNG data URIs decoded, dimensions matched, alpha restricted to 0/255 with both present, pivot and articulated endpoint bounds validated. Eight deliberately invalid candidates were rejected. The original candidate atlas was read back from GitHub and its text matched the source. Source atlas SHA-256 (without a trailing newline): be2d1665ade13bf8a1f858da61480383c1fb5e1faae9fe24187d40ea4c670c21.

## Remaining acceptance gates

- Side torso/pelvis include some visible arm/hand pixels from the concept; concealed surfaces need independent repainting.
- Inspect joints through idle, walk, run, aim and recoil from all headings; verify no gaps or duplicate limbs. Rig rendering currently uses three views with mirrored profile, not eight distinct authored directional views.
- Jump, crouch and reload-specific skeletal poses are not implemented by this asset import. Whole-body frame references are incomplete across directions and not validated temporal cycles.
- Complete native compile, emulator screenshots and physical Android run before promoting this candidate to default. No missions or gameplay logic changed.

## Joint projection regression
Renderer commit daa87253 corrects image-space front/back handedness, matches projected bone endpoints instead of clamping normal foreshortening at 35%, and independently sorts the arms and legs (both thigh roots below the pelvis). A minimum 1.5% scale remains for edge-on degeneracy. Local isolated C++17 test using the actual 26 segment records from this candidate: 13,317 assertions passed (26 segments × 2 flips × 4 scale ratios × 32 angles × 2 endpoint assertions + 5 handedness assertions), maximum endpoint error 0.000007821 world units. The same endpoint/handedness regressions plus layer checks are in android/tests/gameplay_test.cpp. The local test compiled the projection functions in isolation, not the entire application. CI, image-level seam inspection and Android gameplay are not yet verified. Candidate remains opt-in; concealed torso/hip surfaces still need artwork correction.

## Texture retouch and standing pose
Reproduce the eight repaired PNGs locally, without overwriting the original candidate:
```sh
python -m pip install Pillow
python android/adrian-assets/repair_rig.py android/adrian-assets/atlas.json android/adrian-assets/atlas-repaired.json
ADRIAN_ATLAS=android/adrian-assets/atlas-repaired.json ADRIAN_PIXEL_SCALE=1 npx tsx android/tools/export-original.ts
```
The script preserves all 46 names, dimensions, pivots and segment endpoints. The repaired atlas passed PNG/transparency validation and eight negative controls locally. Reconstructed areas use the original clothing colors and neighboring fabric, not separately painted hidden surfaces. 32 offline affine pose previews (four directions and four poses, before/after) were inspected. Standing had excessively bent knees and elbows; commit 38136d73 blends a straighter stance into the existing gait. Added native regression assertions; Android compile/runtime still pending. Side-view shirt edges and aiming depth still need refinement, and the prototype remains the default. The repaired binary atlas is not committed; regenerate it via the script above.

## Repaired atlas and reload pose
The repaired atlas is now committed as atlas-repaired.json (b34aa0d3); its 46 entries retain all original pivot/dimension/endpoint metadata, and exactly eight PNG payloads changed. Readback matches the local repaired atlas exactly. Use the candidate export command above with this file; the prototype is still the default.
Reload pose is driven by existing gameplay reload progress (7bb65483). The weapon hand lowers smoothly while the support hand moves independently, then both return to aim; recoil is suppressed during reload. No ammunition or movement logic was modified. Isolated C++17 verification of copied skeleton math covered 9,696 poses (3 speeds, 32 gait phases, 101 reload samples) and 175,488 assertions, max bone-length error 1.3411e-7 and max wrist displacement per 1% reload step 0.0144298. Equivalent cases added to native gameplay test source. This does not establish full Android compilation, rendered gun alignment, or artistic animation quality. The earlier visual-only correction status is superseded by the committed atlas; jump/crouch and directional art still need work.

## V4 — jump, landing and crouch
The native game now has a deterministic posture state advanced by the existing simulation tick. Jump preparation (0.16 s), airborne phase (0.60 s) and landing (0.20 s) total 0.96 s; peak vertical root displacement is 0.48 skeleton units. Crouch and stand blend over 0.20 s and full crouch reduces walking speed from 175 to 91. Repeated jumps, crouching while jumping and jumping while crouched are rejected. Vehicle entry and switching away from articulated rendering reset posture. Mobile buttons Pular/Agachar and keyboard J/C activate these controls in articulated mode. Existing planar collisions still apply; no obstacle vaulting, vertical hitboxes or airborne gameplay collision were added.
Isolated local C++17 test of the posture header and copied skeleton math: 61,952 poses, 1,557,065 assertions passed; maximum limb-length error 8.64267e-7. Equivalent regression cases added to gameplay_test.cpp (18355a5c). This verifies geometry and timing in isolation, not visual quality, continuous moving gameplay, full Android compilation or physical-device execution. The Adrian repaired atlas remains opt-in. No missions added.

## V5 — local bone frames, skinned shadow and animation transitions
- Bone frames now define a right-handed 3D basis and local-to-world transform. Articulated segment targets use these frames; the terminal head card follows its projected bone axis. Other terminal cards still use the prior billboard orientation.
- The new shadow-only proxy uses two-weight linear blend deformation at tapered joint rings (15 volumes, 720 triangles). It is not a connected humanoid mesh. Its ground projection merges coverage in half-world-unit scan bands and submits one triangle draw call without double alpha from overlapping bones. The original debug overlay is unchanged. CPU overhead on Android is not measured.
- A fixed-tick animation clock blends speed and aiming weight and integrates gait phase from traveled distance, instead of resetting phase at the walk/run threshold. Existing gameplay movement, weapons and mission-free scope are unchanged.
- Local isolated C++17 tests using copied math headers: 1,024 poses, 8,192 shadow projections, 737,280 generated triangles, 2,796,617 assertions passed; maximum bone-frame endpoint error 6.664e-8. Additional 6,000 animation ticks and 72,001 assertions passed. Related tests are now present in gameplay_test.cpp; the full native suite and APK build have not run here.
- Remaining: complete per-bone billboard orientation, directional artwork for all headings, weapon/hand/foot terminal alignment, connected skin mesh if needed, per-part lighting, vertical hitboxes and collision, device performance and visual acceptance. The repaired Adrian atlas remains opt-in.

## V6 — terminal attachments, directional stability and per-card lighting
- Hands and feet now rotate around their existing pivots using projected forearm/calf axes; head orientation from V5 is retained. Pistol art has an independent facing transform and horizontal foreshortening. These are bounded screen-space approximations, not full 3D billboard plane rotation; frontal weapon art and wrist grip still require visual verification.
- Runtime direction selector holds the current view until 5 degrees beyond its nominal sector boundary. Four views are selected from three authored directions plus mirrored profile; this reduces boundary flicker but cannot create missing diagonal textures or guarantee seamless appearance.
- Each rendered card receives a bounded diffuse lighting factor derived from the bone axis, viewing direction and in-game sun angle/daylight. The existing scene night overlay is retained; per-card daylight attenuation fades out at night to avoid a second night-darkening pass. This is per-card modulation, not per-pixel normal mapping or local-light occlusion.
- Debug overlay now shows the actual rendered pose, 720-triangle skinned proxy and RGB local bone axes in the same projection. Overlay triangles are batched rather than issued one draw at a time.
- Local C++17 test using the copied rigvisual and skeleton math headers: 1,580,491 assertions passed, four sector transitions in each full turn, lighting range 0.72–0.999997. Reproduction source: android/tests/rigvisual_test.cpp; run `g++ -std=c++17 -O2 android/tests/rigvisual_test.cpp -o /tmp/rigvisual_test && /tmp/rigvisual_test`. This test covers directional hysteresis and shading bounds, not terminal sprite rendering or full application compilation.
- The repaired Adrian atlas is still opt-in. Remaining gates: visual seam and wrist/weapon verification, native APK build, physical Android performance, authored diagonal art and vertical gameplay collisions. No missions added.

## V7 — vertical collision foundation
The game now tracks projectile height relative to its current floor and tests humanoid vertical body intervals as well as the existing horizontal hit radius. The standing muzzle stays at 1.05 skeleton units; jump elevation and crouch bend affect muzzle height and the player's approximate body interval. NPC height is constant. No ballistics, per-bone hit detection, vertical vehicle impacts or wall/roof geometry were added.
Only low bench and crate types are eligible for foot-height clearance (experimental top heights .24/.32 skeleton units, plus .03 margin). Trees, lamps, hydrants, unknown props, fountain and building walls retain planar collision. Heights are tuning assumptions, not measurements from the source art. Landing rechecks collisions even without horizontal input, and automatic stairs are suppressed during a jump. This is not a platform/ledge support simulation.
Standalone C++17 header test compiled locally with -Wall -Wextra -Werror and passed 34,940 assertions. Reproduce: `g++ -std=c++17 -O2 -Wall -Wextra -Werror android/tests/vertical_test.cpp -o /tmp/vertical_test && /tmp/vertical_test`. Game-level regression cases have been added but not executed here; full APK and visual/device validation remain pending. Existing grounded gameplay should be preserved by default, but must be regression-tested. No missions added.

## V8 — bone-constrained billboard planes
Segment cards now map source longitudinal and transverse coordinates to a camera-facing 3D plane containing the two animated bone endpoints, then project the result. Source pivot and endpoint alignment and source texture overhang are preserved. A near-edge-on fallback retains the previous affine card construction to avoid degenerate quads. Terminal cards still use bounded screen-space rotation; directional artwork is still front/back/profile plus mirrored profile.
Standalone local C++17 verification of copied billboard, skeleton and posture headers: 829,440 valid planes across 72 viewing angles, 11,612,162 checks passed; maximum 3D endpoint error 2.98023e-8. Two explicit degenerate input cases were rejected. Reproduce with `g++ -std=c++17 -O2 -Wall -Wextra -Werror android/tests/billboard_test.cpp -o /tmp/billboard_test && /tmp/billboard_test`.
An offline approximate affine raster comparison using the repaired Adrian PNGs (4 poses x 16 directions per method; same older terminal-card approximation in both methods) found one old pose with a detached component of at least 9 pixels, versus zero new poses at that threshold; total pixels outside the largest connected component fell from 400 to 3 at 3x preview resolution. This is a limited silhouette-connectivity test, not evidence of anatomically correct joints, full native rendering, or perfect 360-degree visuals. The revised candidate remains opt-in. Android compilation, full suite, visual and performance verification still pending. No mission or gameplay logic changed.

## V11 — connected world-space rig candidate
V10 compiled successfully; its automated runtime job was cancelled and device screenshots exposed hard elbow seams, foreshortening, oversized wall-induced closeups and weak shadows. V11 uses the existing V10 identity and atlas source (not the generated concept screenshots). build-v11.py adds pixel-aligned joint coverage and removes internal joint ink on 20 limb segments; no change to bone lengths. worldrig.hpp maps source UVs to tessellated world-space surfaces with shared bend cross-sections, true camera projection, consistent limb shading, and sun-oriented world-space shadow projection. The original orthographic renderer remains available; the outdoor perspective renderer uses V11. Camera minimum distance is 85 world units and blocking building volumes may be temporarily shown as flat cutaways. This intentionally prioritizes player framing over complete building visibility; full geometry and camera occlusion remain unfinished. New worldrig regression checks are configured in CI; this commit does not claim tests or visual acceptance before execution. No missions added.
