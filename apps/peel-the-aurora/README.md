# Peel the Aurora

Drag the lifted lower right corner toward the upper left. Angle your pull to turn the fold, then release to let the foil settle. The first six seconds demonstrate the gesture. The replay button and **R** repeat it. Hold **Space** for a keyboard peel or press **Escape** to cancel. Reduced motion skips autoplay and freezes the ambient drift.

![The curl uncovering the northern lights](../../docs/media/peel-the-aurora.jpg)

## Run

From the workspace root, install with `pnpm install --frozen-lockfile`. Use `pnpm --filter @ouuo/peel-the-aurora dev` for the standalone app at `http://localhost:5180`, or open `/peel-the-aurora/` on the collection server. Use a WebGPU browser on localhost or HTTPS. Without a GPU adapter the exhibit explains the requirement and keeps its home link.

## Rendering and interaction

A 220 × 220 grid bends along a moving contact line. The attached vertices stay fixed. The curved strip and free end use continuous arcs. Depth testing against both faces of the foil limits visibility of the procedural sky inside the rounded opening. The Vite WGSL loader prepares shaders for both builds. No video or external artwork is loaded.

UI SDK handles captured drags and the replay button. Pointer samples and keyboard holds drive one local spring outside React. The shared agent can press **Replay the peel**. Returning home or unmounting disposes of the GPU and input handlers.

Run `pnpm check` and `pnpm exec playwright test tests/peel-the-aurora.spec.ts`. The GPU interaction test requires an adapter. Check the rendered curl, occlusion, release, touch and replay on hardware as well.
