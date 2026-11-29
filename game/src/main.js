// SPARK CLASH — bootstrap and game loop.
// Live play: fixed 60 Hz steps driven by requestAnimationFrame, keyboard input.
// Screenshot mode (?shot=start|play|end&seed=N): the match is stepped
// synchronously to its scene and rendered once, deterministically.
import { PHASE_FIGHT, PHASE_MATCH_END, PHASE_TITLE, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { Match } from './fight.js';
import { render } from './render.js';
import { anyPressed, endFrame, installKeyboard, readPlayerKeys, readScriptedKeys, wasPressed } from './input.js';
import { ensureAudio, sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_WIDTH;
canvas.height = VIEW_HEIGHT;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;
const match = new Match(seed);

// Exposed for play-testing and the screenshot driver.
window.__match = match;
window.__sparkClash = { version: 1, seed, shot: shotName };

function readKeys(frame) {
  const scripted = [readScriptedKeys(frame, 0), readScriptedKeys(frame, 1)];
  if (scripted[0] && scripted[1]) return scripted;
  return [readPlayerKeys(0), readPlayerKeys(1)];
}

if (shotName) {
  // Deterministic screenshot: no audio, no animation loop, one frozen frame.
  const result = stageShot(shotName, match);
  render(ctx, match);
  window.__shotReady = true;
  window.__shot = { scene: result.scene, ...match.snapshot() };
} else {
  installKeyboard();
  let last = performance.now();
  let acc = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(100, now - last);
    last = now;
    acc += dt;

    // Menus.
    if (match.phase === PHASE_TITLE) {
      if (anyPressed(['Enter', 'Space'])) {
        ensureAudio();
        sfx.select();
        match.startMatch();
      }
    } else if (match.phase === PHASE_MATCH_END) {
      if (wasPressed('KeyR')) {
        sfx.select();
        match.startMatch();
      } else if (wasPressed('Enter')) {
        match.phase = PHASE_TITLE;
        match.phaseFrame = 0;
        match.announce = '';
      }
    }
    if (anyPressed(['KeyF', 'KeyG', 'KeyH', 'Comma', 'Period', 'Slash', 'KeyW', 'ArrowUp'])) ensureAudio();

    // Fixed steps (slow-mo stretches real time, not step count).
    let steps = 0;
    while (acc >= 1000 / 60 && steps < 5) {
      acc -= 1000 / 60;
      steps += 1;
      const keys = match.phase === PHASE_FIGHT ? readKeys(match.frame) : [null, null];
      match.step(keys);
      endFrame();
    }
    if (steps === 5) acc = 0;
    render(ctx, match);
  }
  requestAnimationFrame(frame);

  // Keep the tab's title honest about the state for the play-tester.
  setInterval(() => {
    document.title = `SPARK CLASH — ${match.phase} · ${match.fighters[0].health} vs ${match.fighters[1].health}`;
  }, 500);
}
