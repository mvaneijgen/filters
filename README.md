# Filter Lab

[Open Filter Lab](https://filters.mvaneijgen.nl/) to try live SVG effects on HTML text, images, shapes and sections.

Dark mode is the default. The sun or moon in the toolbar changes the theme. Your browser remembers the choice. Choosing a canvas swatch keeps that background independent of the interface.

## Try a halftone shadow

1. Edit the text or drop an image on the canvas. Images stay in the browser.
2. Select **Halftone** and **Shadow**. Change dot size, spacing and angle. The controls keep each dot within its grid cell.
3. Move the shadow with Offset X and Y. Choose Pulse for a loop or Grow and Shrink for one pass. Replay restarts the motion.
4. Choose **Get code**, enter your selector and copy the snippet into your HTML once outside the filtered element.

The snippet contains CSS and inline SVG. No scripts or external libraries required. Animated exports from Controls include a static version for reduced motion. A content security policy must allow inline styles and, for halftone, data images.

Each filter follows visible pixels. An opaque section casts a rectangular shadow. An existing `::before` or `::after` needs visible content. For a pseudo-element on an image, target a wrapper. Check ancestor overflow if a shadow gets clipped. Large animated areas can be expensive to render.

## Advanced mode

1. Start with **Controls**. Choose a preset and adjust the sliders. **Advanced** opens the generated code or restores your last edited draft for that preset.
2. Open **Values** to expand a filter step. Drag a dotted label horizontally, move the slider, or enter an exact number. Hold **Shift** during a drag for finer control. **+ Attribute** adds optional settings. **Code** edits the same draft directly.
3. Choose **Add SVG primitive** to append a step. Try adding `feGaussianBlur` after Halftone and changing `stdDeviation` to `0.6`. Use **Tile** to change the pattern inside `feImage`. Export embeds the tile.
4. Use **CSS** to change selectors, add hover effects or write keyframes. The generated animation starter disables its filter for reduced motion. You can edit that rule.
5. Open **HTML** to try your own markup. The preview runs in a sandbox with scripts and external requests blocked. Use **Get code** to copy the filter and optionally your custom HTML.

Values reads the active source file, including hand-written filter steps. Lists such as animation keyframes and matrices expand into individual numbers. Use Code to change units, edit complex expressions, remove attributes or rearrange steps.

Edits save in local browser storage, separately for each effect. Slider settings and source can diverge. **From controls** replaces the current draft with the slider version. **New** starts with a single neutral offset. Both commands ask before replacing saved work. Copy code to keep additional versions.

## Development

Serve the repository root with `python3 -m http.server 8172 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8172/). Run `node --test` with Node.js 24. GitHub Pages serves the root of `main`.

The optional [CodeMirror](https://codemirror.net/) editor is bundled locally. After changes to `editor.js` or its dependencies, run `npm ci` and `npm run build`. Commit the updated `assets/editor.min.js` and [license notices](assets/editor-licenses.txt).

## Credits

[Manrope](assets/manrope.txt) and [Shrikhand](assets/shrikhand.txt) are licensed under the SIL Open Font License. [Sample landscape](https://images.unsplash.com/photo-1464822759023-fed622ff2c3b) from Unsplash. Inspired by [SVG Filter Maker](https://svgfm.chriskirknielsen.com/) and [Intro to SVG Filters](https://www.youtube.com/watch?v=u2YCNFbIBt0).
