// Every tuning number and colour in one place. The playfield is a fixed 1280x640 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 640 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many frames a dialogue hold waits before auto-advancing, when auto-advance is on. */
export const DIALOGUE_HOLD = 5;

/** The inventory slot count: every entry shows two objects. */
export const INVENTORY_SLOTS = 2;

/** Seconds before the opening dialogue times out and the game moves on. */
export const OPENING_TIMEOUT = 6;

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'point-click.best';

export const PALETTE = {
  sky: '#9ba8c7',
  ground: '#cdd4de',
  wall: '#e6e1d3',
  trim: '#9a8c76',
  table: '#7a5a3e',
  tableTop: '#9c7a56',
  book: '#4a5a7c',
  bookSpine: '#2c3a5c',
  plant: '#5a7c4a',
  window: '#b8d4e8',
  windowFrame: '#8a7a6a',
  character: '#8a4a3a',
  characterClothes: '#3a4a6a',
  spot: '#3a8a5a',
  spotHover: '#5aaa7a',
  text: '#2a2a2a',
  textShadow: '#ffffff',
  panel: '#f2ede4',
  panelBorder: '#9a8c76',
  highlight: '#d4a84a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
