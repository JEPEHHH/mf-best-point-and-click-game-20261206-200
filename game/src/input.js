// Pointer input only — this is a point-and-click game, no keyboard steering.
// A pointer down inside a hotspot triggers it; a pointer down anywhere during a
// dialogue or on title/finished advances the dialogue or screen.

import { HOTSPOT } from './world.js';

/** The interactive regions, in scene coordinates. */
const REGIONS = {
  [HOTSPOT.MEET]: { x: 0, y: 0, w: 80, h: 80 },
  [HOTSPOT.TABLE]: { x: 0, y: 0, w: 200, h: 80 },
  [HOTSPOT.SHELF]: { x: 0, y: 0, w: 180, h: 100 },
  [HOTSPOT.WINDOW]: { x: 0, y: 0, w: 200, h: 260 },
};

const SCALE = 1;

export function createInput(canvas) {
  let hover = null;

  function locateHotspot(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = (clientX - rect.left) / rect.width * 1280;
    const y = (clientY - rect.top) / rect.height * 640;

    // Check against each hotspot region (positions updated each frame by the renderer)
    // Window: (160, 80) to (360, 340)
    if (x >= 160 && x <= 360 && y >= 80 && y <= 340) return HOTSPOT.WINDOW;
    // Shelf: (1040, 220) to (1220, 320)
    if (x >= 1040 && x <= 1220 && y >= 220 && y <= 320) return HOTSPOT.SHELF;
    // Table: (440, 360) to (640, 440)
    if (x >= 440 && x <= 640 && y >= 360 && y <= 440) return HOTSPOT.TABLE;
    // Keeper: (560, 220) to (640, 300)
    if (x >= 560 && x <= 640 && y >= 220 && y <= 300) return HOTSPOT.MEET;
    return null;
  }

  function pointerMove(clientX, clientY) {
    hover = locateHotspot(clientX, clientY);
  }

  function pointerDown(clientX, clientY) {
    const hit = locateHotspot(clientX, clientY);
    if (hit) {
      canvas.style.cursor = 'pointer';
    } else {
      canvas.style.cursor = 'default';
    }
    return hit;
  }

  canvas.addEventListener('pointermove', (event) => {
    pointerMove(event.clientX, event.clientY);
  });
  canvas.addEventListener('pointerdown', (event) => {
    pointerDown(event.clientX, event.clientY);
  });

  return {
    /** The hotspot id currently under the pointer, or null. */
    hover() {
      return hover;
    },
    /** Run on each frame to update cursor style from current hover. */
    updateCursor() {
      canvas.style.cursor = hover ? 'pointer' : 'default';
    },
  };
}
