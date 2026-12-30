# Nanopolis

[Play in the browser](https://kraiom.com/nanopolis/) · [Credits](public/NOTICE.txt) · [Copyright](LICENSE)

Route a neighborhood's traffic from amber entrances to mint exits. Blocked cars queue instead of crashing. Deliver all the cars using a limited supply of straights, bends and crossings.

## Run

Use Node 22.12+ or 24 and npm. The game requires WebGL 2.

```sh
npm ci
npm start
```

Open the Vite URL. Select a piece and click a dotted plot. Tap a placed piece with the same tool to rotate it. Right-click or use the eraser for a refund. Fixed roads have pale edges, editable roads have yellow edges. Cars go straight at crossings. Restart if a car is stuck on a wrong turn.

`1`–`3` select roads, `R` rotates, `E` erases, `Z` undoes, `Space` starts or pauses. Music starts on first interaction. Mute, completed districts and the last district are saved locally.

## Editions and asset rights

**Public game:** GitHub Pages serves `dist/`. It uses built-in 3D scenery and vehicles, with “Lively Lumpsucker” and “Hyperfun” by Kevin MacLeod ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). The help dialog links to the credits. No purchased assets are needed.

**Private development:** Keep the original archives outside the repository. With an appropriate license, run `npm run assets` before starting Vite. The Python 3 importer reads `POLY_Houses_Godot4_AnimpicStudio.zip` from `~/Downloads/nanopolis_assets` or `npm run assets -- /path/to/archives`. It assembles the civilian vehicles, buildings and trees into `local-art/city.glb`. Only use a private, loopback dev server with these files present.

The private soundtrack uses authorized, manually prepared copies in `local-art/`: `2-Lazy Tides.mp3` for districts 1–2, `5-Coastal Daydreams.mp3` for 3–4 and `1-Sunlit Shores.mp3` for 5–6. The importer does not process music. Restart Vite after changing local files. Run `npm run build:local` and `npm run preview:local` for a private preview from `dist-private/`. Never publish that directory or share its URL.

Commercial use in a game is distinct from redistributing source assets. Neither purchase nor conversion transfers the creators’ copyrights. See the [Animpic Studio Humble Bundle terms](https://animpic.store/license/) and [Phat Phrog Studio commercial license](https://www.phatphrogstudio.com/_files/ugd/e25a6f_16a26f656d8047f696e6f143ee1a171e.pdf). Follow the terms supplied with your purchase. No browser-delivered content is copy-proof.

New original work is **all rights reserved**, not open source. Earlier Apache grants and third-party licenses remain in effect. See [LICENSE](LICENSE) and [NOTICE.txt](public/NOTICE.txt).

## World editor

Open `/?editor` on the **local dev server**, not the production preview. Load a district, import JSON or start a blank map. Select a brush; rotate tunnels and roads with `R`. Click to paint, right-click to erase. Set the cars per entrance and road inventory. Playtest, then click **Back to editor**. Export saves a JSON file. Export before reloading; drafts are held in memory.

To publish a level, save the export to `public/levels/my-level.json` and add `my-level` to `public/levels/manifest.json`. Use unique lowercase IDs, digits and hyphens. Level order follows the manifest. Static hosts serve the JSON directly; no API or database is needed. Add a solution to `tests/game.test.ts` to verify the level in CI.

- `rows`: 3–10 equal-width strings of 3–10 characters. North is the previous row; east is the next column.
- `.` buildable, `h` house, `b` bistro, `t` trees.
- `NESW` entrances, `nesw` exits. The letter indicates the direction the mouth faces, **toward the road**. Pair each entrance with an exit.
- `-` east–west, `|` north–south, `1` NE, `2` ES, `3` SW, `4` WN, `+` crossing. Preplaced roads are fixed.
- `stock`: counts of straights, bends and crossings. `cars`: vehicles per entrance. The editor validates the format and tunnel mouths; playtest to confirm solvability.

## Verify and deploy

```sh
npm test
npm run build
npx playwright install chromium
npm run e2e
npm run preview
```

Serve `dist/` over HTTP, not `file://`. The build uses relative URLs for GitHub project pages. Pages is configured to use GitHub Actions. `npm run build` rejects unexpected files in the public artifact. `.github/workflows/pages.yml` tests pull requests and deploys the public build on pushes to `master` or manual runs on `master`.
