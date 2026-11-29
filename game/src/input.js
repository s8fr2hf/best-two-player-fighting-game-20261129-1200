// Keyboard input: one shared key state, two player mappings, edge-triggered
// presses for attacks and jumps. Also exposes a scripted input source so the
// screenshot scenes can drive a deterministic fight without a keyboard.
import { KEYS_P1, KEYS_P2 } from './config.js';

const held = new Set();
const pressed = new Set();

function codeOf(event) {
  return event.code;
}

export function installKeyboard() {
  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
    pressed.clear();
  });
}

/** Read a player's held keys from the live keyboard. */
export function readPlayerKeys(index) {
  const map = index === 0 ? KEYS_P1 : KEYS_P2;
  return {
    left: held.has(map.left),
    right: held.has(map.right),
    jump: pressed.has(map.jump),
    block: held.has(map.block),
    punch: pressed.has(map.punch),
    kick: pressed.has(map.kick),
    special: pressed.has(map.special),
  };
}

/** Was any of these codes pressed this frame (for menus / restart)? */
export function anyPressed(codes) {
  return codes.some((c) => pressed.has(c));
}

export function wasPressed(code) {
  return pressed.has(code);
}

/** Clear the edge-triggered set at the end of each simulation step. */
export function endFrame() {
  pressed.clear();
}

// ---- scripted input (screenshot mode) ----

/** A scripted input provider: a function (frame, playerIndex) => key state. */
let scripted = null;

export function setScriptedInput(fn) {
  scripted = fn;
}

export function readScriptedKeys(frame, index) {
  if (!scripted) return null;
  return scripted(frame, index);
}
