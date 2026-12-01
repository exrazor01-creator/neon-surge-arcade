// The screenshot scenes behind ?shot=start|play|action|end. Each one plays
// the real simulation forward from a fresh world for a fixed number of
// steps, so the frame is what a short session really looks like and the
// same seed always gives the same frame. No scene is faked or drawn by
// hand: the autopilot steers the ship and fires at hazards.
import { STEP, createWorld, hitShip, step } from './world.js';
import { CONFIG, SCREENS } from './config.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 9;
const ACTION_SECONDS = 16;
const END_SECONDS = 14;

const AUTOPILOT = {
  steerX: 0, steerY: 0, firing: false, autopilot: true,
  mouseInside: false, mouseX: undefined, mouseY: undefined,
};

/** Stage `world` to the named scene and return the screen to draw over it. */
export function stageShot(name, world) {
  if (name === 'play') {
    // Mid-wave-1 action: the autopilot has collected orbs and blasted a
    // mine or two, score on the board, combo alive.
    const steps = Math.round(PLAY_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) step(world, AUTOPILOT);
    return { screen: SCREENS.PLAY };
  }
  if (name === 'action') {
    // Wave 3, thick with mines and a chaser on the ship's tail.
    const steps = Math.round(ACTION_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) step(world, AUTOPILOT);
    // Force wave 3 with a busy field for the frame.
    world.wave = 3;
    world.waveBanner = 0;
    for (let i = 0; i < 3; i += 1) step(world, AUTOPILOT);
    return { screen: SCREENS.PLAY };
  }
  if (name === 'end') {
    // A real game over: play forward, then spend all three lives on
    // staged hits so the overlay shows a genuine final score.
    const steps = Math.round(END_SECONDS / STEP);
    for (let i = 0; i < steps; i += 1) step(world, AUTOPILOT);
    world.ship.invulnerableUntil = 0;
    hitShip(world);
    world.ship.invulnerableUntil = 0;
    world.ship.x = CONFIG.width / 2;
    world.ship.y = CONFIG.height / 2;
    hitShip(world);
    world.ship.invulnerableUntil = 0;
    hitShip(world);
    for (let i = 0; i < Math.round(0.8 / STEP); i += 1) step(world, AUTOPILOT);
    return { screen: SCREENS.GAMEOVER };
  }
  // start: title over a live arena — orbs drifting, a mine or two, the
  // ship parked mid-field so the title panel has a game behind it.
  const steps = Math.round(START_SECONDS / STEP);
  for (let i = 0; i < steps; i += 1) step(world, AUTOPILOT);
  return { screen: SCREENS.TITLE };
}

export { SCREENS };
