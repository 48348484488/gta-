# GTA Native — original fidelity milestone 0.3

Android runtime: C++17/OpenGL ES, Java Activity only for platform input/texture upload. No WebView. The original TypeScript renderer runs **only during CI asset export**, not on Android. It exports actual processed map tiles, Rico animations, vehicles, NPCs, buildings, interiors and props. Original art identity is preserved. Original city collision data and mission coordinates are exported from gameLogic.ts.

This is an incremental port, NOT full game parity. Native modules: player/armor/ammo/reload, day/night, five chapter progression, original vehicle acceleration/braking/steering formulas, car entry/exit, initial world populations, basic traffic/NPC and combat/pickups. Simplified traffic, NPC pursuit, collision ordering, police/heat, combat, interior logic, HUD and mission presentation need parity work. Second floor gameplay, full story cutscenes, original audio, shops, pathfinding, exact police AI and vehicle interactions remain incomplete. Original source stays unchanged on main. The experimental modular rig remains in core.hpp/rig_render.hpp, not activated on the original fidelity renderer.

CI: install original dependencies, run original tests, export assets with headless Chromium, compile native tests with C++17, then Android ARM64 APK. Do not ship the old skeleton demo as the complete game.

## 0.4
Ports original business opening hours and door collision, upper-floor art and obstacles, stair transitions, Ammunation and Pay'n'Spray interactions, street prop collision/destruction, capsule-based car impacts and police FOV/search/heat logic. Traffic signals influence approach speed; full original traffic routing, police dispatch and NPC behavior are still not equivalent. Opening hours and traffic signals have generated TS reference fixtures. Original audio/cutscene and visual runtime testing are pending.

## 0.5
Original opening dialogue and camera coordinates plus mission dialogue exported directly. Native story progression, skip and pause, synthetic sound effects matching original oscillator settings (sampled WAV, no WebView audio), projectile travel and swept collisions with walls/actors/vehicles/props, melee, rewards. Enemy AI and collision details remain approximate; no Android visual/audio runtime validation yet.

## 0.6
Traffic AI now ports lane transitions, weighted straight preference, police routing, smooth turns, signal stopping, blockers and jam bypass. Pedestrians use original speed/home/patrol data, civilian flee, hostile chase/strafe and reload/windup states. Police respawn at precinct after 60–120 seconds. Native pedestrian navigation is still local obstacle avoidance, not original A*, daily routines/crosswalks remain incomplete; traffic uses deterministic native RNG and approximate pursuit scoring, so full parity is not claimed.

## 0.7
Weighted bounded A* uses the exact original navigation grid, with diagonal corner checks and cached replans. Original daily citizen schedule targets are exported at half-hour boundaries; crosswalk state follows original transition coordinates and signal rules. Identical pixel payloads share GPU texture IDs; animation frame lookup is indexed once. These optimizations require runtime profiling and navigation parity remains approximate (different heap tie handling and partial route decisions).

## 0.8
Android-native HUD with original mission text and Rico portrait, vitality bars, wanted stars, ammo/reload, clock, vehicle telemetry and FPS display. Adds optional minimap, compact mobile controls, accurate world-space touch aiming, car shadows and lights, and a premultiplied low-resolution darkness mask with local lamp/door/headlight cutouts. Lighting remains a 2D approximation; the original sprite-based 2.5D art is retained (not a 3D skeletal conversion). Runtime smoke workflow builds a separate x86_64 test APK and captures a screenshot; this does not prove ARM64 physical-device FPS or gameplay parity.

## 0.9
Fixed 60 Hz simulation independent of render cadence, separate aim and locomotion angles, original walk/run/idle sprite cadence, same-weapon reload preservation, and keyboard input for emulator gameplay checks. Smoke script captures actual gameplay after skipping story and checks that a weapon input consumes ammunition. Movement delta is reported, not asserted. Original Rico art remains unchanged; skeletal conversion remains pending. Physical-device performance and full behavioral parity are not established.

## 0.10
Ports police hearing with wall attenuation, 5.5-second investigation and 0.75-second visible drawn-weapon detection, plus empty-mag auto-reload. Adds original vehicle-impact damage attribution, vehicle shielding of player damage, one-shot explosion events and 45-point exit damage, civilian vehicle respawn, original police respawn timing. Vehicle explosion graphics are a procedural placeholder, civilian respawn uses initial spawn data rather than the complete original spawn selection. No skeletal art changes. Runtime verification is still required.

## 0.11
Exports original explosion, projectile and muzzle-flash sprites. Native particles use bounded lifetimes and independent visual RNG; restores original street-prop geometry and outside actors while inside buildings. Traffic signal art is exported but not drawn yet. Runtime CI runs on a separate runner with 2048M userdata after v0.8 failed before app startup due to insufficient disk. Still no confirmed Android runtime or skeletal conversion; original art is preserved.

## 0.12
Original traffic-pole sprite and synchronized red/yellow/green glow, stop-bar geometry, original character depth sort and hit-flash art, KO fade, pickup shadows, emergency lights, reload progress indicators and melee arc. Added geometry and state checks. Emergency light rendering is a simplified ring, not full original glow; no 3D skeletal conversion or visual runtime parity is claimed.

## 0.13
Experimental 16-joint 3D pose with two-bone IK, 480-triangle bone proxy volumes and position-based ragdoll with floor constraints. Hold Map or press B to show the projected debug overlay. Original Rico sprite stays unchanged; sprite parts are NOT yet attached to the bones, and proxy is not a gameplay collider or shadow caster. Adds optimized native debug compilation, broad-phase collision rejection, queued short fire presses and wall-clock gameplay telemetry. Emulator smoke now waits for observed ammunition consumption. Runtime and performance gains must be measured.

## 0.14 — Original parity first
Experimental skeletal overlay is inaccessible in the normal app; do not change Rico's art until original parity. Restores original pickup radius and per-item amounts, final boss (165 HP, 18 magazine) and two guards at original coordinates, wanted-level reinforcements with last-known-position anchor and original timer, shop feedback and persistent best money. Dynamic NPCs reuse exported visual variants rather than fully reproducing procedural variant generation. Notifications are screen-space rather than original floating world text. Runtime and full parity remain unverified.

## 0.15 — audit and original phase flow
See PARITY_AUDIT.md for function inventory, gaps and acceptance gates. Restores title mode with original camera-tour coordinates and moving ambient traffic, separate story/fast restart/pause/resume/title/defeat/victory states, original menu wording and story entry prompts. Android-native layout is a recreation, not pixel-identical; exact logo, speaker-specific portraits and ambient pedestrian behavior are still missing. Skeletal changes remain disabled. Smoke test enters story via menu before firing.

## 0.16 — original offscreen rules
Ports stepOffscreenRoadVehicle and stepOffscreenPedestrian, including lane transitions, signal stopping, stationary blockers, jam behavior and routines. Camera-based dispatch preserves active police pursuit and home-anchored NPCs in the near simulation. Adds TypeScript-generated direct comparison fixtures for isolated vehicles and pedestrians at four times of day. Still pending: obstacle separation, full near AI, ambient near-ped behavior, exact runtime parity and measured performance.

## 0.17 — police versus hostile NPCs
Ports hostile target scoring, cop defense of civilians, allied projectile filtering, original NPC shot speeds/damage/windup and shooter limit. Restores ordinary civilian/gangster KO respawn, source ped/prop radii, obstacle probes, push-out and stuck recovery. Ports separatePedestrianPair as a reference-tested helper only: the inspected original gameplay loop does not call it, so no extra pairwise runtime separation was introduced. Near AI, LOS and collision ordering still differ and need parity tests. Original character untouched.

## 0.18 — room union and vehicle physics
Exports real ground-floor room rectangles and open-interior flags. Implements original room membership with inset probes, safe vehicle exit candidate order and fallback, separate wall and street-prop vehicle collision with original radii and speed penalties, and park fountain collision. Generated direct TS fixtures cover room membership, unobstructed driving, and vehicle exit at road nodes. Full wall/corner collision ordering and all indoor trajectories still require validation. No art replacement.

## 0.19 — original floating messages and NPC speech
Restores timed world-positioned pickup, reload, wanted and reward labels, and timed NPC speech for civilian panic, police investigation and combat. Uses Android Canvas overlay projected from native world coordinates, so typography and occlusion are not yet pixel-identical. Corrects v0.18 conflicting test variable and splits browser download from dependency installation with retry. v0.17 failed due to Ubuntu package download; v0.18 failed compiling test source before APK. Full runtime smoke remains unverified.

## 0.20 — free roam (user-requested scope change)
The native game no longer includes missions, chapters, scripted story scenes, objective markers, forced rewards, final encounter spawning or victory conditions. Title Play and Restart enter the open world directly. Rico and initial city population are unchanged; gangsters react to provocation and police respond to actual threats, without mission gates. Business opening hours now apply consistently, including the club. Historical parity notes remain for reference; story is explicitly excluded from completion criteria. The original TypeScript main branch is kept intact as reference. New host tests visit former mission locations with 99 kills and check that no scripted progression occurs. Runtime smoke enters free roam directly. Full build and device validation pending.

## 0.21 — input and audio validation
Original RetroSynthAudio 13 tone bank now uses SoundPool load-completion gating, 38ms low-gain rate limit, pitch jitter, and lifecycle pause/mute/release. Timing is close but SoundPool rate changes duration too, unlike WebAudio's frequency-only jitter. HUD refresh is wall-clock paced at up to 10Hz, with only one UI update queued. UI smoke uses accessibility bounds and real touch events for menu, fire, joystick and pause/resume; collects logs on failure. v0.19 evidence showed textures loaded and 20.3 FPS at RUNTIME_READY, but the screen remained at title after ENTER. v0.20 ARM64 build and host tests succeeded. v0.21 build/runtime pending.

## 0.22 — original rendering and particles
Restores exterior visibility from upper floors, original interior inclusion in actor/vehicle/pickup queues, outdoor dimming while inside, correct prop shadows, per-pickup bob seeds, fallback shutters and filled emergency glows. Adds original color-coded bullet tracers with actual prior positions. Particle generation and drag now use source formulas, source colors and 260-slot overwrite pool; direct TS fixtures compare all colors, four burst counts and four time steps. The vector resets its cursor when all particles expire; this has no visible effect on live particles. Full visual comparison remains outstanding. No missions or character changes. v0.22 pending CI.

## 0.23 — free-roam interaction and runtime regression
Vehicle entry/exit now synchronizes player coordinates, police witnesses, wanted escalation on police vehicle theft or witnessed occupied-car theft, and disguise feedback. Wanted clearance emits original floating notification. Adds host regression tests. Emulator test now asserts movement, reload reserve accounting, paused simulation time, 45s live observation and restart position/ammo. v0.22 passed all CI jobs (10,944 host checks, four shots consumed and 105 units moved); v0.23 validation pending. Original mission-free scope unchanged.

## Validation-only gate (v0.23, no new gameplay features)
13 independent integrated scenarios plus 21,600 fixed-tick full-city stress steps (360 simulated seconds across three seeds), ASan/UBSan, invariant checks, original-source canvas capture and report artifact. The tests deliberately isolate some interactions for reproducibility; the soak keeps the original population and restarts after deaths, which are counted. No assertion of complete parity or ARM64 physical execution. v0.22 emulator touch smoke passed; sampled median 21.8 FPS (12.5–27.5), PSS 41,876 KiB. The v0.23 build passed 10,949 reference checks before this gate was added. New integrated checks pending CI.

## 0.24 — articulated 2.5D character (phase 2)
Uses the earlier approved 46-texture directional body-part atlas at original pivots, 16 joints, 15 bones, IK gait, aiming/recoil and a ground-projected convex silhouette of the invisible 480-triangle proxy. Player renders actual independently transformed cards; original NPC sprites and gameplay simulation remain unchanged. Default articulated appearance uses approved prototype art, NOT an exact Rico skin; pause menu Visual 2D/3D restores original Rico. Defeat ragdoll continues after gameplay stops. Adds 192 directional pose/card/shadow checks plus atlas check, and smoke asserts actual articulated draw telemetry. This is a first integration: hull shadow approximates proxy silhouette, no full mesh skinning, no per-NPC rig, no device performance or screenshot approval yet. v0.23 host validation passed 10,949 + 13 scenarios and 21,600 ticks; final Android pause check failed. Existing gameplay regression retained.
