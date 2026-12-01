// Neon Surge — tuning constants. One place for every number that shapes
// how the game feels, so a balance pass touches this file only.
export const CONFIG = {
  width: 960,
  height: 600,
  // The playfield the ship may fly in (inside the HUD strip at the top).
  fieldTop: 64,
  fieldBottom: 592,
  fieldLeft: 8,
  fieldRight: 952,

  shipRadius: 13,
  shipAccel: 2600,
  shipMaxSpeed: 420,
  shipDrag: 0.86, // per-frame velocity retention at 60fps, scaled by dt
  shipTurn: 9, // mouse-follow steering strength

  boltSpeed: 640,
  boltRadius: 4,
  boltLife: 0.85,
  fireCooldown: 0.16,

  orbRadius: 11,
  orbScore: 100,
  orbWaveQuota: 8, // orbs to collect before the next wave starts

  mineRadius: 14,
  mineScore: 150,
  chaserRadius: 15,
  chaserScore: 250,
  chaserSpeed: 118,

  playerLives: 3,
  invulnerableSeconds: 2.2,
  comboWindow: 3.0, // seconds between pickups to keep the combo alive
  comboStep: 0.5, // multiplier grows by this per chained pickup, max 4x

  // Wave scaling: wave n spawns mines and chasers faster and driftier.
  mineSpawnInterval: (wave) => Math.max(0.55, 2.1 - wave * 0.16),
  chaserSpawnInterval: (wave) => Math.max(1.4, 5.2 - wave * 0.42),
  mineDrift: (wave) => 34 + wave * 7,
  chaserSpeedFor: (wave) => 104 + wave * 11,

  colors: {
    background: '#070312',
    grid: '#1b1140',
    ship: '#5ef2ff',
    shipCore: '#eafcff',
    bolt: '#ffe45e',
    orb: '#39ff88',
    orbRing: '#b6ffd6',
    mine: '#ff3d6e',
    mineCore: '#ffd7e2',
    chaser: '#c44dff',
    chaserEye: '#ffffff',
    text: '#eaf6ff',
    dim: '#8fa3c8',
    gold: '#ffd75e',
  },
};

export const SCREENS = {
  TITLE: 'title',
  PLAY: 'play',
  GAMEOVER: 'gameover',
};
