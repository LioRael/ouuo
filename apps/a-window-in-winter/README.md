# A Window in Winter

Drag a finger or mouse across a fogged bus window. Snowy rooftops and warm windows pass behind the glass. Water gathers at the edges of each stroke and runs down as the mist returns.

Run `pnpm --filter @ouuo/a-window-in-winter dev` from the workspace root, or open `/a-window-in-winter/` in the collection. The standalone development port is 5179. The work requires WebGL 2.

Tab to the window. Arrow keys wipe short strokes, Space or Enter sweeps across it, and Escape releases the pointer. Reduced motion keeps the street and beads still while the glass slowly fogs over.

The street panorama in `src/street.jpg` was generated for this piece with OpenAI imagegen. The renderer builds two diffuse versions on load. The moving lamp and railing are procedural. The red and green channels of a pair of WebGL textures store contact depth and fine streaks. Blue stores runoff and alpha stores the live bead heights. Native pointer events preserve pressure samples between animation frames.
