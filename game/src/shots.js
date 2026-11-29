// Staged screenshot scenes behind ?shot=start|play|end&seed=N.
// Each one plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot, so the frame is what a
// real fight looks like — and the same seed always gives the same frame.

import { PHASE, createWorld, spawnFireball, stepWorld } from './world.js';

const IDLE_PAD = { move: 0, jump: false, block: false, punch: false, kick: false, special: false };

/**
 * A simple autopilot: walk toward the foe, attack when in reach, block
 * sometimes, jump rarely. `aggression` 0..1 scales how often it attacks.
 */
export function autopilot(world, me, foe, aggression) {
  const rng = world.rng;
  const pad = { ...IDLE_PAD };
  if (me.state === 'ko' || me.state === 'hit' || me.state === 'blockstun') return pad;
  const dist = Math.abs(foe.x - me.x);
  if (dist > 95) {
    pad.move = foe.x > me.x ? 1 : -1;
    if (rng() < 0.02) pad.jump = true;
  } else if (dist > 60) {
    pad.move = foe.x > me.x ? 1 : -1;
    if (rng() < aggression * 0.25) pad.kick = true;
  } else {
    const roll = rng();
    if (roll < aggression * 0.45) pad.punch = true;
    else if (roll < aggression * 0.65) pad.kick = true;
    else if (roll < aggression * 0.72 && me.specialCooldown <= 0) pad.special = true;
    else if (roll < 0.8) pad.block = true;
  }
  return pad;
}

/** A pad that never attacks and rarely moves — the loser of the end scene. */
function passivePad() {
  return { ...IDLE_PAD };
}

/** Spawn every fireball the fighters asked for on this step. */
function drainFireballs(world) {
  for (const e of world.events) {
    if (e.type === 'fireball') spawnFireball(world, e.x, e.facing, e.owner);
  }
}

function stepBoth(world, pad1, pad2) {
  stepWorld(world, pad1, pad2);
  drainFireballs(world);
}

/**
 * Stage the named scene and return { world, screen } for the renderer.
 * start: the title screen, fighters posed. play: a mid-fight frame with a
 * hit spark on screen. end: the K.O. banner over the fallen loser.
 */
export function stageShot(name, seed) {
  if (name !== 'play' && name !== 'end') {
    return { screen: 'title', world: null };
  }
  const world = createWorld(seed);
  // Skip the intro banner: the scene starts mid-fight.
  world.phase = PHASE.FIGHT;
  world.phaseT = 0;
  if (name === 'play') {
    // Fight until both bars show real damage, then hold the next landed
    // hit: the frame shows a mid-fight exchange with a spark on screen.
    let damaged = false;
    for (let i = 0; i < 60 * 40; i += 1) {
      stepBoth(world, autopilot(world, world.p1, world.p2, 0.8), autopilot(world, world.p2, world.p1, 0.7));
      if (world.p1.hp + world.p2.hp <= 165) damaged = true;
      if (damaged && world.lastHit) break;
      if (world.phase !== PHASE.FIGHT) break;
    }
    // Step a couple of frames into the hitstop so the spark is fully drawn.
    for (let i = 0; i < 2; i += 1) stepBoth(world, IDLE_PAD, IDLE_PAD);
    return { screen: 'fight', world };
  }
  // end: P1 aggressive, P2 passive — a real KO, then the K.O. banner frame.
  for (let i = 0; i < 60 * 120; i += 1) {
    stepBoth(world, autopilot(world, world.p1, world.p2, 1), passivePad());
    if (world.phase === PHASE.ROUND_END) break;
  }
  // Let the slow-mo settle so the banner is big and readable.
  for (let i = 0; i < 20; i += 1) stepBoth(world, IDLE_PAD, IDLE_PAD);
  return { screen: 'fight', world };
}
