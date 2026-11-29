// The match: two fighters, rounds, timer, hit resolution, particles, hitstop,
// screen shake and KO slow-mo. One fixed step (1/60 s) per call, fully
// deterministic from its seed.
import {
  ARENA_LEFT, ARENA_RIGHT, FIGHTERS, GROUND_Y, MAX_HEALTH, MAX_METER,
  PHASE_FIGHT, PHASE_INTRO, PHASE_MATCH_END, PHASE_ROUND_END, PHASE_TITLE,
  ROUND_SECONDS, ROUNDS_TO_WIN, STATE_BLOCK, STATE_KO, STATE_WIN,
  VIEW_WIDTH,
} from './config.js';
import { Fighter } from './fighter.js';
import { makeRng, rngFloat, rngInt } from './random.js';
import { sfx } from './audio.js';

const STEP = 1 / 60;

export class Match {
  constructor(seed = 1) {
    this.seed = seed;
    this.rng = makeRng(seed);
    this.fighters = [
      new Fighter(FIGHTERS[0], 0, VIEW_WIDTH * 0.13),
      new Fighter(FIGHTERS[1], 1, VIEW_WIDTH * 0.87),
    ];
    this.phase = PHASE_TITLE;
    this.phaseFrame = 0;
    this.frame = 0;
    this.round = 1;
    this.timerFrames = ROUND_SECONDS * 60;
    this.announce = '';
    this.announceFrame = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.slowmo = 0;
    this.particles = [];
    this.floaters = [];
    this.winner = null;
    this.roundWinner = null;
    this.lastHitAtFrame = -1;
    this.timeScale = 1;
    this.torchFlicker = 0;
  }

  resetMatch() {
    this.fighters[0].roundsWon = 0;
    this.fighters[1].roundsWon = 0;
    this.round = 1;
    this.winner = null;
    this.startRound();
  }

  startRound() {
    this.fighters[0].reset(VIEW_WIDTH * 0.32);
    this.fighters[1].reset(VIEW_WIDTH * 0.68);
    this.phase = PHASE_INTRO;
    this.phaseFrame = 0;
    this.timerFrames = ROUND_SECONDS * 60;
    this.announce = this.round === 1 ? 'ROUND 1' : `ROUND ${this.round}`;
    this.announceFrame = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.slowmo = 0;
    this.timeScale = 1;
    this.particles = [];
    this.floaters = [];
    this.roundWinner = null;
  }

  startMatch() {
    this.resetMatch();
    sfx.bell();
  }

  /** Spawn a burst of hit sparks at (x, y) in the defender's accent colour. */
  sparks(x, y, color, count, power = 1) {
    for (let i = 0; i < count; i += 1) {
      const angle = this.rng() * Math.PI * 2;
      const speed = rngFloat(this.rng, 2, 7) * power;
      this.particles.push({
        kind: 'spark',
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1,
        life: rngInt(this.rng, 8, 16),
        maxLife: 16,
        color,
        size: rngFloat(this.rng, 2, 4.5),
      });
    }
  }

  dust(x, y, count = 6) {
    for (let i = 0; i < count; i += 1) {
      this.particles.push({
        kind: 'dust',
        x: x + rngFloat(this.rng, -14, 14),
        y: y - rngFloat(this.rng, 0, 4),
        vx: rngFloat(this.rng, -1.5, 1.5),
        vy: rngFloat(this.rng, -1.6, -0.2),
        life: rngInt(this.rng, 12, 22),
        maxLife: 22,
        color: '#b9a68a',
        size: rngFloat(this.rng, 3, 7),
      });
    }
  }

  floater(x, y, text, color) {
    this.floaters.push({ x, y, text, color, life: 45, maxLife: 45 });
  }

  /** Resolve one attacker's active hitbox against the defender. */
  resolveHit(attacker, defender) {
    const box = attacker.attackBox();
    if (!box || !attacker.attack || attacker.attack.hitDone) return;
    const body = defender.bodyBox();
    const overlap = box.x < body.x + body.w && box.x + box.w > body.x
      && box.y < body.y + body.h && box.y + box.h > body.y;
    if (!overlap || defender.state === STATE_KO) return;
    attacker.attack.hitDone = true;
    const move = attacker.attack.move;
    const facingAttacker = defender.facing === -Math.sign(defender.x - attacker.x) || defender.x === attacker.x;
    const blocked = defender.state === STATE_BLOCK && defender.onGround && facingAttacker;
    const dmg = move.damage + (attacker.attack.name === 'punch' ? attacker.def.punchDamage - 5 : attacker.attack.name === 'kick' ? attacker.def.kickDamage - 9 : 0);
    const dealt = defender.takeHit(move, dmg, blocked);
    attacker.meter = Math.min(MAX_METER, attacker.meter + move.meter);
    const hx = defender.facing === 1 ? body.x : body.x + body.w;
    const hy = body.y + body.h * 0.45;
    if (blocked) {
      this.sparks(hx, hy, '#9fd8ff', 8, 0.7);
      this.hitstop = 3;
      this.shake = 3;
      sfx.block();
      defender.vx = defender.facing * -2;
    } else {
      this.sparks(hx, hy, attacker.def.accent, 16, 1.4);
      this.sparks(hx, hy, '#ffffff', 6, 1);
      this.floater(hx, hy - 30, `-${dealt}`, '#ffffff');
      this.hitstop = move.damage >= 14 ? 8 : 5;
      this.shake = move.damage >= 14 ? 10 : 6;
      defender.vx = attacker.facing * move.knockback;
      if (attacker.attack.name === 'kick') sfx.kick();
      else if (attacker.attack.name === 'special') sfx.special();
      else sfx.punch();
      this.lastHitAtFrame = this.frame;
    }
    if (defender.health <= 0) this.endRound(attacker, defender);
  }

  endRound(winner, loser) {
    this.roundWinner = winner;
    winner.roundsWon += 1;
    loser.setState(STATE_KO);
    this.phase = PHASE_ROUND_END;
    this.phaseFrame = 0;
    this.announce = 'K.O.!';
    this.announceFrame = 0;
    this.slowmo = 90;
    this.timeScale = 0.3;
    this.shake = 14;
    this.sparks(loser.x, loser.y - 120, '#ffffff', 30, 2);
    sfx.ko();
  }

  endRoundTimeout() {
    const [a, b] = this.fighters;
    if (a.health === b.health) {
      this.announce = 'DRAW';
      this.announceFrame = 0;
      this.phase = PHASE_ROUND_END;
      this.phaseFrame = 0;
      this.roundWinner = null;
      return;
    }
    const winner = a.health > b.health ? a : b;
    const loser = winner === a ? b : a;
    this.endRound(winner, loser);
    this.announce = 'TIME UP';
  }

  /** One fixed step. `keys` is [p1Keys, p2Keys]; each may be null (no input). */
  step(keys) {
    this.frame += 1;
    this.phaseFrame += 1;
    this.announceFrame += 1;
    this.torchFlicker += 1;

    // Hitstop freezes the fighters but particles keep sparkling.
    if (this.hitstop > 0) {
      this.hitstop -= 1;
      this.updateParticles();
      return;
    }

    if (this.slowmo > 0) {
      this.slowmo -= 1;
      if (this.slowmo === 0) this.timeScale = 1;
    }

    const [a, b] = this.fighters;
    a.facing = a.x <= b.x ? 1 : -1;
    b.facing = b.x <= a.x ? 1 : -1;

    if (this.phase === PHASE_TITLE) {
      // Idle demo: fighters bob on stage behind the title.
      a.step({ left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false }, false);
      b.step({ left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false }, false);
      this.updateParticles();
      return;
    }

    if (this.phase === PHASE_INTRO) {
      if (this.phaseFrame === 55) {
        this.announce = 'FIGHT!';
        this.announceFrame = 0;
        sfx.bell();
      }
      if (this.phaseFrame >= 80) {
        this.phase = PHASE_FIGHT;
        this.phaseFrame = 0;
      }
      this.updateParticles();
      return;
    }

    if (this.phase === PHASE_ROUND_END) {
      a.step({ left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false }, false);
      b.step({ left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false }, false);
      this.updateParticles();
      if (this.phaseFrame >= 150) {
        if (this.roundWinner && this.roundWinner.roundsWon >= ROUNDS_TO_WIN) {
          this.winner = this.roundWinner;
          this.winner.setState(STATE_WIN);
          this.phase = PHASE_MATCH_END;
          this.phaseFrame = 0;
          this.announce = `${this.winner.def.name} WINS!`;
          this.announceFrame = 0;
          sfx.roundWin();
        } else {
          this.round += 1;
          this.startRound();
        }
      }
      return;
    }

    if (this.phase === PHASE_MATCH_END) {
      this.updateParticles();
      return;
    }

    // PHASE_FIGHT
    if (this.timerFrames > 0) this.timerFrames -= 1;
    if (this.timerFrames <= 0) {
      this.endRoundTimeout();
      return;
    }

    const canAct = true;
    a.step(keys[0] || { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false }, canAct);
    b.step(keys[1] || { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false }, canAct);

    // Push overlapping bodies apart.
    const overlap = (a.width + b.width) / 2 - Math.abs(a.x - b.x);
    if (overlap > 0 && a.onGround && b.onGround) {
      const push = overlap / 2;
      const dir = a.x < b.x ? -1 : 1;
      a.x = Math.max(ARENA_LEFT + a.width / 2, a.x + dir * push);
      b.x = Math.min(ARENA_RIGHT - b.width / 2, b.x - dir * push);
    }

    this.resolveHit(a, b);
    if (this.phase !== PHASE_FIGHT) return;
    this.resolveHit(b, a);

    // Landing dust.
    for (const f of this.fighters) {
      if (f.onGround && f.vy === 0 && f.stateFrame === 1 && f.state === 'walk') this.dust(f.x, GROUND_Y, 1);
    }
    this.updateParticles();
  }

  updateParticles() {
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.kind === 'spark' ? 0.25 : -0.02;
      p.life -= 1;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) {
      f.y -= 1.2;
      f.life -= 1;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - 0.6);
  }

  get timerSeconds() {
    return Math.max(0, Math.ceil(this.timerFrames / 60));
  }

  /** Debug / play-test snapshot, also used by the screenshot driver. */
  snapshot() {
    return {
      phase: this.phase,
      frame: this.frame,
      round: this.round,
      timer: this.timerSeconds,
      announce: this.announce,
      p1: { name: this.fighters[0].def.name, hp: this.fighters[0].health, meter: Math.round(this.fighters[0].meter), wins: this.fighters[0].roundsWon, state: this.fighters[0].state, x: Math.round(this.fighters[0].x) },
      p2: { name: this.fighters[1].def.name, hp: this.fighters[1].health, meter: Math.round(this.fighters[1].meter), wins: this.fighters[1].roundsWon, state: this.fighters[1].state, x: Math.round(this.fighters[1].x) },
      winner: this.winner ? this.winner.def.name : null,
    };
  }
}
