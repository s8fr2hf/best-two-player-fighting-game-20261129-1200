// One fighter: physics, state machine, attacks and damage. Drawing lives in
// render.js; this file only decides what a fighter is doing.
import {
  ARENA_LEFT, ARENA_RIGHT, GRAVITY, GROUND_Y, MAX_HEALTH, MAX_METER, MOVES,
  STATE_BLOCK, STATE_BLOCKSTUN, STATE_HIT, STATE_IDLE, STATE_JUMP, STATE_KO,
  STATE_KICK, STATE_PUNCH, STATE_SPECIAL, STATE_WALK, STATE_WIN,
} from './config.js';

export class Fighter {
  constructor(def, index, x) {
    this.def = def;
    this.index = index;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = index === 0 ? 1 : -1;
    this.state = STATE_IDLE;
    this.stateFrame = 0;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.roundsWon = 0;
    this.attack = null; // { move, name, hitDone }
    this.onGround = true;
    this.animFrame = 0;
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }
  get busy() {
    return this.state === STATE_PUNCH || this.state === STATE_KICK || this.state === STATE_SPECIAL
      || this.state === STATE_HIT || this.state === STATE_BLOCKSTUN || this.state === STATE_KO;
  }
  get attacking() {
    return this.state === STATE_PUNCH || this.state === STATE_KICK || this.state === STATE_SPECIAL;
  }
  get blocking() { return this.state === STATE_BLOCK; }

  reset(x) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.index === 0 ? 1 : -1;
    this.state = STATE_IDLE;
    this.stateFrame = 0;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.attack = null;
    this.onGround = true;
  }

  setState(state) {
    this.state = state;
    this.stateFrame = 0;
  }

  startAttack(name) {
    const move = MOVES[name];
    this.attack = { move, name, hitDone: false };
    this.setState(name === 'punch' ? STATE_PUNCH : name === 'kick' ? STATE_KICK : STATE_SPECIAL);
    if (name === 'special') {
      this.meter = Math.max(0, this.meter + move.meter);
      this.vx = this.facing * move.lunge;
    }
    return move;
  }

  /** Attack hitbox this frame, or null when the move is not in its active window. */
  attackBox() {
    if (!this.attacking || !this.attack) return null;
    const { move } = this.attack;
    const f = this.stateFrame;
    if (f < move.startup || f >= move.startup + move.active) return null;
    const front = this.x + (this.facing * this.width) / 2;
    const reach = move.range;
    const x1 = this.facing === 1 ? front : front - reach;
    const top = this.state === STATE_KICK ? this.y - 110 : this.y - 150;
    const bottom = this.state === STATE_KICK ? this.y - 30 : this.y - 80;
    return { x: x1, y: top, w: reach, h: bottom - top };
  }

  /** Body box for being hit. Crouching/blocking is a shorter target. */
  bodyBox() {
    const crouch = this.state === STATE_BLOCK;
    const h = crouch ? this.height * 0.72 : this.height;
    return { x: this.x - this.width / 2, y: this.y - h, w: this.width, h };
  }

  takeHit(move, damage, blocked) {
    this.lastHitstun = move.hitstun;
    this.lastBlockstun = move.blockstun;
    if (blocked) {
      this.health = Math.max(0, this.health - 1);
      this.setState(STATE_BLOCKSTUN);
      this.vx = 0;
      return 1;
    }
    this.health = Math.max(0, this.health - damage);
    this.meter = Math.min(MAX_METER, this.meter + 4);
    if (this.health <= 0) {
      this.setState(STATE_KO);
      this.attack = null;
      this.vx = 0;
      return damage;
    }
    this.setState(STATE_HIT);
    this.attack = null;
    return damage;
  }

  /** One fixed step of input + physics. `keys` is the player's key state. */
  step(keys, canAct) {
    this.animFrame += 1;
    this.stateFrame += 1;
    const move = this.attack ? this.attack.move : null;

    // Attack / stun timers run out on their own.
    if (this.attacking && move) {
      const total = move.startup + move.active + move.recovery;
      if (this.stateFrame >= total) {
        this.attack = null;
        this.vx = 0;
        this.setState(STATE_IDLE);
      }
    } else if (this.state === STATE_HIT) {
      if (this.stateFrame >= this.lastHitstun) this.setState(STATE_IDLE);
    } else if (this.state === STATE_BLOCKSTUN) {
      if (this.stateFrame >= this.lastBlockstun) this.setState(STATE_IDLE);
    }

    if (!canAct || this.busy || this.state === STATE_KO || this.state === STATE_WIN) {
      this.applyPhysics();
      return;
    }

    // Blocking: hold block on the ground, facing the opponent.
    if (keys.block && this.onGround) {
      if (this.state !== STATE_BLOCK) this.setState(STATE_BLOCK);
      this.vx = 0;
      this.applyPhysics();
      return;
    }
    if (this.state === STATE_BLOCK) this.setState(STATE_IDLE);

    // Attacks (ground or air).
    if (keys.punch) { this.startAttack('punch'); this.applyPhysics(); return; }
    if (keys.kick) { this.startAttack('kick'); this.applyPhysics(); return; }
    if (keys.special && this.meter >= 50) { this.startAttack('special'); this.applyPhysics(); return; }

    // Jump.
    if (keys.jump && this.onGround) {
      this.vy = -this.def.jump;
      this.onGround = false;
      this.setState(STATE_JUMP);
    }

    // Walk: toward / away is relative to facing, left / right are absolute.
    let dir = 0;
    if (keys.left) dir -= 1;
    if (keys.right) dir += 1;
    if (dir !== 0 && this.onGround) {
      this.vx = dir * this.def.speed;
      if (this.state !== STATE_WALK) this.setState(STATE_WALK);
    } else if (dir !== 0 && !this.onGround) {
      this.vx = dir * this.def.speed * 0.6;
    } else {
      this.vx = 0;
      if (this.onGround && this.state !== STATE_JUMP) this.setState(STATE_IDLE);
    }

    this.applyPhysics();
  }

  applyPhysics() {
    if (!this.onGround) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === STATE_JUMP) this.setState(STATE_IDLE);
      }
    } else if (this.state === STATE_HIT || this.state === STATE_BLOCKSTUN || this.state === STATE_KO) {
      // Knockback slides and decays; walking and idle set vx themselves.
      this.vx *= 0.8;
      if (Math.abs(this.vx) < 0.3) this.vx = 0;
    }
    this.x += this.vx;
    const half = this.width / 2;
    if (this.x < ARENA_LEFT + half) this.x = ARENA_LEFT + half;
    if (this.x > ARENA_RIGHT - half) this.x = ARENA_RIGHT - half;
  }

}
