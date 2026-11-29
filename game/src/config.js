// Tunables for SPARK CLASH: stage size, physics, fighters and their moves.
// One file, one job: every number the fight balances on lives here.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const GROUND_Y = 600;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const GRAVITY = 0.7;
export const WALK_SPEED = 3.4;
export const JUMP_SPEED = 13.5;
export const ROUND_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const SPECIAL_METER_COST = 50;

// Phases of a match.
export const PHASE_TITLE = 'title';
export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

// Fighter states.
export const STATE_IDLE = 'idle';
export const STATE_WALK = 'walk';
export const STATE_JUMP = 'jump';
export const STATE_BLOCK = 'block';
export const STATE_PUNCH = 'punch';
export const STATE_KICK = 'kick';
export const STATE_SPECIAL = 'special';
export const STATE_HIT = 'hit';
export const STATE_BLOCKSTUN = 'blockstun';
export const STATE_KO = 'ko';
export const STATE_WIN = 'win';

// Move data: startup / active / recovery frames, reach in px, damage, stun, knockback.
export const MOVES = {
  punch: { startup: 4, active: 3, recovery: 8, range: 82, damage: 5, hitstun: 13, blockstun: 8, knockback: 3.5, meter: 7, lunge: 0 },
  kick: { startup: 8, active: 4, recovery: 15, range: 112, damage: 9, hitstun: 17, blockstun: 11, knockback: 6.5, meter: 10, lunge: 0 },
  special: { startup: 12, active: 6, recovery: 20, range: 158, damage: 14, hitstun: 24, blockstun: 15, knockback: 11, meter: -50, lunge: 7 },
};

// The two fighters. Original characters, invented for this game.
export const FIGHTERS = [
  {
    id: 'ember',
    name: 'EMBER',
    title: 'The Furnace Brawler',
    body: '#e8491d',
    dark: '#8f1d05',
    light: '#ff9a3d',
    accent: '#ffc93d',
    skin: '#f2b27d',
    hair: '#ff5a1f',
    pants: '#3a2a1e',
    glove: '#ffd23d',
    boot: '#5a1f08',
    height: 196,
    width: 66,
    speed: 3.6,
    jump: 13.8,
    punchDamage: 6,
    kickDamage: 9,
    blurb: 'A furnace stoker who fights like a bellows: short, hot, relentless.',
  },
  {
    id: 'volt',
    name: 'VOLT',
    title: 'The Storm Duelist',
    body: '#1d6fe8',
    dark: '#0a2f7d',
    light: '#4db2ff',
    accent: '#ffe94d',
    skin: '#e8c39a',
    hair: '#2f7bff',
    pants: '#16233a',
    glove: '#ffe94d',
    boot: '#0d1b3d',
    height: 202,
    width: 60,
    speed: 3.9,
    jump: 14.2,
    punchDamage: 5,
    kickDamage: 10,
    blurb: 'A lightning rod in human shape. Keeps you at the end of a long boot.',
  },
];

// Keyboard layout, both players on one keyboard.
export const KEYS_P1 = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  punch: 'KeyF',
  kick: 'KeyG',
  special: 'KeyH',
};
export const KEYS_P2 = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  punch: 'Comma',
  kick: 'Period',
  special: 'Slash',
};
