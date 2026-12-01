// Neon Surge — entry point. Owns the game loop, the screen state machine
// (title → play → game over, plus pause), the best score, and the
// ?shot= scenes used for screenshots. The simulation lives in world.js;
// drawing lives in render.js; this file only wires them together.
import { CONFIG, SCREENS } from './config.js';
import { SoundFX } from './audio.js';
import { Input } from './input.js';
import { render } from './render.js';
import { createWorld, step } from './world.js';
import { stageShot as stageShotFn } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '20261202') >>> 0;

const input = new Input(canvas);
const sfx = new SoundFX();

let world = createWorld(seed);
let screen = SCREENS.TITLE;
let paused = false;
let best = 0;
try {
  best = Number(window.localStorage.getItem('neon-surge-best') || '0') || 0;
} catch {
  best = 0;
}
world.best = best;

let lastScore = 0;
let lastLives = CONFIG.playerLives;
let lastWave = 1;
let shotReady = false;

function saveBest() {
  if (world.score > best) {
    best = world.score;
    world.best = best;
    try {
      window.localStorage.setItem('neon-surge-best', String(best));
    } catch {
      // Storage unavailable (private mode, file://): best stays in memory.
    }
  }
}

function startGame() {
  sfx.ensure();
  world = createWorld((Date.now() % 2147483647) >>> 0);
  world.best = best;
  screen = SCREENS.PLAY;
  lastScore = 0;
  lastLives = CONFIG.playerLives;
  lastWave = 1;
  sfx.startMusic();
}

function endGame() {
  screen = SCREENS.GAMEOVER;
  saveBest();
  sfx.stopMusic();
  sfx.gameOver();
}

function frame(now) {
  const dt = 1 / 60;

  // --- global keys ----------------------------------------------------
  if (input.wasPressed('m')) sfx.toggleMute();
  if (input.wasPressed('p') && screen === SCREENS.PLAY) paused = !paused;
  if (input.wasPressed('r') && (screen === SCREENS.PLAY || screen === SCREENS.GAMEOVER)) {
    startGame();
  }

  if (shotName) {
    // Screenshot mode: the scene is already staged; draw one frame.
    render(ctx, world, screen, sfx.muted);
    if (!shotReady) {
      shotReady = true;
      window.__shotReady = true;
    }
    input.endFrame();
    return;
  }

  if (screen === SCREENS.TITLE) {
    // The title floats over a live, idling arena.
    step(world, { steerX: 0, steerY: 0, firing: false, autopilot: true, mouseInside: false });
    if (input.wasPressed('enter') || input.clicked) startGame();
  } else if (screen === SCREENS.PLAY && !paused) {
    const steer = input.steerVector();
    step(world, {
      steerX: steer.x,
      steerY: steer.y,
      mouseX: input.mouse.x,
      mouseY: input.mouse.y,
      mouseInside: input.mouse.inside,
      firing: input.firing(),
      autopilot: false,
    });
    // Sound hooks: score / life / wave changes since last frame.
    if (world.score > lastScore) {
      if (world.wave > lastWave) sfx.waveClear();
      else if (world.lives < lastLives) sfx.hit();
      else sfx.pickup(world.combo);
    }
    if (world.lives < lastLives && world.score === lastScore) sfx.hit();
    if (world.gameOver) endGame();
    lastScore = world.score;
    lastLives = world.lives;
    lastWave = world.wave;
  } else if (screen === SCREENS.GAMEOVER) {
    step(world, { steerX: 0, steerY: 0, firing: false, autopilot: false, mouseInside: false });
    if (input.wasPressed('enter') || input.clicked) startGame();
  }

  render(ctx, world, paused && screen === SCREENS.PLAY ? 'paused' : screen, sfx.muted);
  if (!shotReady) {
    shotReady = true;
    window.__shotReady = true;
  }
  input.endFrame();
  window.requestAnimationFrame(frame);
}

// Screenshot mode: stage the scene once, then draw it every frame
// (the renderer's title/game-over pulse uses world.time, which stays
// frozen here — fine, the frame is deterministic).
if (shotName) {
  const staged = stageShotFn(shotName, world);
  screen = staged.screen;
  world.best = best;
  if (screen === SCREENS.GAMEOVER) saveBest();
}

window.requestAnimationFrame(frame);
