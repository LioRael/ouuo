# ouuo

Beautiful interfaces should be playable.

ouuo is an open-source collection of browser instruments and digital toys. Start with plonko: play a chord, listen to the original piece **Daybreak**, or follow its notes in a timing challenge. Sound is synthesized in your browser with Web Audio, without recorded piano samples.

## What's here

| App                                            | Status                         | Collection route       |
| ---------------------------------------------- | ------------------------------ | ---------------------- |
| [Web](apps/web/README.md)                      | Collection website             | `/`                    |
| [A Window in Winter](apps/a-window-in-winter/) | Interactive winter streetscape | `/a-window-in-winter/` |
| [plonko](apps/plonko/README.md)                | Implemented playable work      | `/plonko/`             |
| [Tiny Studio](apps/tiny-studio/README.md)      | Nonplayable workshop entrance  | `/tiny-studio/`        |
| [Peel the Aurora](apps/peel-the-aurora/)       | Interactive WebGPU foil        | `/peel-the-aurora/`    |
| [Pocket Arcade](apps/pocket-arcade/README.md)  | Playable experimental handheld | `/pocket-arcade/`      |
| [Moon Receipt](apps/moon-receipt/README.md)    | Interactive paper study        | `/moon-receipt/`       |
| [Mechanical Keyboard](apps/keyboard/)          | Playable keyboard exhibit      | `/keyboard/`           |

plonko includes free play, listen and challenge modes, keyboard and touch input, sustain, volume, mute, key labels and settings. Pocket Arcade includes Rhythm Rush, Pixel Racer, and Mini Puzzle. Mechanical Keyboard is a playable keyboard exhibit; Tiny Studio is still a nonplayable workshop preview. The production site is [ouuo.dev](https://ouuo.dev/).

plonko was previously named Glass Piano. The collection router recognizes `/glass-piano/` as an alias for plonko. Its workspace directory is `apps/plonko` and its package is `@ouuo/plonko`.

## Run locally

Use Node.js 22.12 or newer and pnpm **12.9.1**, as pinned in `package.json`. Node.js 24 is the CI configuration's runtime. Install the matching pnpm version using your preferred package-manager setup, then run these commands from the repository root:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the collection at `http://localhost:5173`. The other dev servers run on 5174 (plonko), 5175 (Tiny Studio), 5176 (Pocket Arcade), 5177 (Mechanical Keyboard), 5178 (Moon Receipt) and 5179 (A Window in Winter). Ports are strict: stop the conflicting process if a port is occupied.

To run only the collection and its lazy-loaded exhibits:

```sh
pnpm --filter @ouuo/web dev
```

Workspace installation must happen at the repository root. Each app can also run and deploy independently; see its README and the [deployment guide](docs/DEPLOYMENT.md).

### Play plonko

- Press `A S D F G H J K` for white keys, `W E T Y U` for black keys, or touch the instrument. Multiple notes can sound together.
- Hold `Space` for sustain when focus is outside another actionable control, or use the sustain switch.
- Sound starts after an interaction. Use **Enable sound** if needed and check device volume.
- Choose **Listen** for Daybreak or **Challenge** to play the notes as they reach the line. Pause, resume, restart and replay are available.
- Open **Settings** to change volume, key labels and sustain. Opening settings or leaving the page's focus pauses the song. Reduced motion uses static timing cues.

## Development checks

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm format:check
pnpm exec playwright install chromium
pnpm test:e2e
```

`pnpm check` combines typechecking, typed lint, unit tests and all production builds. It does not include formatting or browser tests. Playwright starts its own collection server on port 5197. For Linux browser dependencies, use `pnpm exec playwright install --with-deps chromium`.

These are commands to run, not a claim that the current checkout passed them. See [CONTRIBUTING.md](CONTRIBUTING.md) for manual verification and review expectations.

## Project guide

- [Architecture](docs/ARCHITECTURE.md): four Vite React apps, workspace packages, audio and timing ownership.
- [UI SDK](docs/UI-SDK.md): how `@ui-sdk/react` and `@ui-sdk/core` 0.1.0-beta.2 fit the project.
- [Design](docs/DESIGN.md): gallery materials, typography and motion rationale.
- [Deployment](docs/DEPLOYMENT.md): one collection or four separate static sites.
- [Roadmap](docs/ROADMAP.md): future work with checkable completion criteria.

Screenshot locations are reserved for verified captures: [`docs/media/collection.png`](docs/media/collection.png) and [`docs/media/plonko.png`](docs/media/plonko.png). They may be absent until browser verification and capture finish.

## Share ouuo

> ouuo is a small open-source collection of playable interfaces. Its first instrument, plonko, combines a touch-and-keyboard piano with an original melody and a timing challenge. Built with React, Web Audio and UI SDK. Pocket Arcade adds three experimental handheld games, and Mechanical Keyboard is a playable keyboard exhibit. Tiny Studio is still in the workshop.

Share the [repository](https://github.com/LioRael/ouuo) or [production site](https://ouuo.dev/). Pair the introduction with the screenshots above or a recording made from the running app.

## License

Original project code and Daybreak are available under the [MIT license](LICENSE), copyright 2026 ouuo contributors. Dependencies and bundled fonts retain their own licenses; preserve their notices when redistributing them.
