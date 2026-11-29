// Screenshot scenes behind ?shot=start|play|end&seed=N. Each scene plays the
// real rules forward from a fresh match with a scripted autopilot, so the frame
// is what a short real game looks like, and the same seed always gives the
// same frame. No keyboard needed; the game is stepped synchronously.
import { PHASE_FIGHT, PHASE_MATCH_END, PHASE_ROUND_END } from './config.js';

const IDLE = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
const STEP_LIMIT = 60 * 60 * 3; // 3 minutes of fight, worst case

function keysFor(frame, index, plan) {
  const k = { ...IDLE };
  const move = plan(frame, index);
  if (move === 'left') k.left = true;
  if (move === 'right') k.right = true;
  if (move === 'jump') k.jump = true;
  if (move === 'block') k.block = true;
  if (move === 'punch') k.punch = true;
  if (move === 'kick') k.kick = true;
  if (move === 'special') k.special = true;
  return k;
}

function gap(a, b) {
  return Math.abs(a.x - b.x);
}

/** Aggressive autopilot: close the distance, then attack on a rhythm. */
function aggressivePlan(match) {
  return (frame, index) => {
    const me = match.fighters[index];
    const foe = match.fighters[1 - index];
    if (me.state === 'ko' || me.state === 'hit' || me.state === 'blockstun') return 'idle';
    if (me.attacking) return 'idle';
    const d = gap(me, foe);
    const toward = foe.x > me.x ? 'right' : 'left';
    if (d > 130) return toward;
    if (me.meter >= 50 && frame % 90 === 0) return 'special';
    if (frame % 47 === 0) return 'kick';
    if (frame % 17 === 0) return 'punch';
    if (frame % 5 === 0) return toward;
    return 'idle';
  };
}

/** Choreographed trade for the play scene: the two fighters take turns landing
 * one clean hit per beat, spaced so each stun expires before the next attack,
 * so both health bars are partly depleted when the frame freezes on a hit. */
function tradingPlan(match) {
  return (frame, index) => {
    const me = match.fighters[index];
    const foe = match.fighters[1 - index];
    if (me.state === 'ko' || me.state === 'hit' || me.state === 'blockstun') return 'idle';
    if (me.attacking) return 'idle';
    const d = gap(me, foe);
    const toward = foe.x > me.x ? 'right' : 'left';
    if (d > 125) return toward;
    const cyc = frame % 130;
    if (index === 0) {
      if (cyc === 10) return 'punch';
      if (cyc === 62) return 'kick';
      if (cyc === 118) return 'special';
    } else {
      if (cyc === 38) return 'punch';
      if (cyc === 88) return 'kick';
    }
    if (cyc % 26 < 4) return toward;
    return 'idle';
  };
}

/** Passive autopilot: walks in, blocks sometimes, rarely attacks. */
function passivePlan(match) {
  return (frame, index) => {
    const me = match.fighters[index];
    const foe = match.fighters[1 - index];
    if (me.state === 'ko' || me.state === 'hit' || me.state === 'blockstun') return 'idle';
    if (me.attacking) return 'idle';
    const d = gap(me, foe);
    const toward = foe.x > me.x ? 'right' : 'left';
    if (d > 120) return toward;
    if (frame % 40 < 12) return 'block';
    if (frame % 101 === 0) return 'punch';
    return 'idle';
  };
}

function stepWith(match, planA, planB) {
  match.step([
    keysFor(match.frame, 0, planA),
    keysFor(match.frame, 1, planB),
  ]);
}

/**
 * Drive `match` to the named scene and return the screen it should show.
 * start: title screen after a short idle. play: mid-fight, frozen the frame a
 * hit lands once both fighters are hurt. end: the match-end screen after a KO.
 */
export function stageShot(name, match) {
  if (name !== 'play' && name !== 'end') {
    // 180 steps: the title's "PRESS ENTER" blink is on at this frame.
    for (let i = 0; i < 180; i += 1) match.step([IDLE, IDLE]);
    return { scene: 'start' };
  }

  match.startMatch();
  const planA = name === 'play' ? tradingPlan(match) : aggressivePlan(match);
  const planB = name === 'end' ? passivePlan(match) : name === 'play' ? tradingPlan(match) : aggressivePlan(match);
  let hitFrame = -1;

  for (let i = 0; i < STEP_LIMIT; i += 1) {
    stepWith(match, planA, planB);
    if (match.phase === PHASE_MATCH_END) return { scene: 'end' };
    if (name === 'play') {
      const [a, b] = match.fighters;
      // Both fighters hurt, and a hit is landing right now: freeze on it.
      const hurt = a.health <= 88 && b.health <= 88;
      if (hurt && match.frame > 300 && match.lastHitAtFrame === match.frame && match.phase === PHASE_FIGHT) {
        hitFrame = match.frame;
        break;
      }
      // Safety: if the choreography stalls, freeze on any late hit.
      if (match.frame > 60 * 25 && match.lastHitAtFrame >= match.frame - 3) break;
    }
    if (name === 'end' && match.phase === PHASE_ROUND_END && match.roundWinner && match.roundWinner.roundsWon >= 2) {
      // Let the round-end banner play out into the match-end screen.
      for (let j = 0; j < 160; j += 1) match.step([IDLE, IDLE]);
      return { scene: 'end' };
    }
  }
  if (name === 'play') {
    // Ensure a hit spark is on screen: step until a hit lands, at most 3 more seconds.
    for (let i = 0; i < 180 && hitFrame === -1; i += 1) {
      stepWith(match, planA, planB);
      if (match.lastHitAtFrame === match.frame) break;
    }
  }
  return { scene: name === 'end' ? 'end' : 'play' };
}
