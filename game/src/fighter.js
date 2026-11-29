// One fighter: position, state machine, and the moves it can do.
// States: idle, walk, jump, crouch, block, punch, kick, special,
// hit, blockstun, ko, win. Times are in 60 fps frames.

import { FIGHTERS, GRAVITY, GROUND_Y, MOVES, STAGE } from './config.js';

const ATTACK_STATES = new Set(['punch', 'kick', 'special']);

/** The move data for the fighter's current attack state (null when not attacking). */
export function moveFor(f) {
  if (f.state === 'punch' || f.state === 'kick') return MOVES[f.state];
  if (f.state === 'special') return MOVES[f.def.special];
  return null;
}

export function createFighter(defId, x, facing) {
  const def = FIGHTERS[defId];
  return {
    def,
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    roundsWon: 0,
    state: 'idle',
    stateT: 0, // frames spent in the current state
    stunFrames: 12,
    onGround: true,
    specialCooldown: 0,
    swingId: 0, // increments per attack; a swing hits once
    hasHit: false, // this swing already landed
    walkPhase: 0,
  };
}

function startAttack(f, moveName) {
  const move = moveName === 'special' ? MOVES[f.def.special] : MOVES[moveName];
  f.state = moveName;
  f.stateT = 0;
  f.swingId += 1;
  f.hasHit = false;
  f.vx = 0;
  return move;
}

/** Is the fighter in an attack whose active frames are running now? */
export function activeMove(f) {
  const move = moveFor(f);
  if (!move) return null;
  if (f.stateT >= move.startup && f.stateT < move.startup + move.active) return move;
  return null;
}

/** Horizontal reach of the active hitbox, from the fighter's centre. */
export function attackReach(f) {
  const move = moveFor(f);
  return move ? move.range : 0;
}

export function isBlocking(f) {
  return f.state === 'block' || f.state === 'blockstun';
}

export function isVulnerable(f) {
  return f.state !== 'ko' && f.state !== 'win';
}

/**
 * Apply a landed hit. Blocking in front turns it into chip damage and
 * blockstun; anything else is full damage, hitstun and knockback.
 * Returns 'hit' | 'block' | 'ko'.
 */
export function takeHit(f, move, attackerFacing) {
  if (f.state === 'ko') return 'ko';
  const blocking = f.state === 'block' && Math.sign(attackerFacing) === f.facing;
  if (blocking) {
    f.hp = Math.max(1, f.hp - 1); // chip never KOs
    f.state = 'blockstun';
    f.stateT = 0;
    f.stunFrames = 8;
    f.vx = attackerFacing * 1.5;
    return 'block';
  }
  f.hp = Math.max(0, f.hp - move.damage);
  f.vx = attackerFacing * move.knockback;
  if (f.hp <= 0) {
    f.state = 'ko';
    f.stateT = 0;
    f.vy = -7;
    f.onGround = false;
    return 'ko';
  }
  f.state = 'hit';
  f.stateT = 0;
  f.stunFrames = move.hitstun;
  return 'hit';
}

/**
 * One fixed step of the fighter's own state machine. `pad` is the player's
 * input this frame (or the autopilot's), `foeX` the opponent's centre x so
 * the fighter always faces the fight. Returns sound cues to play.
 */
export function stepFighter(f, pad, foeX, events) {
  const cues = [];
  f.stateT += 1;
  if (f.specialCooldown > 0) f.specialCooldown -= 1;
  f.facing = foeX >= f.x ? 1 : -1;

  // Knockback decays; the fighter slides while hit or blocking.
  if (f.state === 'hit' || f.state === 'blockstun') {
    f.x += f.vx;
    f.vx *= 0.82;
    if (Math.abs(f.vx) < 0.15) f.vx = 0;
    const stun = f.stunFrames || 12;
    if (f.stateT >= stun) {
      f.state = 'idle';
      f.stateT = 0;
    }
  } else if (f.state === 'ko') {
    f.vy += GRAVITY;
    f.y += f.vy;
    f.x += f.vx;
    f.vx *= 0.9;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y;
      f.vy = 0;
      f.onGround = true;
    }
  } else if (ATTACK_STATES.has(f.state)) {
    const move = moveFor(f);
    // Gale's whirlwind carries him forward through its active frames.
    if (f.state === 'special' && f.def.special === 'whirlwind' && f.stateT >= move.startup && f.stateT < move.startup + move.active) {
      f.x += f.facing * move.lunge * 0.55;
    }
    if (f.stateT >= move.startup + move.active + move.recovery) {
      f.state = 'idle';
      f.stateT = 0;
    }
  } else if (!f.onGround) {
    // Airborne: keep rising / falling, no new attacks.
    f.vy += GRAVITY;
    f.y += f.vy;
    f.x += f.vx;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y;
      f.vy = 0;
      f.onGround = true;
      f.state = 'idle';
      f.stateT = 0;
      events.push({ type: 'land', x: f.x });
    }
  } else if (pad.jump) {
    f.vy = -f.def.jumpSpeed;
    f.vx = pad.move * f.def.walkSpeed * 0.7;
    f.onGround = false;
    f.state = 'jump';
    f.stateT = 0;
    cues.push('jump');
  } else if (pad.block) {
    if (f.state !== 'block') {
      f.state = 'block';
      f.stateT = 0;
    }
    f.vx = 0;
  } else if (pad.punch) {
    startAttack(f, 'punch');
    cues.push('whiff');
  } else if (pad.kick) {
    startAttack(f, 'kick');
    cues.push('whiff');
  } else if (pad.special && f.specialCooldown <= 0) {
    startAttack(f, 'special');
    f.specialCooldown = MOVES[f.def.special].cooldown;
    cues.push(f.def.special === 'fireball' ? 'fireball' : 'whirlwind');
    if (f.def.special === 'fireball') events.push({ type: 'fireball', x: f.x, facing: f.facing, owner: f });
  } else if (pad.move !== 0) {
    if (f.state !== 'walk') {
      f.state = 'walk';
      f.stateT = 0;
    }
    f.x += pad.move * f.def.walkSpeed;
    f.walkPhase += 0.35;
  } else if (f.state !== 'idle' && f.state !== 'win') {
    f.state = 'idle';
    f.stateT = 0;
  }

  // Idle bobbing uses stateT; walking reuses walkPhase.
  if (f.state === 'idle') f.walkPhase += 0.06;

  f.x = Math.max(STAGE.left, Math.min(STAGE.right, f.x));
  return cues;
}
