// Everything drawn on the canvas: the rooftop stage, the two fighters,
// the HUD, banners, particles and the menu screens. Flat vector art,
// drawn fresh every frame from the world state.

import { GROUND_Y, PALETTE, VIEW } from './config.js';

// Fixed skyline: window lights placed once from a fixed seed so the stage
// never flickers between frames.
const BUILDINGS_FAR = [];
const BUILDINGS_NEAR = [];
(function seedSkyline() {
  let s = 1234567;
  const rnd = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  for (let x = 0; x < VIEW.width; x += 54) {
    const h = 90 + rnd() * 150;
    const windows = [];
    for (let wy = 0; wy < Math.floor(h / 26); wy += 1) {
      for (let wx = 0; wx < 3; wx += 1) {
        if (rnd() < 0.4) windows.push([wx, wy]);
      }
    }
    BUILDINGS_FAR.push({ x, w: 48, h, windows });
  }
  for (let x = -20; x < VIEW.width + 20; x += 86) {
    const h = 50 + rnd() * 90;
    const windows = [];
    for (let wy = 0; wy < Math.floor(h / 30); wy += 1) {
      for (let wx = 0; wx < 4; wx += 1) {
        if (rnd() < 0.35) windows.push([wx, wy]);
      }
    }
    BUILDINGS_NEAR.push({ x, w: 78, h, windows });
  }
})();

function drawSkyline(ctx) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 4);

  // Moon and a few stars (kept clear of the health bars).
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(880, 140, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,233,176,0.25)';
  ctx.beginPath();
  ctx.arc(880, 140, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (const [sx, sy, r] of [[120, 60, 1.6], [240, 110, 1.2], [420, 48, 1.8], [560, 90, 1.2], [700, 40, 1.5], [60, 160, 1.2], [920, 150, 1.4]]) {
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const b of BUILDINGS_FAR) {
    ctx.fillStyle = PALETTE.buildingFar;
    ctx.fillRect(b.x, GROUND_Y - b.h, b.w, b.h);
    ctx.fillStyle = PALETTE.windowLit;
    for (const [wx, wy] of b.windows) ctx.fillRect(b.x + 7 + wx * 13, GROUND_Y - b.h + 10 + wy * 26, 7, 10);
  }
  for (const b of BUILDINGS_NEAR) {
    ctx.fillStyle = PALETTE.buildingNear;
    ctx.fillRect(b.x, GROUND_Y - b.h, b.w, b.h);
    ctx.fillStyle = 'rgba(255,217,122,0.85)';
    for (const [wx, wy] of b.windows) ctx.fillRect(b.x + 9 + wx * 16, GROUND_Y - b.h + 12 + wy * 30, 8, 12);
  }
}

function drawRoof(ctx, frame) {
  ctx.fillStyle = PALETTE.roof;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = PALETTE.roofEdge;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 6);
  ctx.fillStyle = PALETTE.floorLine;
  for (let x = 0; x < VIEW.width; x += 64) ctx.fillRect(x, GROUND_Y + 34, 34, 2);
  // String lights sagging between two poles.
  ctx.strokeStyle = '#241a33';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(60, GROUND_Y - 190);
  ctx.quadraticCurveTo(480, GROUND_Y - 130, 900, GROUND_Y - 190);
  ctx.stroke();
  for (let i = 0; i <= 14; i += 1) {
    const t = i / 14;
    const x = 60 + (900 - 60) * t;
    const y = (1 - t) * (1 - t) * (GROUND_Y - 190) + 2 * (1 - t) * t * (GROUND_Y - 130) + t * t * (GROUND_Y - 190);
    const glow = 0.7 + 0.3 * Math.sin(frame * 0.05 + i);
    ctx.fillStyle = i % 2 === 0 ? `rgba(255,207,110,${glow})` : `rgba(255,120,110,${glow})`;
    ctx.beginPath();
    ctx.arc(x, y + 8, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Roof props: vent and antenna, drawn from the stage, never in the way.
  ctx.fillStyle = '#1d1533';
  ctx.fillRect(36, GROUND_Y - 44, 54, 44);
  ctx.fillStyle = '#4a3566';
  ctx.fillRect(36, GROUND_Y - 48, 54, 5);
  ctx.strokeStyle = '#1d1533';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(906, GROUND_Y);
  ctx.lineTo(906, GROUND_Y - 120);
  ctx.stroke();
  ctx.fillStyle = Math.floor(frame / 30) % 2 === 0 ? '#ff5a5a' : '#7a2a2a';
  ctx.beginPath();
  ctx.arc(906, GROUND_Y - 124, 4, 0, Math.PI * 2);
  ctx.fill();
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** Draw one fighter, in local space facing +x, feet at (0, 0). */
function drawFighterBody(ctx, f, frame) {
  const def = f.def;
  const bob = f.state === 'idle' ? Math.sin(f.walkPhase) * 2 : 0;
  const crouch = f.state === 'block' || f.state === 'crouch' ? 10 : 0;
  const lean = f.state === 'hit' ? -0.22 : f.state === 'walk' ? 0.08 : 0;
  const h = def.height;

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);
  if (f.state === 'ko') {
    // Lying flat on the roof, head toward the centre of the stage so the
    // body never slides off the edge of the canvas.
    const towardCentre = f.x > VIEW.width / 2 ? -1 : 1;
    ctx.rotate(towardCentre * f.facing * Math.PI / 2);
    ctx.translate(0, -14);
  } else {
    ctx.rotate(lean);
    ctx.translate(0, -bob + crouch * 0.4);
  }

  // Shadow is drawn by the caller, before the transform.
  const hipY = -h * 0.52 + crouch;
  const shoulderY = -h * 0.86 + crouch;
  const headY = -h * 0.94 + crouch;
  const legSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 10 : 0;
  const airTuck = !f.onGround ? 14 : 0;

  // Legs.
  limb(ctx, 0, hipY, -8 + legSwing, -airTuck * 0.4, 9, '#221a33');
  limb(ctx, 0, hipY, 10 - legSwing, -airTuck, 9, '#2e2342');
  // Torso.
  ctx.fillStyle = def.color;
  ctx.beginPath();
  ctx.roundRect(-13, shoulderY, 26, hipY - shoulderY + 6, 7);
  ctx.fill();
  // Belt / trim.
  ctx.fillStyle = def.trim;
  ctx.fillRect(-13, hipY - 2, 26, 5);
  // Back arm (guard).
  limb(ctx, -4, shoulderY + 8, -16, shoulderY + 22, 7, def.dark);
  // Head.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(2, headY - 8, 11, 0, Math.PI * 2);
  ctx.fill();
  // Hair / headband, distinct per fighter.
  if (def.id === 'ember') {
    ctx.fillStyle = '#ff7a2e';
    ctx.beginPath();
    ctx.moveTo(-9, headY - 12);
    ctx.lineTo(-2, headY - 26);
    ctx.lineTo(3, headY - 14);
    ctx.lineTo(9, headY - 24);
    ctx.lineTo(13, headY - 10);
    ctx.lineTo(8, headY - 6);
    ctx.lineTo(-6, headY - 6);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = def.trim;
    ctx.fillRect(-9, headY - 16, 22, 5);
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(-9, headY - 13);
    ctx.lineTo(-26 - Math.sin(frame * 0.08) * 4, headY - 4);
    ctx.lineTo(-9, headY - 8);
    ctx.closePath();
    ctx.fill();
  }
  // Front arm — the one that throws punches and blocks.
  if (f.state === 'punch') {
    const ext = f.stateT < 4 ? f.stateT / 4 : f.stateT < 7 ? 1 : 1 - (f.stateT - 7) / 7;
    limb(ctx, 6, shoulderY + 8, 6 + 34 * ext, shoulderY + 4, 8, '#f2c9a0');
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath();
    ctx.arc(6 + 34 * ext, shoulderY + 4, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'kick') {
    const ext = f.stateT < 8 ? f.stateT / 8 : f.stateT < 12 ? 1 : 1 - (f.stateT - 12) / 12;
    limb(ctx, 0, hipY, 14 + 40 * ext, -18, 9, '#221a33');
    limb(ctx, 6, shoulderY + 8, 16, shoulderY + 22, 7, '#f2c9a0');
  } else if (f.state === 'special' && def.id === 'ember') {
    const ext = f.stateT < 12 ? f.stateT / 12 : f.stateT < 14 ? 1 : 1 - (f.stateT - 14) / 16;
    limb(ctx, 6, shoulderY + 8, 10 + 26 * ext, shoulderY + 2, 8, '#f2c9a0');
    if (f.stateT >= 10 && f.stateT < 16) {
      ctx.fillStyle = 'rgba(255,150,50,0.9)';
      ctx.beginPath();
      ctx.arc(12 + 26 * ext, shoulderY + 2, 9 + Math.sin(frame * 0.4) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (f.state === 'special') {
    // Gale's whirlwind: both arms out, spinning scarf.
    limb(ctx, 6, shoulderY + 8, 26, shoulderY - 2, 7, '#f2c9a0');
    limb(ctx, -4, shoulderY + 8, -20, shoulderY - 2, 7, def.dark);
    ctx.strokeStyle = 'rgba(184,255,244,0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -h * 0.5, 26, frame * 0.3, frame * 0.3 + Math.PI * 1.4);
    ctx.stroke();
  } else if (f.state === 'block' || f.state === 'blockstun') {
    limb(ctx, 6, shoulderY + 8, 20, shoulderY - 6, 8, '#f2c9a0');
    limb(ctx, -2, shoulderY + 8, 16, shoulderY + 10, 7, '#f2c9a0');
  } else if (f.state === 'win') {
    limb(ctx, 6, shoulderY + 8, 16, shoulderY - 22, 8, '#f2c9a0');
    limb(ctx, -4, shoulderY + 8, -14, shoulderY + 18, 7, def.dark);
  } else if (f.state === 'hit') {
    limb(ctx, 6, shoulderY + 8, 18, shoulderY + 2, 7, '#f2c9a0');
  } else {
    const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 6 : Math.sin(f.walkPhase * 0.5) * 2;
    limb(ctx, 6, shoulderY + 8, 14 + swing, shoulderY + 22, 7, '#f2c9a0');
  }
  ctx.restore();
}

function drawShadow(ctx, f) {
  const w = f.state === 'ko' ? 52 : 34;
  const airScale = f.onGround ? 1 : Math.max(0.4, 1 - (GROUND_Y - f.y) / 260);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(f.x, GROUND_Y + 8, w * airScale, 6 * airScale, 0, 0, Math.PI * 2);
  ctx.fill();
}

function healthBar(ctx, x, y, w, hp, flip, color, name, roundsWon) {
  ctx.fillStyle = PALETTE.healthBack;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 22, 5);
  ctx.fill();
  const frac = Math.max(0, hp / 100);
  const barW = (w - 4) * frac;
  ctx.fillStyle = frac < 0.3 ? PALETTE.healthLow : PALETTE.healthFull;
  ctx.beginPath();
  if (flip) ctx.roundRect(x + 2 + (w - 4 - barW), y + 2, barW, 18, 4);
  else ctx.roundRect(x + 2, y + 2, barW, 18, 4);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(name, flip ? x + w : x, y + 40);
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < roundsWon ? color : 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(flip ? x + w - 8 - i * 20 : x + 8 + i * 20, y + 52, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHud(ctx, world) {
  healthBar(ctx, 28, 20, 380, world.p1.hp, false, world.p1.def.color, 'P1 · EMBER', world.p1.roundsWon);
  healthBar(ctx, 552, 20, 380, world.p2.hp, true, world.p2.def.color, 'P2 · GALE', world.p2.roundsWon);
  // Timer.
  const seconds = Math.max(0, Math.ceil(world.timerFrames / 60));
  ctx.fillStyle = '#241a33';
  ctx.beginPath();
  ctx.arc(480, 34, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.text;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(seconds), 480, 35);
  ctx.textBaseline = 'alphabetic';
  // Special cooldown dots under each bar.
  for (const [fighter, bx, flip] of [[world.p1, 28, false], [world.p2, 552, true]]) {
    const ready = fighter.specialCooldown <= 0;
    const frac = ready ? 1 : 1 - fighter.specialCooldown / 150;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(flip ? bx + 380 - 120 : bx, 66, 120, 6);
    ctx.fillStyle = ready ? fighter.def.trim : fighter.def.color;
    const w = 120 * frac;
    ctx.fillRect(flip ? bx + 380 - w : bx, 66, w, 6);
    ctx.fillStyle = PALETTE.textDim;
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText(ready ? `${fighter.def.specialName} READY` : fighter.def.specialName, flip ? bx + 380 : bx, 86);
  }
}

function drawBanner(ctx, text, sub, frame, scaleIn) {
  const t = Math.min(1, frame / 12);
  const scale = scaleIn ? 0.7 + 0.3 * t : 1;
  ctx.save();
  ctx.translate(480, 230);
  ctx.scale(scale, scale);
  ctx.globalAlpha = Math.min(1, t * 1.4);
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,10,40,0.85)';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.stringLight;
    ctx.fillText(sub, 0, 40);
  }
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'spark') {
      ctx.strokeStyle = `rgba(255,224,102,${alpha})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 2.5, p.y - p.vy * 2.5);
      ctx.stroke();
    } else if (p.kind === 'flash') {
      const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 30);
      glow.addColorStop(0, `rgba(255,255,220,${alpha})`);
      glow.addColorStop(0.5, `rgba(255,200,80,${alpha * 0.8})`);
      glow.addColorStop(1, 'rgba(255,150,40,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 30, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'block') {
      ctx.strokeStyle = `rgba(140,220,255,${alpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 2, p.y - p.vy * 2);
      ctx.stroke();
    } else if (p.kind === 'dust') {
      ctx.fillStyle = `rgba(200,190,220,${alpha * 0.6})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(255,${140 + Math.floor(alpha * 80)},40,${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawProjectiles(ctx, world, frame) {
  for (const proj of world.projectiles) {
    const pulse = 12 + Math.sin(frame * 0.5) * 2;
    const glow = ctx.createRadialGradient(proj.x, proj.y, 2, proj.x, proj.y, pulse + 10);
    glow.addColorStop(0, 'rgba(255,220,120,0.95)');
    glow.addColorStop(0.5, 'rgba(255,120,40,0.7)');
    glow.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, pulse + 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawWorld(ctx, world, frame) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawSkyline(ctx);
  drawRoof(ctx, frame);
  drawShadow(ctx, world.p1);
  drawShadow(ctx, world.p2);
  drawFighterBody(ctx, world.p1, frame);
  drawFighterBody(ctx, world.p2, frame);
  drawProjectiles(ctx, world, frame);
  drawParticles(ctx, world);
  ctx.restore();
  drawHud(ctx, world);
  if (world.phase === 'intro') {
    drawBanner(ctx, world.banner, 'first to 2 rounds', world.phaseT, true);
  } else if (world.phase === 'roundEnd') {
    drawBanner(ctx, world.banner, world.roundWinner ? `${world.roundWinner.def.name} takes the round` : 'no one scores — replay', world.phaseT, true);
  } else if (world.phase === 'matchEnd') {
    drawBanner(ctx, world.banner, 'press R or click Rematch', world.phaseT, false);
  } else if (world.phaseT < 40 && world.banner === 'FIGHT!') {
    drawBanner(ctx, 'FIGHT!', '', world.phaseT, true);
  }
}

/** A clickable button; returns true when the mouse click lands inside it. */
export function drawButton(ctx, x, y, w, h, label, hover, accent) {
  ctx.fillStyle = hover ? accent : 'rgba(36,26,51,0.92)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = hover ? '#241a33' : PALETTE.text;
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
}

export function drawTitle(ctx, frame, mouse) {
  drawSkyline(ctx);
  drawRoof(ctx, frame);
  // Both fighters posed on the roof.
  const ghost = {
    p1: { ...createGhostFighter('ember', 300), walkPhase: frame * 0.06 },
    p2: { ...createGhostFighter('gale', 660), walkPhase: frame * 0.06 },
  };
  drawShadow(ctx, ghost.p1);
  drawShadow(ctx, ghost.p2);
  drawFighterBody(ctx, ghost.p1, frame);
  drawFighterBody(ctx, ghost.p2, frame);

  ctx.textAlign = 'center';
  ctx.font = '900 74px system-ui, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(20,10,40,0.9)';
  ctx.strokeText('EMBER & GALE', 480, 128);
  const grad = ctx.createLinearGradient(0, 70, 0, 135);
  grad.addColorStop(0, '#ffc46b');
  grad.addColorStop(0.5, '#ff5a3c');
  grad.addColorStop(1, '#2fd4c4');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER & GALE', 480, 128);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('— ROOFTOP RUMBLE —', 480, 168);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('A two-player fighting game · one keyboard, two fighters, first to 2 rounds', 480, 196);

  const startHover = mouse.x >= 330 && mouse.x <= 630 && mouse.y >= 380 && mouse.y <= 428;
  const howHover = mouse.x >= 330 && mouse.x <= 630 && mouse.y >= 442 && mouse.y <= 482;
  drawButton(ctx, 330, 380, 300, 48, '▶  START FIGHT', startHover, PALETTE.stringLight);
  drawButton(ctx, 330, 442, 300, 40, 'HOW TO PLAY', howHover, PALETTE.textDim);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H fireball', 480, 512);
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , punch · . kick · / whirlwind', 480, 530);
  return { start: startHover, how: howHover };
}

export function drawHowTo(ctx, mouse) {
  ctx.fillStyle = 'rgba(20,12,40,0.96)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '900 40px system-ui, sans-serif';
  ctx.fillText('HOW TO PLAY', 480, 64);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('First to 2 rounds wins the match. Blocking stops damage (1 chip).', 480, 96);
  ctx.fillText('Specials recharge after use — watch the bar under your health.', 480, 120);

  const rows = [
    ['Move', 'P1 — EMBER', 'P2 — GALE'],
    ['Walk', 'A / D', '← / →'],
    ['Jump', 'W', '↑'],
    ['Block', 'hold S', 'hold ↓'],
    ['Punch — fast, short', 'F', ','],
    ['Kick — slow, long', 'G', '.'],
    ['Special', 'H — Fireball', '/ — Whirlwind'],
  ];
  ctx.font = 'bold 17px system-ui, sans-serif';
  let y = 170;
  for (let i = 0; i < rows.length; i += 1) {
    const [a, b, c] = rows[i];
    ctx.fillStyle = i === 0 ? PALETTE.stringLight : PALETTE.text;
    ctx.textAlign = 'left';
    ctx.fillText(a, 190, y);
    ctx.fillText(b, 430, y);
    ctx.fillText(c, 640, y);
    y += 34;
  }
  ctx.textAlign = 'center';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('Mouse: click the buttons. R restarts a finished match. M mutes sound.', 480, 440);
  const backHover = mouse.x >= 380 && mouse.x <= 580 && mouse.y >= 464 && mouse.y <= 504;
  drawButton(ctx, 380, 464, 200, 40, '← BACK', backHover, PALETTE.textDim);
  return { back: backHover };
}

// A fighter-shaped object the title screen can draw without a world.
function createGhostFighter(defId, x) {
  const def = defId === 'ember'
    ? { id: 'ember', name: 'EMBER', color: PALETTE.p1, dark: PALETTE.p1Dark, trim: PALETTE.p1Trim, height: 96, width: 44, special: 'fireball' }
    : { id: 'gale', name: 'GALE', color: PALETTE.p2, dark: PALETTE.p2Dark, trim: PALETTE.p2Trim, height: 102, width: 46, special: 'whirlwind' };
  return { def, x, y: GROUND_Y, facing: defId === 'ember' ? 1 : -1, state: 'idle', stateT: 0, onGround: true, walkPhase: 0 };
}
