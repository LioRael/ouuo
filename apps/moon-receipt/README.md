# Moon Receipt

A late-night shopping receipt on a black table. Drag either edge inward with a mouse or one finger, then pull outward. Try reading the third line again.

![A line of light in the folded receipt](../../docs/media/moon-receipt.webp)

## Play locally

From the workspace root, run `pnpm install --frozen-lockfile`, then choose an entry.

- `pnpm --filter @ouuo/web dev` serves the collection at [localhost:5173/moon-receipt/](http://localhost:5173/moon-receipt/).
- `pnpm --filter @ouuo/moon-receipt dev` serves the standalone exhibit at [localhost:5178](http://localhost:5178/).
- `pnpm build:pages` builds the gallery and the standalone exhibit under `dist/moon-receipt/`.

Use a browser with WebGL 2 enabled. The back link uses the collection root or the configured `VITE_HOME_URL` for standalone hosting.

## Controls

- Drag far enough and release to hold the fold, or reverse direction in one gesture. Escape during a drag, pointer cancellation and focus loss discard the current gesture.
- Tab to the fold control and press Space or Enter. Press R or use Reset to restore the original print. No state is saved on reload.
- UI SDK tracks the pointer with `bindDrag`. The instruction and reset buttons also work through `window.ouuoAgent`. Three.js updates the mesh and shadow outside React, stopping when the sheet settles. Reduced motion skips settling.

Run `pnpm exec playwright test tests/moon-receipt.spec.ts` for the collection flows.

The receipt uses Latin subsets of IBM Plex Mono (500, 700) and IBM Plex Sans Condensed (700) from Fontsource, distributed under the [SIL Open Font License](src/fonts/OFL.txt). The paper, texture, print and lighting are generated locally.
