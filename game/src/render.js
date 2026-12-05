// Drawing only: the world's state in, pixels out. The 1280x640 scene is scaled to fit the window
// and centred, the margin filled with the backdrop colour. Flat shapes and canvas text for the HUD
// and the dialogue panel. Text that holds a number is rebuilt only when the number changes.
import { FIELD, PALETTE, FONT } from './config.js';
import { HOTSPOT, ITEMS } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_OPENING = 'opening';
export const SCREEN_PLAY = 'play';
export const SCREEN_DIALOGUE = 'dialogue';
export const SCREEN_FINISHED = 'finished';

/** The dialogue panel: where the line and the prompt live. */
const DIALOGUE_PANEL = { x: 40, y: 470, width: 620, height: 150 };
const DIALOGUE_LINE = { x: 70, y: 500, size: 22 };
const DIALOGUE_PROMPT = { x: 70, y: 560, size: 18 };

/** Hotspot label position offsets, relative to each hotspot's centre. */
const LABEL_OFFSET = { x: 0, y: -38 };

/** The inventory strip along the bottom edge. */
const INVENTORY = { x: 640, y: 600, slot: 70, gap: 8 };

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const bestLabel = (value) => `Best: ${value}`;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, shadow) {
    const font = `${size}px ${FONT}`;
    context.font = font;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    if (shadow) {
      context.fillStyle = shadow;
      context.fillText(value, x + 1, y + 1);
    }
    context.fillStyle = color;
    context.fillText(value, x, y);
  }

  function drawBackground() {
    // Sky
    context.fillStyle = PALETTE.sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Ground / floor
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.height - 120, FIELD.width, 120);
    // Wall
    context.fillStyle = PALETTE.wall;
    context.fillRect(0, 0, FIELD.width, FIELD.height - 120);
    // Baseboard trim
    context.fillStyle = PALETTE.trim;
    context.fillRect(0, FIELD.height - 128, FIELD.width, 8);
  }

  function drawWindow() {
    // Window on the back wall
    const cx = 240, cy = 200, w = 180, h = 240;
    // Frame
    context.fillStyle = PALETTE.windowFrame;
    context.fillRect(cx - 12, cy - 12, w + 24, h + 24);
    // Glass
    context.fillStyle = PALETTE.window;
    context.fillRect(cx, cy, w, h);
    // Cross panes
    context.strokeStyle = PALETTE.windowFrame;
    context.lineWidth = 6;
    context.beginPath();
    context.moveTo(cx + w / 2, cy);
    context.lineTo(cx + w / 2, cy + h);
    context.moveTo(cx, cy + h / 2);
    context.lineTo(cx + w, cy + h / 2);
    context.stroke();
    // Curtains suggestion
    context.fillStyle = PALETTE.trim;
    context.fillRect(cx, cy, 8, h);
    context.fillRect(cx + w - 8, cy, 8, h);
    // Label
    text('Window', cx + w / 2, cy + h + 30, 16, PALETTE.textShadow, 'center', PALETTE.text);
    text('Window', cx + w / 2, cy + h + 28, 16, PALETTE.text, 'center');
  }

  function drawTable(centerX, centerY, hover) {
    // Table
    const tw = 200, th = 14, tl = 80;
    context.fillStyle = PALETTE.table;
    context.fillRect(centerX - tl / 2, centerY + th / 2 - 2, tl, 4);
    context.fillRect(centerX + tl / 2 - 2, centerY + th / 2 - 2, 4, th);
    context.fillStyle = PALETTE.tableTop;
    context.fillRect(centerX - tw / 2, centerY - th / 2, tw, th);
    // Items on table when available
    if (hover) {
      // Draw letter and candle
      context.fillStyle = PALETTE.highlight;
      context.fillRect(centerX - 30, centerY - 18, 28, 20);
      context.fillStyle = PALETTE.text;
      text('Letter', centerX - 16, centerY - 4, 12, PALETTE.textShadow, 'center', PALETTE.text);
      text('Letter', centerX - 16, centerY - 6, 12, PALETTE.text, 'center');
    } else {
      context.fillStyle = '#6a4a2e';
      context.fillRect(centerX - 2, centerY - 14, 4, 10);
      context.fillStyle = PALETTE.highlight;
      context.fillRect(centerX + 10, centerY - 16, 20, 14);
    }
    // Label
    text('Desk', centerX, centerY + th / 2 + 24, 14, PALETTE.textShadow, 'center', PALETTE.text);
    text('Desk', centerX, centerY + th / 2 + 22, 14, PALETTE.text, 'center');
  }

  function drawShelf(centerX, centerY, hover) {
    // Bookshelf
    const sw = 200, sh = 180;
    context.fillStyle = PALETTE.trim;
    context.fillRect(centerX - sw / 2, centerY - sh / 2, sw, sh);
    // Shelves
    context.fillStyle = '#5a4a3a';
    const shelfY = [centerY - 90, centerY - 30, centerY + 30];
    for (const y of shelfY) {
      context.fillRect(centerX - sw / 2 + 8, y, sw - 16, 6);
    }
    // Books on shelves
    const bookColors = [PALETTE.book, '#6a5a4a', '#3a5a6a', '#5a4a6a'];
    for (let s = 0; s < shelfY.length; s += 1) {
      const y = shelfY[s];
      let x = centerX - sw / 2 + 14;
      const booksOnShelf = 4 + (s % 3);
      for (let b = 0; b < booksOnShelf && x < centerX + sw / 2 - 14; b += 1) {
        const bw = 14 + ((s * 7 + b * 3) % 10);
        context.fillStyle = bookColors[(s + b) % bookColors.length];
        context.fillRect(x, y - 38, bw, 38);
        context.fillStyle = PALETTE.bookSpine;
        context.fillRect(x, y - 38, 2, 38);
        x += bw + 3;
      }
    }
    // Plant at top
    if (hover) {
      context.fillStyle = PALETTE.highlight;
      context.beginPath();
      context.arc(centerX + 50, centerY - 110, 16, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.plant;
      context.beginPath();
      context.arc(centerX + 50, centerY - 110, 10, 0, Math.PI * 2);
      context.fill();
    } else {
      context.fillStyle = '#3a5a3a';
      context.beginPath();
      context.arc(centerX + 50, centerY - 110, 14, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = PALETTE.plant;
      context.beginPath();
      context.arc(centerX + 50, centerY - 110, 8, 0, Math.PI * 2);
      context.fill();
    }
    // Label
    text('Bookshelf', centerX, centerY + sh / 2 + 24, 14, PALETTE.textShadow, 'center', PALETTE.text);
    text('Bookshelf', centerX, centerY + sh / 2 + 22, 14, PALETTE.text, 'center');
  }

  function drawCharacter(centerX, centerY, hover) {
    // A bookish character behind the desk
    const bodyY = centerY + 40;
    // Body
    context.fillStyle = PALETTE.character;
    context.fillRect(centerX - 20, bodyY - 20, 40, 50);
    // Clothes
    context.fillStyle = PALETTE.characterClothes;
    context.fillRect(centerX - 18, bodyY - 10, 36, 40);
    // Head
    context.fillStyle = PALETTE.character;
    context.beginPath();
    context.arc(centerX, bodyY - 30, 18, 0, Math.PI * 2);
    context.fill();
    // Hair
    context.fillStyle = '#3a2a1a';
    context.beginPath();
    context.arc(centerX, bodyY - 34, 18, Math.PI, 2 * Math.PI);
    context.fill();
    // Eyes
    context.fillStyle = PALETTE.text;
    context.fillRect(centerX - 7, bodyY - 32, 3, 3);
    context.fillRect(centerX + 4, bodyY - 32, 3, 3);
    // Arms
    context.fillStyle = PALETTE.characterClothes;
    context.fillRect(centerX - 24, bodyY, 6, 30);
    context.fillRect(centerX + 18, bodyY, 6, 30);
    // Label
    text('The Keeper', centerX, bodyY + 60, 14, PALETTE.textShadow, 'center', PALETTE.text);
    text('The Keeper', centerX, bodyY + 58, 14, PALETTE.text, 'center');
  }

  function drawHotspot(id, cx, cy, hover) {
    // A spot of light on the hotspot indicating it's clickable
    context.fillStyle = hover ? PALETTE.spotHover : PALETTE.spot;
    context.beginPath();
    context.arc(cx, cy, 10, 0, Math.PI * 2);
    context.fill();
    // Pulsing ring when hover
    if (hover) {
      context.strokeStyle = PALETTE.spotHover;
      context.lineWidth = 2;
      context.globalAlpha = 0.4;
      context.beginPath();
      context.arc(cx, cy, 18, 0, Math.PI * 2);
      context.stroke();
      context.globalAlpha = 1;
    }
    // Label
    text(id === HOTSPOT.MEET ? 'Keeper' : id === HOTSPOT.TABLE ? 'Desk' : id === HOTSPOT.SHELF ? 'Shelf' : 'Window',
      cx, cy + LABEL_OFFSET.y + (id === HOTSPOT.MEET ? 8 : 0),
      12, PALETTE.textShadow, 'center', PALETTE.text);
    text(id === HOTSPOT.MEET ? 'Keeper' : id === HOTSPOT.TABLE ? 'Desk' : id === HOTSPOT.SHELF ? 'Shelf' : 'Window',
      cx, cy + LABEL_OFFSET.y + (id === HOTSPOT.MEET ? 6 : -2),
      12, PALETTE.text, 'center');
  }

  function drawInventory(inventory, hoverSlot) {
    // Inventory strip
    context.fillStyle = PALETTE.panel;
    context.fillRect(INVENTORY.x - 20, INVENTORY.y - INVENTORY.slot / 2 - 10, INVENTORY.slot * INVENTORY_SLOTS + INVENTORY.gap * (INVENTORY_SLOTS - 1) + 40, INVENTORY.slot + 20);
    context.strokeStyle = PALETTE.panelBorder;
    context.lineWidth = 2;
    context.strokeRect(INVENTORY.x - 20, INVENTORY.y - INVENTORY.slot / 2 - 10, INVENTORY.slot * INVENTORY_SLOTS + INVENTORY.gap * (INVENTORY_SLOTS - 1) + 40, INVENTORY.slot + 20);

    for (let i = 0; i < INVENTORY_SLOTS; i += 1) {
      const x = INVENTORY.x + i * (INVENTORY.slot + INVENTORY.gap);
      const y = INVENTORY.y;
      // Slot background
      context.fillStyle = i < inventory.length ? PALETTE.highlight : PALETTE.panel;
      context.fillRect(x - INVENTORY.slot / 2, y - INVENTORY.slot / 2, INVENTORY.slot, INVENTORY.slot);
      context.strokeStyle = PALETTE.panelBorder;
      context.strokeRect(x - INVENTORY.slot / 2, y - INVENTORY.slot / 2, INVENTORY.slot, INVENTORY.slot);

      if (i < inventory.length) {
        const itemId = inventory[i];
        const item = ITEMS[itemId];
        // Item icon
        context.fillStyle = itemId === 'letter' ? PALETTE.highlight : '#8a7a5a';
        context.fillRect(x - 8, y - 12, 16, 24);
        context.fillStyle = PALETTE.text;
        text(item.short, x, y + 4, 14, PALETTE.textShadow, 'center', PALETTE.text);
        text(item.short, x, y + 2, 14, PALETTE.text, 'center');
      }
    }
    // Label
    text('Inventory', INVENTORY.x + (INVENTORY.slot * INVENTORY_SLOTS + INVENTORY.gap * (INVENTORY_SLOTS - 1)) / 2, INVENTORY.y + INVENTORY.slot / 2 + 20, 14, PALETTE.textShadow, 'center', PALETTE.text);
    text('Inventory', INVENTORY.x + (INVENTORY.slot * INVENTORY_SLOTS + INVENTORY.gap * (INVENTORY_SLOTS - 1)) / 2, INVENTORY.y + INVENTORY.slot / 2 + 18, 14, PALETTE.text, 'center');
  }

  function drawDialogue(dialogue, index, total, prompt) {
    if (!dialogue) return;
    // Panel
    context.fillStyle = PALETTE.panel;
    context.fillRect(DIALOGUE_PANEL.x, DIALOGUE_PANEL.y, DIALOGUE_PANEL.width, DIALOGUE_PANEL.height);
    context.strokeStyle = PALETTE.panelBorder;
    context.lineWidth = 2;
    context.strokeRect(DIALOGUE_PANEL.x, DIALOGUE_PANEL.y, DIALOGUE_PANEL.width, DIALOGUE_PANEL.height);

    // Title "Dialogue"
    text('Dialogue', DIALOGUE_PANEL.x + 20, DIALOGUE_PANEL.y + 20, 16, PALETTE.textShadow, 'left', PALETTE.text);
    text('Dialogue', DIALOGUE_PANEL.x + 20, DIALOGUE_PANEL.y + 18, 16, PALETTE.text, 'left');

    // Current line
    const line = dialogue[index];
    if (line) {
      text(line.text, DIALOGUE_LINE.x, DIALOGUE_LINE.y, DIALOGUE_LINE.size, PALETTE.textShadow, 'left', PALETTE.text);
      text(line.text, DIALOGUE_LINE.x, DIALOGUE_LINE.y, DIALOGUE_LINE.size, PALETTE.text, 'left');
    }

    // Progress indicator
    text(`${index + 1} / ${total}`, DIALOGUE_PANEL.x + DIALOGUE_PANEL.width - 50, DIALOGUE_PANEL.y + 20, 14, PALETTE.textShadow, 'right', PALETTE.text);
    text(`${index + 1} / ${total}`, DIALOGUE_PANEL.x + DIALOGUE_PANEL.width - 50, DIALOGUE_PANEL.y + 18, 14, PALETTE.text, 'right');

    // Prompt
    text(prompt, DIALOGUE_PROMPT.x, DIALOGUE_PROMPT.y, DIALOGUE_PROMPT.size, PALETTE.textShadow, 'left', PALETTE.text);
    text(prompt, DIALOGUE_PROMPT.x, DIALOGUE_PROMPT.y, DIALOGUE_PROMPT.size, PALETTE.text, 'left');
  }

  function drawOpeningScreen(timer) {
    // Opening screen with introductory text and countdown
    // Overlay
    context.fillStyle = 'rgba(0, 0, 0, 0.3)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    // Panel
    const panelW = 560, panelH = 200;
    const px = (FIELD.width - panelW) / 2, py = (FIELD.height - panelH) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(px, py, panelW, panelH);
    context.strokeStyle = PALETTE.panelBorder;
    context.lineWidth = 2;
    context.strokeRect(px, py, panelW, panelH);

    // Title
    text('Welcome', FIELD.width / 2, py + 60, 32, PALETTE.textShadow, 'center', PALETTE.text);
    text('Welcome', FIELD.width / 2, py + 58, 32, PALETTE.text, 'center');

    // Introductory text
    text('You arrive at a quiet study. Someone is waiting inside.', FIELD.width / 2, py + 100, 18, PALETTE.textShadow, 'center', PALETTE.text);
    text('You arrive at a quiet study. Someone is waiting inside.', FIELD.width / 2, py + 98, 18, PALETTE.text, 'center');

    // Countdown
    if (timer > 0) {
      text(`The door will open in ${Math.ceil(timer)}...`, FIELD.width / 2, py + 140, 16, PALETTE.textShadow, 'center', PALETTE.text);
      text(`The door will open in ${Math.ceil(timer)}...`, FIELD.width / 2, py + 138, 16, PALETTE.text, 'center');
    }
  }

  function drawFinishedScreen() {
    // Overlay
    context.fillStyle = 'rgba(0, 0, 0, 0.4)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    // Panel
    const panelW = 500, panelH = 180;
    const px = (FIELD.width - panelW) / 2, py = (FIELD.height - panelH) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(px, py, panelW, panelH);
    context.strokeStyle = PALETTE.panelBorder;
    context.lineWidth = 2;
    context.strokeRect(px, py, panelW, panelH);

    text('Finished', FIELD.width / 2, py + 50, 28, PALETTE.textShadow, 'center', PALETTE.text);
    text('Finished', FIELD.width / 2, py + 48, 28, PALETTE.text, 'center');

    text('You\'ve completed your visit.', FIELD.width / 2, py + 90, 16, PALETTE.textShadow, 'center', PALETTE.text);
    text('You\'ve completed your visit.', FIELD.width / 2, py + 88, 16, PALETTE.text, 'center');

    text('Click or press Space to restart.', FIELD.width / 2, py + 125, 14, PALETTE.textShadow, 'center', PALETTE.text);
    text('Click or press Space to restart.', FIELD.width / 2, py + 123, 14, PALETTE.text, 'center');
  }

  /**
   * Paint one frame: the scene, then the overlay for the current screen.
   */
  function draw(state, screen, hotspotHover, inventoryHover, dialogue, dialogueIndex, dialogueTotal, openingTimer) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = '#1a1a2a';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    drawBackground();
    drawWindow();

    // Position hotspots
    const tablePos = { x: FIELD.width / 2, y: FIELD.height / 2 + 40 };
    const shelfPos = { x: FIELD.width - 160, y: FIELD.height / 2 - 60 };
    const keeperPos = { x: FIELD.width / 2, y: FIELD.height / 2 - 60 };

    drawTable(tablePos.x, tablePos.y, hotspotHover === HOTSPOT.TABLE);
    drawShelf(shelfPos.x, shelfPos.y, hotspotHover === HOTSPOT.SHELF);
    drawCharacter(keeperPos.x, keeperPos.y, hotspotHover === HOTSPOT.MEET);

    // Draw hotspot markers
    drawHotspot(HOTSPOT.TABLE, tablePos.x, tablePos.y, hotspotHover === HOTSPOT.TABLE);
    drawHotspot(HOTSPOT.SHELF, shelfPos.x, shelfPos.y, hotspotHover === HOTSPOT.SHELF);
    drawHotspot(HOTSPOT.MEET, keeperPos.x, keeperPos.y, hotspotHover === HOTSPOT.MEET);

    drawInventory(state.inventory, inventoryHover);

    if (screen === SCREEN_TITLE) {
      // Title screen
      context.fillStyle = 'rgba(0, 0, 0, 0.6)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);

      const panelW = 500, panelH = 220;
      const px = (FIELD.width - panelW) / 2, py = (FIELD.height - panelH) / 2 - 20;
      context.fillStyle = PALETTE.panel;
      context.fillRect(px, py, panelW, panelH);
      context.strokeStyle = PALETTE.panelBorder;
      context.lineWidth = 2;
      context.strokeRect(px, py, panelW, panelH);

      text('The Study', FIELD.width / 2, py + 50, 36, PALETTE.textShadow, 'center', PALETTE.text);
      text('The Study', FIELD.width / 2, py + 48, 36, PALETTE.text, 'center');

      text('A point-and-click adventure', FIELD.width / 2, py + 95, 18, PALETTE.textShadow, 'center', PALETTE.text);
      text('A point-and-click adventure', FIELD.width / 2, py + 93, 18, PALETTE.text, 'center');

      text('Click or press Space to begin', FIELD.width / 2, py + 150, 16, PALETTE.textShadow, 'center', PALETTE.text);
      text('Click or press Space to begin', FIELD.width / 2, py + 148, 16, PALETTE.text, 'center');
    } else if (screen === SCREEN_OPENING) {
      drawOpeningScreen(openingTimer);
    } else if (screen === SCREEN_DIALOGUE) {
      drawDialogue(dialogue, dialogueIndex, dialogueTotal,
        dialogueIndex < dialogueTotal - 1 ? 'Click or press Space for more' : 'Click or press Space to continue');
    } else if (screen === SCREEN_FINISHED) {
      drawFinishedScreen();
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
