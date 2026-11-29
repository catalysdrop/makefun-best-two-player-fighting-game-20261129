// The match: two fighters, rounds, the timer, projectiles, particles,
// hitstop and screen shake. Pure fixed-step logic — no DOM, no canvas —
// so the same world can run in the browser and in a headless test.

import { GROUND_Y, MOVES, ROUNDS_TO_WIN, ROUND_TIME_SECONDS, STAGE, STEP, VIEW, WALK_PUSH } from './config.js';
import { activeMove, attackReach, createFighter, isVulnerable, stepFighter, takeHit } from './fighter.js';
import { makeRng } from './random.js';

export const PHASE = {
  INTRO: 'intro', // "ROUND 1 — FIGHT!" banner, fighters locked
  FIGHT: 'fight',
  ROUND_END: 'roundEnd', // KO / time banner, then next round or match end
  MATCH_END: 'matchEnd',
};

export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  const world = {
    rng,
    seed,
    p1: createFighter('ember', 300, 1),
    p2: createFighter('gale', 660, -1),
    round: 1,
    phase: PHASE.INTRO,
    phaseT: 0,
    timerFrames: ROUND_TIME_SECONDS * 60,
    hitstop: 0,
    shake: 0,
    timeScale: 1,
    slowmoT: 0,
    projectiles: [],
    particles: [],
    events: [], // one-frame notices for sound / sparks, drained by the caller
    lastHit: null, // {x, y, blocked, ko} of the most recent landed hit
    winner: null, // fighter object when the match is decided
    roundWinner: null,
    banner: 'ROUND 1',
  };
  return world;
}

function resetRound(world) {
  world.p1 = createFighter('ember', 300, 1);
  world.p2 = createFighter('gale', 660, -1);
  // Round wins survive the reset.
  world.p1.roundsWon = world._p1Wins || 0;
  world.p2.roundsWon = world._p2Wins || 0;
  world.projectiles = [];
  world.particles = [];
  world.timerFrames = ROUND_TIME_SECONDS * 60;
  world.phase = PHASE.INTRO;
  world.phaseT = 0;
  world.hitstop = 0;
  world.shake = 0;
  world.timeScale = 1;
  world.slowmoT = 0;
  world.roundWinner = null;
  world.banner = `ROUND ${world.round}`;
}

function spawnSparks(world, x, y, blocked, big) {
  // A bright flash at the impact point, then the flying sparks.
  world.particles.push({ kind: 'flash', x, y, vx: 0, vy: 0, life: 6, maxLife: 6 });
  const count = big ? 16 : 12;
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng() * Math.PI * 2;
    const speed = 2 + world.rng() * (big ? 7 : 5);
    world.particles.push({
      kind: blocked ? 'block' : 'spark',
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1,
      life: 14 + Math.floor(world.rng() * 10),
      maxLife: 24,
    });
  }
}

function spawnDust(world, x, y) {
  for (let i = 0; i < 6; i += 1) {
    world.particles.push({
      kind: 'dust',
      x: x + (world.rng() - 0.5) * 30, y: y - 2,
      vx: (world.rng() - 0.5) * 2, vy: -0.5 - world.rng(),
      life: 12 + Math.floor(world.rng() * 8),
      maxLife: 20,
    });
  }
}

/** Resolve one attacker's active hitbox against the defender this frame. */
function resolveAttack(world, attacker, defender) {
  const move = activeMove(attacker);
  if (!move || attacker.hasHit) return;
  const reach = attackReach(attacker);
  const front = attacker.x + attacker.facing * reach;
  const hurtFront = defender.x - defender.facing * (defender.def.width / 2);
  const hurtBack = defender.x + defender.facing * (defender.def.width / 2);
  const lo = Math.min(front, attacker.x);
  const hi = Math.max(front, attacker.x);
  const overlap = hi >= Math.min(hurtFront, hurtBack) && lo <= Math.max(hurtFront, hurtBack);
  const vertical = Math.abs(attacker.y - defender.y) < 110;
  if (!overlap || !vertical || !isVulnerable(defender)) return;
  attacker.hasHit = true;
  const result = takeHit(defender, move, attacker.facing);
  const hx = defender.x - defender.facing * 20;
  const hy = defender.y - defender.def.height * 0.62;
  world.lastHit = { x: hx, y: hy, blocked: result === 'block', ko: result === 'ko' };
  spawnSparks(world, hx, hy, result === 'block', result === 'ko');
  world.hitstop = move.hitstop;
  world.shake = result === 'ko' ? 14 : move.damage >= 10 ? 7 : 4;
  world.events.push({ type: result === 'block' ? 'block' : result === 'ko' ? 'ko' : 'hit', move: attacker.state });
  if (result === 'ko') endRound(world, attacker, defender);
}

function endRound(world, winner, loser) {
  world._p1Wins = world.p1.roundsWon + (winner === world.p1 ? 1 : 0);
  world._p2Wins = world.p2.roundsWon + (winner === world.p2 ? 1 : 0);
  world.p1.roundsWon = world._p1Wins;
  world.p2.roundsWon = world._p2Wins;
  world.roundWinner = winner;
  world.phase = PHASE.ROUND_END;
  world.phaseT = 0;
  world.slowmoT = 70;
  world.timeScale = 0.3;
  world.banner = 'K.O.!';
  if (world._p1Wins >= ROUNDS_TO_WIN || world._p2Wins >= ROUNDS_TO_WIN) {
    world.winner = winner;
    winner.state = 'win';
    winner.stateT = 0;
  }
}

function endRoundOnTime(world) {
  const winner = world.p1.hp === world.p2.hp ? null : world.p1.hp > world.p2.hp ? world.p1 : world.p2;
  if (!winner) {
    // A drawn round replays: nobody scores, the round restarts.
    world.banner = 'DRAW';
    world.phase = PHASE.ROUND_END;
    world.phaseT = 0;
    world.roundWinner = null;
    return;
  }
  const loser = winner === world.p1 ? world.p2 : world.p1;
  loser.hp = 0;
  loser.state = 'ko';
  loser.stateT = 0;
  endRound(world, winner, loser);
  world.banner = 'TIME!';
}

/** One fixed 1/60 s step. Pads are {move, jump, block, punch, kick, special}. */
export function stepWorld(world, pad1, pad2) {
  world.events.length = 0;
  world.lastHit = null;
  world.phaseT += 1;

  // Particles always animate, even through hitstop, so sparks stay lively.
  for (const p of world.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.12;
    p.life -= 1;
  }
  world.particles = world.particles.filter((p) => p.life > 0);

  if (world.slowmoT > 0) {
    world.slowmoT -= 1;
    if (world.slowmoT === 0) world.timeScale = 1;
  }
  if (world.shake > 0) world.shake -= 0.5;

  if (world.hitstop > 0) {
    world.hitstop -= 1;
    return;
  }

  if (world.phase === PHASE.INTRO) {
    if (world.phaseT === 1) world.events.push({ type: 'bell' });
    if (world.phaseT >= 75) {
      world.phase = PHASE.FIGHT;
      world.phaseT = 0;
      world.banner = 'FIGHT!';
    }
    return;
  }

  if (world.phase === PHASE.ROUND_END) {
    // Loser stays down; winner idles. After a beat, next round or match end.
    stepFighter(world.p1, { move: 0, jump: false, block: false, punch: false, kick: false, special: false }, world.p2.x, world.events);
    stepFighter(world.p2, { move: 0, jump: false, block: false, punch: false, kick: false, special: false }, world.p1.x, world.events);
    if (world.phaseT >= 150) {
      if (world.winner) {
        world.phase = PHASE.MATCH_END;
        world.phaseT = 0;
        world.banner = `${world.winner.def.name} WINS!`;
      } else {
        world.round += 1;
        resetRound(world);
      }
    }
    return;
  }

  if (world.phase === PHASE.MATCH_END) return;

  // FIGHT phase.
  world.timerFrames -= 1;
  if (world.timerFrames <= 0) {
    endRoundOnTime(world);
    return;
  }

  const ev1 = [];
  const ev2 = [];
  stepFighter(world.p1, pad1, world.p2.x, ev1);
  stepFighter(world.p2, pad2, world.p1.x, ev2);
  for (const e of [...ev1, ...ev2]) {
    world.events.push(e);
    if (e.type === 'land') spawnDust(world, e.x, GROUND_Y);
  }

  // Fighters cannot pass through each other.
  const gap = world.p2.x - world.p1.x;
  if (Math.abs(gap) < WALK_PUSH) {
    const push = (WALK_PUSH - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    world.p1.x = Math.max(STAGE.left, world.p1.x - push * dir);
    world.p2.x = Math.min(STAGE.right, world.p2.x + push * dir);
  }

  resolveAttack(world, world.p1, world.p2);
  resolveAttack(world, world.p2, world.p1);
  if (world.phase !== PHASE.FIGHT) return; // a KO ended the round

  // Fireballs travel and hit.
  for (const proj of world.projectiles) {
    proj.x += proj.vx;
    proj.life -= 1;
    if (world.rng() < 0.5) {
      world.particles.push({ kind: 'flame', x: proj.x, y: proj.y + (world.rng() - 0.5) * 14, vx: -proj.vx * 0.1, vy: -0.5, life: 10, maxLife: 10 });
    }
    const foe = proj.owner === world.p1 ? world.p2 : world.p1;
    if (isVulnerable(foe) && Math.abs(proj.x - foe.x) < foe.def.width / 2 + 12 && Math.abs(proj.y - (foe.y - foe.def.height * 0.6)) < 70) {
      const result = takeHit(foe, MOVES.fireball, Math.sign(proj.vx));
      spawnSparks(world, proj.x, proj.y, result === 'block', result === 'ko');
      world.hitstop = MOVES.fireball.hitstop;
      world.shake = 5;
      world.events.push({ type: result === 'block' ? 'block' : result === 'ko' ? 'ko' : 'hit', move: 'fireball' });
      proj.life = 0;
      if (result === 'ko') endRound(world, proj.owner, foe);
    }
  }
  world.projectiles = world.projectiles.filter((p) => p.life > 0 && p.x > -40 && p.x < VIEW.width + 40);
}

/** Fireball spawn, called from the fighter's event queue by the caller. */
export function spawnFireball(world, x, facing, owner) {
  world.projectiles.push({ x: x + facing * 40, y: GROUND_Y - 62, vx: facing * MOVES.fireball.speed, life: 160, owner });
}
