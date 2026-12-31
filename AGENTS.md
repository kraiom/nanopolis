# Nanopolis maintenance

## Rights and release boundaries

- This is a public repository, not an open-source grant for new work. Read `LICENSE` and `public/NOTICE.txt`. Preserve earlier Apache rights, third-party notices and the in-game credits link.
- Distinguish commercial use in a finished game from standalone redistribution. The licenses linked in `README.md` allow the former, not the latter. For any proposed commercial release, review each asset's purchase terms, packaging and credits. Conversion alone does not make a file safe to redistribute.
- The current Pages edition ships built-in artwork and the original soundtrack. Keep purchased packs, source files, demo projects, extracts and local conversions private and out of Git, LFS, `public/`, logs, releases and CI artifacts. Do not upload them to third-party tools or use AI tools to process or analyze the licensed music.
- Keep `local-art/` and `dist-private/` on loopback only. Vite's development server can serve files from the project root. Do not use `--host 0.0.0.0` or a public tunnel with private files present.
- Vite once emitted a GLB referenced by `import.meta.glob` even when the game never loaded it. Runtime conditions are not an asset boundary. Keep private imports out of the module graph. Never merge the two output directories. The Pages workflow must run `npm run build`, not `build:local`, and upload only `dist/`.
- Inspect `git diff --cached --stat` before committing. Review new file types in `tools/check-public.mjs` rather than weakening its allowlist. Public files are downloadable; obfuscation is not access control.

## Known pitfalls

- `src/game.ts` owns traffic and inventory. Keep the simulation independent of Three.js and frame rate. Allocate each occupied cell once, including crossings. A jam must resume when repaired. Check both the previous and current cells during interpolation; call `settle()` after the visual step.
- Both tunnel letters indicate the mouth facing the **road**, not the car's heading. Test non-square boards and row boundaries. Validation alone cannot prove a puzzle solvable: River Heights originally lacked two straight roads. Add a solution for every manifest entry in `tests/game.test.ts`.
- Keep level IDs unique and stable for saved progress. The editor is dev-only; export JSON before refreshing. Preserve relative paths and Vite `base: './'` for the `/nanopolis/` deployment.
- Asset discovery runs when Vite starts. Restart after adding or removing local assets. The Godot prefabs supply wheel transforms and material assignments missing from standalone glTF meshes.
- Start audio from a user gesture, honor mute and do not restart tracks on retries. Test real touch input as well as desktop clicks; a small viewport alone is not a touch device.

## Checks

Use Node 22.12+ or 24. Run `npm ci`, `npm test`, `npm run build`, `npx playwright install chromium`, then `npm run e2e`. Playwright expects the public build and starts isolated servers on 4180/4181. The dev command bypasses Vite's project lock so a local game on 5173 can stay open. For a release, verify the Actions deployment and load the published game, levels and notices from the project subpath.
