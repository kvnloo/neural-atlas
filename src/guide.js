import { icon } from './icons.js'
import { esc, clean, parts, pct } from './model.js'
import { go } from './probes.js'
import { catalogById, MODEL_CATALOG, LM_FAMILIES, ATLAS_REPOS } from './fleet/catalog.js'
import { getSoundFeel } from './fleet/haptics.js'
import { hintsProgress } from './fleet/hints.js'
const sources = [
  ['Qwen model card', 'https://huggingface.co/Qwen/Qwen4-35B-A3B#model-overview'],
  ['Model configuration', 'https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/config.json'],
  ['Architecture notes', 'https://huggingface.co/blog/qwen4#what-is-new-with-qwen4'],
  ['MLX 4-bit checkpoint', 'https://huggingface.co/mlx-community/Qwen4-35B-A3B-4bit'],
  [
    'Transformers implementation',
    'https://github.com/huggingface/transformers/blob/main/src/transformers/models/qwen4_moe/modeling_qwen4_moe.py',
  ],
]
export const links = sources
  .map(
    ([label, href]) =>
      `<a href="${href}" rel="noopener noreferrer" target="_blank">${label} ${icon('ExternalLink', 13)}</a>`,
  )
  .join('')

export function aboutPanel({ activeModel = 'voltron' } = {}) {
  if (activeModel && activeModel !== 'qwen4') {
    const spec = catalogById(activeModel)
    const repoLinks = [...(spec.repos || []), ATLAS_REPOS.atlas, ATLAS_REPOS.soundAtlas]
      .filter((r, i, arr) => arr.findIndex(x => x.url === r.url) === i)
      .map(
        r =>
          `<a href="${esc(r.url)}" rel="noopener noreferrer" target="_blank">${esc(r.label)} ${icon('ExternalLink', 13)}</a>`,
      )
      .join('')
    return {
      kicker: `${spec.familyLabel} · Neural Atlas`,
      title: spec.name,
      body: `<p>${esc(spec.whySpecial)}</p>
      <section class="sub-section"><h3>How this architecture works</h3>
        <p>${esc(spec.howItWorks)}</p>
        ${spec.tryCmd ? `<p class="fine">Try it locally: <code>${esc(spec.tryCmd)}</code></p>` : ''}
      </section>
      <section class="sub-section"><h3>Explore all ${LM_FAMILIES.length - 1} LM families in this atlas</h3>
        <p>Use the top-left model selector to jump between <b>${MODEL_CATALOG.length - 1} models</b> across Liquid LFM3, Inkling, HobbyLM (Fuel Labs), CUA System-1, Zyphra ZAYA, and Qwen — or open <b>SLM Network</b> to see how <code>functional-sr :8749</code> routes across distinct families without mixing base weights.</p>
        <button class="inline-button" data-navigate="scale">Inspect parameter breakdown ${icon('ArrowRight', 15)}</button>
      </section>
      <section class="sub-section"><h3>Real GCP Spot TPU Trace</h3>
        <p>Voltron’s 797.5s playback reconciles all <b>10,209 public exam items</b> (18,583,555 item + 175,837 closure = 18,759,392 tokens · $2.76 Spot TPU) across Core 6-Bench and OpenEvidence Medical 10-Bench, synced live between <b>Model view</b> and <b>GCP Trace</b> down to <code>0.05×</code> slow motion.</p>
      </section>
      <div class="sub-section"><h3>Open repositories &amp; weights</h3><div class="source-links">${repoLinks}</div></div>
      <details><summary>Licenses and credits</summary><pre class="licenses">${esc(document.getElementById('licenses').textContent)}</pre></details>`,
    }
  }
  return {
    kicker: 'About the recording',
    title: 'Qwen4-35B-A3B',
    body: `<p>Neural Atlas replays four completions calculated locally from the MLX Community 4-bit Qwen4 checkpoint. Each example is a plain text prefix without a chat template. The page runs offline and contains the measurements, plus small samples of weights. The four examples cover 51 token positions and 4,182 full vectors.</p>
    <section class="sub-section"><h3>What the model name counts</h3>
      <p>Qwen describes a 35B core with roughly 3B active per token. Adding the large n-gram tables, lookup projections and vision encoder brings this conversion to about 56B logical parameters. The original release also includes a multi-token prediction module. This conversion omits it.</p>
      <button class="inline-button" data-navigate="scale">See the full breakdown ${icon('ArrowRight', 15)}</button>
    </section>
    <section class="sub-section"><h3>What was measured</h3>
      <p>The recorder used 32-bit arithmetic for a forward pass through the quantized text weights. It kept the input embeddings, both mixed input vectors in each layer, router scores, active experts, memory gates, attention weights, final readouts and the ten highest logits. The prompts fit the sparse attention budget, so every preceding position is available.</p>
      <p>For a compact download, vector and matrix samples use 16-bit floats. Predictions use the original scores. Other runtimes, precision choices and chat formatting can change them.</p>
    </section>
    <section class="sub-section"><h3>How to read the drawing</h3>
      <p>The model view groups 40 decoder layers into ten sets of four. Each sheet has 2,048 cells. Brightness reflects activation magnitude on that sheet. Decoder sheets show the attention input, switching to the expert input when that stage is active. The embedding and LM head show the input row and final vector.</p>
      <p>Layer view uses samples of weights and activations. The curved paths illustrate data flow. The pulse marks playback progress. For exact shapes and connections, open Matrix flow. For relative size, choose Parameters.</p>
      <p>“Next token” previews the highest-scoring continuation. Before the last prompt token, the supplied text determines the next input. After that, the highest-scoring token is appended at each step. Each example stops at a preset length.</p>
    </section>
    <div class="sub-section"><h3>Sources</h3><p class="fine">Recorded with MLX checkpoint revision <code>8f55c0174e</code>. The repository contains SHA-256 checksums for all seven weight files and the tokenizer.</p><div class="source-links">${links}</div></div>
    <details><summary>Licenses and credits</summary><pre class="licenses">${esc(document.getElementById('licenses').textContent)}</pre></details>`,
  }
}

const terms = [
  [
    'Token',
    'A piece of text assigned an integer ID. It can be a full word, part of a word, a space or punctuation.',
  ],
  ['Parameter', 'One number learned during training. The weights stay fixed during this recording.'],
  [
    'Vector',
    'An ordered list of numbers. Here, 2,048 values describe the current token at each main stage. The values change with context.',
  ],
  [
    'Matrix',
    'A grid of weights. A linear projection multiplies the input by each row and adds the products to make one output value per row.',
  ],
  [
    'Activation',
    'A value computed when a particular input moves through the model. A different sentence can give the same word different activations.',
  ],
  [
    'Head',
    'One of several parallel ways to mix information. Different heads have their own query patterns or recurrent states.',
  ],
  [
    'Expert',
    'A small neural network inside a layer. A router selects eight for each token, while one shared expert always runs. Expert IDs are local to their layer.',
  ],
  [
    'Residual stream',
    'A running representation that carries the input forward and accumulates scaled updates. Qwen4 uses four streams.',
  ],
  [
    'Logit',
    'A raw score for a possible next token. Subtracting two logits gives the log ratio of their probabilities at temperature 1.',
  ],
  ['Softmax', 'Exponential scoring followed by division by the sum. The resulting probabilities add to one.'],
  [
    'Greedy decoding',
    'Choosing the single highest-scoring token at each step. This makes the recorded path easy to follow.',
  ],
  [
    'Context window',
    'The maximum number of positions the model can consider. Qwen4 supports 1,048,576 positions natively. A position corresponds to one token, which can be part of a word.',
  ],
]
export function guidePanel({ pass, frame, ex }, opt) {
  const page = opt.page ?? 0
  const continuation = frame.index >= ex.count - 1
  const tour = [
    [
      'Start with one piece of text',
      `The tokenizer assigns <b>${esc(parts(pass.text))}</b> the ID <b>${pass.id}</b>. The symbol ␣ marks a space. A row of the embedding table turns this ID into 2,048 numbers. The four streams start from copies of that row.`,
      'embedVector',
      'Inspect the vector',
    ],
    [
      'Read the context',
      'In each set of four layers, the first three update compact memory in Gated DeltaNet. The fourth uses sparse attention to read individual positions. A special lookup in layer 2 also brings in two-token and three-token patterns.',
      'attention',
      'See attention',
    ],
    [
      'Select the experts',
      'Every layer ranks 256 experts. Eight selected networks work in parallel and their outputs are weighted and added. A ninth, shared network always runs. This lets a token use only a small part of the model’s parameters.',
      'experts',
      'Inspect routing',
    ],
    [
      'Keep a running representation',
      'Four residual streams carry information through the stack. A learned mixer combines them before each operation. Afterward, each stream receives its own scaled copy of the update.',
      'residual',
      'Follow the streams',
    ],
    [
      'Choose the next token',
      `The output head scores each vocabulary slot. The leading prediction after <b>${esc(clean(pass.text))}</b> is <b>${esc(clean(pass.choices[0][1]))}</b> at ${pct(pass.choices[0][2])}. ${continuation ? 'In these examples, the model appends its top choice until the recording ends.' : 'The supplied prompt takes precedence until all its tokens have been read.'}`,
      'math',
      'Calculate a score',
    ],
  ]
  const cards = [
    `<p>Press <b>Play</b> to continue the prompt. Each pass updates the current vector, scores the next token and feeds it back into the network. Use <b>Step by</b> to move with the arrows by token, word, layer or operation. Try <b>Split word</b> under Example. The model writes “Rayleigh” in two tokens. Switch between pieces and joined text with the T button.</p>
      <div class="tour">${tour.map(([heading, body, key, link], i) => `<section><b>${i + 1}</b><div><h3>${heading}</h3><p>${body}</p>${go(key, link, 'ArrowUpRight')}</div></section>`).join('')}</div>`,
    `<p><b>Hover over a sheet</b> or hold a finger on it for a short explanation and measurements from the current token. <b>Zoom in</b> with the wheel or pinch outward over that sheet to unfold it. You can also click or tap.</p>
      <p>Earlier layers stay to the left and later ones to the right in the starting view. Pick one of them to follow it. Turn on <b>Only this layer</b> for more room. Zoom out past the starting scale or press <b>Esc</b> to fold the layer back. Drag to orbit and Shift-drag to pan.</p>
      <div class="reading-list">
        ${[
          [
            '#48eada',
            'Input and embedding',
            'The first point is a token ID. The teal matrix looks up one learned row.',
          ],
          [
            '#59ede0',
            'Token vector',
            'The peak chart shows the strongest positive and negative values in consecutive groups of coordinates. Switch to Grid for all 2,048 cells, then open the chart to read exact recorded values.',
          ],
          [
            '#669dff',
            'Decoder stack',
            'Ten groups of four sheets show 40 layers. In Layer view, blue marks memory or attention and violet marks the expert path.',
          ],
          [
            '#b092ff',
            'Expert routes',
            'The eight purple groups are the chosen experts. Each group shows the gate, up and down projections. The lower gold group is the shared expert.',
          ],
          [
            '#ffc578',
            'Output',
            'The final projection maps a vector to vocabulary scores. The gold token previews the top result.',
          ],
          [
            '#a6b4ce',
            'Dots and paths',
            'Brightness samples the magnitude of weights or activations. Paths show representative connections. Use the matrix viewer for dimensions and the parameter map for relative size.',
          ],
        ]
          .map(
            ([color, title, body]) =>
              `<section style="--t:${color}"><i></i><div><h3>${title}</h3><p>${body}</p></div></section>`,
          )
          .join('')}
      </div>
      <div class="sub-actions">${go('flow', 'Trace matrix flow')}${go('settings', 'Controls and shortcuts')}${go('about', 'About the data')}</div>`,
    `<dl class="glossary">${terms.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`,
  ]
  return {
    title: 'Field guide',
    kicker: 'Neural Atlas',
    body: `<div class="segmented guide-tabs">${['Token journey', 'Read the 3D view', 'Glossary'].map((name, i) => `<button data-tab="${i}" aria-pressed="${i === page}">${name}</button>`).join('')}</div>${cards[page]}`,
  }
}

export function settingsPanel({ scene, hints }) {
  const hintsOn = hints ? hintsProgress(hints).active : false
  const keys = [
    ['Play or pause', 'Space'],
    ['Step backward or forward', '← →'],
    ['Move one layer', 'Shift + ← →'],
    ['Replay from first prompt token', 'Home'],
    ['Zoom in or out', '+ −'],
    ['Explore layers after tabbing to the canvas', '← →'],
    ['Open the highlighted layer', 'Enter'],
    ['Show only this layer or restore neighbors', 'O'],
    ['Reset camera', 'R'],
    ['Hide or show the inspector', 'I'],
    ['Toggle labels', 'L'],
    ['Full screen', 'F'],
    ['Field guide', '?'],
    ['Close details or fold the layer back', 'Esc'],
  ]
  return {
    title: 'Display & shortcuts',
    kicker: 'Neural Atlas',
    body: `<div class="switches">
      <button role="switch" data-toggle="labels" aria-checked="${scene.showLabels}"><span>3D labels<small>Show names and callouts</small></span><i></i></button>
      <button role="switch" data-toggle="reduce" aria-checked="${scene.reduce}"><span>Reduce motion<small>Freeze ambient drift and skip view animations</small></span><i></i></button>
      <button role="switch" data-toggle="sound" aria-checked="${getSoundFeel()}"><span>Acoustic micro-ticks<small>Subtle &lt;8ms resonant clicks paired with tactile detents</small></span><i></i></button>
      <button role="switch" data-toggle="hints" aria-checked="${hintsOn}"><span>First-time hints<small>Contextual spatial gesture coach (toggle on to replay)</small></span><i></i></button>
      <button role="switch" data-toggle="theme" aria-checked="${document.documentElement.dataset.theme === 'living-night'}"><span>Living Night glass<small>Warm obsidian and champagne-gold frosted panels</small></span><i></i></button>
      </div>
      <section class="sub-section"><h3>Touch &amp; mobile gestures</h3><div class="shortcuts">
        <div><span>Hold &amp; glide across sheets to read each layer</span><kbd>Hold + Glide</kbd></div>
        <div><span>Pinch outward or tap a sheet to unfold its layer &amp; components</span><kbd>Pinch / Tap</kbd></div>
        <div><span>Swipe up or down anywhere on the bottom deck to open / fold</span><kbd>Swipe ↑ ↓</kbd></div>
        <div><span>Swipe horizontally on the deck title for next / prev layer</span><kbd>Swipe ← →</kbd></div>
        <div><span>Double-tap empty space to center camera home</span><kbd>2× Tap</kbd></div>
        <div><span>Drag timeline for magnetic chapter snap detents</span><kbd>Scrub</kbd></div>
      </div></section>
      <section class="sub-section"><h3>Keyboard shortcuts</h3><div class="shortcuts">${keys.map(([feature, key]) => `<div><span>${feature}</span><kbd>${key}</kbd></div>`).join('')}</div></section>
      <p class="fine">Hover or touch and hold for a quick explanation. Pinch or scroll on a sheet to open it. Drag to rotate. Shift-drag or right-drag to pan. ${scene.lowPower ? 'The browser is using the Canvas fallback because WebGL2 is unavailable.' : 'The 3D view uses Three.js and WebGL2.'}</p>
      ${go('about', 'About this recording')}`,
  }
}
