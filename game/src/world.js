// Neon Surge — the simulation. One world holds the ship, the orbs to
// collect, the mines and chasers to dodge or blast, the bolts, particles
// and floating score text. Pure logic: no canvas, no audio here, so a
// screenshot scene can run it forward headlessly and get a real frame.
import { CONFIG } from './config.js';
import { angleTo, makeRng, range } from './random.js';

export const STEP = 1 / 60;

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    rng,
    time: 0,
    score: 0,
    best: 0,
    lives: CONFIG.playerLives,
    wave: 1,
    orbsCollectedThisWave: 0,
    combo: 0,
    comboTimer: 0,
    comboBest: 0,
    shake: 0,
    flash: 0,
    gameOver: false,
    gameOverAt: 0,
    waveBanner: 0,
    waveBannerText: 'WAVE 1',
    mineTimer: 1.2,
    chaserTimer: 4.0,
    orbTimer: 0,
    fireTimer: 0,
    kills: 0,
    shotsFired: 0,
    ship: {
      x: CONFIG.width / 2,
      y: CONFIG.height / 2 + 60,
      vx: 0,
      vy: 0,
      radius: CONFIG.shipRadius,
      angle: -Math.PI / 2,
      invulnerableUntil: 0,
      thrust: 0,
    },
    orbs: [],
    mines: [],
    chasers: [],
    bolts: [],
    particles: [],
    floaters: [],
    stars: [],
  };
  for (let i = 0; i < 90; i += 1) {
    world.stars.push({
      x: rng() * CONFIG.width,
      y: rng() * CONFIG.height,
      size: range(rng, 0.6, 2.2),
      twinkle: range(rng, 0, Math.PI * 2),
      speed: range(rng, 4, 18),
    });
  }
  spawnOrb(world);
  spawnOrb(world);
  spawnOrb(world);
  return world;
}

export function multiplier(world) {
  return 1 + Math.min(world.combo, 6) * CONFIG.comboStep;
}

function spawnOrb(world) {
  const { rng } = world;
  world.orbs.push({
    x: range(rng, CONFIG.fieldLeft + 40, CONFIG.fieldRight - 40),
    y: range(rng, CONFIG.fieldTop + 40, CONFIG.fieldBottom - 40),
    vx: range(rng, -24, 24),
    vy: range(rng, -24, 24),
    radius: CONFIG.orbRadius,
    pulse: range(rng, 0, Math.PI * 2),
    born: world.time,
  });
}

function spawnMine(world) {
  const { rng } = world;
  const edge = Math.floor(rng() * 4);
  let x;
  let y;
  if (edge === 0) { x = range(rng, CONFIG.fieldLeft, CONFIG.fieldRight); y = CONFIG.fieldTop + 10; } else if (edge === 1) { x = range(rng, CONFIG.fieldLeft, CONFIG.fieldRight); y = CONFIG.fieldBottom - 10; } else if (edge === 2) { x = CONFIG.fieldLeft + 10; y = range(rng, CONFIG.fieldTop, CONFIG.fieldBottom); } else { x = CONFIG.fieldRight - 10; y = range(rng, CONFIG.fieldTop, CONFIG.fieldBottom); }
  const drift = CONFIG.mineDrift(world.wave);
  const ang = angleTo(x, y, world.ship.x, world.ship.y) + range(rng, -0.5, 0.5);
  world.mines.push({
    x, y,
    vx: Math.cos(ang) * range(rng, drift * 0.5, drift),
    vy: Math.sin(ang) * range(rng, drift * 0.5, drift),
    radius: CONFIG.mineRadius,
    spin: range(rng, -2.4, 2.4),
    angle: range(rng, 0, Math.PI * 2),
    pulse: range(rng, 0, Math.PI * 2),
  });
}

function spawnChaser(world) {
  const { rng } = world;
  const edge = Math.floor(rng() * 4);
  let x;
  let y;
  if (edge === 0) { x = range(rng, CONFIG.fieldLeft, CONFIG.fieldRight); y = CONFIG.fieldTop + 10; } else if (edge === 1) { x = range(rng, CONFIG.fieldLeft, CONFIG.fieldRight); y = CONFIG.fieldBottom - 10; } else if (edge === 2) { x = CONFIG.fieldLeft + 10; y = range(rng, CONFIG.fieldTop, CONFIG.fieldBottom); } else { x = CONFIG.fieldRight - 10; y = range(rng, CONFIG.fieldTop, CONFIG.fieldBottom); }
  world.chasers.push({
    x, y,
    vx: 0, vy: 0,
    radius: CONFIG.chaserRadius,
    pulse: range(rng, 0, Math.PI * 2),
  });
}

export function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const ang = world.rng() * Math.PI * 2;
    const sp = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp,
      life: range(world.rng, 0.35, 0.8),
      maxLife: 0.8,
      size: range(world.rng, 1.5, 4),
      color,
    });
  }
}

export function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color, life: 1.0 });
}

function addScore(world, base, x, y, label) {
  const gained = Math.round(base * multiplier(world));
  world.score += gained;
  addFloater(world, x, y, `+${gained}${label ? ` ${label}` : ''}`, '#eaf6ff');
  return gained;
}

export function fireBolt(world) {
  const ship = world.ship;
  const noseX = ship.x + Math.cos(ship.angle) * (CONFIG.shipRadius + 6);
  const noseY = ship.y + Math.sin(ship.angle) * (CONFIG.shipRadius + 6);
  world.bolts.push({
    x: noseX,
    y: noseY,
    vx: Math.cos(ship.angle) * CONFIG.boltSpeed,
    vy: Math.sin(ship.angle) * CONFIG.boltSpeed,
    radius: CONFIG.boltRadius,
    life: CONFIG.boltLife,
  });
  world.shotsFired += 1;
  return true;
}

export function collectOrb(world, orb) {
  world.combo += 1;
  world.comboTimer = CONFIG.comboWindow;
  if (world.combo > world.comboBest) world.comboBest = world.combo;
  const gained = addScore(world, CONFIG.orbScore, orb.x, orb.y, world.combo >= 3 ? `x${multiplier(world).toFixed(1)}` : '');
  world.orbsCollectedThisWave += 1;
  burst(world, orb.x, orb.y, CONFIG.colors.orb, 14, 160);
  if (world.orbsCollectedThisWave >= CONFIG.orbWaveQuota) {
    nextWave(world);
  } else {
    spawnOrb(world);
  }
  return gained;
}

function nextWave(world) {
  world.wave += 1;
  world.orbsCollectedThisWave = 0;
  world.waveBanner = 2.2;
  world.waveBannerText = `WAVE ${world.wave}`;
  addScore(world, 250 * world.wave, CONFIG.width / 2, CONFIG.height / 2 - 40, 'WAVE BONUS');
  for (let i = 0; i < 2; i += 1) spawnOrb(world);
}

export function destroyMine(world, mine, byBolt) {
  burst(world, mine.x, mine.y, CONFIG.colors.mine, 22, 240);
  world.kills += 1;
  if (byBolt) addScore(world, CONFIG.mineScore, mine.x, mine.y, '');
  world.mines.splice(world.mines.indexOf(mine), 1);
}

export function destroyChaser(world, chaser) {
  burst(world, chaser.x, chaser.y, CONFIG.colors.chaser, 26, 260);
  world.kills += 1;
  addScore(world, CONFIG.chaserScore, chaser.x, chaser.y, '');
  world.chasers.splice(world.chasers.indexOf(chaser), 1);
}

// The ship is hit: lose a life, or end the game. Returns 'hit' | 'dead'.
export function hitShip(world) {
  const ship = world.ship;
  if (world.time < ship.invulnerableUntil || world.gameOver) return 'safe';
  burst(world, ship.x, ship.y, CONFIG.colors.ship, 34, 300);
  burst(world, ship.x, ship.y, '#ffffff', 12, 180);
  world.shake = 14;
  world.flash = 0.35;
  world.lives -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  if (world.lives <= 0) {
    world.gameOver = true;
    world.gameOverAt = world.time;
    if (world.score > world.best) world.best = world.score;
    return 'dead';
  }
  ship.invulnerableUntil = world.time + CONFIG.invulnerableSeconds;
  ship.x = CONFIG.width / 2;
  ship.y = CONFIG.height / 2 + 60;
  ship.vx = 0;
  ship.vy = 0;
  return 'hit';
}

function collide(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.radius + b.radius;
  return dx * dx + dy * dy < r * r;
}

function clampShip(world) {
  const ship = world.ship;
  if (ship.x < CONFIG.fieldLeft + CONFIG.shipRadius) { ship.x = CONFIG.fieldLeft + CONFIG.shipRadius; ship.vx = Math.abs(ship.vx) * 0.4; }
  if (ship.x > CONFIG.fieldRight - CONFIG.shipRadius) { ship.x = CONFIG.fieldRight - CONFIG.shipRadius; ship.vx = -Math.abs(ship.vx) * 0.4; }
  if (ship.y < CONFIG.fieldTop + CONFIG.shipRadius) { ship.y = CONFIG.fieldTop + CONFIG.shipRadius; ship.vy = Math.abs(ship.vy) * 0.4; }
  if (ship.y > CONFIG.fieldBottom - CONFIG.shipRadius) { ship.y = CONFIG.fieldBottom - CONFIG.shipRadius; ship.vy = -Math.abs(ship.vy) * 0.4; }
}

// One fixed step of the simulation. `control` is { steerX, steerY, mouseX,
// mouseY, mouseInside, firing, autopilot } — main.js builds it from input.
export function step(world, control) {
  world.time += STEP;
  const ship = world.ship;
  const dt = STEP;

  // --- ship movement -------------------------------------------------
  const steer = control || { steerX: 0, steerY: 0, firing: false };
  if (!world.gameOver) {
    let targetAngle = ship.angle;
    if (control.autopilot) {
      // Screenshot scenes: steer toward the nearest orb, fire at hazards.
      const orb = nearestOrb(world);
      if (orb) targetAngle = angleTo(ship.x, ship.y, orb.x, orb.y);
    } else if (steer.mouseInside && (steer.mouseX !== undefined)) {
      const dx = steer.mouseX - ship.x;
      const dy = steer.mouseY - ship.y;
      if (Math.hypot(dx, dy) > 6) targetAngle = Math.atan2(dy, dx);
    }
    let diff = targetAngle - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    ship.angle += diff * Math.min(1, CONFIG.shipTurn * dt);

    const ax = steer.steerX * CONFIG.shipAccel;
    const ay = steer.steerY * CONFIG.shipAccel;
    ship.vx += ax * dt;
    ship.vy += ay * dt;
    if (control.autopilot) {
      // Autopilot thrusts toward the nearest orb.
      const orb = nearestOrb(world);
      if (orb) {
        const ang = angleTo(ship.x, ship.y, orb.x, orb.y);
        ship.vx += Math.cos(ang) * CONFIG.shipAccel * 0.7 * dt;
        ship.vy += Math.sin(ang) * CONFIG.shipAccel * 0.7 * dt;
      }
    } else if (steer.mouseInside && steer.mouseX !== undefined && (steer.steerX === 0 && steer.steerY === 0)) {
      // Mouse-only play: gentle pull toward the pointer, no thrust keys.
      const dx = steer.mouseX - ship.x;
      const dy = steer.mouseY - ship.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 24) {
        ship.vx += (dx / dist) * CONFIG.shipAccel * 0.55 * dt;
        ship.vy += (dy / dist) * CONFIG.shipAccel * 0.55 * dt;
      }
    }
    const drag = Math.pow(CONFIG.shipDrag, dt * 60);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > CONFIG.shipMaxSpeed) {
      ship.vx = (ship.vx / speed) * CONFIG.shipMaxSpeed;
      ship.vy = (ship.vy / speed) * CONFIG.shipMaxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    clampShip(world);
    ship.thrust = Math.min(1, speed / CONFIG.shipMaxSpeed);

    // --- firing -------------------------------------------------------
    world.fireTimer -= dt;
    const wantFire = control.autopilot ? nearestThreat(world) !== null : steer.firing;
    if (wantFire && world.fireTimer <= 0) {
      if (control.autopilot) {
        const threat = nearestThreat(world);
        if (threat) ship.angle = angleTo(ship.x, ship.y, threat.x, threat.y);
      }
      fireBolt(world);
      world.fireTimer = CONFIG.fireCooldown;
    }
  }

  // --- spawning -------------------------------------------------------
  if (!world.gameOver) {
    world.mineTimer -= dt;
    if (world.mineTimer <= 0) {
      spawnMine(world);
      world.mineTimer = CONFIG.mineSpawnInterval(world.wave) * range(world.rng, 0.75, 1.25);
    }
    world.chaserTimer -= dt;
    if (world.chaserTimer <= 0 && world.wave >= 2) {
      spawnChaser(world);
      world.chaserTimer = CONFIG.chaserSpawnInterval(world.wave) * range(world.rng, 0.8, 1.2);
    }
    world.orbTimer -= dt;
    if (world.orbTimer <= 0 && world.orbs.length < 3 + world.wave) {
      spawnOrb(world);
      world.orbTimer = range(world.rng, 2.5, 5);
    }
  }

  // --- orbs drift and get collected -----------------------------------
  for (let i = world.orbs.length - 1; i >= 0; i -= 1) {
    const orb = world.orbs[i];
    orb.pulse += dt * 3;
    orb.x += orb.vx * dt;
    orb.y += orb.vy * dt;
    if (orb.x < CONFIG.fieldLeft + orb.radius || orb.x > CONFIG.fieldRight - orb.radius) orb.vx *= -1;
    if (orb.y < CONFIG.fieldTop + orb.radius || orb.y > CONFIG.fieldBottom - orb.radius) orb.vy *= -1;
    if (!world.gameOver && collide(ship, orb)) {
      world.orbs.splice(i, 1);
      collectOrb(world, orb);
    }
  }

  // --- mines drift, spin, and threaten --------------------------------
  for (let i = world.mines.length - 1; i >= 0; i -= 1) {
    const mine = world.mines[i];
    mine.angle += mine.spin * dt;
    mine.pulse += dt * 4;
    mine.x += mine.vx * dt;
    mine.y += mine.vy * dt;
    if (mine.x < CONFIG.fieldLeft + mine.radius) { mine.x = CONFIG.fieldLeft + mine.radius; mine.vx = Math.abs(mine.vx); }
    if (mine.x > CONFIG.fieldRight - mine.radius) { mine.x = CONFIG.fieldRight - mine.radius; mine.vx = -Math.abs(mine.vx); }
    if (mine.y < CONFIG.fieldTop + mine.radius) { mine.y = CONFIG.fieldTop + mine.radius; mine.vy = Math.abs(mine.vy); }
    if (mine.y > CONFIG.fieldBottom - mine.radius) { mine.y = CONFIG.fieldBottom - mine.radius; mine.vy = -Math.abs(mine.vy); }
    if (!world.gameOver && world.time >= ship.invulnerableUntil && collide(ship, mine)) {
      destroyMine(world, mine, false);
      hitShip(world);
    }
  }

  // --- chasers home in on the ship ------------------------------------
  const chaserSpeed = CONFIG.chaserSpeedFor(world.wave);
  for (let i = world.chasers.length - 1; i >= 0; i -= 1) {
    const chaser = world.chasers[i];
    chaser.pulse += dt * 5;
    const ang = angleTo(chaser.x, chaser.y, ship.x, ship.y);
    chaser.vx += Math.cos(ang) * 320 * dt;
    chaser.vy += Math.sin(ang) * 320 * dt;
    const sp = Math.hypot(chaser.vx, chaser.vy);
    if (sp > chaserSpeed) {
      chaser.vx = (chaser.vx / sp) * chaserSpeed;
      chaser.vy = (chaser.vy / sp) * chaserSpeed;
    }
    chaser.x += chaser.vx * dt;
    chaser.y += chaser.vy * dt;
    if (!world.gameOver && world.time >= ship.invulnerableUntil && collide(ship, chaser)) {
      destroyChaser(world, chaser);
      hitShip(world);
    }
  }

  // --- bolts fly and pop hazards --------------------------------------
  for (let i = world.bolts.length - 1; i >= 0; i -= 1) {
    const bolt = world.bolts[i];
    bolt.life -= dt;
    bolt.x += bolt.vx * dt;
    bolt.y += bolt.vy * dt;
    let dead = bolt.life <= 0
      || bolt.x < CONFIG.fieldLeft || bolt.x > CONFIG.fieldRight
      || bolt.y < CONFIG.fieldTop || bolt.y > CONFIG.fieldBottom;
    if (!dead) {
      for (let j = world.mines.length - 1; j >= 0; j -= 1) {
        if (collide(bolt, world.mines[j])) {
          destroyMine(world, world.mines[j], true);
          dead = true;
          break;
        }
      }
    }
    if (!dead) {
      for (let j = world.chasers.length - 1; j >= 0; j -= 1) {
        if (collide(bolt, world.chasers[j])) {
          destroyChaser(world, world.chasers[j]);
          dead = true;
          break;
        }
      }
    }
    if (dead) world.bolts.splice(i, 1);
  }

  // --- combo decay -----------------------------------------------------
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }

  // --- particles, floaters, banners, shake -----------------------------
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.floaters.length - 1; i >= 0; i -= 1) {
    const f = world.floaters[i];
    f.life -= dt;
    f.y -= 34 * dt;
    if (f.life <= 0) world.floaters.splice(i, 1);
  }
  for (const star of world.stars) {
    star.twinkle += dt * 2;
    star.y += star.speed * dt;
    if (star.y > CONFIG.height) {
      star.y = 0;
      star.x = world.rng() * CONFIG.width;
    }
  }
  if (world.waveBanner > 0) world.waveBanner -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.6);
}

function nearestOrb(world) {
  let best = null;
  let bestDist = Infinity;
  for (const orb of world.orbs) {
    const d = Math.hypot(orb.x - world.ship.x, orb.y - world.ship.y);
    if (d < bestDist) { bestDist = d; best = orb; }
  }
  return best;
}

function nearestThreat(world) {
  let best = null;
  let bestDist = 260;
  for (const list of [world.mines, world.chasers]) {
    for (const e of list) {
      const d = Math.hypot(e.x - world.ship.x, e.y - world.ship.y);
      if (d < bestDist) { bestDist = d; best = e; }
    }
  }
  return best;
}
