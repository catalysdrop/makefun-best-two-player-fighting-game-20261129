// Boot and the fixed-step loop: screens (title / how-to / fight),
// keyboard + mouse wiring, sound cues, and the staged screenshot mode.

import { CONTROLS, STEP, VIEW } from './config.js';
import { createInput, readPad } from './input.js';
import { PHASE, createWorld, spawnFireball, stepWorld } from './world.js';
import { drawHowTo, drawTitle, drawWorld } from './render.js';
import { isMuted, setMuted, sfx, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || 1);

const input = createInput();
input.attachCanvas(canvas);

let screen = 'title'; // title | howto | fight
let world = createWorld(shotSeed);
let frame = 0;
let accumulator = 0;
let lastTime = performance.now();

/** Play the sound cue for each event the world raised this step. */
function playEvents(events) {
  for (const e of events) {
    if (e.type === 'hit') sfx.punch();
    else if (e.type === 'block') sfx.block();
    else if (e.type === 'ko') sfx.ko();
    else if (e.type === 'bell') sfx.bell();
    else if (e.type === 'jump') sfx.jump();
    else if (e.type === 'fireball') sfx.fireball();
    else if (e.type === 'whirlwind') sfx.whirlwind();
  }
}

function startFight() {
  unlockAudio();
  sfx.click();
  world = createWorld((Math.random() * 1e9) | 0);
  screen = 'fight';
}

function stepFight() {
  const pad1 = readPad(input, CONTROLS.p1);
  const pad2 = readPad(input, CONTROLS.p2);
  stepWorld(world, pad1, pad2);
  for (const e of world.events) {
    if (e.type === 'fireball') spawnFireball(world, e.x, e.facing, e.owner);
  }
  playEvents(world.events);
  // R restarts a finished match; M mutes.
  if (world.phase === PHASE.MATCH_END && input.wasPressed('KeyR')) startFight();
}

function renderTitle() {
  const hover = drawTitle(ctx, frame, input.mouse);
  if (input.mouseClicked()) {
    unlockAudio();
    if (hover.start) startFight();
    else if (hover.how) {
      sfx.click();
      screen = 'howto';
    }
  }
  if (input.wasPressed('Enter')) startFight();
}

function renderHowTo() {
  const hover = drawHowTo(ctx, input.mouse);
  if (input.mouseClicked() && hover.back) {
    sfx.click();
    screen = 'title';
  }
  if (input.wasPressed('Escape')) screen = 'title';
}

function renderFight() {
  if (input.wasPressed('KeyM')) setMuted(!isMuted());
  stepFight();
  drawWorld(ctx, world, frame);
  if (world.phase === PHASE.MATCH_END) {
    // Clickable rematch strip under the winner banner.
    const hover = input.mouse.x >= 380 && input.mouse.x <= 580 && input.mouse.y >= 300 && input.mouse.y <= 340;
    ctx.fillStyle = hover ? '#ffc46b' : 'rgba(36,26,51,0.92)';
    ctx.beginPath();
    ctx.roundRect(380, 300, 200, 40, 8);
    ctx.fill();
    ctx.strokeStyle = '#ffc46b';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = hover ? '#241a33' : '#f5efe0';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('REMATCH (R)', 480, 321);
    ctx.textBaseline = 'alphabetic';
    if (input.mouseClicked() && hover) startFight();
  }
  if (input.wasPressed('Escape')) screen = 'title';
}

function tick(now) {
  const delta = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  accumulator += delta;
  while (accumulator >= STEP) {
    accumulator -= STEP;
    frame += 1;
    if (screen === 'title') renderTitle();
    else if (screen === 'howto') renderHowTo();
    else renderFight();
    input.endFrame();
  }
  requestAnimationFrame(tick);
}

// Staged screenshot mode: ?shot=start|play|end&seed=N renders one frozen
// frame of the real game and stops the loop.
if (shotName) {
  const staged = stageShot(shotName, shotSeed);
  if (staged.screen === 'title') {
    drawTitle(ctx, 30, { x: -1, y: -1 });
  } else {
    drawWorld(ctx, staged.world, 30);
  }
  window.__shotReady = true;
} else {
  requestAnimationFrame(tick);
}
