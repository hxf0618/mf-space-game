// Starfall Survey — every tuning number and the star system itself.
// One star, six worlds, a derelict, an asteroid belt and one anomaly,
// laid out so the inner worlds are safe and cheap and the outer ones pay
// better: going further is always the decision the map rewards.

export const STEP = 1 / 60;
export const VIEW_W = 1280;
export const VIEW_H = 720;

// Mission: survey the system before the clock runs out.
export const MISSION_SECONDS = 600;
export const DATA_QUOTA = 120;
export const START_FUEL = 100;
export const START_HULL = 100;

// Ship handling.
export const SHIP_THRUST = 150; // units per second squared
export const SHIP_TURN = 3.4; // radians per second
export const SHIP_DRAG = 0.22; // mild drift: velocity decays slowly
export const SHIP_MAX_SPEED = 220;
export const FUEL_BURN = 0.9; // per second of thrust
export const BRAKE_BURN = 0.25;

// Scanning: hold near a world, slow, and the survey completes.
export const SCAN_RANGE = 110; // from a world's centre, beyond its radius
export const SCAN_SPEED_MAX = 90; // too fast and the scan stalls
export const SCAN_SECONDS = 5.0;
export const DOCK_RANGE = 70; // refuel at Beacon Home

// Hazards.
export const SUN_RADIUS = 130;
export const SUN_HEAT_RANGE = 260; // inside this the hull cooks
export const SUN_HEAT_DPS = 9;
export const ASTEROID_HIT_DAMAGE = 7;
export const STORM_DAMAGE = 4; // per second inside an ion storm

// The system: orbit radius, size, colour, what a survey finds there.
// data adds to the mission quota, credits pay the resource figure, and a
// find can change the next move (a fuel cache, a warning, a wreck).
export const WORLDS = [
  {
    id: 'aurel', name: 'Aurel', kind: 'rocky', orbit: 830, radius: 34,
    colour: '#c98f5a', dark: '#7a4e28', atmosphere: '#e8b07e',
    angle: 0.6, speed: 0.020,
    resource: 'Iron veins', credits: 90, data: 12,
    find: 'Iron veins under a dust sea — +90 CR.',
  },
  {
    id: 'verdant', name: 'Verdant Reach', kind: 'garden', orbit: 1330, radius: 46,
    colour: '#4fae5e', dark: '#1f5c33', atmosphere: '#8fe0a0',
    angle: 2.4, speed: 0.014,
    resource: 'Helium-3 vents', credits: 140, data: 16,
    find: 'Helium-3 vents in the high cloud — +140 CR.',
  },
  {
    id: 'cinder', name: 'Cinder', kind: 'volcanic', orbit: 1840, radius: 40,
    colour: '#d4552a', dark: '#6e1f0e', atmosphere: '#ff9a5c',
    angle: 4.4, speed: 0.011,
    resource: 'Obsidian glass', credits: 170, data: 18,
    find: 'Obsidian glass fields, still warm — +170 CR.',
  },
  {
    id: 'glacies', name: 'Glacies', kind: 'ice', orbit: 2400, radius: 42,
    colour: '#a8d8e8', dark: '#4a7a94', atmosphere: '#d8f2ff',
    angle: 1.2, speed: 0.009,
    resource: 'Subglacial ocean', credits: 200, data: 20,
    find: 'A subglacial ocean, liquid and deep — +200 CR.',
  },
  {
    id: 'threnody', name: 'Threnody', kind: 'gas giant', orbit: 3040, radius: 78,
    colour: '#d8b06a', dark: '#8a6a34', atmosphere: '#f2d89a',
    angle: 3.1, speed: 0.007, rings: true,
    resource: 'Storm diamonds', credits: 260, data: 24,
    find: 'Storm diamonds in the upper bands — +260 CR.',
  },
  {
    id: 'pale', name: 'The Pale', kind: 'frozen', orbit: 3760, radius: 36,
    colour: '#cfd6e8', dark: '#5e6a84', atmosphere: '#ffffff',
    angle: 5.3, speed: 0.005,
    resource: 'Ancient ice core', credits: 320, data: 26,
    find: 'An ancient ice core, older than the star — +320 CR.',
  },
];

export const SITES = [
  {
    id: 'derelict', name: 'Derelict K-7', kind: 'derelict', orbit: 1580, radius: 22,
    angle: 5.6, speed: 0.012,
    resource: 'Salvage manifest', credits: 240, data: 14,
    find: 'A salvage manifest and a dead crew log — +240 CR.',
  },
  {
    id: 'whisper', name: 'The Whisper', kind: 'anomaly', orbit: 3360, radius: 26,
    angle: 0.3, speed: 0.006,
    resource: 'Signal fragment', credits: 300, data: 18,
    find: 'It answers the scan with a signal fragment — +300 CR.',
  },
];

// Fuel caches are revealed by scanning: Aurel's survey marks one, and the
// derelict's manifest marks another. The autopilot and the player both use
// them to reach the far worlds.
export const FUEL_CACHES = [
  { id: 'cache-a', name: 'Fuel cache A', orbit: 1840, angle: 5.9, radius: 16, fuel: 45, revealedBy: 'aurel' },
  { id: 'cache-b', name: 'Fuel cache B', orbit: 3040, angle: 1.7, radius: 16, fuel: 45, revealedBy: 'derelict' },
];

export const ASTEROID_BELT = { inner: 2100, outer: 2300, count: 110 };
export const STORM = { x: -1850, y: 1550, radius: 320 }; // drifting ion storm

export const SHIP_NAME = 'SSV Kestrel';
export const SHIP_CALLSIGN = 'Survey vessel Kestrel';
