// All canvas drawing: stage, fighters, HUD, particles, title and end screens.
// Pure drawing from match state; no game logic lives here.
import {
  ARENA_LEFT, ARENA_RIGHT, GROUND_Y, MAX_HEALTH, PHASE_FIGHT,
  PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END, PHASE_TITLE,
  STATE_BLOCK, STATE_HIT, STATE_IDLE, STATE_JUMP, STATE_KICK, STATE_KO,
  STATE_PUNCH, STATE_SPECIAL, STATE_WALK, STATE_WIN,
  VIEW_HEIGHT, VIEW_WIDTH,
} from './config.js';

const FONT_TITLE = '"Arial Black", "Impact", sans-serif';
const FONT_BODY = '"Arial", sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// ---------------- stage ----------------

function drawStage(ctx, match) {
  const frame = match.frame;
  // Sunset sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#160a2e');
  sky.addColorStop(0.45, '#5b2368');
  sky.addColorStop(0.75, '#c94b3a');
  sky.addColorStop(1, '#ff9a3d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_WIDTH, GROUND_Y + 2);

  // Sun with glow.
  const sunX = 640, sunY = 300;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 220);
  glow.addColorStop(0, 'rgba(255, 214, 90, 0.85)');
  glow.addColorStop(0.5, 'rgba(255, 150, 60, 0.35)');
  glow.addColorStop(1, 'rgba(255, 150, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 220, sunY - 220, 440, 440);
  circle(ctx, sunX, sunY, 78, '#ffd65a');
  circle(ctx, sunX, sunY, 62, '#ffe98a');

  // Distant mountains.
  ctx.fillStyle = '#3a1747';
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.lineTo(180, 380); ctx.lineTo(340, 500); ctx.lineTo(520, 360);
  ctx.lineTo(700, 510); ctx.lineTo(880, 390); ctx.lineTo(1060, 510);
  ctx.lineTo(1210, 420); ctx.lineTo(1280, 470); ctx.lineTo(1280, 600);
  ctx.lineTo(0, 600); ctx.closePath(); ctx.fill();

  // Rooftops / temple silhouette with lit windows.
  ctx.fillStyle = '#241031';
  const roofs = [[60, 500, 150, 60], [300, 520, 120, 40], [880, 515, 160, 45], [1090, 500, 130, 60]];
  for (const [x, y, w, h] of roofs) {
    ctx.fillRect(x, y, w, GROUND_Y - y);
    ctx.beginPath();
    ctx.moveTo(x - 8, y); ctx.lineTo(x + w / 2, y - h); ctx.lineTo(x + w + 8, y);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 210, 90, 0.85)';
  for (let i = 0; i < 10; i += 1) {
    const wx = 90 + i * 118;
    ctx.fillRect(wx, 540 + (i % 3) * 12, 7, 10);
  }

  // Crowd silhouettes behind the arena.
  ctx.fillStyle = 'rgba(20, 8, 32, 0.85)';
  for (let i = 0; i < 26; i += 1) {
    const cx = 30 + i * 48 + ((i * 37) % 20);
    const ch = 26 + ((i * 53) % 18);
    circle(ctx, cx, GROUND_Y - ch, 11, 'rgba(20, 8, 32, 0.85)');
    ctx.fillRect(cx - 12, GROUND_Y - ch + 8, 24, ch);
  }

  // Stone floor with perspective.
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_HEIGHT);
  floor.addColorStop(0, '#6b4a35');
  floor.addColorStop(0.25, '#54402f');
  floor.addColorStop(1, '#2c1f16');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, VIEW_HEIGHT - GROUND_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    const y = GROUND_Y + 14 + i * 13;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_WIDTH, y); ctx.stroke();
  }
  for (let i = -6; i <= 6; i += 1) {
    ctx.beginPath();
    ctx.moveTo(640 + i * 46, GROUND_Y);
    ctx.lineTo(640 + i * 150, VIEW_HEIGHT);
    ctx.stroke();
  }
  // Arena edge highlight.
  ctx.fillStyle = '#ffd65a';
  ctx.fillRect(0, GROUND_Y - 3, VIEW_WIDTH, 3);
  ctx.fillStyle = 'rgba(255, 214, 90, 0.25)';
  ctx.fillRect(0, GROUND_Y, VIEW_WIDTH, 8);

  // Torches on stone pillars.
  drawTorch(ctx, 110, GROUND_Y, frame);
  drawTorch(ctx, 1170, GROUND_Y, frame);

  // Banners.
  drawBanner(ctx, 250, '#e8491d', 'EMBER');
  drawBanner(ctx, 1030, '#1d6fe8', 'VOLT');
}

function drawTorch(ctx, x, baseY, frame) {
  ctx.fillStyle = '#3a2a1e';
  ctx.fillRect(x - 7, baseY - 96, 14, 96);
  ctx.fillStyle = '#54402f';
  ctx.fillRect(x - 12, baseY - 100, 24, 8);
  const flick = Math.sin(frame * 0.25 + x) * 4;
  ctx.fillStyle = '#ff7b1c';
  ctx.beginPath();
  ctx.moveTo(x - 13, baseY - 100);
  ctx.quadraticCurveTo(x - 18, baseY - 138 - flick, x, baseY - 152 - flick);
  ctx.quadraticCurveTo(x + 18, baseY - 138 - flick, x + 13, baseY - 100);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd65a';
  ctx.beginPath();
  ctx.moveTo(x - 7, baseY - 100);
  ctx.quadraticCurveTo(x - 9, baseY - 126 - flick, x, baseY - 136 - flick);
  ctx.quadraticCurveTo(x + 9, baseY - 126 - flick, x + 7, baseY - 100);
  ctx.closePath(); ctx.fill();
  const glow = ctx.createRadialGradient(x, baseY - 125, 4, x, baseY - 125, 60);
  glow.addColorStop(0, 'rgba(255, 170, 60, 0.35)');
  glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 60, baseY - 185, 120, 120);
}

function drawBanner(ctx, x, color, label) {
  ctx.fillStyle = '#241a12';
  ctx.fillRect(x - 4, 120, 8, 200);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - 34, 120); ctx.lineTo(x + 34, 120);
  ctx.lineTo(x + 34, 268); ctx.lineTo(x, 244); ctx.lineTo(x - 34, 268);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = `bold 15px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  ctx.fillText(label, x, 200);
}

// ---------------- fighters ----------------

function moveExtension(fighter) {
  if (!fighter.attacking || !fighter.attack) return 0;
  const { move } = fighter.attack;
  const f = fighter.stateFrame;
  if (f < move.startup) return (f / move.startup) * 0.55;
  if (f < move.startup + move.active) return 1;
  const rec = f - move.startup - move.active;
  return Math.max(0, 1 - rec / move.recovery);
}

export function drawFighter(ctx, f, frame) {
  const d = f.def;
  const s = f.state;
  const t = f.animFrame;
  const ext = moveExtension(f);

  // Shadow.
  const airH = Math.max(0, GROUND_Y - f.y);
  const shScale = Math.max(0.45, 1 - airH / 400);
  ctx.fillStyle = `rgba(0,0,0,${0.35 * shScale})`;
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND_Y + 8, 52 * shScale, 9 * shScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);

  let crouch = 0, lean = 0, bob = 0, legSwing = 0, armUp = 0;
  if (s === STATE_IDLE) bob = Math.sin(t * 0.07) * 2.5;
  if (s === STATE_WALK) { legSwing = Math.sin(t * 0.32) * 18; bob = Math.abs(Math.sin(t * 0.32)) * 2; }
  if (s === STATE_JUMP) { legSwing = 14; }
  if (s === STATE_BLOCK) { crouch = 36; lean = -0.08; }
  if (s === STATE_HIT) { lean = -0.32; }
  if (s === STATE_KO) { lean = -0.5; }
  if (s === STATE_WIN) { armUp = 1; }
  if (s === STATE_SPECIAL) { lean = 0.22; }
  if (s === STATE_KICK) { lean = -0.18; }
  if (s === STATE_PUNCH) { lean = 0.12; }

  if (s === STATE_KO) {
    ctx.rotate(-1.42);
    ctx.translate(0, -6);
  }

  const hipY = -96 + crouch * 0.45 - bob;
  const shoulderY = -152 + crouch * 0.55 - bob;
  const shoulderX = lean * 34;
  const headY = -176 + crouch * 0.6 - bob;
  const headX = shoulderX + lean * 22 + 4;

  // Special glow.
  if (s === STATE_SPECIAL && ext > 0) {
    const g = ctx.createRadialGradient(20, -130, 4, 20, -130, 90);
    g.addColorStop(0, d.accent + 'cc');
    g.addColorStop(1, d.accent + '00');
    ctx.fillStyle = g;
    ctx.fillRect(-70, -220, 200, 220);
  }

  // Back leg.
  if (s === STATE_KICK) {
    limb(ctx, -6, hipY, -26, -8, 15, d.pants);
    circle(ctx, -28, -8, 9, d.boot);
  } else if (s === STATE_JUMP) {
    limb(ctx, -6, hipY, -30, -46, 15, d.pants);
    circle(ctx, -32, -44, 9, d.boot);
  } else {
    limb(ctx, -6, hipY, -12 - legSwing * 0.5, -4, 15, d.pants);
    circle(ctx, -12 - legSwing * 0.5, -4, 9, d.boot);
  }

  // Back arm (guard, behind torso).
  if (s === STATE_PUNCH || s === STATE_SPECIAL) {
    limb(ctx, shoulderX - 4, shoulderY + 6, shoulderX - 22, shoulderY + 34, 12, d.body);
    circle(ctx, shoulderX - 23, shoulderY + 36, 9, d.glove);
  } else if (s === STATE_BLOCK) {
    limb(ctx, shoulderX - 4, shoulderY + 6, shoulderX + 16, shoulderY + 30, 12, d.body);
    circle(ctx, shoulderX + 17, shoulderY + 32, 9, d.glove);
  } else {
    limb(ctx, shoulderX - 4, shoulderY + 6, shoulderX - 8, shoulderY + 42, 12, d.body);
    circle(ctx, shoulderX - 8, shoulderY + 44, 9, d.glove);
  }

  // Torso (gi top) with belt.
  ctx.fillStyle = d.body;
  ctx.beginPath();
  ctx.moveTo(-20, hipY + 4);
  ctx.quadraticCurveTo(-26, shoulderY + 18, shoulderX - 18, shoulderY + 2);
  ctx.lineTo(shoulderX + 18, shoulderY + 2);
  ctx.quadraticCurveTo(24, shoulderY + 18, 20, hipY + 4);
  ctx.closePath(); ctx.fill();
  // Gi trim.
  ctx.strokeStyle = d.light;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 4, shoulderY + 4);
  ctx.lineTo(-2, hipY - 6);
  ctx.stroke();
  // Belt.
  ctx.fillStyle = d.dark;
  ctx.fillRect(-21, hipY - 2, 42, 10);
  ctx.fillStyle = d.accent;
  ctx.fillRect(-5, hipY, 10, 7);
  // Chest emblem.
  if (d.id === 'ember') {
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(shoulderX + 2, shoulderY + 22);
    ctx.quadraticCurveTo(shoulderX - 8, shoulderY + 40, shoulderX + 2, shoulderY + 48);
    ctx.quadraticCurveTo(shoulderX + 12, shoulderY + 40, shoulderX + 2, shoulderY + 22);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = d.accent;
    ctx.beginPath();
    ctx.moveTo(shoulderX + 8, shoulderY + 20);
    ctx.lineTo(shoulderX - 4, shoulderY + 38); ctx.lineTo(shoulderX + 4, shoulderY + 38);
    ctx.lineTo(shoulderX - 6, shoulderY + 52); ctx.lineTo(shoulderX + 10, shoulderY + 32);
    ctx.lineTo(shoulderX + 2, shoulderY + 32);
    ctx.closePath(); ctx.fill();
  }

  // Front leg.
  if (s === STATE_KICK) {
    const kx = 96 * ext;
    limb(ctx, 6, hipY, kx * 0.6, -58, 16, d.pants);
    limb(ctx, kx * 0.6, -58, kx, -34, 14, d.pants);
    circle(ctx, kx + 6, -32, 10, d.boot);
  } else if (s === STATE_JUMP) {
    limb(ctx, 6, hipY, 26, -44, 15, d.pants);
    circle(ctx, 28, -42, 9, d.boot);
  } else {
    limb(ctx, 6, hipY, 14 + legSwing * 0.5, -4, 15, d.pants);
    circle(ctx, 14 + legSwing * 0.5, -4, 9, d.boot);
  }

  // Head.
  circle(ctx, headX, headY, 21, d.skin);
  // Hair.
  ctx.fillStyle = d.hair;
  if (d.id === 'ember') {
    ctx.beginPath();
    ctx.moveTo(headX - 20, headY - 8);
    ctx.lineTo(headX - 24, headY - 34); ctx.lineTo(headX - 10, headY - 22);
    ctx.lineTo(headX - 4, headY - 40); ctx.lineTo(headX + 6, headY - 24);
    ctx.lineTo(headX + 16, headY - 36); ctx.lineTo(headX + 20, headY - 14);
    ctx.lineTo(headX + 18, headY + 2); ctx.lineTo(headX + 8, headY - 12);
    ctx.lineTo(headX - 8, headY - 14);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(headX - 20, headY - 6);
    ctx.lineTo(headX - 30, headY - 26); ctx.lineTo(headX - 12, headY - 20);
    ctx.lineTo(headX - 18, headY - 38); ctx.lineTo(headX + 2, headY - 24);
    ctx.lineTo(headX + 14, headY - 34); ctx.lineTo(headX + 20, headY - 16);
    ctx.lineTo(headX + 10, headY - 14);
    ctx.closePath(); ctx.fill();
  }
  // Headband.
  ctx.fillStyle = d.accent;
  ctx.fillRect(headX - 21, headY - 14, 42, 5);
  // Eye.
  if (s === STATE_KO) {
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(headX + 6, headY - 6); ctx.lineTo(headX + 14, headY + 2);
    ctx.moveTo(headX + 14, headY - 6); ctx.lineTo(headX + 6, headY + 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.ellipse(headX + 10, headY - 2, 5, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath(); ctx.arc(headX + 12, headY - 2, 2.6, 0, Math.PI * 2); ctx.fill();
    // Angry brow.
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(headX + 4, headY - 10); ctx.lineTo(headX + 15, headY - 7); ctx.stroke();
  }

  // Front arm.
  if (s === STATE_PUNCH || s === STATE_SPECIAL) {
    const fx = shoulderX + 26 + 58 * ext;
    const fy = shoulderY + 8 - (s === STATE_SPECIAL ? 6 : 0);
    limb(ctx, shoulderX + 4, shoulderY + 8, fx, fy, 13, d.body);
    circle(ctx, fx + 4, fy, 12, d.glove);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(fx + 8, fy - 4, 3, 0, Math.PI * 2); ctx.fill();
  } else if (s === STATE_WIN) {
    const fx = shoulderX + 10;
    const fy = shoulderY - 52;
    limb(ctx, shoulderX + 4, shoulderY + 8, fx, fy, 13, d.body);
    circle(ctx, fx, fy - 4, 12, d.glove);
  } else if (s === STATE_BLOCK) {
    limb(ctx, shoulderX + 4, shoulderY + 8, shoulderX + 30, shoulderY + 18, 13, d.body);
    circle(ctx, shoulderX + 32, shoulderY + 18, 11, d.glove);
  } else {
    // Guard: fist up near chin.
    limb(ctx, shoulderX + 4, shoulderY + 8, shoulderX + 20, shoulderY + 26, 13, d.body);
    circle(ctx, shoulderX + 21, shoulderY + 28, 10, d.glove);
  }

  ctx.restore();
}

// ---------------- particles / floaters ----------------

function drawParticles(ctx, match) {
  for (const p of match.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = p.size * 0.7;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
      ctx.stroke();
      ctx.globalAlpha = alpha * 0.9;
      circle(ctx, p.x, p.y, p.size * 0.55, '#ffffff');
    } else {
      ctx.globalAlpha = alpha * 0.5;
      circle(ctx, p.x, p.y, p.size, p.color);
    }
  }
  ctx.globalAlpha = 1;
  for (const f of match.floaters) {
    const alpha = Math.max(0, f.life / f.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = f.color;
    ctx.font = `bold 30px ${FONT_TITLE}`;
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.7)';
    ctx.lineWidth = 5;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

// ---------------- HUD ----------------

let ghostHp = [MAX_HEALTH, MAX_HEALTH];

function healthBar(ctx, x, y, w, h, frac, ghostFrac, flip, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  rr(ctx, x - 3, y - 3, w + 6, h + 6, 6); ctx.fill();
  // Ghost (recent damage).
  const gw = w * ghostFrac;
  ctx.fillStyle = '#ff5a4d';
  if (flip) { rr(ctx, x + w - gw, y, gw, h, 4); ctx.fill(); }
  else { rr(ctx, x, y, gw, h, 4); ctx.fill(); }
  // Current health.
  const fw = w * frac;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#ffe94d');
  grad.addColorStop(1, color);
  ctx.fillStyle = grad;
  if (flip) { rr(ctx, x + w - fw, y, fw, h, 4); ctx.fill(); }
  else { rr(ctx, x, y, fw, h, 4); ctx.fill(); }
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 4); ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, match) {
  const [a, b] = match.fighters;
  // Health bars.
  for (let i = 0; i < 2; i += 1) {
    const f = match.fighters[i];
    ghostHp[i] += (f.health - ghostHp[i]) * 0.04;
    if (Math.abs(ghostHp[i] - f.health) < 0.5) ghostHp[i] = f.health;
  }
  healthBar(ctx, 40, 26, 500, 26, a.health / MAX_HEALTH, ghostHp[0] / MAX_HEALTH, false, '#37d67a');
  healthBar(ctx, 740, 26, 500, 26, b.health / MAX_HEALTH, ghostHp[1] / MAX_HEALTH, true, '#37d67a');

  // Names + titles.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff';
  ctx.font = `bold 26px ${FONT_TITLE}`;
  ctx.fillText(a.def.name, 44, 92);
  ctx.textAlign = 'right';
  ctx.fillText(b.def.name, 1236, 92);
  ctx.font = `13px ${FONT_BODY}`;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'left';
  ctx.fillText(a.def.title, 44, 110);
  ctx.textAlign = 'right';
  ctx.fillText(b.def.title, 1236, 110);

  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    const cx = i === 0 ? 60 : 1220;
    const dir = i === 0 ? 1 : -1;
    for (let r = 0; r < 2; r += 1) {
      const px = cx + dir * r * 26;
      circle(ctx, px, 128, 9, match.fighters[i].roundsWon > r ? '#ffd65a' : 'rgba(255,255,255,0.25)');
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(px, 128, 9, 0, Math.PI * 2); ctx.stroke();
    }
  }

  // Timer.
  circle(ctx, 640, 46, 36, 'rgba(0,0,0,0.65)');
  ctx.strokeStyle = '#ffd65a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(640, 46, 36, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = `bold 34px ${FONT_TITLE}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(match.timerSeconds), 640, 58);

  // Meter bars.
  drawMeter(ctx, 40, 58, 300, a, false);
  drawMeter(ctx, 940, 58, 300, b, true);

  // Controls footer during a fight.
  if (match.phase === PHASE_FIGHT || match.phase === PHASE_INTRO) {
    ctx.font = `13px ${FONT_BODY}`;
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.textAlign = 'left';
    ctx.fillText('P1  A/D move · W jump · S block · F punch · G kick · H special', 40, 706);
    ctx.textAlign = 'right';
    ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', 1240, 706);
  }
}

function drawMeter(ctx, x, y, w, f, alignRight) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x, y, w, 10, 5); ctx.fill();
  const frac = f.meter / 100;
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, f.def.light);
  grad.addColorStop(1, f.def.accent);
  ctx.fillStyle = grad;
  if (frac > 0.01) { rr(ctx, x, y, w * frac, 10, 5); ctx.fill(); }
  if (f.meter >= 50) {
    ctx.fillStyle = '#fff';
    ctx.font = `bold 11px ${FONT_BODY}`;
    if (alignRight) {
      ctx.textAlign = 'right';
      ctx.fillText('SPECIAL READY', x - 10, y + 9);
    } else {
      ctx.textAlign = 'left';
      ctx.fillText('SPECIAL READY', x + w + 10, y + 9);
    }
  }
}

// ---------------- announcements & screens ----------------

function bigText(ctx, text, y, size, color, outline = 'rgba(0,0,0,0.85)') {
  ctx.font = `${size}px ${FONT_TITLE}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 10;
  ctx.strokeStyle = outline;
  ctx.strokeText(text, 640, y);
  ctx.fillStyle = color;
  ctx.fillText(text, 640, y);
}

function drawAnnounce(ctx, match) {
  if (!match.announce) return;
  if (match.phase === PHASE_MATCH_END) return; // the end screen draws its own banner
  const age = match.announceFrame;
  if (match.phase === PHASE_FIGHT && age > 70) return;
  if (match.phase === PHASE_ROUND_END && age > 110) return;
  const pop = age < 8 ? 0.6 + (age / 8) * 0.4 : 1;
  const size = Math.round(92 * pop);
  const color = match.announce === 'K.O.!' ? '#ff3b2d' : '#ffd65a';
  const alpha = match.phase === PHASE_ROUND_END && age > 80 ? Math.max(0, 1 - (age - 80) / 30) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  bigText(ctx, match.announce, 300, size, color);
  ctx.restore();
}

function drawTitle(ctx, match) {
  ctx.fillStyle = 'rgba(10, 4, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // Logo.
  ctx.save();
  ctx.translate(640, 190);
  ctx.rotate(-0.03);
  ctx.font = `96px ${FONT_TITLE}`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#1a0b2e';
  ctx.strokeText('SPARK CLASH', 0, 0);
  const grad = ctx.createLinearGradient(-260, 0, 260, 0);
  grad.addColorStop(0, '#ff5a1f');
  grad.addColorStop(0.5, '#ffd65a');
  grad.addColorStop(1, '#2f7bff');
  ctx.fillStyle = grad;
  ctx.fillText('SPARK CLASH', 0, 0);
  ctx.restore();
  ctx.fillStyle = '#fff';
  ctx.font = `bold 24px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  ctx.fillText('EMBER  vs  VOLT  —  a two-player fighting game', 640, 240);
  ctx.font = `16px ${FONT_BODY}`;
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('Best of 3 rounds · 60 seconds · one keyboard, two fighters', 640, 272);

  // Fighter cards.
  for (let i = 0; i < 2; i += 1) {
    const f = match.fighters[i];
    const cx = i === 0 ? 430 : 850;
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    rr(ctx, cx - 150, 310, 300, 190, 14); ctx.fill();
    ctx.strokeStyle = f.def.accent;
    ctx.lineWidth = 3;
    rr(ctx, cx - 150, 310, 300, 190, 14); ctx.stroke();
    ctx.fillStyle = f.def.accent;
    ctx.font = `bold 30px ${FONT_TITLE}`;
    ctx.textAlign = 'center';
    ctx.fillText(f.def.name, cx, 352);
    ctx.fillStyle = '#fff';
    ctx.font = `15px ${FONT_BODY}`;
    ctx.fillText(f.def.title, cx, 378);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = `13px ${FONT_BODY}`;
    const words = f.def.blurb.split(' ');
    let line = '';
    let ly = 404;
    for (const w of words) {
      if ((line + ' ' + w).trim().length > 34) { ctx.fillText(line.trim(), cx, ly); ly += 18; line = w; }
      else line += ' ' + w;
    }
    ctx.fillText(line.trim(), cx, ly);
  }

  // Controls.
  ctx.fillStyle = '#fff';
  ctx.font = `bold 18px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  ctx.fillText('HOW TO PLAY', 640, 548);
  ctx.font = `15px ${FONT_BODY}`;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('P1 — A / D move · W jump · S block · F punch · G kick · H special', 640, 576);
  ctx.fillText('P2 — ← / → move · ↑ jump · ↓ block · , punch · . kick · / special', 640, 600);
  const blink = Math.floor(match.frame / 30) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffd65a';
    ctx.font = `bold 26px ${FONT_TITLE}`;
    ctx.fillText('PRESS ENTER TO FIGHT', 640, 652);
  }
}

function drawMatchEnd(ctx, match) {
  ctx.fillStyle = 'rgba(10, 4, 24, 0.6)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const w = match.winner;
  bigText(ctx, `${w.def.name} WINS!`, 300, 96, '#ffd65a');
  ctx.fillStyle = '#fff';
  ctx.font = `bold 24px ${FONT_BODY}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${w.def.name} takes the match ${w.roundsWon} – ${match.fighters[1 - w.index].roundsWon}`, 640, 360);
  ctx.font = `16px ${FONT_BODY}`;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('R — rematch   ·   Enter — back to title', 640, 400);
  const blink = Math.floor(match.frame / 30) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffd65a';
    ctx.font = `bold 22px ${FONT_TITLE}`;
    ctx.fillText('PRESS R FOR A REMATCH', 640, 470);
  }
}

// ---------------- main render entry ----------------

export function render(ctx, match) {
  ctx.save();
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  // Deterministic screen shake from the frame counter (no Math.random).
  if (match.shake > 0.5) {
    const s = match.shake;
    const ox = Math.sin(match.frame * 1.7) * s * 0.7;
    const oy = Math.cos(match.frame * 2.3) * s * 0.5;
    ctx.translate(ox, oy);
  }
  drawStage(ctx, match);
  for (const f of match.fighters) drawFighter(ctx, f, match.frame);
  drawParticles(ctx, match);
  if (match.phase !== PHASE_TITLE) drawHud(ctx, match);
  drawAnnounce(ctx, match);
  if (match.phase === PHASE_TITLE) drawTitle(ctx, match);
  if (match.phase === PHASE_MATCH_END) drawMatchEnd(ctx, match);
  ctx.restore();
}
