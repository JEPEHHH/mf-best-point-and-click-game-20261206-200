// The game's rules and state, with no drawing and no browser in it: the scene's hotspots, the
// inventory, the dialogue and the world clock. step() advances one fixed step and returns what
// happened as bit flags, so the caller can react without the world knowing about screens or sound.
// Nothing here allocates after createWorld returns.

import { FIELD, STEP, DIALOGUE_HOLD, INVENTORY_SLOTS, OPENING_TIMEOUT, BEST_KEY } from './config.js';

export const EVENT_DIALOGUE = 1;
export const EVENT_HOTSPOT = 2;
export const EVENT_OPENING = 4;
export const EVENT_NEXT = 8;

/** A hotspot's id, used by the dialogue and the inventory lookup. */
export const HOTSPOT = {
  MEET: 'meet',
  TABLE: 'table',
  SHELF: 'shelf',
  WINDOW: 'window',
};

/** A dialogue line: what is said and what (if anything) the player gets from it. */
export function createLine(text, give) {
  return { text, give: give ?? null };
}

/** The dialogue tree: what happens when a hotspot is used, keyed by hotspot id then by what the
 * player has. Each entry is a line or a short list of lines. A line whose give is a string names an
 * item the player picks up; a line whose text starts with ">>" is a command the world runs (here, the
 * only command opens the ending).
 */
export const DIALOGUE = {
  [HOTSPOT.MEET]: [
    createLine('Ah, you\'re here. Come in, come in — mind the step.'),
    createLine('I\'ve been expecting someone. Would you like to see the study?', { give: 'invitation' }),
  ],
  [HOTSPOT.TABLE]: (has) => {
    if (has.invitation) {
      return [
        createLine('The desk is set. A letter, a candle and a small wooden box.'),
        createLine('Take the letter?'),
      ];
    }
    return [createLine('The desk is bare. A single drawer stands open.')];
  },
  [HOTSPOT.SHELF]: (has) => {
    if (has.invitation) {
      return [
        createLine('Rows of books, spines cracked from use.'),
        createLine('A green plant reaches toward the window.'),
        createLine('The lower shelf holds a brass key.'),
      ];
    }
    return [createLine('Books you haven\'t read yet.')];
  },
  [HOTSPOT.WINDOW]: (has) => {
    if (has.invitation && has.letter) {
      return [
        createLine('The courtyard is quiet. A single bird circles the tower.'),
        createLine('You have everything you came for.'),
        createLine('>>finish'),
      ];
    }
    if (has.invitation) {
      return [createLine('Rain in the courtyard. You\'ll want to come back after Collect the letter.')];
    }
    return [createLine('A window onto the courtyard. Something waits on the far side.')];
  },
};

/** The two items a valid entry shows in its inventory strip. */
export const ITEMS = {
  letter: { name: 'Letter', short: 'L' },
  key: { name: 'Brass key', short: 'K' },
};

/** The ending lines, shown once the player has finished. */
export const ENDING = [
  'You found what you came for.',
  'The door behind you is open. Go on.',
];

/** Build the world. `seed` fixes the dialogue order so a screenshot scene is repeatable. */
export function createWorld(seed) {
  let rng = seed >>> 0;
  const next = () => {
    rng = (rng * 1664525 + 1013904223) >>> 0;
    return rng / 4294967296;
  };
  // Shuffle the hotspot click order once so the opening runs the same way every time for a given seed.
  const order = [HOTSPOT.MEET, HOTSPOT.TABLE, HOTSPOT.SHELF, HOTSPOT.WINDOW];
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }

  const state = {
    hotspotOrder: order,
    hotspotIndex: 0,
    dialogue: null,
    dialogueIndex: 0,
    dialogueHold: 0,
    inventory: [],
    has: {},
    opened: false,
    finished: false,
    openingTimer: OPENING_TIMEOUT,
    best: 0,
  };

  function reset() {
    state.hotspotIndex = 0;
    state.dialogue = null;
    state.dialogueIndex = 0;
    state.dialogueHold = 0;
    state.inventory = [];
    state.has = {};
    state.opened = false;
    state.finished = false;
    state.openingTimer = OPENING_TIMEOUT;
  }

  function readBest() {
    try {
      return Number.parseInt(globalThis.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
    } catch {
      return 0;
    }
  }

  function saveBest(value) {
    try {
      globalThis.localStorage.setItem(BEST_KEY, String(value));
    } catch {
      // Storage can be off (private windows): the best then lasts this visit only.
    }
  }

  function takeItem(id) {
    if (state.inventory.length >= INVENTORY_SLOTS) return false;
    if (state.has[id]) return false;
    state.has[id] = true;
    state.inventory.push(id);
    return true;
  }

  function useHotspot(id) {
    if (state.finished) return EVENT_NEXT;
    const lines = typeof DIALOGUE[id] === 'function' ? DIALOGUE[id](state.has) : DIALOGUE[id];
    if (!Array.isArray(lines) || lines.length === 0) return 0;
    state.dialogue = lines;
    state.dialogueIndex = 0;
    state.dialogueHold = DIALOGUE_HOLD;
    // Auto-take the first give, if any.
    const first = lines[0];
    if (first.give && typeof first.give === 'string') takeItem(first.give);
    // If the line is a command, run it.
    if (first.text && first.text.startsWith('>>')) {
      if (first.text === '>>finish') {
        state.finished = true;
        state.opened = true;
        const best = readBest();
        if (1 > best) {
          saveBest(1);
          state.best = 1;
        }
        return EVENT_NEXT | EVENT_OPENING;
      }
    }
    return EVENT_DIALOGUE | EVENT_HOTSPOT;
  }

  function advance() {
    if (!state.dialogue) return 0;
    state.dialogueIndex += 1;
    if (state.dialogueIndex >= state.dialogue.length) {
      state.dialogue = null;
      state.dialogueIndex = 0;
      return EVENT_NEXT;
    }
    state.dialogueHold = DIALOGUE_HOLD;
    const line = state.dialogue[state.dialogueIndex];
    if (line.give && typeof line.give === 'string') takeItem(line.give);
    if (line.text && line.text.startsWith('>>')) {
      if (line.text === '>>finish') {
        state.finished = true;
        state.opened = true;
        const best = readBest();
        if (1 > best) {
          saveBest(1);
          state.best = 1;
        }
        return EVENT_NEXT | EVENT_OPENING;
      }
    }
    return EVENT_DIALOGUE;
  }

  /** One fixed step. */
  function step(dt) {
    let events = 0;
    if (state.finished) return EVENT_NEXT;
    if (state.openingTimer > 0) {
      state.openingTimer -= dt;
      if (state.openingTimer <= 0) {
        // Time out the opening and show the first hotspot's dialogue.
        state.openingTimer = 0;
        const id = state.hotspotOrder[0];
        useHotspot(id);
        return EVENT_DIALOGUE | EVENT_OPENING;
      }
    }
    if (state.dialogue && state.dialogueHold > 0) {
      state.dialogueHold -= dt;
      if (state.dialogueHold <= 0) {
        events = advance();
      }
    }
    return events;
  }

  reset();
  state.best = readBest();
  return { state, reset, takeItem, useHotspot, step, readBest, saveBest };
}
