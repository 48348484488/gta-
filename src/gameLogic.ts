export type GamePhase = 'title' | 'cutscene' | 'playing' | 'paused' | 'victory' | 'gameover';
export type PedestrianKind = 'pedestrian' | 'gangster' | 'cop' | 'vinnie' | 'boss';
export type VehicleKind =
  | 'sports'
  | 'police'
  | 'taxi'
  | 'muscle'
  | 'pickup'
  | 'van'
  | 'convertible'
  | 'ambulance'
  | 'moto'
  | 'hatch'
  | 'swat'
  | 'limo'
  | 'suv'
  | 'lowrider'
  | 'cargo';
export type WeaponKind = 'fists' | 'pistol' | 'smg';
export type PropKind = 'palm' | 'lamp' | 'hydrant' | 'crate' | 'bench';
export type FloorKind = 'marble' | 'wood' | 'club' | 'casino' | 'garage' | 'brick';
export type FurnitureKind =
  | 'counter'
  | 'counterSteel'
  | 'counterNeon'
  | 'counterMarble'
  | 'counterGold'
  | 'counterBlue'
  | 'counterBronze'
  | 'counterCyan'
  | 'counterRust'
  | 'pokerTable'
  | 'pokerTableRed'
  | 'poolTable'
  | 'poolTableBlue'
  | 'rouletteTable'
  | 'slotMachines'
  | 'slotMachinesCyan'
  | 'djBooth'
  | 'djBoothCyan'
  | 'jailCell'
  | 'vault'
  | 'vaultFederal'
  | 'gunRack'
  | 'displayCase'
  | 'displayJewelry'
  | 'displayBullion'
  | 'sofa'
  | 'sofaTeal'
  | 'sofaPurple'
  | 'sofaGold'
  | 'desk'
  | 'deskSteel'
  | 'coffeeTable'
  | 'coffeeTableSlate'
  | 'coffeeTableGold'
  | 'coffeeTableGarage'
  | 'lift'
  | 'garageBench'
  | 'garageBenchBlue'
  | 'showroomCar'
  | 'showroomCarRed'
  | 'crate'
  | 'crateWood'
  | 'crateGold'
  | 'crateMetal'
  | 'crateGarage'
  | 'bed'
  | 'diningTable'
  | 'kitchen'
  | 'retailShelf'
  | 'rug';

export const CAM_ZOOM = 1.48;

export function computeCenteredCamera(
  focusX: number,
  focusY: number,
  viewW: number,
  viewH: number,
  zoom = CAM_ZOOM,
  cityW = CITY_W,
  cityH = CITY_H
): { camX: number; camY: number; effW: number; effH: number } {
  const safeZoom = Math.max(0.5, zoom);
  const effW = Math.min(cityW, Math.max(160, viewW / safeZoom));
  const effH = Math.min(cityH, Math.max(120, viewH / safeZoom));
  const maxCamX = Math.max(0, cityW - effW);
  const maxCamY = Math.max(0, cityH - effH);
  const camX = Math.max(0, Math.min(maxCamX, focusX - effW * 0.5));
  const camY = Math.max(0, Math.min(maxCamY, focusY - effH * 0.5));
  return { camX, camY, effW, effH };
}

export function screenToWorldCoords(
  sx: number,
  sy: number,
  camX: number,
  camY: number,
  zoom = CAM_ZOOM
): { x: number; y: number } {
  const safeZoom = Math.max(0.5, zoom);
  return {
    x: sx / safeZoom + camX,
    y: sy / safeZoom + camY,
  };
}

export const CITY_W = 3240;
export const CITY_H = 2280;

// Wide Realistic Grid Avenues (200px wide, 2 wide directional lanes each: ±50px from center)
export const H_AVENUE_YS = [20, 620, 1300, 2060] as const;
export const V_AVENUE_XS = [20, 720, 1520, 2320, 3020] as const;
export const ROAD_WIDTH = 200;
export const LANE_OFFSET = 50;
export const WALL_THICKNESS = 14;

export interface DoorwaySpec {
  side: 'north' | 'south' | 'east' | 'west';
  centerOffset: number;
  width: number;
}

export interface InteriorFurnitureSpec {
  kind: FurnitureKind;
  x: number;
  y: number;
  w: number;
  h: number;
  solid: boolean;
}

export interface CityBuilding {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'store' | 'bank' | 'club' | 'safehouse' | 'precinct' | 'spray' | 'house';
  name: string;
  accent: string;
  roofColor?: string;
  openInterior?: boolean;
  floorKind?: FloorKind;
  doors?: DoorwaySpec[];
  furniture?: InteriorFurnitureSpec[];
  pad?: { x: number; y: number; radius: number; label: string };
}

export interface CityBlockRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export const CITY_BLOCKS: CityBlockRect[] = [
  // Row 1 (y: 260..580)
  { id: 'block-0', x: 260, y: 260, w: 420, h: 320 },
  { id: 'block-1', x: 960, y: 260, w: 520, h: 320 },
  { id: 'block-2', x: 1760, y: 260, w: 520, h: 320 },
  { id: 'block-3', x: 2560, y: 260, w: 420, h: 320 },
  // Row 2 (y: 860..1260)
  { id: 'block-4', x: 260, y: 860, w: 420, h: 400 },
  { id: 'block-5', x: 960, y: 860, w: 520, h: 400 },
  { id: 'block-6', x: 1760, y: 860, w: 520, h: 400 },
  { id: 'block-7', x: 2560, y: 860, w: 420, h: 400 },
  // Row 3 (y: 1540..2020)
  { id: 'block-8', x: 260, y: 1540, w: 420, h: 480 },
  { id: 'block-9', x: 960, y: 1540, w: 520, h: 480 },
  { id: 'block-10', x: 1760, y: 1540, w: 520, h: 480 },
  { id: 'block-11', x: 2560, y: 1540, w: 420, h: 480 },
];

export interface SolidObstacleRect {
  x: number;
  y: number;
  w: number;
  h: number;
  isWall: boolean;
  blocksBullets?: boolean;
}

export interface CityDoorwayRect {
  buildingId: string;
  side: DoorwaySpec['side'];
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

export type HouseArchetype = 'l_villa' | 'sobrado_2floor' | 'coastal_deck' | 'u_courtyard';

export interface WindowSpec {
  side: 'north' | 'south' | 'east' | 'west';
  x: number;
  y: number;
  w: number;
  h: number;
  isGlassWall?: boolean;
}

export interface StairSpec {
  x: number;
  y: number;
  w: number;
  h: number;
  direction: 'up' | 'down';
}

export interface RoomRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface BuildingBlueprint {
  floor: 1 | 2;
  hasSecondFloor: boolean;
  houseArchetype: HouseArchetype | null;
  roomRects: RoomRect[];
  wallRects: SolidObstacleRect[];
  doorways: CityDoorwayRect[];
  windows: WindowSpec[];
  stairs: StairSpec | null;
  furniture: InteriorFurnitureSpec[];
}

export const CITY_BUILDINGS: CityBuilding[] = [
  // =========================================================================
  // BLOCK 0 (x:260..680, y:260..580) — Esconderijo (2 Andares) + Mercadinho
  // =========================================================================
  {
    id: 'safehouse',
    x: 260,
    y: 270,
    w: 204,
    h: 310,
    kind: 'safehouse',
    name: 'Esconderijo',
    accent: '#22d3ee',
    openInterior: true,
    floorKind: 'wood',
    doors: [{ side: 'south', centerOffset: 0, width: 58 }],
    furniture: [
      { kind: 'rug', x: 362, y: 446, w: 88, h: 98, solid: false },
      { kind: 'sofa', x: 308, y: 376, w: 54, h: 28, solid: true },
      { kind: 'coffeeTable', x: 406, y: 392, w: 40, h: 26, solid: true },
      { kind: 'desk', x: 308, y: 472, w: 54, h: 30, solid: true },
      { kind: 'kitchen', x: 408, y: 310, w: 58, h: 28, solid: true },
    ],
  },
  {
    id: 'shop-0c',
    x: 472,
    y: 360,
    w: 208,
    h: 220,
    kind: 'store',
    name: 'Mercadinho',
    accent: '#10b981',
    openInterior: true,
    doors: [{ side: 'south', centerOffset: 0, width: 208 * 184 / 910 }],
  },

  // =========================================================================
  // BLOCK 1 (x:960..1480, y:260..580) — Banco Central (2 Andares)
  // =========================================================================
  {
    id: 'bank',
    x: 980,
    y: 264,
    w: 480,
    h: 316,
    kind: 'bank',
    name: 'Banco Central',
    accent: '#fbbf24',
    openInterior: true,
    floorKind: 'marble',
    doors: [{ side: 'south', centerOffset: 0, width: 84 }],
    furniture: [
      { kind: 'rug', x: 1220, y: 454, w: 120, h: 126, solid: false },
      { kind: 'vault', x: 1220, y: 312, w: 96, h: 56, solid: true },
      { kind: 'counter', x: 1068, y: 456, w: 82, h: 42, solid: true },
      { kind: 'displayJewelry', x: 1372, y: 456, w: 82, h: 42, solid: true },
      { kind: 'crate', x: 1054, y: 326, w: 42, h: 42, solid: true },
    ],
    pad: { x: 1220, y: 392, radius: 46, label: 'COFRE' },
  },

  // =========================================================================
  // BLOCK 2 (x:1760..2280, y:260..580) — Ammunation
  // =========================================================================
  {
    id: 'ammunation',
    x: 1840,
    y: 268,
    w: 360,
    h: 312,
    kind: 'store',
    name: 'Ammunation',
    accent: '#38bdf8',
    openInterior: true,
    floorKind: 'brick',
    doors: [{ side: 'south', centerOffset: 0, width: 72 }],
    furniture: [
      { kind: 'gunRack', x: 2020, y: 322, w: 106, h: 46, solid: true },
      { kind: 'displayCase', x: 1922, y: 472, w: 72, h: 42, solid: true },
      { kind: 'counterSteel', x: 2118, y: 472, w: 72, h: 40, solid: true },
      { kind: 'crateWood', x: 1904, y: 332, w: 40, h: 40, solid: true },
    ],
    pad: { x: 2020, y: 422, radius: 46, label: 'ARMAS $150' },
  },

  // =========================================================================
  // BLOCK 3 (x:2560..2980, y:260..580) — Delegacia (2 Andares)
  // =========================================================================
  {
    id: 'precinct',
    x: 2580,
    y: 266,
    w: 380,
    h: 314,
    kind: 'precinct',
    name: 'Delegacia',
    accent: '#3b82f6',
    openInterior: true,
    floorKind: 'marble',
    doors: [{ side: 'south', centerOffset: 0, width: 76 }],
    furniture: [
      { kind: 'jailCell', x: 2664, y: 336, w: 92, h: 66, solid: true },
      { kind: 'deskSteel', x: 2848, y: 340, w: 74, h: 50, solid: true },
      { kind: 'counterBlue', x: 2668, y: 476, w: 80, h: 42, solid: true },
      { kind: 'coffeeTableSlate', x: 2860, y: 476, w: 54, h: 34, solid: true },
    ],
  },

  // =========================================================================
  // BLOCK 4 (x:260..680, y:860..1260) — Clube Vice + Café Vice + Sobrado 404 (2 Andares)
  // =========================================================================
  {
    id: 'shop-4c',
    x: 260,
    y: 860,
    w: 196,
    h: 176,
    kind: 'store',
    name: 'Café Vice',
    accent: '#fbbf24',
  },
  {
    id: 'house-4b',
    x: 260,
    y: 1076,
    w: 196,
    h: 184,
    kind: 'house',
    name: 'Sobrado 404',
    accent: '#22d3ee',
    roofColor: '#1e3a8a',
  },
  {
    id: 'club',
    x: 466,
    y: 944,
    w: 214,
    h: 316,
    kind: 'club',
    name: 'Clube Vice',
    accent: '#f472b6',
    openInterior: true,
    floorKind: 'club',
    doors: [
      { side: 'east', centerOffset: -44, width: 74 },
      { side: 'south', centerOffset: 0, width: 68 },
    ],
    furniture: [
      { kind: 'djBooth', x: 522, y: 994, w: 62, h: 38, solid: true },
      { kind: 'counterNeon', x: 516, y: 1138, w: 44, h: 58, solid: true },
      { kind: 'pokerTableRed', x: 622, y: 1152, w: 54, h: 54, solid: true },
      { kind: 'sofaPurple', x: 626, y: 978, w: 52, h: 28, solid: true },
    ],
    pad: { x: 598, y: 1068, radius: 46, label: 'ENCONTRO' },
  },

  // =========================================================================
  // BLOCK 5 (x:960..1480, y:860..1260) — Concessionária + Floricultura + Casa 101
  // =========================================================================
  {
    id: 'shop-5c',
    x: 960,
    y: 860,
    w: 204,
    h: 176,
    kind: 'store',
    name: 'Floricultura',
    accent: '#10b981',
  },
  {
    id: 'house-0a',
    x: 960,
    y: 1076,
    w: 204,
    h: 184,
    kind: 'house',
    name: 'Casa 101',
    accent: '#f97316',
    roofColor: '#9a3412',
  },
  {
    id: 'carshop',
    x: 1176,
    y: 940,
    w: 304,
    h: 320,
    kind: 'store',
    name: 'Concessionária',
    accent: '#ef4444',
    openInterior: true,
    floorKind: 'marble',
    doors: [
      { side: 'south', centerOffset: -18, width: 56 },
      { side: 'south', centerOffset: 76, width: 82 },
    ],
    furniture: [
      { kind: 'showroomCar', x: 1284, y: 1084, w: 52, h: 82, solid: true },
      { kind: 'counterMarble', x: 1234, y: 1198, w: 54, h: 30, solid: true },
      { kind: 'sofaGold', x: 1418, y: 984, w: 52, h: 28, solid: true },
      { kind: 'coffeeTableGold', x: 1236, y: 980, w: 42, h: 24, solid: true },
    ],
  },

  // =========================================================================
  // BLOCK 6 (x:1760..2280, y:860..1260) — Cassino da Orla
  // =========================================================================
  {
    id: 'casino',
    x: 1820,
    y: 936,
    w: 400,
    h: 324,
    kind: 'bank',
    name: 'Cassino da Orla',
    accent: '#fbbf24',
    openInterior: true,
    floorKind: 'casino',
    doors: [{ side: 'south', centerOffset: 0, width: 82 }],
    furniture: [
      { kind: 'slotMachines', x: 1986, y: 980, w: 98, h: 38, solid: true },
      { kind: 'rouletteTable', x: 1912, y: 1134, w: 68, h: 68, solid: true },
      { kind: 'pokerTable', x: 2126, y: 1134, w: 68, h: 68, solid: true },
      { kind: 'sofaTeal', x: 2144, y: 980, w: 56, h: 30, solid: true },
    ],
    pad: { x: 2020, y: 1056, radius: 52, label: 'CHEFÃO' },
  },

  // =========================================================================
  // BLOCK 7 (x:2560..2980, y:860..1260) — Garagem Leste + Casa 103 + Oficina
  // =========================================================================
  {
    id: 'eastgarage',
    x: 2560,
    y: 936,
    w: 206,
    h: 324,
    kind: 'safehouse',
    name: 'Garagem Leste',
    accent: '#34d399',
    openInterior: true,
    floorKind: 'garage',
    doors: [{ side: 'west', centerOffset: 0, width: 108 }],
    furniture: [
      { kind: 'garageBenchBlue', x: 2706, y: 984, w: 62, h: 34, solid: true },
      { kind: 'showroomCarRed', x: 2704, y: 1188, w: 50, h: 78, solid: true },
      { kind: 'crateMetal', x: 2608, y: 984, w: 34, h: 34, solid: true },
      { kind: 'coffeeTableGarage', x: 2610, y: 1198, w: 40, h: 28, solid: true },
    ],
  },
  {
    id: 'house-0b',
    x: 2776,
    y: 860,
    w: 204,
    h: 178,
    kind: 'house',
    name: 'Casa 103',
    accent: '#38bdf8',
    roofColor: '#334155',
  },
  {
    id: 'shop-7c',
    x: 2776,
    y: 1076,
    w: 204,
    h: 184,
    kind: 'store',
    name: 'Oficina',
    accent: '#f59e0b',
  },

  // =========================================================================
  // BLOCK 8 (x:260..680, y:1540..2020) — Pay'n'Spray + Padaria Sol + Sobrado 803
  // =========================================================================
  {
    id: 'paintspray',
    x: 336,
    y: 1584,
    w: 344,
    h: 214,
    kind: 'spray',
    name: "Pay'n'Spray",
    accent: '#34d399',
    openInterior: true,
    floorKind: 'garage',
    doors: [{ side: 'east', centerOffset: 0, width: 108 }],
    furniture: [
      { kind: 'lift', x: 484, y: 1691, w: 110, h: 86, solid: false },
      { kind: 'garageBench', x: 428, y: 1624, w: 68, h: 32, solid: true },
      { kind: 'crateGarage', x: 382, y: 1746, w: 36, h: 36, solid: true },
      { kind: 'counterRust', x: 586, y: 1624, w: 62, h: 32, solid: true },
    ],
    pad: { x: 484, y: 1691, radius: 56, label: 'LIMPAR ★ $250' },
  },
  {
    id: 'shop-0e',
    x: 260,
    y: 1836,
    w: 204,
    h: 184,
    kind: 'store',
    name: 'Padaria Sol',
    accent: '#f59e0b',
  },
  {
    id: 'house-8b',
    x: 476,
    y: 1836,
    w: 204,
    h: 184,
    kind: 'house',
    name: 'Sobrado 803',
    accent: '#f97316',
    roofColor: '#9a3412',
  },

  // =========================================================================
  // BLOCK 9 (x:960..1480, y:1540..2020) — Reserva Federal + Café Central + Farmácia
  // =========================================================================
  {
    id: 'shop-1a',
    x: 960,
    y: 1540,
    w: 252,
    h: 176,
    kind: 'store',
    name: 'Café Central',
    accent: '#f97316',
  },
  {
    id: 'shop-1c',
    x: 1228,
    y: 1540,
    w: 252,
    h: 176,
    kind: 'store',
    name: 'Farmácia',
    accent: '#14b8a6',
  },
  {
    id: 'reserve',
    x: 1020,
    y: 1756,
    w: 400,
    h: 264,
    kind: 'bank',
    name: 'Reserva Federal',
    accent: '#f59e0b',
    openInterior: true,
    floorKind: 'marble',
    doors: [{ side: 'south', centerOffset: 0, width: 80 }],
    furniture: [
      { kind: 'vaultFederal', x: 1220, y: 1806, w: 92, h: 52, solid: true },
      { kind: 'crateGold', x: 1094, y: 1878, w: 44, h: 44, solid: true },
      { kind: 'displayBullion', x: 1346, y: 1878, w: 74, h: 46, solid: true },
      { kind: 'counterBronze', x: 1220, y: 1938, w: 88, h: 36, solid: true },
    ],
  },

  // =========================================================================
  // BLOCK 10 (x:1760..2280, y:1540..2020) — Boate Neon + Pizzaria + Barbearia + Casa 1001
  // =========================================================================
  {
    id: 'shop-2c',
    x: 1760,
    y: 1540,
    w: 252,
    h: 176,
    kind: 'store',
    name: 'Pizzaria',
    accent: '#ef4444',
  },
  {
    id: 'shop-2a',
    x: 2028,
    y: 1540,
    w: 252,
    h: 176,
    kind: 'store',
    name: 'Barbearia',
    accent: '#ec4899',
  },
  {
    id: 'house-10a',
    x: 1760,
    y: 1812,
    w: 252,
    h: 208,
    kind: 'house',
    name: 'Casa 1001',
    accent: '#06b6d4',
    roofColor: '#115e59',
  },
  {
    id: 'underground',
    x: 2028,
    y: 1756,
    w: 252,
    h: 264,
    kind: 'club',
    name: 'Boate Neon',
    accent: '#a855f7',
    openInterior: true,
    floorKind: 'club',
    doors: [{ side: 'south', centerOffset: 0, width: 76 }],
    furniture: [
      { kind: 'djBoothCyan', x: 2154, y: 1802, w: 92, h: 38, solid: true },
      { kind: 'poolTableBlue', x: 2086, y: 1894, w: 50, h: 64, solid: true },
      { kind: 'slotMachinesCyan', x: 2224, y: 1878, w: 48, h: 50, solid: true },
      { kind: 'counterCyan', x: 2224, y: 1962, w: 46, h: 32, solid: true },
    ],
  },

  // =========================================================================
  // BLOCK 11 (x:2560..2980, y:1540..2020) — Porto Sul + Lanchonete + Joalheria + Peixaria
  // =========================================================================
  {
    id: 'shop-3b',
    x: 2560,
    y: 1540,
    w: 204,
    h: 176,
    kind: 'store',
    name: 'Lanchonete',
    accent: '#fb923c',
  },
  {
    id: 'shop-6e',
    x: 2776,
    y: 1540,
    w: 204,
    h: 176,
    kind: 'store',
    name: 'Joalheria',
    accent: '#fbbf24',
  },
  {
    id: 'southport',
    x: 2560,
    y: 1756,
    w: 204,
    h: 264,
    kind: 'safehouse',
    name: 'Porto Sul',
    accent: '#06b6d4',
  },
  {
    id: 'shop-11c',
    x: 2776,
    y: 1812,
    w: 204,
    h: 208,
    kind: 'store',
    name: 'Peixaria',
    accent: '#14b8a6',
  },
];

export function getBuildingDoorSide(b: CityBuilding): DoorwaySpec['side'] {
  if (b.doors && b.doors.length > 0) return b.doors[0].side;
  return 'south';
}

export function getHouseArchetype(b: CityBuilding): HouseArchetype | null {
  if (b.kind !== 'house') return null;
  if (b.id === 'house-0a') return 'l_villa';
  if (b.id === 'house-4b' || b.id === 'house-8b') return 'sobrado_2floor';
  if (b.id === 'house-10a' || b.id === 'house-11a') return 'coastal_deck';
  if (b.id === 'house-0b') return 'u_courtyard';
  let sum = 0;
  for (let i = 0; i < b.id.length; i++) sum = (sum * 31 + b.id.charCodeAt(i)) | 0;
  const order: HouseArchetype[] = ['l_villa', 'sobrado_2floor', 'coastal_deck', 'u_courtyard'];
  return order[Math.abs(sum) % order.length];
}

export function buildingHasSecondFloor(b: CityBuilding): boolean {
  if (b.id === 'safehouse' || b.id === 'shop-6e' || b.id === 'bank' || b.id === 'precinct') {
    return true;
  }
  return getHouseArchetype(b) === 'sobrado_2floor';
}

export type InteriorWallMaterial = 'brick' | 'plaster' | 'marble' | 'steel';

export function getBuildingWallMaterial(b: CityBuilding): InteriorWallMaterial {
  if (b.id === 'safehouse' || b.id === 'ammunation' || b.id === 'precinct') return 'brick';
  if (b.id === 'bank' || b.id === 'reserve' || b.id === 'casino' || b.id === 'carshop') return 'marble';
  if (b.id === 'underground' || b.id === 'paintspray' || b.id === 'eastgarage' || b.id === 'southport') {
    return 'steel';
  }
  if (b.kind === 'house') {
    const arch = getHouseArchetype(b);
    return arch === 'l_villa' ? 'brick' : 'plaster';
  }
  const theme = getStoreSpriteTheme(b.id, b.name);
  if (theme === 'bakery' || theme === 'pizzeria') return 'brick';
  if (theme === 'jewelry' || theme === 'pharmacy') return 'marble';
  if (theme === 'autorepair' || theme === 'fishmarket') return 'steel';
  return 'plaster';
}

export function getBuildingWindowStyle(b: CityBuilding): 'wood' | 'store' {
  if (b.kind === 'house' || b.id === 'safehouse' || b.id === 'southport') return 'wood';
  const theme = getStoreSpriteTheme(b.id, b.name);
  if (theme === 'bakery' || theme === 'pizzeria' || theme === 'barber' || theme === 'florist' || theme === 'fishmarket') {
    return 'wood';
  }
  return 'store';
}

export function getBuildingWallRect(b: CityBuilding): { x: number; y: number; w: number; h: number } {
  if (b.openInterior) {
    return { x: b.x, y: b.y, w: b.w, h: b.h };
  }
  const doorSide = getBuildingDoorSide(b);
  const padSide = 4;
  const padBack = 4;
  const padFront = 12;

  const left = doorSide === 'west' ? padFront : padSide;
  const right = doorSide === 'east' ? padFront : padSide;
  const top = doorSide === 'north' ? padFront : padBack;
  const bottom = doorSide === 'south' ? padFront : padBack;

  return {
    x: b.x + left,
    y: b.y + top,
    w: Math.max(54, b.w - left - right),
    h: Math.max(56, b.h - top - bottom),
  };
}

export function getBuildingWallThickness(b: CityBuilding): number {
  return b.openInterior ? WALL_THICKNESS : 8;
}

/**
 * Ground-contact Y threshold for 2.5D painter's-algorithm depth sorting of a building exterior:
 * characters north of the building roof (`footY < sortY`) tuck cleanly behind its roof,
 * while characters south of the facade, on front porches/courtyards, or beside east/west doors
 * render in front of the building so their heads never vanish underneath it.
 */
export function getBuildingDepthSortY(b: CityBuilding): number {
  const wall = getBuildingWallRect(b);
  return wall.y + 22;
}

export function getCharacterDepthSortY(y: number): number {
  return y + 14;
}

export function hasWalkableNorthBackyard(b: CityBuilding, buildings: CityBuilding[] = CITY_BUILDINGS): boolean {
  const wall = getBuildingWallRect(b);
  const minClearY = wall.y - 34;
  for (const other of buildings) {
    if (other.id === b.id) continue;
    const ow = getBuildingWallRect(other);
    const overlapX = ow.x < wall.x + wall.w - 6 && ow.x + ow.w > wall.x + 6;
    if (overlapX && ow.y + ow.h > minClearY && ow.y < wall.y) {
      return false;
    }
  }
  return true;
}

export function getBuildingRoomRects(b: CityBuilding, floor: 1 | 2 = 1): RoomRect[] {
  const wall = getBuildingWallRect(b);
  if (floor === 2 && buildingHasSecondFloor(b)) {
    if (b.id === 'safehouse' || b.id === 'bank' || b.id === 'precinct' || b.id === 'shop-6e') {
      return [wall];
    }
    // Sobrado 2º Andar: spacious upper attic block + centered south dormer alcove overlooking the street
    const mainH = Math.round(wall.h * 0.70);
    const dormW = Math.round(wall.w * 0.42);
    const dormH = Math.round(wall.h * 0.22);
    return [
      {
        x: wall.x + 4,
        y: wall.y + 4,
        w: wall.w - 8,
        h: mainH,
      },
      {
        x: wall.x + Math.round((wall.w - dormW) * 0.5),
        y: wall.y + 4 + mainH,
        w: dormW,
        h: dormH,
      },
    ];
  }

  const arch = getHouseArchetype(b);
  if (arch === 'l_villa') {
    const splitY = wall.y + Math.round(wall.h * 0.65);
    const wingW = Math.round(wall.w * 0.48);
    return [
      { x: wall.x, y: wall.y, w: wall.w, h: splitY - wall.y },
      { x: wall.x, y: splitY, w: wingW, h: wall.y + wall.h - splitY },
    ];
  }
  if (arch === 'sobrado_2floor') {
    const splitY = wall.y + Math.round(wall.h * 0.76);
    const foyerW = Math.round(wall.w * 0.38);
    const foyerX = wall.x + Math.round((wall.w - foyerW) * 0.5);
    return [
      { x: wall.x, y: wall.y, w: wall.w, h: splitY - wall.y },
      { x: foyerX, y: splitY, w: foyerW, h: wall.y + wall.h - splitY },
    ];
  }
  if (arch === 'coastal_deck') {
    const deckLeft = wall.x + Math.round(wall.w * 0.22);
    const splitY = wall.y + Math.round(wall.h * 0.66);
    const rightWingX = wall.x + Math.round(wall.w * 0.46);
    return [
      { x: deckLeft, y: wall.y, w: wall.x + wall.w - deckLeft, h: splitY - wall.y },
      { x: rightWingX, y: splitY, w: wall.x + wall.w - rightWingX, h: wall.y + wall.h - splitY },
    ];
  }
  if (arch === 'u_courtyard') {
    const leftW = Math.round(wall.w * 0.31);
    const rightW = Math.round(wall.w * 0.31);
    const centerX = wall.x + leftW;
    const centerW = wall.w - leftW - rightW;
    const bridgeH = Math.round(wall.h * 0.64);
    return [
      { x: wall.x, y: wall.y, w: leftW, h: wall.h },
      { x: centerX, y: wall.y, w: centerW, h: bridgeH },
      { x: wall.x + wall.w - rightW, y: wall.y, w: rightW, h: wall.h },
    ];
  }

  return [wall];
}

export function getBuildingDoorwaysAndWalls(
  b: CityBuilding,
  floor: 1 | 2 = 1,
  _buildings: CityBuilding[] = CITY_BUILDINGS
): {
  wallRects: SolidObstacleRect[];
  doorways: CityDoorwayRect[];
} {
  const wall = getBuildingWallRect(b);
  const wt = getBuildingWallThickness(b);
  const roomRects = getBuildingRoomRects(b, floor);

  // Build exact perimeter edges via orthogonal cell grid of roomRects
  const xSet = new Set<number>();
  const ySet = new Set<number>();
  for (const r of roomRects) {
    xSet.add(r.x);
    xSet.add(r.x + r.w);
    ySet.add(r.y);
    ySet.add(r.y + r.h);
  }
  const xs = Array.from(xSet).sort((a, c) => a - c);
  const ys = Array.from(ySet).sort((a, c) => a - c);
  const cols = Math.max(0, xs.length - 1);
  const rows = Math.max(0, ys.length - 1);

  const inside: boolean[][] = Array.from({ length: rows }, (_, ry) =>
    Array.from({ length: cols }, (_, cx) => {
      const mx = (xs[cx] + xs[cx + 1]) * 0.5;
      const my = (ys[ry] + ys[ry + 1]) * 0.5;
      return roomRects.some((r) => mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h);
    })
  );

  // Compute doors belonging to Floor 1 (matching real exterior sprite doorways 1:1)
  const doorways: CityDoorwayRect[] = [];
  if (floor === 1) {
    if (b.openInterior && b.doors && b.doors.length > 0) {
      for (const d of b.doors) {
        const isHoriz = d.side === 'north' || d.side === 'south';
        const spanStart = isHoriz ? wall.x : wall.y + wt;
        const spanLen = isHoriz ? wall.w : wall.h - wt * 2;
        const mid = spanStart + spanLen * 0.5 + d.centerOffset;
        const d0 = Math.max(spanStart + wt, mid - d.width * 0.5);
        const d1 = Math.min(spanStart + spanLen - wt, mid + d.width * 0.5);
        if (isHoriz) {
          const fy = d.side === 'north' ? wall.y : wall.y + wall.h - wt;
          doorways.push({
            buildingId: b.id,
            side: d.side,
            x: d0,
            y: fy,
            w: d1 - d0,
            h: wt,
            cx: (d0 + d1) * 0.5,
            cy: fy + wt * 0.5,
          });
        } else {
          const fx = d.side === 'west' ? wall.x : wall.x + wall.w - wt;
          doorways.push({
            buildingId: b.id,
            side: d.side,
            x: fx,
            y: d0,
            w: wt,
            h: d1 - d0,
            cx: fx + wt * 0.5,
            cy: (d0 + d1) * 0.5,
          });
        }
      }
    } else {
      const arch = getHouseArchetype(b);
      if (arch === 'l_villa') {
        const splitY = wall.y + Math.round(wall.h * 0.65);
        const rightStart = wall.x + Math.round(wall.w * 0.48);
        const frontCx = rightStart + Math.round((wall.x + wall.w - rightStart) * 0.42);
        const dw = 46;
        doorways.push({
          buildingId: b.id,
          side: 'south',
          x: frontCx - dw * 0.5,
          y: splitY - wt,
          w: dw,
          h: wt,
          cx: frontCx,
          cy: splitY - wt * 0.5,
        });
      } else if (arch === 'sobrado_2floor') {
        const dw = 46;
        const frontCx = wall.x + Math.round(wall.w * 0.5);
        doorways.push({
          buildingId: b.id,
          side: 'south',
          x: frontCx - dw * 0.5,
          y: wall.y + wall.h - wt,
          w: dw,
          h: wt,
          cx: frontCx,
          cy: wall.y + wall.h - wt * 0.5,
        });
      } else if (arch === 'coastal_deck') {
        const splitY = wall.y + Math.round(wall.h * 0.66);
        const frontCx = wall.x + Math.round(wall.w * 0.34);
        const dw = 44;
        doorways.push({
          buildingId: b.id,
          side: 'south',
          x: frontCx - dw * 0.5,
          y: splitY - wt,
          w: dw,
          h: wt,
          cx: frontCx,
          cy: splitY - wt * 0.5,
        });
      } else if (arch === 'u_courtyard') {
        const bridgeBottom = wall.y + Math.round(wall.h * 0.64);
        const frontCx = wall.x + Math.round(wall.w * 0.5);
        const dw = 46;
        doorways.push({
          buildingId: b.id,
          side: 'south',
          x: frontCx - dw * 0.5,
          y: bridgeBottom - wt,
          w: dw,
          h: wt,
          cx: frontCx,
          cy: bridgeBottom - wt * 0.5,
        });
      } else if (b.id === 'southport') {
        const frontCx = wall.x + Math.round(wall.w * 0.5);
        const dw = 54;
        doorways.push({
          buildingId: b.id,
          side: 'south',
          x: frontCx - dw * 0.5,
          y: wall.y + wall.h - wt,
          w: dw,
          h: wt,
          cx: frontCx,
          cy: wall.y + wall.h - wt * 0.5,
        });
      } else {
        // Neighborhood straight storefronts — exact alignment with straight storefront door positions
        const theme = getStoreSpriteTheme(b.id, b.name);
        const frontOffsetRatio =
          theme === 'autorepair'
            ? 0.36
            : theme === 'florist'
              ? 0.40
              : theme === 'cafe'
                ? 0.43
                : theme === 'fishmarket'
                  ? 0.54
                  : 0.50;
        const dw = theme === 'autorepair' ? 86 : 48;
        const frontCx = wall.x + Math.round(wall.w * frontOffsetRatio);
        doorways.push({
          buildingId: b.id,
          side: 'south',
          x: frontCx - dw * 0.5,
          y: wall.y + wall.h - wt,
          w: dw,
          h: wt,
          cx: frontCx,
          cy: wall.y + wall.h - wt * 0.5,
        });
      }
    }
  }

  // Native 3D scale: 20 world units per metre. Narrow residential and
  // ordinary storefront doors before the perimeter is split, so the visual
  // doorway and collision gap always share the same measured dimensions.
  if (floor === 1 && b.id !== 'shop-0c') {
    const residential = b.kind === 'house' || b.kind === 'safehouse';
    for (const d of doorways) {
      const horizontal = d.side === 'north' || d.side === 'south';
      const width = horizontal ? d.w : d.h;
      const target = Math.min(width, residential ? 18 : width >= 75 ? 64 : 28);
      if (horizontal) { d.x = d.cx - target / 2; d.w = target; }
      else { d.y = d.cy - target / 2; d.h = target; }
    }
  }

  const wallRects: SolidObstacleRect[] = [];
  const pushHorizWall = (x0: number, x1: number, wy: number, side: 'north' | 'south') => {
    const cuts = doorways
      .filter((d) => (d.side === 'north' || d.side === 'south') && d.side === side && Math.abs(d.y - wy) <= wt)
      .map((d) => ({ a: Math.max(x0, d.x), b: Math.min(x1, d.x + d.w) }))
      .filter((c) => c.b > c.a)
      .sort((u, v) => u.a - v.a);
    let cur = x0;
    for (const c of cuts) {
      if (c.a > cur) wallRects.push({ x: cur, y: wy, w: c.a - cur, h: wt, isWall: true, blocksBullets: true });
      cur = Math.max(cur, c.b);
    }
    if (cur < x1) wallRects.push({ x: cur, y: wy, w: x1 - cur, h: wt, isWall: true, blocksBullets: true });
  };
  const pushVertWall = (wx: number, y0: number, y1: number, side: 'west' | 'east') => {
    const cuts = doorways
      .filter((d) => (d.side === 'west' || d.side === 'east') && d.side === side && Math.abs(d.x - wx) <= wt)
      .map((d) => ({ a: Math.max(y0, d.y), b: Math.min(y1, d.y + d.h) }))
      .filter((c) => c.b > c.a)
      .sort((u, v) => u.a - v.a);
    let cur = y0;
    for (const c of cuts) {
      if (c.a > cur) wallRects.push({ x: wx, y: cur, w: wt, h: c.a - cur, isWall: true, blocksBullets: true });
      cur = Math.max(cur, c.b);
    }
    if (cur < y1) wallRects.push({ x: wx, y: cur, w: wt, h: y1 - cur, isWall: true, blocksBullets: true });
  };

  for (let ry = 0; ry < rows; ry++) {
    for (let cx = 0; cx < cols; cx++) {
      if (!inside[ry][cx]) continue;
      const x0 = xs[cx];
      const x1 = xs[cx + 1];
      const y0 = ys[ry];
      const y1 = ys[ry + 1];
      if (ry === 0 || !inside[ry - 1][cx]) pushHorizWall(x0, x1, y0, 'north');
      if (ry === rows - 1 || !inside[ry + 1][cx]) pushHorizWall(x0, x1, y1 - wt, 'south');
      if (cx === 0 || !inside[ry][cx - 1]) pushVertWall(x0, y0, y1, 'west');
      if (cx === cols - 1 || !inside[ry][cx + 1]) pushVertWall(x1 - wt, y0, y1, 'east');
    }
  }

  return { wallRects, doorways };
}

export function getBuildingDoors(b: CityBuilding, buildings: CityBuilding[] = CITY_BUILDINGS): DoorwaySpec[] {
  const { doorways } = getBuildingDoorwaysAndWalls(b, 1, buildings);
  const wall = getBuildingWallRect(b);
  return doorways.map((d) => {
    const isHoriz = d.side === 'north' || d.side === 'south';
    const baseMid = isHoriz ? wall.x + wall.w * 0.5 : wall.y + wall.h * 0.5;
    return {
      side: d.side,
      centerOffset: (isHoriz ? d.cx : d.cy) - baseMid,
      width: isHoriz ? d.w : d.h,
    };
  });
}

export function getBuildingWindows(b: CityBuilding, floor: 1 | 2 = 1): WindowSpec[] {
  const wall = getBuildingWallRect(b);
  const wt = getBuildingWallThickness(b);
  const wins: WindowSpec[] = [];

  if (floor === 2 && buildingHasSecondFloor(b)) {
    const rooms = getBuildingRoomRects(b, 2);
    const r = rooms[0];
    if (b.id === 'safehouse') {
      // Matches the 2 upper south brick windows on landmarks_straight_civic TL
      wins.push(
        { side: 'south', x: r.x + Math.round(r.w * 0.14), y: r.y + r.h - wt, w: Math.round(r.w * 0.16), h: wt },
        { side: 'south', x: r.x + Math.round(r.w * 0.70), y: r.y + r.h - wt, w: Math.round(r.w * 0.16), h: wt }
      );
      return wins;
    }
    if (b.id === 'bank') {
      // Matches the 4 upper facade windows on bank_facade_topdown
      for (const pct of [0.15, 0.26, 0.67, 0.78]) {
        wins.push({
          side: 'south',
          x: r.x + Math.round(r.w * pct),
          y: r.y + r.h - wt,
          w: Math.max(16, Math.round(r.w * 0.07)),
          h: wt,
        });
      }
      return wins;
    }
    if (b.id === 'precinct') {
      // Brick facade upper level is solid brick with roof skylight (matches precinct_facade_topdown)
      return wins;
    }
    if (b.id === 'shop-6e') {
      // Matches the 2 dormer windows on stores_straight_specialty BL (Joalheria)
      wins.push(
        { side: 'south', x: r.x + Math.round(r.w * 0.18), y: r.y + r.h - wt, w: 22, h: wt },
        { side: 'south', x: r.x + Math.round(r.w * 0.64), y: r.y + r.h - wt, w: 22, h: wt }
      );
      return wins;
    }
    // Sobrado 2º Andar: center south dormer window overlooking the street (matches house sprite!)
    const rDorm = rooms[1];
    if (rDorm) {
      wins.push({
        side: 'south',
        x: rDorm.x + 6,
        y: rDorm.y + rDorm.h - wt,
        w: Math.max(18, rDorm.w - 12),
        h: wt,
      });
    }
    return wins;
  }

  // Floor 1 windows: 1:1 with each exterior sprite's painted windows!
  const arch = getHouseArchetype(b);
  if (arch === 'l_villa') {
    const wingW = Math.round(wall.w * 0.48);
    const splitY = wall.y + Math.round(wall.h * 0.65);
    wins.push(
      { side: 'south', x: wall.x + 12, y: wall.y + wall.h - wt, w: Math.max(24, wingW - 22), h: wt },
      { side: 'south', x: wall.x + Math.round(wall.w * 0.80), y: splitY - wt, w: 18, h: wt }
    );
  } else if (arch === 'sobrado_2floor') {
    const splitY = wall.y + Math.round(wall.h * 0.76);
    wins.push(
      { side: 'south', x: wall.x + Math.round(wall.w * 0.10), y: splitY - wt, w: 22, h: wt },
      { side: 'south', x: wall.x + Math.round(wall.w * 0.72), y: splitY - wt, w: 22, h: wt }
    );
  } else if (arch === 'coastal_deck') {
    const rightWingX = wall.x + Math.round(wall.w * 0.46);
    const wingW = wall.x + wall.w - rightWingX;
    const winW = Math.max(16, Math.round(wingW * 0.30));
    wins.push(
      { side: 'south', x: rightWingX + 8, y: wall.y + wall.h - wt, w: winW, h: wt },
      { side: 'south', x: wall.x + wall.w - winW - 8, y: wall.y + wall.h - wt, w: winW, h: wt }
    );
  } else if (arch === 'u_courtyard') {
    const leftW = Math.round(wall.w * 0.31);
    const rightW = Math.round(wall.w * 0.31);
    wins.push(
      { side: 'south', x: wall.x + 10, y: wall.y + wall.h - wt, w: Math.max(16, leftW - 18), h: wt },
      { side: 'south', x: wall.x + wall.w - rightW + 8, y: wall.y + wall.h - wt, w: Math.max(16, rightW - 18), h: wt }
    );
  } else if (!b.openInterior && b.kind === 'store') {
    const theme = getStoreSpriteTheme(b.id, b.name);
    if (theme === 'autorepair') {
      wins.push({
        side: 'south',
        x: wall.x + Math.round(wall.w * 0.62),
        y: wall.y + wall.h - wt,
        w: Math.round(wall.w * 0.27),
        h: wt,
        isGlassWall: true,
      });
    } else if (theme === 'florist') {
      wins.push(
        { side: 'south', x: wall.x + 12, y: wall.y + wall.h - wt, w: Math.round(wall.w * 0.20), h: wt },
        { side: 'south', x: wall.x + Math.round(wall.w * 0.68), y: wall.y + wall.h - wt, w: Math.round(wall.w * 0.24), h: wt, isGlassWall: true },
        { side: 'east', x: wall.x + wall.w - wt, y: wall.y + 18, w: wt, h: wall.h - 36, isGlassWall: true }
      );
    } else if (theme === 'fishmarket') {
      wins.push({
        side: 'south',
        x: wall.x + Math.round(wall.w * 0.16),
        y: wall.y + wall.h - wt,
        w: Math.round(wall.w * 0.24),
        h: wt,
      });
    } else if (theme === 'cafe') {
      wins.push(
        { side: 'south', x: wall.x + Math.round(wall.w * 0.10), y: wall.y + wall.h - wt, w: Math.round(wall.w * 0.22), h: wt, isGlassWall: true },
        { side: 'south', x: wall.x + Math.round(wall.w * 0.56), y: wall.y + wall.h - wt, w: Math.round(wall.w * 0.34), h: wt, isGlassWall: true }
      );
    } else {
      const sideW = Math.max(24, Math.round(wall.w * 0.24));
      wins.push(
        { side: 'south', x: wall.x + 12, y: wall.y + wall.h - wt, w: sideW, h: wt, isGlassWall: true },
        { side: 'south', x: wall.x + wall.w - 12 - sideW, y: wall.y + wall.h - wt, w: sideW, h: wt, isGlassWall: true }
      );
    }
  } else if (b.id === 'safehouse') {
    wins.push(
      { side: 'south', x: wall.x + Math.round(wall.w * 0.15), y: wall.y + wall.h - wt, w: 22, h: wt },
      { side: 'south', x: wall.x + Math.round(wall.w * 0.71), y: wall.y + wall.h - wt, w: 22, h: wt }
    );
  } else if (b.id === 'bank') {
    for (const pct of [0.15, 0.26, 0.67, 0.78]) {
      wins.push({
        side: 'south',
        x: wall.x + Math.round(wall.w * pct),
        y: wall.y + wall.h - wt,
        w: Math.round(wall.w * 0.07),
        h: wt,
      });
    }
  } else if (b.id === 'reserve' || b.id === 'casino') {
    wins.push(
      { side: 'south', x: wall.x + Math.round(wall.w * 0.16), y: wall.y + wall.h - wt, w: Math.round(wall.w * 0.11), h: wt },
      { side: 'south', x: wall.x + Math.round(wall.w * 0.73), y: wall.y + wall.h - wt, w: Math.round(wall.w * 0.11), h: wt }
    );
  } else if (b.id === 'ammunation') {
    wins.push(
      { side: 'south', x: wall.x + Math.round(wall.w * 0.14), y: wall.y + wall.h - wt, w: Math.round(wall.w * 0.20), h: wt, isGlassWall: true },
      { side: 'south', x: wall.x + Math.round(wall.w * 0.66), y: wall.y + wall.h - wt, w: Math.round(wall.w * 0.20), h: wt, isGlassWall: true }
    );
  } else if (b.id === 'southport') {
    wins.push(
      { side: 'south', x: wall.x + Math.round(wall.w * 0.16), y: wall.y + wall.h - wt, w: 18, h: wt },
      { side: 'south', x: wall.x + Math.round(wall.w * 0.72), y: wall.y + wall.h - wt, w: 18, h: wt }
    );
  } else if (b.id === 'club') {
    wins.push(
      { side: 'south', x: wall.x + Math.round(wall.w * 0.10), y: wall.y + wall.h - wt, w: Math.round(wall.w * 0.26), h: wt, isGlassWall: true },
      { side: 'south', x: wall.x + Math.round(wall.w * 0.64), y: wall.y + wall.h - wt, w: Math.round(wall.w * 0.18), h: wt, isGlassWall: true }
    );
  } else if (b.id === 'underground') {
    for (const pct of [0.14, 0.24, 0.70, 0.80]) {
      wins.push({
        side: 'south',
        x: wall.x + Math.round(wall.w * pct),
        y: wall.y + wall.h - wt,
        w: 12,
        h: wt,
        isGlassWall: true,
      });
    }
  } else if (b.id === 'carshop') {
    wins.push({
      side: 'south',
      x: wall.x + 14,
      y: wall.y + wall.h - wt,
      w: Math.round(wall.w * 0.36),
      h: wt,
      isGlassWall: true,
    });
  }
  return wins;
}

export function getBuildingStairs(b: CityBuilding, floor: 1 | 2 = 1): StairSpec | null {
  if (!buildingHasSecondFloor(b)) return null;
  const wall = getBuildingWallRect(b);
  const wt = getBuildingWallThickness(b);
  const rooms = getBuildingRoomRects(b, 2);
  const topRoom = rooms[0];
  // Place staircase cleanly inside Floor 2 inner walkable perimeter so arrival never clips walls
  const stW = 24;
  const stH = 28;
  const sx = Math.min(topRoom.x + topRoom.w - wt - stW - 8, wall.x + wall.w - wt - stW - 8);
  const sy =
    b.id === 'safehouse'
      ? Math.min(topRoom.y + topRoom.h - wt - stH - 6, wall.y + wall.h - wt - stH - 6)
      : Math.max(topRoom.y + wt + 6, wall.y + wt + 6);
  return {
    x: sx,
    y: sy,
    w: stW,
    h: stH,
    direction: floor === 1 ? 'up' : 'down',
  };
}

export function getBuildingBlueprint(
  b: CityBuilding,
  floor: 1 | 2 = 1,
  buildings: CityBuilding[] = CITY_BUILDINGS
): BuildingBlueprint {
  const effectiveFloor: 1 | 2 = floor === 2 && buildingHasSecondFloor(b) ? 2 : 1;
  const roomRects = getBuildingRoomRects(b, effectiveFloor);
  const { wallRects, doorways } = getBuildingDoorwaysAndWalls(b, effectiveFloor, buildings);
  const windows = getBuildingWindows(b, effectiveFloor);
  const stairs = getBuildingStairs(b, effectiveFloor);
  const furniture = getBuildingFurniture(b, effectiveFloor);
  return {
    floor: effectiveFloor,
    hasSecondFloor: buildingHasSecondFloor(b),
    houseArchetype: getHouseArchetype(b),
    roomRects,
    wallRects,
    doorways,
    windows,
    stairs,
    furniture,
  };
}

export function getBuildingFloorKind(b: CityBuilding): FloorKind {
  if (b.floorKind) return b.floorKind;
  if (b.kind === 'house') return 'wood';
  const theme = getStoreSpriteTheme(b.id, b.name);
  if (
    theme === 'pharmacy' ||
    theme === 'jewelry' ||
    theme === 'cafe' ||
    theme === 'bakery' ||
    theme === 'boutique' ||
    theme === 'gelateria'
  ) {
    return 'marble';
  }
  if (theme === 'pizzeria' || theme === 'autorepair' || theme === 'convenience' || theme === 'grocery') {
    return 'brick';
  }
  return 'wood';
}

export function getBuildingOpenHours(
  b: CityBuilding
): { openHour: number; closeHour: number; label: string } | null {
  if (b.id === 'safehouse' || b.id === 'paintspray' || b.id === 'eastgarage' || b.id === 'southport') {
    return null;
  }
  if (b.kind === 'bank') {
    return { openHour: 7, closeHour: 19, label: '07H-19H' };
  }
  if (b.kind === 'precinct') {
    return { openHour: 6, closeHour: 21, label: '06H-21H' };
  }
  if (b.kind === 'club' || b.id === 'casino') {
    return { openHour: 18, closeHour: 5, label: '18H-05H' };
  }
  if (b.kind === 'store') {
    return { openHour: 7, closeHour: 20, label: '07H-20H' };
  }
  if (b.kind === 'house') {
    return { openHour: 6, closeHour: 22, label: '06H-22H' };
  }
  return null;
}

export function isBuildingOpenAtHour(
  b: CityBuilding,
  dayHour: number,
  unlockedBuildingId?: string | null
): boolean {
  if (unlockedBuildingId && b.id === unlockedBuildingId) return true;
  const hours = getBuildingOpenHours(b);
  if (!hours) return true;
  const h = ((dayHour % 24) + 24) % 24;
  if (hours.openHour < hours.closeHour) {
    return h >= hours.openHour && h < hours.closeHour;
  }
  return h >= hours.openHour || h < hours.closeHour;
}

export function getClosedBuildingIds(
  buildings: CityBuilding[],
  dayHour: number,
  playerInsideId?: string | null,
  unlockedBuildingId?: string | null
): Set<string> {
  const closed = new Set<string>();
  for (const b of buildings) {
    if (playerInsideId && b.id === playerInsideId) continue;
    if (!isBuildingOpenAtHour(b, dayHour, unlockedBuildingId)) {
      closed.add(b.id);
    }
  }
  return closed;
}

export function getBuildingFurniture(b: CityBuilding, floor: 1 | 2 = 1): InteriorFurnitureSpec[] {
  const wall = getBuildingWallRect(b);
  const wt = getBuildingWallThickness(b);

  if (floor === 2 && buildingHasSecondFloor(b)) {
    const rooms = getBuildingRoomRects(b, 2);
    const r0 = rooms[0];
    const inX = r0.x + wt;
    const inY = r0.y + wt;
    const inW = r0.w - wt * 2;
    const inH = r0.h - wt * 2;
    if (b.id === 'safehouse') {
      return [
        { kind: 'rug', x: inX + Math.round(inW * 0.5), y: inY + Math.round(inH * 0.54), w: 92, h: 98, solid: false },
        { kind: 'bed', x: inX + 34, y: inY + 34, w: 54, h: 48, solid: true },
        { kind: 'poolTable', x: inX + inW - 34, y: inY + 38, w: 48, h: 64, solid: true },
        { kind: 'sofaTeal', x: inX + 36, y: inY + inH - 24, w: 54, h: 28, solid: true },
        { kind: 'crateGold', x: inX + 24, y: inY + 136, w: 34, h: 34, solid: true },
      ];
    }
    if (b.id === 'bank') {
      return [
        { kind: 'rug', x: inX + Math.round(inW * 0.5), y: inY + Math.round(inH * 0.52), w: 148, h: 108, solid: false },
        { kind: 'desk', x: inX + Math.round(inW * 0.5), y: inY + 34, w: 78, h: 40, solid: true },
        { kind: 'sofaGold', x: inX + 46, y: inY + 36, w: 58, h: 32, solid: true },
        { kind: 'crateGold', x: inX + 36, y: inY + inH - 28, w: 38, h: 38, solid: true },
        { kind: 'coffeeTableGold', x: inX + inW - 56, y: inY + inH - 28, w: 52, h: 32, solid: true },
      ];
    }
    if (b.id === 'precinct') {
      return [
        { kind: 'rug', x: inX + Math.round(inW * 0.5), y: inY + Math.round(inH * 0.54), w: 124, h: 98, solid: false },
        { kind: 'diningTable', x: inX + Math.round(inW * 0.44), y: inY + 42, w: 68, h: 52, solid: true },
        { kind: 'deskSteel', x: inX + 44, y: inY + inH - 28, w: 62, h: 36, solid: true },
        { kind: 'sofaTeal', x: inX + inW - 52, y: inY + inH - 26, w: 58, h: 30, solid: true },
      ];
    }
    if (b.id === 'shop-6e') {
      return [
        { kind: 'rug', x: inX + Math.round(inW * 0.48), y: inY + Math.round(inH * 0.56), w: 76, h: 70, solid: false },
        { kind: 'deskSteel', x: inX + 34, y: inY + 24, w: 52, h: 30, solid: true },
        { kind: 'displayJewelry', x: inX + 34, y: inY + inH - 22, w: 54, h: 28, solid: true },
        { kind: 'crateGold', x: inX + inW - 24, y: inY + inH - 22, w: 30, h: 30, solid: true },
      ];
    }
    // Sobrado 2º Andar master bedroom + desk sized to real human scale
    return [
      { kind: 'rug', x: inX + Math.round(inW * 0.5), y: inY + Math.round(inH * 0.58), w: 68, h: 58, solid: false },
      { kind: 'bed', x: inX + 28, y: inY + 28, w: 48, h: 44, solid: true },
      { kind: 'desk', x: inX + 88, y: inY + 20, w: 44, h: 26, solid: true },
    ];
  }

  // Same centimeter-space footprint as native market3d.hpp. Export-city
  // uses these rectangles for pedestrian, vehicle and world collision.
  if (b.id === 'shop-0c') {
    const items: InteriorFurnitureSpec[] = [];
    const add = (kind: InteriorFurnitureSpec['kind'], x: number, y: number, w: number, h: number) => {
      items.push({ kind, x: wall.x + (x + w/2 + 455) * wall.w/910,
        y: wall.y + (y + h/2 + 525) * wall.h/1050,
        w: w * wall.w/910, h: h * wall.h/1050, solid: true });
    };
    const rack = (x: number, y: number) => add('retailShelf', x-22, y-60, 44, 120);
    for (let j=0; j<4; ++j) for (const x of [-174,-128,124,170]) rack(x,-224+128*j);
    for (let j=0; j<4; ++j) rack(-428,-232+128*j);
    for (let j=0; j<3; ++j) rack(424,-226+128*j);
    for (const y of [288,412]) add('counter',-429,y,185,71);
    for (const x of [-406,-201]) add('displayCase',x,-508,170,70);
    for (let j=0; j<3; ++j) add('displayCase',36+87*j,-509,78,60);
    for (let j=0; j<2; ++j) add('displayCase',299+76*j,-509,70,60);
    add('displayCase',204,229,156,88);
    add('displayCase',211,361,156,88);
    return items;
  }

  if (b.furniture && b.furniture.length > 0) return b.furniture;

  const arch = getHouseArchetype(b);
  if (arch === 'l_villa') {
    const splitY = wall.y + Math.round(wall.h * 0.65);
    return [
      { kind: 'rug', x: wall.x + Math.round(wall.w * 0.48), y: splitY - 30, w: 68, h: 52, solid: false },
      { kind: 'sofa', x: wall.x + 34, y: wall.y + 24, w: 48, h: 24, solid: true },
      { kind: 'diningTable', x: wall.x + 96, y: wall.y + 26, w: 44, h: 32, solid: true },
      { kind: 'kitchen', x: wall.x + wall.w - 34, y: wall.y + 24, w: 48, h: 24, solid: true },
    ];
  }
  if (arch === 'sobrado_2floor') {
    return [
      { kind: 'rug', x: wall.x + Math.round(wall.w * 0.48), y: wall.y + Math.round(wall.h * 0.44), w: 72, h: 60, solid: false },
      { kind: 'sofa', x: wall.x + 34, y: wall.y + 24, w: 50, h: 24, solid: true },
      { kind: 'diningTable', x: wall.x + 36, y: wall.y + 82, w: 46, h: 34, solid: true },
      { kind: 'kitchen', x: wall.x + wall.w - 34, y: wall.y + 80, w: 48, h: 26, solid: true },
    ];
  }
  if (arch === 'coastal_deck') {
    const deckLeft = wall.x + Math.round(wall.w * 0.22);
    return [
      { kind: 'rug', x: deckLeft + Math.round((wall.x + wall.w - deckLeft) * 0.5), y: wall.y + 68, w: 78, h: 56, solid: false },
      { kind: 'sofaTeal', x: deckLeft + 34, y: wall.y + 24, w: 50, h: 24, solid: true },
      { kind: 'kitchen', x: wall.x + wall.w - 36, y: wall.y + 24, w: 52, h: 24, solid: true },
      { kind: 'diningTable', x: wall.x + wall.w - 36, y: wall.y + wall.h - 28, w: 46, h: 34, solid: true },
    ];
  }
  if (arch === 'u_courtyard') {
    const leftW = Math.round(wall.w * 0.31);
    const rightW = Math.round(wall.w * 0.31);
    return [
      { kind: 'kitchen', x: wall.x + 38, y: wall.y + 22, w: 48, h: 22, solid: true },
      { kind: 'sofa', x: wall.x + Math.round(leftW * 0.5), y: wall.y + wall.h - 24, w: 44, h: 24, solid: true },
      { kind: 'bed', x: wall.x + wall.w - Math.round(rightW * 0.5), y: wall.y + wall.h - 28, w: 44, h: 38, solid: true },
    ];
  }

  // Stores & southport (real-world proportioned counters, shelves, dining tables, and vehicle bays)
  const innerX = wall.x + wt;
  const innerY = wall.y + wt;
  const innerW = wall.w - wt * 2;
  const innerH = wall.h - wt * 2;
  const theme = getStoreSpriteTheme(b.id, b.name);
  if (theme === 'autorepair') {
    return [
      { kind: 'lift', x: innerX + 54, y: innerY + 72, w: 80, h: 66, solid: false },
      { kind: 'garageBench', x: innerX + innerW - 36, y: innerY + 22, w: 56, h: 28, solid: true },
      { kind: 'crateGarage', x: innerX + innerW - 22, y: innerY + innerH - 22, w: 30, h: 30, solid: true },
    ];
  }
  if (theme === 'florist') {
    return [
      { kind: 'rug', x: innerX + Math.round(innerW * 0.48), y: innerY + Math.round(innerH * 0.54), w: 72, h: 60, solid: false },
      { kind: 'retailShelf', x: innerX + 38, y: innerY + 26, w: 54, h: 30, solid: true },
      { kind: 'displayCase', x: innerX + innerW - 30, y: innerY + 30, w: 42, h: 32, solid: true },
      { kind: 'coffeeTable', x: innerX + innerW - 30, y: innerY + innerH - 24, w: 38, h: 28, solid: true },
    ];
  }
  if (theme === 'jewelry') {
    return [
      { kind: 'rug', x: innerX + Math.round(innerW * 0.45), y: innerY + Math.round(innerH * 0.56), w: 72, h: 60, solid: false },
      { kind: 'displayJewelry', x: innerX + 34, y: innerY + Math.round(innerH * 0.58), w: 50, h: 30, solid: true },
      { kind: 'counterGold', x: innerX + 38, y: innerY + 24, w: 56, h: 28, solid: true },
      { kind: 'crateGold', x: innerX + innerW - 24, y: innerY + innerH - 24, w: 30, h: 30, solid: true },
    ];
  }
  if (theme === 'diner' || theme === 'cafe' || theme === 'pizzeria') {
    return [
      { kind: 'counterMarble', x: innerX + 38, y: innerY + 24, w: 58, h: 26, solid: true },
      { kind: 'diningTable', x: innerX + 28, y: innerY + innerH - 26, w: 42, h: 32, solid: true },
      { kind: 'diningTable', x: innerX + innerW - 28, y: innerY + innerH - 26, w: 42, h: 32, solid: true },
      { kind: 'kitchen', x: innerX + innerW - 36, y: innerY + 24, w: 52, h: 26, solid: true },
    ];
  }
  return [
    { kind: 'retailShelf', x: innerX + 38, y: innerY + 28, w: 54, h: 32, solid: true },
    { kind: 'displayCase', x: innerX + innerW - 34, y: innerY + 26, w: 48, h: 30, solid: true },
    { kind: 'crateWood', x: innerX + 26, y: innerY + innerH - 24, w: 32, h: 32, solid: true },
  ];
}

export function extractBuildingObstacles(buildings: CityBuilding[]): {
  solidRects: SolidObstacleRect[];
  doorways: CityDoorwayRect[];
} {
  const solidRects: SolidObstacleRect[] = [];
  const doorways: CityDoorwayRect[] = [];

  for (const b of buildings) {
    const { wallRects, doorways: bDoors } = getBuildingDoorwaysAndWalls(b, 1, buildings);
    solidRects.push(...wallRects);
    doorways.push(...bDoors);

    const furniture = getBuildingFurniture(b, 1);
    for (const f of furniture) {
      if (!f.solid) continue;
      solidRects.push({
        x: f.x - f.w * 0.5,
        y: f.y - f.h * 0.5,
        w: f.w,
        h: f.h,
        isWall: false,
        blocksBullets: f.kind === 'vault' || f.kind === 'vaultFederal',
      });
    }
  }

  return { solidRects, doorways };
}

export function extractSecondFloorObstacles(b: CityBuilding): SolidObstacleRect[] {
  const { wallRects } = getBuildingDoorwaysAndWalls(b, 2);
  const res: SolidObstacleRect[] = [...wallRects];
  for (const f of getBuildingFurniture(b, 2)) {
    if (!f.solid) continue;
    res.push({
      x: f.x - f.w * 0.5,
      y: f.y - f.h * 0.5,
      w: f.w,
      h: f.h,
      isWall: false,
      blocksBullets: false,
    });
  }
  return res;
}

const DEFAULT_EXTRACTED = extractBuildingObstacles(CITY_BUILDINGS);
export const CITY_SOLID_RECTS: SolidObstacleRect[] = DEFAULT_EXTRACTED.solidRects;
export const CITY_DOORWAYS: CityDoorwayRect[] = DEFAULT_EXTRACTED.doorways;

export interface CityRoad {
  x: number;
  y: number;
  w: number;
  h: number;
  axis: 'h' | 'v';
}

export interface CityParkZone {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'plaza-parking' | 'park-walkway' | 'courtyard';
  label: string;
}

// Break up the artificial 4x3 waffle checkerboard by merging 5 interior cross-road corridors
// into long continuous avenues, T-junctions, public parks, plazas, and parking lots.
export const REMOVED_ROAD_EDGES = new Set<string>([
  '2-7', '7-2',     // Merge Upper Midtown (Banco Central + Praça/Estacionamento + Ammunation)
  '6-11', '11-6',   // Merge Westside (Clube Vice + Parque Oeste + Concessionária)
  '10-11', '11-10', // Merge Westside South (Clube Vice + Alameda + Pay'n'Spray)
  '8-13', '13-8',   // Merge Eastside (Cassino da Orla + Jardim/Valet + Garagem Leste)
  '12-13', '13-12', // Merge Midtown South (Cassino + Calçadão Sul + Boate Neon)
]);

export const CITY_PARK_ZONES: CityParkZone[] = [
  { id: 'plaza-2-7', x: 1480, y: 220, w: 280, h: 400, kind: 'plaza-parking', label: 'PRAÇA & VAGAS' },
  { id: 'park-6-11', x: 680, y: 820, w: 280, h: 480, kind: 'park-walkway', label: 'PARQUE OESTE' },
  { id: 'courtyard-10-11', x: 220, y: 1260, w: 500, h: 280, kind: 'courtyard', label: 'ALAMEDA' },
  { id: 'valet-8-13', x: 2280, y: 820, w: 280, h: 480, kind: 'plaza-parking', label: 'ESTACIONAMENTO' },
  { id: 'promenade-12-13', x: 1720, y: 1260, w: 600, h: 280, kind: 'park-walkway', label: 'CALÇADÃO' },
];

export interface RoadNode {
  index: number;
  row: number;
  col: number;
  x: number;
  y: number;
  neighbors: number[];
}

export const ROAD_NODES: RoadNode[] = (() => {
  const rows = H_AVENUE_YS.length;
  const cols = V_AVENUE_XS.length;
  const nodes: RoadNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const rawNeighbors: number[] = [];
      if (r > 0) rawNeighbors.push((r - 1) * cols + c);
      if (r < rows - 1) rawNeighbors.push((r + 1) * cols + c);
      if (c > 0) rawNeighbors.push(r * cols + (c - 1));
      if (c < cols - 1) rawNeighbors.push(r * cols + (c + 1));
      const neighbors = rawNeighbors.filter((nIdx) => !REMOVED_ROAD_EDGES.has(`${idx}-${nIdx}`));
      nodes.push({
        index: idx,
        row: r,
        col: c,
        x: V_AVENUE_XS[c] + ROAD_WIDTH * 0.5,
        y: H_AVENUE_YS[r] + ROAD_WIDTH * 0.5,
        neighbors,
      });
    }
  }
  return nodes;
})();

export const CITY_ROADS: CityRoad[] = (() => {
  const roads: CityRoad[] = [];
  const half = ROAD_WIDTH * 0.5;
  for (const a of ROAD_NODES) {
    for (const bIdx of a.neighbors) {
      if (bIdx <= a.index) continue;
      const b = ROAD_NODES[bIdx];
      if (a.row === b.row) {
        const minX = Math.min(a.x, b.x) - half;
        const maxX = Math.max(a.x, b.x) + half;
        roads.push({ x: minX, y: a.y - half, w: maxX - minX, h: ROAD_WIDTH, axis: 'h' });
      } else {
        const minY = Math.min(a.y, b.y) - half;
        const maxY = Math.max(a.y, b.y) + half;
        roads.push({ x: a.x - half, y: minY, w: ROAD_WIDTH, h: maxY - minY, axis: 'v' });
      }
    }
  }
  return roads;
})();

export function findNearestRoadNodeIndex(x: number, y: number): number {
  let best = 0;
  let bestD = Infinity;
  for (const n of ROAD_NODES) {
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestD) {
      bestD = d;
      best = n.index;
    }
  }
  return best;
}

export function getLaneTargetPoint(fromIdx: number, toIdx: number): { x: number; y: number } {
  const from = ROAD_NODES[fromIdx] || ROAD_NODES[0];
  const to = ROAD_NODES[toIdx] || ROAD_NODES[0];
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy)) {
    const dir = dx >= 0 ? 1 : -1;
    return { x: to.x, y: to.y + dir * LANE_OFFSET };
  }
  const dir = dy >= 0 ? 1 : -1;
  return { x: to.x - dir * LANE_OFFSET, y: to.y };
}

export interface CityProp {
  id: number;
  kind: PropKind;
  x: number;
  y: number;
  radius: number;
  hp: number;
  broken: boolean;
  variant?: number;
}

export function createInitialCityProps(): CityProp[] {
  const props: CityProp[] = [];
  let id = 1;
  // Trees in concrete planter boxes, streetlamps, hydrants, and benches sit cleanly on the outer sidewalk curb verge
  // (2-4px inside the road curb, >= 20px clear of the pad=16 inner sidewalk lane & building doorways).
  const placements: Array<[PropKind, number, number, number?]> = [
    // Slender street trees in concrete/soil sidewalk planters on outer curb verge (37px outside blocks -> >=21px clear of pad=16 sidewalk & clear of doorways)
    ['palm', 292, 617, 0],
    ['palm', 652, 617, 1],
    ['palm', 994, 617, 2],
    ['palm', 1446, 617, 3],
    ['palm', 1794, 617, 4],
    ['palm', 2246, 617, 2],
    ['palm', 2594, 617, 5],
    ['palm', 2946, 617, 3],

    ['palm', 294, 823, 1],
    ['palm', 994, 823, 3],
    ['palm', 1446, 823, 4],
    ['palm', 1794, 823, 2],
    ['palm', 2246, 823, 5],
    ['palm', 2594, 823, 0],

    ['palm', 292, 1297, 2],
    ['palm', 652, 1297, 3],
    ['palm', 994, 1297, 4],
    ['palm', 1138, 1297, 1],
    ['palm', 1794, 1297, 5],
    ['palm', 2246, 1297, 0],
    ['palm', 2594, 1297, 2],
    ['palm', 2946, 1297, 3],

    ['palm', 294, 1503, 3],
    ['palm', 994, 1503, 1],
    ['palm', 1794, 1503, 4],
    ['palm', 2594, 1503, 2],
    ['palm', 294, 2057, 5],
    ['palm', 994, 2057, 2],
    ['palm', 1794, 2057, 1],
    ['palm', 2594, 2057, 3],

    // Strictly upright streetlamps along vertical & horizontal outer curbs
    ['lamp', 223, 330, 0],
    ['lamp', 717, 330, 1],
    ['lamp', 923, 330, 0],
    ['lamp', 1517, 330, 1],
    ['lamp', 1723, 330, 0],
    ['lamp', 2317, 330, 1],
    ['lamp', 2523, 330, 0],
    ['lamp', 223, 940, 1],
    ['lamp', 923, 940, 0],
    ['lamp', 1723, 940, 1],
    ['lamp', 2523, 940, 0],
    ['lamp', 223, 1780, 0],
    ['lamp', 923, 1780, 1],
    ['lamp', 1723, 1780, 0],
    ['lamp', 2523, 1780, 1],
    // Horizontal avenue lamps (north/south curbs, clear of doorways & planters)
    ['lamp', 460, 223, 1],
    ['lamp', 1220, 223, 0],
    ['lamp', 2020, 223, 1],
    ['lamp', 2770, 223, 0],
    ['lamp', 460, 823, 0],
    ['lamp', 1220, 823, 1],
    ['lamp', 2020, 823, 0],
    ['lamp', 2770, 823, 1],
    ['lamp', 460, 1297, 1],
    ['lamp', 1052, 1297, 0],
    ['lamp', 1860, 1297, 1],
    ['lamp', 2700, 1297, 0],
    ['lamp', 460, 2057, 0],
    ['lamp', 1390, 2057, 1],
    ['lamp', 2000, 2057, 0],
    ['lamp', 2950, 2057, 1],

    // Sidewalk park benches on wider block fronts (outer curb verge)
    ['bench', 360, 222, 0],
    ['bench', 1080, 222, 0],
    ['bench', 2140, 822, 0],
    ['bench', 1420, 1502, 0],

    // Hydrants & Breakable Crates (placed cleanly on outer curb verge / loading alleys, clear of parks & lanes)
    ['hydrant', 470, 617, 0],
    ['hydrant', 1106, 617, 0],
    ['hydrant', 1906, 617, 0],
    ['hydrant', 923, 1140, 0],
    ['crate', 717, 430, 0],
    ['crate', 717, 472, 0],
    ['crate', 223, 440, 0],
    ['crate', 223, 482, 0],
    ['crate', 1517, 1040, 0],
    ['crate', 1517, 1082, 0],
    ['crate', 223, 1890, 0],
    ['crate', 923, 1890, 0],
  ];

  for (const [kind, x, y, variant = 0] of placements) {
    props.push({
      id: id++,
      kind,
      x,
      y,
      radius: kind === 'palm' ? 5 : kind === 'lamp' ? 4 : kind === 'bench' ? 6 : kind === 'hydrant' ? 5 : 6,
      hp: kind === 'crate' ? 25 : kind === 'hydrant' ? 20 : 9999,
      broken: false,
      variant,
    });
  }
  return props;
}

const STATIC_PROP_OBSTACLES: Array<{ x: number; y: number; r: number }> = createInitialCityProps()
  .filter((p) => p.kind === 'palm' || p.kind === 'lamp' || p.kind === 'bench' || p.kind === 'hydrant' || p.kind === 'crate')
  .map((p) => ({ x: p.x, y: p.y, r: p.radius }));

export interface ObstacleCircle {
  x: number;
  y: number;
  radius: number;
}

export interface HostileTargetRef {
  id: number;
  x: number;
  y: number;
  activeThreat: boolean;
}

export interface WeaponSpec {
  id: WeaponKind;
  key: '1' | '2' | '3';
  name: string;
  cooldown: number;
  damage: number;
  speed: number;
  range: number;
  ammoCost: number;
  spread: number;
  magSize: number;
  reloadSec: number;
}

export const WEAPON_SPECS: Record<WeaponKind, WeaponSpec> = {
  fists: {
    id: 'fists',
    key: '1',
    name: 'Punhos',
    cooldown: 0.34,
    damage: 22,
    speed: 0,
    range: 46,
    ammoCost: 0,
    spread: 0,
    magSize: 0,
    reloadSec: 0,
  },
  pistol: {
    id: 'pistol',
    key: '2',
    name: 'Pistola 9mm',
    cooldown: 0.24,
    damage: 22,
    speed: 820,
    range: 640,
    ammoCost: 1,
    spread: 0.03,
    magSize: 12,
    reloadSec: 1.2,
  },
  smg: {
    id: 'smg',
    key: '3',
    name: 'Submetralhadora',
    cooldown: 0.095,
    damage: 15,
    speed: 880,
    range: 580,
    ammoCost: 1,
    spread: 0.09,
    magSize: 30,
    reloadSec: 1.55,
  },
};

export interface StoryDialogueLine {
  id: string;
  speaker: string;
  role: 'rico' | 'vinnie' | 'viktor' | 'cop' | 'gang';
  text: string;
  camX: number;
  camY: number;
}

export const OPENING_CUTSCENE_BEATS: StoryDialogueLine[] = [
  {
    id: 'cut-1',
    speaker: 'Vinnie "Mão-Leve"',
    role: 'vinnie',
    text: 'Rico, que bom que voltou a Vice Pixel! Os Lobos Roxos tomaram o Clube Vice e compraram a polícia.',
    camX: 598,
    camY: 1068,
  },
  {
    id: 'cut-2',
    speaker: 'Rico Vega',
    role: 'rico',
    text: 'Ninguém rouba nosso território impune, Vinnie. O Esportivo V8 já está ligado na avenida?',
    camX: 520,
    camY: 770,
  },
  {
    id: 'cut-3',
    speaker: 'Vinnie "Mão-Leve"',
    role: 'vinnie',
    text: 'Sim! Entre pela porta aberta do Clube Vice pra limpar os capangas e depois arrombe o cofre dentro do Banco Central.',
    camX: 1220,
    camY: 420,
  },
  {
    id: 'cut-4',
    speaker: 'Rico Vega',
    role: 'rico',
    text: 'Se a sirene tocar, dirijo direto pra garagem aberta do Pay\'n\'Spray e fecho a conta com Don Viktor no Cassino.',
    camX: 2020,
    camY: 1056,
  },
];

export interface PlayerStats {
  money: number;
  wantedLevel: number;
  wantedHeat: number;
  health: number;
  maxHealth: number;
  armor: number;
  maxArmor: number;
  weapon: WeaponKind;
  hasSmg: boolean;
  pistolMag: number;
  smgMag: number;
  ammo: number; // reserve ammo
  reloadTimer: number;
  reloadDuration: number;
  inVehicle: boolean;
  kills: number;
  gangKills: number;
  carsStolen: number;
  respect: number;
  elapsedSec: number;
}

export interface MissionState {
  currentMission: number; // 1 to 5
  title: string;
  objectiveText: string;
  targetX: number;
  targetY: number;
  completed: boolean;
  bossSpawned: boolean;
  bossDefeated: boolean;
}

export function createInitialPlayerStats(): PlayerStats {
  return {
    money: 500,
    wantedLevel: 0,
    wantedHeat: 0,
    health: 100,
    maxHealth: 100,
    armor: 25,
    maxArmor: 100,
    weapon: 'pistol',
    hasSmg: false,
    pistolMag: WEAPON_SPECS.pistol.magSize,
    smgMag: WEAPON_SPECS.smg.magSize,
    ammo: 60,
    reloadTimer: 0,
    reloadDuration: 0,
    inVehicle: false,
    kills: 0,
    gangKills: 0,
    carsStolen: 0,
    respect: 10,
    elapsedSec: 0,
  };
}

export function getActiveMagAmmo(stats: PlayerStats): number {
  if (stats.weapon === 'pistol') return stats.pistolMag;
  if (stats.weapon === 'smg') return stats.smgMag;
  return 0;
}

export function startPlayerReload(stats: PlayerStats): boolean {
  if (stats.weapon === 'fists' || stats.reloadTimer > 0 || stats.ammo <= 0) return false;
  const spec = WEAPON_SPECS[stats.weapon];
  const curMag = getActiveMagAmmo(stats);
  if (curMag >= spec.magSize) return false;
  stats.reloadTimer = spec.reloadSec;
  stats.reloadDuration = spec.reloadSec;
  return true;
}

export function finishPlayerReload(stats: PlayerStats): boolean {
  if (stats.weapon === 'fists') {
    stats.reloadTimer = 0;
    return false;
  }
  const spec = WEAPON_SPECS[stats.weapon];
  const curMag = getActiveMagAmmo(stats);
  const needed = Math.max(0, spec.magSize - curMag);
  const loaded = Math.min(needed, stats.ammo);
  stats.ammo -= loaded;
  if (stats.weapon === 'pistol') stats.pistolMag += loaded;
  else if (stats.weapon === 'smg') stats.smgMag += loaded;
  stats.reloadTimer = 0;
  stats.reloadDuration = 0;
  return loaded > 0;
}

export function createInitialMissionState(): MissionState {
  return {
    currentMission: 1,
    title: 'Cap. 1 · Primeiro Contato',
    objectiveText: 'Pegue o carro [F] e entre pela porta do Clube Vice para falar com Vinnie.',
    targetX: 598,
    targetY: 1068,
    completed: false,
    bossSpawned: false,
    bossDefeated: false,
  };
}

export type MoveDir = 'up' | 'down' | 'left' | 'right';

export interface PedestrianCrosswalkState {
  nodeIdx: number;
  axis: 'ew' | 'ns';
  curbX: number;
  curbY: number;
  farX: number;
  farY: number;
  destX: number;
  destY: number;
  destBlockIndex: number;
  destCornerIndex: number;
  phase: 'toCurb' | 'waitSignal' | 'crossing';
}

export interface PedestrianEntity {
  id: number;
  kind: PedestrianKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  facing: 1 | -1;
  moveDir?: MoveDir;
  strafeSign: 1 | -1;
  isHostile: boolean;
  state: 'wander' | 'chase' | 'flee' | 'ko';
  koTimer: number;
  patrolBlockIndex: number;
  patrolCornerIndex: number;
  patrolDir: 1 | -1;
  crosswalk?: PedestrianCrosswalkState;
  navNextX: number;
  navNextY: number;
  navRepathTimer: number;
  walkDist: number;
  windupTimer: number;
  shootCooldown: number;
  magAmmo: number;
  maxMag: number;
  reloadTimer: number;
  reloadDuration: number;
  hitFlash: number;
  speechText: string;
  speechTimer: number;
  archetypeIndex?: number;
  variantSeed?: number;
  visualKey?: string;
  stuckTimer?: number;
  progressX?: number;
  progressY?: number;
  progressTimer?: number;
  roleTag?: 'civilian' | 'worker' | 'patron' | 'guard' | 'swat' | 'biker';
  homeAnchor?: { x: number; y: number; radius: number };
  jobRole?: string;
  homeBuildingId?: string;
  workplaceId?: string;
  routineMode?: 'home' | 'commute_work' | 'working' | 'lunch' | 'commute_home' | 'leisure';
  investigateX?: number;
  investigateY?: number;
  investigateTimer?: number;
}

export interface VehicleEntity {
  id: number;
  kind: VehicleKind;
  variantId?: number;
  paintHex?: string;
  x: number;
  y: number;
  angle: number;
  speed: number;
  maxSpeed: number;
  hp: number;
  maxHp: number;
  driver: 'none' | 'player' | 'npc' | 'cop';
  targetNodeIndex: number;
  prevNodeIndex: number;
  exploded: boolean;
  respawnTimer: number;
  sirenPhase: number;
  jamTimer?: number;
}

export interface ProjectileEntity {
  active: boolean;
  fromPlayer: boolean;
  allyCopShot?: boolean;
  kind: 'pistol' | 'smg' | 'enemy';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
}

export interface MuzzleFlashEffect {
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
}

export interface PickupEntity {
  id: number;
  x: number;
  y: number;
  kind: 'cash' | 'weapon' | 'armor' | 'medkit' | 'star';
  amount: number;
  life: number;
  bobSeed: number;
}

export interface ExplosionEffect {
  x: number;
  y: number;
  life: number;
  maxLife: number;
  scale: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface ParticlePool {
  capacity: number;
  cursor: number;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  life: Float32Array;
  maxLife: Float32Array;
  size: Float32Array;
  colorIndex: Uint8Array;
}

export const PARTICLE_COLORS = [
  '#22d3ee', // 0 cyan spark
  '#34d399', // 1 emerald cash
  '#ef4444', // 2 crimson hit
  '#fbbf24', // 3 gold muzzle/explosion
  '#cbd5e1', // 4 tire smoke / dust
  '#3b82f6', // 5 police blue
] as const;

export function createParticlePool(capacity = 320): ParticlePool {
  return {
    capacity,
    cursor: 0,
    x: new Float32Array(capacity),
    y: new Float32Array(capacity),
    vx: new Float32Array(capacity),
    vy: new Float32Array(capacity),
    life: new Float32Array(capacity),
    maxLife: new Float32Array(capacity),
    size: new Float32Array(capacity),
    colorIndex: new Uint8Array(capacity),
  };
}

export function spawnBurst(
  pool: ParticlePool,
  x: number,
  y: number,
  count: number,
  colorIndex: number,
  baseSpeed = 140,
  size = 4,
  rng: () => number = Math.random
): void {
  for (let i = 0; i < count; i++) {
    const idx = pool.cursor;
    pool.cursor = (pool.cursor + 1) % pool.capacity;
    const angle = (Math.PI * 2 * i) / Math.max(1, count) + (rng() - 0.5) * 0.7;
    const speed = baseSpeed * (0.45 + rng() * 0.75);
    const maxLife = 0.22 + rng() * 0.32;
    pool.x[idx] = x;
    pool.y[idx] = y;
    pool.vx[idx] = Math.cos(angle) * speed;
    pool.vy[idx] = Math.sin(angle) * speed;
    pool.life[idx] = maxLife;
    pool.maxLife[idx] = maxLife;
    pool.size[idx] = Math.max(2, size + (rng() - 0.5) * 2);
    pool.colorIndex[idx] = colorIndex;
  }
}

export function stepParticles(pool: ParticlePool, dt: number): number {
  let alive = 0;
  const drag = Math.pow(0.06, dt);
  for (let i = 0; i < pool.capacity; i++) {
    if (pool.life[i] <= 0) continue;
    pool.life[i] -= dt;
    if (pool.life[i] <= 0) {
      pool.life[i] = 0;
      continue;
    }
    pool.x[i] += pool.vx[i] * dt;
    pool.y[i] += pool.vy[i] * dt;
    pool.vx[i] *= drag;
    pool.vy[i] *= drag;
    alive++;
  }
  return alive;
}

const SOLID_GRID_CELL = 240;
const SOLID_GRID_COLS = Math.ceil(CITY_W / SOLID_GRID_CELL);
const SOLID_GRID_ROWS = Math.ceil(CITY_H / SOLID_GRID_CELL);
const CITY_SOLID_BUCKETS: number[][] = (() => {
  const buckets: number[][] = Array.from({ length: SOLID_GRID_COLS * SOLID_GRID_ROWS }, () => []);
  for (let idx = 0; idx < CITY_SOLID_RECTS.length; idx++) {
    const r = CITY_SOLID_RECTS[idx];
    const c0 = Math.max(0, Math.floor((r.x - 32) / SOLID_GRID_CELL));
    const c1 = Math.min(SOLID_GRID_COLS - 1, Math.floor((r.x + r.w + 32) / SOLID_GRID_CELL));
    const r0 = Math.max(0, Math.floor((r.y - 32) / SOLID_GRID_CELL));
    const r1 = Math.min(SOLID_GRID_ROWS - 1, Math.floor((r.y + r.h + 32) / SOLID_GRID_CELL));
    for (let gy = r0; gy <= r1; gy++) {
      for (let gx = c0; gx <= c1; gx++) {
        buckets[gy * SOLID_GRID_COLS + gx].push(idx);
      }
    }
  }
  return buckets;
})();

const SOLID_CHECK_STAMP = new Uint32Array(Math.max(64, CITY_SOLID_RECTS.length));
let solidCheckGen = 0;

function getObstacleRectsFor(buildings: CityBuilding[]): SolidObstacleRect[] {
  return buildings === CITY_BUILDINGS ? CITY_SOLID_RECTS : extractBuildingObstacles(buildings).solidRects;
}

export function resolveBuildingCollisions(
  x: number,
  y: number,
  radius: number,
  buildings: CityBuilding[] = CITY_BUILDINGS,
  cityW = CITY_W,
  cityH = CITY_H,
  closedBuildingIds?: Set<string>
): { x: number; y: number; collided: boolean; hitClosedBuildingId?: string | null } {
  let px = x;
  let py = y;
  let collided = false;
  let hitClosedBuildingId: string | null = null;
  const useGrid = buildings === CITY_BUILDINGS;
  const extracted = useGrid ? null : extractBuildingObstacles(buildings);
  const rects = useGrid ? CITY_SOLID_RECTS : extracted!.solidRects;
  const doorways = useGrid ? CITY_DOORWAYS : extracted!.doorways;

  const testRect = (r: SolidObstacleRect, closedBuildingId?: string) => {
    const cx = Math.max(r.x, Math.min(px, r.x + r.w));
    const cy = Math.max(r.y, Math.min(py, r.y + r.h));
    const dx = px - cx;
    const dy = py - cy;
    const distSq = dx * dx + dy * dy;
    if (distSq < radius * radius) {
      collided = true;
      if (closedBuildingId) hitClosedBuildingId = closedBuildingId;
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = radius - dist;
        px += (dx / dist) * push;
        py += (dy / dist) * push;
      } else {
        const dLeft = px - r.x;
        const dRight = r.x + r.w - px;
        const dTop = py - r.y;
        const dBot = r.y + r.h - py;
        const minE = Math.min(dLeft, dRight, dTop, dBot);
        if (minE === dLeft) px = r.x - radius;
        else if (minE === dRight) px = r.x + r.w + radius;
        else if (minE === dTop) py = r.y - radius;
        else py = r.y + r.h + radius;
      }
    }
  };

  // Two passes prevent corner clipping at wall/doorway junctions
  for (let pass = 0; pass < 2; pass++) {
    if (useGrid) {
      solidCheckGen = (solidCheckGen + 1) >>> 0;
      if (solidCheckGen === 0) {
        SOLID_CHECK_STAMP.fill(0);
        solidCheckGen = 1;
      }
      const c0 = Math.max(0, Math.floor((px - radius - 4) / SOLID_GRID_CELL));
      const c1 = Math.min(SOLID_GRID_COLS - 1, Math.floor((px + radius + 4) / SOLID_GRID_CELL));
      const r0 = Math.max(0, Math.floor((py - radius - 4) / SOLID_GRID_CELL));
      const r1 = Math.min(SOLID_GRID_ROWS - 1, Math.floor((py + radius + 4) / SOLID_GRID_CELL));
      for (let gy = r0; gy <= r1; gy++) {
        for (let gx = c0; gx <= c1; gx++) {
          const bucket = CITY_SOLID_BUCKETS[gy * SOLID_GRID_COLS + gx];
          for (let k = 0; k < bucket.length; k++) {
            const idx = bucket[k];
            if (SOLID_CHECK_STAMP[idx] === solidCheckGen) continue;
            SOLID_CHECK_STAMP[idx] = solidCheckGen;
            testRect(CITY_SOLID_RECTS[idx]);
          }
        }
      }
    } else {
      for (const r of rects) {
        testRect(r);
      }
    }

    if (closedBuildingIds && closedBuildingIds.size > 0) {
      for (let i = 0; i < doorways.length; i++) {
        const d = doorways[i];
        if (!closedBuildingIds.has(d.buildingId)) continue;
        testRect({ x: d.x, y: d.y, w: d.w, h: d.h, isWall: true, blocksBullets: true }, d.buildingId);
      }
    }
  }

  const minX = 24 + radius;
  const maxX = Math.max(minX, cityW - 24 - radius);
  const minY = 24 + radius;
  const maxY = Math.max(minY, cityH - 24 - radius);
  const clampedX = Math.max(minX, Math.min(maxX, px));
  const clampedY = Math.max(minY, Math.min(maxY, py));
  if (clampedX !== px || clampedY !== py) collided = true;
  return { x: clampedX, y: clampedY, collided, hitClosedBuildingId };
}

export function isPointInRoomUnion(x: number, y: number, roomRects: RoomRect[], inset = 0): boolean {
  const inAny = (px: number, py: number) =>
    roomRects.some((r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);
  if (!inAny(x, y)) return false;
  if (inset <= 0) return true;
  return inAny(x - inset, y) && inAny(x + inset, y) && inAny(x, y - inset) && inAny(x, y + inset);
}

export function getBuildingContainingPoint(
  x: number,
  y: number,
  buildings: CityBuilding[] = CITY_BUILDINGS,
  inset = 10
): CityBuilding | null {
  for (const b of buildings) {
    const effInset = b.openInterior ? inset : Math.min(inset, 6);
    const rooms = getBuildingRoomRects(b, 1);
    if (isPointInRoomUnion(x, y, rooms, effInset)) {
      return b;
    }
  }
  return null;
}

export function resolveObstacleRectsCollisions(
  x: number,
  y: number,
  radius: number,
  rects: SolidObstacleRect[],
  cityW = CITY_W,
  cityH = CITY_H
): { x: number; y: number; collided: boolean } {
  let px = x;
  let py = y;
  let collided = false;
  for (let pass = 0; pass < 2; pass++) {
    for (const r of rects) {
      const cx = Math.max(r.x, Math.min(px, r.x + r.w));
      const cy = Math.max(r.y, Math.min(py, r.y + r.h));
      const dx = px - cx;
      const dy = py - cy;
      const distSq = dx * dx + dy * dy;
      if (distSq < radius * radius) {
        collided = true;
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          px += (dx / dist) * push;
          py += (dy / dist) * push;
        } else {
          const dLeft = px - r.x;
          const dRight = r.x + r.w - px;
          const dTop = py - r.y;
          const dBot = r.y + r.h - py;
          const minE = Math.min(dLeft, dRight, dTop, dBot);
          if (minE === dLeft) px = r.x - radius;
          else if (minE === dRight) px = r.x + r.w + radius;
          else if (minE === dTop) py = r.y - radius;
          else py = r.y + r.h + radius;
        }
      }
    }
  }
  const minX = 24 + radius;
  const maxX = Math.max(minX, cityW - 24 - radius);
  const minY = 24 + radius;
  const maxY = Math.max(minY, cityH - 24 - radius);
  return {
    x: Math.max(minX, Math.min(maxX, px)),
    y: Math.max(minY, Math.min(maxY, py)),
    collided,
  };
}

export function resolveCityPropCollisions(
  x: number,
  y: number,
  radius: number,
  props: CityProp[],
  isVehicle = false,
  vehicleSpeed = 0
): { x: number; y: number; collided: boolean; brokenProps: CityProp[] } {
  let px = x;
  let py = y;
  let collided = false;
  const brokenProps: CityProp[] = [];

  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    if (p.broken) continue;
    const pr =
      p.kind === 'palm'
        ? 9
        : p.kind === 'lamp'
          ? 6
          : p.kind === 'bench'
            ? 11
            : p.kind === 'crate'
              ? 11
              : 7; // hydrant
    const minD = radius + pr;
    const dx = px - p.x;
    const dy = py - p.y;
    if (Math.abs(dx) > minD || Math.abs(dy) > minD) continue;
    const dSq = dx * dx + dy * dy;
    if (dSq >= minD * minD) continue;

    if (isVehicle && (p.kind === 'crate' || p.kind === 'hydrant') && Math.abs(vehicleSpeed) > 45) {
      p.broken = true;
      p.hp = 0;
      brokenProps.push(p);
      continue;
    }

    collided = true;
    const dist = Math.sqrt(dSq);
    if (dist > 0.001) {
      const push = minD - dist;
      px += (dx / dist) * push;
      py += (dy / dist) * push;
    } else {
      py += minD;
    }
  }

  // West Park central stone fountain (820, 1060)
  const fx = 820;
  const fy = 1060;
  const fMin = radius + 34;
  const fdx = px - fx;
  const fdy = py - fy;
  const fSq = fdx * fdx + fdy * fdy;
  if (fSq < fMin * fMin) {
    collided = true;
    const fDist = Math.sqrt(fSq) || 1;
    px += (fdx / fDist) * (fMin - fDist);
    py += (fdy / fDist) * (fMin - fDist);
  }

  return { x: px, y: py, collided, brokenProps };
}

export function getPrimaryDoorwayForBuilding(buildingId: string): CityDoorwayRect | null {
  return CITY_DOORWAYS.find((d) => d.buildingId === buildingId) || null;
}

function segmentIntersectsRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const checks: Array<[number, number]> = [
    [-dx, x1 - rx],
    [dx, rx + rw - x1],
    [-dy, y1 - ry],
    [dy, ry + rh - y1],
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-8) {
      if (q < 0) return false;
    } else {
      const t = q / p;
      if (p < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return t0 <= t1;
}

export function hasLineOfSight(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  buildings: CityBuilding[] = CITY_BUILDINGS
): boolean {
  if (buildings === CITY_BUILDINGS) {
    return !isSegmentBlockedByWall(x1, y1, x2, y2);
  }
  const rects = getObstacleRectsFor(buildings);
  for (const r of rects) {
    if (!r.isWall && !r.blocksBullets) continue;
    if (segmentIntersectsRect(x1, y1, x2, y2, r.x, r.y, r.w, r.h)) {
      return false;
    }
  }
  return true;
}

/**
 * Fast O(1) spatial-grid bullet & LoS wall check over CITY_SOLID_RECTS.
 */
export function isSegmentBlockedByWall(x1: number, y1: number, x2: number, y2: number): boolean {
  solidCheckGen = (solidCheckGen + 1) >>> 0;
  if (solidCheckGen === 0) {
    SOLID_CHECK_STAMP.fill(0);
    solidCheckGen = 1;
  }
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  const c0 = Math.max(0, Math.floor(minX / SOLID_GRID_CELL));
  const c1 = Math.min(SOLID_GRID_COLS - 1, Math.floor(maxX / SOLID_GRID_CELL));
  const r0 = Math.max(0, Math.floor(minY / SOLID_GRID_CELL));
  const r1 = Math.min(SOLID_GRID_ROWS - 1, Math.floor(maxY / SOLID_GRID_CELL));

  for (let gy = r0; gy <= r1; gy++) {
    for (let gx = c0; gx <= c1; gx++) {
      const bucket = CITY_SOLID_BUCKETS[gy * SOLID_GRID_COLS + gx];
      for (let k = 0; k < bucket.length; k++) {
        const idx = bucket[k];
        if (SOLID_CHECK_STAMP[idx] === solidCheckGen) continue;
        SOLID_CHECK_STAMP[idx] = solidCheckGen;
        const r = CITY_SOLID_RECTS[idx];
        if (!r.isWall && !r.blocksBullets) continue;
        if (segmentIntersectsRect(x1, y1, x2, y2, r.x, r.y, r.w, r.h)) {
          return true;
        }
      }
    }
  }
  return false;
}

export function distSqPointToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 0.0001) {
    const dx = px - x1;
    const dy = py - y1;
    return dx * dx + dy * dy;
  }
  const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / lenSq));
  const cx = x1 + vx * t;
  const cy = y1 + vy * t;
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy;
}

function isPathClearOfStaticProps(x1: number, y1: number, x2: number, y2: number, pedRadius = 15): boolean {
  const minX = Math.min(x1, x2) - 30;
  const maxX = Math.max(x1, x2) + 30;
  const minY = Math.min(y1, y2) - 30;
  const maxY = Math.max(y1, y2) + 30;
  for (let i = 0; i < STATIC_PROP_OBSTACLES.length; i++) {
    const p = STATIC_PROP_OBSTACLES[i];
    if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
    const clearR = pedRadius + p.r;
    if (distSqPointToSegment(p.x, p.y, x1, y1, x2, y2) < clearR * clearR) {
      return false;
    }
  }
  return true;
}

export function isPointOnRoad(x: number, y: number, margin = 0): boolean {
  for (const r of CITY_ROADS) {
    if (x >= r.x + margin && x <= r.x + r.w - margin && y >= r.y + margin && y <= r.y + r.h - margin) {
      return true;
    }
  }
  return false;
}

// =============================================================================
// Smart Sidewalk & Interior A* Navigation Grid (60 x 45 cells, 40px per cell)
// =============================================================================
export const NAV_CELL = 40;
export const NAV_COLS = Math.ceil(CITY_W / NAV_CELL);
export const NAV_ROWS = Math.ceil(CITY_H / NAV_CELL);

function buildCityNavGrid(): Uint8Array {
  const grid = new Uint8Array(NAV_COLS * NAV_ROWS);
  grid.fill(1); // sidewalk / walkable default

  for (let row = 0; row < NAV_ROWS; row++) {
    for (let col = 0; col < NAV_COLS; col++) {
      const cx = col * NAV_CELL + NAV_CELL * 0.5;
      const cy = row * NAV_CELL + NAV_CELL * 0.5;
      if (cx < 26 || cx > CITY_W - 26 || cy < 26 || cy > CITY_H - 26) {
        grid[row * NAV_COLS + col] = 0;
        continue;
      }

      if (isPointOnRoad(cx, cy, 4)) {
        // Strongly prefer zebra crosswalks near intersections over mid-road lanes
        const nearCrosswalk =
          H_AVENUE_YS.some((hy) => Math.abs(cy - (hy + 12)) < 24 || Math.abs(cy - (hy + ROAD_WIDTH - 12)) < 24) ||
          V_AVENUE_XS.some((vx) => Math.abs(cx - (vx + 12)) < 24 || Math.abs(cx - (vx + ROAD_WIDTH - 12)) < 24);
        grid[row * NAV_COLS + col] = nearCrosswalk ? 2 : 24;
      }

      for (const r of CITY_SOLID_RECTS) {
        const pad = 2;
        if (cx >= r.x - pad && cx <= r.x + r.w + pad && cy >= r.y - pad && cy <= r.y + r.h + pad) {
          grid[row * NAV_COLS + col] = 0;
          break;
        }
      }
    }
  }

  // Ensure every open doorway corridor is walkable only along its entry axis (never opening adjacent wall ends)
  for (const d of CITY_DOORWAYS) {
    const isHorizDoor = d.side === 'north' || d.side === 'south';
    const minX = isHorizDoor ? d.x + 4 : d.x - 16;
    const maxX = isHorizDoor ? d.x + d.w - 4 : d.x + d.w + 16;
    const minY = isHorizDoor ? d.y - 16 : d.y + 4;
    const maxY = isHorizDoor ? d.y + d.h + 16 : d.y + d.h - 4;
    const c0 = Math.max(0, Math.floor(minX / NAV_CELL));
    const c1 = Math.min(NAV_COLS - 1, Math.floor(maxX / NAV_CELL));
    const r0 = Math.max(0, Math.floor(minY / NAV_CELL));
    const r1 = Math.min(NAV_ROWS - 1, Math.floor(maxY / NAV_CELL));
    for (let r = r0; r <= r1; r++) {
      const cy = r * NAV_CELL + NAV_CELL * 0.5;
      if (cy < minY || cy > maxY) continue;
      for (let c = c0; c <= c1; c++) {
        const cx = c * NAV_CELL + NAV_CELL * 0.5;
        if (cx < minX || cx > maxX) continue;
        grid[r * NAV_COLS + c] = 1;
      }
    }
  }

  // Make static trees/lamps/benches strongly avoided in A* so pedestrians route cleanly around them
  for (const prop of STATIC_PROP_OBSTACLES) {
    const col = Math.max(0, Math.min(NAV_COLS - 1, Math.floor(prop.x / NAV_CELL)));
    const row = Math.max(0, Math.min(NAV_ROWS - 1, Math.floor(prop.y / NAV_CELL)));
    if (grid[row * NAV_COLS + col] === 1) {
      grid[row * NAV_COLS + col] = 10;
    }
  }

  return grid;
}

export const CITY_NAV_GRID: Uint8Array = buildCityNavGrid();

function findNearestPassableCell(col: number, row: number): [number, number] {
  const c0 = Math.max(0, Math.min(NAV_COLS - 1, col));
  const r0 = Math.max(0, Math.min(NAV_ROWS - 1, row));
  if (CITY_NAV_GRID[r0 * NAV_COLS + c0] !== 0) return [c0, r0];
  for (let rad = 1; rad <= 4; rad++) {
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        const nc = c0 + dc;
        const nr = r0 + dr;
        if (nc >= 0 && nc < NAV_COLS && nr >= 0 && nr < NAV_ROWS && CITY_NAV_GRID[nr * NAV_COLS + nc] !== 0) {
          return [nc, nr];
        }
      }
    }
  }
  return [c0, r0];
}

const NAV_TOTAL = NAV_COLS * NAV_ROWS;
const NAV_G = new Float32Array(NAV_TOTAL);
const NAV_F = new Float32Array(NAV_TOTAL);
const NAV_CAME = new Int32Array(NAV_TOTAL);
const NAV_SEEN_STAMP = new Uint32Array(NAV_TOTAL);
const NAV_CLOSED_STAMP = new Uint32Array(NAV_TOTAL);
const NAV_OPEN_STAMP = new Uint32Array(NAV_TOTAL);
const NAV_HEAP = new Int32Array(NAV_TOTAL);
let navStampGen = 0;

function heapPush(heap: Int32Array, len: number, idx: number): number {
  let pos = len;
  heap[pos] = idx;
  while (pos > 0) {
    const parent = (pos - 1) >> 1;
    if (NAV_F[heap[pos]] < NAV_F[heap[parent]]) {
      const tmp = heap[pos];
      heap[pos] = heap[parent];
      heap[parent] = tmp;
      pos = parent;
    } else {
      break;
    }
  }
  return len + 1;
}

function heapPop(heap: Int32Array, len: number): { idx: number; newLen: number } {
  const top = heap[0];
  const newLen = len - 1;
  if (newLen > 0) {
    heap[0] = heap[newLen];
    let pos = 0;
    while (true) {
      const left = pos * 2 + 1;
      const right = left + 1;
      let smallest = pos;
      if (left < newLen && NAV_F[heap[left]] < NAV_F[heap[smallest]]) smallest = left;
      if (right < newLen && NAV_F[heap[right]] < NAV_F[heap[smallest]]) smallest = right;
      if (smallest === pos) break;
      const tmp = heap[pos];
      heap[pos] = heap[smallest];
      heap[smallest] = tmp;
      pos = smallest;
    }
  }
  return { idx: top, newLen };
}

const NAV_DIRS: ReadonlyArray<readonly [number, number, number]> = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, 1.42],
  [-1, 1, 1.42],
  [1, -1, 1.42],
  [-1, -1, 1.42],
];

export function findNavNextWaypoint(
  startX: number,
  startY: number,
  goalX: number,
  goalY: number,
  buildings: CityBuilding[] = CITY_BUILDINGS
): { x: number; y: number } {
  const dist = Math.hypot(goalX - startX, goalY - startY);
  if (
    dist < 220 &&
    hasLineOfSight(startX, startY, goalX, goalY, buildings) &&
    isPathClearOfStaticProps(startX, startY, goalX, goalY, 15)
  ) {
    return { x: goalX, y: goalY };
  }

  const [sc, sr] = findNearestPassableCell(Math.floor(startX / NAV_CELL), Math.floor(startY / NAV_CELL));
  const [gc, gr] = findNearestPassableCell(Math.floor(goalX / NAV_CELL), Math.floor(goalY / NAV_CELL));
  if (sc === gc && sr === gr) return { x: goalX, y: goalY };

  navStampGen = (navStampGen + 1) >>> 0;
  if (navStampGen === 0) {
    NAV_SEEN_STAMP.fill(0);
    NAV_CLOSED_STAMP.fill(0);
    NAV_OPEN_STAMP.fill(0);
    navStampGen = 1;
  }
  const stamp = navStampGen;

  const startIdx = sr * NAV_COLS + sc;
  const goalIdx = gr * NAV_COLS + gc;

  NAV_SEEN_STAMP[startIdx] = stamp;
  NAV_G[startIdx] = 0;
  NAV_F[startIdx] = Math.abs(gc - sc) + Math.abs(gr - sr);
  NAV_CAME[startIdx] = -1;
  NAV_OPEN_STAMP[startIdx] = stamp;
  let heapLen = heapPush(NAV_HEAP, 0, startIdx);

  let bestPartial = startIdx;
  let bestPartialH = NAV_F[startIdx];
  let iters = 0;

  while (heapLen > 0 && iters < 320) {
    iters++;
    const popped = heapPop(NAV_HEAP, heapLen);
    const cur = popped.idx;
    heapLen = popped.newLen;
    if (NAV_CLOSED_STAMP[cur] === stamp) continue;
    NAV_OPEN_STAMP[cur] = 0;

    if (cur === goalIdx) {
      bestPartial = cur;
      break;
    }
    NAV_CLOSED_STAMP[cur] = stamp;

    const cc = cur % NAV_COLS;
    const cr = Math.floor(cur / NAV_COLS);
    const hCur = Math.abs(gc - cc) + Math.abs(gr - cr);
    if (hCur < bestPartialH) {
      bestPartialH = hCur;
      bestPartial = cur;
    }

    const curG = NAV_G[cur];
    for (let d = 0; d < 8; d++) {
      const [dc, dr, baseStep] = NAV_DIRS[d];
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nc >= NAV_COLS || nr < 0 || nr >= NAV_ROWS) continue;
      const nIdx = nr * NAV_COLS + nc;
      if (NAV_CLOSED_STAMP[nIdx] === stamp) continue;
      const cellCost = CITY_NAV_GRID[nIdx];
      if (cellCost === 0) continue;

      if (dc !== 0 && dr !== 0) {
        if (CITY_NAV_GRID[cr * NAV_COLS + nc] === 0 || CITY_NAV_GRID[nr * NAV_COLS + cc] === 0) {
          continue;
        }
      }

      const tentativeG = curG + baseStep * cellCost;
      if (NAV_SEEN_STAMP[nIdx] !== stamp || tentativeG < NAV_G[nIdx]) {
        NAV_SEEN_STAMP[nIdx] = stamp;
        NAV_CAME[nIdx] = cur;
        NAV_G[nIdx] = tentativeG;
        NAV_F[nIdx] = tentativeG + Math.abs(gc - nc) + Math.abs(gr - nr);
        NAV_OPEN_STAMP[nIdx] = stamp;
        heapLen = heapPush(NAV_HEAP, heapLen, nIdx);
      }
    }
  }

  let step = bestPartial;
  const path: number[] = [];
  while (step !== -1 && step !== startIdx && path.length < 120) {
    path.push(step);
    step = NAV_CAME[step];
  }
  if (path.length === 0) return { x: goalX, y: goalY };
  path.reverse();

  let chosen = path[0];
  for (let i = Math.min(2, path.length - 1); i >= 1; i--) {
    const idx = path[i];
    const wx = (idx % NAV_COLS) * NAV_CELL + NAV_CELL * 0.5;
    const wy = Math.floor(idx / NAV_COLS) * NAV_CELL + NAV_CELL * 0.5;
    if (hasLineOfSight(startX, startY, wx, wy, buildings)) {
      chosen = idx;
      break;
    }
  }

  const rawX = (chosen % NAV_COLS) * NAV_CELL + NAV_CELL * 0.5;
  const rawY = Math.floor(chosen / NAV_COLS) * NAV_CELL + NAV_CELL * 0.5;
  const safeWp = resolveBuildingCollisions(rawX, rawY, 15, buildings, CITY_W, CITY_H);
  return { x: safeWp.x, y: safeWp.y };
}

function normalizeAngleDiff(target: number, current: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export type SignalColor = 'green' | 'yellow' | 'red';

export type DayPhase = 'DIA' | 'ENTARDECER' | 'NOITE' | 'AMANHECER';

export interface DayNightState {
  phaseName: DayPhase;
  nightFactor: number; // 0 = bright day, 1 = deep night
  tintColor: string;
  tintAlpha: number;
  lightsOn: boolean;
  hourLabel: string;
}

export const DAY_NIGHT_CYCLE_SEC = 1440; // 24 real-time minutes = 24 in-game hours (1 min = 1h)

export function getDayNightState(clockSec: number): DayNightState {
  const t = ((clockSec % DAY_NIGHT_CYCLE_SEC) + DAY_NIGHT_CYCLE_SEC) % DAY_NIGHT_CYCLE_SEC;
  // Map t=0 -> 09:00 AM so initial gameplay starts in crisp daylight
  const totalHours = (9 + (t / DAY_NIGHT_CYCLE_SEC) * 24) % 24;
  const hh = Math.floor(totalHours);
  const mm = Math.floor((totalHours - hh) * 60);
  const hourLabel = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;

  let phaseName: DayPhase = 'DIA';
  let nightFactor = 0;
  let tintColor = 'rgba(8, 15, 40, 1)';
  let tintAlpha = 0;

  if (t < 432) {
    phaseName = 'DIA';
    nightFactor = 0;
    tintAlpha = 0;
  } else if (t < 624) {
    const p = (t - 432) / 192;
    phaseName = 'ENTARDECER';
    nightFactor = p * 0.78;
    tintColor = p < 0.5 ? '#4c1824' : '#090f2b';
    tintAlpha = 0.34 * p + 0.24 * Math.max(0, p - 0.45) * 1.8;
  } else if (t < 1104) {
    phaseName = 'NOITE';
    const edgeIn = Math.min(1, (t - 624) / 72);
    const edgeOut = Math.min(1, (1104 - t) / 72);
    const deep = Math.min(edgeIn, edgeOut);
    nightFactor = 0.78 + deep * 0.22;
    tintColor = '#020614';
    tintAlpha = 0.68 + deep * 0.16;
  } else if (t < 1296) {
    const p = (t - 1104) / 192;
    phaseName = 'AMANHECER';
    nightFactor = (1 - p) * 0.78;
    tintColor = p > 0.5 ? '#421e30' : '#0b1230';
    tintAlpha = 0.52 * (1 - p);
  } else {
    phaseName = 'DIA';
    nightFactor = 0;
    tintAlpha = 0;
  }

  return {
    phaseName,
    nightFactor,
    tintColor,
    tintAlpha,
    lightsOn: nightFactor >= 0.25,
    hourLabel,
  };
}

export function getIntersectionSignalPhase(
  clockSec: number,
  nodeIndex: number
): { ns: SignalColor; ew: SignalColor } {
  const node = ROAD_NODES[nodeIndex];
  const stagger = node ? ((node.row + node.col) % 2) * 6.0 : 0;
  const cycle = (((clockSec + stagger) % 12.0) + 12.0) % 12.0;
  if (cycle < 4.8) return { ns: 'green', ew: 'red' };
  if (cycle < 6.0) return { ns: 'yellow', ew: 'red' };
  if (cycle < 10.8) return { ns: 'red', ew: 'green' };
  return { ns: 'red', ew: 'yellow' };
}

export function stepRoadVehicleAI(
  v: VehicleEntity,
  allVehicles: VehicleEntity[],
  playerX: number,
  playerY: number,
  wantedLevel: number,
  dt: number,
  rng: () => number = Math.random,
  signalClockSec = 0,
  searchTarget?: { x: number; y: number; spotted?: boolean }
): void {
  if (v.exploded || v.driver === 'player' || v.driver === 'none') return;

  v.sirenPhase += dt * 7.5;
  if (v.speed < 0) v.speed = 0;

  const pursuitX = searchTarget ? searchTarget.x : playerX;
  const pursuitY = searchTarget ? searchTarget.y : playerY;
  const targetSpotted = searchTarget ? Boolean(searchTarget.spotted) : true;

  let targetNode = ROAD_NODES[v.targetNodeIndex] || ROAD_NODES[0];
  let prevNode = ROAD_NODES[v.prevNodeIndex] || targetNode;
  const lanePt =
    v.prevNodeIndex === v.targetNodeIndex
      ? { x: targetNode.x, y: targetNode.y }
      : getLaneTargetPoint(v.prevNodeIndex, v.targetNodeIndex);

  const dx = lanePt.x - v.x;
  const dy = lanePt.y - v.y;
  const distToNode = Math.hypot(dx, dy);
  const segDx = lanePt.x - prevNode.x;
  const segDy = lanePt.y - prevNode.y;
  const segLenSq = segDx * segDx + segDy * segDy;
  const overshot = segLenSq > 100 && dx * segDx + dy * segDy <= 0;

  const nodeReach = Math.max(38, LANE_OFFSET * 0.85);
  if (distToNode < nodeReach || overshot) {
    const candidates = targetNode.neighbors.filter((n) => n !== v.prevNodeIndex);
    const pool = candidates.length > 0 ? candidates : targetNode.neighbors;

    let chosen = pool[0];
    if (v.driver === 'cop' && wantedLevel > 0) {
      const pNodeIdx = findNearestRoadNodeIndex(pursuitX, pursuitY);
      const pNode = ROAD_NODES[pNodeIdx];
      // When searching unseen near LKP, branch across nearby streets instead of parking on one node
      if (!targetSpotted && targetNode.index === pNode.index && pool.length > 1) {
        chosen = pool[Math.floor(rng() * pool.length)];
      } else {
        let bestScore = Infinity;
        for (const nIdx of pool) {
          const cand = ROAD_NODES[nIdx];
          const manhattan = Math.abs(cand.row - pNode.row) + Math.abs(cand.col - pNode.col);
          if (manhattan < bestScore) {
            bestScore = manhattan;
            chosen = nIdx;
          }
        }
      }
    } else {
      const inDx = targetNode.x - prevNode.x;
      const inDy = targetNode.y - prevNode.y;
      const straight = pool.find((nIdx) => {
        const cand = ROAD_NODES[nIdx];
        return Math.sign(cand.x - targetNode.x) === Math.sign(inDx) && Math.sign(cand.y - targetNode.y) === Math.sign(inDy);
      });
      if (straight !== undefined && rng() < 0.62) {
        chosen = straight;
      } else {
        chosen = pool[Math.floor(rng() * pool.length)];
      }
    }

    v.prevNodeIndex = v.targetNodeIndex;
    v.targetNodeIndex = chosen;
    targetNode = ROAD_NODES[v.targetNodeIndex] || targetNode;
    prevNode = ROAD_NODES[v.prevNodeIndex] || prevNode;
  }

  const nextLanePt = getLaneTargetPoint(v.prevNodeIndex, v.targetNodeIndex);
  let desiredAngle = Math.atan2(nextLanePt.y - v.y, nextLanePt.x - v.x);
  const fwdX0 = Math.cos(v.angle);
  const fwdY0 = Math.sin(v.angle);

  let blockedAhead = false;
  let hardBrake = false;
  let minSameLaneProj = Infinity;
  let blockerIsParked = false;
  let blockerIsStationary = false;
  let blockerIsPlayer = false;
  let blockerHeadOn = false;
  let blockerSide = 1;
  let passingSideStatic = false;
  let passingSideDir = -1;
  let minBlockerLat = Infinity;
  let minBlockerProj = Infinity;
  const jamTimer = v.jamTimer ?? 0;
  const isPassingJam = jamTimer > 0.85;
  const isBreakingDeadlock = jamTimer > 3.6;

  for (let i = 0; i < allVehicles.length; i++) {
    const other = allVehicles[i];
    if (other.id === v.id || other.exploded) continue;
    const ox = other.x - v.x;
    const oy = other.y - v.y;
    if (Math.abs(ox) > 136 || Math.abs(oy) > 136) continue;
    const proj = ox * fwdX0 + oy * fwdY0;
    const signedLat = -ox * fwdY0 + oy * fwdX0;
    const lateral = Math.abs(signedLat);
    const headingDot = Math.cos(other.angle - v.angle);
    const sameHeading = headingDot > 0.65;
    const oppositeHeading = headingDot < -0.55;
    const isOtherStatic = Math.abs(other.speed) < 14;
    const isParkedOrWreck = other.driver === 'none' || (other.driver === 'player' && isOtherStatic);
    const otherBypassLimit = isParkedOrWreck ? 0.85 : 2.45;
    const canPassOther = jamTimer > otherBypassLimit;

    // Track stationary obstacles directly beside us while overtaking so we finish clearing them before merging back
    if (canPassOther && isOtherStatic && proj > -34 && proj < 104 && lateral < 58) {
      passingSideStatic = true;
      passingSideDir = signedLat >= 0 ? -1 : 1;
      if (proj > 18 && lateral < minBlockerLat) {
        minBlockerLat = lateral;
        minBlockerProj = proj;
      }
    }

    if (proj > 4 && proj < 126) {
      if (sameHeading || other.driver === 'none') {
        const latThresh = 28;
        if (lateral < latThresh) {
          if (proj < minSameLaneProj) minSameLaneProj = proj;
          if (proj < 96) {
            blockedAhead = true;
            blockerIsParked = isParkedOrWreck;
            blockerIsStationary = isOtherStatic;
            blockerIsPlayer = other.driver === 'player';
            blockerSide = signedLat >= 0 ? -1 : 1;
            if (proj < 76 && !(canPassOther && isOtherStatic && lateral >= 36)) {
              hardBrake = true;
            }
          }
        }
      } else if (oppositeHeading && proj < 86 && lateral < 28) {
        blockedAhead = true;
        blockerHeadOn = true;
        blockerIsParked = true;
        blockerIsStationary = true;
        blockerSide = 1; // veer right toward own lane
        if (proj < 68 && !isBreakingDeadlock) hardBrake = true;
        break;
      } else if (
        proj < 86 &&
        lateral < 28 &&
        !isBreakingDeadlock &&
        (Math.abs(other.speed) > 16 || v.id > other.id)
      ) {
        blockedAhead = true;
        blockerIsParked = isParkedOrWreck;
        blockerIsStationary = isOtherStatic;
        blockerIsPlayer = other.driver === 'player';
        blockerSide = signedLat >= 0 ? -1 : 1;
        if (proj < 68) hardBrake = true;
        break;
      }
    }
  }

  // Respect intersection traffic lights & "don't block the box" at 3-way or 4-way intersections
  let stoppedAtLight = false;
  const emergencyRun = v.driver === 'cop' && wantedLevel > 0;
  const halfRoad = ROAD_WIDTH * 0.5;
  if (!emergencyRun && targetNode.neighbors.length >= 3) {
    const distStop = Math.hypot(nextLanePt.x - v.x, nextLanePt.y - v.y);
    const isHoriz = Math.abs(targetNode.x - prevNode.x) >= Math.abs(targetNode.y - prevNode.y);
    const sig = getIntersectionSignalPhase(signalClockSec, v.targetNodeIndex);
    const lightIsRed = (isHoriz && sig.ew !== 'green') || (!isHoriz && sig.ns !== 'green');
    if (
      lightIsRed &&
      ((distStop >= halfRoad + 14 && distStop <= halfRoad + 60) ||
        (blockedAhead && blockerIsStationary && !blockerIsParked && distStop > halfRoad + 14 && distStop <= 280))
    ) {
      stoppedAtLight = true;
    } else if (!lightIsRed && distStop >= halfRoad + 10 && distStop <= halfRoad + 44) {
      // Hold behind stop bar if another car is already stopped inside the intersection box
      for (let i = 0; i < allVehicles.length; i++) {
        const other = allVehicles[i];
        if (other.id === v.id || other.exploded || Math.abs(other.speed) > 22) continue;
        const dInt = Math.hypot(other.x - targetNode.x, other.y - targetNode.y);
        if (dInt < halfRoad * 0.72) {
          const ox = other.x - v.x;
          const oy = other.y - v.y;
          const proj = ox * fwdX0 + oy * fwdY0;
          if (proj > 18 && proj < 135) {
            stoppedAtLight = true;
            break;
          }
        }
      }
    }
  }

  // Universal anti-gridlock timer: ANY stationary blocker (parked, stalled AI, or intersection queue) triggers smooth bypass
  if (blockedAhead && blockerIsStationary && !stoppedAtLight) {
    v.jamTimer = jamTimer + dt;
  } else if (passingSideStatic && !stoppedAtLight) {
    v.jamTimer = Math.max(jamTimer, blockerIsParked ? 1.15 : 2.65);
  } else if (!blockedAhead) {
    v.jamTimer = Math.max(0, jamTimer - dt * 1.4);
  } else {
    v.jamTimer = Math.max(0, jamTimer - dt * 0.4);
  }

  const bypassReady = blockerIsParked ? isPassingJam : jamTimer > 2.45;
  const canBypassNow =
    !stoppedAtLight &&
    ((bypassReady && (blockerIsStationary || passingSideStatic) && (!blockerIsPlayer || isBreakingDeadlock)) ||
      blockerHeadOn ||
      isBreakingDeadlock);

  if ((bypassReady || passingSideStatic || blockerHeadOn) && !stoppedAtLight) {
    // Gently veer laterally around parked/stopped blockage or opposing vehicle while staying on the wide avenue
    const chosenSide = blockedAhead ? blockerSide : passingSideDir;
    const steerMag = blockerHeadOn ? 0.38 : blockedAhead || minBlockerLat < 38 ? 1.12 : 0.28;
    const steerBias = chosenSide * steerMag;
    const steerTestAngle = desiredAngle + steerBias;
    const probeX = v.x + Math.cos(steerTestAngle) * 34;
    const probeY = v.y + Math.sin(steerTestAngle) * 34;
    if (isPointOnRoad(probeX, probeY, 12)) {
      desiredAngle = steerTestAngle;
    } else {
      const altAngle = desiredAngle - steerBias;
      if (isPointOnRoad(v.x + Math.cos(altAngle) * 34, v.y + Math.sin(altAngle) * 34, 12)) {
        desiredAngle = altAngle;
      }
    }
  }

  const turnDiff = normalizeAngleDiff(desiredAngle, v.angle);
  const maxTurn = 7.4 * dt;
  if (Math.abs(turnDiff) <= maxTurn) {
    v.angle = desiredAngle;
  } else {
    v.angle += Math.sign(turnDiff) * maxTurn;
  }

  let targetSpeed = v.driver === 'cop' && wantedLevel > 0 ? 195 + wantedLevel * 12 : 114;
  // Smoothly taper speed when catching up to another vehicle ahead before full stop threshold
  if (!blockedAhead && minSameLaneProj < 126) {
    const gapFactor = Math.max(0.18, Math.min(1, (minSameLaneProj - 94) / 32));
    targetSpeed *= gapFactor;
  }
  // Never drive forward while facing away from lane direction; pivot smoothly first
  if (Math.abs(turnDiff) > 1.35) {
    targetSpeed = 0;
  } else if (Math.abs(turnDiff) > 0.55 && !(canBypassNow && (blockedAhead || minBlockerLat < 38))) {
    targetSpeed *= 0.42;
  }
  if (v.driver === 'cop' && wantedLevel > 0 && targetSpotted && Math.hypot(pursuitX - v.x, pursuitY - v.y) < 195) {
    targetSpeed = 0;
  }
  if ((blockedAhead && !canBypassNow) || stoppedAtLight) {
    targetSpeed = 0;
  } else if (canBypassNow && (blockedAhead || minBlockerLat < 40)) {
    targetSpeed = Math.min(targetSpeed, minBlockerProj < 76 && minBlockerLat < 38 ? 46 : 112);
  }

  const accelRate = targetSpeed < v.speed ? (blockedAhead || stoppedAtLight ? 18.0 : 11.5) : 4.8;
  v.speed = Math.max(0, v.speed + (targetSpeed - v.speed) * Math.min(1, dt * accelRate));
  if (hardBrake && !canBypassNow) {
    v.speed = Math.min(v.speed, minSameLaneProj < 68 ? 0 : 10);
  }
  const nextX = v.x + Math.cos(v.angle) * v.speed * dt;
  const nextY = v.y + Math.sin(v.angle) * v.speed * dt;
  const col = resolveBuildingCollisions(nextX, nextY, 22, CITY_BUILDINGS, CITY_W, CITY_H);
  v.x = col.x;
  v.y = col.y;
  if (col.collided) {
    const curNode = ROAD_NODES[v.targetNodeIndex];
    v.angle = Math.atan2(curNode.y - v.y, curNode.x - v.x);
    v.speed = Math.min(v.speed, 45);
  }
}

/**
 * Ultra-lightweight background road simulation for vehicles outside the camera viewport.
 * Zero collision grid checks or O(N^2) loops — pure road-graph motion "under the hood".
 */
export function stepOffscreenRoadVehicle(
  v: VehicleEntity,
  dt: number,
  rng: () => number = Math.random,
  signalClockSec = 0,
  allVehicles: VehicleEntity[] = []
): void {
  if (v.exploded || v.driver === 'player' || v.driver === 'none') return;
  if (v.speed < 0) v.speed = 0;

  let targetNode = ROAD_NODES[v.targetNodeIndex] || ROAD_NODES[0];
  let prevNode = ROAD_NODES[v.prevNodeIndex] || targetNode;
  const lanePt =
    v.prevNodeIndex === v.targetNodeIndex
      ? { x: targetNode.x, y: targetNode.y }
      : getLaneTargetPoint(v.prevNodeIndex, v.targetNodeIndex);

  const dx = lanePt.x - v.x;
  const dy = lanePt.y - v.y;
  const distToNode = Math.hypot(dx, dy);

  const nodeReach = Math.max(38, LANE_OFFSET * 0.85);
  if (distToNode < nodeReach) {
    const candidates = targetNode.neighbors.filter((n) => n !== v.prevNodeIndex);
    const pool = candidates.length > 0 ? candidates : targetNode.neighbors;
    const inDx = targetNode.x - prevNode.x;
    const inDy = targetNode.y - prevNode.y;
    const straight = pool.find((nIdx) => {
      const cand = ROAD_NODES[nIdx];
      return Math.sign(cand.x - targetNode.x) === Math.sign(inDx) && Math.sign(cand.y - targetNode.y) === Math.sign(inDy);
    });
    const chosen = straight !== undefined && rng() < 0.62 ? straight : pool[Math.floor(rng() * pool.length)];
    v.prevNodeIndex = v.targetNodeIndex;
    v.targetNodeIndex = chosen;
    targetNode = ROAD_NODES[v.targetNodeIndex] || targetNode;
    prevNode = ROAD_NODES[v.prevNodeIndex] || prevNode;
  }

  const nextLanePt = getLaneTargetPoint(v.prevNodeIndex, v.targetNodeIndex);
  v.angle = Math.atan2(nextLanePt.y - v.y, nextLanePt.x - v.x);
  const fwdX = Math.cos(v.angle);
  const fwdY = Math.sin(v.angle);

  let targetSpeed = 118;
  let hardStop = false;
  let stoppedAtLight = false;
  const distNext = Math.hypot(nextLanePt.x - v.x, nextLanePt.y - v.y);
  const halfRoad = ROAD_WIDTH * 0.5;
  if (targetNode.neighbors.length >= 3 && distNext >= halfRoad + 14 && distNext <= halfRoad + 60) {
    const isHoriz = Math.abs(targetNode.x - prevNode.x) >= Math.abs(targetNode.y - prevNode.y);
    const sig = getIntersectionSignalPhase(signalClockSec, v.targetNodeIndex);
    if ((isHoriz && sig.ew !== 'green') || (!isHoriz && sig.ns !== 'green')) {
      targetSpeed = 0;
      stoppedAtLight = true;
    }
  }

  let blockedByStatic = false;
  const jamTimer = v.jamTimer ?? 0;
  if (allVehicles.length > 0) {
    for (let i = 0; i < allVehicles.length; i++) {
      const other = allVehicles[i];
      if (other.id === v.id || other.exploded) continue;
      const ox = other.x - v.x;
      const oy = other.y - v.y;
      if (Math.abs(ox) > 124 || Math.abs(oy) > 124) continue;
      const proj = ox * fwdX + oy * fwdY;
      if (proj > 4 && proj < 114) {
        const lateral = Math.abs(-ox * fwdY + oy * fwdX);
        const sameLane = Math.cos(other.angle - v.angle) > 0.55;
        const otherStatic = Math.abs(other.speed) < 14;
        if (lateral < 26 && (sameLane || (proj < 78 && (!otherStatic || v.id > other.id)))) {
          if (otherStatic) {
            blockedByStatic = true;
            if (jamTimer > (other.driver === 'none' ? 1.4 : 2.4)) continue;
          }
          if (proj < 90) {
            targetSpeed = 0;
          } else {
            targetSpeed = Math.min(targetSpeed, 42);
          }
          if (proj < 70) {
            hardStop = true;
            break;
          }
        }
      }
    }
  }

  if (blockedByStatic && !stoppedAtLight) {
    v.jamTimer = jamTimer + dt;
  } else if (!hardStop) {
    v.jamTimer = 0;
  }

  if (hardStop) {
    v.speed = 0;
    return;
  }

  const accelRate = targetSpeed < v.speed ? 16.5 : 4.5;
  v.speed = Math.max(0, v.speed + (targetSpeed - v.speed) * Math.min(1, dt * accelRate));
  v.x = Math.max(32, Math.min(CITY_W - 32, v.x + fwdX * v.speed * dt));
  v.y = Math.max(32, Math.min(CITY_H - 32, v.y + fwdY * v.speed * dt));
}

export function resolveVehicleToVehicleCollisions(
  vehicles: VehicleEntity[],
  buildings: CityBuilding[] = CITY_BUILDINGS
): { crashCount: number; maxImpact: number; impactX: number; impactY: number; playerHit: boolean } {
  let crashCount = 0;
  let maxImpact = 0;
  let impactX = 0;
  let impactY = 0;
  let playerHit = false;

  const halfSep = 14;
  const r = 16;
  const minDist = r * 2;
  const minDistSq = minDist * minDist;

  for (let i = 0; i < vehicles.length; i++) {
    const a = vehicles[i];
    if (a.exploded) continue;
    const acx = Math.cos(a.angle) * halfSep;
    const acy = Math.sin(a.angle) * halfSep;

    for (let j = i + 1; j < vehicles.length; j++) {
      const b = vehicles[j];
      if (b.exploded) continue;
      if (Math.abs(a.x - b.x) > 74 || Math.abs(a.y - b.y) > 74) continue;

      const bcx = Math.cos(b.angle) * halfSep;
      const bcy = Math.sin(b.angle) * halfSep;

      // Find deepest overlapping pair between front/rear capsules
      let deepest = 0;
      for (const sa of [-1, 1]) {
        const ax = a.x + acx * sa;
        const ay = a.y + acy * sa;
        for (const sb of [-1, 1]) {
          const bx = b.x + bcx * sb;
          const by = b.y + bcy * sb;
          const dx = ax - bx;
          const dy = ay - by;
          const dSq = dx * dx + dy * dy;
          if (dSq < minDistSq) {
            const overlap = minDist - Math.sqrt(dSq);
            if (overlap > deepest) {
              deepest = overlap;
            }
          }
        }
      }

      if (deepest <= 0) continue;

      const cdx = a.x - b.x;
      const cdy = a.y - b.y;
      const cd = Math.hypot(cdx, cdy);
      const pushNx = cd > 0.001 ? cdx / cd : Math.cos(a.angle + Math.PI);
      const pushNy = cd > 0.001 ? cdy / cd : Math.sin(a.angle + Math.PI);

      // Separate cleanly without shoving either car into walls
      const aShare = b.driver === 'none' ? 0.35 : a.driver === 'none' ? 0.65 : 0.5;
      const bShare = 1 - aShare;
      const sep = deepest + 0.5;
      const ca = resolveBuildingCollisions(a.x + pushNx * sep * aShare, a.y + pushNy * sep * aShare, 20, buildings, CITY_W, CITY_H);
      const cb = resolveBuildingCollisions(b.x - pushNx * sep * bShare, b.y - pushNy * sep * bShare, 20, buildings, CITY_W, CITY_H);
      a.x = ca.x;
      a.y = ca.y;
      b.x = cb.x;
      b.y = cb.y;

      const avx = Math.cos(a.angle) * a.speed;
      const avy = Math.sin(a.angle) * a.speed;
      const bvx = Math.cos(b.angle) * b.speed;
      const bvy = Math.sin(b.angle) * b.speed;
      const relClosing = (bvx - avx) * pushNx + (bvy - avy) * pushNy;

      if (relClosing > 18) {
        crashCount++;
        if (relClosing > maxImpact) {
          maxImpact = relClosing;
          impactX = (a.x + b.x) * 0.5;
          impactY = (a.y + b.y) * 0.5;
        }
        if (a.driver === 'player' || b.driver === 'player') {
          playerHit = true;
        }
        a.speed *= 0.48;
        b.speed *= 0.48;
        if (relClosing > 110) {
          const dmg = Math.round((relClosing - 95) * 0.08);
          if (dmg > 0) {
            a.hp = Math.max(0, a.hp - dmg);
            b.hp = Math.max(0, b.hp - dmg);
          }
        }
      } else {
        a.speed *= 0.85;
        b.speed *= 0.85;
      }
    }
  }

  return { crashCount, maxImpact, impactX, impactY, playerHit };
}

export function stepVehiclePhysics(
  v: VehicleEntity,
  throttle: number,
  steerInput: number,
  handbrake: boolean,
  dt: number,
  buildings: CityBuilding[] = CITY_BUILDINGS
): { collidedWall: boolean; impactSpeed: number } {
  if (v.exploded) {
    v.speed = 0;
    return { collidedWall: false, impactSpeed: 0 };
  }

  const accel =
    v.kind === 'moto'
      ? 340
      : v.kind === 'sports' || v.kind === 'convertible'
        ? 325
        : v.kind === 'muscle' || v.kind === 'lowrider'
          ? 300
          : v.kind === 'police' || v.kind === 'ambulance'
            ? 295
            : v.kind === 'hatch'
              ? 285
              : v.kind === 'pickup' || v.kind === 'suv' || v.kind === 'limo'
                ? 270
                : 250;
  const reverseAccel = 175;
  const drag = handbrake ? 4.4 : 1.75;

  if (throttle > 0) {
    v.speed += throttle * accel * dt;
  } else if (throttle < 0) {
    if (v.speed > 18) {
      v.speed -= accel * 1.55 * dt;
    } else {
      v.speed += throttle * reverseAccel * dt;
    }
  } else {
    const drop = Math.min(Math.abs(v.speed), drag * 120 * dt);
    v.speed -= Math.sign(v.speed) * drop;
  }

  if (handbrake) {
    const brakeDrop = Math.min(Math.abs(v.speed), 420 * dt);
    v.speed -= Math.sign(v.speed) * brakeDrop;
  }

  v.speed = Math.max(-v.maxSpeed * 0.44, Math.min(v.maxSpeed, v.speed));

  const speedFactor = Math.min(1, Math.abs(v.speed) / 85);
  const turnRate =
    (v.kind === 'moto'
      ? 3.25
      : v.kind === 'sports' || v.kind === 'convertible' || v.kind === 'hatch'
        ? 2.68
        : v.kind === 'van' || v.kind === 'swat' || v.kind === 'cargo' || v.kind === 'limo'
          ? 2.02
          : 2.38) *
    (handbrake ? 1.28 : 1);
  if (Math.abs(v.speed) > 8) {
    const dirSign = v.speed >= 0 ? 1 : -1;
    v.angle += steerInput * turnRate * speedFactor * dirSign * dt;
  }

  const nextX = v.x + Math.cos(v.angle) * v.speed * dt;
  const nextY = v.y + Math.sin(v.angle) * v.speed * dt;
  const res = resolveBuildingCollisions(nextX, nextY, 20, buildings, CITY_W, CITY_H);
  const impactSpeed = res.collided ? Math.abs(v.speed) : 0;
  v.x = res.x;
  v.y = res.y;
  if (res.collided) {
    v.speed *= -0.22;
    if (impactSpeed > 135) {
      v.hp = Math.max(0, v.hp - Math.round((impactSpeed - 120) * 0.08));
    }
  }
  return { collidedWall: res.collided, impactSpeed };
}

export function findSafeVehicleExit(
  v: VehicleEntity,
  buildings: CityBuilding[] = CITY_BUILDINGS
): { x: number; y: number } {
  const perp = v.angle - Math.PI / 2;
  const candidates = [
    { x: v.x + Math.cos(perp) * 42, y: v.y + Math.sin(perp) * 42 },
    { x: v.x - Math.cos(perp) * 42, y: v.y - Math.sin(perp) * 42 },
    { x: v.x - Math.cos(v.angle) * 44, y: v.y - Math.sin(v.angle) * 44 },
    { x: v.x + Math.cos(v.angle) * 44, y: v.y + Math.sin(v.angle) * 44 },
  ];
  for (const c of candidates) {
    const res = resolveBuildingCollisions(c.x, c.y, 16, buildings, CITY_W, CITY_H);
    if (!res.collided) return { x: res.x, y: res.y };
  }
  return resolveBuildingCollisions(v.x, v.y, 16, buildings, CITY_W, CITY_H);
}

export function applyDamageToPlayer(
  stats: PlayerStats,
  rawDamage: number
): { hpLost: number; armorLost: number; dead: boolean } {
  const dmg = Math.max(0, Math.round(rawDamage));
  if (dmg <= 0) return { hpLost: 0, armorLost: 0, dead: stats.health <= 0 };
  let armorLost = 0;
  let hpLost = 0;
  if (stats.armor > 0) {
    armorLost = Math.min(stats.armor, Math.ceil(dmg * 0.65));
    stats.armor -= armorLost;
    hpLost = dmg - armorLost;
  } else {
    hpLost = dmg;
  }
  stats.health = Math.max(0, stats.health - hpLost);
  return { hpLost, armorLost, dead: stats.health <= 0 };
}

export function getSidewalkCorner(blockIdx: number, cornerIdx: number, buildings: CityBuilding[] = CITY_BUILDINGS) {
  const b =
    buildings === CITY_BUILDINGS
      ? CITY_BLOCKS[((blockIdx % CITY_BLOCKS.length) + CITY_BLOCKS.length) % CITY_BLOCKS.length]
      : buildings[blockIdx % buildings.length];
  // Walk cleanly down inner sidewalk lane (pad=16) clear of walls (0) and outer-curb planters/lamps/crates
  const pad = 16;
  const c = ((cornerIdx % 4) + 4) % 4;
  if (c === 0) return { x: b.x - pad, y: b.y - pad };
  if (c === 1) return { x: b.x + b.w + pad, y: b.y - pad };
  if (c === 2) return { x: b.x + b.w + pad, y: b.y + b.h + pad };
  return { x: b.x - pad, y: b.y + b.h + pad };
}

export function resolvePropCircles(
  x: number,
  y: number,
  radius: number,
  props: ReadonlyArray<Pick<CityProp, 'x' | 'y' | 'radius' | 'broken'>>
): { x: number; y: number; collided: boolean } {
  let rx = x;
  let ry = y;
  let collided = false;
  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    if (p.broken) continue;
    if (Math.abs(rx - p.x) > 32 || Math.abs(ry - p.y) > 32) continue;
    const dx = rx - p.x;
    const dy = ry - p.y;
    const minD = radius + p.radius;
    const dSq = dx * dx + dy * dy;
    if (dSq < minD * minD) {
      collided = true;
      if (dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const push = minD - d;
        rx += (dx / d) * push;
        ry += (dy / d) * push;
      } else {
        rx += minD;
      }
    }
  }
  return { x: rx, y: ry, collided };
}

export function separatePedestrianPair(
  a: { x: number; y: number; radius: number },
  b: { x: number; y: number; radius: number },
  aShare = 0.5,
  minDist = a.radius + b.radius,
  buildings: CityBuilding[] = CITY_BUILDINGS
): boolean {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  if (Math.abs(dx) >= minDist || Math.abs(dy) >= minDist) return false;
  const dSq = dx * dx + dy * dy;
  if (dSq >= minDist * minDist) return false;

  const d = Math.sqrt(dSq);
  const nx = d > 0.001 ? dx / d : 1;
  const ny = d > 0.001 ? dy / d : 0;
  const push = minDist - d + 0.15;
  const bShare = 1 - aShare;

  if (aShare > 0) {
    const ca = resolveBuildingCollisions(a.x + nx * push * aShare, a.y + ny * push * aShare, a.radius, buildings, CITY_W, CITY_H);
    a.x = ca.x;
    a.y = ca.y;
  }
  if (bShare > 0) {
    const cb = resolveBuildingCollisions(b.x - nx * push * bShare, b.y - ny * push * bShare, b.radius, buildings, CITY_W, CITY_H);
    b.x = cb.x;
    b.y = cb.y;
  }
  return true;
}

export interface PoliceSearchState {
  active: boolean;
  lastKnownX: number;
  lastKnownY: number;
  spottedByPolice: boolean;
  timeSinceSpotted: number;
  suspectOnFoot: boolean;
  suspectVehicleId: number | null;
  suspectVehicleKind: VehicleKind | null;
  suspectPaintHex: string | null;
  vehicleDisguised: boolean;
  searchRadius: number;
}

export function createInitialPoliceSearchState(): PoliceSearchState {
  return {
    active: false,
    lastKnownX: 0,
    lastKnownY: 0,
    spottedByPolice: false,
    timeSinceSpotted: 0,
    suspectOnFoot: true,
    suspectVehicleId: null,
    suspectVehicleKind: null,
    suspectPaintHex: null,
    vehicleDisguised: false,
    searchRadius: 160,
  };
}

export function getEntityForwardAngle(
  facing: 1 | -1,
  moveDir?: MoveDir,
  vx = 0,
  vy = 0
): number {
  if (Math.hypot(vx, vy) > 4) {
    return Math.atan2(vy, vx);
  }
  if (moveDir === 'up') return -Math.PI / 2;
  if (moveDir === 'down') return Math.PI / 2;
  if (moveDir === 'left') return Math.PI;
  if (moveDir === 'right') return 0;
  return facing < 0 ? Math.PI : 0;
}

export function canPoliceSeeTarget(
  copX: number,
  copY: number,
  copAngle: number,
  targetX: number,
  targetY: number,
  sightRange = 390,
  halfFovRad = 1.08,
  buildings: CityBuilding[] = CITY_BUILDINGS
): boolean {
  const dx = targetX - copX;
  const dy = targetY - copY;
  const distSq = dx * dx + dy * dy;
  if (distSq > sightRange * sightRange) return false;
  if (distSq < 18 * 18) return hasLineOfSight(copX, copY, targetX, targetY, buildings);
  const angleToTarget = Math.atan2(dy, dx);
  const diff = Math.abs(normalizeAngleDiff(angleToTarget, copAngle));
  if (diff > halfFovRad) return false;
  return hasLineOfSight(copX, copY, targetX, targetY, buildings);
}

export function canPoliceHearEvent(
  copX: number,
  copY: number,
  eventX: number,
  eventY: number,
  baseRadius = 420,
  buildings: CityBuilding[] = CITY_BUILDINGS
): boolean {
  const dx = eventX - copX;
  const dy = eventY - copY;
  const distSq = dx * dx + dy * dy;
  if (distSq > baseRadius * baseRadius) return false;
  if (hasLineOfSight(copX, copY, eventX, eventY, buildings)) return true;
  const wallAttenuated = baseRadius * 0.52;
  return distSq <= wallAttenuated * wallAttenuated;
}

export function getDayHourFromClock(clockSec: number): number {
  const t = ((clockSec % DAY_NIGHT_CYCLE_SEC) + DAY_NIGHT_CYCLE_SEC) % DAY_NIGHT_CYCLE_SEC;
  return (9 + (t / DAY_NIGHT_CYCLE_SEC) * 24) % 24;
}

export function getBuildingEntrancePoint(
  buildingId: string,
  buildings: CityBuilding[] = CITY_BUILDINGS
): { x: number; y: number } | null {
  const b = buildings.find((item) => item.id === buildingId);
  if (!b) return null;
  const door =
    buildings === CITY_BUILDINGS
      ? CITY_DOORWAYS.find((d) => d.buildingId === buildingId)
      : extractBuildingObstacles(buildings).doorways.find((d) => d.buildingId === buildingId);
  let rx = b.x + b.w * 0.5;
  let ry = b.y + b.h + 14;
  if (door) {
    const stepOut = b.openInterior ? 18 : 14;
    if (door.side === 'south') {
      rx = door.cx;
      ry = door.y + door.h + stepOut;
    } else if (door.side === 'north') {
      rx = door.cx;
      ry = door.y - stepOut;
    } else if (door.side === 'east') {
      rx = door.x + door.w + stepOut;
      ry = door.cy;
    } else {
      rx = door.x - stepOut;
      ry = door.cy;
    }
  }
  const safe = resolveBuildingCollisions(rx, ry, 15, buildings, CITY_W, CITY_H);
  return { x: safe.x, y: safe.y };
}

const LUNCH_DESTINATIONS = ['shop-3b', 'shop-1a', 'shop-0e', 'shop-2c', 'shop-4c'] as const;
const LEISURE_PARKS = [
  { x: 820, y: 1060 },
  { x: 2020, y: 1400 },
  { x: 470, y: 1400 },
  { x: 1620, y: 420 },
] as const;

export function getDesiredCitizenRoutineTarget(
  ped: PedestrianEntity,
  dayHour: number,
  buildings: CityBuilding[] = CITY_BUILDINGS
): { mode: NonNullable<PedestrianEntity['routineMode']>; x: number; y: number; idleAtTarget: boolean } | null {
  if (ped.kind !== 'pedestrian' || ped.homeAnchor || (!ped.homeBuildingId && !ped.workplaceId)) {
    return null;
  }
  const h = ((dayHour % 24) + 24) % 24;
  const isNightWorker =
    ped.roleTag === 'patron' ||
    ped.workplaceId === 'club' ||
    ped.workplaceId === 'underground' ||
    ped.workplaceId === 'casino';

  let mode: NonNullable<PedestrianEntity['routineMode']> = 'working';
  let targetId = ped.workplaceId || ped.homeBuildingId!;
  let idleAtTarget = false;
  let overridePt: { x: number; y: number } | null = null;

  if (isNightWorker) {
    if (h >= 18 || h < 2.5) {
      mode = 'working';
      targetId = ped.workplaceId || 'club';
      idleAtTarget = h >= 19 || h < 2.5;
    } else if (h >= 2.5 && h < 13) {
      mode = h < 4 ? 'commute_home' : 'home';
      targetId = ped.homeBuildingId || 'house-0a';
      idleAtTarget = h >= 4;
    } else {
      mode = 'leisure';
      const park = LEISURE_PARKS[ped.id % LEISURE_PARKS.length];
      overridePt = { x: park.x + ((ped.id % 5) - 2) * 14, y: park.y + (((ped.id >> 2) % 3) - 1) * 14 };
      idleAtTarget = true;
    }
  } else {
    if (h >= 6 && h < 9) {
      mode = 'commute_work';
      targetId = ped.workplaceId || 'shop-0c';
      idleAtTarget = false;
    } else if ((h >= 9 && h < 12) || (h >= 13.5 && h < 17.5)) {
      mode = 'working';
      targetId = ped.workplaceId || 'shop-0c';
      idleAtTarget = true;
    } else if (h >= 12 && h < 13.5) {
      mode = 'lunch';
      targetId = LUNCH_DESTINATIONS[ped.id % LUNCH_DESTINATIONS.length];
      idleAtTarget = true;
    } else if (h >= 17.5 && h < 21) {
      if (ped.id % 2 === 0) {
        mode = 'leisure';
        const park = LEISURE_PARKS[ped.id % LEISURE_PARKS.length];
        overridePt = { x: park.x + ((ped.id % 5) - 2) * 14, y: park.y + (((ped.id >> 2) % 3) - 1) * 14 };
        idleAtTarget = true;
      } else {
        mode = 'commute_home';
        targetId = ped.homeBuildingId || 'house-0a';
        idleAtTarget = false;
      }
    } else {
      mode = 'home';
      targetId = ped.homeBuildingId || 'house-0a';
      idleAtTarget = true;
    }
  }

  const pt = overridePt || getBuildingEntrancePoint(targetId, buildings);
  if (!pt) return null;
  const safe = resolveBuildingCollisions(pt.x, pt.y, ped.radius, buildings, CITY_W, CITY_H);
  return { mode, x: safe.x, y: safe.y, idleAtTarget };
}

export interface PedStepContext {
  playerX: number;
  playerY: number;
  wantedLevel: number;
  missionNumber?: number;
  dayHour?: number;
  policeSearch?: PoliceSearchState;
  dangerAlert: boolean;
  activeShootersCount: number;
  maxConcurrentShooters: number;
  obstacles?: ObstacleCircle[];
  hostileTargets?: HostileTargetRef[];
  signalClockSec?: number;
  dt: number;
}

export interface PedStepResult {
  firedShot: boolean;
  aimAngle: number;
  targetPedId?: number;
}

export function buildCornerCrosswalkTransition(
  blockIdx: number,
  cornerIdx: number,
  preferAxis?: 'ew' | 'ns',
  buildings: CityBuilding[] = CITY_BUILDINGS
): PedestrianCrosswalkState | null {
  if (buildings.length < 12) return null;
  const cols = 4;
  const rows = 3;
  const row = Math.floor((blockIdx % 12) / cols);
  const col = (blockIdx % 12) % cols;
  const c = ((cornerIdx % 4) + 4) % 4;

  const options: PedestrianCrosswalkState[] = [];
  if (c === 0) {
    const nodeIdx = row * 5 + col;
    const vx = V_AVENUE_XS[col];
    const hy = H_AVENUE_YS[row];
    if (row > 0) {
      const destBlock = (row - 1) * cols + col;
      const destPt = getSidewalkCorner(destBlock, 3, buildings);
      options.push({
        nodeIdx,
        axis: 'ns',
        curbX: vx + ROAD_WIDTH - 14,
        curbY: hy + ROAD_WIDTH + 8,
        farX: vx + ROAD_WIDTH - 14,
        farY: hy - 8,
        destX: destPt.x,
        destY: destPt.y,
        destBlockIndex: destBlock,
        destCornerIndex: 3,
        phase: 'toCurb',
      });
    }
    if (col > 0) {
      const destBlock = row * cols + (col - 1);
      const destPt = getSidewalkCorner(destBlock, 1, buildings);
      options.push({
        nodeIdx,
        axis: 'ew',
        curbX: vx + ROAD_WIDTH + 8,
        curbY: hy + ROAD_WIDTH - 14,
        farX: vx - 8,
        farY: hy + ROAD_WIDTH - 14,
        destX: destPt.x,
        destY: destPt.y,
        destBlockIndex: destBlock,
        destCornerIndex: 1,
        phase: 'toCurb',
      });
    }
  } else if (c === 1) {
    const nodeIdx = row * 5 + (col + 1);
    const vx = V_AVENUE_XS[col + 1];
    const hy = H_AVENUE_YS[row];
    if (row > 0) {
      const destBlock = (row - 1) * cols + col;
      const destPt = getSidewalkCorner(destBlock, 2, buildings);
      options.push({
        nodeIdx,
        axis: 'ns',
        curbX: vx + 14,
        curbY: hy + ROAD_WIDTH + 8,
        farX: vx + 14,
        farY: hy - 8,
        destX: destPt.x,
        destY: destPt.y,
        destBlockIndex: destBlock,
        destCornerIndex: 2,
        phase: 'toCurb',
      });
    }
    if (col < cols - 1) {
      const destBlock = row * cols + (col + 1);
      const destPt = getSidewalkCorner(destBlock, 0, buildings);
      options.push({
        nodeIdx,
        axis: 'ew',
        curbX: vx - 8,
        curbY: hy + ROAD_WIDTH - 14,
        farX: vx + ROAD_WIDTH + 8,
        farY: hy + ROAD_WIDTH - 14,
        destX: destPt.x,
        destY: destPt.y,
        destBlockIndex: destBlock,
        destCornerIndex: 0,
        phase: 'toCurb',
      });
    }
  } else if (c === 2) {
    const nodeIdx = (row + 1) * 5 + (col + 1);
    const vx = V_AVENUE_XS[col + 1];
    const hy = H_AVENUE_YS[row + 1];
    if (row < rows - 1) {
      const destBlock = (row + 1) * cols + col;
      const destPt = getSidewalkCorner(destBlock, 1, buildings);
      options.push({
        nodeIdx,
        axis: 'ns',
        curbX: vx + 14,
        curbY: hy - 8,
        farX: vx + 14,
        farY: hy + ROAD_WIDTH + 8,
        destX: destPt.x,
        destY: destPt.y,
        destBlockIndex: destBlock,
        destCornerIndex: 1,
        phase: 'toCurb',
      });
    }
    if (col < cols - 1) {
      const destBlock = row * cols + (col + 1);
      const destPt = getSidewalkCorner(destBlock, 3, buildings);
      options.push({
        nodeIdx,
        axis: 'ew',
        curbX: vx - 8,
        curbY: hy + 14,
        farX: vx + ROAD_WIDTH + 8,
        farY: hy + 14,
        destX: destPt.x,
        destY: destPt.y,
        destBlockIndex: destBlock,
        destCornerIndex: 3,
        phase: 'toCurb',
      });
    }
  } else {
    const nodeIdx = (row + 1) * 5 + col;
    const vx = V_AVENUE_XS[col];
    const hy = H_AVENUE_YS[row + 1];
    if (row < rows - 1) {
      const destBlock = (row + 1) * cols + col;
      const destPt = getSidewalkCorner(destBlock, 0, buildings);
      options.push({
        nodeIdx,
        axis: 'ns',
        curbX: vx + ROAD_WIDTH - 14,
        curbY: hy - 8,
        farX: vx + ROAD_WIDTH - 14,
        farY: hy + ROAD_WIDTH + 8,
        destX: destPt.x,
        destY: destPt.y,
        destBlockIndex: destBlock,
        destCornerIndex: 0,
        phase: 'toCurb',
      });
    }
    if (col > 0) {
      const destBlock = row * cols + (col - 1);
      const destPt = getSidewalkCorner(destBlock, 2, buildings);
      options.push({
        nodeIdx,
        axis: 'ew',
        curbX: vx + ROAD_WIDTH + 8,
        curbY: hy + 14,
        farX: vx - 8,
        farY: hy + 14,
        destX: destPt.x,
        destY: destPt.y,
        destBlockIndex: destBlock,
        destCornerIndex: 2,
        phase: 'toCurb',
      });
    }
  }

  // Only create signal-gated crosswalk transitions where an actual paved road separates the blocks
  const roadOptions = options.filter((o) =>
    isPointOnRoad((o.curbX + o.farX) * 0.5, (o.curbY + o.farY) * 0.5, 4)
  );
  if (roadOptions.length === 0) return null;
  if (preferAxis) {
    const match = roadOptions.find((o) => o.axis === preferAxis);
    if (match) return match;
  }
  return roadOptions[0];
}

export function isPedestrianSafeToCross(cw: PedestrianCrosswalkState, signalClockSec: number): boolean {
  const sig = getIntersectionSignalPhase(signalClockSec, cw.nodeIdx);
  // Crossing North-South across horizontal avenue -> wait until E/W cars have RED light
  if (cw.axis === 'ns') return sig.ew === 'red';
  // Crossing East-West across vertical avenue -> wait until N/S cars have RED light
  return sig.ns === 'red';
}

function updateEntityMoveDir(ped: PedestrianEntity, dx: number, dy: number) {
  if (Math.abs(dy) > Math.abs(dx) * 1.15) {
    ped.moveDir = dy < 0 ? 'up' : 'down';
  } else if (Math.abs(dx) > 0.1 || Math.abs(dy) > 0.1) {
    ped.moveDir = dx < 0 ? 'left' : 'right';
    ped.facing = dx >= 0 ? 1 : -1;
  }
}

function steerAroundObstacles(
  x: number,
  y: number,
  vx: number,
  vy: number,
  pedRadius: number,
  buildings: CityBuilding[],
  obstacles: ObstacleCircle[]
): { vx: number; vy: number } {
  const speed = Math.hypot(vx, vy);
  if (speed < 2) return { vx, vy };
  const baseAngle = Math.atan2(vy, vx);
  const probeDist = 14 + pedRadius;
  const wallProbeR = Math.max(8, pedRadius - 3);

  const isBlockedAt = (ang: number, d: number) => {
    const px = x + Math.cos(ang) * d;
    const py = y + Math.sin(ang) * d;
    const wallCheck = resolveBuildingCollisions(px, py, wallProbeR, buildings, CITY_W, CITY_H);
    if (wallCheck.collided) return true;
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (Math.abs(px - o.x) > 34 || Math.abs(py - o.y) > 34) continue;
      const minD = pedRadius + o.radius + 1;
      const dx = px - o.x;
      const dy = py - o.y;
      if (dx * dx + dy * dy < minD * minD) return true;
    }
    return false;
  };

  if (!isBlockedAt(baseAngle, probeDist) && !isBlockedAt(baseAngle, 12)) {
    return { vx, vy };
  }

  const candidateOffsets = [0.42, -0.42, 0.85, -0.85, 1.35, -1.35, 1.95, -1.95];
  for (const off of candidateOffsets) {
    const testAng = baseAngle + off;
    if (!isBlockedAt(testAng, probeDist) && !isBlockedAt(testAng, 12)) {
      return { vx: Math.cos(testAng) * speed, vy: Math.sin(testAng) * speed };
    }
  }
  return { vx, vy };
}

/**
 * Lightweight background update for off-screen patrolling pedestrians (zero A* / collision queries).
 */
export function stepOffscreenPedestrian(
  ped: PedestrianEntity,
  dt: number,
  buildings: CityBuilding[] = CITY_BUILDINGS,
  dayHour?: number
): void {
  if (ped.hitFlash > 0) ped.hitFlash = Math.max(0, ped.hitFlash - dt);
  if (ped.investigateTimer && ped.investigateTimer > 0) {
    ped.investigateTimer = Math.max(0, ped.investigateTimer - dt);
  }
  if (ped.speechTimer > 0) {
    ped.speechTimer = Math.max(0, ped.speechTimer - dt);
    if (ped.speechTimer <= 0) ped.speechText = '';
  }
  if (ped.state === 'ko') {
    ped.koTimer -= dt;
    return;
  }
  if (ped.kind === 'vinnie' || ped.homeAnchor) return;

  ped.crosswalk = undefined;
  let targetPt = getSidewalkCorner(ped.patrolBlockIndex, ped.patrolCornerIndex, buildings);
  let routineIdle = false;
  if (dayHour !== undefined && ped.kind === 'pedestrian' && (ped.homeBuildingId || ped.workplaceId)) {
    const rTarget = getDesiredCitizenRoutineTarget(ped, dayHour, buildings);
    if (rTarget) {
      ped.routineMode = rTarget.mode;
      targetPt = { x: rTarget.x, y: rTarget.y };
      routineIdle = rTarget.idleAtTarget;
    }
  }

  const dx = targetPt.x - ped.x;
  const dy = targetPt.y - ped.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 22) {
    if (routineIdle) {
      ped.vx = 0;
      ped.vy = 0;
      return;
    }
    ped.patrolCornerIndex = (ped.patrolCornerIndex + ped.patrolDir + 4) % 4;
    return;
  }
  const spd = ped.kind === 'cop' ? ped.speed * 0.68 : ped.kind === 'gangster' ? ped.speed * 0.78 : ped.speed;
  const step = Math.min(dist, spd * dt);
  ped.vx = (dx / dist) * spd;
  ped.vy = (dy / dist) * spd;
  ped.x += (dx / dist) * step;
  ped.y += (dy / dist) * step;
  ped.walkDist += step;
  updateEntityMoveDir(ped, ped.vx, ped.vy);
}

export function stepPedestrianAI(
  ped: PedestrianEntity,
  ctx: PedStepContext,
  buildings: CityBuilding[] = CITY_BUILDINGS,
  rng: () => number = Math.random
): PedStepResult {
  if (ped.hitFlash > 0) ped.hitFlash = Math.max(0, ped.hitFlash - ctx.dt);
  if (ped.speechTimer > 0) {
    ped.speechTimer = Math.max(0, ped.speechTimer - ctx.dt);
    if (ped.speechTimer <= 0) ped.speechText = '';
  }

  if (ped.state === 'ko') {
    ped.koTimer -= ctx.dt;
    ped.vx *= 0.85;
    ped.vy *= 0.85;
    return { firedShot: false, aimAngle: 0 };
  }

  if (ped.shootCooldown > 0) {
    ped.shootCooldown = Math.max(0, ped.shootCooldown - ctx.dt);
  }

  if (ped.reloadTimer > 0) {
    ped.reloadTimer = Math.max(0, ped.reloadTimer - ctx.dt);
    if (ped.reloadTimer <= 0) {
      ped.magAmmo = ped.maxMag;
    }
  }

  const dx = ctx.playerX - ped.x;
  const dy = ctx.playerY - ped.y;
  const dist = Math.hypot(dx, dy) || 1;
  let aimAngle = Math.atan2(dy, dx);

  let firedShot = false;
  let targetPedId: number | undefined;

  if (ped.kind === 'vinnie') {
    ped.vx = 0;
    ped.vy = 0;
    ped.facing = dx >= 0 ? 1 : -1;
    return { firedShot: false, aimAngle };
  }

  const updateNavToward = (goalX: number, goalY: number, moveSpeed: number) => {
    const gdx = goalX - ped.x;
    const gdy = goalY - ped.y;
    const gDistSq = gdx * gdx + gdy * gdy;
    // Fast direct-sight path: skip expensive A* search whenever there is clear line of sight
    if (gDistSq < 460 * 460 && hasLineOfSight(ped.x, ped.y, goalX, goalY, buildings)) {
      const gLen = Math.sqrt(gDistSq) || 1;
      ped.navNextX = goalX;
      ped.navNextY = goalY;
      ped.navRepathTimer = 0.42;
      ped.vx = (gdx / gLen) * moveSpeed;
      ped.vy = (gdy / gLen) * moveSpeed;
      return;
    }
    ped.navRepathTimer -= ctx.dt;
    const nDx = ped.navNextX - ped.x;
    const nDy = ped.navNextY - ped.y;
    if (ped.navRepathTimer <= 0 || nDx * nDx + nDy * nDy < 18 * 18) {
      const wp = findNavNextWaypoint(ped.x, ped.y, goalX, goalY, buildings);
      ped.navNextX = wp.x;
      ped.navNextY = wp.y;
      ped.navRepathTimer = 0.52 + rng() * 0.24;
    }
    const ndx = ped.navNextX - ped.x;
    const ndy = ped.navNextY - ped.y;
    const nLen = Math.hypot(ndx, ndy) || 1;
    ped.vx = (ndx / nLen) * moveSpeed;
    ped.vy = (ndy / nLen) * moveSpeed;
  };

  if (ped.investigateTimer && ped.investigateTimer > 0) {
    ped.investigateTimer = Math.max(0, ped.investigateTimer - ctx.dt);
  }

  // Policy 1: Civilian Pedestrian (Daily Work/Home Routines, Smart crosswalks, & flee)
  if (ped.kind === 'pedestrian') {
    if (ctx.dangerAlert && dist < 340 && ped.state !== 'flee') {
      ped.state = 'flee';
      ped.crosswalk = undefined;
      ped.speechText = rng() > 0.5 ? 'SOCORRO!' : 'TIROTEIO!';
      ped.speechTimer = 1.5;
      ped.navRepathTimer = 0;
    }

    const routine =
      ctx.dayHour !== undefined && !ped.homeAnchor && !ped.crosswalk && ped.state === 'wander'
        ? getDesiredCitizenRoutineTarget(ped, ctx.dayHour, buildings)
        : null;

    if (ped.state === 'flee') {
      const awayX = Math.max(80, Math.min(CITY_W - 80, ped.x - (dx / dist) * 240));
      const awayY = Math.max(80, Math.min(CITY_H - 80, ped.y - (dy / dist) * 240));
      updateNavToward(awayX, awayY, ped.speed * 1.85);
      if (dist > 480) ped.state = 'wander';
    } else if (ped.homeAnchor) {
      const hd = Math.hypot(ped.x - ped.homeAnchor.x, ped.y - ped.homeAnchor.y);
      if (hd > ped.homeAnchor.radius + 14) {
        updateNavToward(ped.homeAnchor.x, ped.homeAnchor.y, ped.speed * 0.7);
      } else {
        const tDist = Math.hypot(ped.navNextX - ped.x, ped.navNextY - ped.y);
        if (tDist < 10) {
          ped.vx = 0;
          ped.vy = 0;
          ped.navRepathTimer -= ctx.dt;
          if (ped.navRepathTimer <= 0) {
            const ang = ped.id * 1.7 + rng() * Math.PI * 2;
            const rDist = ped.homeAnchor.radius * (0.32 + rng() * 0.45);
            const candX = ped.homeAnchor.x + Math.cos(ang) * rDist;
            const candY = ped.homeAnchor.y + Math.sin(ang) * rDist;
            const chk = resolveBuildingCollisions(candX, candY, ped.radius, buildings, CITY_W, CITY_H);
            ped.navNextX = chk.x;
            ped.navNextY = chk.y;
            ped.navRepathTimer = 1.6 + rng() * 1.8;
          }
        } else {
          ped.vx = ((ped.navNextX - ped.x) / tDist) * ped.speed * 0.45;
          ped.vy = ((ped.navNextY - ped.y) / tDist) * ped.speed * 0.45;
        }
      }
    } else if (ped.crosswalk) {
      const cw = ped.crosswalk;
      const sigClock = ctx.signalClockSec ?? 0;
      if (cw.phase === 'toCurb') {
        const dCurb = Math.hypot(cw.curbX - ped.x, cw.curbY - ped.y);
        if (dCurb < 14) {
          cw.phase = 'waitSignal';
          ped.vx = 0;
          ped.vy = 0;
          updateEntityMoveDir(ped, cw.farX - cw.curbX, cw.farY - cw.curbY);
        } else {
          ped.vx = ((cw.curbX - ped.x) / dCurb) * ped.speed;
          ped.vy = ((cw.curbY - ped.y) / dCurb) * ped.speed;
        }
      }
      if (cw.phase === 'waitSignal') {
        if (isPedestrianSafeToCross(cw, sigClock)) {
          cw.phase = 'crossing';
        } else {
          ped.vx = 0;
          ped.vy = 0;
          updateEntityMoveDir(ped, cw.farX - cw.curbX, cw.farY - cw.curbY);
        }
      }
      if (cw.phase === 'crossing') {
        const dFar = Math.hypot(cw.farX - ped.x, cw.farY - ped.y);
        if (dFar < 14) {
          ped.patrolBlockIndex = cw.destBlockIndex;
          ped.patrolCornerIndex = cw.destCornerIndex;
          ped.crosswalk = undefined;
          ped.navRepathTimer = 0;
        } else {
          const crossSpd = ped.speed * 1.12;
          ped.vx = ((cw.farX - ped.x) / dFar) * crossSpd;
          ped.vy = ((cw.farY - ped.y) / dFar) * crossSpd;
        }
      }
    } else if (routine) {
      ped.routineMode = routine.mode;
      const rDist = Math.hypot(routine.x - ped.x, routine.y - ped.y);
      if (rDist > 26) {
        updateNavToward(routine.x, routine.y, ped.speed);
      } else if (routine.idleAtTarget) {
        // Gentle local stroll right outside workplace / home / café
        const tDist = Math.hypot(ped.navNextX - ped.x, ped.navNextY - ped.y);
        if (tDist < 10) {
          ped.vx = 0;
          ped.vy = 0;
          ped.navRepathTimer -= ctx.dt;
          if (ped.navRepathTimer <= 0) {
            const ang = (ped.id * 1.3 + rng() * Math.PI * 2) % (Math.PI * 2);
            const chk = resolveBuildingCollisions(
              routine.x + Math.cos(ang) * 18,
              routine.y + Math.sin(ang) * 18,
              ped.radius,
              buildings,
              CITY_W,
              CITY_H
            );
            ped.navNextX = chk.x;
            ped.navNextY = chk.y;
            ped.navRepathTimer = 2.4 + rng() * 2.4;
          }
        } else {
          ped.vx = ((ped.navNextX - ped.x) / tDist) * ped.speed * 0.42;
          ped.vy = ((ped.navNextY - ped.y) / tDist) * ped.speed * 0.42;
        }
      } else {
        ped.vx = 0;
        ped.vy = 0;
      }
    } else {
      const corner = getSidewalkCorner(ped.patrolBlockIndex, ped.patrolCornerIndex, buildings);
      const cDist = Math.hypot(corner.x - ped.x, corner.y - ped.y);
      if (cDist < 22) {
        const roll = rng();
        if (roll < 0.44) {
          const prefAxis = roll < 0.22 ? 'ew' : 'ns';
          const cw = buildCornerCrosswalkTransition(ped.patrolBlockIndex, ped.patrolCornerIndex, prefAxis, buildings);
          if (cw) {
            ped.crosswalk = cw;
          } else {
            ped.patrolCornerIndex = (ped.patrolCornerIndex + ped.patrolDir + 4) % 4;
          }
        } else {
          ped.patrolCornerIndex = (ped.patrolCornerIndex + ped.patrolDir + 4) % 4;
        }
        ped.navRepathTimer = 0;
      } else {
        updateNavToward(corner.x, corner.y, ped.speed);
      }
    }
  }
  // Policy 2: Gangster & Boss (Calm during Mission 1 unless provoked; A* chase + LoS shooting + Realistic Reload)
  else if (ped.kind === 'gangster' || ped.kind === 'boss') {
    const hasLoS = dist < 440 && hasLineOfSight(ped.x, ped.y, ctx.playerX, ctx.playerY, buildings);
    const aggroRange = ped.kind === 'boss' ? 420 : 270;
    const calmOpening = ctx.missionNumber === 1;
    const aggro = ped.state === 'chase' || (!calmOpening && dist < aggroRange && hasLoS);

    if (aggro) {
      ped.state = 'chase';
      if (!hasLoS || dist > 235) {
        updateNavToward(ctx.playerX, ctx.playerY, ped.speed);
      } else {
        const nx = dx / dist;
        const ny = dy / dist;
        const px = -ny * ped.strafeSign;
        const py = nx * ped.strafeSign;
        if (dist < 140) {
          ped.vx = (-nx * 0.65 + px * 0.58) * ped.speed;
          ped.vy = (-ny * 0.65 + py * 0.58) * ped.speed;
        } else {
          ped.vx = px * ped.speed * 0.85;
          ped.vy = py * ped.speed * 0.85;
        }
      }

      if (!hasLoS || ped.reloadTimer > 0) {
        ped.windupTimer = 0;
      } else if (ped.windupTimer > 0) {
        ped.windupTimer -= ctx.dt;
        ped.vx *= 0.25;
        ped.vy *= 0.25;
        if (ped.windupTimer <= 0 && ped.magAmmo > 0) {
          firedShot = true;
          ped.magAmmo -= 1;
          if (ped.magAmmo <= 0) {
            ped.reloadTimer = ped.reloadDuration;
            ped.speechText = 'RECARREGANDO!';
            ped.speechTimer = 1.2;
          }
          ped.shootCooldown = ped.kind === 'boss' ? 0.68 + rng() * 0.28 : 1.35 + rng() * 0.55;
        }
      } else if (
        dist < 380 &&
        ped.magAmmo > 0 &&
        ped.shootCooldown <= 0 &&
        ctx.activeShootersCount < ctx.maxConcurrentShooters
      ) {
        ped.windupTimer = ped.kind === 'boss' ? 0.28 : 0.36;
        if (rng() > 0.68) {
          ped.speechText = ped.kind === 'boss' ? 'VICE PIXEL É MEU!' : 'LOBOS NA ÁREA!';
          ped.speechTimer = 1.15;
        }
      }
    } else {
      const corner = getSidewalkCorner(ped.patrolBlockIndex, ped.patrolCornerIndex, buildings);
      const cDist = Math.hypot(corner.x - ped.x, corner.y - ped.y);
      if (cDist < 22) {
        ped.patrolCornerIndex = (ped.patrolCornerIndex + ped.patrolDir + 4) % 4;
        ped.navRepathTimer = 0;
      } else {
        updateNavToward(corner.x, corner.y, ped.speed * 0.78);
      }
    }
  }
  // Policy 3: Police Officer (Vision cone, 360° hearing investigation, LKP search, & disguise respect)
  else if (ped.kind === 'cop') {
    const copAngle = getEntityForwardAngle(ped.facing, ped.moveDir, ped.vx, ped.vy);
    let guardTarget: HostileTargetRef | null = null;
    if (ctx.hostileTargets && ctx.hostileTargets.length > 0) {
      let bestScoreSq = Infinity;
      const maxSearch = ctx.wantedLevel === 0 ? 740 : 420;
      const maxSearchSq = maxSearch * maxSearch;
      const distLimitSq = (dist * 0.92) * (dist * 0.92);
      for (let i = 0; i < ctx.hostileTargets.length; i++) {
        const h = ctx.hostileTargets[i];
        if ((ctx.wantedLevel > 0 || ctx.missionNumber === 1) && !h.activeThreat) continue;
        const hdx = h.x - ped.x;
        const hdy = h.y - ped.y;
        if (Math.abs(hdx) > maxSearch || Math.abs(hdy) > maxSearch) continue;
        const hdSq = hdx * hdx + hdy * hdy;
        if (hdSq > maxSearchSq) continue;
        if (ctx.wantedLevel > 0 && hdSq > distLimitSq && hdSq > 220 * 220) continue;
        // Gangster firing emits audible noise; otherwise cop must see them inside FOV
        const canNotice =
          h.activeThreat
            ? canPoliceHearEvent(ped.x, ped.y, h.x, h.y, 440, buildings) ||
              canPoliceSeeTarget(ped.x, ped.y, copAngle, h.x, h.y, 400, 1.12, buildings)
            : canPoliceSeeTarget(ped.x, ped.y, copAngle, h.x, h.y, 320, 1.05, buildings);
        if (!canNotice) continue;
        const scoreSq = h.activeThreat ? hdSq * 0.2 : hdSq;
        if (scoreSq < bestScoreSq) {
          bestScoreSq = scoreSq;
          guardTarget = h;
        }
      }
    }

    const search = ctx.policeSearch;
    const activePursuit = ctx.wantedLevel > 0 || ped.state === 'chase';
    const engageGangster = guardTarget !== null && (ctx.wantedLevel === 0 || guardTarget.activeThreat);

    if (engageGangster && guardTarget) {
      const gdx = guardTarget.x - ped.x;
      const gdy = guardTarget.y - ped.y;
      const gDist = Math.hypot(gdx, gdy) || 1;
      aimAngle = Math.atan2(gdy, gdx);
      const hasLoS = gDist < 440 && hasLineOfSight(ped.x, ped.y, guardTarget.x, guardTarget.y, buildings);
      if (!hasLoS || gDist > 165) {
        updateNavToward(guardTarget.x, guardTarget.y, ped.speed * 1.12);
      } else {
        ped.vx = (-gdy / gDist) * ped.strafeSign * ped.speed * 0.55;
        ped.vy = (gdx / gDist) * ped.strafeSign * ped.speed * 0.55;
      }

      if (!hasLoS || ped.reloadTimer > 0) {
        ped.windupTimer = 0;
      } else if (ped.windupTimer > 0) {
        ped.windupTimer -= ctx.dt;
        ped.vx *= 0.25;
        ped.vy *= 0.25;
        if (ped.windupTimer <= 0 && ped.magAmmo > 0) {
          firedShot = true;
          targetPedId = guardTarget.id;
          ped.magAmmo -= 1;
          if (ped.magAmmo <= 0) {
            ped.reloadTimer = ped.reloadDuration;
            ped.speechText = 'RECARREGANDO!';
            ped.speechTimer = 1.2;
          }
          ped.shootCooldown = 0.88;
        }
      } else if (gDist < 400 && ped.magAmmo > 0 && ped.shootCooldown <= 0) {
        ped.windupTimer = 0.26;
        if (!ped.speechText && rng() > 0.55) {
          ped.speechText = 'SOLTE A ARMA!';
          ped.speechTimer = 1.2;
        }
      }
    } else if (activePursuit) {
      const canSeePlayerNow = search
        ? !search.vehicleDisguised && canPoliceSeeTarget(ped.x, ped.y, copAngle, ctx.playerX, ctx.playerY, 390, 1.1, buildings)
        : dist < 440 && hasLineOfSight(ped.x, ped.y, ctx.playerX, ctx.playerY, buildings);

      if (!search || canSeePlayerNow) {
        // Direct visual engagement on spotted suspect
        if (dist < 780) {
          ped.state = 'chase';
          const hasLoS = dist < 440 && hasLineOfSight(ped.x, ped.y, ctx.playerX, ctx.playerY, buildings);
          const pursuitBoost = 1 + Math.min(ctx.wantedLevel, 4) * 0.04;

          if (!hasLoS || dist > 145) {
            updateNavToward(ctx.playerX, ctx.playerY, ped.speed * pursuitBoost);
          } else {
            const nx = dx / dist;
            const ny = dy / dist;
            ped.vx = -ny * ped.strafeSign * ped.speed * 0.6;
            ped.vy = nx * ped.strafeSign * ped.speed * 0.6;
          }

          if (!hasLoS || ped.reloadTimer > 0) {
            ped.windupTimer = 0;
          } else if (ped.windupTimer > 0) {
            ped.windupTimer -= ctx.dt;
            ped.vx *= 0.25;
            ped.vy *= 0.25;
            if (ped.windupTimer <= 0 && ped.magAmmo > 0) {
              firedShot = true;
              ped.magAmmo -= 1;
              if (ped.magAmmo <= 0) {
                ped.reloadTimer = ped.reloadDuration;
                ped.speechText = 'RECARREGANDO!';
                ped.speechTimer = 1.2;
              }
              ped.shootCooldown = Math.max(0.72, 1.3 - ctx.wantedLevel * 0.1);
            }
          } else if (
            dist < 380 &&
            ped.magAmmo > 0 &&
            ped.shootCooldown <= 0 &&
            ctx.activeShootersCount < ctx.maxConcurrentShooters
          ) {
            ped.windupTimer = 0.32;
            if (rng() > 0.72) {
              ped.speechText = 'POLÍCIA! PARADO!';
              ped.speechTimer = 1.1;
            }
          }
        } else {
          ped.windupTimer = 0;
        }
      } else {
        // Suspect NOT seen: sweep toward Last Known Position (or fan out near LKP) — NO psychic tracking!
        ped.windupTimer = 0;
        const spreadAng = (ped.id % 8) * (Math.PI / 4);
        const spreadDist = search.timeSinceSpotted > 2.2 ? Math.min(180, 48 + search.timeSinceSpotted * 14) : 28;
        const lkpGoal = resolveBuildingCollisions(
          search.lastKnownX + Math.cos(spreadAng) * spreadDist,
          search.lastKnownY + Math.sin(spreadAng) * spreadDist,
          ped.radius,
          buildings,
          CITY_W,
          CITY_H
        );
        const dLkp = Math.hypot(lkpGoal.x - ped.x, lkpGoal.y - ped.y);
        if (dLkp < 760) {
          ped.state = 'chase';
          if (dLkp > 26) {
            updateNavToward(lkpGoal.x, lkpGoal.y, ped.speed * (1 + Math.min(ctx.wantedLevel, 4) * 0.03));
          } else {
            // Sweeping sector lookaround at LKP
            const corner = getSidewalkCorner(ped.patrolBlockIndex, ped.patrolCornerIndex, buildings);
            if (Math.hypot(corner.x - ped.x, corner.y - ped.y) < 22) {
              ped.patrolCornerIndex = (ped.patrolCornerIndex + ped.patrolDir + 4) % 4;
            }
            updateNavToward(corner.x, corner.y, ped.speed * 0.75);
          }
        } else {
          ped.state = 'wander';
          const corner = getSidewalkCorner(ped.patrolBlockIndex, ped.patrolCornerIndex, buildings);
          if (Math.hypot(corner.x - ped.x, corner.y - ped.y) < 22) {
            ped.patrolCornerIndex = (ped.patrolCornerIndex + ped.patrolDir + 4) % 4;
          } else {
            updateNavToward(corner.x, corner.y, ped.speed * 0.72);
          }
        }
      }
    } else if (ped.investigateTimer && ped.investigateTimer > 0 && ped.investigateX !== undefined && ped.investigateY !== undefined) {
      ped.state = 'wander';
      ped.windupTimer = 0;
      const dInv = Math.hypot(ped.investigateX - ped.x, ped.investigateY - ped.y);
      if (dInv > 36) {
        updateNavToward(ped.investigateX, ped.investigateY, ped.speed * 1.05);
      } else {
        ped.vx = 0;
        ped.vy = 0;
      }
    } else if (ped.homeAnchor) {
      ped.state = 'wander';
      ped.windupTimer = 0;
      const hd = Math.hypot(ped.x - ped.homeAnchor.x, ped.y - ped.homeAnchor.y);
      if (hd > ped.homeAnchor.radius + 14) {
        updateNavToward(ped.homeAnchor.x, ped.homeAnchor.y, ped.speed * 0.65);
      } else {
        const tDist = Math.hypot(ped.navNextX - ped.x, ped.navNextY - ped.y);
        if (tDist < 10) {
          ped.vx = 0;
          ped.vy = 0;
          ped.navRepathTimer -= ctx.dt;
          if (ped.navRepathTimer <= 0) {
            const ang = ped.id * 1.9 + rng() * Math.PI * 2;
            const rDist = ped.homeAnchor.radius * (0.3 + rng() * 0.45);
            const chk = resolveBuildingCollisions(
              ped.homeAnchor.x + Math.cos(ang) * rDist,
              ped.homeAnchor.y + Math.sin(ang) * rDist,
              ped.radius,
              buildings,
              CITY_W,
              CITY_H
            );
            ped.navNextX = chk.x;
            ped.navNextY = chk.y;
            ped.navRepathTimer = 1.8 + rng() * 1.8;
          }
        } else {
          ped.vx = ((ped.navNextX - ped.x) / tDist) * ped.speed * 0.4;
          ped.vy = ((ped.navNextY - ped.y) / tDist) * ped.speed * 0.4;
        }
      }
    } else {
      ped.state = 'wander';
      ped.windupTimer = 0;
      const corner = getSidewalkCorner(ped.patrolBlockIndex, ped.patrolCornerIndex, buildings);
      const cDist = Math.hypot(corner.x - ped.x, corner.y - ped.y);
      if (cDist < 22) {
        ped.patrolCornerIndex = (ped.patrolCornerIndex + ped.patrolDir + 4) % 4;
        ped.navRepathTimer = 0;
      } else {
        updateNavToward(corner.x, corner.y, ped.speed * 0.68);
      }
    }
  }

  const obstacles = ctx.obstacles || [];
  if (Math.hypot(ped.vx, ped.vy) > 4) {
    if (obstacles.length > 0 && ped.crosswalk?.phase !== 'crossing') {
      const steered = steerAroundObstacles(ped.x, ped.y, ped.vx, ped.vy, ped.radius, buildings, obstacles);
      ped.vx = steered.vx;
      ped.vy = steered.vy;
    }

    updateEntityMoveDir(ped, ped.vx, ped.vy);
    if (ped.windupTimer > 0) {
      updateEntityMoveDir(ped, Math.cos(aimAngle), Math.sin(aimAngle));
    }

    let nextX = ped.x + ped.vx * ctx.dt;
    let nextY = ped.y + ped.vy * ctx.dt;

    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (Math.abs(nextX - o.x) > 40 || Math.abs(nextY - o.y) > 40) continue;
      const odx = nextX - o.x;
      const ody = nextY - o.y;
      const minD = ped.radius + o.radius;
      const dSq = odx * odx + ody * ody;
      if (dSq < minD * minD && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const push = minD - d;
        nextX += (odx / d) * push;
        nextY += (ody / d) * push;
      }
    }

    const col = resolveBuildingCollisions(nextX, nextY, ped.radius, buildings, CITY_W, CITY_H);
    const moved = Math.hypot(col.x - ped.x, col.y - ped.y);
    ped.walkDist += moved;
    ped.x = col.x;
    ped.y = col.y;

    // Net displacement window catches both wall pins AND 2-frame ping-pong oscillations
    if (ped.progressX === undefined || ped.progressY === undefined) {
      ped.progressX = ped.x;
      ped.progressY = ped.y;
      ped.progressTimer = 0;
    }
    ped.progressTimer = (ped.progressTimer ?? 0) + ctx.dt;
    let windowStuck = false;
    if (ped.progressTimer >= 0.45) {
      const netMoved = Math.hypot(ped.x - ped.progressX, ped.y - ped.progressY);
      if (netMoved < 9) {
        windowStuck = true;
      }
      ped.progressX = ped.x;
      ped.progressY = ped.y;
      ped.progressTimer = 0;
    }

    const desiredStep = Math.hypot(ped.vx, ped.vy) * ctx.dt;
    if (col.collided || windowStuck || (moved < Math.min(0.3, desiredStep * 0.35) && ctx.dt > 0.005)) {
      ped.stuckTimer = (ped.stuckTimer ?? 0) + (windowStuck ? 0.32 : ctx.dt);
      ped.strafeSign = ped.strafeSign === 1 ? -1 : 1;
      if (ped.stuckTimer > 0.25) {
        // Lateral slide escape so an NPC never gets hung or oscillates on a corner/prop
        const perpX = -ped.vy;
        const perpY = ped.vx;
        const pLen = Math.hypot(perpX, perpY) || 1;
        const nudged = resolveBuildingCollisions(
          ped.x + (perpX / pLen) * ped.strafeSign * 16,
          ped.y + (perpY / pLen) * ped.strafeSign * 16,
          ped.radius,
          buildings,
          CITY_W,
          CITY_H
        );
        ped.x = nudged.x;
        ped.y = nudged.y;
        ped.progressX = ped.x;
        ped.progressY = ped.y;
        ped.progressTimer = 0;
        ped.stuckTimer = 0;
        if (!ped.homeAnchor && ped.state === 'wander') {
          ped.patrolCornerIndex = (ped.patrolCornerIndex + ped.patrolDir + 4) % 4;
        }
        ped.navRepathTimer = 0;
      } else if (ped.homeAnchor) {
        ped.navNextX = ped.x;
        ped.navNextY = ped.y;
        ped.vx = 0;
        ped.vy = 0;
        ped.navRepathTimer = 1.4 + rng() * 1.4;
      } else {
        ped.navRepathTimer = 0;
      }
    } else {
      ped.stuckTimer = 0;
    }
  } else {
    ped.vx = 0;
    ped.vy = 0;
    ped.stuckTimer = 0;
    ped.progressTimer = 0;
  }

  return { firedShot, aimAngle, targetPedId };
}

export interface MissionStepOutput {
  advanced: boolean;
  victory: boolean;
  rewardCash: number;
  raiseWantedTo: number;
  bannerText: string | null;
  storySpeech?: { speaker: string; role: StoryDialogueLine['role']; text: string };
  spawnBossNow?: boolean;
}

export function evaluateMissionProgress(
  mission: MissionState,
  stats: PlayerStats,
  playerX: number,
  playerY: number
): MissionStepOutput {
  if (mission.completed) {
    return { advanced: false, victory: true, rewardCash: 0, raiseWantedTo: 0, bannerText: null };
  }

  const clubPad = CITY_BUILDINGS.find((b) => b.id === 'club')?.pad ?? { x: 598, y: 1068, radius: 46 };
  const bankPad = CITY_BUILDINGS.find((b) => b.id === 'bank')?.pad ?? { x: 1220, y: 392, radius: 46 };
  const sprayPad = CITY_BUILDINGS.find((b) => b.id === 'paintspray')?.pad ?? { x: 484, y: 1691, radius: 56 };
  const casinoPad = CITY_BUILDINGS.find((b) => b.id === 'casino')?.pad ?? { x: 2020, y: 1056, radius: 52 };

  // Cap 1: Encontro com Vinnie dentro da entrada aberta do Clube Vice
  if (mission.currentMission === 1) {
    const d = Math.hypot(playerX - clubPad.x, playerY - clubPad.y);
    if (d <= 68) {
      stats.money += 400;
      stats.respect += 15;
      mission.currentMission = 2;
      mission.title = 'Cap. 2 · Acerto de Contas';
      mission.objectiveText = 'Elimine 3 capangas dos Lobos Roxos dentro ou fora do Clube Vice.';
      mission.targetX = clubPad.x;
      mission.targetY = clubPad.y;
      return {
        advanced: true,
        victory: false,
        rewardCash: 400,
        raiseWantedTo: 0,
        bannerText: 'PONTO DE ENCONTRO! +$400',
        storySpeech: {
          speaker: 'Vinnie "Mão-Leve"',
          role: 'vinnie',
          text: 'Eles estão aqui dentro do salão e na rua! Derruba 3 Lobos Roxos (recarrega com [R]) para abrir caminho ao Banco Central.',
        },
      };
    }
  }
  // Cap 2: Limpar 3 capangas/rivais
  else if (mission.currentMission === 2) {
    if (stats.kills >= 3) {
      stats.money += 800;
      stats.respect += 25;
      mission.currentMission = 3;
      mission.title = 'Cap. 3 · Golpe no Banco Central';
      mission.objectiveText = `Entre pela porta do Banco Central e pegue $2.000 no Cofre (${bankPad.x}, ${bankPad.y}).`;
      mission.targetX = bankPad.x;
      mission.targetY = bankPad.y;
      return {
        advanced: true,
        victory: false,
        rewardCash: 800,
        raiseWantedTo: 0,
        bannerText: 'QUADRILHA DERROTADA! +$800',
        storySpeech: {
          speaker: 'Rico Vega',
          role: 'rico',
          text: 'Território limpo! Agora vou entrar no Banco Central e abrir o cofre lá no fundo.',
        },
      };
    }
  }
  // Cap 3: Assalto ao Cofre DENTRO do Banco Central
  else if (mission.currentMission === 3) {
    const d = Math.hypot(playerX - bankPad.x, playerY - bankPad.y);
    if (d <= 62) {
      stats.money += 2000;
      stats.wantedLevel = Math.max(3, stats.wantedLevel);
      stats.wantedHeat = 24;
      stats.respect += 35;
      mission.currentMission = 4;
      mission.title = 'Cap. 4 · Pintura & Fuga';
      mission.objectiveText = `Dirija para dentro da garagem aberta do Pay'n'Spray (${sprayPad.x}, ${sprayPad.y}) para zerar ★!`;
      mission.targetX = sprayPad.x;
      mission.targetY = sprayPad.y;
      return {
        advanced: true,
        victory: false,
        rewardCash: 2000,
        raiseWantedTo: 3,
        bannerText: 'COFRE ARROMBADO! +$2.000',
        storySpeech: {
          speaker: 'Vinnie "Mão-Leve"',
          role: 'vinnie',
          text: 'Alarme disparado! 3 estrelas na cola — entra com o carro direto na garagem do Pay\'n\'Spray!',
        },
      };
    }
  }
  // Cap 4: Despistar a polícia dentro da garagem aberta do Pay'n'Spray
  else if (mission.currentMission === 4) {
    const d = Math.hypot(playerX - sprayPad.x, playerY - sprayPad.y);
    if (stats.wantedLevel === 0 && (d <= 90 || stats.elapsedSec > 10)) {
      stats.money += 1000;
      stats.respect += 30;
      mission.currentMission = 5;
      mission.title = 'Cap. 5 · O Chefão do Cassino';
      mission.objectiveText = 'Entre no Cassino da Orla e derrote Don Viktor!';
      mission.targetX = casinoPad.x;
      mission.targetY = casinoPad.y;
      mission.bossSpawned = true;
      return {
        advanced: true,
        victory: false,
        rewardCash: 1000,
        raiseWantedTo: 0,
        bannerText: 'POLÍCIA DESPISTADA! +$1.000',
        spawnBossNow: true,
        storySpeech: {
          speaker: 'Don Viktor (Rádio)',
          role: 'viktor',
          text: 'Acha que pode roubar meu banco e sair vivo, Vega? Estou te esperando dentro do Cassino da Orla!',
        },
      };
    }
  }
  // Cap 5: Derrotar Don Viktor dentro do Cassino
  else if (mission.currentMission === 5) {
    if (mission.bossDefeated) {
      stats.money += 3500;
      stats.respect += 60;
      mission.completed = true;
      return {
        advanced: true,
        victory: true,
        rewardCash: 3500,
        raiseWantedTo: 0,
        bannerText: 'DON VIKTOR DERROTADO! +$3.500',
        storySpeech: {
          speaker: 'Rico Vega',
          role: 'rico',
          text: 'Acabou, Viktor. A partir de hoje, Vice Pixel tem um novo dono.',
        },
      };
    }
  }

  return { advanced: false, victory: false, rewardCash: 0, raiseWantedTo: 0, bannerText: null };
}

export type StoreSpriteTheme =
  | 'bakery'
  | 'pizzeria'
  | 'cafe'
  | 'diner'
  | 'grocery'
  | 'pharmacy'
  | 'barber'
  | 'laundry'
  | 'florist'
  | 'boutique'
  | 'jewelry'
  | 'fishmarket'
  | 'autorepair'
  | 'convenience'
  | 'gelateria'
  | 'bookshop';

export function getStoreSpriteTheme(buildingId: string, buildingName: string): StoreSpriteTheme {
  switch (buildingId) {
    case 'shop-0c':
      return 'grocery';
    case 'shop-9e':
      return 'convenience';
    case 'shop-0e':
      return 'bakery';
    case 'shop-8g':
      return 'gelateria';
    case 'shop-1a':
    case 'shop-4c':
    case 'shop-6b':
      return 'cafe';
    case 'shop-1c':
    case 'shop-9f':
      return 'pharmacy';
    case 'shop-2a':
      return 'barber';
    case 'shop-2c':
      return 'pizzeria';
    case 'shop-3b':
    case 'shop-10c':
      return 'diner';
    case 'shop-5c':
      return 'florist';
    case 'shop-6d':
      return 'boutique';
    case 'shop-6e':
      return 'jewelry';
    case 'shop-7c':
      return 'autorepair';
    case 'shop-10g':
      return 'laundry';
    case 'shop-11c':
      return 'fishmarket';
    default: {
      const n = buildingName.toLowerCase();
      if (n.includes('padaria')) return 'bakery';
      if (n.includes('pizza')) return 'pizzeria';
      if (n.includes('café') || n.includes('cafe')) return 'cafe';
      if (n.includes('lanchonete')) return 'diner';
      if (n.includes('mercad')) return 'grocery';
      if (n.includes('farm')) return 'pharmacy';
      if (n.includes('barb')) return 'barber';
      if (n.includes('lavand')) return 'laundry';
      if (n.includes('flor')) return 'florist';
      if (n.includes('bout')) return 'boutique';
      if (n.includes('joalh')) return 'jewelry';
      if (n.includes('peix')) return 'fishmarket';
      if (n.includes('ofic')) return 'autorepair';
      return 'convenience';
    }
  }
}

export type LandmarkSpriteKey =
  | 'safehouse'
  | 'bank'
  | 'precinct'
  | 'reserve'
  | 'club'
  | 'underground'
  | 'casino'
  | 'ammunation'
  | 'carshop'
  | 'paintspray'
  | 'eastgarage'
  | 'southport';

export function getLandmarkExteriorKey(buildingId: string): LandmarkSpriteKey | null {
  switch (buildingId) {
    case 'safehouse':
    case 'bank':
    case 'precinct':
    case 'reserve':
    case 'club':
    case 'underground':
    case 'casino':
    case 'ammunation':
    case 'carshop':
    case 'paintspray':
    case 'eastgarage':
    case 'southport':
      return buildingId;
    default:
      return null;
  }
}

// =============================================================================
// Realistic Vehicle Durability & Sheet-Metal Ballistic Resistance
// =============================================================================
export function getVehicleMaxHp(kind: VehicleKind): number {
  switch (kind) {
    case 'swat':
      return 950;
    case 'cargo':
      return 850;
    case 'van':
      return 740;
    case 'suv':
    case 'ambulance':
      return 680;
    case 'police':
    case 'limo':
    case 'pickup':
      return 620;
    case 'muscle':
    case 'lowrider':
      return 540;
    case 'moto':
      return 240;
    default:
      return 460;
  }
}

export function computeBulletDamageToVehicle(
  rawDamage: number,
  kind: VehicleKind,
  isPlayerOccupied = false
): number {
  if (rawDamage <= 0) return 0;
  const armorScale =
    kind === 'swat' || kind === 'cargo'
      ? 0.28
      : kind === 'police' || kind === 'van' || kind === 'suv' || kind === 'ambulance'
        ? 0.36
        : kind === 'moto'
          ? 0.56
          : 0.42;
  const playerFactor = isPlayerOccupied ? 0.78 : 1;
  return Math.max(2, Math.round(rawDamage * armorScale * playerFactor));
}

// =============================================================================
// Delegacia-Only Police Respawn Queue (60s–120s realistic cooldown)
// =============================================================================
export const POLICE_RESPAWN_MIN_SEC = 60;
export const POLICE_RESPAWN_MAX_SEC = 120;

export interface PoliceRespawnTicket {
  id: number;
  kind: 'foot' | 'cruiser';
  roleTag: 'guard' | 'swat';
  archetypeIndex: number;
  remainingSec: number;
}

export function getPrecinctSpawnPoint(buildings: CityBuilding[] = CITY_BUILDINGS): { x: number; y: number } {
  const precinct = buildings.find((b) => b.id === 'precinct');
  if (!precinct) return { x: 2770, y: 604 };
  const door =
    buildings === CITY_BUILDINGS
      ? CITY_DOORWAYS.find((d) => d.buildingId === 'precinct')
      : extractBuildingObstacles(buildings).doorways.find((d) => d.buildingId === 'precinct');
  const rawX = door ? door.cx : precinct.x + precinct.w * 0.5;
  const rawY = door ? door.y + door.h + 22 : precinct.y + precinct.h + 22;
  const safe = resolveBuildingCollisions(rawX, rawY, 16, buildings, CITY_W, CITY_H);
  return { x: safe.x, y: safe.y };
}

export function getPrecinctRoadNodes(): Array<{ prevNodeIndex: number; targetNodeIndex: number }> {
  // Delegacia sits on Block 3 (cols 3..4, rows 0..1 -> ROAD_NODES 3, 4, 8, 9)
  const candidates: Array<[number, number]> = [
    [8, 9],
    [9, 8],
    [3, 4],
    [4, 3],
    [4, 9],
    [3, 8],
  ];
  return candidates
    .filter(([a, b]) => ROAD_NODES[a]?.neighbors.includes(b))
    .map(([prevNodeIndex, targetNodeIndex]) => ({ prevNodeIndex, targetNodeIndex }));
}

export function schedulePoliceRespawnCooldown(rng: () => number = Math.random): number {
  const u = Math.max(0, Math.min(1, rng()));
  return POLICE_RESPAWN_MIN_SEC + u * (POLICE_RESPAWN_MAX_SEC - POLICE_RESPAWN_MIN_SEC);
}

export function enqueuePoliceRespawn(
  queue: PoliceRespawnTicket[],
  ticket: Omit<PoliceRespawnTicket, 'remainingSec'>,
  rng: () => number = Math.random
): PoliceRespawnTicket {
  const entry: PoliceRespawnTicket = {
    ...ticket,
    remainingSec: schedulePoliceRespawnCooldown(rng),
  };
  queue.push(entry);
  return entry;
}

export function popReadyPoliceRespawns(queue: PoliceRespawnTicket[], dt: number): PoliceRespawnTicket[] {
  const ready: PoliceRespawnTicket[] = [];
  for (let i = queue.length - 1; i >= 0; i--) {
    queue[i].remainingSec -= dt;
    if (queue[i].remainingSec <= 0) {
      ready.push(queue[i]);
      queue.splice(i, 1);
    }
  }
  return ready;
}

