import gtaSleekLeadsSheetUrl from './assets/images/gta_sleek_leads_sheet_1795839191770.jpg';
import gtaVehiclesSheetUrl from './assets/images/gta_vehicles_sheet_1795835136180.jpg';
import gtaAsphaltTileUrl from './assets/images/gta_city_asphalt_tile_1795835187819.jpg';
import gtaBuildingRoofUrl from './assets/images/gta_building_roof_1795835188402.jpg';
import gtaFxPickupsSheetUrl from './assets/images/gta_fx_pickups_sheet_1795835188284.jpg';
import gtaPropsSheetUrl from './assets/images/gta_props_sheet_1795835875688.jpg';
import gtaItemsFxSheetUrl from './assets/images/gta_items_fx_sheet_1795835875570.jpg';
import gtaBulletsFxSheetUrl from './assets/images/gta_bullets_fx_sheet_1795837685106.jpg';
import gtaInteriorFloorsSheetUrl from './assets/images/gta_interior_floors_sheet_1795837686108.jpg';
import gtaInteriorFurnitureSheetUrl from './assets/images/gta_interior_furniture_sheet_1795837685971.jpg';
import gtaInteriorPropsSheetUrl from './assets/images/gta_interior_props_sheet_1795837686591.jpg';
import gtaRoadSidewalkTilesSheetUrl from './assets/images/gta_road_sidewalk_tiles_sheet_1795838520317.jpg';
import gtaMoreVehiclesSheetUrl from './assets/images/gta_more_vehicles_sheet_1795838521571.jpg';
import gtaDiverseCiviliansSheetUrl from './assets/images/gta_diverse_civilians_sheet_1795838522688.jpg';
import gtaDiverseEnforcersSheetUrl from './assets/images/gta_diverse_enforcers_sheet_1795838524126.jpg';
import gtaInteriorPackASheetUrl from './assets/images/gta_interior_pack_a_sheet_1795838523975.jpg';
import gtaInteriorPackBSheetUrl from './assets/images/gta_interior_pack_b_sheet_1795838525102.jpg';
import gtaBuildingExteriorsSheetUrl from './assets/images/gta_building_exteriors_sheet_1795839610180.jpg';
import gtaTreesVarietySheetUrl from './assets/images/gta_trees_variety_sheet_1795840448381.jpg';
import gtaTreesTopdownSheetUrl from './assets/images/gta_trees_topdown_sheet_1795842016300.jpg';
import gtaStreetTopdownSheetUrl from './assets/images/gta_street_topdown_sheet_1795842015860.jpg';
import gtaVehiclesCityPackUrl from './assets/images/gta_vehicles_city_pack_1795843661014.jpg';
import gtaVehiclesExoticPackUrl from './assets/images/gta_vehicles_exotic_pack_1795843662930.jpg';
import gtaCitizensPackAUrl from './assets/images/gta_citizens_pack_a_1795843662568.jpg';
import gtaCitizensPackBUrl from './assets/images/gta_citizens_pack_b_1795843663959.jpg';
import gtaEnforcersGangPackUrl from './assets/images/gta_enforcers_gang_pack_1795843664837.jpg';
import gtaNpcsSheetUrl from './assets/images/gta_npcs_sheet_1795835187008.jpg';
import gtaPlayerAnimSheetUrl from './assets/images/gta_player_anim_sheet_1795837032661.jpg';
import gtaHousesIrregularSheetUrl from './assets/images/gta_houses_irregular_sheet_1795851163242.jpg';
import gtaUrbanTreesPlantersSheetUrl from './assets/images/gta_urban_trees_planters_sheet_1795851164525.jpg';
import gtaParkingGroundTilesSheetUrl from './assets/images/gta_parking_ground_tiles_sheet_1795851165051.jpg';
import gtaParkParkingPropsSheetUrl from './assets/images/gta_park_parking_props_sheet_1795851165372.jpg';
import gtaStoresServiceSheetUrl from './assets/images/gta_stores_service_sheet_1795852566569.jpg';
import storesStraightFoodUrl from './assets/images/stores_straight_food_1795857424727.jpg';
import storesStraightRetailUrl from './assets/images/stores_straight_retail_1795857425231.jpg';
import storesStraightSpecialtyUrl from './assets/images/stores_straight_specialty_1795857426190.jpg';
import landmarksStraightCivicUrl from './assets/images/landmarks_straight_civic_1795859232196.jpg';
import landmarksStraightNightlifeUrl from './assets/images/landmarks_straight_nightlife_1795859232689.jpg';
import landmarksStraightGaragesUrl from './assets/images/landmarks_straight_garages_1795859233157.jpg';
import interiorWallsSheetUrl from './assets/images/interior_walls_sheet_1795859227318.jpg';
import interiorArchSheetUrl from './assets/images/interior_arch_sheet_1795859229205.jpg';
import interiorLivingSheetUrl from './assets/images/interior_living_sheet_1795859229456.jpg';
import bankFacadeTopdownUrl from './assets/images/bank_facade_topdown_1795856072145.jpg';
import precinctFacadeTopdownUrl from './assets/images/precinct_facade_topdown_1795856072421.jpg';

import {
  buildCharacterAnimSet,
  makeDarkenedWreck,
  PixelStudioPipeline,
  recolorCharacterSprite,
  recolorVehicleSprite,
  rotateCanvas180,
  rotateCanvas90,
  synthesizeClosedBankDoorSprite,
  synthesizeClosedDoorSprite,
  synthesizeClosedPrecinctDoorSprite,
  tintFurnitureSprite,
  trimDarkOuterMargin,
  type CharacterAnimSet,
  type ClosedDoorStyle,
} from './pixelStudioEngine';
import { drawPixelSpeechBubble, drawPixelText } from './pixelFont';
import {
  applyDamageToPlayer,
  buildingHasSecondFloor,
  CAM_ZOOM,
  canPoliceHearEvent,
  canPoliceSeeTarget,
  CITY_BLOCKS,
  CITY_BUILDINGS,
  CITY_DOORWAYS,
  CITY_H,
  CITY_PARK_ZONES,
  CITY_ROADS,
  CITY_SOLID_RECTS,
  CITY_W,
  computeCenteredCamera,
  createInitialCityProps,
  createInitialMissionState,
  createInitialPlayerStats,
  createInitialPoliceSearchState,
  createParticlePool,
  DAY_NIGHT_CYCLE_SEC,
  distSqPointToSegment,
  evaluateMissionProgress,
  extractSecondFloorObstacles,
  findSafeVehicleExit,
  finishPlayerReload,
  getActiveMagAmmo,
  getBuildingBlueprint,
  getBuildingContainingPoint,
  getBuildingDepthSortY,
  getBuildingDoorSide,
  getBuildingFloorKind,
  getBuildingOpenHours,
  getBuildingStairs,
  getBuildingWallMaterial,
  getBuildingWallRect,
  getBuildingWallThickness,
  getBuildingWindowStyle,
  getCharacterDepthSortY,
  getClosedBuildingIds,
  getDayHourFromClock,
  getDayNightState,
  getEntityForwardAngle,
  getHouseArchetype,
  getIntersectionSignalPhase,
  getLandmarkExteriorKey,
  getLaneTargetPoint,
  getPrimaryDoorwayForBuilding,
  getSidewalkCorner,
  getStoreSpriteTheme,
  H_AVENUE_YS,
  isSegmentBlockedByWall,
  OPENING_CUTSCENE_BEATS,
  PARTICLE_COLORS,
  resolveBuildingCollisions,
  resolveCityPropCollisions,
  resolveObstacleRectsCollisions,
  resolveVehicleToVehicleCollisions,
  ROAD_NODES,
  ROAD_WIDTH,
  screenToWorldCoords,
  spawnBurst,
  startPlayerReload,
  stepOffscreenPedestrian,
  stepOffscreenRoadVehicle,
  stepParticles,
  stepPedestrianAI,
  stepRoadVehicleAI,
  stepVehiclePhysics,
  V_AVENUE_XS,
  WEAPON_SPECS,
  type CityBuilding,
  type CityProp,
  type DayPhase,
  type ExplosionEffect,
  type FloatingText,
  type GamePhase,
  type HostileTargetRef,
  type MissionState,
  type MoveDir,
  type MuzzleFlashEffect,
  type ObstacleCircle,
  type ParticlePool,
  type PedestrianEntity,
  type PickupEntity,
  type PlayerStats,
  type PoliceSearchState,
  type ProjectileEntity,
  type StoryDialogueLine,
  type VehicleEntity,
  type VehicleKind,
  type WeaponKind,
} from './gameLogic';

interface PooledProjectile extends ProjectileEntity {
  prevX: number;
  prevY: number;
}

export interface ActiveSpeechBanner {
  speaker: string;
  role: StoryDialogueLine['role'];
  text: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  money: number;
  bestMoney: number;
  wantedLevel: number;
  policeSearchStatus: 'none' | 'spotted' | 'searching' | 'disguised';
  health: number;
  maxHealth: number;
  armor: number;
  maxArmor: number;
  weapon: WeaponKind;
  weaponDrawn: boolean;
  hasSmg: boolean;
  magAmmo: number;
  magSize: number;
  ammo: number;
  isReloading: boolean;
  reloadProgress: number;
  inVehicle: boolean;
  vehicleName: string | null;
  vehicleHp: number;
  vehicleSpeedKmh: number;
  kills: number;
  carsStolen: number;
  elapsedSec: number;
  missionNumber: number;
  missionTitle: string;
  missionObjective: string;
  contextPrompt: string | null;
  muted: boolean;
  spritesReady: boolean;
  dayPhase: DayPhase;
  timeLabel: string;
  isNight: boolean;
  cutsceneIndex: number;
  cutsceneTotal: number;
  cutsceneLine: StoryDialogueLine | null;
  activeSpeech: ActiveSpeechBanner | null;
  icons: {
    cash: string | null;
    smg: string | null;
    star: string | null;
    armor: string | null;
    medkit: string | null;
    player: string | null;
    vinnie: string | null;
    viktor: string | null;
    cop: string | null;
    gang: string | null;
  };
}

class RetroSynthAudio {
  private ctx: AudioContext | null = null;
  private lastToneMs = 0;
  public muted = false;

  public unlock() {
    if (this.muted || typeof window === 'undefined') return;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctor) {
        this.ctx = new Ctor();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'square',
    gainPeak = 0.08
  ) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (gainPeak <= 0.08 && nowMs - this.lastToneMs < 38) return;
    this.lastToneMs = nowMs;
    const ctx = this.ctx;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const pitchJitter = 0.92 + Math.random() * 0.16;
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freq * pitchJitter), now);
      gain.gain.setValueAtTime(0.0001, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq * pitchJitter), now + duration);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {}
  }

  public shoot() {
    this.playTone(520, 110, 0.08, 'sawtooth', 0.065);
  }
  public smg() {
    this.playTone(620, 150, 0.055, 'square', 0.05);
  }
  public punch() {
    this.playTone(190, 65, 0.09, 'triangle', 0.075);
  }
  public hit() {
    this.playTone(230, 85, 0.075, 'sawtooth', 0.07);
  }
  public playerHurt() {
    this.playTone(170, 55, 0.14, 'sawtooth', 0.09);
  }
  public explosion() {
    this.playTone(130, 34, 0.36, 'sawtooth', 0.12);
  }
  public cash() {
    this.playTone(660, 1020, 0.12, 'triangle', 0.07);
  }
  public enterCar() {
    this.playTone(260, 480, 0.14, 'sine', 0.075);
  }
  public siren() {
    this.playTone(760, 480, 0.2, 'sawtooth', 0.07);
  }
  public missionComplete() {
    this.playTone(523, 784, 0.18, 'triangle', 0.085);
  }
  public dialogueBlip() {
    this.playTone(420, 540, 0.05, 'triangle', 0.045);
  }
  public reloadClick() {
    this.playTone(280, 420, 0.06, 'square', 0.055);
  }
  public dryFire() {
    this.playTone(140, 95, 0.04, 'triangle', 0.04);
  }
}

export class Gta2DGame {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private studio = new PixelStudioPipeline();
  private onHudSync: (snap: HudSnapshot) => void;

  private viewW = 1280;
  private viewH = 720;
  private camX = 120;
  private camY = 260;
  private isDisposed = false;

  private phase: GamePhase = 'title';
  private audio = new RetroSynthAudio();
  private particles: ParticlePool = createParticlePool(260);

  // Pre-baked offscreen caches for zero-lag 60fps Canvas2D rendering
  private cityCacheCanvas: HTMLCanvasElement | null = null;
  private minimapCacheCanvas: HTMLCanvasElement | null = null;
  private shadowSprite: HTMLCanvasElement | null = null;
  private lampGlowWarm: HTMLCanvasElement | null = null;
  private lampGlowCool: HTMLCanvasElement | null = null;
  private modernLampSprite: HTMLCanvasElement | null = null;
  private headlightConeSprite: HTMLCanvasElement | null = null;
  private nightPunchSprite: HTMLCanvasElement | null = null;
  private nightHeadlightPunchSprite: HTMLCanvasElement | null = null;
  private nightLightCanvas: HTMLCanvasElement | null = null;
  private signalGlowSprites: Record<string, HTMLCanvasElement> = {};

  private animSets: Record<'player' | 'cop' | 'gangster' | 'pedestrian' | 'vinnie' | 'boss', CharacterAnimSet | null> = {
    player: null,
    cop: null,
    gangster: null,
    pedestrian: null,
    vinnie: null,
    boss: null,
  };
  private charBase = {
    civilians: [] as HTMLCanvasElement[],
    cops: [] as HTMLCanvasElement[],
    gangsters: [] as HTMLCanvasElement[],
    workers: [] as HTMLCanvasElement[],
  };
  private pedAnimPool = new Map<string, CharacterAnimSet>();
  private pedPoolCounts: Record<'pedestrian' | 'worker' | 'cop' | 'gangster', number> = {
    pedestrian: 0,
    worker: 0,
    cop: 0,
    gangster: 0,
  };
  private vehicleVariantCache = new Map<string, { sprite: HTMLCanvasElement; wreck: HTMLCanvasElement }>();
  private furnitureSprites: Record<string, HTMLCanvasElement> = {};
  private buildingRoofSprites = new Map<string, HTMLCanvasElement>();
  private buildingClosedRoofSprites = new Map<string, HTMLCanvasElement>();
  private buildingInteriorSprites = new Map<string, HTMLCanvasElement>();
  private depthQueue: Array<{
    sortY: number;
    order: number;
    kind: 'building' | 'prop' | 'palm' | 'pickup' | 'vehicle' | 'ped' | 'player' | 'signal';
    x: number;
    y: number;
    b?: CityBuilding;
    prop?: CityProp;
    pk?: PickupEntity;
    veh?: VehicleEntity;
    ped?: PedestrianEntity;
    sigColor?: string;
  }> = [];

  private sprites = {
    vehicles: [] as HTMLCanvasElement[], // [0..6: sports..convertible, 7..14: ambulance..cargo]
    vehicleWrecks: [] as HTMLCanvasElement[],
    pickups: [] as HTMLCanvasElement[], // [cash, smg, star]
    itemsFx: [] as HTMLCanvasElement[], // [armor, medkit, explosion]
    props: [] as HTMLCanvasElement[], // [palm, lamp, hydrant, crate]
    trees: [] as HTMLCanvasElement[], // [coconutPalm, oakShade, coralFlamboyant, fanPalm]
    streetFixtures: [] as HTMLCanvasElement[], // [dualLanternLamp, modernLamp, trafficLight, bench]
    bullets: [] as HTMLCanvasElement[], // [pistol, smg, enemy, muzzleFlash]
    floors: [] as HTMLCanvasElement[], // [marble, wood, club, casino]
    furniture: [] as HTMLCanvasElement[], // [counter, pokerTable, vault, gunRack]
    interiorProps: [] as HTMLCanvasElement[], // [sofa, desk, doorThreshold, mechanicLift]
    interiorPackA: [] as HTMLCanvasElement[], // [poolTable, djBooth, rouletteTable, jailCell]
    interiorPackB: [] as HTMLCanvasElement[], // [slotMachines, displayCase, coffeeTable, garageBench]
    roadTiles: [] as HTMLCanvasElement[], // [roadVert, roadInter, sidewalk, brick]
    exteriors: [] as HTMLCanvasElement[], // [brickRoof, bankRoof, neonClubRoof, garageRoof]
    houses: [] as HTMLCanvasElement[], // [lVilla, tCottage, coastalDeck, uCourtyard]
    stores: {} as Record<string, HTMLCanvasElement>,
    landmarks: {} as Record<string, HTMLCanvasElement>,
    wallStrips: {
      horiz: {} as Record<string, HTMLCanvasElement>,
      vert: {} as Record<string, HTMLCanvasElement>,
    },
    archProps: [] as HTMLCanvasElement[], // [winWood, winStore, stairsUp, stairsDown, winWoodVert, winStoreVert]
    livingFurniture: [] as HTMLCanvasElement[], // [bed, diningTable, kitchen, retailShelf, rug]
    groundTiles: [] as HTMLCanvasElement[], // [parkingStalls, grass, cobble, flagstone]
    parkingStallHoriz: null as HTMLCanvasElement | null,
    parkProps: [] as HTMLCanvasElement[], // [fountain, parkingBooth, patioUmbrella, gardenHedge]
    roadHoriz: null as HTMLCanvasElement | null,
    asphalt: null as HTMLCanvasElement | null,
    roof: null as HTMLCanvasElement | null,
  };

  private hudIcons: HudSnapshot['icons'] = {
    cash: null,
    smg: null,
    star: null,
    armor: null,
    medkit: null,
    player: null,
    vinnie: null,
    viktor: null,
    cop: null,
    gang: null,
  };
  private spritesReady = false;

  private stats: PlayerStats = createInitialPlayerStats();
  private bestMoney = 500;
  private mission: MissionState = createInitialMissionState();

  private cutsceneIndex = 0;
  private activeSpeech: ActiveSpeechBanner | null = null;
  private activeSpeechTimer = 0;

  private player = {
    x: 330,
    y: 514,
    vx: 0,
    vy: 0,
    radius: 15,
    facing: 1 as 1 | -1,
    moveDir: 'down' as MoveDir,
    aimX: 1,
    aimY: 0,
    walkDist: 0,
    isSprinting: false,
    dustAccum: 0,
    shootCooldown: 0,
    meleeSwingTimer: 0,
    hitFlash: 0,
    vehicleId: null as number | null,
  };
  private playerFloor: 1 | 2 = 1;
  private lastInteriorId: string | null = null;
  private stairCooldown = 0;
  private wasOnStairs = false;

  private cityProps: CityProp[] = [];
  private vehicles: VehicleEntity[] = [];
  private nearVehicleCache: VehicleEntity[] = [];
  private pedestrians: PedestrianEntity[] = [];
  private projectiles: PooledProjectile[] = Array.from({ length: 128 }, () => ({
    active: false,
    fromPlayer: false,
    allyCopShot: false,
    kind: 'pistol',
    x: 0,
    y: 0,
    prevX: 0,
    prevY: 0,
    vx: 0,
    vy: 0,
    radius: 5,
    damage: 10,
    life: 0,
  }));
  private projectileCursor = 0;
  private muzzleFlashes: MuzzleFlashEffect[] = [];
  private pickups: PickupEntity[] = [];
  private explosions: ExplosionEffect[] = [];
  private floatingTexts: FloatingText[] = [];

  private nextEntityId = 400;
  private animClock = 0;
  private simClock = 0;
  private dayTimeOffsetSec = 0;
  private hitstopTimer = 0;
  private trauma = 0;
  private dangerTimer = 0;
  private copSpawnTimer = 0;
  private closedDoorHintCooldown = 0;
  private cruiserDispatchTimer = 0;
  private policeSearch: PoliceSearchState = createInitialPoliceSearchState();
  private weaponDrawn = false;
  private weaponExposureTimer = 0;
  private hudSyncClock = 0;
  private hudDirty = false;
  private lastHudHash = '';
  private pausedFrameRendered = false;
  private pedObstaclePool: ObstacleCircle[] = [];
  private hostileTargetPool: HostileTargetRef[] = [];
  // 120x120 spatial hash grid (23x17 = 391 buckets) for O(1) PvP projectile & melee queries
  private readonly COMBAT_GRID_CELL = 120;
  private readonly COMBAT_GRID_COLS = Math.ceil(CITY_W / 120);
  private readonly COMBAT_GRID_ROWS = Math.ceil(CITY_H / 120);
  private pedCombatGrid: PedestrianEntity[][] = Array.from({ length: this.COMBAT_GRID_COLS * this.COMBAT_GRID_ROWS }, () => []);
  private vehCombatGrid: VehicleEntity[][] = Array.from({ length: this.COMBAT_GRID_COLS * this.COMBAT_GRID_ROWS }, () => []);
  private propCombatGrid: CityProp[][] = Array.from({ length: this.COMBAT_GRID_COLS * this.COMBAT_GRID_ROWS }, () => []);

  private keysHeld = new Set<string>();
  private justPressed = new Set<string>();
  private mouseDown = false;
  private pointerScreenX = 0;
  private pointerScreenY = 0;
  private hasPointer = false;

  private rafId = 0;
  private lastTs = 0;
  private resizeObserver: ResizeObserver;

  constructor(canvas: HTMLCanvasElement, onHudSync: (snap: HudSnapshot) => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.onHudSync = onHudSync;

    try {
      const savedBest = localStorage.getItem('vice_pixel_best_money');
      if (savedBest) this.bestMoney = Math.max(500, Number(savedBest) || 500);
    } catch {}

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    if (canvas.parentElement) {
      this.resizeObserver.observe(canvas.parentElement);
    }

    this.bindInput();
    this.handleResize();
    this.resetWorldEntities();
    this.bakeCityCache();
    this.bakeMinimapCache();
    this.bakeFxSprites();
    this.loadAndProcessSprites();
    this.setBodyState('title');
    this.emitHudSnapshot(true);

    this.lastTs = performance.now();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  private setBodyState(phase: GamePhase) {
    if (typeof document === 'undefined') return;
    document.body.dataset.state = phase === 'victory' ? 'gameover' : phase;
  }

  private makeRoadVehicle(
    id: number,
    kind: VehicleEntity['kind'],
    driver: VehicleEntity['driver'],
    prevNodeIdx: number,
    targetNodeIdx: number,
    paintHex?: string
  ): VehicleEntity {
    const from = ROAD_NODES[prevNodeIdx];
    const lane = getLaneTargetPoint(prevNodeIdx, targetNodeIdx);
    const midX = (from.x + lane.x) * 0.5;
    const midY = (from.y + lane.y) * 0.5;
    const dx = lane.x - from.x;
    const dy = lane.y - from.y;
    const angle = Math.atan2(dy, dx);
    const pos =
      Math.abs(dx) >= Math.abs(dy)
        ? { x: midX, y: lane.y }
        : { x: lane.x, y: midY };

    const maxSpeed =
      kind === 'moto'
        ? 355
        : kind === 'sports'
          ? 340
          : kind === 'convertible'
            ? 320
            : kind === 'police'
              ? 310
              : kind === 'muscle' || kind === 'lowrider'
                ? 300
                : kind === 'ambulance' || kind === 'suv' || kind === 'pickup' || kind === 'limo'
                  ? 285
                  : kind === 'hatch'
                    ? 275
                    : kind === 'van'
                      ? 260
                      : kind === 'swat' || kind === 'cargo'
                        ? 245
                        : 275;
    const maxHp =
      kind === 'swat'
        ? 260
        : kind === 'cargo'
          ? 200
          : kind === 'van'
            ? 170
            : kind === 'suv' || kind === 'ambulance'
              ? 160
              : kind === 'limo' || kind === 'pickup'
                ? 150
                : kind === 'police'
                  ? 135
                  : kind === 'muscle' || kind === 'lowrider'
                    ? 120
                    : kind === 'moto'
                      ? 75
                      : 108;

    return {
      id,
      kind,
      variantId: id,
      paintHex,
      x: pos.x,
      y: pos.y,
      angle,
      speed: driver === 'none' ? 0 : 104,
      maxSpeed,
      hp: maxHp,
      maxHp,
      driver,
      prevNodeIndex: prevNodeIdx,
      targetNodeIndex: targetNodeIdx,
      exploded: false,
      respawnTimer: 0,
      sirenPhase: Math.random() * 6,
    };
  }

  private resetWorldEntities() {
    this.stats = createInitialPlayerStats();
    this.mission = createInitialMissionState();
    this.activeSpeech = null;
    this.activeSpeechTimer = 0;

    // Start Rico on sidewalk centered outside Esconderijo's open south doorway
    this.player = {
      x: 330,
      y: 514,
      vx: 0,
      vy: 0,
      radius: 15,
      facing: 1,
      moveDir: 'down',
      aimX: 1,
      aimY: 0,
      walkDist: 0,
      isSprinting: false,
      dustAccum: 0,
      shootCooldown: 0,
      meleeSwingTimer: 0,
      hitFlash: 0,
      vehicleId: null,
    };
    this.playerFloor = 1;
    this.lastInteriorId = null;
    this.stairCooldown = 0;

    this.cityProps = createInitialCityProps();
    this.populatePropCombatGrid();
    for (let i = 0; i < this.projectiles.length; i++) {
      this.projectiles[i].active = false;
    }
    this.projectileCursor = 0;
    this.muzzleFlashes = [];
    this.explosions = [];
    this.floatingTexts = [];
    this.particles = createParticlePool(240);
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.dangerTimer = 0;
    this.cruiserDispatchTimer = 0;
    this.policeSearch = createInitialPoliceSearchState();
    this.weaponDrawn = false;
    this.weaponExposureTimer = 0;

    // 60 diverse vehicles across 15 distinct classes (8 parked showcase + 52 AI on 52 unique directed edges -> ZERO spawn overlap!)
    this.vehicles = [
      // 8 Parked / Showcase vehicles tucked cleanly on outer curb shoulders clear of active traffic lanes
      {
        id: 1,
        kind: 'sports',
        variantId: 1,
        paintHex: '#ef4444',
        x: 330,
        y: 706,
        angle: 0,
        speed: 0,
        maxSpeed: 340,
        hp: 105,
        maxHp: 105,
        driver: 'none',
        prevNodeIndex: 5,
        targetNodeIndex: 6,
        exploded: false,
        respawnTimer: 0,
        sirenPhase: 0,
      },
      {
        id: 2,
        kind: 'convertible',
        variantId: 2,
        paintHex: '#06b6d4',
        x: 1628,
        y: 40,
        angle: Math.PI,
        speed: 0,
        maxSpeed: 320,
        hp: 100,
        maxHp: 100,
        driver: 'none',
        prevNodeIndex: 3,
        targetNodeIndex: 2,
        exploded: false,
        respawnTimer: 0,
        sirenPhase: 0,
      },
      {
        id: 3,
        kind: 'van',
        variantId: 3,
        paintHex: '#10b981',
        x: 618,
        y: 1626,
        angle: -Math.PI / 2,
        speed: 0,
        maxSpeed: 260,
        hp: 170,
        maxHp: 170,
        driver: 'none',
        prevNodeIndex: 16,
        targetNodeIndex: 11,
        exploded: false,
        respawnTimer: 0,
        sirenPhase: 0,
      },
      {
        id: 4,
        kind: 'lowrider',
        variantId: 4,
        paintHex: '#a855f7',
        x: 920,
        y: 1112,
        angle: Math.PI,
        speed: 0,
        maxSpeed: 300,
        hp: 120,
        maxHp: 120,
        driver: 'none',
        prevNodeIndex: 12,
        targetNodeIndex: 11,
        exploded: false,
        respawnTimer: 0,
        sirenPhase: 0,
      },
      {
        id: 5,
        kind: 'muscle',
        variantId: 5,
        paintHex: '#f59e0b',
        x: 1032,
        y: 1768,
        angle: Math.PI,
        speed: 0,
        maxSpeed: 300,
        hp: 120,
        maxHp: 120,
        driver: 'none',
        prevNodeIndex: 17,
        targetNodeIndex: 16,
        exploded: false,
        respawnTimer: 0,
        sirenPhase: 0,
      },
      {
        id: 6,
        kind: 'suv',
        variantId: 6,
        paintHex: '#15803d',
        x: 2210,
        y: 556,
        angle: Math.PI,
        speed: 0,
        maxSpeed: 285,
        hp: 160,
        maxHp: 160,
        driver: 'none',
        prevNodeIndex: 9,
        targetNodeIndex: 8,
        exploded: false,
        respawnTimer: 0,
        sirenPhase: 0,
      },
      {
        id: 7,
        kind: 'moto',
        variantId: 7,
        paintHex: '#e11d48',
        x: 2210,
        y: 708,
        angle: 0,
        speed: 0,
        maxSpeed: 355,
        hp: 75,
        maxHp: 75,
        driver: 'none',
        prevNodeIndex: 8,
        targetNodeIndex: 9,
        exploded: false,
        respawnTimer: 0,
        sirenPhase: 0,
      },
      {
        id: 8,
        kind: 'limo',
        variantId: 8,
        paintHex: '#be123c',
        x: 1882,
        y: 903,
        angle: 0,
        speed: 0,
        maxSpeed: 285,
        hp: 150,
        maxHp: 150,
        driver: 'none',
        prevNodeIndex: 7,
        targetNodeIndex: 8,
        exploded: false,
        respawnTimer: 0,
        sirenPhase: 0,
      },

      // 52 Active AI road vehicles on all 52 distinct active directed road segments (15 classes, ZERO spawn overlap)
      this.makeRoadVehicle(9, 'taxi', 'npc', 6, 7),
      this.makeRoadVehicle(10, 'police', 'cop', 3, 8),
      this.makeRoadVehicle(11, 'muscle', 'npc', 17, 16, '#8b5cf6'),
      this.makeRoadVehicle(12, 'swat', 'cop', 4, 3),
      this.makeRoadVehicle(13, 'pickup', 'npc', 11, 12, '#f97316'),
      this.makeRoadVehicle(14, 'sports', 'npc', 1, 2, '#ec4899'),
      this.makeRoadVehicle(15, 'ambulance', 'npc', 7, 8),
      this.makeRoadVehicle(16, 'hatch', 'npc', 13, 14, '#14b8a6'),
      this.makeRoadVehicle(17, 'pickup', 'npc', 16, 17, '#3b82f6'),
      this.makeRoadVehicle(18, 'cargo', 'npc', 13, 18),
      this.makeRoadVehicle(19, 'van', 'npc', 17, 12, '#d97706'),
      this.makeRoadVehicle(20, 'police', 'cop', 18, 19),
      this.makeRoadVehicle(21, 'moto', 'npc', 0, 1, '#f43f5e'),
      this.makeRoadVehicle(22, 'taxi', 'npc', 2, 1),
      this.makeRoadVehicle(23, 'convertible', 'npc', 2, 3, '#06b6d4'),
      this.makeRoadVehicle(24, 'van', 'npc', 5, 0, '#10b981'),
      this.makeRoadVehicle(25, 'suv', 'npc', 1, 6, '#ca8a04'),
      this.makeRoadVehicle(26, 'police', 'cop', 3, 2),
      this.makeRoadVehicle(27, 'lowrider', 'npc', 8, 7, '#a855f7'),
      this.makeRoadVehicle(28, 'limo', 'npc', 9, 4, '#4c1d95'),
      this.makeRoadVehicle(29, 'sports', 'npc', 10, 5, '#84cc16'),
      this.makeRoadVehicle(30, 'cargo', 'npc', 19, 18),
      this.makeRoadVehicle(31, 'police', 'cop', 5, 6),
      this.makeRoadVehicle(32, 'pickup', 'npc', 12, 7, '#3b82f6'),
      this.makeRoadVehicle(33, 'ambulance', 'npc', 14, 9),
      this.makeRoadVehicle(34, 'hatch', 'npc', 15, 16, '#0ea5e9'),
      this.makeRoadVehicle(35, 'van', 'npc', 17, 18, '#10b981'),
      this.makeRoadVehicle(36, 'police', 'cop', 16, 15),
      this.makeRoadVehicle(37, 'taxi', 'npc', 19, 14),
      this.makeRoadVehicle(38, 'moto', 'npc', 1, 0, '#22d3ee'),
      this.makeRoadVehicle(39, 'muscle', 'npc', 3, 4, '#ef4444'),
      this.makeRoadVehicle(40, 'suv', 'npc', 6, 5, '#16a34a'),
      this.makeRoadVehicle(41, 'lowrider', 'npc', 7, 6, '#ec4899'),
      this.makeRoadVehicle(42, 'hatch', 'npc', 10, 15, '#f59e0b'),
      this.makeRoadVehicle(43, 'limo', 'npc', 11, 16, '#1e293b'),
      this.makeRoadVehicle(44, 'convertible', 'npc', 12, 11, '#38bdf8'),
      this.makeRoadVehicle(45, 'cargo', 'npc', 14, 13),
      this.makeRoadVehicle(46, 'sports', 'npc', 18, 17, '#e11d48'),
      this.makeRoadVehicle(47, 'moto', 'npc', 0, 5, '#fb923c'),
      this.makeRoadVehicle(48, 'taxi', 'npc', 5, 10),
      this.makeRoadVehicle(49, 'police', 'cop', 15, 10),
      this.makeRoadVehicle(50, 'pickup', 'npc', 6, 1, '#0284c7'),
      this.makeRoadVehicle(51, 'swat', 'cop', 16, 11),
      this.makeRoadVehicle(52, 'van', 'npc', 14, 19, '#059669'),
      this.makeRoadVehicle(53, 'suv', 'npc', 7, 12, '#7c3aed'),
      this.makeRoadVehicle(54, 'muscle', 'npc', 12, 17, '#dc2626'),
      this.makeRoadVehicle(55, 'ambulance', 'npc', 8, 3),
      this.makeRoadVehicle(56, 'hatch', 'npc', 8, 9, '#ec4899'),
      this.makeRoadVehicle(57, 'convertible', 'npc', 9, 8, '#fbbf24'),
      this.makeRoadVehicle(58, 'lowrider', 'npc', 18, 13, '#06b6d4'),
      this.makeRoadVehicle(59, 'sports', 'npc', 4, 9, '#a3e635'),
      this.makeRoadVehicle(60, 'taxi', 'npc', 9, 14),
    ];

    // 128 NPCs: Story cast, indoor patrons/workers/guards, Lobos Roxos cartel & hitmen, diverse street pedestrians, and beat/SWAT/detective cops
    let seed = 101;
    const ped = (
      kind: PedestrianEntity['kind'],
      x: number,
      y: number,
      blockIdx: number,
      cornerIdx: number,
      roleTag?: PedestrianEntity['roleTag'],
      archetypeIndex?: number,
      homeAnchor?: { x: number; y: number; radius: number }
    ) => {
      const safePos = resolveBuildingCollisions(x, y, 15, CITY_BUILDINGS, CITY_W, CITY_H);
      return this.makePed(kind, safePos.x, safePos.y, blockIdx, cornerIdx, {
        roleTag,
        archetypeIndex,
        variantSeed: seed++,
        homeAnchor,
      });
    };

    const sw = (blockIdx: number, cornerIdx: number, ox = 0, oy = 0) => {
      const c = getSidewalkCorner(blockIdx, cornerIdx, CITY_BUILDINGS);
      return { x: c.x + ox, y: c.y + oy };
    };

    this.pedestrians = [
      // Story Partner in Clube Vice
      ped('vinnie', 502, 910, 4, 0),

      // 24 Indoor Characters safely inside open-interior landmarks & neighborhood stores
      ped('pedestrian', 484, 422, 0, 2, 'worker', 0, { x: 484, y: 422, radius: 26 }),
      ped('pedestrian', 484, 396, 0, 2, 'civilian', 9, { x: 484, y: 396, radius: 22 }),
      ped('pedestrian', 1010, 438, 1, 2, 'civilian', 5, { x: 1010, y: 438, radius: 34 }),
      ped('pedestrian', 1010, 352, 1, 2, 'civilian', 9, { x: 1010, y: 352, radius: 32 }),
      ped('gangster', 1056, 342, 1, 2, 'biker', 2, { x: 1056, y: 342, radius: 28 }),
      ped('pedestrian', 1646, 372, 2, 2, 'worker', 1, { x: 1646, y: 372, radius: 32 }),
      ped('pedestrian', 1646, 448, 2, 2, 'civilian', 10, { x: 1646, y: 448, radius: 28 }),
      ped('cop', 2298, 368, 3, 2, 'swat', 2, { x: 2298, y: 368, radius: 34 }),
      ped('cop', 2248, 308, 3, 2, 'guard', 3, { x: 2248, y: 308, radius: 24 }),
      ped('cop', 2324, 444, 3, 2, 'guard', 0, { x: 2324, y: 444, radius: 28 }),
      ped('pedestrian', 460, 944, 4, 2, 'patron', 7, { x: 460, y: 944, radius: 28 }),
      ped('pedestrian', 468, 898, 4, 2, 'patron', 6, { x: 468, y: 898, radius: 24 }),
      ped('pedestrian', 1130, 908, 5, 2, 'worker', 1, { x: 1130, y: 908, radius: 36 }),
      ped('pedestrian', 1130, 994, 5, 2, 'civilian', 5, { x: 1130, y: 994, radius: 32 }),
      ped('pedestrian', 1646, 908, 6, 2, 'patron', 9, { x: 1646, y: 908, radius: 34 }),
      ped('pedestrian', 1646, 996, 6, 2, 'patron', 7, { x: 1646, y: 996, radius: 30 }),
      ped('pedestrian', 1600, 896, 6, 2, 'patron', 1, { x: 1600, y: 896, radius: 24 }),
      ped('pedestrian', 2162, 904, 7, 2, 'worker', 0, { x: 2162, y: 904, radius: 34 }),
      ped('pedestrian', 474, 1508, 8, 2, 'worker', 1, { x: 474, y: 1508, radius: 36 }),
      ped('gangster', 954, 1598, 9, 2, 'biker', 3, { x: 954, y: 1598, radius: 32 }),
      ped('gangster', 1062, 1598, 9, 2, 'biker', 2, { x: 1062, y: 1598, radius: 32 }),
      ped('pedestrian', 1739, 1574, 10, 2, 'patron', 7, { x: 1739, y: 1574, radius: 30 }),
      ped('pedestrian', 1739, 1644, 10, 2, 'patron', 4, { x: 1739, y: 1644, radius: 28 }),
      ped('pedestrian', 1688, 1562, 10, 2, 'patron', 10, { x: 1688, y: 1562, radius: 20 }),

      // 18 Lobos Roxos Gangsters & Cartel Hitmen across Gang Turf & Alleyways
      ped('gangster', 228, 972, 4, 3, 'biker', 0),
      ped('gangster', 346, 1074, 4, 2, 'biker', 1),
      ped('gangster', 574, 1032, 4, 2, 'biker', 2),
      ped('gangster', 296, 1072, 4, 3, 'biker', 3),
      ped('gangster', 810, 832, 5, 0, 'biker', 0),
      ped('gangster', 1210, 1032, 5, 2, 'biker', 2),
      ped('gangster', 1446, 872, 6, 3, 'biker', 1),
      ped('gangster', 1846, 1032, 6, 2, 'biker', 3),
      ped('gangster', 1446, 1448, 10, 0, 'biker', 0),
      ped('gangster', 1846, 1628, 10, 2, 'biker', 2),
      ped('gangster', 892, 1306, 9, 0, 'biker', 3),
      ped('gangster', 1152, 1728, 9, 2, 'biker', 1),
      ped('gangster', 1588, 1306, 10, 0, 'biker', 4),
      ped('gangster', 1788, 1728, 10, 2, 'biker', 5),
      ped('gangster', 236, 772, 4, 0, 'biker', 2),
      ped('gangster', 516, 1072, 4, 2, 'biker', 3),
      ped('gangster', 1446, 1072, 6, 3, 'biker', 0),
      ped('gangster', 1688, 1728, 10, 2, 'biker', 1),

      // 67 Vibrant Street Pedestrians across ALL 12 city blocks (all 11 civilian & 2 worker archetypes)
      ped('pedestrian', 712, 512, 1, 3, 'civilian', 4),
      ped('pedestrian', 1172, 512, 1, 2, 'civilian', 5),
      ped('pedestrian', 1498, 752, 6, 0, 'civilian', 6),
      ped('pedestrian', 847, 1068, 5, 3, 'civilian', 7),
      ped('pedestrian', 276, 1308, 8, 0, 'civilian', 8),
      ped('pedestrian', 1488, 1724, 10, 3, 'civilian', 9),
      ped('pedestrian', 571, 376, 0, 1, 'civilian', 10),
      ped('pedestrian', 1208, 852, 5, 1, 'civilian', 0),
      ped('pedestrian', 1844, 396, 2, 1, 'civilian', 1),
      ped('pedestrian', 810, 1518, 9, 0, 'civilian', 2),
      ped('pedestrian', sw(0, 0).x, sw(0, 0).y, 0, 0, 'civilian', 3),
      ped('pedestrian', sw(0, 2, -60).x, sw(0, 2).y, 0, 2, 'civilian', 4),
      ped('pedestrian', sw(1, 0, 60).x, sw(1, 0).y, 1, 0, 'civilian', 5),
      ped('pedestrian', sw(1, 1).x, sw(1, 1, 50).y, 1, 1, 'worker', 1),
      ped('pedestrian', sw(2, 0, 80).x, sw(2, 0).y, 2, 0, 'civilian', 6),
      ped('pedestrian', sw(2, 3, 50).x, sw(2, 3).y, 2, 3, 'civilian', 8),
      ped('pedestrian', sw(3, 0, 50).x, sw(3, 0).y, 3, 0, 'civilian', 9),
      ped('pedestrian', sw(3, 2, -50).x, sw(3, 2).y, 3, 2, 'civilian', 10),
      ped('pedestrian', sw(4, 0, 40).x, sw(4, 0).y, 4, 0, 'civilian', 1),
      ped('pedestrian', sw(4, 2, -40).x, sw(4, 2).y, 4, 2, 'worker', 0),
      ped('pedestrian', sw(5, 0, 70).x, sw(5, 0).y, 5, 0, 'civilian', 4),
      ped('pedestrian', sw(5, 2, -70).x, sw(5, 2).y, 5, 2, 'civilian', 5),
      ped('pedestrian', sw(6, 1).x, sw(6, 1, 60).y, 6, 1, 'civilian', 7),
      ped('pedestrian', sw(6, 3, 60).x, sw(6, 3).y, 6, 3, 'civilian', 8),
      ped('pedestrian', sw(7, 0, 50).x, sw(7, 0).y, 7, 0, 'worker', 1),
      ped('pedestrian', sw(7, 3, 60).x, sw(7, 3).y, 7, 3, 'civilian', 6),
      ped('pedestrian', sw(8, 1).x, sw(8, 1, 90).y, 8, 1, 'civilian', 9),
      ped('pedestrian', sw(8, 2, -60).x, sw(8, 2).y, 8, 2, 'civilian', 10),
      ped('pedestrian', sw(9, 1).x, sw(9, 1, 90).y, 9, 1, 'civilian', 2),
      ped('pedestrian', sw(9, 2, -80).x, sw(9, 2).y, 9, 2, 'civilian', 3),
      ped('pedestrian', sw(10, 0, 70).x, sw(10, 0).y, 10, 0, 'civilian', 0),
      ped('pedestrian', sw(11, 0, 60).x, sw(11, 0).y, 11, 0, 'civilian', 4),
      // Extra 35 pedestrians staggered on opposite sidewalk corners & mid-avenues
      ped('pedestrian', sw(0, 0, 110).x, sw(0, 0).y, 0, 0, 'civilian', 6),
      ped('pedestrian', sw(0, 1).x, sw(0, 1, 80).y, 0, 1, 'civilian', 8),
      ped('pedestrian', sw(0, 3).x, sw(0, 3, -80).y, 0, 3, 'civilian', 11),
      ped('pedestrian', sw(1, 0, 160).x, sw(1, 0).y, 1, 0, 'civilian', 12),
      ped('pedestrian', sw(1, 2, -130).x, sw(1, 2).y, 1, 2, 'civilian', 13),
      ped('pedestrian', sw(1, 3).x, sw(1, 3, -90).y, 1, 3, 'worker', 2),
      ped('pedestrian', sw(2, 0, 180).x, sw(2, 0).y, 2, 0, 'civilian', 14),
      ped('pedestrian', sw(2, 1).x, sw(2, 1, 90).y, 2, 1, 'civilian', 15),
      ped('pedestrian', sw(2, 2, -110).x, sw(2, 2).y, 2, 2, 'civilian', 16),
      ped('pedestrian', sw(3, 1).x, sw(3, 1, 90).y, 3, 1, 'civilian', 17),
      ped('pedestrian', sw(3, 3).x, sw(3, 3, -90).y, 3, 3, 'civilian', 18),
      ped('pedestrian', sw(4, 1).x, sw(4, 1, 110).y, 4, 1, 'civilian', 19),
      ped('pedestrian', sw(4, 3).x, sw(4, 3, -110).y, 4, 3, 'civilian', 20),
      ped('pedestrian', sw(5, 0, 180).x, sw(5, 0).y, 5, 0, 'civilian', 21),
      ped('pedestrian', sw(5, 1).x, sw(5, 1, 130).y, 5, 1, 'worker', 3),
      ped('pedestrian', sw(5, 3).x, sw(5, 3, -120).y, 5, 3, 'civilian', 4),
      ped('pedestrian', sw(6, 0, 150).x, sw(6, 0).y, 6, 0, 'civilian', 5),
      ped('pedestrian', sw(6, 2, -140).x, sw(6, 2).y, 6, 2, 'civilian', 7),
      ped('pedestrian', sw(7, 1).x, sw(7, 1, 120).y, 7, 1, 'civilian', 8),
      ped('pedestrian', sw(7, 2, -90).x, sw(7, 2).y, 7, 2, 'civilian', 10),
      ped('pedestrian', sw(8, 0, 120).x, sw(8, 0).y, 8, 0, 'civilian', 11),
      ped('pedestrian', sw(8, 3).x, sw(8, 3, -140).y, 8, 3, 'civilian', 12),
      ped('pedestrian', sw(9, 0, 130).x, sw(9, 0).y, 9, 0, 'civilian', 13),
      ped('pedestrian', sw(9, 3).x, sw(9, 3, -130).y, 9, 3, 'civilian', 14),
      ped('pedestrian', sw(10, 1).x, sw(10, 1, 120).y, 10, 1, 'civilian', 15),
      ped('pedestrian', sw(10, 2, -130).x, sw(10, 2).y, 10, 2, 'civilian', 16),
      ped('pedestrian', sw(10, 3).x, sw(10, 3, -150).y, 10, 3, 'worker', 0),
      ped('pedestrian', sw(11, 1).x, sw(11, 1, 120).y, 11, 1, 'civilian', 17),
      ped('pedestrian', sw(11, 2, -100).x, sw(11, 2).y, 11, 2, 'civilian', 18),
      ped('pedestrian', sw(11, 3).x, sw(11, 3, -130).y, 11, 3, 'civilian', 19),
      ped('pedestrian', sw(1, 2, -210).x, sw(1, 2).y, 1, 2, 'civilian', 20),
      ped('pedestrian', sw(2, 2, -210).x, sw(2, 2).y, 2, 2, 'civilian', 21),
      ped('pedestrian', sw(6, 2, -220).x, sw(6, 2).y, 6, 2, 'civilian', 6),
      ped('pedestrian', sw(9, 2, -210).x, sw(9, 2).y, 9, 2, 'civilian', 9),
      ped('pedestrian', sw(10, 2, -220).x, sw(10, 2).y, 10, 2, 'civilian', 8),

      // 18 On-Foot Police Officers, SWAT & Undercover Detectives patrolling all 12 blocks
      ped('cop', 571, 512, 0, 2, 'guard', 0),
      ped('cop', 2082, 512, 3, 3, 'guard', 1),
      ped('cop', 2144, 236, 3, 0, 'guard', 3),
      ped('cop', 810, 512, 1, 3, 'swat', 2),
      ped('cop', 1446, 752, 6, 0, 'guard', 3),
      ped('cop', 571, 1308, 8, 1, 'guard', 0),
      ped('cop', 2082, 1308, 11, 0, 'swat', 2),
      ped('cop', 571, 892, 4, 1, 'guard', 1),
      ped('cop', 1212, 512, 1, 2, 'guard', 3),
      ped('cop', 1446, 1308, 10, 0, 'swat', 2),
      ped('cop', 1844, 512, 2, 2, 'guard', 0),
      ped('cop', 2420, 892, 7, 2, 'guard', 1),
      ped('cop', 810, 1724, 9, 3, 'guard', 3),
      ped('cop', 2082, 1724, 11, 3, 'swat', 2),
      ped('cop', 236, 1724, 8, 3, 'guard', 0),
      ped('cop', 1208, 1308, 5, 2, 'guard', 3),
      ped('cop', 236, 236, 0, 0, 'guard', 1),
      ped('cop', 1844, 236, 2, 1, 'swat', 2),
    ];

    // Ensure zero initial pedestrian-to-pedestrian overlap on spawn across multi-pass angle search
    const minDistSq = 30 * 30;
    for (let pass = 0; pass < 3; pass++) {
      let movedAny = false;
      for (let i = 0; i < this.pedestrians.length; i++) {
        const a = this.pedestrians[i];
        if (a.kind === 'vinnie') continue;
        let hasOverlap = false;
        for (let j = 0; j < this.pedestrians.length; j++) {
          if (i === j) continue;
          const b = this.pedestrians[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          if (dx * dx + dy * dy < minDistSq) {
            hasOverlap = true;
            break;
          }
        }
        if (!hasOverlap) continue;
        let bestX = a.x;
        let bestY = a.y;
        let bestMinSq = -1;
        const radii = a.homeAnchor ? [32] : [34, 48];
        for (let rIdx = 0; rIdx < radii.length; rIdx++) {
          const rad = radii[rIdx];
          for (let k = 0; k < 8; k++) {
            const ang = ((i * 2.39996) + k * (Math.PI / 4)) % (Math.PI * 2);
            const cand = resolveBuildingCollisions(
              a.x + Math.cos(ang) * rad,
              a.y + Math.sin(ang) * rad,
              15,
              CITY_BUILDINGS,
              CITY_W,
              CITY_H
            );
            let localMinSq = Infinity;
            for (let j = 0; j < this.pedestrians.length; j++) {
              if (i === j) continue;
              const b = this.pedestrians[j];
              const d2 = (cand.x - b.x) * (cand.x - b.x) + (cand.y - b.y) * (cand.y - b.y);
              if (d2 < localMinSq) localMinSq = d2;
            }
            if (localMinSq > bestMinSq) {
              bestMinSq = localMinSq;
              bestX = cand.x;
              bestY = cand.y;
            }
            if (bestMinSq >= minDistSq) break;
          }
          if (bestMinSq >= minDistSq) break;
        }
        if (bestX !== a.x || bestY !== a.y) {
          a.x = bestX;
          a.y = bestY;
          movedAny = true;
        }
      }
      if (!movedAny) break;
    }

    // Assign deterministic homes, workplaces, and job roles to street citizens so they follow daily city routines
    const houseIds = CITY_BUILDINGS.filter((b) => b.kind === 'house').map((b) => b.id);
    const workplaceCatalog: Array<{ id: string; role: string }> = [
      { id: 'bank', role: 'Bancário' },
      { id: 'carshop', role: 'Vendedor de Autos' },
      { id: 'paintspray', role: 'Pintor Automotivo' },
      { id: 'eastgarage', role: 'Mecânico' },
      { id: 'ammunation', role: 'Armeiro' },
      { id: 'reserve', role: 'Auditor' },
      { id: 'shop-0c', role: 'Caixa' },
      { id: 'shop-0e', role: 'Padeiro' },
      { id: 'shop-1a', role: 'Barista' },
      { id: 'shop-1c', role: 'Farmacêutico' },
      { id: 'shop-2a', role: 'Barbeiro' },
      { id: 'shop-2c', role: 'Pizzaiolo' },
      { id: 'shop-3b', role: 'Garçom' },
      { id: 'shop-4c', role: 'Barista' },
      { id: 'shop-5c', role: 'Florista' },
      { id: 'shop-6e', role: 'Joalheiro' },
      { id: 'shop-7c', role: 'Mecânico' },
      { id: 'shop-11c', role: 'Peixeiro' },
      { id: 'club', role: 'Barman' },
      { id: 'underground', role: 'DJ' },
      { id: 'casino', role: 'Crupiê' },
    ];
    let citizenIdx = 0;
    for (const p of this.pedestrians) {
      if (p.kind === 'pedestrian' && !p.homeAnchor) {
        const homeId = houseIds[citizenIdx % houseIds.length];
        const wp = workplaceCatalog[citizenIdx % workplaceCatalog.length];
        p.homeBuildingId = homeId;
        p.workplaceId = wp.id;
        p.jobRole = wp.role;
        citizenIdx++;
      }
    }

    this.pickups = [];

    this.rebuildVisualVariants();
    for (let i = 0; i < this.pedestrians.length; i++) {
      this.pedestrians[i].navRepathTimer = (i % 8) * 0.06;
    }
    this.rebuildCombatGrids();

    const initCam = computeCenteredCamera(this.player.x, this.player.y, this.viewW, this.viewH, CAM_ZOOM);
    this.camX = initCam.camX;
    this.camY = initCam.camY;
  }

  private makePed(
    kind: PedestrianEntity['kind'],
    x: number,
    y: number,
    patrolBlockIndex = 0,
    patrolCornerIndex = 0,
    opts?: {
      roleTag?: PedestrianEntity['roleTag'];
      archetypeIndex?: number;
      variantSeed?: number;
      homeAnchor?: { x: number; y: number; radius: number };
    }
  ): PedestrianEntity {
    const hp = kind === 'boss' ? 165 : kind === 'cop' ? 54 : kind === 'gangster' ? 42 : 24;
    const maxMag = kind === 'boss' ? 18 : kind === 'cop' ? 12 : kind === 'gangster' ? 8 : 0;
    const reloadDuration = kind === 'boss' ? 1.5 : kind === 'cop' ? 1.85 : 2.1;
    const id = this.nextEntityId++;
    return {
      id,
      kind,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 15,
      hp,
      maxHp: hp,
      speed: kind === 'boss' ? 102 : kind === 'cop' ? 86 : kind === 'gangster' ? 90 : 66,
      facing: 1,
      strafeSign: Math.random() > 0.5 ? 1 : -1,
      isHostile: kind === 'gangster' || kind === 'cop' || kind === 'boss',
      state: 'wander',
      koTimer: 0,
      patrolBlockIndex,
      patrolCornerIndex,
      patrolDir: Math.random() > 0.5 ? 1 : -1,
      navNextX: x,
      navNextY: y,
      navRepathTimer: 0,
      walkDist: 0,
      windupTimer: 0,
      shootCooldown: 0.8 + Math.random() * 0.6,
      magAmmo: maxMag,
      maxMag,
      reloadTimer: 0,
      reloadDuration,
      hitFlash: 0,
      speechText: '',
      speechTimer: 0,
      archetypeIndex: opts?.archetypeIndex ?? (id % 5),
      variantSeed: opts?.variantSeed ?? id * 17,
      roleTag: opts?.roleTag,
      homeAnchor: opts?.homeAnchor,
    };
  }

  // Run the 2D Pixel Art Studio Pipeline under the hood on all AI-generated sheets & tiles
  private async loadAndProcessSprites() {
    await Promise.all([
      this.studio.convertGrid2x2(gtaSleekLeadsSheetUrl, 64, false, 0.03).then((f) => {
        if (f[0]) {
          this.animSets.player = buildCharacterAnimSet(f[0], f[0]);
          this.hudIcons.player = this.animSets.player.down.idle[0].toDataURL('image/png');
        }
        if (f[1]) {
          this.animSets.vinnie = buildCharacterAnimSet(f[1]);
          this.hudIcons.vinnie = this.animSets.vinnie.down.idle[0].toDataURL('image/png');
        }
        if (f[2]) {
          this.animSets.boss = buildCharacterAnimSet(f[2]);
          this.hudIcons.viktor = this.animSets.boss.down.idle[0].toDataURL('image/png');
        }
        if (f[3]) {
          this.animSets.gangster = buildCharacterAnimSet(f[3]);
          this.hudIcons.gang = this.animSets.gangster.down.idle[0].toDataURL('image/png');
          this.charBase.gangsters[0] = f[3];
        }
      }),
      this.studio.convertGrid2x2(gtaDiverseCiviliansSheetUrl, 64, false, 0.035).then((f) => {
        for (let i = 0; i < f.length; i++) {
          this.charBase.civilians[i] = f[i];
        }
        if (f[0]) {
          this.animSets.pedestrian = buildCharacterAnimSet(f[0]);
        }
      }),
      this.studio.convertGrid2x2(gtaDiverseEnforcersSheetUrl, 64, false, 0.045).then((f) => {
        if (f[0]) {
          this.charBase.cops[0] = f[0];
          this.animSets.cop = buildCharacterAnimSet(f[0]);
          this.hudIcons.cop = this.animSets.cop.down.idle[0].toDataURL('image/png');
        }
        if (f[1]) this.charBase.cops[1] = f[1];
        if (f[2]) this.charBase.gangsters[1] = f[2];
        if (f[3]) this.charBase.workers[0] = f[3];
      }),
      this.studio.convertGrid2x2(gtaCitizensPackAUrl, 64, false, 0.055).then((f) => {
        if (f[0]) this.charBase.civilians[4] = f[0];
        if (f[1]) this.charBase.civilians[5] = f[1];
        if (f[2]) this.charBase.civilians[6] = f[2];
        if (f[3]) this.charBase.workers[1] = f[3];
      }),
      this.studio.convertGrid2x2(gtaCitizensPackBUrl, 64, false, 0.035).then((f) => {
        if (f[0]) this.charBase.civilians[7] = f[0];
        if (f[1]) this.charBase.civilians[8] = f[1];
        if (f[2]) this.charBase.civilians[9] = f[2];
        if (f[3]) this.charBase.civilians[10] = f[3];
      }),
      this.studio.convertGrid2x2(gtaEnforcersGangPackUrl, 64, false, 0.035).then((f) => {
        if (f[0]) this.charBase.cops[2] = f[0];
        if (f[1]) this.charBase.cops[3] = f[1];
        if (f[2]) this.charBase.gangsters[2] = f[2];
        if (f[3]) this.charBase.gangsters[3] = f[3];
      }),
      this.studio.convertSheet(gtaNpcsSheetUrl, 3, 64).then((f) => {
        if (f[0]) this.charBase.cops[4] = f[0];
        if (f[1]) this.charBase.gangsters[4] = f[1];
        if (f[2]) this.charBase.civilians[11] = f[2];
      }),
      this.studio.convertSheet(gtaPlayerAnimSheetUrl, 4, 64).then((f) => {
        if (f[0]) this.charBase.civilians[12] = f[0];
      }),
      this.studio.convertSheet(gtaVehiclesSheetUrl, 3, 64).then((f) => {
        for (let i = 0; i < 3; i++) {
          if (f[i]) this.sprites.vehicles[i] = f[i];
        }
      }),
      this.studio.convertGrid2x2(gtaMoreVehiclesSheetUrl, 64, false, 0.05).then((f) => {
        for (let i = 0; i < 4; i++) {
          // Bottom-facing sheet vehicles (muscle, pickup, van, convertible) rotated 180deg so headlights lead forward
          if (f[i]) this.sprites.vehicles[3 + i] = rotateCanvas180(f[i]);
        }
      }),
      this.studio.convertGrid2x2(gtaVehiclesCityPackUrl, 64, false, 0.055).then((f) => {
        // Facing UP (-Y): [ambulance, moto, hatch, swat]
        for (let i = 0; i < 4; i++) {
          if (f[i]) this.sprites.vehicles[7 + i] = f[i];
        }
      }),
      this.studio.convertGrid2x2(gtaVehiclesExoticPackUrl, 64, false, 0.035).then((f) => {
        // Facing UP (-Y): [limo, suv, lowrider, cargo]
        for (let i = 0; i < 4; i++) {
          if (f[i]) this.sprites.vehicles[11 + i] = f[i];
        }
      }),
      this.studio.convertSheet(gtaFxPickupsSheetUrl, 3, 48).then((f) => {
        this.sprites.pickups = f;
        if (f[0]) this.hudIcons.cash = f[0].toDataURL('image/png');
        if (f[1]) this.hudIcons.smg = f[1].toDataURL('image/png');
        if (f[2]) this.hudIcons.star = f[2].toDataURL('image/png');
      }),
      this.studio.convertSheet(gtaItemsFxSheetUrl, 3, 48).then((f) => {
        this.sprites.itemsFx = f;
        if (f[0]) this.hudIcons.armor = f[0].toDataURL('image/png');
        if (f[1]) this.hudIcons.medkit = f[1].toDataURL('image/png');
      }),
      this.studio.convertSheet(gtaPropsSheetUrl, 4, 64).then((f) => {
        this.sprites.props = f;
      }),
      this.studio.convertGrid2x2(gtaUrbanTreesPlantersSheetUrl, 64, false, 0.035).then((f) => {
        for (let i = 0; i < 4; i++) {
          if (f[i]) this.sprites.trees[i] = f[i];
        }
      }),
      this.studio.convertGrid2x2(gtaTreesTopdownSheetUrl, 64, false, 0.03).then((f) => {
        if (f[0] && !this.sprites.trees[0]) this.sprites.trees[0] = f[0];
        if (f[2] && !this.sprites.trees[4]) this.sprites.trees[4] = f[2];
      }),
      this.studio.convertGrid2x2(gtaTreesVarietySheetUrl, 64, false, 0.032).then((f) => {
        if (f[0] && !this.sprites.trees[5]) this.sprites.trees[5] = f[0];
      }),
      this.studio.convertGrid2x2(gtaHousesIrregularSheetUrl, 128, false, 0.03).then((f) => {
        this.sprites.houses = f;
      }),
      ...([
        [storesStraightFoodUrl, ['bakery', 'pizzeria', 'cafe', 'diner']],
        [storesStraightRetailUrl, ['grocery', 'pharmacy', 'barber', 'autorepair']],
        [storesStraightSpecialtyUrl, ['florist', 'boutique', 'jewelry', 'fishmarket']],
      ] as Array<[string, string[]]>).map(([sheetUrl, keys]) =>
        this.studio.convertRealisticGrid2x2(sheetUrl, 128, 0.03).then((frames) => {
          for (let i = 0; i < keys.length; i++) {
            const spr = frames[i];
            if (spr && keys[i]) this.sprites.stores[keys[i]] = spr;
          }
        })
      ),
      this.studio.convertRealisticGrid2x2(gtaStoresServiceSheetUrl, 96, 0.03).then((frames) => {
        const fallbackKeys = ['', 'convenience', 'gelateria', 'bookshop'];
        for (let i = 0; i < fallbackKeys.length; i++) {
          const k = fallbackKeys[i];
          if (k && frames[i] && !this.sprites.stores[k]) {
            this.sprites.stores[k] = frames[i];
          }
        }
      }),
      ...([
        [landmarksStraightCivicUrl, ['safehouse', 'reserve', 'ammunation', 'southport']],
        [landmarksStraightNightlifeUrl, ['club', 'underground', 'casino', 'carshop']],
      ] as Array<[string, string[]]>).map(([sheetUrl, keys]) =>
        this.studio.convertRealisticGrid2x2(sheetUrl, 128, 0.02).then((frames) => {
          for (let i = 0; i < keys.length; i++) {
            const spr = frames[i];
            if (spr && keys[i]) this.sprites.landmarks[keys[i]] = spr;
          }
        })
      ),
      this.studio.convertRealisticGrid2x2(landmarksStraightGaragesUrl, 112, 0.045).then((frames) => {
        if (frames[0]) this.sprites.landmarks.paintspray = frames[0];
        if (frames[1]) this.sprites.landmarks.eastgarage = frames[1];
        if (frames[2]) this.sprites.livingFurniture[4] = frames[2];
      }),
      this.studio.convertRealisticSingleUrl(bankFacadeTopdownUrl, 128, 0.03).then((spr) => {
        if (spr) this.sprites.landmarks.bank = spr;
      }),
      this.studio.convertRealisticSingleUrl(precinctFacadeTopdownUrl, 128, 0.03).then((spr) => {
        if (spr) this.sprites.landmarks.precinct = spr;
      }),
      this.studio.extractHorizontalWallStrips(interiorWallsSheetUrl, 64, 16).then((strips) => {
        const names = ['brick', 'plaster', 'marble', 'steel'];
        for (let i = 0; i < names.length; i++) {
          if (strips[i]) {
            this.sprites.wallStrips.horiz[names[i]] = strips[i];
            this.sprites.wallStrips.vert[names[i]] = rotateCanvas90(strips[i]);
          }
        }
      }),
      this.studio.convertRealisticGrid2x2(interiorArchSheetUrl, 64, 0.02).then((frames) => {
        for (let i = 0; i < 4; i++) {
          if (frames[i]) this.sprites.archProps[i] = frames[i];
        }
        if (frames[0]) this.sprites.archProps[4] = rotateCanvas90(frames[0]);
        if (frames[1]) this.sprites.archProps[5] = rotateCanvas90(frames[1]);
      }),
      this.studio.convertGrid2x2(interiorLivingSheetUrl, 64, false, 0.045).then((frames) => {
        for (let i = 0; i < 4; i++) {
          if (frames[i]) this.sprites.livingFurniture[i] = frames[i];
        }
      }),
      this.studio.convertGrid2x2(gtaParkingGroundTilesSheetUrl, 64, true, 0.015).then((f) => {
        this.sprites.groundTiles = f;
        if (f[0]) {
          // Rotate vertical double-bay parking tile 90deg and isolate one single stall interior (wheel stop near left curb, zero extra divider lines)
          const rot = rotateCanvas90(f[0]);
          const rw = rot.width;
          const rh = rot.height;
          const sx = Math.round(rw * 0.53);
          const sw = Math.max(8, rw - sx - 2);
          const sy = Math.round(rh * 0.19);
          const sh = Math.max(8, Math.round(rh * 0.28));
          const singleBay = document.createElement('canvas');
          singleBay.width = sw;
          singleBay.height = sh;
          const sctx = singleBay.getContext('2d')!;
          sctx.imageSmoothingEnabled = false;
          sctx.drawImage(rot, sx, sy, sw, sh, 0, 0, sw, sh);
          this.sprites.parkingStallHoriz = singleBay;
        }
      }),
      this.studio.convertGrid2x2(gtaParkParkingPropsSheetUrl, 64, false, 0.035).then((f) => {
        this.sprites.parkProps = f;
      }),
      this.studio.convertGrid2x2(gtaStreetTopdownSheetUrl, 64, false, 0.05).then((f) => {
        this.sprites.streetFixtures = f;
      }),
      this.studio.convertSheet(gtaBulletsFxSheetUrl, 4, 48).then((f) => {
        this.sprites.bullets = f;
      }),
      this.studio.convertGrid2x2(gtaInteriorFloorsSheetUrl, 64, true, 0.045).then((f) => {
        this.sprites.floors = f;
      }),
      this.studio.convertSheet(gtaInteriorFurnitureSheetUrl, 4, 64).then((f) => {
        this.sprites.furniture = f;
      }),
      this.studio.convertGrid2x2(gtaInteriorPropsSheetUrl, 64, false, 0.05).then((f) => {
        this.sprites.interiorProps = f;
      }),
      this.studio.convertGrid2x2(gtaInteriorPackASheetUrl, 64, false, 0.052).then((f) => {
        this.sprites.interiorPackA = f;
      }),
      this.studio.convertGrid2x2(gtaInteriorPackBSheetUrl, 64, false, 0.052).then((f) => {
        this.sprites.interiorPackB = f;
      }),
      this.studio.convertGrid2x2(gtaRoadSidewalkTilesSheetUrl, 64, true, 0.038).then((f) => {
        this.sprites.roadTiles = f;
        if (f[0]) this.sprites.roadHoriz = rotateCanvas90(f[0]);
      }),
      this.studio.convertGrid2x2(gtaBuildingExteriorsSheetUrl, 64, true, 0.045).then((f) => {
        this.sprites.exteriors = f.map((c) => trimDarkOuterMargin(c, 26));
      }),
      this.studio.convertSingleUrl(gtaAsphaltTileUrl, 64, true).then((c) => {
        this.sprites.asphalt = c;
      }),
      this.studio.convertSingleUrl(gtaBuildingRoofUrl, 64, false).then((c) => {
        this.sprites.roof = c;
      }),
    ]);

    this.sprites.vehicleWrecks = this.sprites.vehicles.map((c) => (c ? makeDarkenedWreck(c) : c));
    this.buildFurnitureCatalog();
    this.buildSharedPedAnimPool();
    this.rebuildVisualVariants();
    this.bakeBuildingExteriors();
    this.bakeCityCache();
    this.spritesReady = true;
    this.emitHudSnapshot(true);
  }

  private getBaseVehicleSprite(kind: VehicleKind): HTMLCanvasElement | null {
    const idx =
      kind === 'police'
        ? 1
        : kind === 'taxi'
          ? 2
          : kind === 'muscle'
            ? 3
            : kind === 'pickup'
              ? 4
              : kind === 'van'
                ? 5
                : kind === 'convertible'
                  ? 6
                  : kind === 'ambulance'
                    ? 7
                    : kind === 'moto'
                      ? 8
                      : kind === 'hatch'
                        ? 9
                        : kind === 'swat'
                          ? 10
                          : kind === 'limo'
                            ? 11
                            : kind === 'suv'
                              ? 12
                              : kind === 'lowrider'
                                ? 13
                                : kind === 'cargo'
                                  ? 14
                                  : 0;
    return this.sprites.vehicles[idx] || this.sprites.vehicles[0] || null;
  }

  private buildSharedPedAnimPool() {
    this.pedAnimPool.clear();
    const buildRolePool = (
      role: 'pedestrian' | 'worker' | 'cop' | 'gangster',
      bases: HTMLCanvasElement[],
      count: number
    ) => {
      const valid = bases.filter(Boolean);
      if (valid.length === 0) {
        this.pedPoolCounts[role] = 0;
        return;
      }
      for (let i = 0; i < count; i++) {
        const base = valid[i % valid.length];
        // Keep the first pass of distinct AI silhouettes unmodified; apply outfit/hair recolors on extended slots
        const sprite = i < valid.length ? base : recolorCharacterSprite(base, 101 + i * 43, role);
        this.pedAnimPool.set(`${role}:${i}`, buildCharacterAnimSet(sprite));
      }
      this.pedPoolCounts[role] = count;
    };

    buildRolePool('pedestrian', this.charBase.civilians, 48);
    buildRolePool('worker', [this.charBase.workers[0], this.charBase.workers[1], this.charBase.civilians[3]], 8);
    buildRolePool('cop', this.charBase.cops, 12);
    buildRolePool('gangster', this.charBase.gangsters, 12);
  }

  private assignUniquePedAnim(ped: PedestrianEntity, sequentialIdx?: number) {
    if (ped.kind === 'vinnie' || ped.kind === 'boss') return;
    const role: 'pedestrian' | 'worker' | 'cop' | 'gangster' =
      ped.kind === 'cop'
        ? 'cop'
        : ped.kind === 'gangster'
          ? 'gangster'
          : ped.roleTag === 'worker'
            ? 'worker'
            : 'pedestrian';
    const count = this.pedPoolCounts[role];
    if (count > 0) {
      const idx =
        sequentialIdx !== undefined
          ? sequentialIdx % count
          : Math.abs((ped.archetypeIndex ?? 0) + (ped.variantSeed ?? ped.id)) % count;
      ped.visualKey = `${role}:${idx}`;
    }
  }

  private getVehicleVariantPair(v: VehicleEntity): { sprite: HTMLCanvasElement; wreck: HTMLCanvasElement } | null {
    const cacheKey = `${v.kind}|${v.paintHex ?? 'base'}`;
    const existing = this.vehicleVariantCache.get(cacheKey);
    if (existing) return existing;
    const base = this.getBaseVehicleSprite(v.kind);
    if (!base) return null;
    let spr = base;
    if (v.paintHex && v.kind !== 'police' && v.kind !== 'ambulance' && v.kind !== 'swat' && v.kind !== 'cargo' && v.kind !== 'taxi') {
      spr = recolorVehicleSprite(base, v.paintHex);
    } else if (v.paintHex && v.kind === 'police') {
      spr = recolorVehicleSprite(base, v.paintHex, v.paintHex);
    }
    const pair = { sprite: spr, wreck: makeDarkenedWreck(spr) };
    this.vehicleVariantCache.set(cacheKey, pair);
    return pair;
  }

  private rebuildVisualVariants() {
    const roleCursor: Record<'pedestrian' | 'worker' | 'cop' | 'gangster', number> = {
      pedestrian: 0,
      worker: 0,
      cop: 0,
      gangster: 0,
    };
    for (const p of this.pedestrians) {
      if (p.kind === 'vinnie' || p.kind === 'boss') continue;
      const role: 'pedestrian' | 'worker' | 'cop' | 'gangster' =
        p.kind === 'cop'
          ? 'cop'
          : p.kind === 'gangster'
            ? 'gangster'
            : p.roleTag === 'worker'
              ? 'worker'
              : 'pedestrian';
      this.assignUniquePedAnim(p, roleCursor[role]++);
    }
    for (const v of this.vehicles) {
      this.getVehicleVariantPair(v);
    }
  }

  private buildFurnitureCatalog() {
    const f = this.sprites.furniture; // [counter, pokerTable, vault, gunRack]
    const p = this.sprites.interiorProps; // [sofa, desk, door, lift]
    const pa = this.sprites.interiorPackA; // [poolTable, djBooth, rouletteTable, jailCell]
    const pb = this.sprites.interiorPackB; // [slotMachines, displayCase, coffeeTable, garageBench]
    const crate = this.sprites.props[3];
    const cat: Record<string, HTMLCanvasElement> = {};

    if (f[0]) {
      cat.counter = f[0];
      cat.counterSteel = tintFurnitureSprite(f[0], '#64748b', 0.45);
      cat.counterNeon = tintFurnitureSprite(f[0], '#a855f7', 1.15);
      cat.counterMarble = tintFurnitureSprite(f[0], '#cbd5e1', 0.25);
      cat.counterGold = tintFurnitureSprite(f[0], '#eab308', 1.05);
      cat.counterBlue = tintFurnitureSprite(f[0], '#3b82f6', 0.9);
      cat.counterBronze = tintFurnitureSprite(f[0], '#b45309', 0.95);
      cat.counterCyan = tintFurnitureSprite(f[0], '#06b6d4', 1.1);
      cat.counterRust = tintFurnitureSprite(f[0], '#78716c', 0.55);
    }
    if (f[1]) {
      cat.pokerTable = f[1];
      cat.pokerTableRed = tintFurnitureSprite(f[1], '#dc2626', 1.05);
    }
    if (f[2]) {
      cat.vault = f[2];
      cat.vaultFederal = tintFurnitureSprite(f[2], '#d97706', 0.85);
    }
    if (f[3]) cat.gunRack = f[3];

    if (p[0]) {
      cat.sofa = p[0];
      cat.sofaTeal = tintFurnitureSprite(p[0], '#0d9488', 1.0);
      cat.sofaPurple = tintFurnitureSprite(p[0], '#9333ea', 1.1);
      cat.sofaGold = tintFurnitureSprite(p[0], '#ca8a04', 0.95);
    }
    if (p[1]) {
      cat.desk = p[1];
      cat.deskSteel = tintFurnitureSprite(p[1], '#64748b', 0.45);
    }
    if (p[3]) cat.lift = p[3];

    if (pa[0]) {
      cat.poolTable = pa[0];
      cat.poolTableBlue = tintFurnitureSprite(pa[0], '#2563eb', 1.05);
    }
    if (pa[1]) {
      cat.djBooth = pa[1];
      cat.djBoothCyan = tintFurnitureSprite(pa[1], '#06b6d4', 1.1);
    }
    if (pa[2]) cat.rouletteTable = pa[2];
    if (pa[3]) cat.jailCell = pa[3];

    if (pb[0]) {
      cat.slotMachines = pb[0];
      cat.slotMachinesCyan = tintFurnitureSprite(pb[0], '#22d3ee', 1.1);
    }
    if (pb[1]) {
      cat.displayCase = pb[1];
      cat.displayJewelry = tintFurnitureSprite(pb[1], '#fbbf24', 0.9);
      cat.displayBullion = tintFurnitureSprite(pb[1], '#f97316', 0.85);
    }
    if (pb[2]) {
      cat.coffeeTable = pb[2];
      cat.coffeeTableSlate = tintFurnitureSprite(pb[2], '#64748b', 0.5);
      cat.coffeeTableGold = tintFurnitureSprite(pb[2], '#eab308', 0.85);
      cat.coffeeTableGarage = tintFurnitureSprite(pb[2], '#10b981', 0.75);
    }
    if (pb[3]) {
      cat.garageBench = pb[3];
      cat.garageBenchBlue = tintFurnitureSprite(pb[3], '#3b82f6', 0.95);
    }

    const conv = this.sprites.vehicles[6];
    const musc = this.sprites.vehicles[3];
    if (conv) cat.showroomCar = recolorVehicleSprite(conv, '#fbbf24');
    if (musc) cat.showroomCarRed = recolorVehicleSprite(musc, '#a855f7');

    if (crate) {
      cat.crate = crate;
      cat.crateWood = tintFurnitureSprite(crate, '#b45309', 0.9);
      cat.crateGold = tintFurnitureSprite(crate, '#facc15', 1.1);
      cat.crateMetal = tintFurnitureSprite(crate, '#64748b', 0.4);
      cat.crateGarage = tintFurnitureSprite(crate, '#10b981', 0.85);
    }

    const lf = this.sprites.livingFurniture; // [bed, diningTable, kitchen, retailShelf, rug]
    if (lf[0]) cat.bed = lf[0];
    if (lf[1]) cat.diningTable = lf[1];
    if (lf[2]) cat.kitchen = lf[2];
    if (lf[3]) cat.retailShelf = lf[3];
    if (lf[4]) cat.rug = lf[4];

    this.furnitureSprites = cat;
  }

  private hashId(id: string): number {
    let h = 0;
    for (let i = 0; i < id.length; i++) {
      h = (h * 31 + id.charCodeAt(i)) >>> 0;
    }
    return h;
  }

  /**
   * Pre-bakes:
   * 1) `buildingRoofSprites`: tightly fitted 2.5D exterior roof/facade over `wall = getBuildingWallRect(b)`
   *    (transparent outer margins so the walkable lawn/apron/3D steps underneath on cityCacheCanvas stay clear!)
   * 2) `buildingInteriorSprites`: furnished cutaway interior (floor, furniture, walls, open swung door)
   *    for EVERY building in the city (houses, neighborhood stores, AND landmarks!).
   */
  private bakeBuildingExteriors() {
    if (typeof document === 'undefined') return;
    this.buildingRoofSprites.clear();
    this.buildingClosedRoofSprites.clear();
    this.buildingInteriorSprites.clear();

    const roofTerracotta = this.sprites.exteriors[0] || this.sprites.roof || null;
    const roofMarble = this.sprites.exteriors[1] || this.sprites.roof || null;
    const roofNeon = this.sprites.exteriors[2] || this.sprites.roof || null;
    const roofGarage = this.sprites.exteriors[3] || this.sprites.roof || null;
    const brickTile = this.sprites.roadTiles[3] || null;

    const pickExteriorBase = (id: string, kind: string): HTMLCanvasElement | null => {
      if (id === 'safehouse') return roofTerracotta;
      if (id === 'bank') return roofMarble;
      if (id === 'reserve') return roofMarble ? tintFurnitureSprite(roofMarble, '#d97706', 0.45) : null;
      if (id === 'casino') return roofMarble ? tintFurnitureSprite(roofMarble, '#dc2626', 0.4) : null;
      if (id === 'club') return roofNeon;
      if (id === 'underground') return roofNeon ? tintFurnitureSprite(roofNeon, '#a855f7', 0.5) : null;
      if (id === 'ammunation') return roofNeon ? tintFurnitureSprite(roofNeon, '#38bdf8', 0.55) : null;
      if (id === 'precinct') return roofNeon ? tintFurnitureSprite(roofNeon, '#2563eb', 0.6) : null;
      if (id === 'paintspray') return roofGarage;
      if (id === 'eastgarage') return roofGarage ? tintFurnitureSprite(roofGarage, '#10b981', 0.45) : null;
      if (id === 'carshop') return roofGarage ? tintFurnitureSprite(roofGarage, '#ef4444', 0.45) : null;
      if (id === 'southport') return roofTerracotta ? tintFurnitureSprite(roofTerracotta, '#0284c7', 0.45) : null;
      return kind === 'bank' ? roofMarble : kind === 'club' ? roofNeon : kind === 'spray' ? roofGarage : roofTerracotta;
    };

    const drawBuildingPlaque = (targetCtx: CanvasRenderingContext2D, b: CityBuilding, wallW: number) => {
      if (!b.openInterior && b.kind !== 'store') return;
      const signText = b.name.toUpperCase();
      const maxSignW = Math.max(40, wallW - 10);
      const charW = b.openInterior ? 6.5 : 5.5;
      const signW = Math.min(maxSignW, Math.round(signText.length * charW + 10));
      const signX = Math.round((wallW - signW) * 0.5);
      const signY = 2;
      const signH = b.openInterior ? 13 : 11;
      targetCtx.fillStyle = 'rgba(6, 10, 20, 0.86)';
      targetCtx.fillRect(signX, signY, signW, signH);
      targetCtx.strokeStyle = b.accent;
      targetCtx.lineWidth = 1.25;
      targetCtx.strokeRect(signX, signY, signW, signH);
      const scale = b.openInterior ? (signText.length * 6 + 10 > maxSignW ? 0.72 : 0.84) : 0.68;
      drawPixelText(targetCtx, signText, wallW * 0.5, signY + (b.openInterior ? 3.5 : 3), scale, '#f8fafc', '#05070c', 'center');
    };

    const getClosedDoorSpecForBuilding = (
      b: CityBuilding
    ): { xCenterPct: number; wPct: number; yTopPct: number; yBotPct: number; style: ClosedDoorStyle } | null => {
      if (b.id === 'safehouse' || b.id === 'paintspray' || b.id === 'eastgarage' || b.id === 'southport') {
        return null;
      }
      if (b.kind === 'house') {
        const arch = getHouseArchetype(b);
        if (arch === 'l_villa') return { xCenterPct: 0.68, wPct: 0.16, yTopPct: 0.54, yBotPct: 0.68, style: 'wood' };
        if (arch === 'sobrado_2floor') return { xCenterPct: 0.50, wPct: 0.18, yTopPct: 0.76, yBotPct: 0.92, style: 'wood' };
        if (arch === 'coastal_deck') return { xCenterPct: 0.33, wPct: 0.15, yTopPct: 0.56, yBotPct: 0.68, style: 'wood' };
        return { xCenterPct: 0.50, wPct: 0.16, yTopPct: 0.50, yBotPct: 0.64, style: 'wood' };
      }
      if (!b.openInterior && b.kind === 'store') {
        const theme = getStoreSpriteTheme(b.id, b.name);
        if (theme === 'autorepair') return { xCenterPct: 0.36, wPct: 0.36, yTopPct: 0.62, yBotPct: 0.94, style: 'steel' };
        if (theme === 'florist') return { xCenterPct: 0.40, wPct: 0.18, yTopPct: 0.68, yBotPct: 0.90, style: 'wood' };
        if (theme === 'cafe') return { xCenterPct: 0.43, wPct: 0.18, yTopPct: 0.70, yBotPct: 0.94, style: 'glass' };
        if (theme === 'fishmarket') return { xCenterPct: 0.54, wPct: 0.16, yTopPct: 0.70, yBotPct: 0.90, style: 'wood' };
        if (theme === 'jewelry') return { xCenterPct: 0.50, wPct: 0.22, yTopPct: 0.70, yBotPct: 0.94, style: 'gold' };
        if (theme === 'bakery' || theme === 'pizzeria' || theme === 'barber') {
          return { xCenterPct: 0.50, wPct: 0.18, yTopPct: 0.70, yBotPct: 0.94, style: 'wood' };
        }
        return { xCenterPct: 0.50, wPct: 0.20, yTopPct: 0.70, yBotPct: 0.94, style: 'glass' };
      }
      const lm = getLandmarkExteriorKey(b.id);
      if (lm === 'ammunation') return { xCenterPct: 0.50, wPct: 0.24, yTopPct: 0.72, yBotPct: 0.94, style: 'glass' };
      if (lm === 'reserve') return { xCenterPct: 0.50, wPct: 0.19, yTopPct: 0.66, yBotPct: 0.89, style: 'gold' };
      if (lm === 'club') return { xCenterPct: 0.48, wPct: 0.21, yTopPct: 0.64, yBotPct: 0.90, style: 'glass' };
      if (lm === 'underground') return { xCenterPct: 0.50, wPct: 0.24, yTopPct: 0.65, yBotPct: 0.93, style: 'steel' };
      if (lm === 'casino') return { xCenterPct: 0.50, wPct: 0.19, yTopPct: 0.68, yBotPct: 0.90, style: 'gold' };
      if (lm === 'carshop') return { xCenterPct: 0.56, wPct: 0.18, yTopPct: 0.74, yBotPct: 0.94, style: 'glass' };
      return null;
    };

    for (const b of CITY_BUILDINGS) {
      const wall = getBuildingWallRect(b);
      const wt = getBuildingWallThickness(b);

      // ---------------------------------------------------------------------
      // A. Exterior Roof / Structure Sprite (strictly sized to wall.w x wall.h)
      // ---------------------------------------------------------------------
      const canvas = document.createElement('canvas');
      canvas.width = wall.w;
      canvas.height = wall.h;
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = false;

      let sourceFacadeSpr: HTMLCanvasElement | null = null;
      let padTop = 0;

      if (b.kind === 'house') {
        const arch = getHouseArchetype(b);
        const houseIdx =
          arch === 'l_villa' ? 0 : arch === 'sobrado_2floor' ? 1 : arch === 'coastal_deck' ? 2 : 3;
        const houseSpr = this.sprites.houses[houseIdx] || null;
        if (houseSpr) {
          sourceFacadeSpr = houseSpr;
          ctx.drawImage(houseSpr, 0, 0, wall.w, wall.h);
        } else if (roofTerracotta) {
          ctx.drawImage(roofTerracotta, 0, 0, wall.w, wall.h);
        }
      } else if (!b.openInterior && b.kind === 'store') {
        const theme = getStoreSpriteTheme(b.id, b.name);
        const storeSpr = this.sprites.stores[theme] || null;
        if (storeSpr) {
          sourceFacadeSpr = storeSpr;
          ctx.drawImage(storeSpr, 0, 0, wall.w, wall.h);
        } else if (roofTerracotta) {
          ctx.drawImage(roofTerracotta, 0, 0, wall.w, wall.h);
        }
      } else {
        const landmarkKey = getLandmarkExteriorKey(b.id);
        const landmarkSpr = landmarkKey ? this.sprites.landmarks[landmarkKey] || null : null;
        if (landmarkSpr) {
          sourceFacadeSpr = landmarkSpr;
          padTop = b.id === 'bank' || b.id === 'precinct' ? 12 : 0;
          ctx.drawImage(landmarkSpr, 0, padTop, wall.w, Math.max(48, wall.h - padTop));
        } else {
          const baseSpr = pickExteriorBase(b.id, b.kind);
          if (baseSpr) {
            ctx.drawImage(baseSpr, 2, 2, wall.w - 4, wall.h - 4);
          } else {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(4, 4, wall.w - 8, wall.h - 8);
          }
          ctx.strokeStyle = b.accent;
          ctx.lineWidth = 2;
          ctx.strokeRect(2, 2, wall.w - 4, wall.h - 4);
        }
      }

      drawBuildingPlaque(ctx, b, wall.w);
      this.buildingRoofSprites.set(b.id, canvas);

      // Bake seamlessly matching closed-door facade sprite (identical bounds/padTop & plaque)
      if (sourceFacadeSpr) {
        let closedSource: HTMLCanvasElement | null = null;
        if (b.id === 'bank') {
          closedSource = synthesizeClosedBankDoorSprite(sourceFacadeSpr);
        } else if (b.id === 'precinct') {
          closedSource = synthesizeClosedPrecinctDoorSprite(sourceFacadeSpr);
        } else {
          const doorSpec = getClosedDoorSpecForBuilding(b);
          if (doorSpec) {
            closedSource = synthesizeClosedDoorSprite(sourceFacadeSpr, doorSpec);
          }
        }
        if (closedSource) {
          const closedCanvas = document.createElement('canvas');
          closedCanvas.width = wall.w;
          closedCanvas.height = wall.h;
          const cctx = closedCanvas.getContext('2d')!;
          cctx.imageSmoothingEnabled = false;
          cctx.drawImage(closedSource, 0, padTop, wall.w, Math.max(48, wall.h - padTop));
          drawBuildingPlaque(cctx, b, wall.w);
          this.buildingClosedRoofSprites.set(b.id, closedCanvas);
        }
      }

      // ---------------------------------------------------------------------
      // B. Cutaway Interior Sprites (1:1 walls, pixel windows, rooms & 2nd floors)
      // ---------------------------------------------------------------------
      const floorKind = getBuildingFloorKind(b);
      let floorSpr: HTMLCanvasElement | null = null;
      if (floorKind === 'marble') floorSpr = this.sprites.floors[0] || null;
      else if (floorKind === 'wood') floorSpr = this.sprites.floors[1] || null;
      else if (floorKind === 'club') floorSpr = this.sprites.floors[2] || null;
      else if (floorKind === 'casino') floorSpr = this.sprites.floors[3] || null;
      else if (floorKind === 'brick') {
        const baseTile = this.sprites.floors[0] || this.sprites.floors[1] || brickTile;
        floorSpr = baseTile ? tintFurnitureSprite(baseTile, '#475569', 0.45) : null;
      }

      const wallMat = getBuildingWallMaterial(b);
      const hWallStrip = this.sprites.wallStrips.horiz[wallMat] || null;
      const vWallStrip = this.sprites.wallStrips.vert[wallMat] || null;
      const winStyle = getBuildingWindowStyle(b);
      const hWinSpr = this.sprites.archProps[winStyle === 'store' ? 1 : 0] || null;
      const vWinSpr = this.sprites.archProps[winStyle === 'store' ? 5 : 4] || null;

      const floorsToBake: Array<1 | 2> = buildingHasSecondFloor(b) ? [1, 2] : [1];
      for (const fl of floorsToBake) {
        const bp = getBuildingBlueprint(b, fl);
        const ic = document.createElement('canvas');
        ic.width = wall.w;
        ic.height = wall.h;
        const ictx = ic.getContext('2d')!;
        ictx.imageSmoothingEnabled = false;

        // Paint dark slate rooftop cornice backing on Floor 2 so inset rooms never expose yard grass underneath
        if (fl === 2) {
          ictx.fillStyle = '#0f131c';
          ictx.fillRect(0, 0, wall.w, wall.h);
          ictx.fillStyle = '#1e2433';
          ictx.fillRect(2, 2, wall.w - 4, wall.h - 4);
          ictx.strokeStyle = '#334155';
          ictx.lineWidth = 1;
          ictx.strokeRect(2.5, 2.5, wall.w - 5, wall.h - 5);
        }

        // 1) Floor clipped strictly to roomRects (respects irregular L/U/deck silhouettes & 2nd floor dormers!)
        ictx.save();
        ictx.beginPath();
        for (const r of bp.roomRects) {
          ictx.rect(r.x - wall.x + 1, r.y - wall.y + 1, Math.max(4, r.w - 2), Math.max(4, r.h - 2));
        }
        ictx.clip();
        if (floorSpr) {
          const pat = ictx.createPattern(floorSpr, 'repeat');
          if (pat) {
            ictx.fillStyle = pat;
            ictx.fillRect(0, 0, wall.w, wall.h);
          }
        } else {
          ictx.fillStyle = '#242c3a';
          ictx.fillRect(0, 0, wall.w, wall.h);
          if (this.sprites.asphalt) {
            ictx.save();
            ictx.globalAlpha = 0.25;
            const apat = ictx.createPattern(this.sprites.asphalt, 'repeat');
            if (apat) {
              ictx.fillStyle = apat;
              ictx.fillRect(0, 0, wall.w, wall.h);
            }
            ictx.restore();
          }
          ictx.fillStyle = 'rgba(250, 204, 21, 0.22)';
          ictx.fillRect(28, 28, wall.w - 56, 7);
          ictx.fillRect(28, wall.h - 35, wall.w - 56, 7);
        }

        // Subtle north wall interior shadow rim per room
        ictx.fillStyle = 'rgba(5, 8, 16, 0.26)';
        for (const r of bp.roomRects) {
          ictx.fillRect(r.x - wall.x + wt, r.y - wall.y + wt, Math.max(4, r.w - wt * 2), 6);
        }
        ictx.restore();

        // 2) Furniture (rugs & lifts drawn underneath solid tables/beds/counters)
        const sortedFurniture = [...bp.furniture].sort((a, c) =>
          a.solid === c.solid ? 0 : a.solid ? 1 : -1
        );
        for (const f of sortedFurniture) {
          const spr = this.furnitureSprites[f.kind] || null;
          const fx = f.x - wall.x;
          const fy = f.y - wall.y;
          if (f.solid) {
            ictx.fillStyle = 'rgba(0, 0, 0, 0.28)';
            ictx.beginPath();
            ictx.ellipse(fx + 2, fy + 2, f.w * 0.44, f.h * 0.42, 0, 0, Math.PI * 2);
            ictx.fill();
          }
          if (spr) {
            ictx.drawImage(spr, Math.round(fx - f.w * 0.5), Math.round(fy - f.h * 0.5), f.w, f.h);
          } else {
            ictx.fillStyle = f.kind.includes('vault') ? '#cbd5e1' : '#78350f';
            ictx.fillRect(Math.round(fx - f.w * 0.5), Math.round(fy - f.h * 0.5), f.w, f.h);
          }
        }

        // 3) Staircase between 1º and 2º andar
        if (bp.stairs) {
          const stx = bp.stairs.x - wall.x;
          const sty = bp.stairs.y - wall.y;
          const stSpr = this.sprites.archProps[bp.stairs.direction === 'up' ? 2 : 3] || null;
          ictx.fillStyle = 'rgba(2, 6, 23, 0.42)';
          ictx.fillRect(stx - 1, sty - 1, bp.stairs.w + 2, bp.stairs.h + 2);
          if (stSpr) {
            ictx.drawImage(stSpr, stx, sty, bp.stairs.w, bp.stairs.h);
          } else {
            ictx.fillStyle = '#78350f';
            ictx.fillRect(stx, sty, bp.stairs.w, bp.stairs.h);
            ictx.fillStyle = '#cbd5e1';
            for (let sy = sty + 3; sy < sty + bp.stairs.h - 2; sy += 5) {
              ictx.fillRect(stx + 2, sy, bp.stairs.w - 4, 2);
            }
          }
          drawPixelText(
            ictx,
            bp.stairs.direction === 'up' ? '2F' : '1F',
            stx + bp.stairs.w * 0.5,
            sty + bp.stairs.h - 8,
            0.78,
            bp.stairs.direction === 'up' ? '#22d3ee' : '#fbbf24',
            '#05070c',
            'center'
          );
        }

        if (fl === 1 && b.pad) {
          drawPixelText(ictx, b.pad.label, b.pad.x - wall.x, b.pad.y - wall.y - 4, 1.15, '#ffffff', '#05070c', 'center');
        }

        // 4) Pixel-art textured solid cutaway wall segments
        for (const r of bp.wallRects) {
          if (!r.isWall) continue;
          const rx = r.x - wall.x;
          const ry = r.y - wall.y;
          const isHorizWall = r.w >= r.h;
          const strip = isHorizWall ? hWallStrip : vWallStrip;
          ictx.fillStyle = '#0f172a';
          ictx.fillRect(rx, ry, r.w, r.h);
          if (strip) {
            ictx.save();
            ictx.beginPath();
            ictx.rect(rx + 1, ry + 1, Math.max(1, r.w - 2), Math.max(1, r.h - 2));
            ictx.clip();
            const pat = ictx.createPattern(strip, 'repeat');
            if (pat) {
              ictx.translate(rx, ry);
              ictx.fillStyle = pat;
              ictx.fillRect(0, 0, r.w, r.h);
            }
            ictx.restore();
          } else {
            ictx.fillStyle = '#64748b';
            ictx.fillRect(rx + 1, ry + 1, Math.max(1, r.w - 2), Math.max(1, r.h - 2));
            ictx.fillStyle = '#334155';
            ictx.fillRect(rx + 3, ry + 3, Math.max(1, r.w - 6), Math.max(1, r.h - 6));
          }
        }

        // 5) Pixel-art Windows matching exterior facade 1:1
        for (const w of bp.windows) {
          const wx = w.x - wall.x;
          const wy = w.y - wall.y;
          const isVertWin = w.side === 'east' || w.side === 'west';
          const wSpr = isVertWin ? vWinSpr : hWinSpr;
          ictx.fillStyle = '#090d16';
          ictx.fillRect(wx, wy, w.w, w.h);
          if (wSpr) {
            const tileSpan = isVertWin ? Math.max(12, Math.round(w.w * 2)) : Math.max(14, Math.round(w.h * 2));
            if (!isVertWin) {
              const count = Math.max(1, Math.round(w.w / tileSpan));
              const segW = w.w / count;
              for (let k = 0; k < count; k++) {
                ictx.drawImage(wSpr, Math.round(wx + k * segW), wy, Math.ceil(segW), w.h);
              }
            } else {
              const count = Math.max(1, Math.round(w.h / tileSpan));
              const segH = w.h / count;
              for (let k = 0; k < count; k++) {
                ictx.drawImage(wSpr, wx, Math.round(wy + k * segH), w.w, Math.ceil(segH));
              }
            }
          } else {
            ictx.fillStyle = '#7dd3fc';
            ictx.fillRect(wx + 2, wy + 2, Math.max(2, w.w - 4), Math.max(2, w.h - 4));
          }
        }

        // 6) Clean real interior doorway thresholds & swung door leaves (no glowing bars or dashed lines)
        for (const d of bp.doorways) {
          const dx = d.x - wall.x;
          const dy = d.y - wall.y;
          ictx.fillStyle = b.kind === 'house' || b.id === 'safehouse' ? '#7c5338' : '#64748b';
          ictx.fillRect(dx, dy, d.w, d.h);
          ictx.fillStyle = '#1e293b';
          if (d.side === 'north' || d.side === 'south') {
            ictx.fillRect(dx, dy, 2, d.h);
            ictx.fillRect(dx + d.w - 2, dy, 2, d.h);
            if (d.w <= 82) {
              const swingLen = Math.min(18, Math.round(d.w * 0.42));
              ictx.fillStyle = b.kind === 'house' || b.id === 'safehouse' ? '#78350f' : '#94a3b8';
              ictx.fillRect(dx + 2, d.side === 'south' ? dy - swingLen : dy + d.h, 3, swingLen);
            }
          } else {
            ictx.fillRect(dx, dy, d.w, 2);
            ictx.fillRect(dx, dy + d.h - 2, d.w, 2);
            if (d.h <= 82) {
              const swingLen = Math.min(18, Math.round(d.h * 0.42));
              ictx.fillStyle = '#94a3b8';
              ictx.fillRect(d.side === 'east' ? dx - swingLen : dx + d.w, dy + 2, swingLen, 3);
            }
          }
        }

        this.buildingInteriorSprites.set(`${b.id}:${fl}`, ic);
      }
    }
  }

  /**
   * Pre-renders the entire 2400x1800 static city using non-grid avenues, T-junctions,
   * merged parks, cobblestone plazas, parking lots, sidewalks, and cutaway building interiors.
   */
  private bakeCityCache() {
    if (typeof document === 'undefined') return;
    if (!this.cityCacheCanvas) {
      this.cityCacheCanvas = document.createElement('canvas');
      this.cityCacheCanvas.width = CITY_W;
      this.cityCacheCanvas.height = CITY_H;
    }
    const ctx = this.cityCacheCanvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    const roadVert = this.sprites.roadTiles[0] || null;
    const roadInter = this.sprites.roadTiles[1] || null;
    const sidewalkTile = this.sprites.roadTiles[2] || null;
    const brickTile = this.sprites.roadTiles[3] || null;
    const roadHoriz = this.sprites.roadHoriz;

    // 1. Base City Ground (Pixel-Art Asphalt + Sidewalk Substrate)
    ctx.fillStyle = '#18202c';
    ctx.fillRect(0, 0, CITY_W, CITY_H);
    if (this.sprites.asphalt) {
      ctx.save();
      ctx.globalAlpha = 0.34;
      const pat = ctx.createPattern(this.sprites.asphalt, 'repeat');
      if (pat) {
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, CITY_W, CITY_H);
      }
      ctx.restore();
    }

    // 2. Non-Grid Active Road Segments, Continuous Avenues, T-Junctions & Corner Bends
    const halfRoad = ROAD_WIDTH * 0.5;
    if (roadVert && roadHoriz && roadInter) {
      for (const a of ROAD_NODES) {
        for (const bIdx of a.neighbors) {
          if (bIdx <= a.index) continue;
          const b = ROAD_NODES[bIdx];
          if (a.row === b.row) {
            const x0 = Math.min(a.x, b.x) + halfRoad;
            const x1 = Math.max(a.x, b.x) - halfRoad;
            const y0 = a.y - halfRoad;
            if (x1 > x0) {
              ctx.save();
              ctx.beginPath();
              ctx.rect(x0, y0, x1 - x0, ROAD_WIDTH);
              ctx.clip();
              for (let tx = x0; tx < x1; tx += ROAD_WIDTH) {
                ctx.drawImage(roadHoriz, tx, y0, ROAD_WIDTH, ROAD_WIDTH);
              }
              ctx.restore();
            }
          } else {
            const y0 = Math.min(a.y, b.y) + halfRoad;
            const y1 = Math.max(a.y, b.y) - halfRoad;
            const x0 = a.x - halfRoad;
            if (y1 > y0) {
              ctx.save();
              ctx.beginPath();
              ctx.rect(x0, y0, ROAD_WIDTH, y1 - y0);
              ctx.clip();
              for (let ty = y0; ty < y1; ty += ROAD_WIDTH) {
                ctx.drawImage(roadVert, x0, ty, ROAD_WIDTH, ROAD_WIDTH);
              }
              ctx.restore();
            }
          }
        }
      }

      // Draw each RoadNode cleanly based on its active neighbors (no dead-end crosswalks into parks!)
      for (const node of ROAD_NODES) {
        const nx = node.x - halfRoad;
        const ny = node.y - halfRoad;
        const hasN = node.neighbors.some((ni) => ROAD_NODES[ni].row < node.row);
        const hasS = node.neighbors.some((ni) => ROAD_NODES[ni].row > node.row);
        const hasW = node.neighbors.some((ni) => ROAD_NODES[ni].col < node.col);
        const hasE = node.neighbors.some((ni) => ROAD_NODES[ni].col > node.col);

        if (node.neighbors.length >= 3) {
          ctx.drawImage(roadInter, nx, ny, ROAD_WIDTH, ROAD_WIDTH);
          // Mask closed leg crosswalk on T-junctions so crosswalks never face a plaza/park wall
          const maskW = Math.round(ROAD_WIDTH * 0.18);
          ctx.fillStyle = '#1b2432';
          if (!hasN) {
            ctx.fillRect(nx + 4, ny, ROAD_WIDTH - 8, maskW);
            ctx.fillStyle = '#475569';
            ctx.fillRect(nx, ny, ROAD_WIDTH, 3);
            ctx.fillStyle = '#1b2432';
          }
          if (!hasS) {
            ctx.fillRect(nx + 4, ny + ROAD_WIDTH - maskW, ROAD_WIDTH - 8, maskW);
            ctx.fillStyle = '#475569';
            ctx.fillRect(nx, ny + ROAD_WIDTH - 3, ROAD_WIDTH, 3);
            ctx.fillStyle = '#1b2432';
          }
          if (!hasW) {
            ctx.fillRect(nx, ny + 4, maskW, ROAD_WIDTH - 8);
            ctx.fillStyle = '#475569';
            ctx.fillRect(nx, ny, 3, ROAD_WIDTH);
            ctx.fillStyle = '#1b2432';
          }
          if (!hasE) {
            ctx.fillRect(nx + ROAD_WIDTH - maskW, ny + 4, maskW, ROAD_WIDTH - 8);
            ctx.fillStyle = '#475569';
            ctx.fillRect(nx + ROAD_WIDTH - 3, ny, 3, ROAD_WIDTH);
          }
        } else if (hasE && hasW && !hasN && !hasS) {
          ctx.drawImage(roadHoriz, nx, ny, ROAD_WIDTH, ROAD_WIDTH);
        } else if (hasN && hasS && !hasE && !hasW) {
          ctx.drawImage(roadVert, nx, ny, ROAD_WIDTH, ROAD_WIDTH);
        } else {
          // 90-degree outer/inner corner turn with smooth curved yellow center stripe
          ctx.fillStyle = '#1b2432';
          ctx.fillRect(nx, ny, ROAD_WIDTH, ROAD_WIDTH);
          if (this.sprites.asphalt) {
            ctx.save();
            ctx.globalAlpha = 0.25;
            ctx.drawImage(this.sprites.asphalt, nx, ny, ROAD_WIDTH, ROAD_WIDTH);
            ctx.restore();
          }
          ctx.fillStyle = '#475569';
          if (!hasN) ctx.fillRect(nx, ny, ROAD_WIDTH, 3);
          if (!hasS) ctx.fillRect(nx, ny + ROAD_WIDTH - 3, ROAD_WIDTH, 3);
          if (!hasW) ctx.fillRect(nx, ny, 3, ROAD_WIDTH);
          if (!hasE) ctx.fillRect(nx + ROAD_WIDTH - 3, ny, 3, ROAD_WIDTH);

          // Curved yellow dashed lane divider joining the two active arms
          const arcCx = hasE ? nx + ROAD_WIDTH : nx;
          const arcCy = hasS ? ny + ROAD_WIDTH : ny;
          let a0 = 0;
          let a1 = Math.PI * 0.5;
          if (hasS && hasE) { a0 = Math.PI; a1 = Math.PI * 1.5; }
          else if (hasS && hasW) { a0 = Math.PI * 1.5; a1 = Math.PI * 2; }
          else if (hasN && hasW) { a0 = 0; a1 = Math.PI * 0.5; }
          else if (hasN && hasE) { a0 = Math.PI * 0.5; a1 = Math.PI; }
          ctx.save();
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
          ctx.lineWidth = 2;
          ctx.setLineDash([8, 8]);
          ctx.beginPath();
          ctx.arc(arcCx, arcCy, halfRoad, a0, a1);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // 3. Pixel-Art Sidewalks with 3D Concrete Curbs + Merged District Parks, Plazas & Parking Lots
    const sidewalkPat = sidewalkTile ? ctx.createPattern(sidewalkTile, 'repeat') : null;
    for (const blk of CITY_BLOCKS) {
      const sx = blk.x - 38;
      const sy = blk.y - 38;
      const sw = blk.w + 76;
      const sh = blk.h + 76;
      // Gutter shadow beneath sidewalk curb on asphalt edges
      ctx.fillStyle = 'rgba(2, 6, 14, 0.55)';
      ctx.fillRect(sx - 3, sy - 3, sw + 8, sh + 8);
      if (sidewalkPat) {
        ctx.save();
        ctx.fillStyle = sidewalkPat;
        ctx.fillRect(sx, sy, sw, sh);
        ctx.restore();
      } else {
        ctx.fillStyle = '#475569';
        ctx.fillRect(sx, sy, sw, sh);
      }
      // Crisp 3D concrete curb bevel (sunlit top/left edge, shaded bottom/right lip)
      ctx.fillStyle = 'rgba(226, 232, 240, 0.36)';
      ctx.fillRect(sx, sy, sw, 2);
      ctx.fillRect(sx, sy, 2, sh);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.fillRect(sx, sy + sh - 3, sw, 3);
      ctx.fillRect(sx + sw - 3, sy, 3, sh);
    }

    // 3B. Merged Non-Grid Urban Districts (Parks, Pedestrian Promenades, Plazas & Car-Proportional Parking Lots)
    const grassTile = this.sprites.groundTiles[1] || null;
    const cobbleTile = this.sprites.groundTiles[2] || null;
    const flagstoneTile = this.sprites.groundTiles[3] || null;
    const stallHoriz = this.sprites.parkingStallHoriz;
    const fountainProp = this.sprites.parkProps[0] || null;
    const boothProp = this.sprites.parkProps[1] || null;
    const patioUmbrellaProp = this.sprites.parkProps[2] || null;
    const gardenHedgeProp = this.sprites.parkProps[3] || null;

    const grassPat = grassTile ? ctx.createPattern(grassTile, 'repeat') : null;
    const cobblePat = cobbleTile ? ctx.createPattern(cobbleTile, 'repeat') : null;
    const flagstonePat = flagstoneTile ? ctx.createPattern(flagstoneTile, 'repeat') : null;

    for (const pz of CITY_PARK_ZONES) {
      ctx.save();
      if (pz.kind === 'park-walkway') {
        const horiz = pz.w > pz.h;
        if (horiz) {
          // Calçadão Sul: PixelStudio cobblestone pedestrian promenade with hedge & umbrella patio islands
          if (cobblePat) {
            ctx.fillStyle = cobblePat;
            ctx.fillRect(pz.x, pz.y, pz.w, pz.h);
          } else {
            ctx.fillStyle = '#57534e';
            ctx.fillRect(pz.x, pz.y, pz.w, pz.h);
          }
          for (const ix of [pz.x + 86, pz.x + pz.w - 146]) {
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(ix, pz.y + 78, 60, 60);
            if (grassPat) {
              ctx.fillStyle = grassPat;
              ctx.fillRect(ix + 4, pz.y + 82, 52, 52);
            }
            if (gardenHedgeProp) {
              ctx.drawImage(gardenHedgeProp, ix + 8, pz.y + 86, 44, 44);
            }
            if (patioUmbrellaProp) {
              ctx.drawImage(patioUmbrellaProp, ix + 14, pz.y + 26, 36, 36);
            }
          }
        } else {
          // Parque Oeste: PixelStudio grass lawn, flagstone cross-paths, cobblestone plaza & octagonal stone fountain
          if (sidewalkPat) {
            ctx.fillStyle = sidewalkPat;
            ctx.fillRect(pz.x, pz.y, pz.w, pz.h);
          }
          const gx = pz.x + 22;
          const gy = pz.y + 22;
          const gw = pz.w - 44;
          const gh = pz.h - 44;
          if (grassPat) {
            ctx.fillStyle = grassPat;
            ctx.fillRect(gx, gy, gw, gh);
          } else {
            ctx.fillStyle = '#28592d';
            ctx.fillRect(gx, gy, gw, gh);
          }
          const midX = pz.x + Math.floor(pz.w * 0.5);
          const midY = pz.y + Math.floor(pz.h * 0.5);
          // Stone cross-paths tiled with PixelStudio flagstones
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(midX - 18, gy, 36, gh);
          ctx.fillRect(gx, midY - 18, gw, 36);
          if (flagstonePat) {
            ctx.fillStyle = flagstonePat;
            ctx.fillRect(midX - 16, gy + 2, 32, gh - 4);
            ctx.fillRect(gx + 2, midY - 16, gw - 4, 32);
          }
          if (cobblePat) {
            ctx.fillStyle = cobblePat;
            ctx.fillRect(midX - 38, midY - 38, 76, 76);
          }
          if (fountainProp) {
            ctx.fillStyle = 'rgba(2, 6, 23, 0.28)';
            ctx.beginPath();
            ctx.ellipse(midX + 2, midY + 4, 31, 28, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.drawImage(fountainProp, midX - 32, midY - 32, 64, 64);
          } else {
            ctx.fillStyle = '#cbd5e1';
            ctx.beginPath();
            ctx.arc(midX, midY, 26, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0284c7';
            ctx.beginPath();
            ctx.arc(midX, midY, 19, 0, Math.PI * 2);
            ctx.fill();
          }
          if (gardenHedgeProp) {
            for (const [bx, by] of [
              [gx + 10, gy + 14],
              [gx + gw - 44, gy + 14],
              [gx + 10, gy + gh - 48],
              [gx + gw - 44, gy + gh - 48],
            ]) {
              ctx.drawImage(gardenHedgeProp, bx, by, 34, 34);
            }
          }
        }
      } else if (pz.kind === 'plaza-parking') {
        // Car-Proportional Parking Lot: 84px deep x 54px wide perpendicular bays + 108px open driving aisle + PixelStudio booth
        if (sidewalkPat) {
          ctx.fillStyle = sidewalkPat;
          ctx.fillRect(pz.x, pz.y, pz.w, pz.h);
        }
        const lx = pz.x + 8;
        const ly = pz.y + 10;
        const lw = pz.w - 16; // 200px wide usable lot
        const lh = pz.h - 20;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(lx, ly, lw, lh);
        if (this.sprites.asphalt) {
          ctx.globalAlpha = 0.28;
          const apat = ctx.createPattern(this.sprites.asphalt, 'repeat');
          if (apat) {
            ctx.fillStyle = apat;
            ctx.fillRect(lx, ly, lw, lh);
          }
          ctx.globalAlpha = 1;
        }
        // Perimeter curbs with wide 144px drive-in/drive-out openings north & south
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(lx, ly, 4, lh);
        ctx.fillRect(lx + lw - 4, ly, 4, lh);
        ctx.fillRect(lx, ly, 28, 4);
        ctx.fillRect(lx + lw - 28, ly, 28, 4);
        ctx.fillRect(lx, ly + lh - 4, 28, 4);
        ctx.fillRect(lx + lw - 28, ly + lh - 4, 28, 4);

        // Spacious 84px deep x 54px wide stalls along the left curb (comfortably fits 64x34 vehicles!)
        const bayX = lx + 4;
        const bayW = 84;
        const bayH = 54;
        const firstBayY = ly + 28;
        const maxBays = Math.floor((lh - 56) / bayH);
        for (let bi = 0; bi < maxBays; bi++) {
          const sy = firstBayY + bi * bayH;
          if (stallHoriz) {
            ctx.drawImage(stallHoriz, 0, 0, stallHoriz.width, stallHoriz.height, bayX, sy, bayW, bayH);
          }
          ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
          ctx.fillRect(bayX + 2, sy, bayW - 2, 2);
          if (bi === maxBays - 1) {
            ctx.fillRect(bayX + 2, sy + bayH - 2, bayW - 2, 2);
          }
        }

        // Open 108px right-side driving aisle centerline arrow markings
        const aisleCenterX = bayX + bayW + Math.floor((lw - 8 - bayW) * 0.5);
        ctx.fillStyle = 'rgba(248, 250, 252, 0.34)';
        for (let ay = ly + 36; ay < ly + lh - 42; ay += 40) {
          ctx.fillRect(aisleCenterX - 1, ay, 2, 20);
        }

        // PixelStudio attendant booth + barrier arm tucked neatly at top-right curb apron (clear of bays & aisle)
        if (boothProp) {
          ctx.drawImage(boothProp, lx + lw - 54, ly + 8, 48, 48);
        }
      } else {
        // Courtyard / Alameda pedestrian plaza linking Clube Vice & Pay'n'Spray with PixelStudio flagstones, grass & umbrellas
        ctx.fillStyle = '#475569';
        ctx.fillRect(pz.x, pz.y, pz.w, pz.h);
        if (flagstonePat) {
          ctx.fillStyle = flagstonePat;
          ctx.fillRect(pz.x + 12, pz.y + 18, pz.w - 24, pz.h - 36);
        }
        // Landscaped grass beds flanking pedestrian walkway
        if (grassPat) {
          ctx.fillStyle = grassPat;
          ctx.fillRect(pz.x + 36, pz.y + 38, 114, pz.h - 76);
          ctx.fillRect(pz.x + pz.w - 150, pz.y + 38, 114, pz.h - 76);
        } else {
          ctx.fillStyle = '#28592d';
          ctx.fillRect(pz.x + 36, pz.y + 38, 114, pz.h - 76);
          ctx.fillRect(pz.x + pz.w - 150, pz.y + 38, 114, pz.h - 76);
        }
        if (gardenHedgeProp) {
          ctx.drawImage(gardenHedgeProp, pz.x + 48, pz.y + 52, 36, 36);
          ctx.drawImage(gardenHedgeProp, pz.x + pz.w - 138, pz.y + 52, 36, 36);
        }
        if (patioUmbrellaProp) {
          ctx.drawImage(patioUmbrellaProp, pz.x + 98, pz.y + 106, 40, 40);
          ctx.drawImage(patioUmbrellaProp, pz.x + pz.w - 86, pz.y + 106, 40, 40);
        }
      }
      ctx.restore();
    }

    for (const blk of CITY_BLOCKS) {
      ctx.fillStyle = 'rgba(2, 6, 14, 0.36)';
      ctx.fillRect(blk.x + 6, blk.y + 6, blk.w, blk.h);
    }

    // 3C. Walkable Building Yards, Commercial Aprons, Paths, Fences, Cast Shadows & 3D Doorway Steps
    const drawSteps = (sx: number, sy: number, sw: number, sh: number, horiz: boolean) => {
      ctx.fillStyle = 'rgba(4, 8, 16, 0.42)';
      ctx.fillRect(sx - 1, sy - 1, sw + 3, sh + 3);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(sx, sy, sw, sh);
      const treads = 3;
      for (let i = 0; i < treads; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#cbd5e1' : '#64748b';
        if (horiz) {
          const ty = sy + Math.round((sh * i) / treads);
          const th = Math.max(2, Math.round(sh / treads) - 1);
          ctx.fillRect(sx + 1, ty, sw - 2, th);
        } else {
          const tx = sx + Math.round((sw * i) / treads);
          const tw = Math.max(2, Math.round(sw / treads) - 1);
          ctx.fillRect(tx, sy + 1, tw, sh - 2);
        }
      }
    };

    for (const b of CITY_BUILDINGS) {
      const h = this.hashId(b.id);
      const wall = getBuildingWallRect(b);
      const doorSide = getBuildingDoorSide(b);
      const isLawnLot = b.kind === 'house' || b.id === 'safehouse' || b.id === 'southport';
      const isGarageLot = b.kind === 'spray' || b.id === 'carshop' || b.id === 'eastgarage';

      if (isLawnLot) {
        if (grassPat) {
          ctx.fillStyle = grassPat;
          ctx.fillRect(b.x, b.y, b.w, b.h);
        } else {
          ctx.fillStyle = '#2d5a30';
          ctx.fillRect(b.x, b.y, b.w, b.h);
        }
        // Subtle wooden fence border along non-door lot edges
        ctx.fillStyle = 'rgba(92, 61, 34, 0.7)';
        if (doorSide !== 'north') ctx.fillRect(b.x, b.y, b.w, 2);
        if (doorSide !== 'south') ctx.fillRect(b.x, b.y + b.h - 2, b.w, 2);
        if (doorSide !== 'west') ctx.fillRect(b.x, b.y, 2, b.h);
        if (doorSide !== 'east') ctx.fillRect(b.x + b.w - 2, b.y, 2, b.h);

        // Optional corner patio / garden hedge on yard corners outside wall footprint
        if (!b.openInterior) {
          const cornerX = doorSide === 'west' ? b.x + b.w - 18 : b.x + 3;
          const cornerY = doorSide === 'north' ? b.y + b.h - 18 : b.y + 3;
          if ((h % 3) === 0 && patioUmbrellaProp) {
            ctx.drawImage(patioUmbrellaProp, cornerX, cornerY, 16, 16);
          } else if (gardenHedgeProp) {
            ctx.drawImage(gardenHedgeProp, cornerX, cornerY, 15, 15);
          }
        }
      } else {
        const apronPat = isGarageLot ? cobblePat || flagstonePat : (h & 1) === 0 ? flagstonePat : cobblePat || flagstonePat;
        if (apronPat) {
          ctx.fillStyle = apronPat;
          ctx.fillRect(b.x, b.y, b.w, b.h);
        } else {
          ctx.fillStyle = isGarageLot ? '#334155' : '#475569';
          ctx.fillRect(b.x, b.y, b.w, b.h);
        }
        ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
        ctx.fillRect(b.x, b.y, b.w, 2);
        ctx.fillRect(b.x, b.y, 2, b.h);
        ctx.fillRect(b.x + b.w - 2, b.y, 2, b.h);
      }

      // Grounded directional drop shadow under the physical building structure (wall)
      ctx.fillStyle = 'rgba(4, 10, 18, 0.38)';
      ctx.beginPath();
      ctx.ellipse(
        wall.x + wall.w * 0.52 + 3,
        wall.y + wall.h * 0.56 + 4,
        wall.w * 0.48,
        wall.h * 0.44,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Walkable flagstone path + compact 3D stone porch steps OR flat asphalt drive-in garage apron
      for (const d of CITY_DOORWAYS) {
        if (d.buildingId !== b.id) continue;
        const isGarageApron =
          b.id === 'paintspray' ||
          b.id === 'eastgarage' ||
          b.id === 'shop-7c' ||
          (b.id === 'carshop' && d.cx > wall.x + wall.w * 0.65);

        if (isGarageApron) {
          if (d.side === 'south') {
            const ax = d.x + 2;
            const aw = d.w - 4;
            const ay = wall.y + wall.h - 2;
            const ah = 46;
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(ax, ay, aw, ah);
            ctx.fillStyle = '#475569';
            ctx.fillRect(ax, ay, 3, ah);
            ctx.fillRect(ax + aw - 3, ay, 3, ah);
            ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
            ctx.fillRect(ax + 6, ay + 4, aw - 12, 3);
          } else if (d.side === 'east') {
            const ax = wall.x + wall.w - 2;
            const aw = 46;
            const ay = d.y + 4;
            const ah = d.h - 8;
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(ax, ay, aw, ah);
            ctx.fillStyle = '#475569';
            ctx.fillRect(ax, ay, aw, 3);
            ctx.fillRect(ax, ay + ah - 3, aw, 3);
            ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
            ctx.fillRect(ax + 4, ay + 6, 3, ah - 12);
          } else if (d.side === 'west') {
            const ax = wall.x - 16;
            const aw = 18;
            const ay = d.y + 4;
            const ah = d.h - 8;
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(ax, ay, aw, ah);
            ctx.fillStyle = '#475569';
            ctx.fillRect(ax, ay, aw, 3);
            ctx.fillRect(ax, ay + ah - 3, aw, 3);
            ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
            ctx.fillRect(ax + aw - 7, ay + 6, 3, ah - 12);
          }
          continue;
        }

        const stepSpanH = Math.min(b.openInterior ? 48 : 30, Math.max(18, d.w - 6));
        const stepSpanV = Math.min(b.openInterior ? 48 : 26, Math.max(18, d.h - 8));
        if (d.side === 'south') {
          const sx = Math.round(d.cx - stepSpanH * 0.5);
          const pathH = Math.max(8, b.y + b.h - (wall.y + wall.h) + 5);
          if (flagstoneTile) {
            ctx.drawImage(flagstoneTile, 0, 0, flagstoneTile.width, flagstoneTile.height, d.cx - 11, wall.y + wall.h - 2, 22, pathH);
          }
          drawSteps(sx, wall.y + wall.h - 1, stepSpanH, 8, true);
        } else if (d.side === 'north') {
          const sx = Math.round(d.cx - stepSpanH * 0.5);
          const pathY = Math.min(b.y - 5, wall.y - 10);
          const pathH = Math.max(8, wall.y + 2 - pathY);
          if (flagstoneTile) {
            ctx.drawImage(flagstoneTile, 0, 0, flagstoneTile.width, flagstoneTile.height, d.cx - 11, pathY, 22, pathH);
          }
          drawSteps(sx, wall.y - 7, stepSpanH, 8, true);
        } else if (d.side === 'west') {
          const sy = Math.round(d.cy - stepSpanV * 0.5);
          const pathX = Math.min(b.x - 5, wall.x - 10);
          const pathW = Math.max(8, wall.x + 2 - pathX);
          if (flagstoneTile) {
            ctx.drawImage(flagstoneTile, 0, 0, flagstoneTile.width, flagstoneTile.height, pathX, d.cy - 11, pathW, 22);
          }
          drawSteps(wall.x - 7, sy, 8, stepSpanV, false);
        } else if (d.side === 'east') {
          const sy = Math.round(d.cy - stepSpanV * 0.5);
          const pathW = Math.max(8, b.x + b.w - (wall.x + wall.w) + 5);
          if (flagstoneTile) {
            ctx.drawImage(flagstoneTile, 0, 0, flagstoneTile.width, flagstoneTile.height, wall.x + wall.w - 2, d.cy - 11, pathW, 22);
          }
          drawSteps(wall.x + wall.w - 1, sy, 8, stepSpanV, false);
        }
      }
    }
  }

  private bakeMinimapCache() {
    if (typeof document === 'undefined') return;
    const mw = 156;
    const mh = 117;
    if (!this.minimapCacheCanvas) {
      this.minimapCacheCanvas = document.createElement('canvas');
      this.minimapCacheCanvas.width = mw;
      this.minimapCacheCanvas.height = mh;
    }
    const ctx = this.minimapCacheCanvas.getContext('2d')!;
    const sx = mw / CITY_W;
    const sy = mh / CITY_H;

    ctx.fillStyle = 'rgba(10, 14, 23, 0.92)';
    ctx.fillRect(0, 0, mw, mh);

    for (const pz of CITY_PARK_ZONES) {
      ctx.fillStyle = pz.kind === 'plaza-parking' ? '#273244' : '#1b4324';
      ctx.fillRect(pz.x * sx, pz.y * sy, pz.w * sx, pz.h * sy);
    }

    ctx.fillStyle = '#1e293b';
    for (const r of CITY_ROADS) {
      ctx.fillRect(r.x * sx, r.y * sy, r.w * sx, r.h * sy);
    }

    for (const b of CITY_BUILDINGS) {
      ctx.fillStyle = b.kind === 'house' ? '#365e3a' : b.openInterior ? '#64748b' : '#475569';
      ctx.fillRect(b.x * sx, b.y * sy, b.w * sx, b.h * sy);
    }

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, mw, mh);
  }

  private bakeFxSprites() {
    if (typeof document === 'undefined') return;
    if (!this.shadowSprite) {
      const sc = document.createElement('canvas');
      sc.width = 32;
      sc.height = 16;
      const sctx = sc.getContext('2d')!;
      sctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
      sctx.beginPath();
      sctx.ellipse(16, 8, 15, 7, 0, 0, Math.PI * 2);
      sctx.fill();
      this.shadowSprite = sc;
    }
    const makeGlow = (w: number, h: number, inner: string, mid: string): HTMLCanvasElement => {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const g = c.getContext('2d')!;
      const grad = g.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, Math.max(w, h) * 0.48);
      grad.addColorStop(0, inner);
      grad.addColorStop(0.45, mid);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = grad;
      g.beginPath();
      g.ellipse(w * 0.5, h * 0.5, w * 0.48, h * 0.48, 0, 0, Math.PI * 2);
      g.fill();
      return c;
    };
    if (!this.lampGlowWarm) {
      this.lampGlowWarm = makeGlow(156, 128, 'rgba(254, 243, 199, 0.62)', 'rgba(251, 191, 36, 0.24)');
    }
    if (!this.lampGlowCool) {
      this.lampGlowCool = makeGlow(156, 128, 'rgba(224, 242, 254, 0.58)', 'rgba(125, 211, 252, 0.22)');
    }

    if (!this.modernLampSprite) {
      const lc = document.createElement('canvas');
      lc.width = 48;
      lc.height = 64;
      const lg = lc.getContext('2d')!;
      lg.imageSmoothingEnabled = false;
      // Grounded base plate
      lg.fillStyle = '#0f172a';
      lg.fillRect(18, 54, 12, 6);
      lg.fillStyle = '#475569';
      lg.fillRect(19, 55, 10, 4);
      // Vertical steel pole (strictly upright)
      lg.fillStyle = '#0f172a';
      lg.fillRect(21, 16, 6, 40);
      lg.fillStyle = '#64748b';
      lg.fillRect(22, 16, 4, 40);
      lg.fillStyle = '#94a3b8';
      lg.fillRect(22, 16, 1, 40);
      // Modern twin-head silver LED cross-arm
      lg.fillStyle = '#0f172a';
      lg.fillRect(11, 10, 26, 7);
      lg.fillStyle = '#94a3b8';
      lg.fillRect(12, 11, 24, 4);
      lg.fillStyle = '#e0f2fe';
      lg.fillRect(13, 13, 6, 3);
      lg.fillRect(29, 13, 6, 3);
      lg.fillStyle = '#cbd5e1';
      lg.fillRect(22, 8, 4, 4);
      this.modernLampSprite = lc;
    }

    if (!this.headlightConeSprite) {
      const hc = document.createElement('canvas');
      hc.width = 44;
      hc.height = 152;
      const hg = hc.getContext('2d')!;
      const grad = hg.createLinearGradient(22, 152, 22, 0);
      grad.addColorStop(0, 'rgba(255, 252, 232, 0.72)');
      grad.addColorStop(0.35, 'rgba(254, 249, 195, 0.32)');
      grad.addColorStop(0.75, 'rgba(254, 243, 199, 0.10)');
      grad.addColorStop(1, 'rgba(254, 243, 199, 0)');
      hg.fillStyle = grad;
      hg.beginPath();
      hg.moveTo(19, 152);
      hg.lineTo(25, 152);
      hg.lineTo(44, 0);
      hg.lineTo(0, 0);
      hg.closePath();
      hg.fill();
      this.headlightConeSprite = hc;
    }

    if (!this.nightPunchSprite) {
      const pc = document.createElement('canvas');
      pc.width = 64;
      pc.height = 64;
      const pctx = pc.getContext('2d')!;
      const grad = pctx.createRadialGradient(32, 32, 4, 32, 32, 32);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(0.55, 'rgba(0,0,0,0.52)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      pctx.fillStyle = grad;
      pctx.fillRect(0, 0, 64, 64);
      this.nightPunchSprite = pc;
    }

    if (!this.nightHeadlightPunchSprite) {
      const hpc = document.createElement('canvas');
      hpc.width = 44;
      hpc.height = 160;
      const hctx = hpc.getContext('2d')!;
      const grad = hctx.createLinearGradient(22, 160, 22, 0);
      grad.addColorStop(0, 'rgba(0,0,0,0.95)');
      grad.addColorStop(0.55, 'rgba(0,0,0,0.60)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      hctx.fillStyle = grad;
      hctx.beginPath();
      hctx.moveTo(19, 160);
      hctx.lineTo(25, 160);
      hctx.lineTo(44, 0);
      hctx.lineTo(0, 0);
      hctx.closePath();
      hctx.fill();
      this.nightHeadlightPunchSprite = hpc;
    }

    const signalColors = ['#22c55e', '#facc15', '#ef4444'];
    for (const col of signalColors) {
      if (this.signalGlowSprites[col]) continue;
      const c = document.createElement('canvas');
      c.width = 16;
      c.height = 16;
      const g = c.getContext('2d')!;
      g.fillStyle = col;
      g.globalAlpha = 0.36;
      g.beginPath();
      g.arc(8, 8, 7, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
      g.beginPath();
      g.arc(8, 8, 3.2, 0, Math.PI * 2);
      g.fill();
      this.signalGlowSprites[col] = c;
    }
  }

  public startGame(skipCutscene = false) {
    this.keysHeld.clear();
    this.justPressed.clear();
    this.mouseDown = false;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.resetWorldEntities();
    if (skipCutscene) {
      this.phase = 'playing';
      this.setBodyState('playing');
      this.showStorySpeech('Vinnie "Mão-Leve"', 'vinnie', 'O Esportivo V8 está na rua, Rico! Te encontro na frente do Clube Vice!');
    } else {
      this.cutsceneIndex = 0;
      this.phase = 'cutscene';
      this.setBodyState('cutscene' as GamePhase);
      this.audio.dialogueBlip();
    }
    this.emitHudSnapshot(true);
  }

  public advanceCutscene() {
    if (this.phase !== 'cutscene') return;
    if (this.cutsceneIndex < OPENING_CUTSCENE_BEATS.length - 1) {
      this.cutsceneIndex += 1;
      this.audio.dialogueBlip();
      this.emitHudSnapshot(true);
    } else {
      this.finishCutscene();
    }
  }

  public skipCutscene() {
    if (this.phase !== 'cutscene') return;
    this.finishCutscene();
  }

  private finishCutscene() {
    this.phase = 'playing';
    this.setBodyState('playing');
    this.showStorySpeech('Vinnie "Mão-Leve"', 'vinnie', 'Pega o carro vermelho na avenida [F] e vem pro Clube Vice!');
    this.emitHudSnapshot(true);
  }

  public pauseGame() {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.pausedFrameRendered = false;
    this.keysHeld.clear();
    this.mouseDown = false;
    this.setBodyState('paused');
    this.emitHudSnapshot(true);
  }

  public resumeGame() {
    if (this.phase !== 'paused') return;
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.phase = 'playing';
    this.pausedFrameRendered = false;
    this.setBodyState('playing');
    this.emitHudSnapshot(true);
  }

  public returnToTitle() {
    this.keysHeld.clear();
    this.mouseDown = false;
    this.resetWorldEntities();
    this.phase = 'title';
    this.pausedFrameRendered = false;
    this.setBodyState('title');
    this.emitHudSnapshot(true);
  }

  public toggleMute() {
    this.audio.muted = !this.audio.muted;
    this.emitHudSnapshot(true);
  }

  public toggleDayNight() {
    const cur = getDayNightState(this.simClock + this.dayTimeOffsetSec);
    // Jump cleanly between Midnight (t=864 -> 23:24 NOITE) and Morning Daylight (t=120 -> 11:00 DIA) in the 24-minute cycle
    const targetMod = cur.lightsOn ? 120 : 864;
    const curMod = ((this.simClock + this.dayTimeOffsetSec) % DAY_NIGHT_CYCLE_SEC + DAY_NIGHT_CYCLE_SEC) % DAY_NIGHT_CYCLE_SEC;
    this.dayTimeOffsetSec += targetMod - curMod;
    this.pausedFrameRendered = false;
    this.emitHudSnapshot(true);
  }

  public selectWeapon(w: WeaponKind) {
    if (w === 'smg' && !this.stats.hasSmg) return;
    if (this.stats.weapon !== w) {
      this.stats.reloadTimer = 0;
      this.stats.reloadDuration = 0;
    }
    this.stats.weapon = w;
    this.weaponDrawn = !this.stats.inVehicle && w !== 'fists';
    if (!this.weaponDrawn) this.weaponExposureTimer = 0;
    this.emitHudSnapshot(true);
  }

  private showStorySpeech(speaker: string, role: StoryDialogueLine['role'], text: string) {
    this.activeSpeech = { speaker, role, text };
    this.activeSpeechTimer = 4.6;
    this.audio.dialogueBlip();
    this.emitHudSnapshot(true);
  }

  private handleResize() {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(240, Math.round(rect.height));
    this.viewW = w;
    this.viewH = h;
    this.canvas.width = w;
    this.canvas.height = h;
    this.pausedFrameRendered = false;
  }

  private screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const sx = ((clientX - rect.left) / Math.max(1, rect.width)) * this.viewW;
    const sy = ((clientY - rect.top) / Math.max(1, rect.height)) * this.viewH;
    return screenToWorldCoords(sx, sy, this.camX, this.camY, CAM_ZOOM);
  }

  private loop(ts: number) {
    if (this.isDisposed) return;
    const rawDt = Math.max(0, (ts - this.lastTs) / 1000);
    const dt = Math.min(0.05, rawDt);
    this.lastTs = ts;

    if (this.phase === 'paused') {
      if (!this.pausedFrameRendered) {
        this.render();
        this.pausedFrameRendered = true;
      }
      this.justPressed.clear();
      this.rafId = requestAnimationFrame((t) => this.loop(t));
      return;
    }
    this.pausedFrameRendered = false;

    this.animClock += dt;
    this.simClock += dt;
    this.trauma = Math.max(0, this.trauma - dt * 1.9);

    if (this.phase === 'title') {
      this.updateTitleTour(dt);
    } else if (this.phase === 'cutscene') {
      this.updateCutscene(dt);
    } else if (this.phase === 'playing') {
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      } else {
        this.updatePlaying(dt);
      }
      this.hudSyncClock += dt;
      if (this.hudSyncClock >= 0.08) {
        this.hudSyncClock = 0;
        const force = this.hudDirty;
        this.hudDirty = false;
        this.emitHudSnapshot(force);
      }
    }

    this.render();
    this.justPressed.clear();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  private isNearCamera(x: number, y: number, margin = 280): boolean {
    const effW = this.viewW / CAM_ZOOM;
    const effH = this.viewH / CAM_ZOOM;
    return (
      x >= this.camX - margin &&
      x <= this.camX + effW + margin &&
      y >= this.camY - margin &&
      y <= this.camY + effH + margin
    );
  }

  private updateTitleTour(dt: number) {
    const tourCam = computeCenteredCamera(
      1100 + Math.cos(this.animClock * 0.2) * 380,
      810 + Math.sin(this.animClock * 0.15) * 280,
      this.viewW,
      this.viewH,
      CAM_ZOOM
    );
    this.camX = tourCam.camX;
    this.camY = tourCam.camY;

    this.stepAmbientVehicles(dt);
    stepParticles(this.particles, dt);
    const obstacles = this.buildPedObstacles();
    const dayHour = getDayHourFromClock(this.simClock + this.dayTimeOffsetSec);
    for (let i = 0; i < this.pedestrians.length; i++) {
      const ped = this.pedestrians[i];
      if (!this.isNearCamera(ped.x, ped.y, 260) && !ped.homeAnchor) {
        stepOffscreenPedestrian(ped, dt, CITY_BUILDINGS, dayHour);
        continue;
      }
      stepPedestrianAI(
        ped,
        {
          playerX: -9999,
          playerY: -9999,
          wantedLevel: 0,
          dayHour,
          dangerAlert: false,
          activeShootersCount: 0,
          maxConcurrentShooters: 0,
          obstacles,
          signalClockSec: this.simClock,
          dt,
        },
        CITY_BUILDINGS
      );
    }
  }

  private updateCutscene(dt: number) {
    const beat = OPENING_CUTSCENE_BEATS[this.cutsceneIndex] || OPENING_CUTSCENE_BEATS[0];
    const targetCam = computeCenteredCamera(beat.camX, beat.camY, this.viewW, this.viewH, CAM_ZOOM);
    this.camX += (targetCam.camX - this.camX) * Math.min(1, dt * 3.8);
    this.camY += (targetCam.camY - this.camY) * Math.min(1, dt * 3.8);

    this.stepAmbientVehicles(dt);
    stepParticles(this.particles, dt);
    const obstacles = this.buildPedObstacles();
    const dayHour = getDayHourFromClock(this.simClock + this.dayTimeOffsetSec);
    for (let i = 0; i < this.pedestrians.length; i++) {
      const ped = this.pedestrians[i];
      if (!this.isNearCamera(ped.x, ped.y, 260) && !ped.homeAnchor) {
        stepOffscreenPedestrian(ped, dt, CITY_BUILDINGS, dayHour);
        continue;
      }
      stepPedestrianAI(
        ped,
        {
          playerX: this.player.x,
          playerY: this.player.y,
          wantedLevel: 0,
          missionNumber: 1,
          dayHour,
          dangerAlert: false,
          activeShootersCount: 0,
          maxConcurrentShooters: 0,
          obstacles,
          signalClockSec: this.simClock,
          dt,
        },
        CITY_BUILDINGS
      );
    }
  }

  private stepAmbientVehicles(dt: number) {
    const nearVehicles = this.nearVehicleCache;
    nearVehicles.length = 0;
    const focusX =
      this.policeSearch.active && !this.policeSearch.spottedByPolice
        ? this.policeSearch.lastKnownX
        : this.player.x;
    const focusY =
      this.policeSearch.active && !this.policeSearch.spottedByPolice
        ? this.policeSearch.lastKnownY
        : this.player.y;

    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.exploded) {
        v.respawnTimer -= dt;
        if (v.respawnTimer <= 0) {
          v.exploded = false;
          v.hp = v.maxHp;
          v.speed = v.driver === 'none' ? 0 : 104;
        }
        continue;
      }
      if (
        v.driver === 'player' ||
        this.isNearCamera(v.x, v.y, 320) ||
        (v.driver === 'cop' &&
          this.stats.wantedLevel > 0 &&
          Math.abs(v.x - focusX) < 920 &&
          Math.abs(v.y - focusY) < 760)
      ) {
        nearVehicles.push(v);
      }
    }

    const searchTarget =
      this.stats.wantedLevel > 0
        ? {
            x: focusX,
            y: focusY,
            spotted: this.policeSearch.spottedByPolice && !this.policeSearch.vehicleDisguised,
          }
        : undefined;

    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.exploded || v.driver === 'player') continue;

      const isActiveSim = nearVehicles.includes(v);
      if (v.driver === 'npc' || v.driver === 'cop') {
        if (isActiveSim) {
          stepRoadVehicleAI(
            v,
            nearVehicles,
            this.player.x,
            this.player.y,
            this.stats.wantedLevel,
            dt,
            Math.random,
            this.simClock,
            searchTarget
          );
        } else {
          stepOffscreenRoadVehicle(v, dt, Math.random, this.simClock, this.vehicles);
        }
        if (v.speed < 0) v.speed = 0;
      } else {
        v.speed *= Math.pow(0.015, dt);
        if (Math.abs(v.speed) > 4) {
          const res = stepVehiclePhysics(v, 0, 0, true, dt, CITY_BUILDINGS);
          if (res.collidedWall && res.impactSpeed > 135) {
            this.trauma = Math.min(1, this.trauma + 0.2);
          }
        } else {
          v.speed = 0;
        }
      }
    }

    const crash = resolveVehicleToVehicleCollisions(nearVehicles, CITY_BUILDINGS);
    if (crash.crashCount > 0) {
      if (crash.maxImpact > 110 && this.phase === 'playing') {
        this.alertCopsByHearing(crash.impactX, crash.impactY, 320, crash.playerHit);
      }
      if (crash.playerHit && crash.maxImpact > 95) {
        this.audio.hit();
        this.trauma = Math.min(0.6, this.trauma + 0.22);
        spawnBurst(this.particles, crash.impactX, crash.impactY, 7, 3, 120, 3.5);
      }
      for (let i = 0; i < nearVehicles.length; i++) {
        const v = nearVehicles[i];
        if ((v.driver === 'npc' || v.driver === 'cop') && v.speed < 0) v.speed = 0;
        if (!v.exploded && v.hp <= 0) {
          this.triggerVehicleExplosion(v);
        }
      }
    }

    // Police cruiser gunfight dispatch: passing cop cruisers deploy an officer on foot near shootouts or confirmed suspect sightings
    if (this.phase === 'playing') {
      this.cruiserDispatchTimer -= dt;
      if (this.cruiserDispatchTimer <= 0) {
        this.cruiserDispatchTimer = 1.4;
        if (this.pedestrians.length < 140) {
          const threats = this.buildHostileTargetPool();
          let deployed = false;
          for (let i = 0; i < nearVehicles.length && !deployed; i++) {
            const v = nearVehicles[i];
            if (v.exploded || (v.kind !== 'police' && v.kind !== 'swat') || v.driver !== 'cop') continue;
            let nearGunfight = false;
            for (let t = 0; t < threats.length; t++) {
              const h = threats[t];
              if (!h.activeThreat) continue;
              const dx = h.x - v.x;
              const dy = h.y - v.y;
              if (dx * dx + dy * dy < 340 * 340) {
                nearGunfight = true;
                break;
              }
            }
            if (!nearGunfight && this.stats.wantedLevel > 0) {
              if (this.policeSearch.spottedByPolice && !this.policeSearch.vehicleDisguised) {
                const pdx = this.player.x - v.x;
                const pdy = this.player.y - v.y;
                if (pdx * pdx + pdy * pdy < 260 * 260) {
                  nearGunfight = true;
                }
              } else if (this.policeSearch.active) {
                const ldx = this.policeSearch.lastKnownX - v.x;
                const ldy = this.policeSearch.lastKnownY - v.y;
                if (ldx * ldx + ldy * ldy < 160 * 160) {
                  nearGunfight = true;
                }
              }
            }
            if (nearGunfight) {
              const exitPos = findSafeVehicleExit(v, CITY_BUILDINGS);
              const cop = this.makePed('cop', exitPos.x, exitPos.y, 3, 0, {
                roleTag: this.stats.wantedLevel >= 3 || v.kind === 'swat' ? 'swat' : 'guard',
                archetypeIndex: this.stats.wantedLevel >= 3 || v.kind === 'swat' ? 2 : 0,
                variantSeed: this.nextEntityId * 17,
              });
              cop.state = 'chase';
              cop.speechText = this.policeSearch.spottedByPolice ? 'REFORÇO NA ÁREA!' : 'VARREDURA NO SETOR!';
              cop.speechTimer = 1.4;
              this.assignUniquePedAnim(cop);
              this.pedestrians.push(cop);
              v.driver = 'none';
              v.speed = 0;
              deployed = true;
            }
          }
        }
      }
    }
  }

  private findClosestEnterableVehicle(): VehicleEntity | null {
    let best: VehicleEntity | null = null;
    let bestDSq = 76 * 76;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.exploded) continue;
      const dx = v.x - this.player.x;
      const dy = v.y - this.player.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDSq) {
        bestDSq = dSq;
        best = v;
      }
    }
    return best;
  }

  private getCurrentPlayerVehicle(): VehicleEntity | null {
    if (this.player.vehicleId === null) return null;
    return this.vehicles.find((v) => v.id === this.player.vehicleId) || null;
  }

  private updatePlaying(dt: number) {
    this.stats.elapsedSec += dt;
    stepParticles(this.particles, dt);

    if (this.activeSpeechTimer > 0) {
      this.activeSpeechTimer -= dt;
      if (this.activeSpeechTimer <= 0) {
        this.activeSpeech = null;
        this.emitHudSnapshot(true);
      }
    }

    if (this.player.shootCooldown > 0) this.player.shootCooldown = Math.max(0, this.player.shootCooldown - dt);
    if (this.player.meleeSwingTimer > 0) this.player.meleeSwingTimer = Math.max(0, this.player.meleeSwingTimer - dt);
    if (this.player.hitFlash > 0) this.player.hitFlash = Math.max(0, this.player.hitFlash - dt);
    if (this.dangerTimer > 0) this.dangerTimer = Math.max(0, this.dangerTimer - dt);
    if (this.stairCooldown > 0) this.stairCooldown = Math.max(0, this.stairCooldown - dt);

    if (this.stats.reloadTimer > 0) {
      this.stats.reloadTimer = Math.max(0, this.stats.reloadTimer - dt);
      if (this.stats.reloadTimer <= 0) {
        if (finishPlayerReload(this.stats)) {
          this.audio.reloadClick();
          this.addFloatingText(this.player.x, this.player.y - 26, 'CARREGADA!', '#38bdf8');
        }
        this.hudDirty = true;
      }
    }

    this.updatePoliceSearch(dt);

    if (this.justPressed.has('Digit1')) this.selectWeapon('fists');
    if (this.justPressed.has('Digit2')) this.selectWeapon('pistol');
    if (this.justPressed.has('Digit3') && this.stats.hasSmg) this.selectWeapon('smg');
    if (this.justPressed.has('KeyR') && !this.stats.inVehicle) {
      if (startPlayerReload(this.stats)) {
        this.audio.reloadClick();
        this.addFloatingText(this.player.x, this.player.y - 26, 'RECARREGANDO...', '#fbbf24');
        this.emitHudSnapshot(true);
      }
    }

    // Enter / Exit Vehicle (F)
    if (this.justPressed.has('KeyF')) {
      const curCar = this.getCurrentPlayerVehicle();
      if (curCar) {
        curCar.driver = 'none';
        if (Math.abs(curCar.speed) < 90) curCar.speed = 0;
        else curCar.speed = Math.max(0, curCar.speed * 0.2);
        const exitPos = findSafeVehicleExit(curCar, CITY_BUILDINGS);
        this.player.x = exitPos.x;
        this.player.y = exitPos.y;
        this.player.vehicleId = null;
        this.stats.inVehicle = false;
        this.audio.enterCar();
        if (this.stats.wantedLevel > 0) {
          this.policeSearch.suspectOnFoot = true;
          this.policeSearch.vehicleDisguised = false;
          if (this.canAnyPoliceSeePlayer(false)) {
            this.policeSearch.lastKnownX = this.player.x;
            this.policeSearch.lastKnownY = this.player.y;
            this.policeSearch.spottedByPolice = true;
            this.policeSearch.timeSinceSpotted = 0;
          }
        }
        this.emitHudSnapshot(true);
      } else {
        const nearest = this.findClosestEnterableVehicle();
        if (nearest) {
          const wasDriven = nearest.driver !== 'none';
          nearest.driver = 'player';
          this.player.vehicleId = nearest.id;
          this.stats.inVehicle = true;
          this.weaponDrawn = false;
          this.weaponExposureTimer = 0;
          this.stats.carsStolen += 1;
          this.audio.enterCar();

          if (this.stats.wantedLevel > 0) {
            const seenSwapping = this.canAnyPoliceSeePlayer(false);
            const isDifferentVehicle =
              this.policeSearch.suspectOnFoot || nearest.id !== this.policeSearch.suspectVehicleId;
            if (!seenSwapping && isDifferentVehicle && nearest.kind !== 'police' && nearest.kind !== 'swat') {
              this.policeSearch.vehicleDisguised = true;
              this.policeSearch.spottedByPolice = false;
              this.addFloatingText(nearest.x, nearest.y - 30, 'CARRO TROCADO · DISFARCE!', '#38bdf8');
            } else {
              this.policeSearch.vehicleDisguised = false;
              this.policeSearch.suspectOnFoot = false;
              this.policeSearch.suspectVehicleId = nearest.id;
              this.policeSearch.suspectVehicleKind = nearest.kind;
              this.policeSearch.suspectPaintHex = nearest.paintHex ?? null;
              if (seenSwapping) {
                this.policeSearch.lastKnownX = nearest.x;
                this.policeSearch.lastKnownY = nearest.y;
                this.policeSearch.spottedByPolice = true;
                this.policeSearch.timeSinceSpotted = 0;
              }
            }
          }

          if (nearest.kind === 'police' || (wasDriven && this.canAnyPoliceSeePlayer(false))) {
            this.raiseWanted(1, nearest.x, nearest.y, true);
          } else {
            this.addFloatingText(nearest.x, nearest.y - 26, 'NO VOLANTE!', '#38bdf8');
          }
          this.emitHudSnapshot(true);
        }
      }
    }

    const activeCar = this.getCurrentPlayerVehicle();
    if (activeCar) {
      let throttle = 0;
      let steer = 0;
      if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) throttle += 1;
      if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) throttle -= 1;
      if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) steer -= 1;
      if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) steer += 1;
      const handbrake = this.keysHeld.has('Space');

      const res = stepVehiclePhysics(activeCar, throttle, steer, handbrake, dt, CITY_BUILDINGS);
      const propRes = resolveCityPropCollisions(
        activeCar.x,
        activeCar.y,
        18,
        this.cityProps,
        true,
        activeCar.speed
      );
      if (propRes.brokenProps.length > 0) {
        this.populatePropCombatGrid();
        this.audio.hit();
        this.trauma = Math.min(1, this.trauma + 0.16);
        activeCar.speed *= 0.82;
        for (const bp of propRes.brokenProps) {
          spawnBurst(
            this.particles,
            bp.x,
            bp.y,
            bp.kind === 'hydrant' ? 12 : 8,
            bp.kind === 'hydrant' ? 0 : 1,
            135,
            4
          );
          if (bp.kind === 'hydrant') {
            this.addFloatingText(bp.x, bp.y - 16, 'HIDRANTE!', '#38bdf8');
          }
        }
      }
      if (propRes.collided) {
        activeCar.x = propRes.x;
        activeCar.y = propRes.y;
        if (Math.abs(activeCar.speed) > 95) {
          this.audio.hit();
          this.trauma = Math.min(1, this.trauma + 0.22);
          spawnBurst(this.particles, activeCar.x, activeCar.y, 6, 3, 100, 3);
        }
        activeCar.speed *= 0.35;
      }
      this.player.x = activeCar.x;
      this.player.y = activeCar.y;
      this.player.aimX = Math.cos(activeCar.angle);
      this.player.aimY = Math.sin(activeCar.angle);

      if (Math.abs(activeCar.speed) > 120 && (Math.abs(steer) > 0 || handbrake)) {
        if (Math.random() < 0.4) {
          spawnBurst(this.particles, activeCar.x, activeCar.y, 1, 4, 30, 5);
        }
      }
      if (activeCar.hp < 40 && Math.random() < 0.25) {
        spawnBurst(this.particles, activeCar.x, activeCar.y, 1, 4, 45, 6);
      }
      if (res.collidedWall && res.impactSpeed > 150) {
        this.audio.hit();
        this.trauma = Math.min(1, this.trauma + 0.3);
        spawnBurst(this.particles, activeCar.x, activeCar.y, 8, 3, 140, 4);
        this.alertCopsByHearing(activeCar.x, activeCar.y, 320, true);
      }
      if (activeCar.hp <= 0 && !activeCar.exploded) {
        this.triggerVehicleExplosion(activeCar);
      }
    } else {
      let mx = 0;
      let my = 0;
      if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) my -= 1;
      if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) my += 1;
      if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) mx -= 1;
      if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) mx += 1;

      const mLen = Math.hypot(mx, my);
      if (mLen > 0) {
        mx /= mLen;
        my /= mLen;
        this.player.facing = mx >= 0 ? 1 : -1;
        if (Math.abs(my) > Math.abs(mx) * 1.15) {
          this.player.moveDir = my < 0 ? 'up' : 'down';
        } else {
          this.player.moveDir = mx < 0 ? 'left' : 'right';
        }
        if (!this.hasPointer) {
          this.player.aimX = mx;
          this.player.aimY = my;
        }
      }

      if (this.hasPointer) {
        const wPos = this.screenToWorld(this.pointerScreenX, this.pointerScreenY);
        const adx = wPos.x - this.player.x;
        const ady = wPos.y - this.player.y;
        const aLen = Math.hypot(adx, ady);
        if (aLen > 4) {
          this.player.aimX = adx / aLen;
          this.player.aimY = ady / aLen;
          this.player.facing = this.player.aimX >= 0 ? 1 : -1;
        }
      }

      const sprint = this.keysHeld.has('ShiftLeft') || this.keysHeld.has('ShiftRight');
      this.player.isSprinting = sprint && mLen > 0;
      const moveSpeed = sprint ? 245 : 175;
      this.player.vx = mx * moveSpeed;
      this.player.vy = my * moveSpeed;

      if (this.closedDoorHintCooldown > 0) {
        this.closedDoorHintCooldown = Math.max(0, this.closedDoorHintCooldown - dt);
      }
      const curInside = getBuildingContainingPoint(this.player.x, this.player.y, CITY_BUILDINGS, 6);
      if (!curInside || curInside.id !== this.lastInteriorId) {
        this.playerFloor = 1;
        this.lastInteriorId = curInside ? curInside.id : null;
      }

      if (curInside && buildingHasSecondFloor(curInside)) {
        const stairs = getBuildingStairs(curInside, this.playerFloor);
        if (stairs) {
          const stCx = stairs.x + stairs.w * 0.5;
          const stCy = stairs.y + stairs.h * 0.5;
          const stDist = Math.hypot(this.player.x - stCx, this.player.y - stCy);
          const steppedOn = !this.wasOnStairs && mLen > 0 && stDist <= 13 && this.stairCooldown <= 0;
          if ((stDist <= 30 && this.justPressed.has('KeyE') && this.stairCooldown <= 0.25) || steppedOn) {
            this.playerFloor = this.playerFloor === 1 ? 2 : 1;
            this.stairCooldown = 0.6;
            this.wasOnStairs = true;
            this.audio.enterCar();
            this.addFloatingText(
              this.player.x,
              this.player.y - 28,
              this.playerFloor === 2 ? '2º ANDAR' : '1º ANDAR',
              '#22d3ee'
            );
            this.emitHudSnapshot(true);
          } else if (stDist > 18) {
            this.wasOnStairs = false;
          }
        } else {
          this.wasOnStairs = false;
        }
      } else {
        this.wasOnStairs = false;
      }

      this.player.x += this.player.vx * dt;
      this.player.y += this.player.vy * dt;

      if (this.playerFloor === 2 && curInside && buildingHasSecondFloor(curInside)) {
        const f2Obs = extractSecondFloorObstacles(curInside);
        const f2Res = resolveObstacleRectsCollisions(
          this.player.x,
          this.player.y,
          this.player.radius,
          f2Obs,
          CITY_W,
          CITY_H
        );
        this.player.x = f2Res.x;
        this.player.y = f2Res.y;
      } else {
        const dayHour = getDayHourFromClock(this.simClock + this.dayTimeOffsetSec);
        const unlockedId = this.mission.currentMission === 1 && !this.mission.completed ? 'club' : null;
        const closedIds = getClosedBuildingIds(CITY_BUILDINGS, dayHour, curInside?.id || null, unlockedId);
        const resolved = resolveBuildingCollisions(
          this.player.x,
          this.player.y,
          this.player.radius,
          CITY_BUILDINGS,
          CITY_W,
          CITY_H,
          closedIds
        );
        if (resolved.hitClosedBuildingId && this.closedDoorHintCooldown <= 0) {
          const hitBld = CITY_BUILDINGS.find((x) => x.id === resolved.hitClosedBuildingId);
          const hrs = hitBld ? getBuildingOpenHours(hitBld) : null;
          this.addFloatingText(
            this.player.x,
            this.player.y - 26,
            hrs ? `FECHADO (${hrs.label})` : 'PORTA TRANCADA',
            '#f87171'
          );
          this.closedDoorHintCooldown = 1.6;
        }
        const propResolved = resolveCityPropCollisions(
          resolved.x,
          resolved.y,
          this.player.radius,
          this.cityProps,
          false,
          0
        );
        this.player.x = propResolved.x;
        this.player.y = propResolved.y;
      }

      if (mLen > 0) {
        const stepDist = Math.hypot(this.player.vx * dt, this.player.vy * dt);
        this.player.walkDist += stepDist;
        if (this.player.isSprinting) {
          this.player.dustAccum += stepDist;
          if (this.player.dustAccum >= 38) {
            this.player.dustAccum = 0;
            spawnBurst(this.particles, this.player.x, this.player.y + 14, 2, 4, 24, 3);
          }
        }
      }

      const wantsAttack = this.mouseDown || this.keysHeld.has('Space') || this.justPressed.has('Space');
      if (wantsAttack && this.player.shootCooldown <= 0) {
        this.firePlayerWeapon();
      }
      if (wantsAttack || this.player.shootCooldown > 0.04) {
        if (Math.abs(this.player.aimY) > Math.abs(this.player.aimX) * 1.15) {
          this.player.moveDir = this.player.aimY < 0 ? 'up' : 'down';
        } else {
          this.player.moveDir = this.player.aimX < 0 ? 'left' : 'right';
        }
      }
    }

    const leadX = activeCar ? Math.cos(activeCar.angle) * Math.min(54, Math.abs(activeCar.speed) * 0.16) : 0;
    const leadY = activeCar ? Math.sin(activeCar.angle) * Math.min(54, Math.abs(activeCar.speed) * 0.16) : 0;
    const targetCam = computeCenteredCamera(
      this.player.x + leadX,
      this.player.y + leadY,
      this.viewW,
      this.viewH,
      CAM_ZOOM
    );
    if (activeCar) {
      const alpha = Math.min(1, dt * 12);
      this.camX += (targetCam.camX - this.camX) * alpha;
      this.camY += (targetCam.camY - this.camY) * alpha;
    } else {
      this.camX = targetCam.camX;
      this.camY = targetCam.camY;
    }

    this.stepAmbientVehicles(dt);
    this.rebuildCombatGrids();
    this.handleVehicleCollisions(activeCar);
    this.updatePedestrians(dt);
    this.updateProjectiles(dt);
    this.updatePickupsAndPads(dt);
    this.updateExplosionsAndTexts(dt);
    this.checkPoliceEscalation(dt);
  }

  private populatePropCombatGrid() {
    for (let i = 0; i < this.propCombatGrid.length; i++) {
      this.propCombatGrid[i].length = 0;
    }
    for (let i = 0; i < this.cityProps.length; i++) {
      const prop = this.cityProps[i];
      if (prop.kind !== 'crate' && prop.kind !== 'hydrant') continue;
      const col = Math.max(0, Math.min(this.COMBAT_GRID_COLS - 1, (prop.x / this.COMBAT_GRID_CELL) | 0));
      const row = Math.max(0, Math.min(this.COMBAT_GRID_ROWS - 1, (prop.y / this.COMBAT_GRID_CELL) | 0));
      this.propCombatGrid[row * this.COMBAT_GRID_COLS + col].push(prop);
    }
  }

  private rebuildCombatGrids() {
    for (let i = 0; i < this.pedCombatGrid.length; i++) {
      this.pedCombatGrid[i].length = 0;
      this.vehCombatGrid[i].length = 0;
    }
    const cols = this.COMBAT_GRID_COLS;
    const rows = this.COMBAT_GRID_ROWS;
    const invCell = 1 / this.COMBAT_GRID_CELL;

    for (let i = 0; i < this.pedestrians.length; i++) {
      const ped = this.pedestrians[i];
      if (ped.state === 'ko') continue;
      const c = Math.max(0, Math.min(cols - 1, (ped.x * invCell) | 0));
      const r = Math.max(0, Math.min(rows - 1, (ped.y * invCell) | 0));
      this.pedCombatGrid[r * cols + c].push(ped);
    }
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.exploded) continue;
      const c = Math.max(0, Math.min(cols - 1, (v.x * invCell) | 0));
      const r = Math.max(0, Math.min(rows - 1, (v.y * invCell) | 0));
      this.vehCombatGrid[r * cols + c].push(v);
    }
  }

  private spawnProjectile(opts: Omit<PooledProjectile, 'prevX' | 'prevY'>) {
    let slot: PooledProjectile | null = null;
    for (let i = 0; i < this.projectiles.length; i++) {
      const idx = (this.projectileCursor + i) % this.projectiles.length;
      if (!this.projectiles[idx].active) {
        slot = this.projectiles[idx];
        this.projectileCursor = (idx + 1) % this.projectiles.length;
        break;
      }
    }
    if (!slot) {
      slot = this.projectiles[this.projectileCursor];
      this.projectileCursor = (this.projectileCursor + 1) % this.projectiles.length;
    }
    slot.active = true;
    slot.fromPlayer = opts.fromPlayer;
    slot.allyCopShot = opts.allyCopShot;
    slot.kind = opts.kind;
    slot.x = opts.x;
    slot.y = opts.y;
    slot.prevX = opts.x;
    slot.prevY = opts.y;
    slot.vx = opts.vx;
    slot.vy = opts.vy;
    slot.radius = opts.radius;
    slot.damage = opts.damage;
    slot.life = opts.life;
  }

  private firePlayerWeapon() {
    const spec = WEAPON_SPECS[this.stats.weapon];

    if (spec.id === 'fists') {
      this.player.shootCooldown = spec.cooldown;
      this.dangerTimer = 1.6;
      this.player.meleeSwingTimer = 0.2;
      this.audio.punch();
      const pad = spec.range + 22;
      const c0 = Math.max(0, Math.min(this.COMBAT_GRID_COLS - 1, ((this.player.x - pad) / this.COMBAT_GRID_CELL) | 0));
      const c1 = Math.max(0, Math.min(this.COMBAT_GRID_COLS - 1, ((this.player.x + pad) / this.COMBAT_GRID_CELL) | 0));
      const r0 = Math.max(0, Math.min(this.COMBAT_GRID_ROWS - 1, ((this.player.y - pad) / this.COMBAT_GRID_CELL) | 0));
      const r1 = Math.max(0, Math.min(this.COMBAT_GRID_ROWS - 1, ((this.player.y + pad) / this.COMBAT_GRID_CELL) | 0));
      for (let r = r0; r <= r1; r++) {
        const rowOff = r * this.COMBAT_GRID_COLS;
        for (let c = c0; c <= c1; c++) {
          const pCell = this.pedCombatGrid[rowOff + c];
          for (let i = 0; i < pCell.length; i++) {
            const ped = pCell[i];
            if (ped.state === 'ko' || ped.kind === 'vinnie') continue;
            const dx = ped.x - this.player.x;
            const dy = ped.y - this.player.y;
            const maxD = spec.range + ped.radius;
            const dSq = dx * dx + dy * dy;
            if (dSq <= maxD * maxD) {
              const dist = Math.sqrt(dSq) || 1;
              this.damagePedestrian(ped, spec.damage, (dx / dist) * 180, (dy / dist) * 180);
            }
          }
          const prCell = this.propCombatGrid[rowOff + c];
          for (let i = 0; i < prCell.length; i++) {
            const prop = prCell[i];
            if (prop.broken || prop.kind !== 'crate') continue;
            const dx = prop.x - this.player.x;
            const dy = prop.y - this.player.y;
            const maxD = spec.range + prop.radius;
            if (dx * dx + dy * dy <= maxD * maxD) {
              this.damageProp(prop, spec.damage);
            }
          }
        }
      }
      return;
    }

    if (this.stats.reloadTimer > 0) {
      return;
    }

    const curMag = getActiveMagAmmo(this.stats);
    if (curMag <= 0) {
      this.player.shootCooldown = 0.25;
      if (this.stats.ammo > 0) {
        if (startPlayerReload(this.stats)) {
          this.audio.reloadClick();
          this.addFloatingText(this.player.x, this.player.y - 26, 'RECARREGANDO...', '#fbbf24');
          this.hudDirty = true;
        }
      } else {
        this.audio.dryFire();
        this.addFloatingText(this.player.x, this.player.y - 26, 'SEM MUNIÇÃO! [1] Punhos', '#f87171');
      }
      return;
    }

    if (this.stats.weapon === 'pistol') this.stats.pistolMag = Math.max(0, this.stats.pistolMag - 1);
    else if (this.stats.weapon === 'smg') this.stats.smgMag = Math.max(0, this.stats.smgMag - 1);

    this.weaponDrawn = true;
    this.player.shootCooldown = spec.cooldown;
    this.dangerTimer = 1.6;
    if (spec.id === 'smg') this.audio.smg();
    else this.audio.shoot();

    const baseAngle = Math.atan2(this.player.aimY, this.player.aimX);
    const angle = baseAngle + (Math.random() - 0.5) * spec.spread;
    const vx = Math.cos(angle) * spec.speed;
    const vy = Math.sin(angle) * spec.speed;
    const muzzleX = this.player.x + Math.cos(angle) * 24;
    const muzzleY = this.player.y + Math.sin(angle) * 24;

    this.spawnProjectile({
      active: true,
      fromPlayer: true,
      kind: spec.id === 'smg' ? 'smg' : 'pistol',
      x: muzzleX,
      y: muzzleY,
      vx,
      vy,
      radius: spec.id === 'smg' ? 5 : 6,
      damage: spec.damage,
      life: spec.range / spec.speed,
    });

    if (this.muzzleFlashes.length < 16) {
      this.muzzleFlashes.push({ x: muzzleX, y: muzzleY, angle, life: 0.065, maxLife: 0.065 });
    }
    spawnBurst(this.particles, muzzleX, muzzleY, 3, 3, 130, 3);
    this.trauma = Math.min(0.45, this.trauma + (spec.id === 'smg' ? 0.04 : 0.07));
    this.hudDirty = true;

    const heardCount = this.alertCopsByHearing(muzzleX, muzzleY, 440, true);
    if (heardCount > 0 && this.stats.wantedLevel === 0) {
      // Discharging a firearm near an officer alerts them; if they also spot Rico, raise wanted immediately
      if (this.canAnyPoliceSeePlayer(false)) {
        this.raiseWanted(1, this.player.x, this.player.y, true);
      }
    }

    if (getActiveMagAmmo(this.stats) === 0 && this.stats.ammo > 0) {
      if (startPlayerReload(this.stats)) {
        this.audio.reloadClick();
        this.addFloatingText(this.player.x, this.player.y - 26, 'RECARREGANDO...', '#fbbf24');
      }
    }
  }

  private getObservingCop(): PedestrianEntity | null {
    const disguised = this.policeSearch.vehicleDisguised;
    for (let i = 0; i < this.pedestrians.length; i++) {
      const cop = this.pedestrians[i];
      if (cop.kind !== 'cop' || cop.state === 'ko') continue;
      const copAng = getEntityForwardAngle(cop.facing, cop.moveDir, cop.vx, cop.vy);
      const maxRange = disguised ? 44 : 390;
      const halfFov = disguised ? 0.65 : 1.08;
      if (canPoliceSeeTarget(cop.x, cop.y, copAng, this.player.x, this.player.y, maxRange, halfFov, CITY_BUILDINGS)) {
        return cop;
      }
    }
    return null;
  }

  private canAnyPoliceSeePlayer(respectDisguise = true): boolean {
    const disguised = respectDisguise && this.policeSearch.vehicleDisguised;
    for (let i = 0; i < this.pedestrians.length; i++) {
      const cop = this.pedestrians[i];
      if (cop.kind !== 'cop' || cop.state === 'ko') continue;
      const copAng = getEntityForwardAngle(cop.facing, cop.moveDir, cop.vx, cop.vy);
      const maxRange = disguised ? 44 : 390;
      const halfFov = disguised ? 0.65 : 1.08;
      if (canPoliceSeeTarget(cop.x, cop.y, copAng, this.player.x, this.player.y, maxRange, halfFov, CITY_BUILDINGS)) {
        return true;
      }
    }
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.exploded || v.driver !== 'cop') continue;
      const maxRange = disguised ? 52 : 410;
      const halfFov = disguised ? 0.55 : 0.95;
      if (canPoliceSeeTarget(v.x, v.y, v.angle, this.player.x, this.player.y, maxRange, halfFov, CITY_BUILDINGS)) {
        return true;
      }
    }
    return false;
  }

  private alertCopsByHearing(x: number, y: number, radius: number, playerCaused = false): number {
    let heardCount = 0;
    for (let i = 0; i < this.pedestrians.length; i++) {
      const cop = this.pedestrians[i];
      if (cop.kind !== 'cop' || cop.state === 'ko') continue;
      if (canPoliceHearEvent(cop.x, cop.y, x, y, radius, CITY_BUILDINGS)) {
        heardCount++;
        cop.investigateX = x;
        cop.investigateY = y;
        cop.investigateTimer = 5.5;
        const dx = x - cop.x;
        const dy = y - cop.y;
        if (Math.abs(dy) > Math.abs(dx) * 1.15) cop.moveDir = dy < 0 ? 'up' : 'down';
        else if (Math.abs(dx) > 0.1 || Math.abs(dy) > 0.1) {
          cop.moveDir = dx < 0 ? 'left' : 'right';
          cop.facing = dx >= 0 ? 1 : -1;
        }
        if (!cop.speechText && Math.random() < 0.45) {
          cop.speechText = 'QUE BARULHO FOI ESSE?';
          cop.speechTimer = 1.4;
        }
      }
    }
    if (playerCaused && heardCount > 0 && this.stats.wantedLevel > 0) {
      this.policeSearch.lastKnownX = x;
      this.policeSearch.lastKnownY = y;
      this.policeSearch.timeSinceSpotted = 0;
      this.policeSearch.vehicleDisguised = false;
    }
    return heardCount;
  }

  private updatePoliceSearch(dt: number) {
    if (this.stats.wantedLevel <= 0) {
      if (this.policeSearch.active) {
        this.policeSearch = createInitialPoliceSearchState();
        this.hudDirty = true;
      }
      // Realistic weapon brandishing detection: ONLY triggers if cop sees drawn firearm inside forward FOV!
      if (
        !this.stats.inVehicle &&
        this.weaponDrawn &&
        (this.stats.weapon === 'pistol' || this.stats.weapon === 'smg')
      ) {
        const spotter = this.getObservingCop();
        if (spotter) {
          this.weaponExposureTimer += dt;
          if (this.weaponExposureTimer >= 0.75) {
            this.weaponExposureTimer = 0;
            spotter.speechText = 'ABAIXE ESSA ARMA!';
            spotter.speechTimer = 1.6;
            this.raiseWanted(1, this.player.x, this.player.y, true);
          }
        } else {
          this.weaponExposureTimer = Math.max(0, this.weaponExposureTimer - dt * 2.2);
        }
      } else {
        this.weaponExposureTimer = 0;
      }
      return;
    }

    this.policeSearch.active = true;
    const activeCar = this.getCurrentPlayerVehicle();
    const seenNow = this.canAnyPoliceSeePlayer(true);

    if (seenNow) {
      this.policeSearch.lastKnownX = this.player.x;
      this.policeSearch.lastKnownY = this.player.y;
      this.policeSearch.spottedByPolice = true;
      this.policeSearch.timeSinceSpotted = 0;
      this.policeSearch.vehicleDisguised = false;
      this.policeSearch.searchRadius = 150;
      this.policeSearch.suspectOnFoot = !activeCar;
      this.policeSearch.suspectVehicleId = activeCar ? activeCar.id : null;
      this.policeSearch.suspectVehicleKind = activeCar ? activeCar.kind : null;
      this.policeSearch.suspectPaintHex = activeCar?.paintHex ?? null;
      this.stats.wantedHeat = Math.max(this.stats.wantedHeat, 10 + this.stats.wantedLevel * 2);
    } else {
      this.policeSearch.spottedByPolice = false;
      this.policeSearch.timeSinceSpotted += dt;
      this.policeSearch.searchRadius = 150 + Math.min(280, this.policeSearch.timeSinceSpotted * 18);
      const decayMult = this.policeSearch.vehicleDisguised ? 2.3 : 1.45;
      this.stats.wantedHeat -= dt * decayMult;
      if (this.stats.wantedHeat <= 0) {
        this.stats.wantedLevel = Math.max(0, this.stats.wantedLevel - 1);
        this.stats.wantedHeat = this.stats.wantedLevel > 0 ? 14 : 0;
        if (this.stats.wantedLevel === 0) {
          this.policeSearch = createInitialPoliceSearchState();
          this.addFloatingText(this.player.x, this.player.y - 28, 'POLÍCIA DESPISTADA!', '#34d399');
        }
        this.hudDirty = true;
      }
    }
  }

  private raiseWanted(levels: number, alertX: number, alertY: number, spottedImmediately = true) {
    const prev = this.stats.wantedLevel;
    this.stats.wantedLevel = Math.min(5, this.stats.wantedLevel + levels);
    this.stats.wantedHeat = Math.max(this.stats.wantedHeat, 18);

    const activeCar = this.getCurrentPlayerVehicle();
    this.policeSearch.active = true;
    this.policeSearch.lastKnownX = alertX;
    this.policeSearch.lastKnownY = alertY;
    this.policeSearch.spottedByPolice = spottedImmediately;
    this.policeSearch.timeSinceSpotted = 0;
    this.policeSearch.vehicleDisguised = false;
    this.policeSearch.suspectOnFoot = !activeCar;
    this.policeSearch.suspectVehicleId = activeCar ? activeCar.id : null;
    this.policeSearch.suspectVehicleKind = activeCar ? activeCar.kind : null;
    this.policeSearch.suspectPaintHex = activeCar?.paintHex ?? null;

    if (this.stats.wantedLevel > prev) {
      this.audio.siren();
      this.addFloatingText(alertX, alertY - 28, `${'★'.repeat(this.stats.wantedLevel)} PROCURADO!`, '#f87171');
      this.hudDirty = true;
    }
  }

  private damagePedestrian(ped: PedestrianEntity, dmg: number, knockX: number, knockY: number, byPlayer = true) {
    if (ped.state === 'ko' || ped.kind === 'vinnie') return;
    ped.hp -= dmg;
    ped.hitFlash = 0.09;
    ped.x += knockX * 0.08;
    ped.y += knockY * 0.08;
    if (byPlayer) {
      ped.state = ped.kind !== 'pedestrian' ? 'chase' : 'flee';
    } else if (ped.kind === 'pedestrian') {
      ped.state = 'flee';
    }
    if (byPlayer || this.isNearCamera(ped.x, ped.y, 120)) {
      this.audio.hit();
    }
    if (this.isNearCamera(ped.x, ped.y, 180)) {
      spawnBurst(this.particles, ped.x, ped.y, 6, 2, 165, 3.5);
    }

    if (byPlayer) {
      if (ped.kind === 'cop') {
        this.raiseWanted(1, ped.x, ped.y);
      } else if (ped.kind === 'pedestrian' && Math.random() < 0.45) {
        this.raiseWanted(1, ped.x, ped.y);
      }
    }

    if (ped.hp <= 0) {
      ped.state = 'ko';
      ped.koTimer = 14;
      ped.hitFlash = 0;
      if (byPlayer) {
        this.hitstopTimer = 0.03;
        this.trauma = Math.min(1, this.trauma + 0.14);
        this.stats.kills += 1;
        if (ped.kind === 'gangster' || ped.kind === 'boss') {
          this.stats.gangKills += 1;
          const bounty = ped.kind === 'boss' ? 1200 : 120;
          this.stats.money += bounty;
          this.addFloatingText(ped.x, ped.y - 16, `+$${bounty}`, '#34d399');
          this.saveBestMoney();
        }
        if (ped.kind === 'boss') {
          this.mission.bossDefeated = true;
        }
        this.stats.respect += ped.kind === 'boss' ? 40 : ped.kind === 'cop' ? 12 : 6;
        this.hudDirty = true;
      }
    }
  }

  private damageProp(prop: CityProp, dmg: number) {
    prop.hp -= dmg;
    spawnBurst(this.particles, prop.x, prop.y, 6, 3, 120, 3);
    if (prop.hp <= 0) {
      prop.broken = true;
      this.audio.hit();
    }
  }

  private triggerVehicleExplosion(v: VehicleEntity) {
    const wasPlayer = v.driver === 'player';
    v.exploded = true;
    v.respawnTimer = 18;
    v.speed = 0;
    this.hitstopTimer = 0.055;
    this.trauma = 0.85;
    this.audio.explosion();
    if (this.explosions.length < 12) {
      this.explosions.push({ x: v.x, y: v.y, life: 0.55, maxLife: 0.55, scale: 1.35 });
    }
    spawnBurst(this.particles, v.x, v.y, 20, 3, 240, 6);
    spawnBurst(this.particles, v.x, v.y, 10, 4, 150, 7);

    if (this.phase === 'playing') {
      this.alertCopsByHearing(v.x, v.y, 680, wasPlayer);
    }

    if (wasPlayer) {
      const exitPos = findSafeVehicleExit(v, CITY_BUILDINGS);
      this.player.x = exitPos.x;
      this.player.y = exitPos.y;
      this.player.vehicleId = null;
      this.stats.inVehicle = false;
      this.damagePlayer(45);
    }
    v.driver = 'none';
  }

  private handleVehicleCollisions(activeCar: VehicleEntity | null) {
    const vehicles = this.nearVehicleCache;
    const cols = this.COMBAT_GRID_COLS;
    const rows = this.COMBAT_GRID_ROWS;
    const invCell = 1 / this.COMBAT_GRID_CELL;

    for (let vi = 0; vi < vehicles.length; vi++) {
      const v = vehicles[vi];
      if (v.exploded || Math.abs(v.speed) < 85) continue;

      const c0 = Math.max(0, Math.min(cols - 1, ((v.x - 36) * invCell) | 0));
      const c1 = Math.max(0, Math.min(cols - 1, ((v.x + 36) * invCell) | 0));
      const r0 = Math.max(0, Math.min(rows - 1, ((v.y - 36) * invCell) | 0));
      const r1 = Math.max(0, Math.min(rows - 1, ((v.y + 36) * invCell) | 0));

      for (let r = r0; r <= r1; r++) {
        const rowOff = r * cols;
        for (let c = c0; c <= c1; c++) {
          const pCell = this.pedCombatGrid[rowOff + c];
          for (let pi = 0; pi < pCell.length; pi++) {
            const ped = pCell[pi];
            if (ped.state === 'ko' || ped.kind === 'vinnie') continue;
            const dx = v.x - ped.x;
            const dy = v.y - ped.y;
            if (dx * dx + dy * dy < 32 * 32) {
              const isPlayerCar = v.driver === 'player';
              if (isPlayerCar || Math.abs(v.speed) >= 115) {
                this.damagePedestrian(
                  ped,
                  isPlayerCar ? Math.round(Math.abs(v.speed) * 0.35) : Math.round(Math.abs(v.speed) * 0.18),
                  Math.cos(v.angle) * 240,
                  Math.sin(v.angle) * 240,
                  isPlayerCar
                );
              }
              if (isPlayerCar) {
                this.dangerTimer = 2.0;
              }
            }
          }

          if (v === activeCar) {
            const prCell = this.propCombatGrid[rowOff + c];
            for (let ci = 0; ci < prCell.length; ci++) {
              const prop = prCell[ci];
              if (prop.broken || (prop.kind !== 'crate' && prop.kind !== 'hydrant')) continue;
              const dx = v.x - prop.x;
              const dy = v.y - prop.y;
              if (dx * dx + dy * dy < 30 * 30) {
                this.damageProp(prop, 50);
              }
            }
          }
        }
      }
    }
  }

  private buildPedObstacles(): ObstacleCircle[] {
    let count = 0;
    const pool = this.pedObstaclePool;
    const effW = this.viewW / CAM_ZOOM;
    const effH = this.viewH / CAM_ZOOM;
    const minX = this.camX - 320;
    const maxX = this.camX + effW + 320;
    const minY = this.camY - 320;
    const maxY = this.camY + effH + 320;

    for (let i = 0; i < this.cityProps.length; i++) {
      const p = this.cityProps[i];
      if (p.broken || p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
      if (count < pool.length) {
        pool[count].x = p.x;
        pool[count].y = p.y;
        pool[count].radius = p.radius;
      } else {
        pool.push({ x: p.x, y: p.y, radius: p.radius });
      }
      count++;
    }
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.exploded || v.driver === 'player' || v.x < minX || v.x > maxX || v.y < minY || v.y > maxY) continue;
      if (count < pool.length) {
        pool[count].x = v.x;
        pool[count].y = v.y;
        pool[count].radius = 24;
      } else {
        pool.push({ x: v.x, y: v.y, radius: 24 });
      }
      count++;
    }
    pool.length = count;
    return pool;
  }

  private buildHostileTargetPool(): HostileTargetRef[] {
    let count = 0;
    const pool = this.hostileTargetPool;
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      if (p.state === 'ko' || (p.kind !== 'gangster' && p.kind !== 'boss')) continue;
      const activeThreat = p.state === 'chase' || p.windupTimer > 0;
      if (count < pool.length) {
        pool[count].id = p.id;
        pool[count].x = p.x;
        pool[count].y = p.y;
        pool[count].activeThreat = activeThreat;
      } else {
        pool.push({ id: p.id, x: p.x, y: p.y, activeThreat });
      }
      count++;
    }
    pool.length = count;
    return pool;
  }

  private updatePedestrians(dt: number) {
    let activeShootersCount = 0;
    for (let i = 0; i < this.pedestrians.length; i++) {
      const ped = this.pedestrians[i];
      if (ped.windupTimer > 0 && ped.state !== 'ko') activeShootersCount++;
    }

    const maxShooters = Math.min(4, 2 + Math.floor(this.stats.wantedLevel / 2));
    const obstacles = this.buildPedObstacles();
    // Always supply hostile gangster targets to police officers so cops defend citizens AND shoot armed gangsters even when wantedLevel > 0!
    const hostileTargets = this.buildHostileTargetPool();
    const dayHour = getDayHourFromClock(this.simClock + this.dayTimeOffsetSec);
    const lkpX = this.policeSearch.active && !this.policeSearch.spottedByPolice ? this.policeSearch.lastKnownX : this.player.x;
    const lkpY = this.policeSearch.active && !this.policeSearch.spottedByPolice ? this.policeSearch.lastKnownY : this.player.y;

    for (let i = 0; i < this.pedestrians.length; i++) {
      const ped = this.pedestrians[i];
      if (ped.state === 'ko') {
        if (ped.hitFlash > 0) ped.hitFlash = Math.max(0, ped.hitFlash - dt);
        ped.koTimer -= dt;
        if (ped.koTimer <= 0 && ped.kind !== 'boss') {
          ped.hp = ped.maxHp;
          ped.magAmmo = ped.maxMag;
          ped.reloadTimer = 0;
          ped.state = 'wander';
          ped.windupTimer = 0;
          const corner = getSidewalkCorner(ped.patrolBlockIndex, ped.patrolCornerIndex, CITY_BUILDINGS);
          ped.x = corner.x;
          ped.y = corner.y;
        }
        continue;
      }

      const nearViewport = this.isNearCamera(ped.x, ped.y, 280);
      const copPursuitRange =
        ped.kind === 'cop' &&
        this.stats.wantedLevel > 0 &&
        Math.abs(ped.x - lkpX) < 760 &&
        Math.abs(ped.y - lkpY) < 760;

      if (
        !nearViewport &&
        !copPursuitRange &&
        ped.state === 'wander' &&
        !ped.homeAnchor &&
        !ped.investigateTimer &&
        ped.kind !== 'vinnie' &&
        ped.kind !== 'boss'
      ) {
        stepOffscreenPedestrian(ped, dt, CITY_BUILDINGS, dayHour);
        continue;
      }

      const res = stepPedestrianAI(
        ped,
        {
          playerX: this.player.x,
          playerY: this.player.y,
          wantedLevel: this.stats.wantedLevel,
          missionNumber: this.mission.currentMission,
          dayHour,
          policeSearch: this.policeSearch,
          dangerAlert: this.dangerTimer > 0,
          activeShootersCount,
          maxConcurrentShooters: maxShooters,
          obstacles: nearViewport ? obstacles : undefined,
          hostileTargets: ped.kind === 'cop' ? hostileTargets : undefined,
          signalClockSec: this.simClock,
          dt,
        },
        CITY_BUILDINGS
      );

      if (res.firedShot) {
        activeShootersCount++;
        const speed = ped.kind === 'boss' ? 560 : ped.kind === 'cop' ? 520 : 460;
        const muzzleX = ped.x + Math.cos(res.aimAngle) * 20;
        const muzzleY = ped.y + Math.sin(res.aimAngle) * 20;
        const isCopDefending = ped.kind === 'cop' && res.targetPedId !== undefined;
        this.audio.shoot();
        this.spawnProjectile({
          active: true,
          fromPlayer: false,
          allyCopShot: isCopDefending,
          kind: isCopDefending ? 'pistol' : 'enemy',
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(res.aimAngle) * speed,
          vy: Math.sin(res.aimAngle) * speed,
          radius: ped.kind === 'boss' ? 6 : 5,
          damage: ped.kind === 'boss' ? 16 : ped.kind === 'cop' ? 14 : 9,
          life: 1.15,
        });
        if (this.muzzleFlashes.length < 16 && this.isNearCamera(muzzleX, muzzleY, 160)) {
          this.muzzleFlashes.push({ x: muzzleX, y: muzzleY, angle: res.aimAngle, life: 0.06, maxLife: 0.06 });
          spawnBurst(this.particles, muzzleX, muzzleY, 3, 3, 100, 3);
        }
      }
    }
  }

  private damagePlayer(rawDmg: number) {
    if (this.phase !== 'playing') return;
    const activeCar = this.getCurrentPlayerVehicle();
    if (activeCar) {
      activeCar.hp = Math.max(0, activeCar.hp - Math.round(rawDmg * 0.8));
      this.audio.hit();
      this.trauma = Math.min(1, this.trauma + 0.16);
      if (activeCar.hp <= 0 && !activeCar.exploded) {
        this.triggerVehicleExplosion(activeCar);
      }
      this.hudDirty = true;
      return;
    }

    const res = applyDamageToPlayer(this.stats, rawDmg);
    this.player.hitFlash = 0.12;
    this.audio.playerHurt();
    this.trauma = Math.min(1, this.trauma + 0.25);
    spawnBurst(this.particles, this.player.x, this.player.y, 6, 2, 140, 3.5);
    this.hudDirty = true;

    if (res.dead) {
      this.phase = 'gameover';
      this.setBodyState('gameover');
      this.emitHudSnapshot(true);
    }
  }

  private updateProjectiles(dt: number) {
    const cols = this.COMBAT_GRID_COLS;
    const rows = this.COMBAT_GRID_ROWS;
    const invCell = 1 / this.COMBAT_GRID_CELL;

    for (let i = 0; i < this.projectiles.length; i++) {
      const pr = this.projectiles[i];
      if (!pr.active) continue;

      pr.life -= dt;
      pr.prevX = pr.x;
      pr.prevY = pr.y;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (pr.life <= 0 || pr.x < 18 || pr.x > CITY_W - 18 || pr.y < 18 || pr.y > CITY_H - 18) {
        pr.active = false;
        continue;
      }

      if (isSegmentBlockedByWall(pr.prevX, pr.prevY, pr.x, pr.y)) {
        if (this.isNearCamera(pr.x, pr.y, 120)) {
          spawnBurst(this.particles, pr.x, pr.y, 3, 3, 90, 2.5);
        }
        pr.active = false;
        continue;
      }

      if (pr.fromPlayer) {
        let hit = false;
        const minPx = (pr.prevX < pr.x ? pr.prevX : pr.x) - 26;
        const maxPx = (pr.prevX > pr.x ? pr.prevX : pr.x) + 26;
        const minPy = (pr.prevY < pr.y ? pr.prevY : pr.y) - 26;
        const maxPy = (pr.prevY > pr.y ? pr.prevY : pr.y) + 26;

        const c0 = Math.max(0, Math.min(cols - 1, (minPx * invCell) | 0));
        const c1 = Math.max(0, Math.min(cols - 1, (maxPx * invCell) | 0));
        const r0 = Math.max(0, Math.min(rows - 1, (minPy * invCell) | 0));
        const r1 = Math.max(0, Math.min(rows - 1, (maxPy * invCell) | 0));

        for (let r = r0; r <= r1 && !hit; r++) {
          const rowOff = r * cols;
          for (let c = c0; c <= c1 && !hit; c++) {
            const pCell = this.pedCombatGrid[rowOff + c];
            for (let pi = 0; pi < pCell.length; pi++) {
              const ped = pCell[pi];
              if (ped.state === 'ko' || ped.kind === 'vinnie') continue;
              if (ped.x < minPx || ped.x > maxPx || ped.y < minPy || ped.y > maxPy) continue;
              const hitR = pr.radius + ped.radius;
              if (distSqPointToSegment(ped.x, ped.y, pr.prevX, pr.prevY, pr.x, pr.y) < hitR * hitR) {
                this.damagePedestrian(ped, pr.damage, pr.vx * 0.25, pr.vy * 0.25);
                hit = true;
                break;
              }
            }
            if (hit) break;

            const prCell = this.propCombatGrid[rowOff + c];
            for (let ci = 0; ci < prCell.length; ci++) {
              const prop = prCell[ci];
              if (prop.broken || (prop.kind !== 'crate' && prop.kind !== 'hydrant')) continue;
              if (prop.x < minPx || prop.x > maxPx || prop.y < minPy || prop.y > maxPy) continue;
              const hitR = pr.radius + prop.radius;
              if (distSqPointToSegment(prop.x, prop.y, pr.prevX, pr.prevY, pr.x, pr.y) < hitR * hitR) {
                this.damageProp(prop, pr.damage);
                hit = true;
                break;
              }
            }
          }
        }

        if (!hit) {
          const vc0 = Math.max(0, Math.min(cols - 1, ((minPx - 10) * invCell) | 0));
          const vc1 = Math.max(0, Math.min(cols - 1, ((maxPx + 10) * invCell) | 0));
          const vr0 = Math.max(0, Math.min(rows - 1, ((minPy - 10) * invCell) | 0));
          const vr1 = Math.max(0, Math.min(rows - 1, ((maxPy + 10) * invCell) | 0));
          for (let r = vr0; r <= vr1 && !hit; r++) {
            const rowOff = r * cols;
            for (let c = vc0; c <= vc1 && !hit; c++) {
              const vCell = this.vehCombatGrid[rowOff + c];
              for (let vi = 0; vi < vCell.length; vi++) {
                const v = vCell[vi];
                if (v.exploded || v.driver === 'player') continue;
                if (distSqPointToSegment(v.x, v.y, pr.prevX, pr.prevY, pr.x, pr.y) < 26 * 26) {
                  v.hp -= pr.damage;
                  spawnBurst(this.particles, pr.x, pr.y, 4, 3, 120, 3);
                  if (v.hp <= 0) this.triggerVehicleExplosion(v);
                  hit = true;
                  break;
                }
              }
            }
          }
        }
        if (hit) pr.active = false;
      } else if (pr.allyCopShot) {
        let hitHostile = false;
        const minPx = (pr.prevX < pr.x ? pr.prevX : pr.x) - 24;
        const maxPx = (pr.prevX > pr.x ? pr.prevX : pr.x) + 24;
        const minPy = (pr.prevY < pr.y ? pr.prevY : pr.y) - 24;
        const maxPy = (pr.prevY > pr.y ? pr.prevY : pr.y) + 24;
        const c0 = Math.max(0, Math.min(cols - 1, (minPx * invCell) | 0));
        const c1 = Math.max(0, Math.min(cols - 1, (maxPx * invCell) | 0));
        const r0 = Math.max(0, Math.min(rows - 1, (minPy * invCell) | 0));
        const r1 = Math.max(0, Math.min(rows - 1, (maxPy * invCell) | 0));
        for (let r = r0; r <= r1 && !hitHostile; r++) {
          const rowOff = r * cols;
          for (let c = c0; c <= c1 && !hitHostile; c++) {
            const pCell = this.pedCombatGrid[rowOff + c];
            for (let pi = 0; pi < pCell.length; pi++) {
              const ped = pCell[pi];
              if (ped.state === 'ko' || (ped.kind !== 'gangster' && ped.kind !== 'boss')) continue;
              const hitR = pr.radius + ped.radius;
              if (distSqPointToSegment(ped.x, ped.y, pr.prevX, pr.prevY, pr.x, pr.y) < hitR * hitR) {
                this.damagePedestrian(ped, pr.damage, pr.vx * 0.2, pr.vy * 0.2, false);
                hitHostile = true;
                break;
              }
            }
          }
        }
        if (hitHostile) pr.active = false;
      } else {
        const hitR = pr.radius + this.player.radius;
        if (distSqPointToSegment(this.player.x, this.player.y, pr.prevX, pr.prevY, pr.x, pr.y) < hitR * hitR) {
          this.damagePlayer(pr.damage);
          pr.active = false;
        }
      }
    }
  }

  private updatePickupsAndPads(dt: number) {
    if (this.playerFloor !== 1) return;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      const dist = Math.hypot(this.player.x - pk.x, this.player.y - pk.y);
      if (dist < this.player.radius + 22) {
        this.audio.cash();
        if (pk.kind === 'cash') {
          this.stats.money += pk.amount;
          this.addFloatingText(pk.x, pk.y - 16, `+$${pk.amount}`, '#34d399');
        } else if (pk.kind === 'weapon') {
          this.stats.hasSmg = true;
          this.stats.weapon = 'smg';
          this.stats.ammo += pk.amount;
          this.addFloatingText(pk.x, pk.y - 16, `SMG +${pk.amount} Munição`, '#22d3ee');
        } else if (pk.kind === 'armor') {
          this.stats.armor = Math.min(this.stats.maxArmor, this.stats.armor + pk.amount);
          this.addFloatingText(pk.x, pk.y - 16, `+${pk.amount} Colete`, '#38bdf8');
        } else if (pk.kind === 'medkit') {
          this.stats.health = Math.min(this.stats.maxHealth, this.stats.health + pk.amount);
          this.addFloatingText(pk.x, pk.y - 16, `+${pk.amount} Saúde`, '#f87171');
        } else if (pk.kind === 'star') {
          this.stats.wantedLevel = Math.max(0, this.stats.wantedLevel - 1);
          if (this.stats.wantedLevel === 0) {
            this.policeSearch = createInitialPoliceSearchState();
          }
          this.addFloatingText(pk.x, pk.y - 16, '-1★ Procurado', '#fbbf24');
        }
        this.pickups.splice(i, 1);
        this.saveBestMoney();
        this.emitHudSnapshot(true);
      }
    }

    // Ammunation Shop Counter Inside (1646, 368)
    if (Math.hypot(this.player.x - 1646, this.player.y - 368) <= 46 && this.justPressed.has('KeyE')) {
      if (this.stats.money >= 150) {
        this.stats.money -= 150;
        this.stats.hasSmg = true;
        this.stats.weapon = 'smg';
        this.stats.smgMag = WEAPON_SPECS.smg.magSize;
        this.stats.pistolMag = WEAPON_SPECS.pistol.magSize;
        this.stats.ammo += 60;
        this.stats.armor = Math.min(100, this.stats.armor + 35);
        this.audio.cash();
        this.addFloatingText(1646, 342, 'SMG + MUNIÇÃO + COLETE!', '#38bdf8');
        this.emitHudSnapshot(true);
      } else {
        this.addFloatingText(1646, 342, 'Precisa de $150', '#f87171');
      }
    }

    // Pay'n'Spray Hydraulic Lift Inside Open Garage (400, 1502)
    if (Math.hypot(this.player.x - 400, this.player.y - 1502) <= 56 && (this.justPressed.has('KeyE') || this.stats.wantedLevel > 0)) {
      if (this.stats.money >= 250 && (this.stats.wantedLevel > 0 || (this.getCurrentPlayerVehicle()?.hp ?? 100) < 100)) {
        this.stats.money -= 250;
        this.stats.wantedLevel = 0;
        this.stats.wantedHeat = 0;
        this.policeSearch = createInitialPoliceSearchState();
        this.stats.health = Math.min(100, this.stats.health + 35);
        const car = this.getCurrentPlayerVehicle();
        if (car) car.hp = car.maxHp;
        this.audio.missionComplete();
        this.addFloatingText(400, 1472, "PAY'N'SPRAY! ★ LIMPA", '#34d399');
        this.emitHudSnapshot(true);
      }
    }

    // Evaluate Story Mode Mission Progress
    const mRes = evaluateMissionProgress(this.mission, this.stats, this.player.x, this.player.y);
    if (mRes.advanced) {
      this.audio.missionComplete();
      this.saveBestMoney();
      if (mRes.raiseWantedTo > 0) {
        this.audio.siren();
        this.policeSearch.active = true;
        this.policeSearch.lastKnownX = this.player.x;
        this.policeSearch.lastKnownY = this.player.y;
        this.policeSearch.spottedByPolice = false;
        this.policeSearch.timeSinceSpotted = 0;
      }
      if (mRes.bannerText) {
        this.addFloatingText(this.player.x, this.player.y - 32, mRes.bannerText, '#fbbf24');
      }
      if (mRes.storySpeech) {
        this.showStorySpeech(mRes.storySpeech.speaker, mRes.storySpeech.role, mRes.storySpeech.text);
      }
      if (mRes.spawnBossNow) {
        const boss = this.makePed('boss', 1646, 872, 6, 2);
        boss.state = 'chase';
        boss.speechText = 'PODE VIR, VEGA!';
        boss.speechTimer = 2.2;
        const guard1 = this.makePed('gangster', 1586, 907, 6, 2);
        const guard2 = this.makePed('gangster', 1706, 907, 6, 2);
        guard1.state = 'chase';
        guard2.state = 'chase';
        this.assignUniquePedAnim(guard1);
        this.assignUniquePedAnim(guard2);
        this.pedestrians.push(boss, guard1, guard2);
      }
      if (mRes.victory) {
        this.phase = 'victory';
        this.setBodyState('gameover');
      }
      this.emitHudSnapshot(true);
    }

    void dt;
  }

  private saveBestMoney() {
    if (this.stats.money > this.bestMoney) {
      this.bestMoney = this.stats.money;
      try {
        localStorage.setItem('vice_pixel_best_money', String(this.bestMoney));
      } catch {}
    }
  }

  private updateExplosionsAndTexts(dt: number) {
    for (let i = this.muzzleFlashes.length - 1; i >= 0; i--) {
      this.muzzleFlashes[i].life -= dt;
      if (this.muzzleFlashes[i].life <= 0) this.muzzleFlashes.splice(i, 1);
    }
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      this.explosions[i].life -= dt;
      if (this.explosions[i].life <= 0) this.explosions.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  private checkPoliceEscalation(dt: number) {
    if (this.stats.wantedLevel <= 0) return;
    this.copSpawnTimer -= dt;
    if (this.copSpawnTimer <= 0) {
      this.copSpawnTimer = Math.max(3.8, 9.5 - this.stats.wantedLevel * 1.2);
      let activeCops = 0;
      for (const p of this.pedestrians) {
        if (p.kind === 'cop' && p.state !== 'ko') activeCops++;
      }
      if (activeCops < 4 + this.stats.wantedLevel * 2) {
        // Spawn unique backup cop near last known position (never cheating onto a hidden player!)
        const anchorX =
          this.policeSearch.active && !this.policeSearch.spottedByPolice
            ? this.policeSearch.lastKnownX
            : this.player.x;
        const anchorY =
          this.policeSearch.active && !this.policeSearch.spottedByPolice
            ? this.policeSearch.lastKnownY
            : this.player.y;
        const angle = Math.random() * Math.PI * 2;
        const sx = Math.max(100, Math.min(CITY_W - 100, anchorX + Math.cos(angle) * 440));
        const sy = Math.max(100, Math.min(CITY_H - 100, anchorY + Math.sin(angle) * 440));
        const pos = resolveBuildingCollisions(sx, sy, 18, CITY_BUILDINGS, CITY_W, CITY_H);
        const cop = this.makePed('cop', pos.x, pos.y, 3, 0, {
          roleTag: this.stats.wantedLevel >= 3 ? 'swat' : 'guard',
          archetypeIndex: this.stats.wantedLevel >= 3 ? 2 : Math.floor(Math.random() * 3),
          variantSeed: this.nextEntityId * 13 + Math.floor(Math.random() * 97),
        });
        cop.state = 'chase';
        this.assignUniquePedAnim(cop);
        this.pedestrians.push(cop);
      }
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string) {
    this.floatingTexts.push({ x, y, vy: -36, text, color, life: 1.35, maxLife: 1.35 });
  }

  private getVehicleDisplayName(kind: VehicleKind): string {
    switch (kind) {
      case 'police':
        return 'Viatura Policial';
      case 'taxi':
        return 'Táxi Urbano';
      case 'muscle':
        return 'Cupê Muscle V8';
      case 'pickup':
        return 'Picape 4x4';
      case 'van':
        return 'Furgão Blindado';
      case 'convertible':
        return 'Conversível Vice';
      case 'ambulance':
        return 'Ambulância';
      case 'moto':
        return 'Supermoto';
      case 'hatch':
        return 'Hatch Turbo';
      case 'swat':
        return 'Blindado SWAT';
      case 'limo':
        return 'Limusine Executiva';
      case 'suv':
        return 'SUV 4x4';
      case 'lowrider':
        return 'Lowrider Clássico';
      case 'cargo':
        return 'Caminhão Baú';
      default:
        return 'Esportivo V8';
    }
  }

  private getContextPrompt(): string | null {
    if (this.player.vehicleId !== null) {
      return '[F] Sair do veículo';
    }
    const curInside = getBuildingContainingPoint(this.player.x, this.player.y, CITY_BUILDINGS, 6);
    if (curInside && buildingHasSecondFloor(curInside)) {
      const stairs = getBuildingStairs(curInside, this.playerFloor);
      if (stairs) {
        const stDist = Math.hypot(this.player.x - (stairs.x + stairs.w * 0.5), this.player.y - (stairs.y + stairs.h * 0.5));
        if (stDist <= 34) {
          return this.playerFloor === 1 ? '[E] Subir para o 2º andar' : '[E] Descer para o 1º andar';
        }
      }
    }
    const car = this.findClosestEnterableVehicle();
    if (car) {
      return `[F] Dirigir ${this.getVehicleDisplayName(car.kind)}`;
    }
    if (this.playerFloor === 1 && Math.hypot(this.player.x - 1646, this.player.y - 368) <= 46) {
      return '[E] Comprar SMG + Munição + Colete ($150)';
    }
    if (this.playerFloor === 1 && Math.hypot(this.player.x - 400, this.player.y - 1502) <= 56) {
      return "[E] Pay'n'Spray · Limpar ★ ($250)";
    }
    return null;
  }

  private emitHudSnapshot(force: boolean) {
    const car = this.getCurrentPlayerVehicle();
    const prompt = this.phase === 'playing' ? this.getContextPrompt() : null;
    const cutsceneLine = this.phase === 'cutscene' ? OPENING_CUTSCENE_BEATS[this.cutsceneIndex] || null : null;
    const spec = WEAPON_SPECS[this.stats.weapon];
    const magAmmo = getActiveMagAmmo(this.stats);
    const isReloading = this.stats.reloadTimer > 0;
    const reloadProgress =
      isReloading && this.stats.reloadDuration > 0
        ? Math.max(0, Math.min(1, 1 - this.stats.reloadTimer / this.stats.reloadDuration))
        : 0;
    const dayNight = getDayNightState(this.simClock + this.dayTimeOffsetSec);

    const policeSearchStatus: HudSnapshot['policeSearchStatus'] =
      this.stats.wantedLevel <= 0
        ? 'none'
        : this.policeSearch.spottedByPolice
          ? 'spotted'
          : this.policeSearch.vehicleDisguised
            ? 'disguised'
            : 'searching';

    const hash = [
      this.phase,
      this.stats.money,
      this.stats.wantedLevel,
      policeSearchStatus,
      this.stats.health,
      this.stats.armor,
      this.stats.weapon,
      this.weaponDrawn,
      magAmmo,
      this.stats.ammo,
      isReloading ? Math.round(reloadProgress * 20) : 0,
      this.stats.inVehicle,
      this.mission.currentMission,
      prompt ?? '',
      this.audio.muted,
      this.spritesReady,
      dayNight.phaseName,
      dayNight.hourLabel,
      dayNight.lightsOn,
      this.cutsceneIndex,
      this.activeSpeech?.text ?? '',
      car ? Math.round(car.hp) : 0,
      car ? Math.round(Math.abs(car.speed)) : 0,
    ].join('|');
    if (!force && hash === this.lastHudHash) return;
    this.lastHudHash = hash;

    this.onHudSync({
      phase: this.phase,
      money: this.stats.money,
      bestMoney: this.bestMoney,
      wantedLevel: this.stats.wantedLevel,
      policeSearchStatus,
      health: Math.round(this.stats.health),
      maxHealth: this.stats.maxHealth,
      armor: Math.round(this.stats.armor),
      maxArmor: this.stats.maxArmor,
      weapon: this.stats.weapon,
      weaponDrawn: this.weaponDrawn,
      hasSmg: this.stats.hasSmg,
      magAmmo,
      magSize: spec.magSize,
      ammo: Math.round(this.stats.ammo),
      isReloading,
      reloadProgress,
      inVehicle: this.stats.inVehicle,
      vehicleName: car ? this.getVehicleDisplayName(car.kind) : null,
      vehicleHp: car ? Math.round((car.hp / car.maxHp) * 100) : 0,
      vehicleSpeedKmh: car ? Math.round(Math.abs(car.speed) * 0.42) : 0,
      kills: this.stats.kills,
      carsStolen: this.stats.carsStolen,
      elapsedSec: Math.round(this.stats.elapsedSec),
      missionNumber: this.mission.currentMission,
      missionTitle: this.mission.title,
      missionObjective: this.mission.objectiveText,
      contextPrompt: prompt,
      muted: this.audio.muted,
      spritesReady: this.spritesReady,
      dayPhase: dayNight.phaseName,
      timeLabel: dayNight.hourLabel,
      isNight: dayNight.lightsOn,
      cutsceneIndex: this.cutsceneIndex,
      cutsceneTotal: OPENING_CUTSCENE_BEATS.length,
      cutsceneLine,
      activeSpeech: this.activeSpeech,
      icons: this.hudIcons,
    });
  }

  private pickAnimFrame(
    set: CharacterAnimSet | null,
    moveDir: MoveDir,
    isMoving: boolean,
    isSprinting: boolean,
    isShooting: boolean,
    walkDist: number,
    hitFlash: number
  ): HTMLCanvasElement | null {
    if (!set) return null;
    if (hitFlash > 0) return set.flash;
    const dirFrames = moveDir === 'up' ? set.up : moveDir === 'down' ? set.down : set.side;
    if (isShooting) return dirFrames.shoot;
    if (isMoving) {
      if (isSprinting) {
        return dirFrames.run[Math.floor(walkDist / 20) % 4];
      }
      return dirFrames.walk[Math.floor(walkDist / 18) % 4];
    }
    return dirFrames.idle[Math.floor(this.animClock * 2.4) % 2];
  }

  private drawBuildingDoorsState(
    ctx: CanvasRenderingContext2D,
    b: CityBuilding,
    _wall: { x: number; y: number; w: number; h: number },
    isClosed: boolean
  ) {
    // Open doorways & closed sprite buildings use their real baked pixel-art doors directly.
    // Only procedural fallback buildings without a closed sprite get a fallback shutter overlay.
    if (!isClosed || this.buildingClosedRoofSprites.has(b.id)) return;

    for (const d of CITY_DOORWAYS) {
      if (d.buildingId !== b.id) continue;
      if (d.side === 'north' && !b.openInterior) continue;
      const isHoriz = d.side === 'north' || d.side === 'south';
      const span = isHoriz ? Math.min(28, Math.max(14, d.w - 8)) : Math.min(28, Math.max(14, d.h - 8));
      const dx = isHoriz ? Math.round(d.cx - span * 0.5) : d.side === 'west' ? d.x : d.x + d.w - 6;
      const dy = isHoriz ? (d.side === 'north' ? d.y : d.y + d.h - 6) : Math.round(d.cy - span * 0.5);
      const dw = isHoriz ? span : 6;
      const dh = isHoriz ? 6 : span;
      const isHouse = b.kind === 'house' || b.id === 'safehouse';
      ctx.fillStyle = '#181b24';
      ctx.fillRect(dx - 1, dy - 1, dw + 2, dh + 2);
      ctx.fillStyle = isHouse ? '#522916' : '#64748b';
      ctx.fillRect(dx, dy, dw, dh);
    }
  }

  // ===========================================================================
  // ULTRA-FAST 60FPS RENDERING (Pre-baked City Layer + Viewport Culling + Day/Night Lighting)
  // ===========================================================================
  private render() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    const dayNight = getDayNightState(this.simClock + this.dayTimeOffsetSec);

    const shakeMag = this.trauma * this.trauma * 11;
    const shakeX = shakeMag > 0.2 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
    const shakeY = shakeMag > 0.2 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
    const effW = Math.min(CITY_W, Math.max(160, this.viewW / CAM_ZOOM));
    const effH = Math.min(CITY_H, Math.max(120, this.viewH / CAM_ZOOM));
    const maxCamX = Math.max(0, CITY_W - effW);
    const maxCamY = Math.max(0, CITY_H - effH);
    const cx = Math.max(0, Math.min(maxCamX, Math.round((this.camX + shakeX) * CAM_ZOOM) / CAM_ZOOM));
    const cy = Math.max(0, Math.min(maxCamY, Math.round((this.camY + shakeY) * CAM_ZOOM) / CAM_ZOOM));

    const activeInterior =
      this.phase === 'playing' || this.phase === 'paused'
        ? getBuildingContainingPoint(
            this.player.x,
            this.player.y,
            CITY_BUILDINGS,
            this.player.vehicleId !== null ? 0 : 6
          )
        : null;
    const activeWall = activeInterior ? getBuildingWallRect(activeInterior) : null;
    const dayHour = getDayHourFromClock(this.simClock + this.dayTimeOffsetSec);
    const unlockedMissionId = this.mission.currentMission === 1 && !this.mission.completed ? 'club' : null;
    const closedIds = getClosedBuildingIds(CITY_BUILDINGS, dayHour, activeInterior?.id || null, unlockedMissionId);

    const minVisX = cx - 90;
    const maxVisX = cx + effW + 90;
    const minVisY = cy - 90;
    const maxVisY = cy + effH + 90;

    // 1. Single drawImage for the zoomed visible city viewport (stays visible around cutaway buildings!)
    if (this.cityCacheCanvas) {
      ctx.drawImage(this.cityCacheCanvas, cx, cy, effW, effH, 0, 0, this.viewW, this.viewH);
    } else {
      ctx.fillStyle = '#18202c';
      ctx.fillRect(0, 0, this.viewW, this.viewH);
    }

    ctx.save();
    ctx.scale(CAM_ZOOM, CAM_ZOOM);
    ctx.translate(-cx, -cy);

    if (activeInterior && activeWall) {
      const floorKey = this.playerFloor === 2 && buildingHasSecondFloor(activeInterior) ? 2 : 1;
      const interiorCanvas =
        this.buildingInteriorSprites.get(`${activeInterior.id}:${floorKey}`) ||
        this.buildingInteriorSprites.get(`${activeInterior.id}:1`);
      if (interiorCanvas) {
        ctx.drawImage(interiorCanvas, activeWall.x, activeWall.y);
      }
    }

    // 2. Subtle Interior Floor Zone Markers on Floor 1 (never shown on Floor 2 or exterior)
    if (this.playerFloor === 1) {
      for (const b of CITY_BUILDINGS) {
        if (!b.pad) continue;
        if (!activeInterior || activeInterior.id !== b.id) continue;
        if (b.pad.x < minVisX || b.pad.x > maxVisX || b.pad.y < minVisY || b.pad.y > maxVisY) continue;
        ctx.save();
        ctx.strokeStyle = b.accent;
        ctx.globalAlpha = 0.36;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(b.pad.x, b.pad.y, b.pad.radius * 0.65, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    // 3–8. Unified 2.5D Painter's-Algorithm Y-Sort across Buildings, Trees, Props, Traffic Lights, Pickups, Vehicles, Pedestrians & Player
    const shSpr = this.shadowSprite;
    const queue = this.depthQueue;
    queue.length = 0;

    // Flat road stop-bars stay strictly on asphalt below all vehicles & pedestrians
    const signalSpr = this.sprites.streetFixtures[2] || null;
    const halfRoad = ROAD_WIDTH * 0.5;
    for (const node of ROAD_NODES) {
      if (node.neighbors.length < 3) continue;
      if (
        node.x + halfRoad + 30 < minVisX ||
        node.x - halfRoad - 30 > maxVisX ||
        node.y + halfRoad + 30 < minVisY ||
        node.y - halfRoad - 30 > maxVisY
      ) {
        continue;
      }
      const hasN = node.neighbors.some((ni) => ROAD_NODES[ni].row < node.row);
      const hasS = node.neighbors.some((ni) => ROAD_NODES[ni].row > node.row);
      const hasW = node.neighbors.some((ni) => ROAD_NODES[ni].col < node.col);
      const hasE = node.neighbors.some((ni) => ROAD_NODES[ni].col > node.col);
      const sig = getIntersectionSignalPhase(this.simClock, node.index);
      const ewColor = sig.ew === 'green' ? '#22c55e' : sig.ew === 'yellow' ? '#facc15' : '#ef4444';
      const nsColor = sig.ns === 'green' ? '#22c55e' : sig.ns === 'yellow' ? '#facc15' : '#ef4444';

      if (sig.ew !== 'green') {
        ctx.fillStyle = 'rgba(248, 250, 252, 0.42)';
        if (hasW) ctx.fillRect(node.x - halfRoad - 6, node.y + 4, 4, halfRoad - 8);
        if (hasE) ctx.fillRect(node.x + halfRoad + 2, node.y - halfRoad + 4, 4, halfRoad - 8);
      }
      if (sig.ns !== 'green') {
        ctx.fillStyle = 'rgba(248, 250, 252, 0.42)';
        if (hasN) ctx.fillRect(node.x - halfRoad + 4, node.y - halfRoad - 6, halfRoad - 8, 4);
        if (hasS) ctx.fillRect(node.x + 4, node.y + halfRoad + 2, halfRoad - 8, 4);
      }

      const corners: Array<[number, number, string, boolean]> = [
        [node.x - halfRoad - 10, node.y - halfRoad - 10, nsColor, hasN || hasW],
        [node.x + halfRoad + 10, node.y + halfRoad + 10, nsColor, hasS || hasE],
        [node.x + halfRoad + 10, node.y - halfRoad - 10, ewColor, hasN || hasE],
        [node.x - halfRoad - 10, node.y + halfRoad + 10, ewColor, hasS || hasW],
      ];
      for (let ci = 0; ci < corners.length; ci++) {
        const [sx, sy, col, showPole] = corners[ci];
        if (!showPole) continue;
        queue.push({ sortY: sy + 2, order: 1, kind: 'signal', x: sx, y: sy, sigColor: col });
      }
    }

    // Buildings (skip activeInterior roof so player sees cutaway interior)
    for (const b of CITY_BUILDINGS) {
      if (activeInterior && b.id === activeInterior.id) continue;
      const wall = getBuildingWallRect(b);
      if (wall.x + wall.w < minVisX || wall.x > maxVisX || wall.y + wall.h < minVisY || wall.y > maxVisY) continue;
      queue.push({ sortY: getBuildingDepthSortY(b), order: 0, kind: 'building', x: wall.x, y: wall.y, b });
    }

    // Street Props & Palm Trees
    for (let i = 0; i < this.cityProps.length; i++) {
      const prop = this.cityProps[i];
      if (prop.broken && prop.kind !== 'palm') continue;
      if (prop.x < minVisX || prop.x > maxVisX || prop.y < minVisY || prop.y > maxVisY) continue;
      queue.push({
        sortY: prop.y + (prop.kind === 'lamp' ? 2 : 4),
        order: 1,
        kind: prop.kind === 'palm' ? 'palm' : 'prop',
        x: prop.x,
        y: prop.y,
        prop,
      });
    }

    // Pickups
    for (let i = 0; i < this.pickups.length; i++) {
      const pk = this.pickups[i];
      if (pk.x < minVisX || pk.x > maxVisX || pk.y < minVisY || pk.y > maxVisY) continue;
      const pkBld = getBuildingContainingPoint(pk.x, pk.y, CITY_BUILDINGS, 6);
      if (pkBld && (pkBld.id !== activeInterior?.id || this.playerFloor !== 1)) continue;
      queue.push({ sortY: pk.y + 8, order: 1, kind: 'pickup', x: pk.x, y: pk.y, pk });
    }

    // Vehicles
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.x < minVisX || v.x > maxVisX || v.y < minVisY || v.y > maxVisY) continue;
      const vehBld = v.id !== this.player.vehicleId ? getBuildingContainingPoint(v.x, v.y, CITY_BUILDINGS, 4) : null;
      if (vehBld && (vehBld.id !== activeInterior?.id || this.playerFloor !== 1)) continue;
      queue.push({ sortY: v.y + 16, order: 2, kind: 'vehicle', x: v.x, y: v.y, veh: v });
    }

    // Pedestrians (strictly occlude anyone inside a closed building or on another floor)
    for (let i = 0; i < this.pedestrians.length; i++) {
      const ped = this.pedestrians[i];
      if (ped.x < minVisX || ped.x > maxVisX || ped.y < minVisY || ped.y > maxVisY) continue;
      const pedBld = getBuildingContainingPoint(ped.x, ped.y, CITY_BUILDINGS, -2);
      if (pedBld && (pedBld.id !== activeInterior?.id || this.playerFloor !== 1)) continue;
      queue.push({ sortY: getCharacterDepthSortY(ped.y), order: 3, kind: 'ped', x: ped.x, y: ped.y, ped });
    }

    // Player On Foot
    if (this.player.vehicleId === null) {
      queue.push({
        sortY: getCharacterDepthSortY(this.player.y),
        order: 4,
        kind: 'player',
        x: this.player.x,
        y: this.player.y,
      });
    }

    queue.sort((a, b) => a.sortY - b.sortY || a.order - b.order);

    for (let qi = 0; qi < queue.length; qi++) {
      const item = queue[qi];

      if (item.kind === 'building' && item.b) {
        const b = item.b;
        const wall = getBuildingWallRect(b);
        const isClosed = closedIds.has(b.id);
        const roofCanvas =
          (isClosed ? this.buildingClosedRoofSprites.get(b.id) : undefined) ||
          this.buildingRoofSprites.get(b.id);
        if (roofCanvas) {
          ctx.drawImage(roofCanvas, wall.x, wall.y);
        }
        this.drawBuildingDoorsState(ctx, b, wall, isClosed);
      } else if (item.kind === 'prop' && item.prop) {
        const prop = item.prop;
        if (prop.kind === 'lamp') {
          const isModern = (prop.variant ?? 0) % 2 === 1;
          const lampSpr = isModern
            ? this.modernLampSprite || this.sprites.props[1] || null
            : this.sprites.props[1] || this.modernLampSprite || null;
          if (shSpr) ctx.drawImage(shSpr, prop.x - 6, prop.y - 3, 12, 6);
          if (lampSpr) {
            ctx.drawImage(lampSpr, prop.x - 14, prop.y - 34, 28, 36);
          } else {
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(prop.x - 3, prop.y - 16, 6, 18);
          }
        } else if (prop.kind === 'bench') {
          const benchSpr = this.sprites.streetFixtures[3] || null;
          if (shSpr) ctx.drawImage(shSpr, prop.x - 13, prop.y - 5, 26, 14);
          if (benchSpr) {
            ctx.drawImage(benchSpr, prop.x - 14, prop.y - 12, 28, 22);
          } else {
            ctx.fillStyle = '#92400e';
            ctx.fillRect(prop.x - 12, prop.y - 6, 24, 12);
          }
        } else {
          const idx = prop.kind === 'hydrant' ? 2 : 3;
          const spr = this.sprites.props[idx] || null;
          if (shSpr) ctx.drawImage(shSpr, prop.x - 8, prop.y + 3, 16, 7);
          if (spr) {
            if (prop.kind === 'hydrant') {
              ctx.drawImage(spr, prop.x - 10, prop.y - 13, 20, 22);
            } else {
              ctx.drawImage(spr, prop.x - 11, prop.y - 13, 22, 22);
            }
          } else {
            ctx.fillStyle = prop.kind === 'crate' ? '#b45309' : '#ef4444';
            ctx.fillRect(prop.x - 8, prop.y - 8, 16, 16);
          }
        }
      } else if (item.kind === 'palm' && item.prop) {
        const prop = item.prop;
        if (shSpr) ctx.drawImage(shSpr, prop.x - 10, prop.y - 3, 20, 9);
        const treeCount = Math.min(4, this.sprites.trees.length);
        const treeSpr = treeCount > 0 ? this.sprites.trees[(prop.variant ?? 0) % treeCount] : null;
        if (treeSpr) {
          ctx.drawImage(treeSpr, prop.x - 20, prop.y - 44, 40, 52);
        } else {
          ctx.fillStyle = '#94a3b8';
          ctx.fillRect(prop.x - 9, prop.y - 5, 18, 10);
          ctx.fillStyle = '#452719';
          ctx.fillRect(prop.x - 7, prop.y - 3, 14, 6);
          ctx.fillStyle = '#15803d';
          ctx.beginPath();
          ctx.arc(prop.x, prop.y - 14, 10, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (item.kind === 'signal') {
        const sx = item.x;
        const sy = item.y;
        const col = item.sigColor || '#ef4444';
        if (shSpr) ctx.drawImage(shSpr, sx - 6, sy - 2, 12, 6);
        if (signalSpr) {
          ctx.drawImage(signalSpr, sx - 5, sy - 34, 34, 36);
          const sigGlow = this.signalGlowSprites[col];
          if (sigGlow) {
            ctx.drawImage(sigGlow, sx + 11, sy - 22);
          } else {
            ctx.fillStyle = col;
            ctx.fillRect(sx + 16, sy - 17, 6, 6);
          }
        } else {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(sx - 5, sy - 16, 10, 18);
          ctx.fillStyle = col;
          ctx.fillRect(sx - 3, sy - 14, 6, 6);
        }
      } else if (item.kind === 'pickup' && item.pk) {
        const pk = item.pk;
        const bob = Math.sin(this.animClock * 4.2 + pk.bobSeed) * 4;
        let spr: HTMLCanvasElement | null = null;
        if (pk.kind === 'cash') spr = this.sprites.pickups[0] || null;
        else if (pk.kind === 'weapon') spr = this.sprites.pickups[1] || null;
        else if (pk.kind === 'star') spr = this.sprites.pickups[2] || null;
        else if (pk.kind === 'armor') spr = this.sprites.itemsFx[0] || null;
        else if (pk.kind === 'medkit') spr = this.sprites.itemsFx[1] || null;
        if (shSpr) ctx.drawImage(shSpr, pk.x - 11, pk.y + 7, 22, 10);
        if (spr) {
          ctx.drawImage(spr, pk.x - 16, pk.y - 16 + bob, 32, 32);
        } else {
          ctx.fillStyle = '#34d399';
          ctx.fillRect(pk.x - 9, pk.y - 9 + bob, 18, 18);
        }
      } else if (item.kind === 'vehicle' && item.veh) {
        const v = item.veh;
        ctx.save();
        ctx.translate(v.x, v.y);
        ctx.rotate(v.angle + Math.PI / 2);

        if (shSpr) ctx.drawImage(shSpr, -16, -29, 36, 64);

        const varPair = this.getVehicleVariantPair(v);
        const baseSpr = this.getBaseVehicleSprite(v.kind);
        const spr = v.exploded ? varPair?.wreck || baseSpr : varPair?.sprite || baseSpr;

        if (spr) {
          ctx.drawImage(spr, -26, -40, 52, 80);
        } else {
          ctx.fillStyle = v.exploded ? '#1e293b' : v.paintHex || (v.kind === 'police' ? '#1e3a8a' : v.kind === 'taxi' ? '#eab308' : '#dc2626');
          ctx.fillRect(-18, -32, 36, 64);
        }

        if (!v.exploded && (v.driver !== 'none' || v.id === this.player.vehicleId)) {
          if (dayNight.lightsOn) {
            ctx.fillStyle = 'rgba(254, 252, 232, 0.92)';
            if (v.kind === 'moto') {
              ctx.fillRect(-3, -34, 6, 4);
            } else {
              ctx.fillRect(-13, -34, 5, 4);
              ctx.fillRect(8, -34, 5, 4);
            }
          }
          ctx.fillStyle = v.speed < 8 ? 'rgba(239, 68, 68, 0.85)' : 'rgba(239, 68, 68, 0.55)';
          if (v.kind === 'moto') {
            ctx.fillRect(-3, 28, 6, 3);
          } else {
            ctx.fillRect(-13, 30, 5, 3);
            ctx.fillRect(8, 30, 5, 3);
          }
        }

        const emergencyNearby =
          this.dangerTimer > 0 && Math.hypot(v.x - this.player.x, v.y - this.player.y) < 520;
        const sirenActive =
          !v.exploded &&
          ((v.kind === 'police' || v.kind === 'swat')
            ? this.stats.wantedLevel > 0 || emergencyNearby
            : v.kind === 'ambulance' && emergencyNearby);
        if (sirenActive) {
          const flashRed = Math.sin(v.sirenPhase) > 0;
          ctx.fillStyle = flashRed ? 'rgba(239, 68, 68, 0.42)' : 'rgba(59, 130, 246, 0.42)';
          ctx.beginPath();
          ctx.arc(flashRed ? -7 : 7, -4, 17, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (item.kind === 'ped' && item.ped) {
        const ped = item.ped;
        const animSet =
          (ped.visualKey ? this.pedAnimPool.get(ped.visualKey) : undefined) ||
          (ped.kind === 'cop'
            ? this.animSets.cop
            : ped.kind === 'gangster'
              ? this.animSets.gangster
              : ped.kind === 'vinnie'
                ? this.animSets.vinnie
                : ped.kind === 'boss'
                  ? this.animSets.boss
                  : this.animSets.pedestrian);

        const pedSpeed = Math.hypot(ped.vx, ped.vy);
        const isMoving = pedSpeed > 8 && ped.state !== 'ko';
        const isSprinting = ped.state === 'flee' || (ped.kind === 'cop' && this.stats.wantedLevel >= 2 && pedSpeed > 105);
        const isShooting = ped.windupTimer > 0;
        const pedDir: MoveDir = ped.moveDir ?? (ped.facing === -1 ? 'left' : 'down');
        const spr = this.pickAnimFrame(animSet, pedDir, isMoving, isSprinting, isShooting, ped.walkDist, ped.hitFlash);

        if (ped.state === 'ko') {
          ctx.save();
          ctx.translate(ped.x, ped.y);
          ctx.globalAlpha = Math.max(0.25, Math.min(1, ped.koTimer / 3));
          ctx.rotate(Math.PI / 2);
          if (shSpr) ctx.drawImage(shSpr, -12, 11, 24, 10);
          ctx.scale(pedDir === 'left' ? -1 : 1, 1);
          if (spr) {
            ctx.drawImage(spr, -25, -34, 50, 50);
          } else {
            ctx.fillStyle = ped.kind === 'cop' ? '#3b82f6' : ped.kind === 'boss' ? '#f8fafc' : '#10b981';
            ctx.fillRect(-10, -16, 20, 32);
          }
          ctx.restore();
        } else {
          if (shSpr) ctx.drawImage(shSpr, ped.x - 12, ped.y + 11, 24, 10);
          if (ped.kind === 'boss') {
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(ped.x, ped.y + 16, 16, 7, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else if (ped.kind === 'vinnie') {
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(ped.x, ped.y + 16, 15, 6, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          if (pedDir !== 'left') {
            if (spr) {
              ctx.drawImage(spr, ped.x - 25, ped.y - 34, 50, 50);
            } else {
              ctx.fillStyle = ped.kind === 'cop' ? '#3b82f6' : ped.kind === 'boss' ? '#f8fafc' : '#10b981';
              ctx.fillRect(ped.x - 10, ped.y - 16, 20, 32);
            }
          } else {
            ctx.save();
            ctx.translate(ped.x, ped.y);
            ctx.scale(-1, 1);
            if (spr) {
              ctx.drawImage(spr, -25, -34, 50, 50);
            } else {
              ctx.fillStyle = ped.kind === 'cop' ? '#3b82f6' : ped.kind === 'boss' ? '#f8fafc' : '#10b981';
              ctx.fillRect(-10, -16, 20, 32);
            }
            ctx.restore();
          }
        }
      } else if (item.kind === 'player') {
        const isMoving = Math.hypot(this.player.vx, this.player.vy) > 8;
        const isShooting = this.player.shootCooldown > 0.04 && this.stats.weapon !== 'fists';
        const pSpr = this.pickAnimFrame(
          this.animSets.player,
          this.player.moveDir,
          isMoving,
          this.player.isSprinting,
          isShooting,
          this.player.walkDist,
          this.player.hitFlash
        );

        ctx.save();
        ctx.translate(this.player.x, this.player.y);
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.ellipse(0, 17, 13, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 16, 15, 7, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.scale(this.player.moveDir === 'left' ? -1 : 1, 1);
        if (pSpr) {
          ctx.drawImage(pSpr, -25, -34, 50, 50);
        } else {
          ctx.fillStyle = '#3b82f6';
          ctx.fillRect(-10, -18, 20, 34);
        }
        ctx.restore();
      }
    }

    // Over-world combat telegraphs, reload progress bars, melee swing arcs & NPC speech bubbles
    let telegraphsDrawn = 0;
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
    ctx.lineWidth = 1.75;
    ctx.beginPath();
    for (let i = 0; i < this.pedestrians.length && telegraphsDrawn < 3; i++) {
      const ped = this.pedestrians[i];
      if (ped.windupTimer <= 0 || ped.state === 'ko' || (ped.kind === 'cop' && this.stats.wantedLevel <= 0)) continue;
      if (ped.x < minVisX || ped.x > maxVisX || ped.y < minVisY || ped.y > maxVisY) continue;
      const telBld = getBuildingContainingPoint(ped.x, ped.y, CITY_BUILDINGS, -2);
      if (telBld && (telBld.id !== activeInterior?.id || this.playerFloor !== 1)) continue;
      ctx.moveTo(ped.x, ped.y);
      ctx.lineTo(this.player.x, this.player.y);
      telegraphsDrawn++;
    }
    if (telegraphsDrawn > 0) ctx.stroke();

    for (let i = 0; i < this.pedestrians.length; i++) {
      const ped = this.pedestrians[i];
      if (ped.state === 'ko') continue;
      if (ped.x < minVisX || ped.x > maxVisX || ped.y < minVisY || ped.y > maxVisY) continue;
      const pedBld = getBuildingContainingPoint(ped.x, ped.y, CITY_BUILDINGS, -2);
      if (pedBld && (pedBld.id !== activeInterior?.id || this.playerFloor !== 1)) continue;
      if (ped.reloadTimer > 0) {
        const pct = Math.max(0, Math.min(1, 1 - ped.reloadTimer / Math.max(0.1, ped.reloadDuration)));
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(ped.x - 14, ped.y - 30, 28, 5);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(ped.x - 13, ped.y - 29, Math.round(26 * pct), 3);
      }
      if (ped.speechText) {
        drawPixelSpeechBubble(ctx, ped.x, ped.y - 34, ped.speechText, 1, '#f8fafc', '#f59e0b', '#0f172a');
      }
    }

    if (this.player.vehicleId === null) {
      if (this.stats.reloadTimer > 0 && this.stats.reloadDuration > 0) {
        const pct = Math.max(0, Math.min(1, 1 - this.stats.reloadTimer / this.stats.reloadDuration));
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(this.player.x - 16, this.player.y - 33, 32, 6);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(this.player.x - 15, this.player.y - 32, Math.round(30 * pct), 4);
      }
      if (this.player.meleeSwingTimer > 0) {
        const ang = Math.atan2(this.player.aimY, this.player.aimX);
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(this.player.x, this.player.y, 34, ang - 0.8, ang + 0.8);
        ctx.stroke();
      }
    }

    if (activeInterior && activeWall) {
      // Gently dim surrounding outdoor blocks with 4 fast rect strips (keeps streets & open-door view alive!)
      ctx.fillStyle = 'rgba(5, 8, 16, 0.56)';
      const ax0 = activeWall.x;
      const ay0 = activeWall.y;
      const ax1 = activeWall.x + activeWall.w;
      const ay1 = activeWall.y + activeWall.h;
      const vx1 = cx + effW;
      const vy1 = cy + effH;
      if (ay0 > cy) ctx.fillRect(cx, cy, effW, ay0 - cy);
      if (vy1 > ay1) ctx.fillRect(cx, ay1, effW, vy1 - ay1);
      if (ax0 > cx) ctx.fillRect(cx, ay0, ax0 - cx, activeWall.h);
      if (vx1 > ax1) ctx.fillRect(ax1, ay0, vx1 - ax1, activeWall.h);
    }

    // 9. Batched Tracer Streaks (3 paths) & Viewport-Culled Pixel-Art Bullet Sprites, Muzzle Flashes, Explosions, Particles & Floating Texts
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
    ctx.beginPath();
    let hasGold = false;
    for (let i = 0; i < this.projectiles.length; i++) {
      const pr = this.projectiles[i];
      if (!pr.active || !pr.fromPlayer) continue;
      if (pr.x < minVisX || pr.x > maxVisX || pr.y < minVisY || pr.y > maxVisY) continue;
      ctx.moveTo(pr.prevX, pr.prevY);
      ctx.lineTo(pr.x, pr.y);
      hasGold = true;
    }
    if (hasGold) ctx.stroke();

    ctx.strokeStyle = 'rgba(96, 165, 250, 0.6)';
    ctx.beginPath();
    let hasBlue = false;
    for (let i = 0; i < this.projectiles.length; i++) {
      const pr = this.projectiles[i];
      if (!pr.active || pr.fromPlayer || !pr.allyCopShot) continue;
      if (pr.x < minVisX || pr.x > maxVisX || pr.y < minVisY || pr.y > maxVisY) continue;
      ctx.moveTo(pr.prevX, pr.prevY);
      ctx.lineTo(pr.x, pr.y);
      hasBlue = true;
    }
    if (hasBlue) ctx.stroke();

    ctx.strokeStyle = 'rgba(248, 113, 113, 0.6)';
    ctx.beginPath();
    let hasRed = false;
    for (let i = 0; i < this.projectiles.length; i++) {
      const pr = this.projectiles[i];
      if (!pr.active || pr.fromPlayer || pr.allyCopShot) continue;
      if (pr.x < minVisX || pr.x > maxVisX || pr.y < minVisY || pr.y > maxVisY) continue;
      ctx.moveTo(pr.prevX, pr.prevY);
      ctx.lineTo(pr.x, pr.y);
      hasRed = true;
    }
    if (hasRed) ctx.stroke();

    for (let i = 0; i < this.projectiles.length; i++) {
      const pr = this.projectiles[i];
      if (!pr.active) continue;
      if (pr.x < minVisX || pr.x > maxVisX || pr.y < minVisY || pr.y > maxVisY) continue;
      const ang = Math.atan2(pr.vy, pr.vx);
      const bIdx = pr.kind === 'smg' ? 1 : pr.kind === 'enemy' ? 2 : 0;
      const bSpr = this.sprites.bullets[bIdx] || null;

      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(ang);
      if (bSpr) {
        const bw = pr.kind === 'smg' ? 22 : 16;
        const bh = 10;
        ctx.drawImage(bSpr, -bw * 0.5, -bh * 0.5, bw, bh);
      } else {
        ctx.fillStyle = pr.fromPlayer ? '#fde68a' : '#f87171';
        ctx.fillRect(-6, -2, 12, 4);
      }
      ctx.restore();
    }

    const flashSpr = this.sprites.bullets[3] || null;
    for (const mf of this.muzzleFlashes) {
      ctx.save();
      ctx.translate(mf.x, mf.y);
      ctx.rotate(mf.angle);
      ctx.globalAlpha = Math.max(0, mf.life / mf.maxLife);
      if (flashSpr) {
        ctx.drawImage(flashSpr, -8, -11, 22, 22);
      } else {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-4, -4, 10, 8);
      }
      ctx.restore();
    }

    for (const ex of this.explosions) {
      const t = ex.life / ex.maxLife;
      const spr = this.sprites.itemsFx[2] || null;
      const sz = (1 + (1 - t) * 0.8) * 68 * ex.scale;
      ctx.globalAlpha = Math.min(1, t * 1.6);
      if (spr) {
        ctx.drawImage(spr, ex.x - sz * 0.5, ex.y - sz * 0.5, sz, sz);
      } else {
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, sz * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    let lastAlpha = -1;
    let lastColor = '';
    for (let i = 0; i < this.particles.capacity; i++) {
      if (this.particles.life[i] <= 0) continue;
      const px = this.particles.x[i];
      const py = this.particles.y[i];
      if (px < minVisX || px > maxVisX || py < minVisY || py > maxVisY) continue;
      const rawA = Math.max(0, Math.min(1, this.particles.life[i] / this.particles.maxLife[i]));
      const qA = rawA > 0.75 ? 1 : rawA > 0.5 ? 0.75 : rawA > 0.25 ? 0.5 : 0.25;
      if (qA !== lastAlpha) {
        ctx.globalAlpha = qA;
        lastAlpha = qA;
      }
      const col = PARTICLE_COLORS[this.particles.colorIndex[i]] || '#ffffff';
      if (col !== lastColor) {
        ctx.fillStyle = col;
        lastColor = col;
      }
      const s = this.particles.size[i];
      ctx.fillRect(px - s * 0.5, py - s * 0.5, s, s);
    }
    ctx.globalAlpha = 1;

    for (const ft of this.floatingTexts) {
      ctx.globalAlpha = Math.min(1, ft.life / 0.4);
      drawPixelText(ctx, ft.text, ft.x, ft.y, 1.4, ft.color, '#05070c', 'center');
    }
    ctx.globalAlpha = 1;

    // 9B. High-Contrast 2D Day/Night Lightmap (quarter-res darkness cutout + bright streetlamps, headlights & lit windows)
    if (dayNight.tintAlpha > 0.01) {
      const lightStrength = Math.min(1, dayNight.nightFactor);
      const lw = Math.max(64, Math.ceil(this.viewW * 0.25));
      const lh = Math.max(48, Math.ceil(this.viewH * 0.25));
      if (!this.nightLightCanvas) {
        this.nightLightCanvas = document.createElement('canvas');
      }
      if (this.nightLightCanvas.width !== lw || this.nightLightCanvas.height !== lh) {
        this.nightLightCanvas.width = lw;
        this.nightLightCanvas.height = lh;
      }
      const lctx = this.nightLightCanvas.getContext('2d');

      if (lctx) {
        lctx.save();
        lctx.setTransform(1, 0, 0, 1, 0, 0);
        lctx.globalCompositeOperation = 'source-over';
        lctx.clearRect(0, 0, lw, lh);
        lctx.globalAlpha = dayNight.tintAlpha;
        lctx.fillStyle = dayNight.tintColor;
        lctx.fillRect(0, 0, lw, lh);

        if (dayNight.lightsOn) {
          lctx.globalCompositeOperation = 'destination-out';
          const sx = lw / effW;
          const sy = lh / effH;
          lctx.scale(sx, sy);
          lctx.translate(-cx, -cy);

          if (activeInterior && activeWall) {
            // Keep the active cutaway interior warmly illuminated even at night
            lctx.fillStyle = 'rgba(0,0,0,0.88)';
            lctx.fillRect(activeWall.x, activeWall.y, activeWall.w, activeWall.h);
          }

          const punchSpr = this.nightPunchSprite;
          const punchCircle = (px: number, py: number, rad: number, strength: number) => {
            if (!punchSpr) return;
            lctx.globalAlpha = Math.max(0, Math.min(1, strength));
            lctx.drawImage(punchSpr, px - rad, py - rad, rad * 2, rad * 2);
          };

          // Bright cutouts under every upright streetlamp
          for (let i = 0; i < this.cityProps.length; i++) {
            const prop = this.cityProps[i];
            if (prop.broken || prop.kind !== 'lamp') continue;
            if (prop.x < minVisX - 80 || prop.x > maxVisX + 80 || prop.y < minVisY - 80 || prop.y > maxVisY + 80) continue;
            punchCircle(prop.x, prop.y - 6, 122, 0.94 * lightStrength);
          }

          // Proportional dual headlamp beams originating directly from front headlamp lenses
          const hpSpr = this.nightHeadlightPunchSprite;
          for (let i = 0; i < this.vehicles.length; i++) {
            const v = this.vehicles[i];
            if (v.exploded) continue;
            if (v.driver === 'none' && v.id !== this.player.vehicleId) continue;
            if (v.x < minVisX - 180 || v.x > maxVisX + 180 || v.y < minVisY - 180 || v.y > maxVisY + 180) continue;

            if (hpSpr) {
              lctx.save();
              lctx.translate(v.x, v.y);
              lctx.rotate(v.angle + Math.PI / 2);
              lctx.globalAlpha = lightStrength;
              if (v.kind === 'moto') {
                lctx.drawImage(hpSpr, -22, -190, 44, 160);
              } else {
                lctx.drawImage(hpSpr, -31, -190, 44, 160);
                lctx.drawImage(hpSpr, -13, -190, 44, 160);
              }
              lctx.restore();
            }
            const fwdX = Math.cos(v.angle);
            const fwdY = Math.sin(v.angle);
            const perpX = -fwdY;
            const perpY = fwdX;
            const offsets = v.kind === 'moto' ? [0] : [-10.5, 10.5];
            for (const lat of offsets) {
              punchCircle(v.x + fwdX * 38 + perpX * lat, v.y + fwdY * 38 + perpY * lat, 16, 0.55 * lightStrength);
            }
          }

          // Lit shopfronts & open doorways (closed doors stay dark!)
          for (const d of CITY_DOORWAYS) {
            if (closedIds.has(d.buildingId)) continue;
            if (d.cx < minVisX - 60 || d.cx > maxVisX + 60 || d.cy < minVisY - 60 || d.cy > maxVisY + 60) continue;
            punchCircle(d.cx, d.cy, 62, 0.72 * lightStrength);
          }
          for (const b of CITY_BUILDINGS) {
            if (closedIds.has(b.id)) continue;
            if (b.x + b.w < minVisX || b.x > maxVisX || b.y + b.h < minVisY || b.y > maxVisY) continue;
            if (b.kind === 'house') {
              punchCircle(b.x + b.w * 0.5, b.y + b.h - 4, 40, 0.45 * lightStrength);
            } else if (b.kind === 'store' && !b.openInterior) {
              punchCircle(b.x + b.w * 0.5, b.y + Math.round(b.h * 0.7), 50, 0.52 * lightStrength);
            }
          }

          // Subtle player awareness halo on foot
          if (this.player.vehicleId === null) {
            punchCircle(this.player.x, this.player.y, 44, 0.42 * lightStrength);
          }
          lctx.globalAlpha = 1;
        }
        lctx.restore();

        // Draw carved night darkness cleanly over viewport
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(this.nightLightCanvas, 0, 0, lw, lh, cx, cy, effW, effH);
        ctx.imageSmoothingEnabled = false;
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = activeInterior ? dayNight.tintAlpha * 0.22 : dayNight.tintAlpha;
        ctx.fillStyle = dayNight.tintColor;
        ctx.fillRect(cx, cy, effW, effH);
        ctx.restore();
      }

      if (dayNight.lightsOn) {
        ctx.save();
        // Warm/cool luminous streetlamp blooms & bright bulbs
        for (let i = 0; i < this.cityProps.length; i++) {
          const prop = this.cityProps[i];
          if (prop.broken || prop.kind !== 'lamp') continue;
          if (prop.x < minVisX - 40 || prop.x > maxVisX + 40 || prop.y < minVisY - 40 || prop.y > maxVisY + 40) continue;
          const isModern = (prop.variant ?? 0) % 2 === 1;
          const glowSpr = isModern ? this.lampGlowCool : this.lampGlowWarm;
          ctx.globalAlpha = 0.85 * lightStrength;
          if (glowSpr) {
            ctx.drawImage(glowSpr, prop.x - 78, prop.y - 68);
          }
          ctx.fillStyle = isModern ? '#e0f2fe' : '#fef9c3';
          ctx.globalAlpha = 0.96 * lightStrength;
          ctx.fillRect(prop.x - 3, prop.y - 28, 6, 5);
        }

        // Crisp dual headlamp beams aligned strictly with left (-10.5) & right (+10.5) front lenses
        const coneSpr = this.headlightConeSprite;
        for (let i = 0; i < this.vehicles.length; i++) {
          const v = this.vehicles[i];
          if (v.exploded) continue;
          if (v.x < minVisX - 180 || v.x > maxVisX + 180 || v.y < minVisY - 180 || v.y > maxVisY + 180) continue;
          if (v.driver === 'none' && v.id !== this.player.vehicleId) continue;

          ctx.save();
          ctx.translate(v.x, v.y);
          ctx.rotate(v.angle + Math.PI / 2);
          ctx.globalAlpha = 0.90 * lightStrength;
          if (coneSpr) {
            if (v.kind === 'moto') {
              ctx.drawImage(coneSpr, -20, -178, 40, 148);
            } else {
              ctx.drawImage(coneSpr, -28, -183, 35, 152);
              ctx.drawImage(coneSpr, -7, -183, 35, 152);
            }
          }
          ctx.fillStyle = '#fefce8';
          if (v.kind === 'moto') {
            ctx.fillRect(-3, -34, 6, 4);
          } else {
            ctx.fillRect(-13, -34, 5, 4);
            ctx.fillRect(8, -34, 5, 4);
          }
          ctx.restore();
        }

        // Glowing warm house windows & open entrances at night (closed buildings stay shuttered!)
        ctx.globalAlpha = 0.65 * lightStrength;
        ctx.fillStyle = '#fde68a';
        for (const b of CITY_BUILDINGS) {
          if (closedIds.has(b.id)) continue;
          if (b.x + b.w < minVisX || b.x > maxVisX || b.y + b.h < minVisY || b.y > maxVisY) continue;
          if (b.kind === 'house') {
            ctx.fillRect(b.x + Math.round(b.w * 0.34), b.y + Math.round(b.h * 0.66), 7, 3);
            if (b.w >= 68) {
              ctx.fillRect(b.x + Math.round(b.w * 0.58), b.y + Math.round(b.h * 0.66), 7, 3);
            }
          } else if (b.kind === 'store' && !b.openInterior) {
            ctx.fillRect(b.x + Math.floor(b.w * 0.5) - 10, b.y + Math.round(b.h * 0.68), 20, 3);
          }
        }
        ctx.globalAlpha = 0.34 * lightStrength;
        for (const d of CITY_DOORWAYS) {
          if (closedIds.has(d.buildingId)) continue;
          if (d.x + d.w < minVisX || d.x > maxVisX || d.y + d.h < minVisY || d.y > maxVisY) continue;
          ctx.fillRect(d.x - 2, d.y - 2, d.w + 4, d.h + 4);
        }
        ctx.restore();
      }
    }

    ctx.restore(); // end world translate

    // Show clean interior title plaque above cutaway room while inside any house, store, or landmark
    if (activeInterior && activeWall) {
      const floorTag = buildingHasSecondFloor(activeInterior) ? ` · ${this.playerFloor}º ANDAR` : '';
      const label = `${activeInterior.name.toUpperCase()}${floorTag}`;
      const rx = Math.round((activeWall.x + activeWall.w * 0.5 - cx) * CAM_ZOOM);
      const ry = Math.max(14, Math.round((activeWall.y - 14 - cy) * CAM_ZOOM));
      drawPixelText(ctx, label, rx, ry, 1.15, activeInterior.accent, '#05070c', 'center');
    }

    // 10. Screen-space Low HP Vignette & Live Pre-Baked Minimap
    if (this.phase === 'playing') {
      if (this.stats.health <= 30) {
        const pulse = 0.22 + Math.sin(this.animClock * 7) * 0.1;
        ctx.strokeStyle = `rgba(239, 68, 68, ${pulse})`;
        ctx.lineWidth = 28;
        ctx.strokeRect(0, 0, this.viewW, this.viewH);
      }
      this.renderMinimap(ctx);
    }
  }

  private renderMinimap(ctx: CanvasRenderingContext2D) {
    const mw = 156;
    const mh = 117;
    const mx = 14;
    const my = this.viewH - mh - 14;
    const sx = mw / CITY_W;
    const sy = mh / CITY_H;

    if (this.minimapCacheCanvas) {
      ctx.drawImage(this.minimapCacheCanvas, mx, my);
    }

    ctx.fillStyle = '#94a3b8';
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.exploded || v.kind === 'police' || v.kind === 'swat') continue;
      ctx.fillRect(mx + v.x * sx - 1.5, my + v.y * sy - 1.5, 3, 3);
    }
    ctx.fillStyle = '#60a5fa';
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.exploded || (v.kind !== 'police' && v.kind !== 'swat')) continue;
      ctx.fillRect(mx + v.x * sx - 1.5, my + v.y * sy - 1.5, 3, 3);
    }

    ctx.fillStyle = '#3b82f6';
    for (let i = 0; i < this.pedestrians.length; i++) {
      const ped = this.pedestrians[i];
      if (ped.state === 'ko' || ped.kind !== 'cop') continue;
      ctx.fillRect(mx + ped.x * sx - 1.5, my + ped.y * sy - 1.5, 3, 3);
    }
    ctx.fillStyle = '#c084fc';
    for (let i = 0; i < this.pedestrians.length; i++) {
      const ped = this.pedestrians[i];
      if (ped.state === 'ko' || ped.kind === 'pedestrian' || ped.kind === 'cop' || ped.kind === 'boss') continue;
      ctx.fillRect(mx + ped.x * sx - 1.5, my + ped.y * sy - 1.5, 3, 3);
    }
    ctx.fillStyle = '#fbbf24';
    for (let i = 0; i < this.pedestrians.length; i++) {
      const ped = this.pedestrians[i];
      if (ped.state === 'ko' || ped.kind !== 'boss') continue;
      ctx.fillRect(mx + ped.x * sx - 1.5, my + ped.y * sy - 1.5, 3, 3);
    }

    if (this.stats.wantedLevel > 0 && this.policeSearch.active && !this.policeSearch.spottedByPolice) {
      const lkpMx = mx + this.policeSearch.lastKnownX * sx;
      const lkpMy = my + this.policeSearch.lastKnownY * sy;
      const rPx = Math.max(6, Math.min(26, this.policeSearch.searchRadius * sx));
      ctx.save();
      ctx.strokeStyle = this.policeSearch.vehicleDisguised
        ? 'rgba(56, 189, 248, 0.75)'
        : 'rgba(251, 191, 36, 0.78)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(lkpMx, lkpMy, rPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (!this.mission.completed) {
      const pulse = Math.sin(this.animClock * 7) > 0 ? 4 : 3;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(mx + this.mission.targetX * sx, my + this.mission.targetY * sy, pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(mx + this.player.x * sx, my + this.player.y * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  public useMovementAim() { this.hasPointer = false; }

  private bindInput() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);

    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    this.audio.unlock();
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (this.phase === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
      this.startGame(false);
      return;
    }
    if (this.phase === 'cutscene') {
      if (e.code === 'Space' || e.code === 'Enter') {
        this.advanceCutscene();
        return;
      }
      if (e.code === 'Escape') {
        this.skipCutscene();
        return;
      }
    }
    if ((e.code === 'Escape' || e.code === 'KeyP') && (this.phase === 'playing' || this.phase === 'paused')) {
      if (this.phase === 'playing') this.pauseGame();
      else this.resumeGame();
      return;
    }
    if (e.code === 'KeyM') {
      this.toggleMute();
      return;
    }
    if (e.code === 'KeyT') {
      this.toggleDayNight();
      return;
    }
    if (!this.keysHeld.has(e.code)) {
      this.justPressed.add(e.code);
    }
    this.keysHeld.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
  };

  private handleWindowBlur = () => {
    this.keysHeld.clear();
    this.mouseDown = false;
  };

  private handleVisibility = () => {
    if (document.hidden) {
      this.keysHeld.clear();
      this.mouseDown = false;
    }
  };

  private handlePointerMove = (e: PointerEvent) => {
    this.pointerScreenX = e.clientX;
    this.pointerScreenY = e.clientY;
    this.hasPointer = true;
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.audio.unlock();
    if (e.button !== 0) return;
    if (this.phase === 'cutscene') {
      this.advanceCutscene();
      return;
    }
    this.pointerScreenX = e.clientX;
    this.pointerScreenY = e.clientY;
    this.hasPointer = true;
    this.mouseDown = true;
  };

  private handlePointerUp = () => {
    this.mouseDown = false;
  };

  public dispose() {
    this.isDisposed = true;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
  }
}
