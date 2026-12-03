# Sprite Inspiration

A little browser tool that makes random 8x8 pixel art sprites to give you ideas when you're stuck. It fills a 10x10 grid with 100 sprites at a time. Each sprite gets an outline and a 4 colour palette.

No install, no libraries, just open the html file.
![A 10x10 grid of random 8x8 pixel art sprites](screenshot.png)


## Features

- **Regenerate** the whole grid with the button or the Space key
- **Symmetry options**: mirror sprites horizontally, vertically, both, or make them fully random
- **Palettes**: random colours, 23 preset 4 colour palettes (mostly Game Boy style ones from Lospec), or a mix of both
- **Enlarged view**: click a sprite to see it bigger and see which palette it uses
- **Reroll colours** on a sprite without changing its shape
- **Lock** sprites you like (shift+click or the Lock button) so they stay when you regenerate
- **Save PNGs**: a single sprite at 8px or 256px, or the whole grid as a 320x320 sprite sheet with a see-through background

## How to use

1. Download or clone the repo
2. Keep `sprite_generator.html`, `sprite_generator.css` and `sprite_generator.js` in the same folder
3. Open `sprite_generator.html` in any browser

```
git clone <your-repo-url>
cd sprite-generator
```

Then double-click `sprite_generator.html`.

## Controls

| Action | How |
| --- | --- |
| New grid | Regenerate button or Space |
| Enlarge a sprite | Click it |
| Lock / unlock a sprite | Shift+click it, or Lock in the enlarged view |
| New colours for one sprite | Reroll colours in the enlarged view |
| Close the enlarged view | Close button, Esc, or click outside it |
| Save the grid | Save grid PNG |

Colours are picked separately from the shape, which is why you can reroll colours and keep the shape. For preset palettes the 4 colours get sorted from dark to light: darkest is the outline, then shade, body, and the lightest is the accent.
