# Neural Atlas e2e army

Real-Chrome sweeps over the built `index.html` (offline, `file://`).

```
npm run build && npm run test:army
ARMY_VIEWPORT=390 npm run test:army   # one viewport
```

## Lanes

- **Local** (default): Playwright `channel: 'chrome'`, headless. There is no bundled-Chromium fallback; if real Chrome cannot launch, the run fails.
- **Boat**: reserved for running the same runner on a remote machine with Chrome installed. It uses the same command and writes the same receipt; it is not run from this checkout.

## Sweeps (each at 1440 × 900, 768 × 1024, 390 × 844)

1. **timeline** — `#timeline/transformer-2017` first view, all 29 milestones via Next, drag, wheel, keys, tap, filters, lineage chips, Explore CTA (verifying exact specimen destination); head / rail / year / title Y and overlay height sampled during motion; scrollHeight; tick-label overlap; target size.
2. **hover** — real pointer sweeps over all 11 models (Voltron, Inkling 24 and 48, HobbyLM-Embed, HobbyLM-1B, CUA-S1, ZAYA, Qwen2.5-0.5B, Qwen3.5-4B, Qwen3.8-27B, Muse-Glimmer-30B) in model and layer views. Tips and deck must vary and must not echo global identity.
3. **controls** — every visible button, tab or summary across model, layer, GCP trace, community (`#c/*`), solo concept (`#concept/*`), leaderboard and experiment routes (deduplicated per route; camera-only pixel fallback restricted strictly to camera controls).
4. **picker** — all five sorts (strictly asserting reorder + order diversity).
5. **canary** — see Seeds.

Every sweep starts in a fresh document (`about:blank` first, new browser context). Console errors, page errors and any non-`file:`, `data:` or `blob:` request are failures.

## Detectors (`sweep-audit.mjs`, pure and unit-tested in `tests/fleet.test.mjs`)

`parseColor`, `compositeColor`, `contrastRatio`, `requiredContrast`, `hasPixelVariation`, `controlOutcome`, `checkLayoutShift`, `checkGlobalRepetition`, `checkTickOverlap`, `auditDOM` (in-page: contrast, clipped text, horizontal overflow), `canaryRecall`.

## Seeds

Defects are injected into the real runtime, the detector must report exactly its own seed with the exact selector, then the seed is removed (listener removal is proven by cloning the node and checking that no handler fires) and the page is verified clean.

| Seed                     | Detector                | Selector        |
| ------------------------ | ----------------------- | --------------- |
| `seed-dead-button`       | `dead-button`           | `#seed-dead`    |
| `seed-timeline-cls`      | `timeline-cls` (> 1 px) | `head`          |
| `seed-global-repetition` | `global-repetition`     | `#network-hint` |
| `seed-clipped-label`     | `clipped-text`          | `#seed-clip`    |

Recall must be 4/4 or the run fails.

## Receipt (`artifacts/e2e-army/latest/`)

- `report.json` — `schema: neural-atlas-army/1`, `browser`, `lane`, `startedAt`, `finishedAt`, `verdict`, `sweeps[]` (`sweep`, `viewport`, `verdict`, `note`), `findings[]` (`sweep`, `viewport`, `detector`, `selector`, `detail`), `canary` (`recall`, `rows`, `removalProof`), `coverage` (`timelineMilestones`, `controls`, `models`, `routes`), `screenshots[]` (`name`, `nonblank`), `worstGeometryDelta`, `errors`, `requests`.
- `FINDINGS.md`, `SANITY.md` — human summaries.
- PNGs: `timeline-1440.png`, `timeline-390.png`, `inkling-hover-1440.png`, `inkling-hover-390.png`, `picker-1440.png` plus the other viewports.
