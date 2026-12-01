import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BackgroundRuleEngine,
  PaletteQuantizer,
  detectHorizontalFrameSlicesFromRgba,
  stripSoftFloorShadow,
  synthesizeClosedBankDoorRgba,
  synthesizeClosedDoorRgba,
  synthesizeClosedPrecinctDoorRgba,
} from '../src/pixelStudioEngine';
import {
  applyDamageToPlayer,
  buildCornerCrosswalkTransition,
  buildingHasSecondFloor,
  CAM_ZOOM,
  canPoliceHearEvent,
  canPoliceSeeTarget,
  CITY_BLOCKS,
  CITY_BUILDINGS,
  CITY_H,
  CITY_PARK_ZONES,
  CITY_ROADS,
  CITY_W,
  computeBulletDamageToVehicle,
  computeCenteredCamera,
  createInitialCityProps,
  createInitialMissionState,
  createInitialPlayerStats,
  createInitialPoliceSearchState,
  DAY_NIGHT_CYCLE_SEC,
  distSqPointToSegment,
  enqueuePoliceRespawn,
  evaluateMissionProgress,
  extractSecondFloorObstacles,
  findNavNextWaypoint,
  findSafeVehicleExit,
  finishPlayerReload,
  getActiveMagAmmo,
  getBuildingBlueprint,
  getBuildingContainingPoint,
  getBuildingDepthSortY,
  getBuildingFurniture,
  getBuildingRoomRects,
  getBuildingStairs,
  getBuildingWallMaterial,
  getBuildingWallRect,
  getBuildingWindowStyle,
  getBuildingWindows,
  getCharacterDepthSortY,
  getClosedBuildingIds,
  getDayNightState,
  getDesiredCitizenRoutineTarget,
  getHouseArchetype,
  getIntersectionSignalPhase,
  getLandmarkExteriorKey,
  getPrecinctRoadNodes,
  getPrecinctSpawnPoint,
  getPrimaryDoorwayForBuilding,
  getSidewalkCorner,
  getStoreSpriteTheme,
  getVehicleMaxHp,
  hasLineOfSight,
  isBuildingOpenAtHour,
  isPedestrianSafeToCross,
  isPointOnRoad,
  isSegmentBlockedByWall,
  LANE_OFFSET,
  POLICE_RESPAWN_MAX_SEC,
  POLICE_RESPAWN_MIN_SEC,
  popReadyPoliceRespawns,
  REMOVED_ROAD_EDGES,
  resolveBuildingCollisions,
  resolveCityPropCollisions,
  resolveObstacleRectsCollisions,
  resolveVehicleToVehicleCollisions,
  ROAD_NODES,
  ROAD_WIDTH,
  screenToWorldCoords,
  startPlayerReload,
  stepOffscreenPedestrian,
  stepOffscreenRoadVehicle,
  stepPedestrianAI,
  stepRoadVehicleAI,
  stepVehiclePhysics,
  type PedestrianEntity,
  type PoliceRespawnTicket,
  type StoreSpriteTheme,
  type VehicleEntity,
} from '../src/gameLogic';

function buildHaloAndOutlineSprite(gridDim: number, scale: number) {
  const w = gridDim * scale;
  const h = gridDim * scale;
  const rgba = new Uint8ClampedArray(w * h * 4);

  for (let i = 0; i < w * h * 4; i += 4) {
    rgba[i] = 255;
    rgba[i + 1] = 255;
    rgba[i + 2] = 255;
    rgba[i + 3] = 255;
  }

  const minCell = Math.floor(gridDim * 0.25);
  const maxCell = Math.ceil(gridDim * 0.75);

  for (let gy = minCell - 1; gy <= maxCell; gy++) {
    for (let gx = minCell - 1; gx <= maxCell; gx++) {
      const isHaloRing = gx === minCell - 1 || gx === maxCell || gy === minCell - 1 || gy === maxCell;
      const isBorder =
        !isHaloRing && (gx === minCell || gx === maxCell - 1 || gy === minCell || gy === maxCell - 1);
      const isInnerWhite =
        !isHaloRing &&
        !isBorder &&
        gx >= Math.floor(gridDim * 0.44) &&
        gx <= Math.floor(gridDim * 0.56) &&
        gy >= Math.floor(gridDim * 0.44) &&
        gy <= Math.floor(gridDim * 0.56);
      const isStripe = !isHaloRing && !isBorder && !isInnerWhite && (gx + gy) % 3 === 0;

      const rgb = isHaloRing
        ? [198, 198, 204]
        : isBorder
          ? [15, 15, 20]
          : isInnerWhite
            ? [255, 255, 255]
            : isStripe
              ? [220, 50, 50]
              : [35, 110, 225];

      for (let sy = 0; sy < scale; sy++) {
        for (let sx = 0; sx < scale; sx++) {
          const px = gx * scale + sx;
          const py = gy * scale + sy;
          const i = (py * w + px) * 4;
          rgba[i] = rgb[0];
          rgba[i + 1] = rgb[1];
          rgba[i + 2] = rgb[2];
          rgba[i + 3] = 255;
        }
      }
    }
  }

  return { rgba, w, h, minCell, maxCell };
}

test('PixelStudioEngine detects pixel grids, strips white/halo backgrounds, and protects outlines & inner whites', () => {
  const bgEngine = new BackgroundRuleEngine();
  assert.ok(bgEngine.pretrainedSamples >= 6, 'BackgroundRuleEngine should pre-train on curriculum');

  const sprite32 = buildHaloAndOutlineSprite(32, 8);
  assert.equal(PaletteQuantizer.detectGridSize(sprite32.rgba, sprite32.w, sprite32.h), 32);

  const res = PaletteQuantizer.quantizeImagePixels(sprite32.rgba, sprite32.w, sprite32.h, null, bgEngine);
  assert.equal(res.gridSize, 32);
  assert.equal(res.grid[0], 0, 'Outer white background must be transparent');
  assert.equal(res.grid[(sprite32.minCell - 1) * 32 + 16], 0, 'Off-white halo must be removed');
  assert.notEqual(res.grid[sprite32.minCell * 32 + 16], 0, 'Black outline must be preserved');
  assert.notEqual(res.grid[16 * 32 + 16], 0, 'Inner white glint must be preserved');
  assert.equal(res.fidelityPct, 100);

  const sprite64 = buildHaloAndOutlineSprite(64, 8);
  assert.equal(PaletteQuantizer.detectGridSize(sprite64.rgba, sprite64.w, sprite64.h), 64);
});

test('detectHorizontalFrameSlicesFromRgba splits multi-sprite GTA sheets cleanly', () => {
  const w = 300;
  const h = 80;
  const rgba = new Uint8ClampedArray(w * h * 4).fill(255);
  for (const [x0, x1] of [
    [20, 60],
    [120, 160],
    [220, 260],
  ]) {
    for (let y = 15; y < 65; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = (y * w + x) * 4;
        rgba[i] = 40;
        rgba[i + 1] = 100;
        rgba[i + 2] = 200;
      }
    }
  }
  const slices = detectHorizontalFrameSlicesFromRgba(rgba, w, h, 3);
  assert.equal(slices.length, 3);
  assert.ok(slices[0].x >= 18 && slices[0].x <= 22);
  assert.ok(slices[1].x >= 118 && slices[1].x <= 122);
  assert.ok(slices[2].x >= 218 && slices[2].x <= 222);
});

test('Open cutaway interiors allow walking through doorways & driving into Pay n Spray while solid walls block', () => {
  const bankDoor = getPrimaryDoorwayForBuilding('bank')!;
  const bankPad = CITY_BUILDINGS.find((b) => b.id === 'bank')!.pad!;
  const sprayDoor = getPrimaryDoorwayForBuilding('paintspray')!;

  const doorwayCheck = resolveBuildingCollisions(bankDoor.cx, bankDoor.cy, 14, CITY_BUILDINGS);
  assert.equal(doorwayCheck.collided, false, 'Player should walk seamlessly through Banco Central open doorway');

  // Inside Banco Central lobby in front of vault
  const insideBank = resolveBuildingCollisions(bankPad.x, bankPad.y, 14, CITY_BUILDINGS);
  assert.equal(insideBank.collided, false, 'Interior floor of Banco Central must be walkable');

  // Solid outer wall of Banco Central (x=980, y=320) must collide!
  const wallCheck = resolveBuildingCollisions(982, 266, 14, CITY_BUILDINGS);
  assert.equal(wallCheck.collided, true, 'Solid outer building wall must block movement');

  // Line of sight passes straight through open doorway into bank, blocked by side wall
  assert.equal(hasLineOfSight(bankDoor.cx, bankDoor.y + 32, bankPad.x, bankPad.y, CITY_BUILDINGS), true);
  assert.equal(hasLineOfSight(1020, bankDoor.y + 32, 1020, bankPad.y, CITY_BUILDINGS), false);

  // Pay'n'Spray wide garage bay fits a whole car (radius 22)!
  const garageBay = resolveBuildingCollisions(sprayDoor.cx, sprayDoor.cy, 22, CITY_BUILDINGS);
  assert.equal(garageBay.collided, false, 'Vehicle should drive directly through Pay n Spray open garage door');
});

test('GTA vehicle physics & road-graph AI keep police/traffic strictly on road lanes', () => {
  const row1Y = ROAD_NODES[5].y + LANE_OFFSET;
  const car: VehicleEntity = {
    id: 1,
    kind: 'sports',
    x: 460,
    y: row1Y,
    angle: 0,
    speed: 0,
    maxSpeed: 340,
    hp: getVehicleMaxHp('sports'),
    maxHp: getVehicleMaxHp('sports'),
    driver: 'player',
    prevNodeIndex: 5,
    targetNodeIndex: 6,
    exploded: false,
    respawnTimer: 0,
    sirenPhase: 0,
  };

  for (let i = 0; i < 20; i++) {
    stepVehiclePhysics(car, 1, 0.25, false, 0.05, CITY_BUILDINGS);
  }
  assert.ok(car.speed > 180, 'Sports car should accelerate smoothly');
  assert.ok(car.x > 460, 'Car should advance forward');

  const exit = findSafeVehicleExit(car, CITY_BUILDINGS);
  const check = resolveBuildingCollisions(exit.x, exit.y, 16, CITY_BUILDINGS);
  assert.equal(check.collided, false, 'Vehicle exit spot must not be inside a building');

  const startNode = ROAD_NODES[6];
  const copCar: VehicleEntity = {
    id: 2,
    kind: 'police',
    x: startNode.x,
    y: startNode.y + LANE_OFFSET,
    angle: 0,
    speed: 140,
    maxSpeed: 310,
    hp: getVehicleMaxHp('police'),
    maxHp: getVehicleMaxHp('police'),
    driver: 'cop',
    prevNodeIndex: 6,
    targetNodeIndex: 7,
    exploded: false,
    respawnTimer: 0,
    sirenPhase: 0,
  };

  for (let step = 0; step < 140; step++) {
    stepRoadVehicleAI(copCar, [copCar], 2020, 1056, 2, 0.05, () => 0.4);
    assert.equal(isPointOnRoad(copCar.x, copCar.y, 8), true, `Police car left road at step ${step}: (${copCar.x}, ${copCar.y})`);
  }
});

test('Smart A* NPC navigation, obstacle avoidance, and finite-magazine enemy reloading', () => {
  // Path from outside Banco Central south sidewalk toward inside bank vault must steer east toward doorway (cx=1220)!
  const wp = findNavNextWaypoint(1020, 600, 1220, 392, CITY_BUILDINGS);
  assert.ok(wp.x > 1020, `NPC should route east toward the bank doorway rather than pushing north into wall: got x=${wp.x}`);

  const basePed: PedestrianEntity = {
    id: 1,
    kind: 'pedestrian',
    x: getSidewalkCorner(1, 0, CITY_BUILDINGS).x,
    y: getSidewalkCorner(1, 0, CITY_BUILDINGS).y,
    vx: 0,
    vy: 0,
    radius: 15,
    hp: 24,
    maxHp: 24,
    speed: 64,
    facing: 1,
    strafeSign: 1,
    isHostile: false,
    state: 'wander',
    koTimer: 0,
    patrolBlockIndex: 1,
    patrolCornerIndex: 1,
    patrolDir: 1,
    navNextX: 700,
    navNextY: 180,
    navRepathTimer: 0,
    walkDist: 0,
    windupTimer: 0,
    shootCooldown: 0,
    magAmmo: 0,
    maxMag: 0,
    reloadTimer: 0,
    reloadDuration: 0,
    hitFlash: 0,
    speechText: '',
    speechTimer: 0,
  };

  stepPedestrianAI(
    basePed,
    { playerX: 1800, playerY: 1600, wantedLevel: 0, dangerAlert: false, activeShootersCount: 0, maxConcurrentShooters: 3, dt: 0.1 },
    CITY_BUILDINGS,
    () => 0.4
  );
  assert.ok(basePed.walkDist > 0, 'Civilian should navigate smoothly along sidewalk');

  // Gangster with 1 bullet left fires -> empties mag -> starts reload timer -> cannot fire until reload finishes!
  const gangster: PedestrianEntity = {
    ...basePed,
    id: 2,
    kind: 'gangster',
    x: 680,
    y: 602,
    isHostile: true,
    state: 'chase',
    shootCooldown: 0,
    windupTimer: 0.02,
    magAmmo: 1,
    maxMag: 8,
    reloadTimer: 0,
    reloadDuration: 1.5,
  };

  const shot1 = stepPedestrianAI(
    gangster,
    { playerX: 520, playerY: 602, wantedLevel: 0, dangerAlert: false, activeShootersCount: 0, maxConcurrentShooters: 3, dt: 0.05 },
    CITY_BUILDINGS,
    () => 0.5
  );
  assert.equal(shot1.firedShot, true);
  assert.equal(gangster.magAmmo, 0);
  assert.ok(gangster.reloadTimer > 0, 'Gangster must reload when magazine reaches 0');

  // While reloading, gangster cannot wind up or fire
  gangster.shootCooldown = 0;
  const duringReload = stepPedestrianAI(
    gangster,
    { playerX: 520, playerY: 602, wantedLevel: 0, dangerAlert: false, activeShootersCount: 0, maxConcurrentShooters: 3, dt: 0.5 },
    CITY_BUILDINGS,
    () => 0.5
  );
  assert.equal(duringReload.firedShot, false);
  assert.equal(gangster.windupTimer, 0);

  // Finish reload -> magazine refilled!
  stepPedestrianAI(
    gangster,
    { playerX: 520, playerY: 602, wantedLevel: 0, dangerAlert: false, activeShootersCount: 0, maxConcurrentShooters: 3, dt: 1.2 },
    CITY_BUILDINGS,
    () => 0.5
  );
  assert.equal(gangster.reloadTimer, 0);
  assert.equal(gangster.magAmmo, 8);
});

test('Player magazine reload, armor absorption, defeat reachability, and all 5 Story Mode chapters', () => {
  const stats = createInitialPlayerStats();
  assert.equal(getActiveMagAmmo(stats), 12);
  stats.pistolMag = 4;
  assert.equal(startPlayerReload(stats), true);
  assert.ok(stats.reloadTimer > 0);
  assert.equal(finishPlayerReload(stats), true);
  assert.equal(stats.pistolMag, 12);
  assert.equal(stats.ammo, 52);

  stats.armor = 20;
  stats.health = 50;
  const hit1 = applyDamageToPlayer(stats, 20);
  assert.ok(hit1.armorLost > 0 && hit1.dead === false);

  const hit2 = applyDamageToPlayer(stats, 200);
  assert.equal(stats.health, 0);
  assert.equal(hit2.dead, true);

  const mission = createInitialMissionState();
  const runStats = createInitialPlayerStats();

  const clubPad = CITY_BUILDINGS.find((b) => b.id === 'club')!.pad!;
  const bankPad = CITY_BUILDINGS.find((b) => b.id === 'bank')!.pad!;
  const sprayPad = CITY_BUILDINGS.find((b) => b.id === 'paintspray')!.pad!;
  const casinoPad = CITY_BUILDINGS.find((b) => b.id === 'casino')!.pad!;

  // Cap 1: Meet Vinnie inside Clube Vice open interior
  const c1 = evaluateMissionProgress(mission, runStats, clubPad.x, clubPad.y);
  assert.equal(c1.advanced, true);
  assert.equal(mission.currentMission, 2);

  // Cap 2: Eliminate 3 rivals
  runStats.kills = 3;
  const c2 = evaluateMissionProgress(mission, runStats, clubPad.x, clubPad.y);
  assert.equal(c2.advanced, true);
  assert.equal(mission.currentMission, 3);

  // Cap 3: Central Bank interior Vault -> raises Wanted 3★
  const c3 = evaluateMissionProgress(mission, runStats, bankPad.x, bankPad.y);
  assert.equal(c3.advanced, true);
  assert.equal(mission.currentMission, 4);
  assert.ok(runStats.wantedLevel >= 3);

  // Cap 4: Drive inside Pay'n'Spray open garage bay
  runStats.wantedLevel = 0;
  const c4 = evaluateMissionProgress(mission, runStats, sprayPad.x, sprayPad.y);
  assert.equal(c4.advanced, true);
  assert.equal(c4.spawnBossNow, true);
  assert.equal(mission.currentMission, 5);

  // Cap 5: Defeat Don Viktor inside Cassino da Orla -> Victory!
  mission.bossDefeated = true;
  const c5 = evaluateMissionProgress(mission, runStats, casinoPad.x, casinoPad.y);
  assert.equal(c5.victory, true);
  assert.equal(mission.completed, true);
});

test('All open interiors are richly populated with unique furniture and unobstructed mission pads', () => {
  const openBuildings = CITY_BUILDINGS.filter((b) => b.openInterior);
  assert.ok(openBuildings.length >= 11, `Expected at least 11 open interiors, got ${openBuildings.length}`);

  const seenAcrossBuildings = new Map<string, string>();
  for (const b of openBuildings) {
    assert.ok((b.furniture?.length ?? 0) >= 4, `${b.id} must have >= 4 interior furniture items`);
    assert.ok((b.doors?.length ?? 0) >= 1, `${b.id} must have at least 1 doorway`);
    const localKinds = new Set((b.furniture || []).filter((f) => f.kind !== 'rug').map((f) => f.kind));
    for (const kind of localKinds) {
      assert.equal(
        seenAcrossBuildings.has(kind),
        false,
        `Furniture kind "${kind}" repeated across buildings (${seenAcrossBuildings.get(kind)} & ${b.id})`
      );
      seenAcrossBuildings.set(kind, b.id);
    }
    if (b.pad) {
      const padBlocked = resolveBuildingCollisions(b.pad.x, b.pad.y, 14, CITY_BUILDINGS);
      assert.equal(padBlocked.collided, false, `Mission pad for ${b.id} must remain walkable`);
    }
  }
});

test('New vehicle classes (muscle, pickup, van, convertible) drive smoothly on roads and indoor NPCs patrol safely near homeAnchor', () => {
  const newKinds: VehicleEntity['kind'][] = ['muscle', 'pickup', 'van', 'convertible'];
  for (const kind of newKinds) {
    const car: VehicleEntity = {
      id: 90,
      kind,
      variantId: 90,
      paintHex: '#a855f7',
      x: 460,
      y: ROAD_NODES[5].y + LANE_OFFSET,
      angle: 0,
      speed: 0,
      maxSpeed: 300,
      hp: getVehicleMaxHp(kind),
      maxHp: getVehicleMaxHp(kind),
      driver: 'player',
      prevNodeIndex: 5,
      targetNodeIndex: 6,
      exploded: false,
      respawnTimer: 0,
      sirenPhase: 0,
    };
    for (let i = 0; i < 15; i++) {
      stepVehiclePhysics(car, 1, 0, false, 0.05, CITY_BUILDINGS);
    }
    assert.ok(car.speed > 140, `${kind} should accelerate properly`);
  }

  const indoorNpc: PedestrianEntity = {
    id: 77,
    kind: 'pedestrian',
    archetypeIndex: 2,
    variantSeed: 77,
    homeAnchor: { x: 1220, y: 400, radius: 58 },
    x: 1220,
    y: 400,
    vx: 0,
    vy: 0,
    radius: 14,
    hp: 24,
    maxHp: 24,
    speed: 48,
    facing: 1,
    strafeSign: 1,
    isHostile: false,
    state: 'wander',
    koTimer: 0,
    patrolBlockIndex: 0,
    patrolCornerIndex: 0,
    patrolDir: 1,
    navNextX: 1042,
    navNextY: 400,
    navRepathTimer: 0,
    walkDist: 0,
    windupTimer: 0,
    shootCooldown: 0,
    magAmmo: 0,
    maxMag: 0,
    reloadTimer: 0,
    reloadDuration: 0,
    hitFlash: 0,
    speechText: '',
    speechTimer: 0,
  };

  for (let i = 0; i < 30; i++) {
    stepPedestrianAI(
      indoorNpc,
      { playerX: 2200, playerY: 1700, wantedLevel: 0, dangerAlert: false, activeShootersCount: 0, maxConcurrentShooters: 3, dt: 0.1 },
      CITY_BUILDINGS,
      () => 0.35
    );
  }
  const distFromAnchor = Math.hypot(indoorNpc.x - 1220, indoorNpc.y - 400);
  assert.ok(distFromAnchor < 95, `Indoor NPC should stay near homeAnchor inside bank, got dist=${distFromAnchor}`);
});

test('Vehicle-to-vehicle solid collisions separate overlapping cars cleanly and city speed caps stay controllable', () => {
  const row1Y = ROAD_NODES[5].y + LANE_OFFSET;
  const carA: VehicleEntity = {
    id: 1,
    kind: 'sports',
    x: 500,
    y: row1Y,
    angle: 0,
    speed: 240,
    maxSpeed: 340,
    hp: getVehicleMaxHp('sports'),
    maxHp: getVehicleMaxHp('sports'),
    driver: 'player',
    prevNodeIndex: 5,
    targetNodeIndex: 6,
    exploded: false,
    respawnTimer: 0,
    sirenPhase: 0,
  };
  const carB: VehicleEntity = {
    ...carA,
    id: 2,
    kind: 'taxi',
    x: 514,
    y: row1Y,
    angle: Math.PI,
    speed: 110,
    maxSpeed: 275,
    driver: 'npc',
  };

  const res = resolveVehicleToVehicleCollisions([carA, carB], CITY_BUILDINGS);
  assert.ok(res.crashCount >= 1, 'Head-on overlapping cars must register a solid crash');
  assert.equal(res.playerHit, true);
  assert.ok(Math.abs(carA.x - carB.x) >= 30, 'Cars must be pushed apart so they never overlap');
  assert.ok(carA.speed < 240, 'Colliding cars must lose momentum on impact');

  // Verify speed cap stays comfortable for city driving (<= 345 px/s)
  for (let i = 0; i < 60; i++) {
    stepVehiclePhysics(carA, 1, 0, false, 0.05, CITY_BUILDINGS);
  }
  assert.ok(carA.speed <= 345, `Expected controllable sports car speed <= 345, got ${carA.speed}`);
});

test('Same-world interior isolation detects exterior vs doorway entry cleanly', () => {
  const safeDoor = getPrimaryDoorwayForBuilding('safehouse')!;
  // Outside Esconderijo on south sidewalk -> outside (null)
  assert.equal(getBuildingContainingPoint(safeDoor.cx, 606, CITY_BUILDINGS, 6), null);

  // Walking north across Esconderijo open doorway into room -> safehouse
  const insideSafehouse = getBuildingContainingPoint(safeDoor.cx, safeDoor.y - 14, CITY_BUILDINGS, 6);
  assert.equal(insideSafehouse?.id, 'safehouse');

  // Driving inside Pay'n'Spray bay -> paintspray
  const sprayPad = CITY_BUILDINGS.find((b) => b.id === 'paintspray')!.pad!;
  const insideSpray = getBuildingContainingPoint(sprayPad.x, sprayPad.y, CITY_BUILDINGS, 6);
  assert.equal(insideSpray?.id, 'paintspray');

  // Porto Sul exterior south sidewalk is outside (null), while its interior center opens cleanly
  assert.equal(getBuildingContainingPoint(2662, 2046, CITY_BUILDINGS, 6), null);
  assert.equal(getBuildingContainingPoint(2662, 1888, CITY_BUILDINGS, 6)?.id, 'southport');

  // Primary doorway lookup for mission target points to Clube Vice's east entrance
  const clubDoor = getPrimaryDoorwayForBuilding('club');
  assert.ok(clubDoor !== null && clubDoor.buildingId === 'club');
});

test('Intersection traffic signals cycle cleanly, stop civilian cars on red, and prevent vehicle reversing', () => {
  // Node 6 (row=1, col=1 -> stagger=0s): clock 1s -> NS green / EW red; clock 5.2s -> NS yellow; clock 7s -> EW green
  const ph1 = getIntersectionSignalPhase(1.0, 6);
  assert.equal(ph1.ns, 'green');
  assert.equal(ph1.ew, 'red');
  const phYellow = getIntersectionSignalPhase(5.2, 6);
  assert.equal(phYellow.ns, 'yellow');
  assert.equal(phYellow.ew, 'red');
  const ph2 = getIntersectionSignalPhase(7.0, 6);
  assert.equal(ph2.ns, 'red');
  assert.equal(ph2.ew, 'green');

  // Node 7 is (row=1, col=2, x=1620, y=720) -> stagger=6s -> at clock 1.0s (cycle 7s): NS red, EW green; at clock 7.0s (cycle 1s): EW red
  // Civilian moving east from node 6 (x=820) toward node 7 (x=1620, lane y=770): stop bar at distStop ~ 126px (x=1494)
  const carAtRed: VehicleEntity = {
    id: 301,
    kind: 'taxi',
    x: 1494,
    y: ROAD_NODES[6].y + LANE_OFFSET,
    angle: 0,
    speed: 108,
    maxSpeed: 275,
    hp: getVehicleMaxHp('taxi'),
    maxHp: getVehicleMaxHp('taxi'),
    driver: 'npc',
    prevNodeIndex: 6,
    targetNodeIndex: 7,
    exploded: false,
    respawnTimer: 0,
    sirenPhase: 0,
  };
  for (let i = 0; i < 18; i++) {
    stepRoadVehicleAI(carAtRed, [carAtRed], 200, 200, 0, 0.05, () => 0.4, 7.0); // Node 7 EW is red at clock 7.0
  }
  assert.ok(carAtRed.speed < 12, `Vehicle should brake and wait at red signal, got speed=${carAtRed.speed}`);

  // When Node 7 EW turns green (clock=1.0), the car accelerates forward and never reverses
  for (let i = 0; i < 15; i++) {
    stepRoadVehicleAI(carAtRed, [carAtRed], 200, 200, 0, 0.05, () => 0.4, 1.0);
  }
  assert.ok(carAtRed.speed > 55, `Vehicle should resume moving on green, got speed=${carAtRed.speed}`);

  // Overshot node + negative speed input must still snap speed >= 0 and advance forward to next node
  const overshotCar: VehicleEntity = {
    ...carAtRed,
    id: 302,
    x: ROAD_NODES[7].x + 25,
    y: ROAD_NODES[7].y + LANE_OFFSET,
    angle: 0,
    speed: -50,
    prevNodeIndex: 6,
    targetNodeIndex: 7,
  };
  stepRoadVehicleAI(overshotCar, [overshotCar], 200, 200, 0, 0.05, () => 0.4, 1.0);
  assert.ok(overshotCar.speed >= 0, 'AI vehicle speed must never stay negative');
  assert.equal(overshotCar.prevNodeIndex, 7, 'Overshot AI vehicle should immediately advance to next road segment');
});

test('Police officers defend innocent citizens (wantedLevel=0) by engaging attacking gangsters', () => {
  const cop: PedestrianEntity = {
    id: 500,
    kind: 'cop',
    x: 680,
    y: 600,
    vx: 0,
    vy: 0,
    radius: 14,
    hp: 36,
    maxHp: 36,
    speed: 74,
    facing: 1,
    strafeSign: 1,
    isHostile: false,
    state: 'wander',
    koTimer: 0,
    patrolBlockIndex: 1,
    patrolCornerIndex: 3,
    patrolDir: 1,
    navNextX: 680,
    navNextY: 600,
    navRepathTimer: 0,
    walkDist: 0,
    windupTimer: 0.02,
    shootCooldown: 0,
    magAmmo: 8,
    maxMag: 8,
    reloadTimer: 0,
    reloadDuration: 1.5,
    hitFlash: 0,
    speechText: '',
    speechTimer: 0,
  };

  const res = stepPedestrianAI(
    cop,
    {
      playerX: 520,
      playerY: 600,
      wantedLevel: 0,
      dangerAlert: true,
      activeShootersCount: 1,
      maxConcurrentShooters: 3,
      hostileTargets: [{ id: 888, x: 860, y: 600, activeThreat: true }],
      dt: 0.05,
    },
    CITY_BUILDINGS,
    () => 0.5
  );

  assert.equal(res.firedShot, true, 'Cop should shoot to defend innocent player from active gangster');
  assert.equal(res.targetPedId, 888, 'Cop shot must target the gangster ped ID rather than player');
  assert.ok(Math.abs(res.aimAngle) < 0.2, `Cop should aim east toward gangster (angle~0), got ${res.aimAngle}`);
});

test('Sidewalk patrol paths stay completely clear of curb trees, streetlamps, benches, hydrants, and crates', () => {
  const props = createInitialCityProps().filter(
    (p) => p.kind === 'palm' || p.kind === 'lamp' || p.kind === 'bench' || p.kind === 'hydrant' || p.kind === 'crate'
  );
  assert.ok(props.some((p) => (p.variant ?? 0) > 0), 'Trees and streetlamps should use multiple visual variants');

  for (let bIdx = 0; bIdx < CITY_BLOCKS.length; bIdx++) {
    for (let cIdx = 0; cIdx < 4; cIdx++) {
      const a = getSidewalkCorner(bIdx, cIdx, CITY_BUILDINGS);
      const b = getSidewalkCorner(bIdx, (cIdx + 1) % 4, CITY_BUILDINGS);
      const abx = b.x - a.x;
      const aby = b.y - a.y;
      const lenSq = abx * abx + aby * aby || 1;

      for (const p of props) {
        const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby) / lenSq));
        const cx = a.x + abx * t;
        const cy = a.y + aby * t;
        const dist = Math.hypot(p.x - cx, p.y - cy);
        assert.ok(
          dist >= 14 + p.radius,
          `Prop ${p.kind}#${p.id} at (${p.x},${p.y}) blocks sidewalk of ${CITY_BLOCKS[bIdx].id}: dist=${dist.toFixed(1)}`
        );
      }
    }
  }
});

test('Police officers also engage active gunfight gangsters when player IS wanted (wantedLevel > 0)', () => {
  const cop: PedestrianEntity = {
    id: 501,
    kind: 'cop',
    x: 680,
    y: 600,
    vx: 0,
    vy: 0,
    radius: 15,
    hp: 54,
    maxHp: 54,
    speed: 86,
    facing: 1,
    strafeSign: 1,
    isHostile: true,
    state: 'chase',
    koTimer: 0,
    patrolBlockIndex: 1,
    patrolCornerIndex: 3,
    patrolDir: 1,
    navNextX: 680,
    navNextY: 600,
    navRepathTimer: 0,
    walkDist: 0,
    windupTimer: 0.02,
    shootCooldown: 0,
    magAmmo: 10,
    maxMag: 12,
    reloadTimer: 0,
    reloadDuration: 1.5,
    hitFlash: 0,
    speechText: '',
    speechTimer: 0,
  };

  const res = stepPedestrianAI(
    cop,
    {
      playerX: 400,
      playerY: 600,
      wantedLevel: 2,
      dangerAlert: true,
      activeShootersCount: 1,
      maxConcurrentShooters: 3,
      hostileTargets: [{ id: 888, x: 820, y: 600, activeThreat: true }],
      dt: 0.05,
    },
    CITY_BUILDINGS,
    () => 0.5
  );

  assert.equal(res.firedShot, true);
  assert.equal(res.targetPedId, 888, 'Cop must still shoot actively firing gangster nearby even when player is wanted');
});

test('Spatial wall segment check, swept bullet distance, cross-traffic anti-deadlock, and offscreen background simulation', () => {
  const bankDoor = getPrimaryDoorwayForBuilding('bank')!;
  const bankPad = CITY_BUILDINGS.find((b) => b.id === 'bank')!.pad!;
  assert.equal(isSegmentBlockedByWall(bankDoor.cx, bankDoor.y + 32, bankPad.x, bankPad.y), false, 'Open doorway bullet path should pass');
  assert.equal(isSegmentBlockedByWall(1020, bankDoor.y + 32, 1020, bankPad.y), true, 'Solid wall should block bullet segment');
  assert.equal(distSqPointToSegment(10, 5, 0, 0, 20, 0), 25);

  // Perpendicular cross-traffic 110px ahead must NOT cause a permanent intersection deadlock
  const eastCar: VehicleEntity = {
    id: 700,
    kind: 'taxi',
    x: 728,
    y: ROAD_NODES[6].y + LANE_OFFSET,
    angle: 0,
    speed: 100,
    maxSpeed: 275,
    hp: getVehicleMaxHp('taxi'),
    maxHp: getVehicleMaxHp('taxi'),
    driver: 'npc',
    prevNodeIndex: 5,
    targetNodeIndex: 6,
    exploded: false,
    respawnTimer: 0,
    sirenPhase: 0,
  };
  const crossCar: VehicleEntity = {
    ...eastCar,
    id: 701,
    x: 838,
    y: ROAD_NODES[6].y,
    angle: Math.PI / 2,
    speed: 95,
    prevNodeIndex: 1,
    targetNodeIndex: 6,
  };

  stepRoadVehicleAI(eastCar, [eastCar, crossCar], 2600, 1800, 0, 0.05, () => 0.4, 7.0); // Node 6 EW green
  assert.ok(eastCar.speed > 75, `Cross-traffic 110px away should not deadlock eastbound green car: speed=${eastCar.speed}`);

  // Sharp turn gate: car facing opposite direction slows/pivots first and never drives backwards
  const wrongWayCar: VehicleEntity = {
    ...eastCar,
    id: 702,
    x: 380,
    y: ROAD_NODES[6].y + LANE_OFFSET,
    angle: Math.PI,
    speed: 110,
  };
  const prevX = wrongWayCar.x;
  stepRoadVehicleAI(wrongWayCar, [wrongWayCar], 2600, 1800, 0, 0.05, () => 0.4, 7.0);
  assert.ok(wrongWayCar.speed < 110, 'Wrong-way car must brake while pivoting toward lane angle');
  assert.ok(wrongWayCar.x <= prevX + 6);

  // Offscreen vehicle and pedestrian helpers advance smoothly
  const bgCar: VehicleEntity = { ...eastCar, id: 703, x: 450, y: ROAD_NODES[6].y + LANE_OFFSET, speed: 104 };
  stepOffscreenRoadVehicle(bgCar, 0.1, () => 0.5, 7.0);
  assert.ok(bgCar.x > 450, 'Offscreen road vehicle should advance along road graph');

  const bgPed: PedestrianEntity = {
    id: 704,
    kind: 'pedestrian',
    x: 944,
    y: 244,
    vx: 0,
    vy: 0,
    radius: 15,
    hp: 24,
    maxHp: 24,
    speed: 66,
    facing: 1,
    strafeSign: 1,
    isHostile: false,
    state: 'wander',
    koTimer: 0,
    patrolBlockIndex: 1,
    patrolCornerIndex: 1,
    patrolDir: 1,
    navNextX: 860,
    navNextY: 230,
    navRepathTimer: 0,
    walkDist: 0,
    windupTimer: 0,
    shootCooldown: 0,
    magAmmo: 0,
    maxMag: 0,
    reloadTimer: 0,
    reloadDuration: 0,
    hitFlash: 0,
    speechText: '',
    speechTimer: 0,
  };
  stepOffscreenPedestrian(bgPed, 0.1, CITY_BUILDINGS);
  assert.ok(bgPed.walkDist > 0, 'Offscreen pedestrian should patrol smoothly');
});

test('Expanded vehicle roster (moto, swat, ambulance, limo, suv, hatch, lowrider, cargo) and direct-LoS AI fast-path work cleanly', () => {
  const newClasses: VehicleEntity['kind'][] = [
    'moto',
    'swat',
    'ambulance',
    'limo',
    'suv',
    'hatch',
    'lowrider',
    'cargo',
  ];
  for (const kind of newClasses) {
    const v: VehicleEntity = {
      id: 900,
      kind,
      x: 460,
      y: ROAD_NODES[5].y + LANE_OFFSET,
      angle: 0,
      speed: 0,
      maxSpeed: kind === 'moto' ? 355 : kind === 'swat' ? 245 : 285,
      hp: getVehicleMaxHp(kind),
      maxHp: getVehicleMaxHp(kind),
      driver: 'player',
      prevNodeIndex: 5,
      targetNodeIndex: 6,
      exploded: false,
      respawnTimer: 0,
      sirenPhase: 0,
    };
    for (let i = 0; i < 16; i++) {
      stepVehiclePhysics(v, 1, 0.2, false, 0.05, CITY_BUILDINGS);
    }
    assert.ok(v.speed > 120, `${kind} must accelerate properly`);
  }

  // Clear direct-LoS street chase moves smoothly toward player without invoking full A*
  const streetGangster: PedestrianEntity = {
    id: 910,
    kind: 'gangster',
    x: 840,
    y: 604,
    vx: 0,
    vy: 0,
    radius: 15,
    hp: 42,
    maxHp: 42,
    speed: 90,
    facing: 1,
    strafeSign: 1,
    isHostile: true,
    state: 'chase',
    koTimer: 0,
    patrolBlockIndex: 1,
    patrolCornerIndex: 3,
    patrolDir: 1,
    navNextX: 840,
    navNextY: 604,
    navRepathTimer: 0,
    walkDist: 0,
    windupTimer: 0,
    shootCooldown: 1,
    magAmmo: 8,
    maxMag: 8,
    reloadTimer: 0,
    reloadDuration: 1.8,
    hitFlash: 0,
    speechText: '',
    speechTimer: 0,
  };
  stepPedestrianAI(
    streetGangster,
    {
      playerX: 1180,
      playerY: 604,
      wantedLevel: 0,
      dangerAlert: true,
      activeShootersCount: 0,
      maxConcurrentShooters: 3,
      dt: 0.1,
    },
    CITY_BUILDINGS,
    () => 0.5
  );
  assert.equal(streetGangster.navNextX, 1180, 'Direct LoS street chase must target player directly without A*');
  assert.ok(streetGangster.navRepathTimer >= 0.35, 'Direct LoS path must throttle redundant repathing');
});

test('Day/Night cycle switches vehicle/lamp lights off during day and on during sunset/night', () => {
  const day = getDayNightState(0);
  assert.equal(day.phaseName, 'DIA');
  assert.equal(day.lightsOn, false);
  assert.equal(day.tintAlpha, 0);

  const dusk = getDayNightState(540);
  assert.equal(dusk.phaseName, 'ENTARDECER');
  assert.equal(dusk.lightsOn, true);
  assert.ok(dusk.tintAlpha > 0.1);

  const night = getDayNightState(864);
  assert.equal(night.phaseName, 'NOITE');
  assert.equal(night.lightsOn, true);
  assert.ok(night.nightFactor > 0.7 && night.tintAlpha > 0.4);
});

test('Pedestrians wait at crosswalk curb on green traffic light, cross on zebra stripe when perpendicular signal turns red, and update 4-dir moveDir', () => {
  const cw = buildCornerCrosswalkTransition(5, 1, 'ns', CITY_BUILDINGS);
  assert.ok(cw !== null, 'Corner crosswalk transition must be generated');
  assert.equal(cw.nodeIdx, 7);
  assert.equal(cw.axis, 'ns');
  assert.equal(isPedestrianSafeToCross(cw, 1.0), false, 'Must wait while EW car traffic has green light');
  assert.equal(isPedestrianSafeToCross(cw, 7.0), true, 'Safe to cross NS when EW car traffic has red light');

  const ped: PedestrianEntity = {
    id: 950,
    kind: 'pedestrian',
    x: cw.curbX,
    y: cw.curbY,
    vx: 0,
    vy: 0,
    radius: 15,
    hp: 24,
    maxHp: 24,
    speed: 66,
    facing: 1,
    moveDir: 'down',
    strafeSign: 1,
    isHostile: false,
    state: 'wander',
    koTimer: 0,
    patrolBlockIndex: 5,
    patrolCornerIndex: 1,
    patrolDir: 1,
    crosswalk: { ...cw, phase: 'waitSignal' },
    navNextX: cw.curbX,
    navNextY: cw.curbY,
    navRepathTimer: 0,
    walkDist: 0,
    windupTimer: 0,
    shootCooldown: 0,
    magAmmo: 0,
    maxMag: 0,
    reloadTimer: 0,
    reloadDuration: 0,
    hitFlash: 0,
    speechText: '',
    speechTimer: 0,
  };

  stepPedestrianAI(
    ped,
    {
      playerX: 2500,
      playerY: 1800,
      wantedLevel: 0,
      dangerAlert: false,
      activeShootersCount: 0,
      maxConcurrentShooters: 2,
      signalClockSec: 1.0,
      dt: 0.1,
    },
    CITY_BUILDINGS
  );
  assert.equal(ped.crosswalk?.phase, 'waitSignal');
  assert.equal(ped.vx, 0);
  assert.equal(ped.vy, 0);
  assert.equal(ped.moveDir, 'up');

  stepPedestrianAI(
    ped,
    {
      playerX: 2500,
      playerY: 1800,
      wantedLevel: 0,
      dangerAlert: false,
      activeShootersCount: 0,
      maxConcurrentShooters: 2,
      signalClockSec: 7.0,
      dt: 0.2,
    },
    CITY_BUILDINGS
  );
  assert.equal(ped.crosswalk?.phase, 'crossing');
  assert.ok(ped.y < cw.curbY, 'Pedestrian must cross northward across crosswalk on red traffic signal');
  assert.equal(ped.moveDir, 'up');
});

test('Traffic AI resolves gridlocks by steering laterally around stationary cars on the road', () => {
  const row1Y = ROAD_NODES[6].y + LANE_OFFSET;
  const movingCar: VehicleEntity = {
    id: 960,
    kind: 'taxi',
    x: 1020,
    y: row1Y,
    angle: 0,
    speed: 100,
    maxSpeed: 275,
    hp: getVehicleMaxHp('taxi'),
    maxHp: getVehicleMaxHp('taxi'),
    driver: 'npc',
    prevNodeIndex: 6,
    targetNodeIndex: 7,
    exploded: false,
    respawnTimer: 0,
    sirenPhase: 0,
  };
  const stalledCar: VehicleEntity = {
    id: 961,
    kind: 'sports',
    x: 1072,
    y: row1Y,
    angle: 0,
    speed: 0,
    maxSpeed: 340,
    hp: getVehicleMaxHp('sports'),
    maxHp: getVehicleMaxHp('sports'),
    driver: 'none',
    prevNodeIndex: 6,
    targetNodeIndex: 7,
    exploded: false,
    respawnTimer: 0,
    sirenPhase: 0,
  };

  for (let i = 0; i < 65; i++) {
    stepRoadVehicleAI(movingCar, [movingCar, stalledCar], 2600, 1800, 0, 0.05, () => 0.4, 1.0); // Node 7 EW green
  }
  assert.ok(movingCar.x > 1072, `Anti-jam steering should overtake stationary car instead of getting stuck: x=${movingCar.x}`);
  assert.equal(isPointOnRoad(movingCar.x, movingCar.y, 10), true, 'Overtaking maneuver must stay safely on the road');
});

test('City blocks densely mix citizen houses, everyday shops, and compact open-interior landmarks with deep night contrast', () => {
  assert.equal(CITY_BLOCKS.length, 12);
  const houses = CITY_BUILDINGS.filter((b) => b.kind === 'house');
  const shops = CITY_BUILDINGS.filter((b) => b.kind === 'store' && !b.openInterior);
  const landmarks = CITY_BUILDINGS.filter((b) => b.openInterior);

  assert.ok(houses.length >= 5, `Expected citizen houses mixed into blocks, got ${houses.length}`);
  assert.ok(shops.length >= 12, `Expected neighborhood shops mixed beside houses, got ${shops.length}`);
  assert.ok(landmarks.length >= 11, `Expected open-interior landmarks preserved, got ${landmarks.length}`);

  for (const b of CITY_BUILDINGS) {
    const insideBlock = CITY_BLOCKS.some(
      (blk) => b.x >= blk.x && b.y >= blk.y && b.x + b.w <= blk.x + blk.w && b.y + b.h <= blk.y + blk.h
    );
    assert.equal(insideBlock, true, `Building ${b.id} must fit cleanly inside its city block`);
  }

  const day = getDayNightState(120);
  const night = getDayNightState(864);
  assert.equal(day.phaseName, 'DIA');
  assert.equal(day.tintAlpha, 0);
  assert.equal(night.phaseName, 'NOITE');
  assert.equal(night.lightsOn, true);
  assert.ok(night.tintAlpha >= 0.78, `Night darkness contrast must be dramatic (>= 0.78), got ${night.tintAlpha}`);
});

test('Non-grid road topology keeps all nodes connected with degree >= 2 and converts removed corridors into walkable parks and plazas', () => {
  assert.ok(REMOVED_ROAD_EDGES.size >= 10, 'Interior waffle-grid corridors should be closed to break uniformity');
  assert.equal(CITY_ROADS.length, 26, 'Expected 26 active undirected road segments (52 directed traffic edges)');

  for (const node of ROAD_NODES) {
    assert.ok(node.neighbors.length >= 2, `Node ${node.index} must stay connected with degree >= 2`);
  }

  // BFS connectivity check across all 20 road nodes
  const visited = new Set<number>([0]);
  const queue = [0];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const next of ROAD_NODES[cur].neighbors) {
      if (!visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  assert.equal(visited.size, ROAD_NODES.length, 'Every intersection/corner node must remain reachable');

  // Removed road midpoints must no longer count as drivable road lanes
  const removedMidpoints: Array<[number, number]> = [
    [1620, 420],  // 2-7 (Praça & Estacionamento)
    [820, 1060],  // 6-11 (Parque Oeste)
    [470, 1400],  // 10-11 (Alameda)
    [2420, 1060], // 8-13 (Estacionamento)
    [2020, 1400], // 12-13 (Calçadão)
  ];
  for (const [mx, my] of removedMidpoints) {
    assert.equal(isPointOnRoad(mx, my, 4), false, `Removed street corridor (${mx},${my}) must not be marked as road`);
    const walkCheck = resolveBuildingCollisions(mx, my, 15, CITY_BUILDINGS);
    assert.equal(walkCheck.collided, false, `Merged park/plaza center (${mx},${my}) must be walkable`);
  }

  assert.equal(CITY_PARK_ZONES.length, 5, 'Expected 5 merged urban parks, promenades, and parking lots');
});

test('Moving traffic maintains safe bumper spacing without rear-ending queued or crossing vehicles and parking zones fit car-sized bays', () => {
  const row1Y = ROAD_NODES[6].y + LANE_OFFSET;
  const leadCar: VehicleEntity = {
    id: 970,
    kind: 'taxi',
    x: 1200,
    y: row1Y,
    angle: 0,
    speed: 0,
    maxSpeed: 275,
    hp: getVehicleMaxHp('taxi'),
    maxHp: getVehicleMaxHp('taxi'),
    driver: 'npc',
    prevNodeIndex: 6,
    targetNodeIndex: 7,
    exploded: false,
    respawnTimer: 0,
    sirenPhase: 0,
  };
  const trailingCar: VehicleEntity = {
    id: 971,
    kind: 'sports',
    x: 1070,
    y: row1Y,
    angle: 0,
    speed: 140,
    maxSpeed: 340,
    hp: getVehicleMaxHp('sports'),
    maxHp: getVehicleMaxHp('sports'),
    driver: 'npc',
    prevNodeIndex: 6,
    targetNodeIndex: 7,
    exploded: false,
    respawnTimer: 0,
    sirenPhase: 0,
  };

  for (let i = 0; i < 60; i++) {
    stepRoadVehicleAI(trailingCar, [leadCar, trailingCar], 2600, 1800, 0, 0.05, () => 0.4, 1.0);
    const col = resolveVehicleToVehicleCollisions([leadCar, trailingCar]);
    assert.equal(col.crashCount, 0, `Trailing car bumped lead car at step ${i}`);
    const centerDist = Math.hypot(leadCar.x - trailingCar.x, leadCar.y - trailingCar.y);
    assert.ok(centerDist >= 66, `Trailing car got too close (${centerDist.toFixed(1)}px) at step ${i}`);
  }

  // Offscreen trailing car also respects safe spacing
  const offLead: VehicleEntity = { ...leadCar, id: 972, x: 1850, y: row1Y };
  const offTrail: VehicleEntity = { ...trailingCar, id: 973, x: 1730, y: row1Y, speed: 120 };
  for (let i = 0; i < 40; i++) {
    stepOffscreenRoadVehicle(offTrail, 0.05, () => 0.4, 1.0, [offLead, offTrail]);
    const dist = Math.hypot(offLead.x - offTrail.x, offLead.y - offTrail.y);
    assert.ok(dist >= 66, `Offscreen trailing car got too close (${dist.toFixed(1)}px) at step ${i}`);
  }

  const parkingLots = CITY_PARK_ZONES.filter((z) => z.kind === 'plaza-parking');
  assert.ok(parkingLots.length >= 2);
  for (const lot of parkingLots) {
    assert.ok(lot.w >= 200 && lot.h >= 300, `Parking lot ${lot.id} must accommodate stalls + wide driving aisle`);
  }
});

test('stripSoftFloorShadow removes exterior-connected neutral cast floor shadows while preserving outlines, colored awnings, and walled interiors', () => {
  const gridDim = 24;
  const scale = 4;
  const w = gridDim * scale;
  const h = gridDim * scale;
  const rgba = new Uint8ClampedArray(w * h * 4);

  const setCell = (gx: number, gy: number, r: number, g: number, b: number) => {
    for (let sy = 0; sy < scale; sy++) {
      for (let sx = 0; sx < scale; sx++) {
        const px = gx * scale + sx;
        const py = gy * scale + sy;
        const i = (py * w + px) * 4;
        rgba[i] = r;
        rgba[i + 1] = g;
        rgba[i + 2] = b;
        rgba[i + 3] = 255;
      }
    }
  };

  for (let gy = 0; gy < gridDim; gy++) {
    for (let gx = 0; gx < gridDim; gx++) {
      // Soft neutral exterior cast shadow sticking out to bottom-right of building
      if (gx >= 6 && gx <= 19 && gy >= 17 && gy <= 20) {
        setCell(gx, gy, 212, 214, 218);
      } else if (gx >= 6 && gx <= 16 && gy >= 6 && gy <= 16) {
        const isOutline = gx === 6 || gx === 16 || gy === 6 || gy === 16;
        const isAwning = gy >= 9 && gy <= 11 && gx > 6 && gx < 16;
        if (isOutline) {
          setCell(gx, gy, 24, 27, 36);
        } else if (isAwning) {
          setCell(gx, gy, 224, 82, 56);
        } else {
          // Bright plaster interior inside dark walls must NOT be stripped
          setCell(gx, gy, 232, 226, 216);
        }
      } else {
        setCell(gx, gy, 255, 255, 255);
      }
    }
  }

  const bgEngine = new BackgroundRuleEngine();
  const res = PaletteQuantizer.quantizeImagePixels(rgba, w, h, gridDim, bgEngine);
  const cleaned = stripSoftFloorShadow(res);

  // Exterior cast shadow cell at (18, 18) must be stripped
  assert.equal(cleaned[18 * gridDim + 18], 1, 'Exterior floor shadow cell should become transparent');
  assert.equal(res.grid[18 * gridDim + 18], 0, 'Exterior floor shadow grid index should be cleared to 0');

  // Building outline, colored awning, and bright interior wall inside walls must stay opaque
  assert.equal(cleaned[6 * gridDim + 10], 0, 'Top dark outline must remain opaque');
  assert.equal(cleaned[10 * gridDim + 10], 0, 'Colored storefront awning must remain opaque');
  assert.equal(cleaned[13 * gridDim + 10], 0, 'Bright plaster wall protected by outline must remain opaque');
});

test('getStoreSpriteTheme maps every closed neighborhood store to a valid realistic storefront theme', () => {
  const validThemes = new Set<StoreSpriteTheme>([
    'bakery',
    'pizzeria',
    'cafe',
    'diner',
    'grocery',
    'pharmacy',
    'barber',
    'laundry',
    'florist',
    'boutique',
    'jewelry',
    'fishmarket',
    'autorepair',
    'convenience',
    'gelateria',
    'bookshop',
  ]);

  const closedStores = CITY_BUILDINGS.filter((b) => b.kind === 'store' && !b.openInterior);
  assert.equal(closedStores.length, 12, `Expected 12 closed neighborhood stores, got ${closedStores.length}`);

  const usedThemes = new Set<StoreSpriteTheme>();
  for (const store of closedStores) {
    const theme = getStoreSpriteTheme(store.id, store.name);
    assert.equal(validThemes.has(theme), true, `Store ${store.id} (${store.name}) mapped to invalid theme: ${theme}`);
    usedThemes.add(theme);
  }
  assert.ok(usedThemes.size >= 11, `Expected at least 11 active store themes represented, got ${usedThemes.size}`);
  for (const requiredTheme of ['bakery', 'pizzeria', 'cafe', 'diner', 'grocery', 'pharmacy', 'barber', 'autorepair', 'florist', 'jewelry', 'fishmarket'] as const) {
    assert.equal(usedThemes.has(requiredTheme), true, `Missing required storefront theme: ${requiredTheme}`);
  }
});

test('Mission 1 keeps gangsters calm unless directly provoked into chase', () => {
  const gangster: PedestrianEntity = {
    id: 980,
    kind: 'gangster',
    x: 240,
    y: 620,
    vx: 0,
    vy: 0,
    radius: 15,
    hp: 42,
    maxHp: 42,
    speed: 92,
    facing: 1,
    strafeSign: 1,
    isHostile: true,
    state: 'wander',
    koTimer: 0,
    patrolBlockIndex: 4,
    patrolCornerIndex: 1,
    patrolDir: 1,
    navNextX: 240,
    navNextY: 620,
    navRepathTimer: 0,
    walkDist: 0,
    windupTimer: 0,
    shootCooldown: 0,
    magAmmo: 8,
    maxMag: 8,
    reloadTimer: 0,
    reloadDuration: 2,
    hitFlash: 0,
    speechText: '',
    speechTimer: 0,
  };

  // Standing 110px away in Mission 1 -> stays wander and never winds up a shot
  const m1Res = stepPedestrianAI(
    gangster,
    {
      playerX: 350,
      playerY: 740,
      wantedLevel: 0,
      missionNumber: 1,
      dangerAlert: false,
      activeShootersCount: 0,
      maxConcurrentShooters: 2,
      dt: 0.1,
    },
    CITY_BUILDINGS,
    () => 0.5
  );
  assert.equal(gangster.state, 'wander');
  assert.equal(gangster.windupTimer, 0);
  assert.equal(m1Res.firedShot, false);

  // In Mission 2 at the same distance -> auto-aggros and enters chase
  stepPedestrianAI(
    gangster,
    {
      playerX: 350,
      playerY: 740,
      wantedLevel: 0,
      missionNumber: 2,
      dangerAlert: false,
      activeShootersCount: 0,
      maxConcurrentShooters: 2,
      dt: 0.1,
    },
    CITY_BUILDINGS,
    () => 0.5
  );
  assert.equal(gangster.state, 'chase');

  // Police must not shoot calm unprovoked gangsters during Mission 1
  const copM1: PedestrianEntity = {
    ...gangster,
    id: 9801,
    kind: 'cop',
    x: 692,
    y: 632,
    facing: 1,
    moveDir: 'right',
    state: 'wander',
  };
  stepPedestrianAI(
    copM1,
    {
      playerX: 330,
      playerY: 514,
      wantedLevel: 0,
      missionNumber: 1,
      dangerAlert: false,
      activeShootersCount: 0,
      maxConcurrentShooters: 2,
      hostileTargets: [{ id: 980, x: 792, y: 632, activeThreat: false }],
      dt: 0.1,
    },
    CITY_BUILDINGS,
    () => 0.9
  );
  assert.equal(copM1.windupTimer, 0);
  assert.equal(copM1.speechText, '');
});

test('Police vision cone sees ahead with LoS, ignores behind back & behind walls, while hearing works 360 degrees', () => {
  // Open street intersection around (820, 720) facing right (angle = 0)
  assert.equal(canPoliceSeeTarget(820, 720, 0, 960, 720, 390, 1.08, CITY_BUILDINGS), true);
  // Target behind the cop's back -> cannot see even up close
  assert.equal(canPoliceSeeTarget(820, 720, 0, 700, 720, 390, 1.08, CITY_BUILDINGS), false);
  // Target behind solid bank wall (bank is x:980..1460, y:264..580)
  assert.equal(canPoliceSeeTarget(920, 400, 0, 1100, 400, 390, 1.08, CITY_BUILDINGS), false);

  // Hearing works 360 degrees unobstructed AND attenuated through walls
  assert.equal(canPoliceHearEvent(820, 720, 620, 720, 420, CITY_BUILDINGS), true);
  assert.equal(canPoliceHearEvent(920, 400, 1080, 400, 420, CITY_BUILDINGS), true);
  assert.equal(canPoliceHearEvent(920, 400, 1280, 400, 420, CITY_BUILDINGS), false);
});

test('Non-psychic police search routes cops and cruisers to lastKnownX/Y and respects vehicle disguise', () => {
  const search = createInitialPoliceSearchState();
  search.active = true;
  search.lastKnownX = 820;
  search.lastKnownY = 720;
  search.spottedByPolice = false;
  search.timeSinceSpotted = 1.0;

  // Foot cop at (790, 732) facing LEFT away from hidden player should move toward LKP, not chase live player
  const cop: PedestrianEntity = {
    id: 981,
    kind: 'cop',
    x: 790,
    y: 732,
    vx: -40,
    vy: 0,
    radius: 15,
    hp: 54,
    maxHp: 54,
    speed: 86,
    facing: -1,
    moveDir: 'left',
    strafeSign: 1,
    isHostile: true,
    state: 'chase',
    koTimer: 0,
    patrolBlockIndex: 0,
    patrolCornerIndex: 2,
    patrolDir: 1,
    navNextX: 664,
    navNextY: 644,
    navRepathTimer: 0,
    walkDist: 0,
    windupTimer: 0,
    shootCooldown: 0,
    magAmmo: 12,
    maxMag: 12,
    reloadTimer: 0,
    reloadDuration: 1.85,
    hitFlash: 0,
    speechText: '',
    speechTimer: 0,
  };

  stepPedestrianAI(
    cop,
    {
      playerX: 1800,
      playerY: 1500,
      wantedLevel: 2,
      policeSearch: search,
      dangerAlert: false,
      activeShootersCount: 0,
      maxConcurrentShooters: 2,
      dt: 0.1,
    },
    CITY_BUILDINGS,
    () => 0.5
  );
  // Cop sweeps LKP (~820, 720), NOT trying to snipe hidden player at (2400, 1800)
  assert.equal(cop.windupTimer, 0);

  // Even when in front of cop, vehicleDisguised prevents instant spotting
  search.vehicleDisguised = true;
  cop.facing = 1;
  cop.moveDir = 'right';
  cop.vx = 40;
  stepPedestrianAI(
    cop,
    {
      playerX: 870,
      playerY: 732,
      wantedLevel: 2,
      policeSearch: search,
      dangerAlert: false,
      activeShootersCount: 0,
      maxConcurrentShooters: 2,
      dt: 0.1,
    },
    CITY_BUILDINGS,
    () => 0.5
  );
  assert.equal(cop.windupTimer, 0, 'Disguised suspect in swapped vehicle should not trigger immediate cop fire');

  // Cop cruiser also routes toward LKP node rather than hidden player node
  const cruiser: VehicleEntity = {
    id: 982,
    kind: 'police',
    x: 820,
    y: 720,
    angle: 0,
    speed: 104,
    maxSpeed: 310,
    hp: getVehicleMaxHp('police'),
    maxHp: getVehicleMaxHp('police'),
    driver: 'cop',
    prevNodeIndex: 5,
    targetNodeIndex: 6,
    exploded: false,
    respawnTimer: 0,
    sirenPhase: 0,
  };
  stepRoadVehicleAI(cruiser, [cruiser], 2600, 1800, 2, 0.05, () => 0.5, 0, {
    x: 820,
    y: 720,
    spotted: false,
  });
  assert.ok(cruiser.speed > 0, 'Searching cruiser keeps patrolling near LKP instead of freezing');
});

test('Citizens follow daily routines based on time of day (work, lunch, leisure, home)', () => {
  const citizen: PedestrianEntity = {
    id: 983,
    kind: 'pedestrian',
    x: 300,
    y: 300,
    vx: 0,
    vy: 0,
    radius: 15,
    hp: 24,
    maxHp: 24,
    speed: 66,
    facing: 1,
    strafeSign: 1,
    isHostile: false,
    state: 'wander',
    koTimer: 0,
    patrolBlockIndex: 0,
    patrolCornerIndex: 0,
    patrolDir: 1,
    navNextX: 300,
    navNextY: 300,
    navRepathTimer: 0,
    walkDist: 0,
    windupTimer: 0,
    shootCooldown: 0,
    magAmmo: 0,
    maxMag: 0,
    reloadTimer: 0,
    reloadDuration: 2,
    hitFlash: 0,
    speechText: '',
    speechTimer: 0,
    homeBuildingId: 'house-0a',
    workplaceId: 'bank',
    jobRole: 'Bancário',
  };

  const work = getDesiredCitizenRoutineTarget(citizen, 10.0, CITY_BUILDINGS);
  const lunch = getDesiredCitizenRoutineTarget(citizen, 12.5, CITY_BUILDINGS);
  const home = getDesiredCitizenRoutineTarget(citizen, 23.0, CITY_BUILDINGS);

  assert.equal(work?.mode, 'working');
  assert.equal(lunch?.mode, 'lunch');
  assert.equal(home?.mode, 'home');
  assert.ok(work && home && (work.x !== home.x || work.y !== home.y), 'Workplace and home routine targets differ');
});

test('getLandmarkExteriorKey maps all 11 openInterior landmarks plus southport', () => {
  const openBuildings = CITY_BUILDINGS.filter((b) => b.openInterior);
  assert.equal(openBuildings.length, 11);
  for (const b of openBuildings) {
    assert.ok(getLandmarkExteriorKey(b.id) !== null, `Missing landmark sprite key for ${b.id}`);
  }
  assert.equal(getLandmarkExteriorKey('southport'), 'southport');
  assert.equal(getLandmarkExteriorKey('house-0a'), null);
});

test('Every house, store, and landmark has walkable yard/steps, an open doorway, and enterable furnished interior', () => {
  for (const b of CITY_BUILDINGS) {
    const door = getPrimaryDoorwayForBuilding(b.id);
    assert.ok(door !== null, `Building ${b.id} (${b.name}) must have an open doorway`);
    const wall = getBuildingWallRect(b);
    assert.ok(wall.w >= 54 && wall.h >= 56, `Building ${b.id} wall footprint must fit player smoothly`);
    const furniture = getBuildingFurniture(b);
    assert.ok(furniture.length >= 2, `Building ${b.id} should have furnished interior props`);
  }

  // Front yard / stairs outside house-0b (south door) are walkable (NOT blocked by full lot square!)
  const house0b = CITY_BUILDINGS.find((b) => b.id === 'house-0b')!;
  const houseDoor = getPrimaryDoorwayForBuilding('house-0b')!;
  const houseWall = getBuildingWallRect(house0b);
  assert.ok(houseWall.y + houseWall.h < house0b.y + house0b.h - 10, 'House must have walkable front yard & steps');

  const onFrontSteps = resolveBuildingCollisions(houseDoor.cx, houseDoor.y + houseDoor.h + 15, 10, CITY_BUILDINGS);
  assert.equal(onFrontSteps.collided, false, 'Player can walk onto house front yard & porch steps');

  // Walking straight through house-0b open doorway reaches its interior cleanly
  const walkingThroughDoor = resolveBuildingCollisions(houseDoor.cx, houseDoor.cy, 15, CITY_BUILDINGS);
  assert.equal(walkingThroughDoor.collided, false, 'Doorway threshold must admit player radius=15 cleanly');
  const insideHouse = getBuildingContainingPoint(houseDoor.cx, houseDoor.y - 12, CITY_BUILDINGS, 6);
  assert.equal(insideHouse?.id, 'house-0b', 'Walking inside house door opens house-0b interior');

  // Neighborhood store shop-0e (Padaria Sol) is also enterable through its doorway
  const shopDoor = getPrimaryDoorwayForBuilding('shop-0e')!;
  const walkingIntoShop = resolveBuildingCollisions(shopDoor.cx, shopDoor.cy, 15, CITY_BUILDINGS);
  assert.equal(walkingIntoShop.collided, false, 'Shop doorway must admit player cleanly');
  const insideShop = getBuildingContainingPoint(shopDoor.cx, shopDoor.y - 12, CITY_BUILDINGS, 6);
  assert.equal(insideShop?.id, 'shop-0e', 'Walking inside Padaria Sol door opens shop interior');
});

test('resolveCityPropCollisions enforces solid street props for player and smashes hydrants/crates by car', () => {
  const props = createInitialCityProps();
  const tree = props.find((p) => p.kind === 'palm')!;
  const hydrant = props.find((p) => p.kind === 'hydrant')!;

  const footHit = resolveCityPropCollisions(tree.x + 4, tree.y, 15, props, false, 0);
  assert.equal(footHit.collided, true, 'Player collides physically with solid tree trunk');
  assert.ok(Math.hypot(footHit.x - tree.x, footHit.y - tree.y) >= 23);

  const carSmash = resolveCityPropCollisions(hydrant.x, hydrant.y, 18, props, true, 120);
  assert.equal(carSmash.brokenProps.length, 1);
  assert.equal(hydrant.broken, true, 'Fast car smashes fire hydrant physically');
});

test('Banco Central and Delegacia open during business hours and physically lock their doors at night', () => {
  const bank = CITY_BUILDINGS.find((b) => b.id === 'bank')!;
  const precinct = CITY_BUILDINGS.find((b) => b.id === 'precinct')!;
  const safehouse = CITY_BUILDINGS.find((b) => b.id === 'safehouse')!;
  const bankDoor = getPrimaryDoorwayForBuilding('bank')!;
  const precinctDoor = getPrimaryDoorwayForBuilding('precinct')!;

  // Daytime 09:00 -> open
  assert.equal(isBuildingOpenAtHour(bank, 9), true, 'Banco Central must be open at 09:00');
  assert.equal(isBuildingOpenAtHour(precinct, 9), true, 'Delegacia must be open at 09:00');
  const closedDay = getClosedBuildingIds(CITY_BUILDINGS, 9);
  assert.equal(closedDay.has('bank'), false);
  assert.equal(closedDay.has('precinct'), false);

  const walkBankDay = resolveBuildingCollisions(bankDoor.cx, bankDoor.cy, 15, CITY_BUILDINGS, undefined, undefined, closedDay);
  assert.equal(walkBankDay.collided, false, 'Open Banco Central doorway admits player during the day');
  const walkPrecinctDay = resolveBuildingCollisions(precinctDoor.cx, precinctDoor.cy, 15, CITY_BUILDINGS, undefined, undefined, closedDay);
  assert.equal(walkPrecinctDay.collided, false, 'Open Delegacia doorway admits player during the day');

  // Late night 22:30 -> Banco Central and Delegacia lock their doors while Safehouse stays open 24h
  assert.equal(isBuildingOpenAtHour(bank, 22.5), false, 'Banco Central must close at 22:30');
  assert.equal(isBuildingOpenAtHour(precinct, 22.5), false, 'Delegacia must close at 22:30');
  assert.equal(isBuildingOpenAtHour(safehouse, 22.5), true, 'Esconderijo remains open 24h');
  const closedNight = getClosedBuildingIds(CITY_BUILDINGS, 22.5);
  assert.equal(closedNight.has('bank'), true);
  assert.equal(closedNight.has('precinct'), true);

  const walkBankNight = resolveBuildingCollisions(bankDoor.cx, bankDoor.cy, 15, CITY_BUILDINGS, undefined, undefined, closedNight);
  assert.equal(walkBankNight.collided, true, 'Closed Banco Central door must physically block entry at night');
  assert.equal(walkBankNight.hitClosedBuildingId, 'bank');

  const walkPrecinctNight = resolveBuildingCollisions(precinctDoor.cx, precinctDoor.cy, 15, CITY_BUILDINGS, undefined, undefined, closedNight);
  assert.equal(walkPrecinctNight.collided, true, 'Closed Delegacia door must physically block entry at night');
  assert.equal(walkPrecinctNight.hitClosedBuildingId, 'precinct');

  // Never trap player inside if night falls while indoors
  const closedWhileInside = getClosedBuildingIds(CITY_BUILDINGS, 22.5, 'bank');
  assert.equal(closedWhileInside.has('bank'), false);
});

test('synthesizeClosedBankDoorRgba and synthesizeClosedPrecinctDoorRgba seal doorways using matching pixel-art styles', () => {
  // Synthetic 112x96 bank-like facade: ivory marble columns, mahogany jambs, golden doorway interior
  const bw = 112;
  const bh = 96;
  const bankBuf = new Uint8ClampedArray(bw * bh * 4);
  for (let y = 8; y < 86; y++) {
    for (let x = 6; x < 106; x++) {
      const i = (y * bw + x) * 4;
      bankBuf[i] = 224;
      bankBuf[i + 1] = 216;
      bankBuf[i + 2] = 198;
      bankBuf[i + 3] = 255;
    }
  }
  // Mahogany open door jambs flanking x=49..62, y=71..84
  for (let y = 71; y <= 84; y++) {
    for (const x of [48, 49, 63, 64]) {
      const i = (y * bw + x) * 4;
      bankBuf[i] = 92;
      bankBuf[i + 1] = 44;
      bankBuf[i + 2] = 22;
      bankBuf[i + 3] = 255;
    }
    for (let x = 50; x <= 62; x++) {
      const i = (y * bw + x) * 4;
      bankBuf[i] = 245;
      bankBuf[i + 1] = 178;
      bankBuf[i + 2] = 74;
      bankBuf[i + 3] = 255;
    }
  }

  const closedBank = synthesizeClosedBankDoorRgba(bankBuf, bw, bh);
  assert.ok(closedBank.doorBox.w >= 11 && closedBank.doorBox.h >= 12, 'Bank doorway cavity must be detected');
  // Exterior marble wall away from doorway remains byte-identical
  assert.equal(closedBank.data[(20 * bw + 20) * 4], 224);
  // Center doorway warm floor glow is replaced by closed mahogany door seam + wood panels
  const seamX = closedBank.doorBox.x + Math.floor(closedBank.doorBox.w * 0.5);
  const midY = closedBank.doorBox.y + Math.floor(closedBank.doorBox.h * 0.5);
  assert.ok(closedBank.data[(midY * bw + seamX) * 4] < 60, 'Closed bank door must have crisp dark center seam');
  // Left leaf interior is warm dark mahogany, NOT steel blue/grey jail bars
  const leafX = closedBank.doorBox.x + 2;
  const lr = closedBank.data[(midY * bw + leafX) * 4];
  const lg = closedBank.data[(midY * bw + leafX) * 4 + 1];
  const lb = closedBank.data[(midY * bw + leafX) * 4 + 2];
  assert.ok(lr > lg && lg >= lb, 'Closed bank door leaf must retain warm mahogany wood hue');

  // Synthetic 112x96 precinct-like facade with protruding open door tips at y=86..93
  const pw = 112;
  const ph = 96;
  const precBuf = new Uint8ClampedArray(pw * ph * 4);
  for (let y = 10; y <= 85; y++) {
    for (let x = 10; x <= 101; x++) {
      const i = (y * pw + x) * 4;
      precBuf[i] = 138;
      precBuf[i + 1] = 74;
      precBuf[i + 2] = 56;
      precBuf[i + 3] = 255;
    }
  }
  for (let y = 86; y <= 93; y++) {
    for (const x of [48, 49, 62, 63]) {
      const i = (y * pw + x) * 4;
      precBuf[i] = 150;
      precBuf[i + 1] = 165;
      precBuf[i + 2] = 185;
      precBuf[i + 3] = 255;
    }
  }
  const closedPrec = synthesizeClosedPrecinctDoorRgba(precBuf, pw, ph);
  assert.equal(closedPrec.data[(91 * pw + 48) * 4 + 3], 0, 'Protruding open door tips must be cleared when closed');
  const pMidY = closedPrec.doorBox.y + Math.floor(closedPrec.doorBox.h * 0.4);
  const pLeafX = closedPrec.doorBox.x + 2;
  assert.ok(closedPrec.data[(pMidY * pw + pLeafX) * 4 + 3] > 200, 'Closed precinct door cavity must be opaque');
});

test('2.5D depth sorting prevents head clipping in front of bank, houses, courtyards, and east/west doors while keeping north roofs occluding behind', () => {
  const bank = CITY_BUILDINGS.find((b) => b.id === 'bank')!;
  const club = CITY_BUILDINGS.find((b) => b.id === 'club')!;
  const house0a = CITY_BUILDINGS.find((b) => b.id === 'house-0a')!;
  const house0b = CITY_BUILDINGS.find((b) => b.id === 'house-0b')!;
  const house4b = CITY_BUILDINGS.find((b) => b.id === 'house-4b')!;
  const shop0e = CITY_BUILDINGS.find((b) => b.id === 'shop-0e')!;

  // Standing south of Banco Central facade -> character sortY MUST exceed building sortY
  const bankWall = getBuildingWallRect(bank);
  assert.ok(
    getCharacterDepthSortY(bankWall.y + bankWall.h + 15) > getBuildingDepthSortY(bank),
    'Character walking in front of Banco Central must draw on top of bank facade'
  );
  // Standing directly behind Banco Central north wall -> building draws over feet
  assert.ok(
    getCharacterDepthSortY(bankWall.y - 15) < getBuildingDepthSortY(bank),
    'Character walking north behind Banco Central must tuck behind its roof'
  );

  // Approaching Club Vice east door -> character draws on top of side wall
  const clubDoorEast = getPrimaryDoorwayForBuilding('club')!;
  assert.ok(
    getCharacterDepthSortY(clubDoorEast.cy) > getBuildingDepthSortY(club),
    'Character approaching Clube Vice east doorway must not be clipped by east wall'
  );

  // Standing in front porches/courtyards of irregular houses & stores -> character draws on top
  for (const b of [house0a, house0b, house4b, shop0e]) {
    const door = getPrimaryDoorwayForBuilding(b.id)!;
    assert.ok(
      getCharacterDepthSortY(door.y + door.h + 12) > getBuildingDepthSortY(b),
      `Character on front porch/door of ${b.id} must draw in front of house sprite`
    );
    const wall = getBuildingWallRect(b);
    assert.ok(
      getCharacterDepthSortY(wall.y - 15) < getBuildingDepthSortY(b),
      `Character behind north roof of ${b.id} must tuck behind roof`
    );
  }
});

test('1:1 exterior-to-interior parity matches windows, room shapes, wall materials, and multi-story blueprints', () => {
  const precinct = CITY_BUILDINGS.find((b) => b.id === 'precinct')!;
  const bank = CITY_BUILDINGS.find((b) => b.id === 'bank')!;
  const florist = CITY_BUILDINGS.find((b) => b.id === 'shop-5c')!;
  const cafe = CITY_BUILDINGS.find((b) => b.id === 'shop-1a')!;
  const villa = CITY_BUILDINGS.find((b) => b.id === 'house-0a')!;
  const sobrado = CITY_BUILDINGS.find((b) => b.id === 'house-4b')!;
  const coastal = CITY_BUILDINGS.find((b) => b.id === 'house-10a')!;
  const courtyard = CITY_BUILDINGS.find((b) => b.id === 'house-0b')!;

  // Precinct has solid windowless front wall on Floor 1 matching exterior brick facade
  assert.equal(getBuildingWindows(precinct, 1).length, 0);
  assert.equal(getBuildingWallMaterial(precinct), 'brick');
  assert.equal(getBuildingWallMaterial(bank), 'marble');
  assert.equal(getBuildingWindowStyle(florist), 'wood');
  assert.equal(getBuildingWindowStyle(cafe), 'store');

  // Bank has 4 south tall arched windows on Floor 1 and 4 on Floor 2
  assert.equal(getBuildingWindows(bank, 1).length, 4);
  assert.equal(getBuildingWindows(bank, 2).length, 4);

  // Florist matches exterior greenhouse east glass + 2 south display windows
  const floristWins = getBuildingWindows(florist, 1);
  assert.ok(floristWins.some((w) => w.side === 'east'), 'Florist greenhouse glass wall must appear on east interior wall');
  assert.equal(floristWins.filter((w) => w.side === 'south').length, 2);

  // House archetypes correspond 1:1 with room layouts & furniture
  assert.equal(getHouseArchetype(villa), 'l_villa');
  assert.equal(getHouseArchetype(sobrado), 'sobrado_2floor');
  assert.equal(getHouseArchetype(coastal), 'coastal_deck');
  assert.equal(getHouseArchetype(courtyard), 'u_courtyard');
  assert.ok(getBuildingBlueprint(villa, 1).roomRects.length >= 2, 'L-villa must split into multi-wing room rects');
  assert.ok(getBuildingBlueprint(courtyard, 1).roomRects.length >= 3, 'U-courtyard must keep recessed entry layout');
});

test('Multi-story buildings provide Floor 1 -> Floor 2 stairs, living furniture, and solid Floor 2 perimeters', () => {
  const twoStoryIds = ['safehouse', 'house-4b', 'house-8b', 'shop-6e', 'bank', 'precinct'];
  for (const id of twoStoryIds) {
    const b = CITY_BUILDINGS.find((item) => item.id === id)!;
    assert.equal(buildingHasSecondFloor(b), true, `Expected ${id} to have a 2nd floor`);

    const stairs1 = getBuildingStairs(b, 1);
    const stairs2 = getBuildingStairs(b, 2);
    assert.ok(stairs1 !== null, `${id} Floor 1 must expose an upward staircase`);
    assert.ok(stairs2 !== null, `${id} Floor 2 must expose a downward staircase`);
    assert.equal(stairs1.direction, 'up');
    assert.equal(stairs2.direction, 'down');

    // Second floor must have living/office furniture and solid outer wall obstacles
    const furn2 = getBuildingFurniture(b, 2);
    assert.ok(furn2.length >= 2, `${id} Floor 2 must have dedicated furniture`);
    const obs2 = extractSecondFloorObstacles(b);
    assert.ok(obs2.length >= 4, `${id} Floor 2 must clamp player inside perimeter walls`);

    const bp2 = getBuildingBlueprint(b, 2);
    assert.ok(obs2.length > bp2.wallRects.length, `${id} extractSecondFloorObstacles must include solid Floor 2 furniture`);
    const northWall = bp2.wallRects.find((w) => w.h <= 14 && w.y === bp2.roomRects[0]?.y) ?? bp2.wallRects[0];
    const resolved = resolveObstacleRectsCollisions(northWall.x + northWall.w * 0.5, northWall.y + northWall.h + 4, 12, bp2.wallRects);
    assert.ok(resolved.y >= northWall.y + northWall.h + 11, `${id} Floor 2 perimeter collision must push player back inside`);
  }

  // Single-story houses stay 1-floor only
  const villa = CITY_BUILDINGS.find((b) => b.id === 'house-0a')!;
  assert.equal(buildingHasSecondFloor(villa), false);
  assert.equal(getBuildingStairs(villa, 1), null);
});

test('Zoomed centered camera locks onto Rico at CAM_ZOOM 1.48 and roundtrips screenToWorldCoords', () => {
  assert.ok(CAM_ZOOM >= 1.45, `Expected close-up camera zoom >= 1.45, got ${CAM_ZOOM}`);
  const cam = computeCenteredCamera(900, 700, 1440, 900, CAM_ZOOM, 2600, 2600);
  const centerWorld = screenToWorldCoords(720, 450, cam.camX, cam.camY, CAM_ZOOM);
  assert.ok(Math.abs(centerWorld.x - 900) < 0.01, `Screen center X must project to Rico X=900, got ${centerWorld.x}`);
  assert.ok(Math.abs(centerWorld.y - 700) < 0.01, `Screen center Y must project to Rico Y=700, got ${centerWorld.y}`);
});

test('synthesizeClosedDoorRgba seals wood, glass, and metal doorways cleanly inside sprite bounds', () => {
  const w = 96;
  const h = 96;
  const src = new Uint8ClampedArray(w * h * 4);
  for (let y = 12; y <= 90; y++) {
    for (let x = 10; x <= 85; x++) {
      const i = (y * w + x) * 4;
      src[i] = 220;
      src[i + 1] = 212;
      src[i + 2] = 198;
      src[i + 3] = 255;
    }
  }
  const opts = {
    xCenterPct: 0.5,
    wPct: 0.16,
    yTopPct: 0.7,
    yBotPct: 0.94,
    style: 'wood' as const,
  };
  const woodClosed = synthesizeClosedDoorRgba(src, w, h, opts);
  const midX = woodClosed.doorBox.x + 4;
  const midY = woodClosed.doorBox.y + Math.floor(woodClosed.doorBox.h * 0.4);
  const midIdx = (midY * w + midX) * 4;
  assert.ok(woodClosed.data[midIdx] > woodClosed.data[midIdx + 2] + 30, 'Wood closed door must render warm timber leaves');
  // Exterior wall pixel untouched
  assert.equal(woodClosed.data[(20 * w + 20) * 4], 220);

  const glassClosed = synthesizeClosedDoorRgba(src, w, h, { ...opts, style: 'glass' });
  assert.ok(glassClosed.data[midIdx + 2] > glassClosed.data[midIdx], 'Glass closed door must render cool cyan/slate storefront glazing');
});

test('Wide realistic avenues give two 96px directional lanes with generous passing clearance', () => {
  assert.ok(ROAD_WIDTH >= 184, `Expected realistic wide avenues >= 184px, got ${ROAD_WIDTH}`);
  assert.ok(LANE_OFFSET >= 46, `Expected directional lane offset >= 46px, got ${LANE_OFFSET}`);
  assert.equal(ROAD_WIDTH, LANE_OFFSET * 4, 'Road width should equal 4x lane offset for symmetric dual lanes');
  // One-way lane width is ROAD_WIDTH / 2 = 96px, easily holding a ~52px-wide vehicle with 44px spare clearance
  assert.ok(ROAD_WIDTH * 0.5 >= 92, 'Each directional lane must give vehicles realistic lateral clearance');
});

test('All 30 buildings (1F and 2F) have unobstructed doorway/stair/pad walkability with zero oversized-furniture trapping', () => {
  const playerRadius = 15;
  const step = 8;

  for (const b of CITY_BUILDINGS) {
    const door = getPrimaryDoorwayForBuilding(b.id)!;
    assert.ok(door, `${b.id} must have a primary doorway`);

    // 1F BFS flood-fill from directly outside primary doorway across building bounding box
    const wall = getBuildingWallRect(b);
    const minX = Math.floor((wall.x - 16) / step) * step;
    const maxX = Math.ceil((wall.x + wall.w + 16) / step) * step;
    const minY = Math.floor((wall.y - 16) / step) * step;
    const maxY = Math.ceil((wall.y + wall.h + 16) / step) * step;

    const startX =
      door.side === 'south'
        ? Math.round(door.cx / step) * step
        : door.side === 'north'
          ? Math.round(door.cx / step) * step
          : door.side === 'east'
            ? Math.round((wall.x + wall.w + 16) / step) * step
            : Math.round((wall.x - 16) / step) * step;
    const startY =
      door.side === 'south'
        ? Math.round((wall.y + wall.h + 16) / step) * step
        : door.side === 'north'
          ? Math.round((wall.y - 16) / step) * step
          : Math.round(door.cy / step) * step;

    const key = (x: number, y: number) => `${x},${y}`;
    const visited = new Set<string>([key(startX, startY)]);
    const queue: Array<[number, number]> = [[startX, startY]];
    let insideCount = 0;

    while (queue.length > 0) {
      const [cx, cy] = queue.shift()!;
      if (getBuildingContainingPoint(cx, cy, [b], 4)) insideCount++;
      for (const [dx, dy] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < minX || nx > maxX || ny < minY || ny > maxY) continue;
        const k = key(nx, ny);
        if (visited.has(k)) continue;
        const col = resolveBuildingCollisions(nx, ny, playerRadius, [b], CITY_W, CITY_H);
        if (!col.collided) {
          visited.add(k);
          queue.push([nx, ny]);
        }
      }
    }

    assert.ok(insideCount >= 6, `Floor 1 interior of ${b.id} (${b.name}) must be deeply walkable from doorway (cells=${insideCount})`);

    if (b.pad) {
      const px = Math.round(b.pad.x / step) * step;
      const py = Math.round(b.pad.y / step) * step;
      const padReached = visited.has(key(px, py)) ||
        Array.from(visited).some((k) => {
          const [vx, vy] = k.split(',').map(Number);
          return Math.hypot(vx - b.pad!.x, vy - b.pad!.y) <= 18;
        });
      assert.equal(padReached, true, `Mission/interaction pad inside ${b.id} must be reachable from doorway`);
    }

    if (buildingHasSecondFloor(b)) {
      const s1 = getBuildingStairs(b, 1)!;
      const stCx = s1.x + s1.w * 0.5;
      const stCy = s1.y + s1.h * 0.5;
      const stairsReached = Array.from(visited).some((k) => {
        const [vx, vy] = k.split(',').map(Number);
        return Math.hypot(vx - stCx, vy - stCy) <= 18;
      });
      assert.equal(stairsReached, true, `Floor 1 stairs in ${b.id} must be reachable from doorway`);

      // Check Floor 2 BFS from downward stairs
      const f2Obs = extractSecondFloorObstacles(b);
      const s2 = getBuildingStairs(b, 2)!;
      const f2StartX = Math.round((s2.x + s2.w * 0.5) / step) * step;
      const f2StartY = Math.round((s2.y + s2.h * 0.5) / step) * step;
      const v2 = new Set<string>([key(f2StartX, f2StartY)]);
      const q2: Array<[number, number]> = [[f2StartX, f2StartY]];
      while (q2.length > 0) {
        const [cx, cy] = q2.shift()!;
        for (const [dx, dy] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < wall.x || nx > wall.x + wall.w || ny < wall.y || ny > wall.y + wall.h) continue;
          const k = key(nx, ny);
          if (v2.has(k)) continue;
          const res = resolveObstacleRectsCollisions(nx, ny, playerRadius, f2Obs, CITY_W, CITY_H);
          if (!res.collided) {
            v2.add(k);
            q2.push([nx, ny]);
          }
        }
      }
      assert.ok(v2.size >= 8, `Floor 2 of ${b.id} must offer ample walkable movement around furniture (cells=${v2.size})`);
    }
  }
});

test('Vehicles physically drive straight through open garage doors (Pay n Spray, Garagem Leste, Concessionaria, Oficina) and trigger immediate cutaway', () => {
  const sprayDoor = getPrimaryDoorwayForBuilding('paintspray')!;
  const eastDoor = getPrimaryDoorwayForBuilding('eastgarage')!;
  const carshopDoors = CITY_BUILDINGS.find((b) => b.id === 'carshop')!.doors!;
  const carshopBayX = 1176 + 304 * 0.5 + carshopDoors[1].centerOffset;
  const shop7cDoor = getPrimaryDoorwayForBuilding('shop-7c')!;

  const driveTests: Array<{
    id: string;
    startX: number;
    startY: number;
    angle: number;
  }> = [
    // Pay'n'Spray east bay -> driving WEST from road into bay
    { id: 'paintspray', startX: sprayDoor.x + 68, startY: sprayDoor.cy, angle: Math.PI },
    // Garagem Leste west bay -> driving EAST into bay
    { id: 'eastgarage', startX: eastDoor.x - 68, startY: eastDoor.cy, angle: 0 },
    // Concessionária right bay -> driving NORTH from H-avenue 2 into bay
    { id: 'carshop', startX: carshopBayX, startY: 1320, angle: -Math.PI / 2 },
    // Oficina south bay -> driving NORTH from H-avenue 2 into bay
    { id: 'shop-7c', startX: shop7cDoor.cx, startY: 1320, angle: -Math.PI / 2 },
  ];

  for (const dtSpec of driveTests) {
    const car: VehicleEntity = {
      id: 990,
      kind: 'sports',
      x: dtSpec.startX,
      y: dtSpec.startY,
      angle: dtSpec.angle,
      speed: 140,
      maxSpeed: 340,
      hp: getVehicleMaxHp('sports'),
      maxHp: getVehicleMaxHp('sports'),
      driver: 'player',
      prevNodeIndex: 0,
      targetNodeIndex: 1,
      exploded: false,
      respawnTimer: 0,
      sirenPhase: 0,
    };

    let enteredInterior = false;
    for (let i = 0; i < 42; i++) {
      stepVehiclePhysics(car, 1, 0, false, 0.04, CITY_BUILDINGS);
      const bld = getBuildingContainingPoint(car.x, car.y, CITY_BUILDINGS, 0);
      if (bld?.id === dtSpec.id) {
        enteredInterior = true;
        break;
      }
    }
    assert.equal(enteredInterior, true, `Vehicle must drive smoothly through open garage doorway into ${dtSpec.id}`);
  }
});

test('Driven vehicles decisively outrun chasing police officers on foot', () => {
  const row1Y = ROAD_NODES[5].y + LANE_OFFSET;
  const copPed: PedestrianEntity = {
    id: 991,
    kind: 'cop',
    x: 340,
    y: row1Y,
    vx: 0,
    vy: 0,
    radius: 15,
    hp: 54,
    maxHp: 54,
    speed: 86,
    facing: 1,
    strafeSign: 1,
    isHostile: true,
    state: 'chase',
    koTimer: 0,
    patrolBlockIndex: 0,
    patrolCornerIndex: 0,
    patrolDir: 1,
    navNextX: 540,
    navNextY: row1Y,
    navRepathTimer: 0,
    walkDist: 0,
    windupTimer: 0,
    shootCooldown: 5,
    magAmmo: 12,
    maxMag: 12,
    reloadTimer: 0,
    reloadDuration: 1.85,
    hitFlash: 0,
    speechText: '',
    speechTimer: 0,
  };
  const cargoCar: VehicleEntity = {
    id: 992,
    kind: 'cargo',
    x: 400,
    y: row1Y,
    angle: 0,
    speed: 180,
    maxSpeed: 245,
    hp: getVehicleMaxHp('cargo'),
    maxHp: getVehicleMaxHp('cargo'),
    driver: 'player',
    prevNodeIndex: 5,
    targetNodeIndex: 6,
    exploded: false,
    respawnTimer: 0,
    sirenPhase: 0,
  };

  const initialGap = cargoCar.x - copPed.x;
  for (let i = 0; i < 40; i++) {
    stepVehiclePhysics(cargoCar, 1, 0, false, 0.05, CITY_BUILDINGS);
    stepPedestrianAI(
      copPed,
      {
        playerX: cargoCar.x,
        playerY: cargoCar.y,
        wantedLevel: 5,
        dangerAlert: true,
        activeShootersCount: 0,
        maxConcurrentShooters: 3,
        dt: 0.05,
      },
      CITY_BUILDINGS
    );
  }
  const finalGap = cargoCar.x - copPed.x;
  assert.ok(finalGap > initialGap + 180, `Even heaviest vehicle must outrun 5-star cop on foot (gap grew from ${initialGap} to ${finalGap.toFixed(1)})`);
});

test('Day/Afternoon/Night cycle spans full 24 real minutes (1440s) with all 4 phases', () => {
  assert.equal(DAY_NIGHT_CYCLE_SEC, 1440, 'Full 24h in-game cycle must last 24 real minutes (1440s)');
  assert.equal(getDayNightState(0).phaseName, 'DIA');
  assert.equal(getDayNightState(450).phaseName, 'ENTARDECER');
  assert.equal(getDayNightState(864).phaseName, 'NOITE');
  assert.equal(getDayNightState(1200).phaseName, 'AMANHECER');
});

test('Real-world store/house & furniture scale expands interiors >1.85x while remaining walkable', () => {
  const compactBuildings = CITY_BUILDINGS.filter((b) => !b.openInterior);
  assert.ok(compactBuildings.length >= 17);
  for (const b of compactBuildings) {
    assert.ok(b.w >= 196 && b.h >= 176, `Compact interior ${b.id} (${b.w}x${b.h}) must be spacious real-world scale`);
    const furn = getBuildingFurniture(b, 1);
    const maxItem = Math.max(...furn.map((f) => f.w * f.h));
    assert.ok(maxItem >= 1400, `Furniture inside ${b.id} should match human scale cleanly (max area=${maxItem})`);
  }
});

test('Multi-vehicle traffic clears busy intersections & stalled AI blockers without gridlock', () => {
  const yLane = ROAD_NODES[6].y + LANE_OFFSET;
  const blocker: VehicleEntity = {
    id: 1201,
    kind: 'van',
    x: 1120,
    y: yLane,
    angle: 0,
    speed: 0,
    maxSpeed: 260,
    hp: getVehicleMaxHp('van'),
    maxHp: getVehicleMaxHp('van'),
    driver: 'npc',
    prevNodeIndex: 6,
    targetNodeIndex: 7,
    exploded: false,
    respawnTimer: 0,
    sirenPhase: 0,
  };
  const followerA: VehicleEntity = {
    id: 1202,
    kind: 'taxi',
    x: 1030,
    y: yLane,
    angle: 0,
    speed: 90,
    maxSpeed: 275,
    hp: getVehicleMaxHp('taxi'),
    maxHp: getVehicleMaxHp('taxi'),
    driver: 'npc',
    prevNodeIndex: 6,
    targetNodeIndex: 7,
    exploded: false,
    respawnTimer: 0,
    sirenPhase: 0,
  };
  const followerB: VehicleEntity = {
    ...followerA,
    id: 1203,
    x: 940,
  };

  for (let i = 0; i < 160; i++) {
    const fleet = [blocker, followerA, followerB];
    stepRoadVehicleAI(followerA, fleet, 2800, 2000, 0, 0.05, () => 0.4, 1.0);
    stepRoadVehicleAI(followerB, fleet, 2800, 2000, 0, 0.05, () => 0.4, 1.0);
  }
  assert.ok(followerA.x > 1130, `Trailing AI taxi must overtake stalled AI van cleanly (x=${followerA.x})`);
  assert.ok(followerB.x > 1060, `Second AI vehicle must also clear the jam (x=${followerB.x})`);
});

test('Realistic vehicle durability requires sustained heavy gunfire to destroy any vehicle', () => {
  const taxiHp = getVehicleMaxHp('taxi');
  const swatHp = getVehicleMaxHp('swat');
  assert.ok(taxiHp >= 450, `Taxi maxHp should be realistic (>=450), got ${taxiHp}`);
  assert.ok(swatHp >= 900, `SWAT maxHp should be armored (>=900), got ${swatHp}`);

  const pistolHitOnCar = computeBulletDamageToVehicle(22, 'taxi', false);
  const pistolHitOnPlayerCar = computeBulletDamageToVehicle(22, 'taxi', true);
  assert.ok(taxiHp / pistolHitOnCar >= 40, 'Standard car must survive >= 40 pistol rounds before exploding');
  assert.ok(pistolHitOnPlayerCar <= pistolHitOnCar, 'Player vehicle sheet-metal factor keeps pursuits survivable');
});

test('Police respawn ONLY at Delegacia after 60-120s cooldown', () => {
  const queue: PoliceRespawnTicket[] = [];
  enqueuePoliceRespawn(queue, { id: 1, kind: 'foot', roleTag: 'guard', archetypeIndex: 0 }, () => 0);
  enqueuePoliceRespawn(queue, { id: 2, kind: 'cruiser', roleTag: 'swat', archetypeIndex: 2 }, () => 1);

  assert.equal(queue[0].remainingSec, POLICE_RESPAWN_MIN_SEC);
  assert.equal(queue[1].remainingSec, POLICE_RESPAWN_MAX_SEC);

  // At 59s elapsed, ZERO police respawn
  assert.equal(popReadyPoliceRespawns(queue, 59).length, 0);
  assert.equal(queue.length, 2);

  // At +2s (61s), first ticket pops while 120s ticket waits
  const firstBatch = popReadyPoliceRespawns(queue, 2);
  assert.equal(firstBatch.length, 1);
  assert.equal(firstBatch[0].id, 1);
  assert.equal(queue.length, 1);

  // At +60s (121s), second ticket pops
  const secondBatch = popReadyPoliceRespawns(queue, 60);
  assert.equal(secondBatch.length, 1);
  assert.equal(secondBatch[0].id, 2);

  // Delegacia spawn point sits directly outside the Delegacia building, never near random player spots
  const precinct = CITY_BUILDINGS.find((b) => b.id === 'precinct')!;
  const spawnPt = getPrecinctSpawnPoint(CITY_BUILDINGS);
  assert.ok(
    spawnPt.x >= precinct.x &&
      spawnPt.x <= precinct.x + precinct.w &&
      spawnPt.y >= precinct.y + precinct.h &&
      spawnPt.y <= precinct.y + precinct.h + 45,
    `Precinct spawn (${spawnPt.x}, ${spawnPt.y}) must originate at Delegacia entrance`
  );
  const precinctRoads = getPrecinctRoadNodes();
  assert.ok(precinctRoads.length >= 4, 'Delegacia road nodes must provide adjacent cruiser dispatch lanes');
});



