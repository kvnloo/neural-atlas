// Minimal Chronological & Research Tech-Tree Timeline ("Singularity Engine" X-axis)
// Covers foundational Math, Physics/Quantum, Classic Neural Networks (Perceptron -> LeNet -> AlexNet -> ResNet),
// Transformer Architecture, and modern SLM / Halo breakthroughs with verified original paper links,
// standalone single-component 3D specimen specs, and dual-weight magnetic stickiness.
// Pure ES module — zero DOM dependencies so physics, lineage DAGs & model target resolvers are directly Node-tested.

export const TIMELINE_DOMAINS = Object.freeze([
  { id: 'all', label: 'All', fullLabel: 'All Eras', color: '#46f5de' },
  { id: 'math', label: 'Math', fullLabel: 'Math & Information', color: '#35d9ff' },
  { id: 'physics', label: 'Physics', fullLabel: 'Physics & Quantum', color: '#c28bff' },
  { id: 'arch', label: 'Arch', fullLabel: 'Neural Architectures', color: '#ffc36b' },
  { id: 'slm', label: 'SLMs', fullLabel: 'SLMs & Frontier', color: '#4fd69a' },
])

export const MODEL_SORT_MODES = Object.freeze([
  { id: 'family', label: 'Family' },
  { id: 'time', label: 'Time' },
  { id: 'ram', label: 'RAM' },
  { id: 'params', label: 'Params' },
  { id: 'complexity', label: 'Depth' },
])

export const MODEL_TECH_TAGS = Object.freeze([
  { id: 'all', label: 'All' },
  { id: 'shortconv', label: 'ShortConv' },
  { id: 'moe', label: 'MoE' },
  { id: 'looped', label: 'Looped' },
  { id: 'lora', label: 'LoRA' },
  { id: 'quant', label: 'Sub-4b Quant' },
  { id: 'cca', label: 'CCA' },
  { id: 'byte-level', label: 'Byte-level' },
  { id: 'deltanet', label: 'DeltaNet' },
])

// Era-calibrated chronological breakthroughs (pos in [0.02, 0.985] keeps 1900->2016 readable
// while giving dense 2012->2026 breakthroughs tactile magnetic spacing; mobile <900px uses evenly spaced display slots).
export const TIMELINE_NODES = Object.freeze([
  {
    id: 'tensors-1900',
    year: 1900,
    yearLabel: '1900',
    pos: 0.025,
    weight: 'minor',
    domain: 'math',
    title: 'Tensor Calculus & Hilbert Spaces',
    who: 'Ricci-Curbastro · Levi-Civita · Hilbert',
    equation: '⟨u, v⟩ = Σᵢ uᵢ vᵢ   ·   Tⁱʲₖ',
    summary:
      'Coordinate-free multilinear algebra and high-dimensional inner-product spaces — the literal geometry of every weight matrix and Q·Kᵀ projection.',
    paperTitle: 'Méthodes de calcul différentiel absolu',
    paperVenue: 'Math. Annalen 1900',
    paperUrl: 'https://doi.org/10.1007/BF01454201',
    parents: [],
    exploreHash: '#concept/tensors-1900',
    exploreLabel: 'Inspect Tensor 3D',
    concept: {
      structure: 'single',
      accent: '#35d9ff',
      seed: 1900,
      plateTitle: 'Weight Tensor Tⁱʲₖ',
      plateSub: 'Inner-product linear map',
      inLabel: 'Input u',
      outLabel: '⟨u, W⟩',
      dims: 'd_in × d_out',
      role: 'Every neural projection multiplies an activation vector by a learned rank-2 tensor matrix in inner-product space.',
      modelPart: 'proj-0',
      modelLayerKind: 'attn',
      fallbackModel: 'voltron',
    },
  },
  {
    id: 'ising-1925',
    year: 1925,
    yearLabel: '1925',
    pos: 0.06,
    weight: 'minor',
    domain: 'physics',
    title: 'Ising Model & Boltzmann Softmax',
    who: 'Lenz · Ising · Boltzmann',
    equation: 'P(s) = exp(−E(s)/T) / Σ exp(−E/T)',
    summary:
      'Statistical mechanics partition functions gave machine learning temperature-scaled softmax sampling and energy-based probability distributions.',
    paperTitle: 'Beitrag zur Theorie des Ferromagnetismus',
    paperVenue: 'Z. Physik 1925',
    paperUrl: 'https://doi.org/10.1007/BF02980577',
    parents: ['tensors-1900'],
    exploreHash: '#concept/ising-1925',
    exploreLabel: 'Inspect Boltzmann softmax in 3D',
    concept: {
      structure: 'pair',
      accent: '#c28bff',
      seed: 1925,
      plateTitle: 'Energy Logits −E(s)/T',
      auxTitle: 'Partition Norm Σ exp',
      plateSub: 'Boltzmann distribution',
      inLabel: 'Logits',
      outLabel: 'P(token)',
      dims: 'T-scaled softmax',
      role: 'Turns raw dot-product energies into normalized probabilities — governing both attention weights and next-token sampling.',
      modelPart: 'memory',
      modelLayerKind: 'attn',
      fallbackModel: 'voltron',
    },
  },
  {
    id: 'quantum-1926',
    year: 1926,
    yearLabel: '1926',
    pos: 0.095,
    weight: 'minor',
    domain: 'physics',
    title: 'Unitary Operators & Phase Rotations',
    who: 'Schrödinger · Dirac · Weyl',
    equation: 'U†U = I   ·   |ψ′⟩ = exp(iθ)|ψ⟩',
    summary:
      'Norm-preserving complex phase rotations and operator algebras directly echo in rotary positional encodings (RoPE) and orthogonal trellis rotations.',
    paperTitle: 'Quantisierung als Eigenwertproblem',
    paperVenue: 'Ann. Physik 1926',
    paperUrl: 'https://doi.org/10.1002/andp.19263840404',
    parents: ['tensors-1900'],
    exploreHash: '#concept/quantum-1926',
    exploreLabel: 'Inspect Phase Rotation 3D',
    concept: {
      structure: 'pair',
      accent: '#9b8aff',
      seed: 1926,
      plateTitle: 'Unitary Plane R(mθ)',
      auxTitle: 'Norm-Preserved |ψ′⟩',
      plateSub: 'Complex phase rotation',
      inLabel: 'q, k',
      outLabel: 'R(mθ)q',
      dims: 'U†U = I',
      role: 'Rotates feature pairs in 2D subspaces without stretching vector norms — the exact mechanism behind RoPE and incoherence rotations.',
      modelPart: 'proj-0',
      modelLayerKind: 'attn',
      fallbackModel: 'voltron',
    },
  },
  {
    id: 'shannon-1948',
    year: 1948,
    yearLabel: '1948',
    pos: 0.135,
    weight: 'major',
    domain: 'math',
    title: 'Information Theory & Entropy',
    who: 'Claude Shannon',
    equation: 'H(P) = −Σ p log₂ p   ·   D_KL(P ‖ Q)',
    summary:
      'Defined bits, entropy, KL divergence, and rate-distortion bounds — governing next-token cross-entropy training and 0.5-bit quantization limits.',
    paperTitle: 'A Mathematical Theory of Communication',
    paperVenue: 'Bell Sys. Tech. J. 1948',
    paperUrl: 'https://ieeexplore.ieee.org/document/6773024',
    parents: ['ising-1925'],
    exploreHash: '#concept/shannon-1948',
    exploreLabel: 'Inspect entropy coder in 3D',
    concept: {
      structure: 'single',
      accent: '#35d9ff',
      seed: 1948,
      plateTitle: 'Cross-Entropy & Rate-Distortion',
      plateSub: 'Bits per parameter',
      inLabel: 'True P',
      outLabel: 'H(P,Q) bits',
      dims: '0.5–16 bpw',
      role: 'Every LLM training loss minimizes Shannon cross-entropy, while rate-distortion bounds dictate how aggressively weights compress.',
      modelPart: 'proj-0',
      modelLayerKind: 'attn',
      fallbackModel: 'inkling',
    },
  },
  {
    id: 'perceptron-1958',
    year: 1958,
    yearLabel: '1958',
    pos: 0.175,
    weight: 'minor',
    domain: 'math',
    title: 'The Perceptron',
    who: 'Frank Rosenblatt',
    equation: 'y = σ(wᵀx + b)',
    summary:
      'First trainable linear threshold neuron — the atomic dot-product plus nonlinearity primitive inside every neural layer.',
    paperTitle: 'The Perceptron: A Probabilistic Model',
    paperVenue: 'Psych. Review 1958',
    paperUrl: 'https://doi.org/10.1037/h0042519',
    parents: ['tensors-1900', 'shannon-1948'],
    exploreHash: '#concept/perceptron-1958',
    exploreLabel: 'Inspect Perceptron neuron in 3D',
    concept: {
      structure: 'single',
      accent: '#46f5de',
      seed: 1958,
      plateTitle: 'Linear Neuron σ(wᵀx + b)',
      plateSub: 'Weighted sum + threshold',
      inLabel: 'x₁…xₙ',
      outLabel: 'y = σ(z)',
      dims: 'wᵀx + b',
      role: 'Sums weighted inputs and applies a threshold gate — stacked millions of times inside modern MLPs and attention projections.',
      modelPart: 'ffn-w1',
      modelLayerKind: 'first',
      fallbackModel: 'cua-s1',
    },
  },
  {
    id: 'hopfield-1982',
    year: 1982,
    yearLabel: '1982',
    pos: 0.215,
    weight: 'major',
    domain: 'physics',
    title: 'Hopfield Networks & Spin-Glass Memory',
    who: 'John Hopfield',
    equation: 'E = −½ Σᵢⱼ Wᵢⱼ sᵢ sⱼ   ↔   softmax(QKᵀ)V',
    summary:
      'Connected spin-glass statistical physics to associative memory retrieval — modern continuous Hopfield updates are mathematically equivalent to attention.',
    paperTitle: 'Neural networks and physical systems with emergent collective computational abilities',
    paperVenue: 'PNAS 1982',
    paperUrl: 'https://www.pnas.org/doi/10.1073/pnas.79.8.2554',
    parents: ['ising-1925', 'perceptron-1958'],
    exploreHash: '#concept/hopfield-1982',
    exploreLabel: 'Inspect associative memory in 3D',
    concept: {
      structure: 'pair',
      accent: '#c28bff',
      seed: 1982,
      plateTitle: 'Stored Patterns Kᵀ',
      auxTitle: 'Energy Retrieval V',
      plateSub: 'Associative attractor',
      inLabel: 'Query Q',
      outLabel: 'Recalled V',
      dims: 'softmax(QKᵀ)V',
      role: 'A partial query pulls the closest stored memory valley in one step — identical in form to a Transformer attention head.',
      modelPart: 'memory',
      modelLayerKind: 'attn',
      fallbackModel: 'voltron',
    },
  },
  {
    id: 'backprop-1986',
    year: 1986,
    yearLabel: '1986',
    pos: 0.255,
    weight: 'major',
    domain: 'math',
    title: 'Backpropagation (Reverse-Mode Autodiff)',
    who: 'Rumelhart · Hinton · Williams · Linnainmaa',
    equation: '∂L/∂Wₗ = (∂L/∂hₗ) · hₗ₋₁ᵀ',
    summary:
      'Chain-rule credit assignment through deep matrix stacks — making multi-layer representation learning tractable at scale.',
    paperTitle: 'Learning representations by back-propagating errors',
    paperVenue: 'Nature 1986',
    paperUrl: 'https://www.nature.com/articles/323533a0',
    parents: ['perceptron-1958', 'shannon-1948'],
    exploreHash: '#concept/backprop-1986',
    exploreLabel: 'Inspect backward gradient flow in 3D',
    concept: {
      structure: 'skip',
      accent: '#35d9ff',
      seed: 1986,
      plateTitle: 'Forward Activation hₗ',
      skipTitle: 'Reverse Gradient ∂L/∂W',
      plateSub: 'Chain-rule autodiff',
      inLabel: 'Forward h',
      outLabel: 'Loss L',
      dims: '∂L/∂h · hᵀ',
      role: 'Propagates exact error derivatives backward from loss to every weight matrix — accelerated 2×–5× today by Halo Triton/FA4 kernels.',
      modelPart: 'ffn-w2',
      modelLayerKind: 'attn',
      fallbackModel: 'inkling',
    },
  },
  {
    id: 'lstm-1997',
    year: 1997,
    yearLabel: '1997',
    pos: 0.295,
    weight: 'minor',
    domain: 'arch',
    title: 'Gated Recurrence (LSTM)',
    who: 'Hochreiter · Schmidhuber',
    equation: 'cₜ = fₜ ⊙ cₜ₋₁ + iₜ ⊙ gₜ',
    summary:
      'Introduced multiplicative input/forget/output gating to protect gradient flow — echoed directly in ShortConv B/C gates and DeltaNet.',
    paperTitle: 'Long Short-Term Memory',
    paperVenue: 'Neural Comp. 1997',
    paperUrl: 'https://direct.mit.edu/neco/article/9/8/1735/6109',
    parents: ['backprop-1986'],
    exploreHash: '#concept/lstm-1997',
    exploreLabel: 'Inspect gated cell in 3D',
    concept: {
      structure: 'gated',
      accent: '#ffc36b',
      seed: 1997,
      plateTitle: 'Forget & Input Gates (fₜ, iₜ)',
      auxTitle: 'Cell State cₜ',
      plateSub: 'Multiplicative recurrence',
      inLabel: 'xₜ, hₜ₋₁',
      outLabel: 'cₜ, hₜ',
      dims: 'fₜ⊙cₜ₋₁ + iₜ⊙gₜ',
      role: 'Additive cell-state highways with learned multiplicative gates stopped gradients from vanishing across long sequences.',
      modelPart: 'proj-2',
      modelLayerKind: 'conv',
      fallbackModel: 'voltron',
    },
  },
  {
    id: 'lenet-1998',
    year: 1998,
    yearLabel: '1998',
    pos: 0.33,
    weight: 'minor',
    domain: 'arch',
    title: 'Convolutional Networks (LeNet-5)',
    who: 'LeCun · Bottou · Bengio · Haffner',
    equation: '(I * K)(i,j) = ΣₘΣₙ I(i+m, j+n) K(m,n)',
    summary:
      'Shared sliding spatial kernels trained end-to-end with backprop — proving translation-equivariant local filters crush dense pixel MLPs.',
    paperTitle: 'Gradient-Based Learning Applied to Document Recognition',
    paperVenue: 'Proc. IEEE 1998',
    paperUrl: 'https://ieeexplore.ieee.org/document/726791',
    parents: ['backprop-1986'],
    exploreHash: '#concept/lenet-1998',
    exploreLabel: 'Inspect ConvNet stack in 3D',
    concept: {
      structure: 'pyramid',
      accent: '#5ee7ff',
      seed: 1998,
      stages: ['Conv 5×5', 'Pool', 'Conv 5×5', 'FC-120', 'FC-10'],
      plateTitle: 'Shared Sliding Kernel K',
      plateSub: 'Spatial weight sharing',
      inLabel: '32×32 Img',
      outLabel: '10 Digits',
      dims: '60K params · 5×5 conv',
      role: 'Sliding a small shared filter across space gave neural nets translation equivariance — later reborn in 1D as ShortConv.',
      modelPart: 'memory',
      modelLayerKind: 'conv',
      fallbackModel: 'voltron',
    },
  },
  {
    id: 'alexnet-2012',
    year: 2012,
    yearLabel: '2012',
    pos: 0.37,
    weight: 'major',
    domain: 'arch',
    title: 'AlexNet: Deep GPU CNNs, ReLU & Dropout',
    who: 'Krizhevsky · Sutskever · Hinton',
    equation: 'y = ReLU(W * x + b)   ·   60M params · 2× GTX 580',
    summary:
      'Shattered ImageNet by 10.8% top-5 error using 5 conv + 3 FC layers, ReLU activations, dropout, and CUDA GPU training — igniting the modern deep learning era.',
    paperTitle: 'ImageNet Classification with Deep Convolutional Neural Networks',
    paperVenue: 'NeurIPS 2012',
    paperUrl:
      'https://papers.nips.cc/paper_files/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html',
    parents: ['lenet-1998', 'backprop-1986'],
    exploreHash: '#concept/alexnet-2012',
    exploreLabel: 'Inspect AlexNet 3D',
    concept: {
      structure: 'pyramid',
      accent: '#ff9c59',
      seed: 2012,
      stages: ['Conv1 11×11', 'Conv2 5×5', 'Conv3–5 3×3', 'FC-4096 Drop', '1000-Way Head'],
      plateTitle: 'AlexNet 8-Layer GPU ConvNet',
      plateSub: 'ReLU + Dropout + CUDA',
      inLabel: '224×224 RGB',
      outLabel: '1k Classes',
      dims: '60M params · 5 Conv + 3 FC',
      role: 'Replaced saturating tanh with ReLU, regularized 4096-wide FC layers with dropout, and proved GPU matrix scale wins.',
      modelPart: 'memory',
      modelLayerKind: 'conv',
      fallbackModel: 'voltron',
    },
  },
  {
    id: 'bahdanau-2014',
    year: 2014,
    yearLabel: '2014',
    pos: 0.405,
    weight: 'minor',
    domain: 'arch',
    title: 'Neural Attention Alignment (Seq2Seq)',
    who: 'Bahdanau · Cho · Bengio',
    equation: 'cᵢ = Σⱼ αᵢⱼ hⱼ   ·   αᵢⱼ = softmax(eᵢⱼ)',
    summary:
      'Broke the fixed-vector sequence bottleneck by letting decoders dynamically attend over every encoder token — the direct ancestor of self-attention.',
    paperTitle: 'Neural Machine Translation by Jointly Learning to Align and Translate',
    paperVenue: 'arXiv:1409.0473',
    paperUrl: 'https://arxiv.org/abs/1409.0473',
    parents: ['lstm-1997', 'ising-1925'],
    exploreHash: '#concept/bahdanau-2014',
    exploreLabel: 'Inspect attention alignment in 3D',
    concept: {
      structure: 'pair',
      accent: '#ffd580',
      seed: 2014,
      plateTitle: 'Alignment Scores αᵢⱼ',
      auxTitle: 'Context Vector cᵢ',
      plateSub: 'Dynamic soft lookup',
      inLabel: 'Encoder hⱼ',
      outLabel: 'Context cᵢ',
      dims: 'Σⱼ αᵢⱼ hⱼ',
      role: 'Instead of compressing a whole sentence into one hidden vector, each output step softly indexes all source states.',
      modelPart: 'memory',
      modelLayerKind: 'attn',
      fallbackModel: 'voltron',
    },
  },
  {
    id: 'batchnorm-2015',
    year: 2015.1,
    yearLabel: '2015',
    pos: 0.44,
    weight: 'minor',
    domain: 'arch',
    title: 'Normalization Layers (BatchNorm → LayerNorm)',
    who: 'Ioffe · Szegedy · Ba · Kiros · Hinton',
    equation: 'y = γ · (x − μ) / √(σ² + ε) + β',
    summary:
      'Stabilized activation scales across deep stacks, enabling higher learning rates and evolving into per-token LayerNorm and RMSNorm.',
    paperTitle: 'Batch Normalization: Accelerating Deep Network Training',
    paperVenue: 'arXiv:1502.03167',
    paperUrl: 'https://arxiv.org/abs/1502.03167',
    parents: ['alexnet-2012'],
    exploreHash: '#concept/batchnorm-2015',
    exploreLabel: 'Inspect norm stabilizer in 3D',
    concept: {
      structure: 'single',
      accent: '#46f5de',
      seed: 20150,
      plateTitle: 'Activation Normalizer',
      plateSub: 'Scale & shift stabilizer',
      inLabel: 'Raw x',
      outLabel: 'Normed y',
      dims: 'γ·(x−μ)/σ + β',
      role: 'Re-centers and rescales hidden distributions before every block so gradients stay well-conditioned across 50+ layers.',
      modelPart: 'mix',
      modelLayerKind: 'attn',
      fallbackModel: 'voltron',
    },
  },
  {
    id: 'resnet-2015',
    year: 2015.9,
    yearLabel: '2015',
    pos: 0.475,
    weight: 'major',
    domain: 'arch',
    title: 'Residual Skip Highways (ResNet)',
    who: 'He · Zhang · Ren · Sun',
    equation: 'xₗ₊₁ = xₗ + F(xₗ)',
    summary:
      'Identity skip pathways solved deep degradation for 152+ layer networks and created the residual stream highway arching over every layer in Neural Atlas.',
    paperTitle: 'Deep Residual Learning for Image Recognition',
    paperVenue: 'arXiv:1512.03385',
    paperUrl: 'https://arxiv.org/abs/1512.03385',
    parents: ['alexnet-2012', 'batchnorm-2015', 'lstm-1997'],
    exploreHash: '#concept/resnet-2015',
    exploreLabel: 'Inspect residual highway in 3D',
    concept: {
      structure: 'skip',
      accent: '#ffc36b',
      seed: 2015,
      plateTitle: 'Residual Block F(xₗ)',
      skipTitle: 'Identity Highway +xₗ',
      plateSub: 'Skip connection merge',
      inLabel: 'Stream xₗ',
      outLabel: 'xₗ + F(xₗ)',
      dims: 'Identity bypass',
      role: 'Lets layers learn small additive refinements on top of an unimpeded gradient superhighway from input to output.',
      modelPart: 'collect',
      modelLayerKind: 'first',
      fallbackModel: 'voltron',
    },
  },
  {
    id: 'transformer-2017',
    year: 2017,
    yearLabel: '2017',
    pos: 0.52,
    weight: 'major',
    domain: 'arch',
    title: 'The Transformer (Attention Is All You Need)',
    who: 'Vaswani · Shazeer · Parmar · Uszkoreit · Jones · Gomez · Kaiser · Polosukhin',
    equation: 'Attn(Q,K,V) = softmax(Q·Kᵀ / √dₖ) · V',
    summary:
      'Replaced sequential recurrence with parallel multi-head self-attention + residual MLP blocks — the root commit of every LLM family here.',
    paperTitle: 'Attention Is All You Need',
    paperVenue: 'arXiv:1706.03762',
    paperUrl: 'https://arxiv.org/abs/1706.03762',
    parents: ['bahdanau-2014', 'hopfield-1982', 'resnet-2015'],
    exploreHash: '#concept/transformer-2017',
    exploreLabel: 'Inspect Transformer block in 3D',
    concept: {
      structure: 'pair',
      accent: '#ffc36b',
      seed: 2017,
      plateTitle: 'Multi-Head Self-Attention',
      auxTitle: 'Position-Wise MLP',
      plateSub: 'Q·Kᵀ/√dₖ → FFN',
      inLabel: 'Tokens X',
      outLabel: 'Block Out',
      dims: 'MHA + Residual MLP',
      role: 'Every token attends directly to every other token in parallel matrix multiplies, unlocking massive GPU scaling.',
      modelPart: 'memory',
      modelLayerKind: 'attn',
      fallbackModel: 'qwen-0.5b',
    },
  },
  {
    id: 'bert-gpt-2018',
    year: 2018,
    yearLabel: '2018',
    pos: 0.555,
    weight: 'minor',
    domain: 'arch',
    title: 'Pre-trained Foundation Transformers (GPT & BERT)',
    who: 'Radford et al. · Devlin · Chang · Lee · Toutanova',
    equation: 'L = −Σ log P(xₜ | x_{<t})   ·   Masked LM',
    summary:
      'Showed unsupervised pre-training of decoder-only (GPT) and bidirectional encoder (BERT) Transformers transfers broadly across tasks.',
    paperTitle: 'BERT: Pre-training of Deep Bidirectional Transformers',
    paperVenue: 'arXiv:1810.04805',
    paperUrl: 'https://arxiv.org/abs/1810.04805',
    parents: ['transformer-2017', 'shannon-1948'],
    exploreHash: '#concept/bert-gpt-2018',
    exploreLabel: 'Inspect causal vs bidirectional mask',
    concept: {
      structure: 'pair',
      accent: '#a38bff',
      seed: 2018,
      plateTitle: 'Causal Decoder (GPT)',
      auxTitle: 'Bidirectional Encoder (BERT)',
      plateSub: 'Pre-training objectives',
      inLabel: 'Unlabeled Text',
      outLabel: 'Representations',
      dims: 'Next-token / MLM',
      role: 'Causal masks power generative LLMs (Voltron, Qwen, Inkling), while bidirectional masks power embedders (HobbyLM-Embed).',
      modelPart: 'memory',
      modelLayerKind: 'attn',
      fallbackModel: 'hobbylm-embed',
    },
  },
  {
    id: 'rmsnorm-2019',
    year: 2019,
    yearLabel: '2019',
    pos: 0.59,
    weight: 'minor',
    domain: 'arch',
    title: 'RMSNorm Pre-Normalization',
    who: 'Zhang · Sennrich',
    equation: 'x̂ = (x / √(mean(x²) + ε)) ⊙ γ',
    summary:
      'Dropped mean-centering from LayerNorm for faster, stabler pre-norm residual scaling at the entry of every modern decoder block.',
    paperTitle: 'Root Mean Square Layer Normalization',
    paperVenue: 'arXiv:1910.07467',
    paperUrl: 'https://arxiv.org/abs/1910.07467',
    parents: ['batchnorm-2015', 'transformer-2017'],
    exploreHash: '#concept/rmsnorm-2019',
    exploreLabel: 'Inspect RMSNorm gate in 3D',
    concept: {
      structure: 'single',
      accent: '#46f5de',
      seed: 2019,
      plateTitle: 'RMSNorm Vector Scale γ',
      plateSub: 'Zero-mean-free norm',
      inLabel: 'Residual x',
      outLabel: 'Scaled x̂',
      dims: 'O(d) elementwise',
      role: 'Matches LayerNorm stability with fewer reductions — used 2× to 4× inside every layer of Voltron, Inkling, Qwen, and Muse Glimmer.',
      modelPart: 'mix',
      modelLayerKind: 'attn',
      fallbackModel: 'voltron',
    },
  },
  {
    id: 'ddpm-2020',
    year: 2020.4,
    yearLabel: '2020',
    pos: 0.625,
    weight: 'minor',
    domain: 'physics',
    title: 'Denoising Diffusion Models (DDPM)',
    who: 'Ho · Jain · Abbeel · Sohl-Dickstein',
    equation: 'L = E[‖ε − ε_θ(√ᾱₜ x₀ + √(1−ᾱₜ) ε, t)‖²]',
    summary:
      'Connected non-equilibrium thermodynamics to iterative score denoising — powering image/video generators and self-speculative diffusion LLMs like ZAYA1.5.',
    paperTitle: 'Denoising Diffusion Probabilistic Models',
    paperVenue: 'arXiv:2006.11239',
    paperUrl: 'https://arxiv.org/abs/2006.11239',
    parents: ['ising-1925', 'resnet-2015'],
    exploreHash: '#concept/ddpm-2020',
    exploreLabel: 'Inspect score denoiser in 3D',
    concept: {
      structure: 'pair',
      accent: '#ff7aa8',
      seed: 20200,
      plateTitle: 'Forward Noise q(xₜ|x₀)',
      auxTitle: 'Reverse Denoiser ε_θ',
      plateSub: 'Score-matching flow',
      inLabel: 'Noisy xₜ',
      outLabel: 'Clean x₀',
      dims: 'Iterative score',
      role: 'Reverses gradual Gaussian/mask corruption step by step — now fused with autoregressive verification for 2.1× faster LLM drafting.',
      modelPart: 'memory',
      modelLayerKind: 'attn',
      fallbackModel: 'zaya',
    },
  },
  {
    id: 'vit-scaling-2020',
    year: 2020.8,
    yearLabel: '2020',
    pos: 0.66,
    weight: 'major',
    domain: 'arch',
    title: 'Scaling Laws & Vision Transformers (ViT)',
    who: 'Kaplan et al. · Dosovitskiy et al.',
    equation: 'L(N,D,C) ∝ N⁻ᵃ   ·   Patches → Transformer',
    summary:
      'Proved smooth power-law gains with compute/data/params and unified vision with language by feeding image patches directly into pure Transformers.',
    paperTitle: 'An Image is Worth 16×16 Words (ViT) & Scaling Laws',
    paperVenue: 'arXiv:2010.11929',
    paperUrl: 'https://arxiv.org/abs/2010.11929',
    parents: ['alexnet-2012', 'transformer-2017'],
    exploreHash: '#concept/vit-scaling-2020',
    exploreLabel: 'Inspect ViT Patches 3D',
    concept: {
      structure: 'pair',
      accent: '#ffc36b',
      seed: 20208,
      plateTitle: '16×16 Patch Projection',
      auxTitle: 'Unified Transformer Stack',
      plateSub: 'Modality-agnostic tokens',
      inLabel: 'Image / Text',
      outLabel: 'Joint Latent',
      dims: 'N^{-α} scaling',
      role: 'Collapsed CNNs and LMs onto one architecture: chop pixels, audio, or text into patch tokens and scale the exact same stack.',
      modelPart: 'proj-0',
      modelLayerKind: 'attn',
      fallbackModel: 'muse-glimmer-30b',
    },
  },
  {
    id: 'swiglu-rope-2020',
    year: 2021.1,
    yearLabel: '2020–21',
    pos: 0.695,
    weight: 'major',
    domain: 'arch',
    title: 'SwiGLU & Rotary Position Embeddings (RoPE)',
    who: 'Noam Shazeer · Jianlin Su et al.',
    equation: 'SwiGLU = (SiLU(xW₁) ⊙ xW₃)W₂   ·   R(mθ)q',
    summary:
      'Bilinear SiLU-gated MLPs paired with relative rotary complex phase encodings — standard across Voltron, Inkling, Muse Glimmer, HobbyLM, ZAYA, and Qwen.',
    paperTitle: 'GLU Variants Improve Transformer & RoFormer',
    paperVenue: 'arXiv:2104.09864',
    paperUrl: 'https://arxiv.org/abs/2104.09864',
    parents: ['transformer-2017', 'quantum-1926', 'lstm-1997'],
    exploreHash: '#concept/swiglu-rope-2020',
    exploreLabel: 'Inspect SwiGLU gate in 3D',
    concept: {
      structure: 'gated',
      accent: '#ff9c59',
      seed: 20210,
      plateTitle: 'Gate W₁ · Up W₃',
      auxTitle: 'Down Projection W₂',
      plateSub: 'Bilinear SiLU MLP',
      inLabel: 'Normed h',
      outLabel: 'SwiGLU(h)',
      dims: '(SiLU(xW₁)⊙xW₃)W₂',
      role: 'Two parallel projections multiply elementwise before projecting back down — consistently outperforming ReLU MLPs at matched FLOPs.',
      modelPart: 'ffn-w1',
      modelLayerKind: 'attn',
      fallbackModel: 'voltron',
    },
  },
  {
    id: 'lora-2021',
    year: 2021.5,
    yearLabel: '2021',
    pos: 0.73,
    weight: 'major',
    domain: 'arch',
    title: 'Low-Rank Adaptation (LoRA)',
    who: 'Edward Hu et al.',
    equation: 'W′ = W₀ + (α/r) · B·A   (r ≪ d)',
    summary:
      'Freezes the stationary base model and injects tiny low-rank ΔW adapters — enabling Voltron’s hot-swappable 32–96 MB specialist cartridges and Halo SFT.',
    paperTitle: 'LoRA: Low-Rank Adaptation of Large Language Models',
    paperVenue: 'arXiv:2106.09685',
    paperUrl: 'https://arxiv.org/abs/2106.09685',
    parents: ['transformer-2017', 'backprop-1986'],
    exploreHash: '#concept/lora-2021',
    exploreLabel: 'Inspect LoRA ΔW adapter in 3D',
    concept: {
      structure: 'lora',
      accent: '#ffc36b',
      seed: 20215,
      plateTitle: 'Frozen Base W₀',
      auxTitle: 'Low-Rank ΔW = B·A',
      plateSub: 'Hot-swappable adapter',
      inLabel: 'x',
      outLabel: '(W₀ + B·A)x',
      dims: 'rank r ≪ d',
      role: 'Updates <1% of parameters via two skinny rank-r matrices riding parallel to the frozen base — zero base weight reload.',
      modelPart: 'proj-0',
      modelLayerKind: 'attn',
      fallbackModel: 'voltron',
      supportedModels: ['voltron', 'inkling', 'muse-glimmer-30b', 'cua-s1'],
    },
  },
  {
    id: 'flashattn-2022',
    year: 2022.4,
    yearLabel: '2022',
    pos: 0.765,
    weight: 'minor',
    domain: 'arch',
    title: 'FlashAttention (IO-Aware Tiled SRAM)',
    who: 'Tri Dao et al.',
    equation: 'O(N) HBM via online softmax tiling',
    summary:
      'Rewrote exact attention around GPU SRAM tiling — evolving into Split-FA3 (@abhibuilds) and FA4 (@pranavkarra) powering 3.2×–5.09× Halo speedups.',
    paperTitle: 'FlashAttention: Fast and Memory-Efficient Exact Attention',
    paperVenue: 'arXiv:2205.14135',
    paperUrl: 'https://arxiv.org/abs/2205.14135',
    parents: ['transformer-2017'],
    exploreHash: '#concept/flashattn-2022',
    exploreLabel: 'Inspect SRAM tiled attention in 3D',
    concept: {
      structure: 'pair',
      accent: '#46f5de',
      seed: 2022,
      plateTitle: 'On-Chip SRAM Tile (Qᵢ, Kⱼ)',
      auxTitle: 'Online Softmax Accumulator',
      plateSub: 'IO-aware exact attention',
      inLabel: 'HBM Q,K,V',
      outLabel: 'O(N) HBM Out',
      dims: 'Zero N×N matrix in HBM',
      role: 'Never materializes the quadratic N×N attention matrix in slow GPU HBM — streams blocks through fast on-chip SRAM instead.',
      modelPart: 'memory',
      modelLayerKind: 'attn',
      fallbackModel: 'inkling',
    },
  },
  {
    id: 'gqa-2023',
    year: 2023.4,
    yearLabel: '2023',
    pos: 0.798,
    weight: 'major',
    domain: 'arch',
    title: 'Grouped-Query Attention (GQA)',
    who: 'Joshua Ainslie et al.',
    equation: 'H_q queries share H_kv ≪ H_q key/value heads',
    summary:
      'Slashed KV-cache bandwidth 4×–16× with near-MHA quality — enabling 16Q/4KV Voltron, 24Q/8KV Inkling, and 32Q/2KV Muse Glimmer 30B.',
    paperTitle: 'GQA: Training Generalized Multi-Query Transformer Models',
    paperVenue: 'arXiv:2305.13245',
    paperUrl: 'https://arxiv.org/abs/2305.13245',
    parents: ['transformer-2017', 'flashattn-2022'],
    exploreHash: '#concept/gqa-2023',
    exploreLabel: 'Inspect GQA head sharing in 3D',
    concept: {
      structure: 'pair',
      accent: '#74b9ff',
      seed: 20234,
      plateTitle: 'Query Heads (H_q)',
      auxTitle: 'Shared KV Cache (H_kv)',
      plateSub: '4×–16× smaller KV cache',
      inLabel: 'H_q Queries',
      outLabel: 'Shared KV Out',
      dims: 'H_kv ≪ H_q',
      role: 'Groups multiple query heads onto each Key/Value head — slashing KV memory traffic during long-context decode.',
      modelPart: 'proj-1',
      modelLayerKind: 'attn',
      fallbackModel: 'voltron',
    },
  },
  {
    id: 'ssm-deltanet-2023',
    year: 2023.9,
    yearLabel: '2023–24',
    pos: 0.83,
    weight: 'minor',
    domain: 'arch',
    title: 'Selective State Spaces & Gated DeltaNet',
    who: 'Gu · Dao · Yang et al.',
    equation: 'Sₜ = αₜ Sₜ₋₁ + βₜ (vₜ − Sₜ₋₁kₜ)kₜᵀ',
    summary:
      'Linear-time O(1)-state recurrent memory mixing paired with periodic attention — the exact 3:1 hybrid backbone of Qwen4-35B-A3B.',
    paperTitle: 'Mamba & Gated Delta Networks',
    paperVenue: 'arXiv:2412.06464',
    paperUrl: 'https://arxiv.org/abs/2412.06464',
    parents: ['lstm-1997', 'transformer-2017'],
    exploreHash: '#concept/ssm-deltanet-2023',
    exploreLabel: 'Inspect DeltaNet state update in 3D',
    concept: {
      structure: 'pair',
      accent: '#a38bff',
      seed: 20239,
      plateTitle: 'Fast-Weight State Sₜ',
      auxTitle: 'Delta Rule Erase + Write',
      plateSub: 'O(1) linear-time memory',
      inLabel: 'kₜ, vₜ, βₜ',
      outLabel: 'Sₜ qₜ',
      dims: 'Fixed-size state S',
      role: 'Replaces growing KV caches with a fixed-size matrix state updated by the delta rule at every token step.',
      modelPart: 'memory',
      modelLayerKind: 'first',
      fallbackModel: 'qwen4',
      supportedModels: ['qwen4'],
    },
  },
  {
    id: 'sparse-moe-2024',
    year: 2024.1,
    yearLabel: '2024',
    pos: 0.86,
    weight: 'major',
    domain: 'arch',
    title: 'Sparse Top-K Mixture-of-Experts',
    who: 'Shazeer · Fedus · Mixtral · DeepSeek',
    equation: 'y = Σ_{e∈TopK} pₑ · FFNₑ(x)',
    summary:
      'Decoupled stored knowledge from per-token compute — activating 8 of 128 experts in Inkling-2-Mini and 36M of 140M in HobbyLM-Embed.',
    paperTitle: 'Mixtral of Experts & Outrageously Large Neural Networks',
    paperVenue: 'arXiv:2401.04088',
    paperUrl: 'https://arxiv.org/abs/2401.04088',
    parents: ['swiglu-rope-2020', 'shannon-1948'],
    exploreHash: '#concept/sparse-moe-2024',
    exploreLabel: 'Inspect sparse MoE router in 3D',
    concept: {
      structure: 'moe',
      accent: '#c28bff',
      seed: 20241,
      plateTitle: 'Top-K Gating Router',
      auxTitle: 'Active Expert FFNs',
      plateSub: 'Sparse conditional compute',
      inLabel: 'Token h',
      outLabel: 'Σ pₑ FFNₑ(h)',
      dims: 'Top-K of N experts',
      role: 'A lightweight router picks only K tiny specialist FFNs per token, multiplying model capacity without multiplying FLOPs.',
      modelPart: 'moeMix',
      modelLayerKind: 'moe',
      fallbackModel: 'inkling',
      supportedModels: ['inkling', 'hobbylm-embed', 'hobbylm-1b', 'zaya', 'qwen4'],
    },
  },
  {
    id: 'trellis-quant-2024',
    year: 2024.6,
    yearLabel: '2024',
    pos: 0.89,
    weight: 'minor',
    domain: 'math',
    title: 'Incoherence Rotations & Trellis Quantization',
    who: 'Tseng · QuIP# · QTIP · ISTA-DASLab',
    equation: 'W ≈ R · TrellisDecode(0.5–2 bpw)',
    summary:
      'Random orthogonal rotations flatten weight outliers so lattice/trellis decoders crush 26B models into sub-1 GB GPU residency.',
    paperTitle: 'QTIP: Quantization with Trellises and Incoherence Processing',
    paperVenue: 'arXiv:2406.11235',
    paperUrl: 'https://arxiv.org/abs/2406.11235',
    parents: ['shannon-1948', 'quantum-1926'],
    exploreHash: '#concept/trellis-quant-2024',
    exploreLabel: 'Inspect trellis codebook in 3D',
    concept: {
      structure: 'pair',
      accent: '#5ee7ff',
      seed: 20246,
      plateTitle: 'Hadamard Rotation R·W',
      auxTitle: '0.5–2b Trellis Codebook',
      plateSub: 'Outlier-free compression',
      inLabel: 'BF16 Weights',
      outLabel: '0.5b+2b Packed',
      dims: '18.9 GB → 617 MB',
      role: 'Spreads extreme weight outliers uniformly via orthogonal rotation so sub-bit trellis decoders preserve ~96% of BF16 reasoning.',
      modelPart: 'proj-0',
      modelLayerKind: 'attn',
      fallbackModel: 'inkling',
    },
  },
  {
    id: 'hybrid-shortconv-2025',
    year: 2025.4,
    yearLabel: '2025',
    pos: 0.918,
    weight: 'major',
    domain: 'slm',
    title: 'Hybrid ShortConv + GQA (Liquid LFM)',
    who: 'Liquid AI (LFM2 / LFM3)',
    equation: 'y = (C ⊙ Conv1D_k7(B ⊙ X)) · W_out',
    summary:
      'Replaced over half of attention layers with O(1)-cache 7-tap gated causal convolutions — achieving 300+ tok/s edge speed in 1–1.5 GB RAM.',
    paperTitle: 'Liquid Foundation Models (LFM2 / LFM3 Hybrid)',
    paperVenue: 'Liquid AI 2025',
    paperUrl: 'https://huggingface.co/LiquidAI/LFM3-1.7B',
    parents: ['gqa-2023', 'ssm-deltanet-2023', 'lenet-1998'],
    exploreHash: '#concept/hybrid-shortconv-2025',
    exploreLabel: 'Inspect ShortConv k=7 in 3D',
    concept: {
      structure: 'gated',
      accent: '#46f5de',
      seed: 20254,
      plateTitle: 'B-Gate · 7-Tap Causal Conv1D',
      auxTitle: 'C-Gate · Out Proj',
      plateSub: 'O(1) edge sequence mixer',
      inLabel: 'Stream X',
      outLabel: 'Mixed Y',
      dims: 'k=7 depthwise conv',
      role: 'Replaces expensive quadratic attention in 13 of 24 layers with a constant-memory 7-token gated convolution.',
      modelPart: 'memory',
      modelLayerKind: 'conv',
      fallbackModel: 'voltron',
      supportedModels: ['voltron', 'inkling'],
    },
  },
  {
    id: 'specialists-2025',
    year: 2025.8,
    yearLabel: '2025',
    pos: 0.942,
    weight: 'minor',
    domain: 'slm',
    title: 'Ultra-Compact Specialists (HobbyLM · CUA-S1 · ZAYA)',
    who: 'Fuel Labs · cua-ai · Zyphra',
    equation: '2.8 MB UTF-8 1-pass · 84 MB MoE · CCA Latent KV',
    summary:
      'Task-focused sub-1B and compressed-latent architectures proving specialized small models beat giant generalists on latency and cost.',
    paperTitle: 'HobbyLM-Embed · CUA-S1 · ZAYA1 CCA Releases',
    paperVenue: 'HF Hub 2025–26',
    paperUrl: 'https://huggingface.co/Zyphra/ZAYA1-8B',
    parents: ['sparse-moe-2024', 'gqa-2023', 'ddpm-2020'],
    exploreHash: '#network',
    exploreLabel: 'Explore SLM Network',
  },
  {
    id: 'voltron-2026',
    year: 2026.7,
    yearLabel: '2026',
    pos: 0.966,
    weight: 'major',
    domain: 'slm',
    title: 'Voltron-1.3-mini · Shared LoRA + Audio C2C + Closure',
    who: '@kvnloo (Zer0)',
    equation: '1.50 GB Q4+Q3w2 · 39.8% → 83.4% MATH-500 · 216k TPU',
    summary:
      'One stationary 1.50 GB LFM3 backbone hosting 96 MB LoRA cartridges, 98.3% linear 6-layer Audio C2C KV transfer, and 317.7 tok/s M5 MLX.',
    paperTitle: 'lfm3-mlx · Shared-Backbone LoRA & Spot TPU Eval',
    paperVenue: 'GitHub 2026',
    paperUrl: 'https://github.com/kvnloo/lfm3-mlx',
    parents: ['hybrid-shortconv-2025', 'lora-2021', 'swiglu-rope-2020'],
    exploreHash: '#exp/math500-rescue',
    exploreLabel: 'Replay MATH-500 rescue trace',
  },
  {
    id: 'inkling-frontier-2026',
    year: 2026.95,
    yearLabel: 'Dec 2026',
    pos: 0.988,
    weight: 'major',
    domain: 'slm',
    title: 'Dec 2026 Frontier · 617 MB Inkling & Halo BF16 Kernels',
    who: 'Thinking Machines · @shinboson · @pranavkarra · @abhibuilds · @clasher11102',
    equation: '617.6 MB LAMQ · 5.09× B200 · 3.20× H200 · 2.03× Muse 30B',
    summary:
      'Looped-depth 26.4B Inkling running at 95.7% BF16 in 617.6 MB GPU RAM (@shinboson) and pure-BF16 Halo kernels hitting 2.03×–5.09× across Inkling & Meta Muse-Glimmer-30B.',
    paperTitle: 'LookAtMyQuant & White Circle Halo Competition',
    paperVenue: 'HF Hub Dec 2026',
    paperUrl: 'https://huggingface.co/shinmegamiboson/Inkling-2-Mini-LookAtMyQuant-0.6-8.7GB',
    parents: ['sparse-moe-2024', 'trellis-quant-2024', 'flashattn-2022', 'hybrid-shortconv-2025'],
    exploreHash: '#c/inkling-lookatmyquant',
    exploreLabel: 'Open @shinboson 3D lens',
  },
])

export function timelineNodeById(id) {
  if (!id) return null
  return TIMELINE_NODES.find(n => n.id === id) || null
}

export function timelineChildrenOf(id) {
  return TIMELINE_NODES.filter(n => n.parents.includes(id))
}

export function filterTimelineNodes(domain = 'all') {
  if (!domain || domain === 'all') return TIMELINE_NODES
  return TIMELINE_NODES.filter(n => n.domain === domain)
}

/**
 * Given a timeline milestone with a standalone `concept` specimen and the model ID the user
 * was inspecting before opening the timeline, resolve the best concrete layer/component hash
 * inside that model so the contextual hint can say:
 *   "See this technology in <Model You Were Looking At> ↗"
 */
export function resolveConceptModelTarget(node, previousModelId = 'voltron', catalog = []) {
  const c = node?.concept
  const validModels = catalog.filter(m => m.id !== 'network')
  const byId = id => validModels.find(m => m.id === id) || null

  const cleanPrior =
    previousModelId && previousModelId !== 'network' && byId(previousModelId) ? previousModelId : 'voltron'
  const fallbackId = c?.fallbackModel && byId(c.fallbackModel) ? c.fallbackModel : 'voltron'
  const supported = Array.isArray(c?.supportedModels) && c.supportedModels.length ? c.supportedModels : null
  const exact = !supported || supported.includes(cleanPrior)
  const targetModelId = exact ? cleanPrior : fallbackId
  const targetModel = byId(targetModelId) || byId('voltron') || { id: targetModelId, name: targetModelId }
  const priorModel = byId(cleanPrior) || targetModel

  // Pick a genuine layer number inside targetModel that exemplifies c.modelLayerKind
  const pickLayer = (modelId, kind) => {
    if (modelId === 'voltron') return kind === 'conv' || kind === 'first' ? 1 : 3
    if (modelId === 'inkling') return kind === 'moe' ? 12 : kind === 'conv' ? 7 : 6
    if (modelId === 'muse-glimmer-30b') return kind === 'attn' ? 4 : 1
    if (modelId === 'qwen4') return kind === 'attn' ? 4 : 1
    if (modelId === 'hobbylm-embed') return kind === 'moe' ? 7 : 1
    if (modelId === 'hobbylm-1b') return kind === 'moe' ? 4 : 1
    if (modelId === 'cua-s1') return 1
    if (modelId === 'zaya') return 5
    if (modelId === 'qwen-0.5b') return 3
    if (modelId === 'qwen3.5-4b') return 4
    if (modelId === 'qwen3.8-27b') return 4
    return 1
  }

  const pickPart = (modelId, rawPart, kind) => {
    if (modelId === 'qwen4') return null
    if (!rawPart) return null
    if (rawPart === 'moeMix' && !['inkling', 'hobbylm-embed', 'hobbylm-1b', 'zaya'].includes(modelId))
      return 'ffn-w1'
    if (rawPart === 'proj-2' && modelId !== 'voltron') return 'proj-0'
    if (kind === 'conv' && modelId !== 'voltron' && modelId !== 'inkling' && rawPart === 'memory')
      return 'memory'
    return rawPart
  }

  const layer = pickLayer(targetModelId, c?.modelLayerKind || 'attn')
  const part = pickPart(targetModelId, c?.modelPart, c?.modelLayerKind)
  const hash =
    node?.id === 'lora-2021' && targetModelId === 'voltron'
      ? '#exp/stoa-lora'
      : node?.id === 'trellis-quant-2024' && targetModelId === 'inkling'
        ? '#c/inkling-lookatmyquant'
        : node?.id === 'flashattn-2022' && targetModelId === 'inkling'
          ? '#c/inkling-halo-bf16'
          : part
            ? `#${targetModelId}/layer/${layer}/${part}`
            : `#${targetModelId}/layer/${layer}`

  return {
    modelId: targetModel.id,
    modelName: targetModel.name,
    hash,
    layer,
    part,
    exact,
    priorModelId: priorModel.id,
    priorModelName: priorModel.name,
    priorHash: `#${priorModel.id}`,
  }
}

/**
 * Evenly spaced display positions [0.04, 0.96] for narrow (<900px) Vernier tape so densely clustered
 * 2012-2026 milestones never collide visually, with exact monotone conversion back to authored `pos`.
 */
export function displayPositionsFor(nodes = TIMELINE_NODES) {
  const n = nodes.length
  if (!n) return []
  if (n === 1) return [0.5]
  return nodes.map((_, i) => 0.04 + (i / (n - 1)) * 0.92)
}

export function authoredToDisplay(authoredPos, nodes = TIMELINE_NODES) {
  if (!nodes.length) return Math.max(0, Math.min(1, authoredPos || 0))
  const disp = displayPositionsFor(nodes)
  if (authoredPos <= nodes[0].pos) return disp[0]
  if (authoredPos >= nodes[nodes.length - 1].pos) return disp[disp.length - 1]
  for (let i = 0; i < nodes.length - 1; i++) {
    const a = nodes[i].pos
    const b = nodes[i + 1].pos
    if (authoredPos >= a && authoredPos <= b) {
      const t = b > a ? (authoredPos - a) / (b - a) : 0
      return disp[i] + t * (disp[i + 1] - disp[i])
    }
  }
  return disp[0]
}

export function displayToAuthored(displayPos, nodes = TIMELINE_NODES) {
  if (!nodes.length) return Math.max(0, Math.min(1, displayPos || 0))
  const disp = displayPositionsFor(nodes)
  if (displayPos <= disp[0]) return nodes[0].pos
  if (displayPos >= disp[disp.length - 1]) return nodes[nodes.length - 1].pos
  for (let i = 0; i < disp.length - 1; i++) {
    const a = disp[i]
    const b = disp[i + 1]
    if (displayPos >= a && displayPos <= b) {
      const t = b > a ? (displayPos - a) / (b - a) : 0
      return nodes[i].pos + t * (nodes[i + 1].pos - nodes[i].pos)
    }
  }
  return nodes[0].pos
}

/**
 * Dual-weight magnetic sticky snapping along the chronological X-axis [0, 1].
 * Each milestone owns its Voronoi cell so neighboring landmarks never steal focus:
 * - Major breakthroughs have a wide, deep magnetic well (hard sticky)
 * - Minor breakthroughs have a gentle tactile well (soft sticky)
 * Returns { visualPos, activeNode, stickKind: 'hard'|'soft'|'free', locked: boolean }
 */
export function stickyTimelineSnap(rawPos, nodes = TIMELINE_NODES) {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(rawPos) ? rawPos : 0))
  if (!nodes.length) return { visualPos: clamped, activeNode: null, stickKind: 'free', locked: false }

  let nearest = nodes[0]
  let bestDist = Math.abs(clamped - nearest.pos)
  for (const n of nodes) {
    const d = Math.abs(clamped - n.pos)
    if (d < bestDist) {
      bestDist = d
      nearest = n
    }
  }

  if (nearest.weight === 'major') {
    const MAJOR_RADIUS = 0.024
    const MAJOR_LOCK = 0.012
    if (bestDist <= MAJOR_LOCK + 1e-9) {
      return { visualPos: nearest.pos, activeNode: nearest, stickKind: 'hard', locked: true }
    }
    if (bestDist <= MAJOR_RADIUS + 1e-9) {
      const t = (bestDist - MAJOR_LOCK) / (MAJOR_RADIUS - MAJOR_LOCK)
      const pull = 1 - t * t * (3 - 2 * t)
      const visualPos = clamped + (nearest.pos - clamped) * (0.86 * pull)
      return { visualPos, activeNode: nearest, stickKind: 'hard', locked: false }
    }
    return { visualPos: clamped, activeNode: nearest, stickKind: 'free', locked: false }
  }

  const MINOR_RADIUS = 0.014
  const MINOR_LOCK = 0.0045
  if (bestDist <= MINOR_LOCK + 1e-9) {
    return { visualPos: nearest.pos, activeNode: nearest, stickKind: 'soft', locked: true }
  }
  if (bestDist <= MINOR_RADIUS + 1e-9) {
    const t = (bestDist - MINOR_LOCK) / (MINOR_RADIUS - MINOR_LOCK)
    const pull = 1 - t * t
    const visualPos = clamped + (nearest.pos - clamped) * (0.42 * pull)
    return { visualPos, activeNode: nearest, stickKind: 'soft', locked: false }
  }

  return { visualPos: clamped, activeNode: nearest, stickKind: 'free', locked: false }
}

/**
 * Filter & sort MODEL_CATALOG for the minimal #model-picker organizer.
 * Supports sort: 'family' | 'time' | 'ram' | 'params' | 'complexity' and tech tag filtering.
 */
export function organizeModels(models, { sort = 'family', tag = 'all', minResidentGb } = {}) {
  const list = models.filter(m => {
    if (!tag || tag === 'all') return true
    return Array.isArray(m.tags) && m.tags.includes(tag)
  })
  if (sort === 'family') return list

  const ramOf = m => {
    const r = minResidentGb ? minResidentGb(m) : m.sizeGb
    return r == null ? Infinity : r
  }
  const paramsOf = m => (m.paramsB == null ? Infinity : m.paramsB)
  const yearOf = m => m.year ?? 2026
  const depthOf = m => m.complexity ?? m.archSpec?.layers ?? 0

  return [...list].sort((a, b) => {
    if (a.id === 'network') return 1
    if (b.id === 'network') return -1
    if (sort === 'time') return yearOf(a) - yearOf(b) || paramsOf(a) - paramsOf(b)
    if (sort === 'ram') return ramOf(a) - ramOf(b) || paramsOf(a) - paramsOf(b)
    if (sort === 'params') return paramsOf(a) - paramsOf(b)
    if (sort === 'complexity') return depthOf(b) - depthOf(a) || paramsOf(b) - paramsOf(a)
    return 0
  })
}
