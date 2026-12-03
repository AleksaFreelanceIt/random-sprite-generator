const SPRITE_SIZE = 8; // sprites are 8x8
const GRID_COUNT = 10; // 10x10 grid
const PIXEL_SIZE = 8; // how big each pixel is in the grid
const TILE_SIZE = SPRITE_SIZE * PIXEL_SIZE;
const GAP = 8;
const OUTLINE = -1;

// stuff on the page
const gridCanvas = document.getElementById('grid');
const gridContext = gridCanvas.getContext('2d');
const bigView = document.getElementById('popup');
const bigCanvas = document.getElementById('bigCanvas');
const bigContext = bigCanvas.getContext('2d');
const paletteNameText = document.getElementById('paletteName');
const lockButton = document.getElementById('lockButton');
const mirrorHorizontalBox = document.getElementById('mirrorHorizontal');
const mirrorVerticalBox = document.getElementById('mirrorVertical');
const fullyRandomBox = document.getElementById('fullyRandom');
const paletteChoice = document.getElementById('paletteChoice');

// random numbers (mulberry32, so seeds give the same result)
function seededRandom(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function newSeed() {
  return Math.floor(Math.random() * 4294967296);
}

// making the sprite shapes
// edges get less pixels than the middle
const columnFillChance = [0.25, 0.45, 0.6, 0.7];

function emptyShape() {
  let shape = [];
  for (let y = 0; y < SPRITE_SIZE; y++) {
    let row = [];
    for (let x = 0; x < SPRITE_SIZE; x++) {
      row.push(0);
    }
    shape.push(row);
  }
  return shape;
}

function countFilled(shape) {
  let count = 0;
  for (let y = 0; y < SPRITE_SIZE; y++) {
    for (let x = 0; x < SPRITE_SIZE; x++) {
      if (shape[y][x] > 0) {
        count++;
      }
    }
  }
  return count;
}

function isFilled(shape, x, y) {
  if (x < 0 || y < 0 || x >= SPRITE_SIZE || y >= SPRITE_SIZE) {
    return false;
  }
  return shape[y][x] > 0;
}

function hasFilledNeighbour(shape, x, y) {
  return isFilled(shape, x - 1, y) || isFilled(shape, x + 1, y) || isFilled(shape, x, y - 1) || isFilled(shape, x, y + 1);
}

// mostly body colour, some shade and accent
function pickPixelColour(random) {
  let roll = random();
  if (roll < 0.7) {
    return 1;
  }
  if (roll < 0.9) {
    return 2;
  }
  return 3;
}

// if both mirrors are off its fully random
function makeShape(seed, mirrorLeftRight, mirrorTopBottom) {
  let random = seededRandom(seed);
  let fullyRandom = !mirrorLeftRight && !mirrorTopBottom;
  let half = SPRITE_SIZE / 2;
  let last = SPRITE_SIZE - 1;

  // how much of the sprite to fill in before mirroring
  let columns = SPRITE_SIZE;
  if (mirrorLeftRight) {
    columns = half;
  }
  let rows = SPRITE_SIZE;
  if (mirrorTopBottom) {
    rows = half;
  }

  for (let attempt = 0; attempt < 50; attempt++) {
    let shape = emptyShape();

    // fill in the part we dont mirror
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        let chance;
        if (fullyRandom) {
          chance = 0.5;
        } else {
          chance = columnFillChance[Math.min(x, last - x)];
        }
        if (random() < chance) {
          shape[y][x] = pickPixelColour(random);
        }
      }
    }

    // copy it to the other side(s)
    if (mirrorLeftRight) {
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < half; x++) {
          shape[y][last - x] = shape[y][x];
        }
      }
    }
    if (mirrorTopBottom) {
      for (let y = 0; y < half; y++) {
        for (let x = 0; x < SPRITE_SIZE; x++) {
          shape[last - y][x] = shape[y][x];
        }
      }
    }

    // get rid of single pixels floating on their own
    let lonelyPixels = [];
    for (let y = 0; y < SPRITE_SIZE; y++) {
      for (let x = 0; x < SPRITE_SIZE; x++) {
        if (shape[y][x] > 0 && !hasFilledNeighbour(shape, x, y)) {
          lonelyPixels.push({ x: x, y: y });
        }
      }
    }
    for (let i = 0; i < lonelyPixels.length; i++) {
      shape[lonelyPixels[i].y][lonelyPixels[i].x] = 0;
    }

    // try again if theres barely anything or its too full
    let filled = countFilled(shape);
    if (filled < 10 || filled > 48) {
      continue;
    }

    // add the outline around everything
    for (let y = 0; y < SPRITE_SIZE; y++) {
      for (let x = 0; x < SPRITE_SIZE; x++) {
        if (shape[y][x] === 0 && hasFilledNeighbour(shape, x, y)) {
          shape[y][x] = OUTLINE;
        }
      }
    }
    return shape;
  }

  // if nothing worked after 50 tries just use the next seed
  return makeShape(seed + 1, mirrorLeftRight, mirrorTopBottom);
}

// colours
function hsl(hue, saturation, lightness) {
  hue = ((hue % 360) + 360) % 360;
  if (lightness < 0) {
    lightness = 0;
  }
  if (lightness > 100) {
    lightness = 100;
  }
  return 'hsl(' + hue + ', ' + saturation + '%, ' + lightness + '%)';
}

// 4 colour palettes, mostly game boy style ones from lospec
const PRESET_PALETTES = [
  { name: 'Game Boy (DMG)',   colors: ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'] },
  { name: 'Game Boy Pocket',  colors: ['#000000', '#555555', '#aaaaaa', '#ffffff'] },
  { name: 'Kirokaze GB',      colors: ['#332c50', '#46878f', '#94e344', '#e2f3e4'] },
  { name: 'Ice Cream GB',     colors: ['#7c3f58', '#eb6b6f', '#f9a875', '#fff6d3'] },
  { name: 'AYY4',             colors: ['#00303b', '#ff7777', '#ffce96', '#f1f2da'] },
  { name: 'Rustic GB',        colors: ['#2c2137', '#764462', '#a96868', '#edb4a1'] },
  { name: 'Mist GB',          colors: ['#2d1b00', '#1e606e', '#5ab9a8', '#c4f0c2'] },
  { name: 'Lava GB',          colors: ['#051f39', '#4a2480', '#c53a9d', '#ff8e80'] },
  { name: 'Hollow',           colors: ['#0f0f1b', '#565a75', '#c6b7be', '#fafbf6'] },
  { name: 'Blk Aqu4',         colors: ['#002b59', '#005f8c', '#00b9be', '#9ff4e5'] },
  { name: 'Spacehaze',        colors: ['#0b0630', '#6b1fb1', '#cc3495', '#f8e3c4'] },
  { name: 'CGA 1 (high)',     colors: ['#000000', '#ff55ff', '#55ffff', '#ffffff'] },
  { name: 'CGA 0 (high)',     colors: ['#000000', '#ff5555', '#55ff55', '#ffff55'] },
  { name: '2-bit Demichrome', colors: ['#211e20', '#555568', '#a0a08b', '#e9efec'] },
  { name: 'Coldfire GB',      colors: ['#46425e', '#5b768d', '#d17c7c', '#f6c6a8'] },
  { name: 'Moonlight GB',     colors: ['#0f052d', '#203671', '#36868f', '#5fc75d'] },
  { name: 'Gold GB',          colors: ['#210b1b', '#4d222c', '#9d654c', '#cfab51'] },
  { name: 'Bittersweet',      colors: ['#282328', '#545c7e', '#c56981', '#a3a29a'] },
  { name: 'Crimson',          colors: ['#1b0326', '#7a1c4b', '#ba5044', '#eff9d6'] },
  { name: 'Purple Dawn',      colors: ['#001b2e', '#2d757e', '#9a7bbc', '#eefded'] },
  { name: 'Andrade GB',       colors: ['#202020', '#5e6745', '#aeba89', '#e3eec0'] },
  { name: 'Autumn Chill',     colors: ['#2c1e74', '#c23a73', '#d58863', '#dad3af'] },
  { name: 'Pokemon SGB',      colors: ['#181010', '#84739c', '#f7b58c', '#ffefff'] },
];

function brightness(hex) {
  let red = parseInt(hex.substring(1, 3), 16);
  let green = parseInt(hex.substring(3, 5), 16);
  let blue = parseInt(hex.substring(5, 7), 16);
  return 0.299 * red + 0.587 * green + 0.114 * blue;
}

function makePalette(seed) {
  let random = seededRandom(seed);
  let choice = paletteChoice.value;

  let usePreset = false;
  if (choice === 'presets') {
    usePreset = true;
  } else if (choice === 'mixed' && random() < 0.5) {
    usePreset = true;
  }

  if (usePreset) {
    let preset = PRESET_PALETTES[Math.floor(random() * PRESET_PALETTES.length)];
    // sort dark to light: darkest is the outline, lightest is the accent
    let colours = preset.colors.slice();
    colours.sort(function (a, b) {
      return brightness(a) - brightness(b);
    });
    let palette = {};
    palette.name = preset.name;
    palette[OUTLINE] = colours[0];
    palette[2] = colours[1];
    palette[1] = colours[2];
    palette[3] = colours[3];
    return palette;
  }

  let hue = random() * 360;
  let saturation = 50 + random() * 35;
  let lightness = 45 + random() * 15;
  let accentShift;
  if (random() < 0.5) {
    accentShift = 180;
  } else if (random() < 0.5) {
    accentShift = 40;
  } else {
    accentShift = -40;
  }

  let palette = {};
  palette.name = 'Random';
  palette[1] = hsl(hue, saturation, lightness); // body
  palette[2] = hsl(hue, saturation, lightness - 18); // shade
  palette[3] = hsl(hue + accentShift, 70, 65); // accent
  palette[OUTLINE] = hsl(hue, 35, 12); // outline
  return palette;
}

// sprites
function makeSprite() {
  let sprite = {};
  sprite.shapeSeed = newSeed();
  sprite.colourSeed = newSeed();
  sprite.shape = makeShape(sprite.shapeSeed, mirrorHorizontalBox.checked, mirrorVerticalBox.checked);
  sprite.palette = makePalette(sprite.colourSeed);
  sprite.locked = false;
  return sprite;
}

function newColours(sprite) {
  sprite.colourSeed = newSeed();
  sprite.palette = makePalette(sprite.colourSeed);
}

let sprites = [];
for (let i = 0; i < GRID_COUNT * GRID_COUNT; i++) {
  sprites.push(makeSprite());
}

// drawing
function drawSprite(context, sprite, left, top, pixelSize) {
  for (let y = 0; y < SPRITE_SIZE; y++) {
    for (let x = 0; x < SPRITE_SIZE; x++) {
      let value = sprite.shape[y][x];
      if (value === 0) {
        continue;
      }
      context.fillStyle = sprite.palette[value];
      context.fillRect(left + x * pixelSize, top + y * pixelSize, pixelSize, pixelSize);
    }
  }
}

const GRID_WIDTH = GRID_COUNT * TILE_SIZE + (GRID_COUNT + 1) * GAP;
gridCanvas.width = GRID_WIDTH;
gridCanvas.height = GRID_WIDTH;

function tilePosition(index) {
  let column = index % GRID_COUNT;
  let row = Math.floor(index / GRID_COUNT);
  return {
    x: GAP + column * (TILE_SIZE + GAP),
    y: GAP + row * (TILE_SIZE + GAP),
  };
}

function getCssColour(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function drawGrid() {
  let backgroundColour = getCssColour('--background');
  let tileColour = getCssColour('--tile');
  let lockColour = getCssColour('--orange');

  gridContext.fillStyle = backgroundColour;
  gridContext.fillRect(0, 0, GRID_WIDTH, GRID_WIDTH);

  for (let i = 0; i < sprites.length; i++) {
    let sprite = sprites[i];
    let position = tilePosition(i);
    gridContext.fillStyle = tileColour;
    gridContext.fillRect(position.x, position.y, TILE_SIZE, TILE_SIZE);
    drawSprite(gridContext, sprite, position.x, position.y, PIXEL_SIZE);
    if (sprite.locked) {
      gridContext.strokeStyle = lockColour;
      gridContext.lineWidth = 3;
      gridContext.strokeRect(position.x - 2.5, position.y - 2.5, TILE_SIZE + 5, TILE_SIZE + 5);
    }
  }
}

// saving pngs
function downloadCanvas(canvas, fileName) {
  canvas.toBlob(function (blob) {
    let url = URL.createObjectURL(blob);
    let link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }, 'image/png');
}

function saveSprite(sprite, pixelSize) {
  let canvas = document.createElement('canvas');
  canvas.width = SPRITE_SIZE * pixelSize;
  canvas.height = SPRITE_SIZE * pixelSize;
  drawSprite(canvas.getContext('2d'), sprite, 0, 0, pixelSize);
  downloadCanvas(canvas, 'sprite-' + sprite.shapeSeed + '-' + sprite.colourSeed + '-' + canvas.width + 'px.png');
}

function saveGrid() {
  let pixelSize = 4;
  let spriteWidth = SPRITE_SIZE * pixelSize;
  let canvas = document.createElement('canvas');
  // no gaps and see-through background so it works as a sprite sheet
  canvas.width = GRID_COUNT * spriteWidth;
  canvas.height = GRID_COUNT * spriteWidth;
  let context = canvas.getContext('2d');
  for (let i = 0; i < sprites.length; i++) {
    let column = i % GRID_COUNT;
    let row = Math.floor(i / GRID_COUNT);
    drawSprite(context, sprites[i], column * spriteWidth, row * spriteWidth, pixelSize);
  }
  downloadCanvas(canvas, 'sprite-sheet.png');
}

// buttons
function regenerate() {
  for (let i = 0; i < sprites.length; i++) {
    if (!sprites[i].locked) {
      sprites[i] = makeSprite();
    }
  }
  drawGrid();
}

document.getElementById('regenerateButton').addEventListener('click', regenerate);
document.getElementById('saveGridButton').addEventListener('click', saveGrid);

// enlarged view
let currentSprite = null;

function drawBigView() {
  bigContext.clearRect(0, 0, bigCanvas.width, bigCanvas.height);
  drawSprite(bigContext, currentSprite, 0, 0, bigCanvas.width / SPRITE_SIZE);
  if (currentSprite.locked) {
    lockButton.textContent = 'Unlock';
  } else {
    lockButton.textContent = 'Lock';
  }
  paletteNameText.textContent = 'Palette: ' + currentSprite.palette.name;
}

function openBigView(sprite) {
  currentSprite = sprite;
  drawBigView();
  bigView.classList.add('open');
}

function closeBigView() {
  bigView.classList.remove('open');
  currentSprite = null;
}

lockButton.addEventListener('click', function () {
  currentSprite.locked = !currentSprite.locked;
  drawBigView();
  drawGrid();
});

document.getElementById('recolourButton').addEventListener('click', function () {
  newColours(currentSprite);
  drawBigView();
  drawGrid();
});

document.getElementById('saveBigButton').addEventListener('click', function () {
  saveSprite(currentSprite, 32);
});

document.getElementById('saveSmallButton').addEventListener('click', function () {
  saveSprite(currentSprite, 1);
});

document.getElementById('closeButton').addEventListener('click', closeBigView);

// clicking the dark area around the sprite closes it too
bigView.addEventListener('click', function (event) {
  if (event.target === bigView) {
    closeBigView();
  }
});

// clicking on the grid
gridCanvas.addEventListener('click', function (event) {
  let rect = gridCanvas.getBoundingClientRect();
  // the canvas can be shrunk on small screens so scale the mouse position back up
  let mouseX = (event.clientX - rect.left) * (gridCanvas.width / rect.width);
  let mouseY = (event.clientY - rect.top) * (gridCanvas.height / rect.height);
  let column = Math.floor((mouseX - GAP / 2) / (TILE_SIZE + GAP));
  let row = Math.floor((mouseY - GAP / 2) / (TILE_SIZE + GAP));
  if (column < 0 || row < 0 || column >= GRID_COUNT || row >= GRID_COUNT) {
    return;
  }

  let sprite = sprites[row * GRID_COUNT + column];
  if (event.shiftKey) {
    sprite.locked = !sprite.locked;
    drawGrid();
  } else {
    openBigView(sprite);
  }
});

// mirror checkboxes - fully random turns off the mirrors, and one box is always ticked
function onMirrorBoxChange(event) {
  let box = event.target;
  if (box === fullyRandomBox) {
    if (fullyRandomBox.checked) {
      mirrorHorizontalBox.checked = false;
      mirrorVerticalBox.checked = false;
    } else if (!mirrorHorizontalBox.checked && !mirrorVerticalBox.checked) {
      mirrorHorizontalBox.checked = true;
    }
  } else {
    if (box.checked) {
      fullyRandomBox.checked = false;
    } else if (!mirrorHorizontalBox.checked && !mirrorVerticalBox.checked) {
      fullyRandomBox.checked = true;
    }
  }
  regenerate();
}

mirrorHorizontalBox.addEventListener('change', onMirrorBoxChange);
mirrorVerticalBox.addEventListener('change', onMirrorBoxChange);
fullyRandomBox.addEventListener('change', onMirrorBoxChange);

// palette dropdown - recolours unlocked sprites but keeps the shapes
paletteChoice.addEventListener('change', function () {
  for (let i = 0; i < sprites.length; i++) {
    if (!sprites[i].locked) {
      newColours(sprites[i]);
    }
  }
  drawGrid();
  paletteChoice.blur(); // otherwise space opens the dropdown again
});

// keyboard
document.addEventListener('keydown', function (event) {
  if (bigView.classList.contains('open')) {
    if (event.key === 'Escape') {
      closeBigView();
    }
    return;
  }
  if (event.code === 'Space') {
    event.preventDefault();
    regenerate();
  }
});

drawGrid();
