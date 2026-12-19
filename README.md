# Filter Lab

[Open Filter Lab](https://filters.mvaneijgen.nl/) to try live SVG and PixiJS effects animated with GSAP on HTML text, images, shapes and sections.

Dark mode is the default. The sun or moon in the toolbar changes the theme. Your browser remembers the choice. Choosing a canvas swatch keeps that background independent of the interface.

## Try a halftone shadow

1. Edit the text or drop an image on the canvas. Images stay in the browser.
2. Select **Halftone** and **Shadow**. Change dot size, spacing and angle. The controls keep each dot within its grid cell.
3. Move the shadow with Offset X and Y. Choose **Pulse** for a loop or **Grow** or **Shrink** for one pass. Pick a GSAP ease and use **Replay** to restart the animation.
4. Choose **Get code**, enter your selector and paste the snippet into your page outside the filtered element. Place it after the element if you use a script.

## Choose a renderer

**SVG** applies a filter to live HTML, including visible `::before` and `::after` content. Static SVG snippets use inline SVG and CSS alone. Allow inline styles and, for halftone tiles, data images in your content security policy.

**PixiJS** renders the same six presets with WebGL shaders. It captures the element as a texture and draws a canvas over it. The original stays in the document for layout and accessibility. Use same-origin or CORS-enabled images. The snapshot can miss changes to interactive content, and shader results can differ from SVG. Use SVG for pseudo-elements. The playground switches back to SVG if WebGL is unavailable.

**Animation** uses GSAP for both renderers. Controls exports respect reduced motion. **Include library scripts** adds pinned jsDelivr URLs for GSAP when animated and for PixiJS and html-to-image when using WebGL. Uncheck it if your page already loads the required globals (`gsap`, `PIXI`, `htmlToImage`). Allow the included scripts in your site's content security policy.

Each filter follows visible pixels. An opaque section casts a rectangular shadow. An existing `::before` or `::after` needs visible content. For a pseudo-element on an image, target a wrapper. Check ancestor overflow if a shadow gets clipped. Large animated areas can be expensive to render.

## Advanced mode

Advanced edits SVG. Return to Controls to resume PixiJS. Numeric filter keyframes in supported `<animate>` tags run through GSAP in the preview and export. Custom CSS animations and unsupported SVG timing such as event triggers use browser playback.

1. Start with **Controls**. Choose a preset and adjust the sliders. **Advanced** opens the generated code or restores your last edited draft for that preset.
2. Open **Values** to expand a filter step. Drag a dotted label horizontally, move the slider, or enter an exact number. Hold **Shift** during a drag for finer control. **+ Attribute** adds optional settings. **Code** edits the same draft directly.
3. Choose **Add SVG primitive** to append a step. Try adding `feGaussianBlur` after Halftone and changing `stdDeviation` to `0.6`. Use **Tile** to change the pattern inside `feImage`. Export embeds the tile.
4. Use **CSS** to change selectors, add hover effects or write keyframes. The generated animation starter disables its filter for reduced motion. You can edit that rule.
5. Open **HTML** to try your own markup. The preview runs in a sandbox with scripts and external requests blocked. Use **Get code** to copy the filter and optionally your custom HTML.

Values reads the active source file, including hand-written filter steps. Lists such as animation keyframes and matrices expand into individual numbers. Use Code to change units, edit complex expressions, remove attributes or rearrange steps.

Edits save in local browser storage, separately for each effect. Slider settings and source can diverge. **From controls** replaces the current draft with the slider version. **New** starts with a single neutral offset. Both commands ask before replacing saved work. Copy code to keep additional versions.

## Development

Serve the repository root with `python3 -m http.server 8172 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8172/). Run `node --test` with Node.js 24. GitHub Pages serves the root of `main`.

The playground serves local builds of GSAP, PixiJS, html-to-image and the optional [CodeMirror](https://codemirror.net/) editor. PixiJS and html-to-image load on demand. After changing dependencies or the editor, run `npm ci`, `npm run build` and `npm test`. Keep the script URLs in exports in sync with the installed versions. Commit updated bundles and license notices in `assets/`.

## Credits

[Manrope](assets/manrope.txt) and [Shrikhand](assets/shrikhand.txt) are licensed under the SIL Open Font License. [Sample landscape](https://images.unsplash.com/photo-1464822759023-fed622ff2c3b) from Unsplash. Inspired by [SVG Filter Maker](https://svgfm.chriskirknielsen.com/) and [Intro to SVG Filters](https://www.youtube.com/watch?v=u2YCNFbIBt0).
