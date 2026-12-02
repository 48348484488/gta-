# Original parity audit — v0.15

Source: main/src/gameLogic.ts and main/src/game2d.ts. Every row is a review target, not proof of parity. No row is declared fully equivalent. Build-time asset export is not a runtime port. New character/rig excluded until all original behavior is validated.

## Exported logic functions (79)

| Original | Area | Gap |
|---|---|---|
| `computeCenteredCamera` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `screenToWorldCoords` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getBuildingDoorSide` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getHouseArchetype` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `buildingHasSecondFloor` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getBuildingWallMaterial` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getBuildingWindowStyle` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getBuildingWallRect` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getBuildingWallThickness` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getBuildingDepthSortY` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getCharacterDepthSortY` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `hasWalkableNorthBackyard` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getBuildingRoomRects` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getBuildingDoorwaysAndWalls` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getBuildingDoors` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getBuildingWindows` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getBuildingStairs` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getBuildingBlueprint` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getBuildingFloorKind` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getBuildingOpenHours` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `isBuildingOpenAtHour` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getClosedBuildingIds` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getBuildingFurniture` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `extractBuildingObstacles` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `extractSecondFloorObstacles` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `findNearestRoadNodeIndex` | Trânsito | Migração parcial; falta equivalência de física, colisões, veículos distantes e respawn. |
| `getLaneTargetPoint` | Trânsito | Migração parcial; falta equivalência de física, colisões, veículos distantes e respawn. |
| `createInitialCityProps` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `createInitialPlayerStats` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `getActiveMagAmmo` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `startPlayerReload` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `finishPlayerReload` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `createInitialMissionState` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `createParticlePool` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `spawnBurst` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `stepParticles` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `resolveBuildingCollisions` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `isPointInRoomUnion` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `getBuildingContainingPoint` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `resolveObstacleRectsCollisions` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `resolveCityPropCollisions` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `getPrimaryDoorwayForBuilding` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `hasLineOfSight` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `isSegmentBlockedByWall` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `distSqPointToSegment` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `isPointOnRoad` | Trânsito | Migração parcial; falta equivalência de física, colisões, veículos distantes e respawn. |
| `findNavNextWaypoint` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |
| `getDayNightState` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `getIntersectionSignalPhase` | Trânsito | Migração parcial; falta equivalência de física, colisões, veículos distantes e respawn. |
| `stepRoadVehicleAI` | Trânsito | Migração parcial; falta equivalência de física, colisões, veículos distantes e respawn. |
| `stepOffscreenRoadVehicle` | Trânsito | Migração parcial; falta equivalência de física, colisões, veículos distantes e respawn. |
| `resolveVehicleToVehicleCollisions` | Trânsito | Migração parcial; falta equivalência de física, colisões, veículos distantes e respawn. |
| `stepVehiclePhysics` | Trânsito | Migração parcial; falta equivalência de física, colisões, veículos distantes e respawn. |
| `findSafeVehicleExit` | Trânsito | Migração parcial; falta equivalência de física, colisões, veículos distantes e respawn. |
| `applyDamageToPlayer` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `getSidewalkCorner` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |
| `resolvePropCircles` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |
| `separatePedestrianPair` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |
| `createInitialPoliceSearchState` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |
| `getEntityForwardAngle` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |
| `canPoliceSeeTarget` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |
| `canPoliceHearEvent` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |
| `getDayHourFromClock` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |
| `getBuildingEntrancePoint` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |
| `getDesiredCitizenRoutineTarget` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |
| `buildCornerCrosswalkTransition` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |
| `isPedestrianSafeToCross` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |
| `stepOffscreenPedestrian` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |
| `stepPedestrianAI` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |
| `evaluateMissionProgress` | Regras de jogo | Migração parcial; fixtures existentes para dano, recarga, luz, horários e sinais não comprovam equivalência total. |
| `getStoreSpriteTheme` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getLandmarkExteriorKey` | Dados e geometria | Exportação de dados e arte; geometria/cutaway e colisões ainda precisam de comparação. |
| `getVehicleMaxHp` | Trânsito | Migração parcial; falta equivalência de física, colisões, veículos distantes e respawn. |
| `computeBulletDamageToVehicle` | Trânsito | Migração parcial; falta equivalência de física, colisões, veículos distantes e respawn. |
| `getPrecinctSpawnPoint` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |
| `getPrecinctRoadNodes` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |
| `schedulePoliceRespawnCooldown` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |
| `enqueuePoliceRespawn` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |
| `popReadyPoliceRespawns` | NPCs e polícia | Migração parcial; falta separação, alvos NPC contra NPC, fila de respawn, offscreen e comparações determinísticas. |

## Engine methods (83)

| Original | Native counterpart / review target | Status |
|---|---|---|
| `unlock` | Not individually mapped | Review |
| `playTone` | Not individually mapped | Review |
| `shoot` | Not individually mapped | Review |
| `smg` | Not individually mapped | Review |
| `punch` | Not individually mapped | Review |
| `hit` | Not individually mapped | Review |
| `playerHurt` | Not individually mapped | Review |
| `explosion` | Not individually mapped | Review |
| `cash` | Not individually mapped | Review |
| `enterCar` | Not individually mapped | Review |
| `siren` | Not individually mapped | Review |
| `missionComplete` | Not individually mapped | Review |
| `dialogueBlip` | Not individually mapped | Review |
| `reloadClick` | Not individually mapped | Review |
| `dryFire` | Not individually mapped | Review |
| `setBodyState` | Not individually mapped | Review |
| `makeRoadVehicle` | Not individually mapped | Review |
| `resetWorldEntities` | reset | Partial / validate |
| `makePed` | spawnPed | Partial / validate |
| `getBaseVehicleSprite` | export-original.ts | Partial / validate |
| `buildSharedPedAnimPool` | export-original.ts | Partial / validate |
| `assignUniquePedAnim` | export-original.ts / spawnPed | Partial / validate |
| `getVehicleVariantPair` | export-original.ts | Partial / validate |
| `rebuildVisualVariants` | export-original.ts | Partial / validate |
| `buildFurnitureCatalog` | export-original.ts | Partial / validate |
| `hashId` | Not individually mapped | Review |
| `bakeBuildingExteriors` | export-original.ts | Partial / validate |
| `bakeCityCache` | export-original.ts | Partial / validate |
| `bakeMinimapCache` | nativeFrame minimap | Partial / validate |
| `bakeFxSprites` | export-original.ts | Partial / validate |
| `startGame` | startStory / restartFast | Partial / validate |
| `advanceCutscene` | advanceStory / menu | Partial / validate |
| `skipCutscene` | skipStory / menu | Partial / validate |
| `finishCutscene` | finishStory | Partial / validate |
| `pauseGame` | menu | Partial / validate |
| `resumeGame` | menu | Partial / validate |
| `returnToTitle` | menu / reset | Partial / validate |
| `toggleMute` | nativeToggle | Partial / validate |
| `toggleDayNight` | nativeToggle | Partial / validate |
| `selectWeapon` | select | Partial / validate |
| `showStorySpeech` | Not individually mapped | Review |
| `handleResize` | nativeSize | Partial / validate |
| `screenToWorld` | nativeAim | Partial / validate |
| `loop` | nativeFrame | Partial / validate |
| `isNearCamera` | Not individually mapped | Review |
| `updateTitleTour` | nativeFrame / ambient | Partial / validate |
| `updateCutscene` | nativeFrame / ambient | Partial / validate |
| `stepAmbientVehicles` | traffic | Partial / validate |
| `findClosestEnterableVehicle` | carToggle | Partial / validate |
| `getCurrentPlayerVehicle` | inCar | Partial / validate |
| `updatePlaying` | Game::step | Partial / validate |
| `populatePropCombatGrid` | not ported | Missing |
| `rebuildCombatGrids` | not ported | Missing |
| `spawnProjectile` | emitBullet | Partial / validate |
| `firePlayerWeapon` | fire | Partial / validate |
| `getObservingCop` | observingCop | Partial / validate |
| `canAnyPoliceSeePlayer` | police | Partial / validate |
| `alertCopsByHearing` | alert | Partial / validate |
| `updatePoliceSearch` | police | Partial / validate |
| `raiseWanted` | raiseWanted | Partial / validate |
| `damagePedestrian` | damagePed | Partial / validate |
| `damageProp` | damageProp | Partial / validate |
| `triggerVehicleExplosion` | updateExplosions | Partial / validate |
| `handleVehicleCollisions` | collideCars / vehicleImpacts | Partial / validate |
| `buildPedObstacles` | resolve / navigation (partial) | Partial / validate |
| `buildHostileTargetPool` | not ported | Missing |
| `updatePedestrians` | stepPed | Partial / validate |
| `damagePlayer` | damagePlayer | Partial / validate |
| `updateProjectiles` | updateBullets | Partial / validate |
| `updatePickupsAndPads` | collectItems / interact / Mission::step | Partial / validate |
| `saveBestMoney` | saveBest / SharedPreferences | Partial / validate |
| `updateExplosionsAndTexts` | Not individually mapped | Review |
| `checkPoliceEscalation` | escalatePolice | Partial / validate |
| `addFloatingText` | not ported (screen notice) | Missing |
| `getVehicleDisplayName` | nativeText (raw kind) | Partial / validate |
| `getContextPrompt` | nativeText | Partial / validate |
| `emitHudSnapshot` | nativeStatus / nativeText | Partial / validate |
| `pickAnimFrame` | anim | Partial / validate |
| `drawBuildingDoorsState` | not ported in full | Missing |
| `render` | nativeFrame | Partial / validate |
| `renderMinimap` | nativeFrame | Partial / validate |
| `bindInput` | MainActivity | Partial / validate |
| `dispose` | onDestroy | Partial / validate |

## Completion gate

- Deterministic per-function comparisons on representative and boundary cases.
- Original and native side-by-side screenshots at title, story, interiors, vehicles, day/night and gameplay.
- Real input replay, all five chapters through victory, pause/restart/title and defeat.
- ARM64 phone run; measured FPS, memory, crash and audio checks.

## Current next work

Menu and phase handling (v0.15), then exact offscreen movement, hostile target selection and NPC separation, room/door collisions, vehicle and projectile rules. No percentage claimed.

## v0.16 update
`stepOffscreenRoadVehicle` and `stepOffscreenPedestrian`: direct native counterparts and generated one-step TS reference cases added; pending CI validation. Camera-driven dispatch implemented. Blocker and multi-entity trajectories require additional tests. No other function is promoted to full parity.

## v0.17 update
`buildHostileTargetPool`, cop defensive targeting, allied projectile branch and obstacle pool now have native counterparts. `separatePedestrianPair` has generated TS comparison cases, but is not called by the original engine's inspected gameplay loop and remains a standalone helper. Full near AI still partial. v0.16 isolated offscreen reference cases passed (5,412 total native checks). v0.17 pending CI.

## v0.18 update
`isPointInRoomUnion`, `getBuildingContainingPoint`, `findSafeVehicleExit`, and isolated `stepVehiclePhysics` have native counterparts and generated original reference cases. `resolveCityPropCollisions` now includes fountain, exact center fallback and independent car penalties. Full collision-order equivalence pending; v0.17 and v0.18 CI not yet confirmed at commit time.

## v0.19 update
`addFloatingText` and NPC speech lifetime now have native state and world-position projection, with bounded queue and host tests. Exact pixel font, all original triggers, lightmap compositing and visual comparison remain pending. Fixes v0.18 host test variable conflict and retries browser dependency installation.

## v0.20 — revised acceptance scope (user requested)
Mission and story progression are removed from the native target, not missing features. Exclude `evaluateMissionProgress`, scripted encounters, opening cutscene, objective markers, mission rewards, chapter HUD and victory screen from parity requirements. The original TS source remains unmodified. Completion now means all remaining sandbox systems operate, validated in native reference fixtures, visual comparison, long-running Android play and physical ARM64 input/audio/performance. Test free roam by visiting former objectives without scripted events, plus driving, shops, interiors, combat, police, respawn, pause and restart. No new character or rig.

## v0.21
Audio bank parameters already matched source; restored tone throttling and pitch variation, added readiness and lifecycle handling. Touch smoke tests replace unreliable keyboard-only startup. v0.20 host checks and ARM64 build passed; no claim of full Android gameplay validation. Physical-device audio/latency and graphical parity remain open.

## v0.22
`spawnBurst` and `stepParticles` receive deterministic TypeScript reference fixtures, while render queue and effect geometry are corrected against source. Original full visual equivalence and runtime input remain pending. Missions intentionally excluded.

## v0.23
v0.22 full CI passed, including real touch startup, shooting, measured joystick displacement and pause/resume. Vehicle theft/witness rules and stronger runtime regression added; new tests pending. Driving, stores, collision, extended sessions and visual equivalence still require independent validation.

## Validation gate (not an added gameplay version)
Original reference checks, integrated system scenarios and 3-seed full-city soak with sanitizers are now required before a new APK is built. Source canvas reference is saved for inspection, not counted as visual equivalence. Android touch smoke and physical ARM64 validation are separate gates. Results are published as `GTA-validation-report` rather than inferred from test count. Pending results must not be marked PASS. No missions or skeletal changes.

## v0.24 — user authorized phase 2 before full visual parity
Articulated player is implemented using approved prototype art; original skin selectable. Missions remain excluded. Existing gameplay tests are retained, and articulated projection, directional cards and shadow geometry are tested independently. Ragdoll is defeat-only. No claim of exact original character appearance in new mode. Android pause regression remains unresolved and must not be treated as passed. New build pending.
