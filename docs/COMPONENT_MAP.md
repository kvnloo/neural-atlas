# Neural Atlas — Component Map

Every text-bearing surface, its owner, lifecycle and the single place a fact may appear.
Selectors are real; owners are the module that writes the text.

**Scopes**

| Scope | Meaning | Lifetime |
| --- | --- | --- |
| Global | Identity of the active model: name, family, global parameter counts, layer count, install command. | Changes only when the model changes. |
| Dynamic-Layer | The layer or visit currently opened (`Layer 03 / 24`, `Visit 17 / 48`). | Changes when the layer changes. |
| Dynamic-Component | The plate, matrix or head under the pointer or unfolded. | Changes on hover, long press or unfold. |
| Dynamic-Trace | Swarm trace sample, time and token. | Changes while the trace plays or scrubs. |
| Action | A control. Its label names the verb; it never carries identity. | Static. |

## Single placement rules

1. **Global facts live in exactly two places**: `#model-title` (`#active-model-name`, `#active-family-pill`, `#active-model-stats`) and the opened **Try & Repo** block. No other surface may print the model name, family, global parameter counts, layer total of the whole model, install command or marketing tag.
2. **`#network-hint` and `.tip-card`** show only: dynamic index (`Block 09 / 24`), mixer or reach, role, one sentence, local stats (visits, tensor shape, head counts). Never the model name, family, global parameters or a command.
3. **`#deck-title`, `#deck-sub`, `#deck-status-text`** are three different strings, none equal to the model title and none equal to the first heading of the expanded sheet. Title = layer role, sub = local geometry (`d=896 · SwiGLU`), status = live figure (`Config schematic`, `420.0s · 216k tok/s`).
4. **Layer header** (`#layer-title`, `#layer-name`, `#layer-stats`) is layer-local: `Visit 17 / 48`, never `<model> · Layer`.
5. **`.labels` spatial anchors** are short nouns tied to geometry (`Layer stack`, `Q · K · V · Gate`). They never repeat the family.
6. **Timeline** shows each fact once: the year in the hero badge only, the stick state in `#tl-stick-state` only, the domain as the pip beside the badge, one Explore CTA.
7. **Detail text is produced at its producer** (catalog `statAt` / `bodyAt`, graph `explain` blocks, panel builders). Nothing is filtered or deduplicated at render time, so a producer can always be read to know what it shows.

## src/index.html — static shell

| Selector | Owner | Lifecycle | Views | Scope |
| --- | --- | --- | --- | --- |
| `#visitor-pill`, `#visitor-count` | main.js | Updated on live count | all | Global (site) |
| `#share-link-btn`, `#share-link-label` | main.js (`buildSharePayload`) | Static | all | Action |
| `#repo-link`, `#repo-link-label` | main.js | Static | all | Action |
| `#sound-toggle-btn` | main.js / haptics.js | Toggle | all | Action |
| `#model-title` | main.js `setActiveModel` | Per model | all | **Global** |
| `#model-picker` (`data-popup=models`) | menus.js | Opens popover | all | Action |
| `#voltron-logo`, `#qwen-logo`, `#*-tint` | main.js | Per model | all | Global (decor) |
| `#active-model-name`, `#active-family-pill`, `#active-model-stats` | main.js | Per model | all | **Global** |
| `#layer-title`, `#layer-name`, `#layer-stats` | main.js + `layerHeaderInfo` | Per layer | layer | Dynamic-Layer |
| `#lora-btn`, `#audio-btn`, `#inkling-mode-btn` | main.js | Shown per model | model / layer | Action |
| `#live-connect`, `#live-connect-text` | main.js | Connection state | all | Action |
| `#layers-menu`, `#show-panel` | menus.js | Opens popover | all | Action |
| `#viewport`, `#network` | scene.js `SceneView` | Per frame | all | canvas |
| `#network-hint` | main.js hover handler | On hover / long press | model, layer | Dynamic-Layer + Dynamic-Component |
| `#first-time-hint` | hints.js | Until dismissed | model | Action hint |
| `#stage-foot`, `#layer-alone`, `#parameters` | main.js | Per view | all | Dynamic-Layer |
| `#sheet`, `#sheet-chrome`, `#sheet-grab`, `#sheet-tabs`, `#sheet-body` | sheet.js + main.js | Snaps closed / half / full | all | Action + inspector host |
| `#deck-header`, `#deck-dot`, `#deck-now`, `#deck-title`, `#deck-sub` | panels.js `layerHeaderInfo` | Per layer | layer | Dynamic-Layer |
| `#depth-reel`, `#deck-play-mini`, `#deck-snap-btn` | panels.js `renderDepthReel` | Per model | layer | Action |
| `#deck-status-pill`, `#deck-status-text` | main.js | Per layer / trace | all | Dynamic-Layer / Dynamic-Trace |
| `#player`, `#trace-player`, `#trace-restart`, `#trace-play`, `#trace-t`, `#trace-scrub`, `#trace-legend`, `#sentence`, `#token-count`, `#token-unit`, `#elapsed`, `#marks`, `#knob`, `#scrub`, `#speed`, `#unit`, `#unit-name`, `#now`, `#now-dot`, `#now-text`, `#recording-label` | main.js + panels.js `traceInspector` | While trace plays | trace | Dynamic-Trace |
| `#inspector` | panels.js | Per selection | all | inspector host |
| `#timeline-overlay` | main.js `renderTimelineOverlay` | Open / closed | timeline | Timeline |
| `#popover-backdrop`, `#popover`, `#modal` | menus.js, main.js | Open / closed (focus blur modal for models) | all | backdrop, dialog/popover, dialog |
| `#announce` | main.js | Screen-reader live region | all | Dynamic (visually hidden) |

## src/main.js — runtime surfaces

| Selector / surface | Producer | Lifecycle | Views | Scope |
| --- | --- | --- | --- | --- |
| Layer header text | `layerHeaderInfo` and the Inkling / family header blocks | Per layer | layer | Dynamic-Layer |
| `.hover` / `.tip-card` (`#network-hint`) | graph `explain(...)` blocks via spatial-labels `HoverLabel` | Hover / long press | model, layer | Dynamic-Component |
| `.tl-*` timeline overlay | `renderTimelineOverlay`, `renderTimelineArcsSvg`, `updateTimelineCursor`, `scrubTimelineToRaw` | Open / drag / step | timeline | Timeline |
| Mobile tape | `tlX`, `TL_TAPE_PX`, `--tape-x` | `<900px` only | timeline | Timeline |
| Hash route text | routes.js `serializeRoute` | On navigation | all | Action |
| Share sheet | `buildSharePayload` | On Share | all | Action |
| Settings, Field Guide dialogs | `#modal` | Open / close | all | Dialog |

## src/menus.js — popovers

| Surface | Selector | Lifecycle | Scope |
| --- | --- | --- | --- |
| Model picker | `#popover-backdrop` + `#popover.is-models` + `[data-popup=models]` | Focus modal (`role=dialog aria-modal=true`, `#app` inert); centered ≥ 900 px, bottom-anchored thumb sheet ≤ 899 px; `.pop-list` in center; bottom `.pop-dock` holds sort `[data-picker-sort]`, RAM tiers `[data-ram-tier]`, architecture tags `[data-picker-tag]`, `[data-open-timeline]`, and `[data-close-popover]` | Action; rows are Global identity for **other** models only |
| Layers menu | `[data-popup=layers]` | Open | Action |
| LoRA / examples menus | `[data-popup=lora]`, `[data-popup=examples]` | Open | Action |

## src/spatial-labels.js

| Class | Role | Lifecycle | Scope |
| --- | --- | --- | --- |
| `Labels` (`.labels .annotation`) | Short spatial anchors drawn over the canvas | Rebuilt per graph | Dynamic-Layer / Dynamic-Component |
| `HoverLabel` (`#network-hint`) | The one tip surface | Pointer / long press | Dynamic-Component |
| `explain(id, pass, layer, example)` | Fallback explain text for Voltron parts | On hover | Dynamic-Component |

## src/scene.js

| Surface | Role | Lifecycle |
| --- | --- | --- |
| `SceneView` canvas (`#network`) | Draws graphs, picks parts, emits hover / select | Per frame; `data-backend` set when ready |

## src/fleet/graphs.js — producers

| Producer | Emits | Scope |
| --- | --- | --- |
| `makeVoltronModelGraph`, `makeVoltronLayerGraph` | Voltron plates, labels, `explain` | Dynamic-Layer / Component |
| `makeInklingModelGraph`, `makeInklingLayerGraph` (24 blocks / 48 visits) | Inkling plates; layer eyebrow `Block NN / 24 · phase` or `Visit NN / 48 · phase` | Dynamic-Layer / Component |
| `makeFamilyModelGraph`, `makeFamilyLayerGraph` | HobbyLM, CUA-S1, ZAYA, Qwen family plates; stack label `Layer stack` | Dynamic-Layer / Component |
| `makeSLMNetworkGraph` | Network constellation, selection halo | Global (fleet) |
| `makeSwarmTraceGraph` | Trace lanes, sample markers | Dynamic-Trace |

## src/fleet/catalog.js

Per model: `statAt(i)`, `bodyAt(i)`, `labelAt(i)`, `tryCmd`, `badge`, `familyLabel`, `headline`.
`name`, `familyLabel`, `badge`, `tryCmd` are **Global** and render only in `#model-title` and Try & Repo.
`statAt` / `bodyAt` are **Dynamic-Layer** and must be local (head counts, `d`, kind).

## src/fleet/panels.js — deck, inspectors

| Builder | Surface | Scope |
| --- | --- | --- |
| `layerHeaderInfo` | `#deck-title`, `#deck-sub`, `#deck-status-text` | Dynamic-Layer |
| `renderDepthReel` | `#depth-reel` `.reel-bar` | Dynamic-Layer |
| `voltronInspector`, `inklingInspector`, `familyModelInspector` | `#inspector` / `#sheet-body` | Dynamic-Layer; first heading differs from deck title |
| `componentDetailInspector` | Unfolded component | Dynamic-Component |
| `networkInspector` | Network selection | Global (fleet) |
| `traceInspector` | GCP trace | Dynamic-Trace |
| `repoButtonsHtml` | **Try & Repo** block | Global (the second permitted home) |
| `sheetTabsFor` | `#sheet-tabs` | Action |
| `renderVoltronScale` | Scale ruler | Dynamic-Layer |

## src/fleet/components.js

`componentsForLayer`, `findComponent`, `cropStats`, `cellInfoAt`, `drawComponentHeatmap`: Dynamic-Component tensor shapes and cell statistics; local only.

## src/fleet/hints.js

`HINT_STEPS` (`orbit`, `unfold`, `component`, `sheet`, `models`): `#first-time-hint`, shown one at a time, persisted, dismissible. Scope: Action hint.

## src/fleet/timeline.js and timeline surfaces

| Surface | Selector | Lifecycle | Scope |
| --- | --- | --- | --- |
| Header tabs | `.tl-head .tl-dom-btn[data-tl-domain]` (All, Math, Physics, Arch, SLMs) | Filter | Action |
| Close | `[data-close-timeline]` | Action | Action |
| Hero year | `.tl-year-badge` (fixed slot, once) | Per node | Timeline |
| Domain pip | `.tl-card-badges` | Per node | Timeline |
| Title, credit, equation, summary | `.tl-title`, `.tl-who`, `.tl-eq`, `.tl-summary` | Per node | Timeline |
| Lineage | `.tl-node-chip[data-tl-jump]` built on / unlocked | Per node | Action |
| CTA | `[data-tl-explore]` | Per node | Action |
| Copy link | `.tl-copy-btn` | Per node | Action |
| Rail | `#tl-rail`, `.tl-tick[data-tl-tick]`, `.tl-arc`, `.tl-cursor` | Drag / wheel / keys / tap | Timeline |
| Stick state | `#tl-stick-state` | Per snap | Timeline |
| Prev / Next | `[data-tl-step]` | Action | Action |
| Helpers | `authoredToDisplay`, `displayToAuthored`, `stickyTimelineSnapDisplay`, `stickyTimelineSnap`, `filterTimelineNodes` | Pure | — |

**Positions.** Authored `pos` is year-proportional (46 milestones from 1900 through AlexNet 2012, World Models, I-JEPA / V-JEPA 2, Moshi, Darwin Gödel Machine, Intelligence per Watt / Joule Index 2025, JEPA-Anything, RSI-Anything, Fish Realtime-1 Mini, The Culture & Neural Commons, Synergy Wave, and Frontier Omni-Modal Scale to Dec 2026). Below 900 px ticks, arcs, snap, taps and drag use evenly spaced display positions on a 2520 px tape (gap ≥ 50 px) and convert to and from authored `pos` through the monotone map in `timeline.js`. At ≥ 900 px authored `pos` is used directly.

## Standalone Concept Specimen View (`#concept/<milestone-id>`)

| Surface | Selector / Owner | Lifecycle | Scope |
| --- | --- | --- | --- |
| Solo 3D primitive | `graphs.js` `makeConceptSpecimenGraph` | Per `#concept/<id>` | Dynamic-Component (isolated, zero surrounding SLM stack) |
| Return-to-model bridge | `#first-time-hint[data-hint-step=concept-bridge]` (`main.js` `renderFirstTimeHint`) | Active in `view === 'concept'` | Action (`See this technology in <previous model> ↗` + `← Timeline`) |
| Concept inspector | `panels.js` `conceptInspector` (`Primitive`, `In Models`, `Lineage`) | Per concept | Dynamic-Component + Original `Paper ↗` link |

## Pareto Frontier, Solar Planet Scale, Synergy Cascade & Telemetry

| Surface | Selector / Owner | Lifecycle | Scope |
| --- | --- | --- | --- |
| Kardashev Pareto frontier | `#pareto-card`, `.pareto-bench-pill[data-pareto-bench]`, `.pareto-pill[data-pareto-axis]`, `svg.pareto-svg`, `g.pareto-node[data-pareto-model]`, `.pareto-readout` (`pareto.js` + `panels.js`) | Inside `#network` Leaderboard tab (`#pareto/cost`, `#pareto/joule`, `#pareto/ram` + `?bench=gpqa\|lcb\|aa`) | Global (same-benchmark real curves: GPQA Diamond, LiveCodeBench, AA Index v5 vs $/1M, J/1k & IPW, GB RAM) |
| Neural Commons group lab | `.commons-card` (`panels.js`) | Inside `#network` Leaderboard tab | Global (links to `kvnloo/neural-commons`, `@poetengineer__` The Culture Codex & `#concept/poetengineer-culture-2026`) |
| Solar-System scale toggle | `#solar-scale-btn[data-toggle-solar]` (`main.js` + `graphs.js` `makeSLMNetworkGraph`) | Shown only on `#network` (`#network?scale=solar`) | Action; volumetric planets via `graph.extras`; closed refs stamped `ESTIMATED · CLOSED-WEIGHT` |
| Closed-weight macro envelope | `graphs.js` `makeClosedStageGraph` + `components.js` `closedStageComponents` | `gpt-6.3-astra`, `claude-opus-5.5`, `gemini-4-neon` | Global (honest 6-stage black box; zero fabricated weights/dims) |
| Synergy Wave cascade | `catalog.js` `synergy` + `graphs.js` `makeFamilyModelGraph` (`#synergy`) | 6 orchestrated Data Center of Geniuses tiers + L1 fast-path & PHCD arcs | Global (multi-model cascade) |
| Privacy-first PostHog telemetry | `src/fleet/analytics.js` → `api/telemetry.js` | Hosted HTTPS origins only (0 requests on `file://` or `localhost`; respects DNT & opt-out; zero cookies/IPs) | Site telemetry |
