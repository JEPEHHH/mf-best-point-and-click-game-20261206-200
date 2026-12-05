// Game logic worker: runs the world step on an interval and reports events back to the main thread.
// This runs independently of the page's rAF / setInterval throttling, so the opening timer
// and other time-based logic progress even when the tab is backgrounded.

import { createWorld } from './world.js';
import { STEP } from './config.js';

const world = createWorld(12345);

// Fixed-step loop, independent of the page.
setInterval(() => {
  const events = world.step(STEP);
  self.postMessage({ events, state: world.state });
}, 1000 / 60);
