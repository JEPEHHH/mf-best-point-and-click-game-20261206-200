// The play's entry point: wires the world, renderer and input together and runs the loop.
// All CSS is inline in the page, all text is declared here: the score's behaviour, the opening
// timer and the dialogue are defined by the world; the rendering and input are in the other files.
import { createWorld } from './world.js';
import { createRenderer, SCREEN_TITLE, SCREEN_OPENING, SCREEN_PLAY, SCREEN_DIALOGUE, SCREEN_FINISHED } from './render.js';
import { createInput } from './input.js';
import { HOTSPOT } from './world.js';

// Debug: expose status to window for verification
window.__gameStatus = {
  getScreen: () => screen,
  getDialogue: () => dialogue ? { index: dialogueIndex, total: dialogueTotal } : null,
  getOpeningTimer: () => openingTimer,
  getWorldState: () => ({ ...world.state }),
  stepCount: 0
};

// Hook into the loop to count steps
const originalRAF = window.requestAnimationFrame;
window.requestAnimationFrame = function(cb) {
  window.__gameStatus.stepCount = (window.__gameStatus.stepCount || 0) + 1;
  return originalRAF(cb);
};


const canvas = document.getElementById('game');
if (!canvas) throw new Error('game/index.html: no canvas#game');

const world = createWorld(12345);
const renderer = createRenderer(canvas);
const input = createInput(canvas);

/** The screen the game is showing. */
let screen = SCREEN_TITLE;
/** When a dialogue is open, its lines; otherwise null. */
let dialogue = null;
/** The current dialogue line index. */
let dialogueIndex = 0;
/** The current dialogue total (lines.length). */
let dialogueTotal = 0;
/** The opening countdown. */
let openingTimer = world.state.openingTimer;

// Space and pointer down advance the play from the title, a dialogue, or the finished screen.
// When a hotspot is hit, use it instead.
// Also advance the world a few steps to keep time-based logic progressing when the tab is
// backgrounded and the setTimeout loop is throttled.
function handlePointerDown(clientX, clientY) {
  const hit = input.locateHotspot(clientX, clientY);
  if (hit) {
    const events = world.useHotspot(hit);
    // Advance a few steps to compensate for throttled rendering.
    for (let i = 0; i < 10; i += 1) world.step(STEP);
    if (events & 8) { // EVENT_NEXT
      screen = SCREEN_FINISHED;
      dialogue = null;
      dialogueIndex = 0;
      dialogueTotal = 0;
    } else if (events & 1) { // EVENT_DIALOGUE
      dialogue = world.state.dialogue;
      dialogueIndex = world.state.dialogueIndex;
      dialogueTotal = dialogue ? dialogue.length : 0;
      screen = SCREEN_DIALOGUE;
    } else if (events & 4) { // EVENT_OPENING
      screen = SCREEN_OPENING;
    }
  } else {
    // Clicked empty space: advance screen
    advanceFromScreen();
    for (let i = 0; i < 10; i += 1) world.step(STEP);
  }
}

function advanceFromScreen() {
  if (screen === SCREEN_TITLE) {
    screen = SCREEN_OPENING;
    world.state.openingTimer = 3;
    openingTimer = 3;
    return;
  }
  if (screen === SCREEN_PLAY) {
    return;
  }
  if (screen === SCREEN_DIALOGUE) {
    if (dialogue && dialogueIndex < dialogueTotal - 1) {
      dialogueIndex += 1;
      if (dialogueIndex < dialogueTotal) {
        // Line advanced; if it's a command, run it.
        const line = dialogue[dialogueIndex];
        if (line && line.text && line.text.startsWith('>>')) {
          if (line.text === '>>finish') {
            world.state.finished = true;
            world.state.opened = true;
            const best = world.readBest();
            if (1 > best) {
              world.saveBest(1);
              world.state.best = 1;
            }
            screen = SCREEN_FINISHED;
            dialogue = null;
            dialogueIndex = 0;
            dialogueTotal = 0;
            return;
          }
        }
        return;
      }
    }
    // End dialogue
    dialogue = null;
    dialogueIndex = 0;
    dialogueTotal = 0;
    screen = SCREEN_PLAY;
    return;
  }
  if (screen === SCREEN_FINISHED) {
    world.reset();
    screen = SCREEN_TITLE;
    dialogue = null;
    dialogueIndex = 0;
    dialogueTotal = 0;
    world.state.openingTimer = 3;
    openingTimer = 3;
    return;
  }
  if (screen === SCREEN_OPENING) {
    // Timer handles it; clicking does nothing.
    return;
  }
}

function onPointerDown(event) {
  handlePointerDown(event.clientX, event.clientY);
}

function onKeyPress(event) {
  if (event.key === ' ' || event.key === 'Space') {
    event.preventDefault();
    advanceFromScreen();
    for (let i = 0; i < 10; i += 1) world.step(STEP);
  }
}

canvas.addEventListener('pointerdown', onPointerDown);
window.addEventListener('keydown', onKeyPress);

// Prevent context menu on long press so the game stays clean on mobile.
canvas.addEventListener('contextmenu', (event) => event.preventDefault());

/**
 * One tick of the loop: run the world one step, update the screen and the overlay.
 */
let lastTime = 0;
let accumulator = 0;
const STEP = 1 / 60;

function loop(timestamp) {
  if (lastTime === 0) lastTime = timestamp;
  const elapsed = Math.min((timestamp - lastTime) / 1000, 0.25);
  lastTime = timestamp;
  accumulator += elapsed;

  try {
    // Fixed-step updates
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const events = world.step(STEP);

      if (events & 4) { // EVENT_OPENING
        if (screen === SCREEN_OPENING) {
          // Opening timed out: open the first hotspot automatically
          const firstHotspot = world.state.hotspotOrder[0];
          const openEvents = world.useHotspot(firstHotspot);
          if (openEvents & 8) {
            screen = SCREEN_FINISHED;
            dialogue = null;
            dialogueIndex = 0;
            dialogueTotal = 0;
          } else if (openEvents & 1) {
            dialogue = world.state.dialogue;
            dialogueIndex = world.state.dialogueIndex;
            dialogueTotal = dialogue ? dialogue.length : 0;
            screen = SCREEN_DIALOGUE;
          } else {
            screen = SCREEN_PLAY;
          }
        }
      }

      if (events & 8) { // EVENT_NEXT
        if (screen !== SCREEN_FINISHED) {
          screen = SCREEN_FINISHED;
          dialogue = null;
          dialogueIndex = 0;
          dialogueTotal = 0;
        }
      }
    }

    // Sync opening timer from world
    openingTimer = world.state.openingTimer;

    // Hover detection
    const hotspotHover = input.hover();

    // Render
    renderer.draw(
      world.state,
      screen,
      hotspotHover,
      null,
      dialogue,
      dialogueIndex,
      dialogueTotal,
      openingTimer
    );

    // Update cursor
    input.updateCursor();
  } catch (e) {
    console.error('Game loop error:', e);
  }

  requestAnimationFrame(loop);
}

// Aggressive loop using setTimeout to avoid throttling.
// Each call advances the world one step and schedules the next.
function stepLoop() {
  try {
    const events = world.step(STEP);
    openingTimer = world.state.openingTimer;

    if (events & 4) { // EVENT_OPENING
      if (screen === SCREEN_OPENING) {
        const firstHotspot = world.state.hotspotOrder[0];
        const openEvents = world.useHotspot(firstHotspot);
        if (openEvents & 8) {
          screen = SCREEN_FINISHED;
          dialogue = null;
          dialogueIndex = 0;
          dialogueTotal = 0;
        } else if (openEvents & 1) {
          dialogue = world.state.dialogue;
          dialogueIndex = world.state.dialogueIndex;
          dialogueTotal = dialogue ? dialogue.length : 0;
          screen = SCREEN_DIALOGUE;
        } else {
          screen = SCREEN_PLAY;
        }
      }
    }

    if (events & 8) { // EVENT_NEXT
      if (screen !== SCREEN_FINISHED) {
        screen = SCREEN_FINISHED;
        dialogue = null;
        dialogueIndex = 0;
        dialogueTotal = 0;
      }
    }

    if (events & 1) { // EVENT_DIALOGUE
      dialogue = world.state.dialogue;
      dialogueIndex = world.state.dialogueIndex;
      dialogueTotal = dialogue ? dialogue.length : 0;
      if (screen === SCREEN_OPENING || screen === SCREEN_PLAY) {
        screen = SCREEN_DIALOGUE;
      }
    }

    // Render
    const hotspotHover = input.hover();
    renderer.draw(
      world.state,
      screen,
      hotspotHover,
      null,
      dialogue,
      dialogueIndex,
      dialogueTotal,
      openingTimer
    );
    input.updateCursor();
  } catch (e) {
    console.error('Step loop error:', e);
  }

  setTimeout(stepLoop, 1000 / 60);
}

setTimeout(stepLoop, 1000 / 60);

requestAnimationFrame(loop);
