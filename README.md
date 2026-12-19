# Filter Lab

[Open Filter Lab](https://filters.mvaneijgen.nl/) to try live SVG effects on HTML text, images, shapes and sections.

## Try a halftone shadow

1. Edit the text or drop an image on the canvas. Images stay in the browser.
2. Select **Halftone** and **Shadow**. Change dot size, spacing and angle. The controls keep each dot within its grid cell.
3. Move the shadow with Offset X and Y. Choose Pulse for a loop or Grow and Shrink for one pass. Replay restarts the motion.
4. Choose **Get code**, enter your selector and copy the snippet into your HTML once outside the filtered element.

The snippet contains CSS and inline SVG. No scripts or external libraries required. Animated exports include a static version for reduced motion. A content security policy must allow inline styles and, for halftone, data images.

Each filter follows visible pixels. An opaque section casts a rectangular shadow. An existing `::before` or `::after` needs visible content. For a pseudo-element on an image, target a wrapper. Check ancestor overflow if a shadow gets clipped. Large animated areas can be expensive to render.

## Development

Serve the repository root with `python3 -m http.server 8172 --bind 127.0.0.1` and open [localhost](http://127.0.0.1:8172/). Run `node --test` with Node.js 24. GitHub Pages serves the root of `main`.

## Credits

[Manrope](assets/manrope.txt) and [Shrikhand](assets/shrikhand.txt) are licensed under the SIL Open Font License. [Sample landscape](https://images.unsplash.com/photo-1464822759023-fed622ff2c3b) from Unsplash. Inspired by [SVG Filter Maker](https://svgfm.chriskirknielsen.com/) and [Intro to SVG Filters](https://www.youtube.com/watch?v=u2YCNFbIBt0).
