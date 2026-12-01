// Neon Surge — everything drawn on the canvas: the starfield, the HUD
// (score top-centre, lives top-left, wave top-right), the ship, orbs,
// mines, chasers, bolts, particles, and the title / pause / game-over
// overlays. One screen, one canvas, no DOM HUD.
import { CONFIG, SCREENS } from './config.js';
import { multiplier } from './world.js';

export const SCREEN_TITLE = SCREENS.TITLE;
export const SCREEN_PLAY = SCREENS.PLAY;
export const SCREEN_GAMEOVER = SCREENS.GAMEOVER;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glowCircle(ctx, x, y, radius, color, core) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, ship, time) {
  const blink = time < ship.invulnerableUntil && Math.floor(time * 10) % 2 === 0;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (blink) ctx.globalAlpha = 0.35;
  ctx.shadowColor = CONFIG.colors.ship;
  ctx.shadowBlur = 16;
  // Engine flame, flickering with thrust.
  const flame = 10 + ship.thrust * 12 + Math.sin(time * 40) * 3;
  ctx.fillStyle = '#ff9d3d';
  ctx.beginPath();
  ctx.moveTo(-CONFIG.shipRadius + 2, -5);
  ctx.lineTo(-CONFIG.shipRadius - flame, 0);
  ctx.lineTo(-CONFIG.shipRadius + 2, 5);
  ctx.closePath();
  ctx.fill();
  // Dart hull.
  ctx.fillStyle = CONFIG.colors.ship;
  ctx.beginPath();
  ctx.moveTo(CONFIG.shipRadius + 6, 0);
  ctx.lineTo(-CONFIG.shipRadius, -10);
  ctx.lineTo(-CONFIG.shipRadius + 5, 0);
  ctx.lineTo(-CONFIG.shipRadius, 10);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = CONFIG.colors.shipCore;
  ctx.beginPath();
  ctx.arc(2, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawOrb(ctx, orb) {
  const pulse = 1 + Math.sin(orb.pulse) * 0.15;
  const r = orb.radius * pulse;
  ctx.save();
  ctx.shadowColor = CONFIG.colors.orb;
  ctx.shadowBlur = 16;
  ctx.strokeStyle = CONFIG.colors.orbRing;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, r + 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = CONFIG.colors.orb;
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, r * 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#eafff1';
  ctx.beginPath();
  ctx.arc(orb.x - r * 0.18, orb.y - r * 0.18, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMine(ctx, mine) {
  ctx.save();
  ctx.translate(mine.x, mine.y);
  ctx.rotate(mine.angle);
  ctx.shadowColor = CONFIG.colors.mine;
  ctx.shadowBlur = 14;
  const spikes = 8;
  ctx.fillStyle = CONFIG.colors.mine;
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i += 1) {
    const ang = (i / (spikes * 2)) * Math.PI * 2;
    const rad = i % 2 === 0 ? mine.radius + 6 : mine.radius - 2;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = CONFIG.colors.mineCore;
  ctx.beginPath();
  ctx.arc(0, 0, mine.radius * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawChaser(ctx, chaser, ship) {
  const ang = Math.atan2(ship.y - chaser.y, ship.x - chaser.x);
  ctx.save();
  ctx.translate(chaser.x, chaser.y);
  ctx.shadowColor = CONFIG.colors.chaser;
  ctx.shadowBlur = 16;
  ctx.fillStyle = CONFIG.colors.chaser;
  ctx.beginPath();
  ctx.arc(0, 0, chaser.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Horns pointing at the ship.
  ctx.rotate(ang);
  ctx.fillStyle = CONFIG.colors.chaser;
  ctx.beginPath();
  ctx.moveTo(chaser.radius - 2, -7);
  ctx.lineTo(chaser.radius + 12, 0);
  ctx.lineTo(chaser.radius - 2, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = CONFIG.colors.chaserEye;
  ctx.beginPath();
  ctx.arc(4, -5, 3, 0, Math.PI * 2);
  ctx.arc(4, 5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a0033';
  ctx.beginPath();
  ctx.arc(5, -5, 1.4, 0, Math.PI * 2);
  ctx.arc(5, 5, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world) {
  const { colors } = CONFIG;
  ctx.save();
  ctx.textBaseline = 'middle';

  // Lives, top-left: little ships, one per life.
  ctx.fillStyle = colors.dim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 16, 22);
  for (let i = 0; i < CONFIG.playerLives; i += 1) {
    const x = 74 + i * 26;
    const y = 22;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 2);
    ctx.globalAlpha = i < world.lives ? 1 : 0.22;
    ctx.fillStyle = colors.ship;
    ctx.shadowColor = colors.ship;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-8, -7);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Score, top-centre, big.
  ctx.textAlign = 'center';
  ctx.fillStyle = colors.text;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.shadowColor = colors.ship;
  ctx.shadowBlur = 12;
  ctx.fillText(String(world.score).padStart(6, '0'), CONFIG.width / 2, 24);
  ctx.shadowBlur = 0;
  ctx.fillStyle = colors.dim;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('SCORE', CONFIG.width / 2, 50);

  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = colors.gold;
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText(`WAVE ${world.wave}`, CONFIG.width - 16, 22);
  ctx.fillStyle = colors.dim;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText(`ORBS ${world.orbsCollectedThisWave}/${CONFIG.orbWaveQuota}`, CONFIG.width - 16, 46);

  // Combo meter, under the score.
  if (world.combo >= 2) {
    const mult = multiplier(world);
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.gold;
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillText(`COMBO x${mult.toFixed(1)}  ·  ${world.combo} CHAIN`, CONFIG.width / 2, 72);
    const w = 120;
    const frac = Math.max(0, world.comboTimer / CONFIG.comboWindow);
    ctx.fillStyle = '#33254d';
    rr(ctx, CONFIG.width / 2 - w / 2, 82, w, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = colors.gold;
    rr(ctx, CONFIG.width / 2 - w / 2, 82, w * frac, 5, 2.5);
    ctx.fill();
  }
  ctx.restore();
}

function drawOverlayPanel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(7, 3, 18, 0.82)';
  ctx.strokeStyle = '#3d2b7a';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function centeredText(ctx, text, y, font, color, glow) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font;
  ctx.fillStyle = color;
  if (glow) {
    ctx.shadowColor = glow;
    ctx.shadowBlur = 18;
  }
  ctx.fillText(text, CONFIG.width / 2, y);
  ctx.restore();
}

export function render(ctx, world, screen, muted) {
  const { colors } = CONFIG;
  ctx.save();
  // Screen shake.
  if (world.shake > 0) {
    const mag = world.shake;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }

  // Background: deep space + neon grid + drifting stars.
  ctx.fillStyle = colors.background;
  ctx.fillRect(-20, -20, CONFIG.width + 40, CONFIG.height + 40);
  ctx.strokeStyle = colors.grid;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.5;
  for (let x = 0; x <= CONFIG.width; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, CONFIG.fieldTop);
    ctx.lineTo(x, CONFIG.height);
    ctx.stroke();
  }
  for (let y = CONFIG.fieldTop; y <= CONFIG.height; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CONFIG.width, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const star of world.stars) {
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(star.twinkle));
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#cfe4ff';
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;

  // Field border.
  ctx.strokeStyle = '#2a1d5e';
  ctx.lineWidth = 2;
  ctx.strokeRect(CONFIG.fieldLeft, CONFIG.fieldTop, CONFIG.fieldRight - CONFIG.fieldLeft, CONFIG.fieldBottom - CONFIG.fieldTop);

  // Entities.
  for (const orb of world.orbs) drawOrb(ctx, orb);
  for (const mine of world.mines) drawMine(ctx, mine);
  for (const chaser of world.chasers) drawChaser(ctx, chaser, world.ship);
  for (const bolt of world.bolts) {
    glowCircle(ctx, bolt.x, bolt.y, CONFIG.boltRadius, colors.bolt, '#fffbe0');
  }
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (!world.gameOver) drawShip(ctx, world.ship, world.time);

  // Floating score text.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '800 15px system-ui, sans-serif';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();

  // HUD is always visible while playing.
  drawHud(ctx, world);

  // Wave banner.
  if (world.waveBanner > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.waveBanner);
    centeredText(ctx, world.waveBannerText, CONFIG.height / 2 - 60, '800 44px system-ui, sans-serif', colors.gold, colors.gold);
    ctx.restore();
  }

  // Hit flash.
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 61, 110, ${world.flash * 0.5})`;
    ctx.fillRect(-20, -20, CONFIG.width + 40, CONFIG.height + 40);
  }

  // --- overlays --------------------------------------------------------
  if (screen === SCREEN_TITLE) {
    ctx.fillStyle = 'rgba(7, 3, 18, 0.55)';
    ctx.fillRect(-20, -20, CONFIG.width + 40, CONFIG.height + 40);
    drawOverlayPanel(ctx, CONFIG.width / 2 - 330, 118, 660, 340);
    centeredText(ctx, 'NEON SURGE', 168, '800 54px system-ui, sans-serif', '#5ef2ff', '#5ef2ff');
    centeredText(ctx, 'COLLECT THE ORBS · DODGE THE MINES · BLAST THE CHASERS', 212, '600 14px system-ui, sans-serif', colors.dim, null);
    centeredText(ctx, 'MOVE  —  mouse or WASD / arrows', 262, '600 17px system-ui, sans-serif', colors.text, null);
    centeredText(ctx, 'FIRE  —  click or SPACE', 292, '600 17px system-ui, sans-serif', colors.text, null);
    centeredText(ctx, 'Chain orbs fast to raise your combo multiplier.', 322, '600 15px system-ui, sans-serif', colors.dim, null);
    centeredText(ctx, 'Clear 8 orbs to raise the wave. 3 lives. Good luck.', 346, '600 15px system-ui, sans-serif', colors.dim, null);
    const pulse = 0.6 + 0.4 * Math.sin(world.time * 4);
    ctx.save();
    ctx.globalAlpha = pulse;
    centeredText(ctx, 'CLICK OR PRESS ENTER TO START', 410, '800 18px system-ui, sans-serif', colors.gold, colors.gold);
    ctx.restore();
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillStyle = colors.dim;
    ctx.fillText('M — mute · P — pause · R — restart', CONFIG.width / 2, 478);
    ctx.restore();
  }

  if (screen === SCREEN_GAMEOVER) {
    ctx.fillStyle = 'rgba(7, 3, 18, 0.6)';
    ctx.fillRect(-20, -20, CONFIG.width + 40, CONFIG.height + 40);
    drawOverlayPanel(ctx, CONFIG.width / 2 - 300, 140, 600, 300);
    centeredText(ctx, 'GAME OVER', 192, '800 48px system-ui, sans-serif', '#ff3d6e', '#ff3d6e');
    centeredText(ctx, 'FINAL SCORE', 248, '600 14px system-ui, sans-serif', colors.dim, null);
    centeredText(ctx, String(world.score), 292, '800 52px system-ui, sans-serif', colors.text, '#5ef2ff');
    centeredText(ctx, `WAVE ${world.wave}  ·  ${world.kills} HAZARDS BLASTED  ·  BEST COMBO x${(1 + Math.min(world.comboBest, 6) * CONFIG.comboStep).toFixed(1)}`, 340, '600 15px system-ui, sans-serif', colors.dim, null);
    if (world.best > 0) {
      centeredText(ctx, `SESSION BEST  ${world.best}`, 372, '600 14px system-ui, sans-serif', colors.gold, null);
    }
    const pulse = 0.6 + 0.4 * Math.sin(world.time * 4);
    ctx.save();
    ctx.globalAlpha = pulse;
    centeredText(ctx, 'PRESS R OR CLICK TO PLAY AGAIN', 420, '800 17px system-ui, sans-serif', colors.gold, colors.gold);
    ctx.restore();
  }

  if (screen === 'paused') {
    ctx.fillStyle = 'rgba(7, 3, 18, 0.6)';
    ctx.fillRect(-20, -20, CONFIG.width + 40, CONFIG.height + 40);
    centeredText(ctx, 'PAUSED', CONFIG.height / 2 - 10, '800 44px system-ui, sans-serif', colors.text, '#5ef2ff');
    centeredText(ctx, 'Press P to resume', CONFIG.height / 2 + 34, '600 16px system-ui, sans-serif', colors.dim, null);
  }

  // Mute indicator.
  if (muted) {
    ctx.save();
    ctx.textAlign = 'left';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillStyle = colors.dim;
    ctx.fillText('MUTED (M)', 16, CONFIG.height - 14);
    ctx.restore();
  }

  ctx.restore();
}
