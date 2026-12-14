import * as THREE from 'three'
import { OUTCOME_META } from './data.js'

const LAYER_COLORS = {
  conv: 0x4de6cf,
  sliding_attention: 0x60b9ff,
  full_attention: 0xb191ff,
}

const SLICE_FINISH = [690.1, 366.0, 333.0, 797.5, 796.3, 797.5]

export class FleetScene {
  constructor(viewportEl, labelsEl, data, callbacks) {
    this.viewport = viewportEl
    this.labelsEl = labelsEl
    this.data = data
    this.cb = callbacks
    this.stop = 'network' // 'network' | 'swarm' | 'backbone' | 'live'
    this.subModel = 'voltron' // 'voltron' | 'inkling'
    this.inklingMode = 'physical' // 'physical' | 'unrolled'
    this.selectedCartridge = 0
    this.selectedLayer = 2 // 0-indexed (Layer 03 = first Full Attn)
    this.selectedModelId = 'voltron-1.3'
    this.selectedItem = -1
    this.benchFilter = -1
    this.frontierS = 797.5
    this.liveFrame = null
    this.reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false

    this.yaw = 0
    this.pitch = 0.24
    this.dist = 15.5
    this.tYaw = 0
    this.tPitch = 0.24
    this.tDist = 15.5
    this.dragging = false
    this.moved = false
    this.lastX = 0
    this.lastY = 0

    this.width = 960
    this.height = 540
    this.backend = '2d'
    this.pickables = []
    this.swarmCoords = null // precomputed 3D coords for all 10,209 items
    this.raf = 0
    this.active = false
    this.t = 0
    this.cartridgeAnim = 1
    this.inklingFold = 0 // 0 = physical 24, 1 = unrolled 48

    this.canvas = document.createElement('canvas')
    this.canvas.setAttribute('aria-label', '3D Architecture of Reuse interactive scene')
    this.canvas.tabIndex = 0
    this.viewport.prepend(this.canvas)

    this.initBackend()
    this.computeSwarmCoords()
    this.buildAllScenes()
    this.bindEvents()
    this.setStop('network', true)
  }

  initBackend() {
    const force2d = window.__FORCE_2D__ || new URLSearchParams(location.search).has('fallback')
    if (!force2d) {
      try {
        const renderer = new THREE.WebGLRenderer({
          canvas: this.canvas,
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        })
        if (renderer.getContext()) {
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
          this.renderer = renderer
          this.backend = 'webgl2'
        }
      } catch {}
    }
    if (this.backend !== 'webgl2') {
      this.ctx2d = this.canvas.getContext('2d')
    }
    this.canvas.dataset.backend = this.backend
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 200)
    this.root = new THREE.Group()
    this.scene.add(this.root)

    if (this.backend === 'webgl2') {
      const amb = new THREE.AmbientLight(0xd8e6ff, 0.9)
      const key = new THREE.DirectionalLight(0x88f5e8, 1.35)
      key.position.set(8, 12, 10)
      const rim = new THREE.DirectionalLight(0xa78bfa, 0.9)
      rim.position.set(-10, 6, -8)
      this.scene.add(amb, key, rim)
    }
  }

  computeSwarmCoords() {
    const { items, sectors, meta } = this.data
    const n = items.count
    const pos = new Float32Array(n * 3)
    const col = new Float32Array(n * 3)
    const sz = new Float32Array(n)
    const timeS = new Float32Array(n)

    // Deterministic per-benchmark rank counters + Halton base-2 angular spread (ZERO Math.random!)
    const seen = new Int32Array(meta.benches.length)
    const totals = meta.benches.map(b => Math.max(1, b.n))
    const tMax = meta.accounting.tMaxS
    const palette = OUTCOME_META.map(o => new THREE.Color(o.color))

    function halton2(k) {
      let f = 0.5,
        r = 0,
        m = k + 1
      while (m > 0) {
        r += f * (m & 1)
        m >>= 1
        f *= 0.5
      }
      return r
    }

    for (let i = 0; i < n; i++) {
      const bi = items.bench[i]
      const sl = items.slice[i]
      const out = items.outcome[i]
      const nt = items.tokens[i]
      const sec = sectors[bi]
      const rank = seen[bi]++
      const u = (rank + 0.5) / totals[bi]
      const theta = sec.start + (0.04 + 0.92 * halton2(rank)) * sec.span

      const sliceEnd = SLICE_FINISH[sl] || tMax
      const sliceStart = sl === 5 ? Math.max(0, sliceEnd - 70.5) : 0
      const itemT = sliceStart + u * (sliceEnd - sliceStart)
      timeS[i] = itemT

      const tokNorm = Math.min(1, Math.max(0, Math.log2(1 + nt / 80) / Math.log2(1 + 16384 / 80)))
      const q = Math.min(1, Math.max(0, 0.72 * tokNorm + 0.28 * (itemT / tMax)))
      const R = 3.45
      const rNorm = Math.sqrt(0.22 * 0.22 + q * (0.94 * 0.94 - 0.22 * 0.22))
      const r = R * rNorm

      const cx = sec.suite === 0 ? -4.45 : 4.45
      const cy = 0.25
      pos[i * 3] = cx + Math.cos(theta) * r
      pos[i * 3 + 1] = cy + Math.sin(theta) * r * 0.92
      pos[i * 3 + 2] = out === 2 ? 0.35 : out === 1 ? 0.14 : -0.06

      const c = palette[out] || palette[0]
      col[i * 3] = c.r
      col[i * 3 + 1] = c.g
      col[i * 3 + 2] = c.b

      const area = Math.log2(1 + nt / 120)
      sz[i] = Math.max(2.2, Math.min(8.5, 2.0 * Math.sqrt(area)))
    }
    this.swarmCoords = { pos, col, sz, timeS }
  }

  buildAllScenes() {
    this.groups = {
      network: new THREE.Group(),
      swarm: new THREE.Group(),
      backbone: new THREE.Group(),
      live: new THREE.Group(),
    }
    Object.values(this.groups).forEach(g => {
      g.visible = false
      this.root.add(g)
    })
    this.buildNetworkGroup()
    this.buildSwarmGroup()
    this.buildBackboneGroup()
    this.buildLiveGroup()
  }

  buildNetworkGroup() {
    const g = this.groups.network
    this.netNodes = []

    // Central functional-sr :8749 router hub + engram L1 ring
    const hub = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.62, 1),
      new THREE.MeshStandardMaterial({
        color: 0x5be9d6,
        emissive: 0x164c4a,
        roughness: 0.25,
        metalness: 0.45,
      }),
    )
    g.add(hub)

    const ringGeo = new THREE.TorusGeometry(1.55, 0.025, 10, 72)
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.55 })
    const ring = new THREE.Mesh(ringGeo, ringMat)
    ring.rotation.x = Math.PI / 2
    g.add(ring)

    // 8 distinct model backbones arranged cleanly around router (distinct silhouettes!)
    const layout = [
      { id: 'voltron-1.3', p: [0, 2.1, 0.3], color: 0x5be9d6 },
      { id: 'inkling-2', p: [3.9, 1.15, 0.2], color: 0x68c4ff },
      { id: 'hobbylm-140m', p: [-3.9, 1.15, 0.2], color: 0x38cbbd },
      { id: 'voltron-1.2', p: [-2.65, 2.65, -0.8], color: 0x3fa8a0 },
      { id: 'qwen3.5-4b', p: [-3.5, -1.55, 0.3], color: 0xa78bfa },
      { id: 'qwen3.8-27b', p: [0, -2.35, 0.3], color: 0x8b6eff },
      { id: 'qwen4-35b', p: [3.5, -1.55, 0.3], color: 0x7a5af8 },
      { id: 'zaya', p: [2.65, 2.65, -0.8], color: 0xf6c674 },
    ]

    for (const item of layout) {
      const m = this.data.meta.models.find(x => x.id === item.id)
      if (!m) continue
      const scale = 0.45 + 0.14 * Math.log10(Math.max(0.14, m.paramsB) * 10)
      let mesh
      if (m.silhouette === 'cylinder') {
        mesh = new THREE.Mesh(
          new THREE.CylinderGeometry(scale * 0.65, scale * 0.65, scale * 1.4, 20),
          new THREE.MeshStandardMaterial({
            color: item.color,
            emissive: item.color,
            emissiveIntensity: 0.22,
            transparent: true,
            opacity: 0.88,
            roughness: 0.28,
          }),
        )
      } else if (m.silhouette === 'torus') {
        mesh = new THREE.Mesh(
          new THREE.TorusGeometry(scale * 0.72, scale * 0.22, 16, 40),
          new THREE.MeshStandardMaterial({
            color: item.color,
            emissive: item.color,
            emissiveIntensity: 0.24,
            roughness: 0.25,
          }),
        )
      } else if (m.silhouette === 'prism') {
        mesh = new THREE.Mesh(
          new THREE.OctahedronGeometry(scale * 0.72, 0),
          new THREE.MeshStandardMaterial({
            color: item.color,
            emissive: item.color,
            emissiveIntensity: 0.25,
            roughness: 0.2,
          }),
        )
      } else if (m.silhouette === 'wireframe') {
        mesh = new THREE.Mesh(
          new THREE.IcosahedronGeometry(scale * 0.72, 1),
          new THREE.MeshBasicMaterial({
            color: item.color,
            wireframe: true,
            transparent: true,
            opacity: 0.72,
          }),
        )
      } else {
        // Stepped plate stack for Qwen family
        mesh = new THREE.Group()
        for (let k = -1; k <= 1; k++) {
          const plate = new THREE.Mesh(
            new THREE.BoxGeometry(scale * 1.15, scale * 0.22, scale * 0.82),
            new THREE.MeshStandardMaterial({
              color: item.color,
              emissive: item.color,
              emissiveIntensity: 0.18,
              transparent: true,
              opacity: 0.84,
            }),
          )
          plate.position.y = k * scale * 0.34
          mesh.add(plate)
        }
      }
      mesh.position.set(...item.p)
      g.add(mesh)

      // STRICT MARK CLASS: Dashed routing message curve ONLY (zero shared weight cables!)
      const start = new THREE.Vector3(0, 0, 0)
      const end = new THREE.Vector3(...item.p)
      const mid = start.clone().lerp(end, 0.5)
      mid.z += 0.55
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end)
      const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(28))
      const line = new THREE.Line(
        lineGeo,
        new THREE.LineDashedMaterial({
          color: m.id === 'voltron-1.3' ? 0x5be9d6 : 0x6ea8fe,
          dashSize: 0.18,
          gapSize: 0.12,
          transparent: true,
          opacity: m.status === 'TARGET' ? 0.35 : 0.72,
        }),
      )
      line.computeLineDistances()
      g.add(line)
      this.netNodes.push({ id: m.id, model: m, pos: end, mesh, color: item.color })
    }

    // Disagreement escalation dashed arc between Voltron-1.3 and Inkling-2
    const vPos = new THREE.Vector3(0, 2.25, 0.3)
    const iPos = new THREE.Vector3(3.7, 1.35, 0.2)
    const escMid = new THREE.Vector3(2.1, 2.75, 0.9)
    const escGeo = new THREE.BufferGeometry().setFromPoints(
      new THREE.QuadraticBezierCurve3(vPos, escMid, iPos).getPoints(24),
    )
    const escLine = new THREE.Line(
      escGeo,
      new THREE.LineDashedMaterial({
        color: 0xffc578,
        dashSize: 0.16,
        gapSize: 0.12,
        transparent: true,
        opacity: 0.85,
      }),
    )
    escLine.computeLineDistances()
    g.add(escLine)
  }

  buildSwarmGroup() {
    const g = this.groups.swarm
    const { items, meta } = this.data
    const { pos, col, sz } = this.swarmCoords

    // 1. All 10,209 real items as one GPU Points buffer
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3))
    geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1))
    const outAttr = new Float32Array(items.count)
    for (let i = 0; i < items.count; i++) outAttr[i] = items.outcome[i]
    geo.setAttribute('aOutcome', new THREE.BufferAttribute(outAttr, 1))
    this.swarmVis = new Float32Array(items.count).fill(1)
    geo.setAttribute('aVis', new THREE.BufferAttribute(this.swarmVis, 1))

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexColors: true,
      blending: THREE.NormalBlending,
      uniforms: { uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) } },
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aVis;
        attribute float aOutcome;
        varying vec3 vColor;
        varying float vVis;
        varying float vOutcome;
        uniform float uPixelRatio;
        void main() {
          vColor = color;
          vVis = aVis;
          vOutcome = aOutcome;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = aVis > 0.01 ? max(2.0, aSize * uPixelRatio * (14.0 / max(4.0, -mv.z))) : 0.0;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vVis;
        varying float vOutcome;
        void main() {
          if (vVis < 0.01) discard;
          vec2 p = gl_PointCoord - 0.5;
          float d = length(p) * 2.0;
          if (d > 1.0) discard;
          if (vOutcome < 0.5 || (vOutcome > 2.5 && vOutcome < 3.5)) {
            // Strict miss / closure miss: crisp hollow ring
            float ring = exp(-14.0 * pow(d - 0.72, 2.0));
            gl_FragColor = vec4(vColor, ring * 0.62 * vVis);
          } else if (vOutcome > 3.5) {
            // Rubric-graded HealthBench: diamond glyph
            float man = (abs(p.x) + abs(p.y)) * 2.0;
            if (man > 1.0) discard;
            float core = exp(-2.4 * man * man);
            gl_FragColor = vec4(vColor * 1.1, core * 0.92 * vVis);
          } else if (vOutcome > 1.5 && vOutcome < 2.5) {
            // Closure rescue: white core + gold contour
            float core = exp(-6.0 * d * d);
            float rim = exp(-16.0 * pow(d - 0.74, 2.0));
            vec3 c = mix(vColor, vec3(1.0), core * 0.85);
            gl_FragColor = vec4(c, min(1.0, (core + rim * 0.85)) * vVis);
          } else {
            // Strict solve: solid cyan-white star + subtle halo
            float core = exp(-3.5 * d * d);
            float halo = 0.24 * exp(-0.85 * d * d);
            gl_FragColor = vec4(vColor * (0.9 + core * 0.5), (core + halo) * vVis);
          }
        }
      `,
    })
    this.swarmPoints = new THREE.Points(geo, mat)
    g.add(this.swarmPoints)

    // 2. Stationary sector coordinate rings for Left (Core) & Right (OE Medical)
    for (const cx of [-4.45, 4.45]) {
      for (const r of [0.78, 3.28]) {
        const pts = []
        for (let a = 0; a <= 96; a++) {
          const th = (a / 96) * Math.PI * 2
          pts.push(new THREE.Vector3(cx + Math.cos(th) * r, 0.25 + Math.sin(th) * r * 0.92, -0.25))
        }
        g.add(
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(pts),
            new THREE.LineBasicMaterial({ color: 0x2a3b56, transparent: true, opacity: 0.55 }),
          ),
        )
      }
    }

    // 3. Replicated Voltron-1.3-mini (e764b6c2) physical TPU slice boxes directly above their suites
    this.sliceMeshes = []
    const sliceX = [-5.9, -2.9, 1.5, 3.6, 5.7, 7.9]
    meta.slices.forEach((sl, idx) => {
      const grp = new THREE.Group()
      grp.position.set(sliceX[idx], 4.15, 0)
      const chips = sl.chips
      const cols = chips === 8 ? 4 : 2
      for (let c = 0; c < chips; c++) {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.24, 0.24),
          new THREE.MeshStandardMaterial({
            color:
              sl.status === 'preempted_checkpointed'
                ? 0xf59e0b
                : sl.status === 'recovered'
                  ? 0x60a5fa
                  : 0x5be9d6,
            emissive: sl.status === 'preempted_checkpointed' ? 0x5c3605 : 0x103c3c,
            roughness: 0.3,
          }),
        )
        box.position.set(((c % cols) - (cols - 1) / 2) * 0.31, (Math.floor(c / cols) - 0.5) * 0.31, 0)
        grp.add(box)
      }
      g.add(grp)
      this.sliceMeshes.push({ slice: sl, group: grp, pos: grp.position.clone() })
    })

    // 4. Bend-2 Logical KV Prefix Fork Fan (cyan trunk -> violet K branches) centered between galaxies
    const trunkPts = [new THREE.Vector3(-0.75, 0.25, 0), new THREE.Vector3(-0.05, 0.25, 0)]
    g.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(trunkPts),
        new THREE.LineBasicMaterial({ color: 0x5be9d6 }),
      ),
    )
    for (let k = 0; k < 7; k++) {
      const yOff = (k - 3) * 0.22
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-0.05, 0.25, 0),
        new THREE.Vector3(0.35, 0.25 + yOff * 0.65, 0.1),
        new THREE.Vector3(0.75, 0.25 + yOff, 0),
      )
      g.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(curve.getPoints(16)),
          new THREE.LineBasicMaterial({ color: 0xb191ff, transparent: true, opacity: 0.72 }),
        ),
      )
    }

    // Highlight ring for selected item
    this.pickRing = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.22, 24),
      new THREE.MeshBasicMaterial({ color: 0xffd580, side: THREE.DoubleSide }),
    )
    this.pickRing.visible = false
    g.add(this.pickRing)
  }

  buildBackboneGroup() {
    const g = this.groups.backbone
    const { voltron, cartridges } = this.data.meta

    // 1. Stationary 24-layer Voltron-1.3-mini backbone (1.50 GB) at center
    this.backboneSheets = []
    for (let i = 0; i < 24; i++) {
      const kind = voltron.layerTypes[i]
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 2.8, 2.2),
        new THREE.MeshStandardMaterial({
          color: LAYER_COLORS[kind],
          emissive: LAYER_COLORS[kind],
          emissiveIntensity: 0.18,
          transparent: true,
          opacity: 0.72,
          roughness: 0.3,
        }),
      )
      mesh.position.set((i - 11.5) * 0.26, 0, 0)
      g.add(mesh)
      this.backboneSheets.push({ index: i, kind, mesh })
    }

    // 2. 4 cube-root-volume-scaled amber LoRA cartridges (30-120 MB) sliding in/out
    this.cartridgeMeshes = []
    cartridges.forEach((c, idx) => {
      const ratio = Math.cbrt(c.sizeMb / 1500) // honest cube-root linear ratio vs 1.50 GB backbone
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(ratio * 4.5, ratio * 2.2, ratio * 1.7),
        new THREE.MeshStandardMaterial({
          color: 0xffc578,
          emissive: 0x7c4a10,
          emissiveIntensity: 0.35,
          transparent: true,
          opacity: 0.9,
          roughness: 0.22,
        }),
      )
      const restPos = new THREE.Vector3(-4.5 + idx * 3.0, 2.75, 0.2)
      const dockPos = new THREE.Vector3(0, 1.55, 0)
      mesh.position.copy(idx === 0 ? dockPos : restPos)
      g.add(mesh)
      this.cartridgeMeshes.push({ cartridge: c, mesh, restPos, dockPos })
    })

    // 3. Adjacent LFM3-Audio-2B stack + 6 Full-Attention C2C KV transfer arcs ONLY
    const audioGrp = new THREE.Group()
    audioGrp.position.set(0, -2.55, 0)
    for (let i = 0; i < 6; i++) {
      const aPlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.85, 1.5),
        new THREE.MeshStandardMaterial({
          color: 0xb191ff,
          emissive: 0x3b237a,
          transparent: true,
          opacity: 0.78,
        }),
      )
      aPlate.position.set((i - 2.5) * 1.04, 0, 0)
      audioGrp.add(aPlate)
    }
    g.add(audioGrp)

    const fullIdx = []
    voltron.layerTypes.forEach((t, i) => {
      if (t === 'full_attention') fullIdx.push(i)
    })
    fullIdx.forEach((layerI, k) => {
      const p0 = new THREE.Vector3((layerI - 11.5) * 0.26, -1.42, 0)
      const p2 = new THREE.Vector3((k - 2.5) * 1.04, -2.1, 0)
      const p1 = p0.clone().lerp(p2, 0.5)
      p1.z += 0.65
      const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2)
      g.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(curve.getPoints(20)),
          new THREE.LineBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.85 }),
        ),
      )
    })
  }

  buildLiveGroup() {
    const g = this.groups.live
    const { voltron, inkling } = this.data.meta

    // Sub-group A: Voltron-1.3-mini 24-layer live hybrid unfold
    this.voltronLiveGrp = new THREE.Group()
    this.voltronSheets = []
    for (let i = 0; i < 24; i++) {
      const kind = voltron.layerTypes[i]
      const mat = new THREE.MeshStandardMaterial({
        color: LAYER_COLORS[kind],
        emissive: LAYER_COLORS[kind],
        emissiveIntensity: 0.16,
        transparent: true,
        opacity: 0.76,
        roughness: 0.26,
      })
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.2, 2.4), mat)
      mesh.position.set((i - 11.5) * 0.44, 0, 0)
      this.voltronLiveGrp.add(mesh)
      this.voltronSheets.push({ index: i, kind, mesh, mat })
    }
    // Spine bus
    const spine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-5.8, 0, 0), new THREE.Vector3(5.8, 0, 0)]),
      new THREE.LineBasicMaterial({ color: 0x3b4d6b, transparent: true, opacity: 0.7 }),
    )
    this.voltronLiveGrp.add(spine)
    g.add(this.voltronLiveGrp)

    // Sub-group B: Inkling-2-Mini (24 physical blocks: 6 prelude + 12 core x 3 passes + 6 epilogue = 48 visits)
    this.inklingGrp = new THREE.Group()
    this.inklingGrp.visible = false
    this.inklingPhys = []
    this.inklingUnrolled = []

    // 24 physical blocks (prelude teal, looped core bright sky/gold, epilogue violet)
    for (let i = 0; i < inkling.uniqueBlocks; i++) {
      const isCore = i >= inkling.coreStart && i < inkling.coreEnd
      const color = i < inkling.coreStart ? 0x4de6cf : isCore ? 0x68c4ff : 0xb191ff
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, isCore ? 3.2 : 2.5, 2.1),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: isCore ? 0.28 : 0.16,
          transparent: true,
          opacity: 0.82,
        }),
      )
      mesh.position.set((i - 11.5) * 0.42, 0, 0)
      this.inklingGrp.add(mesh)
      this.inklingPhys.push(mesh)
    }

    // 3 returning execution loop ribbons around the 12 core blocks (passes 1 -> 2 -> 3)
    this.inklingRibbons = new THREE.Group()
    for (let pass = 0; pass < inkling.corePasses; pass++) {
      const xStart = (inkling.coreStart - 11.5) * 0.42
      const xEnd = (inkling.coreEnd - 1 - 11.5) * 0.42
      const lift = 2.0 + pass * 0.42
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xEnd, 1.4, 0),
        new THREE.Vector3((xStart + xEnd) / 2, lift, 0.55 + pass * 0.2),
        new THREE.Vector3(xStart, 1.4, 0),
      ])
      const tube = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(curve.getPoints(36)),
        new THREE.LineBasicMaterial({
          color: pass === 1 ? 0xffc578 : 0x5be9d6,
          transparent: true,
          opacity: 0.88,
        }),
      )
      this.inklingRibbons.add(tube)
    }
    this.inklingGrp.add(this.inklingRibbons)

    // Unrolled 48-visit view (hidden when physical mode active)
    this.inklingUnrollGrp = new THREE.Group()
    this.inklingUnrollGrp.visible = false
    for (let v = 0; v < inkling.visits; v++) {
      const isPrelude = v < 6
      const isEpilogue = v >= 42
      const passIdx = isPrelude ? -1 : isEpilogue ? 3 : Math.floor((v - 6) / 12)
      const color = isPrelude ? 0x4de6cf : isEpilogue ? 0xb191ff : [0x68c4ff, 0x5be9d6, 0xffc578][passIdx]
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.13, 2.7, 1.6),
        new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: 0.22,
          transparent: true,
          opacity: 0.8,
        }),
      )
      mesh.position.set((v - 23.5) * 0.25, 0, 0)
      this.inklingUnrollGrp.add(mesh)
    }
    this.inklingGrp.add(this.inklingUnrollGrp)
    g.add(this.inklingGrp)
  }

  setStop(stop, instant = false) {
    this.stop = stop
    for (const [k, grp] of Object.entries(this.groups)) grp.visible = k === stop
    const cams = {
      network: { yaw: 0.0, pitch: 0.18, dist: 12.6 },
      swarm: { yaw: 0.0, pitch: 0.02, dist: 18.0 },
      backbone: { yaw: 0.22, pitch: 0.18, dist: 13.0 },
      live: { yaw: 0.28, pitch: 0.2, dist: 12.6 },
    }
    const c = cams[stop] || cams.network
    this.tYaw = c.yaw
    this.tPitch = c.pitch
    this.tDist = c.dist
    if (instant || this.reduce) {
      this.yaw = c.yaw
      this.pitch = c.pitch
      this.dist = c.dist
    }
    if (stop === 'swarm') this.updateSwarmFilter()
    this.renderLabels()
    this.renderOnce()
  }

  setSubModel(sub) {
    this.subModel = sub
    this.voltronLiveGrp.visible = sub === 'voltron'
    this.inklingGrp.visible = sub === 'inkling'
    this.renderLabels()
    this.renderOnce()
  }

  setInklingMode(mode) {
    this.inklingMode = mode
    const unrolled = mode === 'unrolled'
    this.inklingPhys.forEach(m => (m.visible = !unrolled))
    this.inklingRibbons.visible = !unrolled
    this.inklingUnrollGrp.visible = unrolled
    this.renderLabels()
    this.renderOnce()
  }

  setCartridge(idx) {
    this.selectedCartridge = idx
    this.cartridgeAnim = 0
    this.renderLabels()
    this.renderOnce()
  }

  setLayer(idx) {
    this.selectedLayer = idx
    this.updateVoltronVisuals()
    this.renderLabels()
    this.renderOnce()
  }

  setLiveFrame(frame) {
    this.liveFrame = frame
    this.updateVoltronVisuals()
    this.renderOnce()
  }

  updateVoltronVisuals() {
    const f = this.liveFrame
    this.voltronSheets.forEach((s, i) => {
      const sel = i === this.selectedLayer
      if (f && f.layers && f.layers[i]) {
        const norm = Number(f.layers[i].norm || 0)
        const boost = Math.min(1.0, norm / 45)
        s.mat.emissiveIntensity = 0.2 + boost * 0.95 + (sel ? 0.35 : 0)
        s.mat.opacity = 0.65 + boost * 0.35
        s.mesh.scale.y = 0.92 + boost * 0.32 + (sel ? 0.12 : 0)
      } else {
        // Honest static state when offline or SHED (no synthetic activations!)
        s.mat.emissiveIntensity = sel ? 0.68 : 0.16
        s.mat.opacity = sel ? 0.98 : 0.72
        s.mesh.scale.y = sel ? 1.16 : 1.0
      }
    })
  }

  setSwarmControls({ frontierS, benchFilter, selectedItem }) {
    if (frontierS !== undefined) this.frontierS = frontierS
    if (benchFilter !== undefined) this.benchFilter = benchFilter
    if (selectedItem !== undefined) this.selectedItem = selectedItem
    this.updateSwarmFilter()
    this.renderOnce()
  }

  updateSwarmFilter() {
    const { items } = this.data
    const { timeS, pos } = this.swarmCoords
    let visibleCount = 0
    for (let i = 0; i < items.count; i++) {
      const okTime = timeS[i] <= this.frontierS + 0.001
      const okBench = this.benchFilter < 0 || items.bench[i] === this.benchFilter
      const vis = okTime && okBench ? 1 : 0
      this.swarmVis[i] = vis
      if (vis) visibleCount++
    }
    this.swarmPoints.geometry.attributes.aVis.needsUpdate = true
    if (this.selectedItem >= 0 && this.swarmVis[this.selectedItem] > 0) {
      this.pickRing.position.set(
        pos[this.selectedItem * 3],
        pos[this.selectedItem * 3 + 1],
        pos[this.selectedItem * 3 + 2] + 0.15,
      )
      this.pickRing.visible = true
    } else {
      this.pickRing.visible = false
    }
    this.visibleSwarmCount = visibleCount
  }

  resize() {
    const rect = this.viewport.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    this.width = Math.max(240, Math.round(rect.width))
    this.height = Math.max(220, Math.round(rect.height))
    this.camera.aspect = this.width / this.height
    this.camera.updateProjectionMatrix()
    if (this.backend === 'webgl2') {
      this.renderer.setSize(this.width, this.height, false)
    } else {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      this.canvas.width = Math.round(this.width * dpr)
      this.canvas.height = Math.round(this.height * dpr)
    }
    this.renderOnce()
  }

  project(vec3) {
    const v = vec3.clone().project(this.camera)
    return {
      x: (v.x * 0.5 + 0.5) * this.width,
      y: (-v.y * 0.5 + 0.5) * this.height,
      visible: v.z >= -1 && v.z <= 1,
    }
  }

  updateCamera() {
    const r = this.dist
    this.camera.position.set(
      Math.sin(this.yaw) * Math.cos(this.pitch) * r,
      Math.sin(this.pitch) * r,
      Math.cos(this.yaw) * Math.cos(this.pitch) * r,
    )
    this.camera.lookAt(0, 0, 0)
    this.camera.updateMatrixWorld()
  }

  renderLabels() {
    const items = []
    if (this.stop === 'network') {
      items.push({
        text: 'functional-sr :8749 · engram L1',
        pos: new THREE.Vector3(0, -0.95, 0),
        muted: true,
      })
      for (const n of this.netNodes) {
        items.push({
          text: n.model.name,
          pos: n.pos.clone().add(new THREE.Vector3(0, 0.85, 0)),
          kind: 'model',
          id: n.id,
          ghost: n.model.status === 'TARGET',
          selected: this.selectedModelId === n.id,
        })
      }
    } else if (this.stop === 'swarm') {
      items.push({
        text: 'Core 6-Bench · 1,583 items · $0.88',
        pos: new THREE.Vector3(-4.45, -3.55, 0),
        muted: true,
      })
      items.push({
        text: 'OpenEvidence Medical 10 · 8,626 items · $1.89',
        pos: new THREE.Vector3(4.45, -3.55, 0),
        muted: true,
      })
      items.push({
        text: 'Bend-2 KV Fork',
        pos: new THREE.Vector3(0, -0.95, 0),
        muted: true,
      })
      const shortSlice = [
        'Core A · 4c',
        'Core B · 4c',
        'OE A · Spot',
        'OE B · 4c',
        'OE C · 4c',
        'OE Rec · 8c',
      ]
      this.sliceMeshes.forEach((s, i) => {
        items.push({
          text: shortSlice[i] || s.slice.acc,
          pos: s.pos.clone().add(new THREE.Vector3(0, 0.72, 0)),
          muted: true,
        })
      })
    } else if (this.stop === 'backbone') {
      items.push({
        text: 'Voltron-1.3-mini Stationary Backbone · 1.50 GB (24L)',
        pos: new THREE.Vector3(0, -1.6, 0),
        muted: true,
      })
      items.push({
        text: 'LFM3-Audio-2B · 6 Full-Attn C2C KV (98.3% linear)',
        pos: new THREE.Vector3(0, -3.35, 0),
        muted: true,
      })
      const shortCart = ['Shield', 'Stoa', 'Closure', 'Policy']
      this.cartridgeMeshes.forEach((c, idx) => {
        items.push({
          text: `${shortCart[idx] || c.cartridge.name} · ${c.cartridge.sizeMb} MB`,
          pos: c.mesh.position.clone().add(new THREE.Vector3(0, 0.62, 0)),
          track: c.mesh,
          offsetY: 0.62,
          kind: 'cartridge',
          id: idx,
          selected: idx === this.selectedCartridge,
        })
      })
    } else if (this.stop === 'live') {
      if (this.subModel === 'voltron') {
        items.push({
          text: `Layer ${String(this.selectedLayer + 1).padStart(2, '0')} / 24 · ${this.data.meta.voltron.layerTypes[this.selectedLayer].replace('_', ' ')}`,
          pos: new THREE.Vector3((this.selectedLayer - 11.5) * 0.44, 2.25, 0),
          muted: true,
        })
      } else {
        items.push({
          text:
            this.inklingMode === 'physical'
              ? 'Inkling-2-Mini · 24 Physical Blocks (6 prelude + 12 core × 3 passes + 6 epilogue)'
              : 'Inkling-2-Mini · 48 Unrolled Visits (40 sliding w=1024 + 8 global)',
          pos: new THREE.Vector3(0, 3.25, 0),
          muted: true,
        })
      }
    }

    this.labelSpec = items
    this.labelsEl.innerHTML = items
      .map(
        (it, idx) =>
          `<button type="button" class="fleet-label ${it.muted ? 'muted' : ''} ${it.ghost ? 'ghost' : ''} ${it.selected ? 'selected' : ''}" data-lidx="${idx}">${it.text}</button>`,
      )
      .join('')
    this.labelsEl.querySelectorAll('button[data-lidx]').forEach(btn => {
      const spec = items[+btn.dataset.lidx]
      if (!spec || spec.muted) return
      btn.addEventListener('click', () => {
        if (spec.kind === 'model') {
          this.selectedModelId = spec.id
          this.renderLabels()
          this.cb.onSelectModel?.(spec.id)
        } else if (spec.kind === 'cartridge') {
          this.setCartridge(spec.id)
          this.cb.onSelectCartridge?.(spec.id)
        }
      })
    })
    this.positionLabels()
  }

  positionLabels() {
    if (!this.labelSpec) return
    const nodes = this.labelsEl.children
    const tmp = new THREE.Vector3()
    for (let i = 0; i < this.labelSpec.length; i++) {
      const el = nodes[i]
      if (!el) continue
      const spec = this.labelSpec[i]
      const world = spec.track
        ? tmp.set(spec.track.position.x, spec.track.position.y + (spec.offsetY || 0), spec.track.position.z)
        : spec.pos
      const p = this.project(world)
      if (!p.visible || p.x < -40 || p.x > this.width + 40 || p.y < -20 || p.y > this.height + 20) {
        el.style.opacity = '0'
      } else {
        el.style.opacity = '1'
        el.style.left = `${p.x.toFixed(1)}px`
        el.style.top = `${p.y.toFixed(1)}px`
      }
    }
  }

  render2DFallback() {
    const ctx = this.ctx2d
    if (!ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, this.width, this.height)

    if (this.stop === 'network') {
      const hub = this.project(new THREE.Vector3(0, 0, 0))
      ctx.setLineDash([5, 4])
      for (const n of this.netNodes) {
        const p = this.project(n.pos)
        ctx.strokeStyle = 'rgba(110,168,254,0.55)'
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.moveTo(hub.x, hub.y)
        ctx.lineTo(p.x, p.y)
        ctx.stroke()
      }
      ctx.setLineDash([])
      ctx.fillStyle = '#5be9d6'
      ctx.beginPath()
      ctx.arc(hub.x, hub.y, 10, 0, Math.PI * 2)
      ctx.fill()
      for (const n of this.netNodes) {
        const p = this.project(n.pos)
        ctx.fillStyle = '#' + n.color.toString(16).padStart(6, '0')
        ctx.beginPath()
        ctx.arc(p.x, p.y, 11, 0, Math.PI * 2)
        ctx.fill()
      }
    } else if (this.stop === 'swarm') {
      const { items } = this.data
      const { pos, sz } = this.swarmCoords
      const colors = OUTCOME_META.map(o => o.color)
      const v = new THREE.Vector3()
      for (let i = 0; i < items.count; i++) {
        if (!this.swarmVis[i]) continue
        v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])
        const p = this.project(v)
        if (!p.visible) continue
        ctx.fillStyle = colors[items.outcome[i]] || colors[0]
        const r = Math.max(1.2, sz[i] * 0.25)
        ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2)
      }
    } else if (this.stop === 'backbone') {
      for (const s of this.backboneSheets) {
        const p = this.project(s.mesh.position)
        ctx.fillStyle = '#' + LAYER_COLORS[s.kind].toString(16).padStart(6, '0')
        ctx.globalAlpha = 0.72
        ctx.fillRect(p.x - 4, p.y - 46, 8, 92)
      }
      ctx.globalAlpha = 1
      this.cartridgeMeshes.forEach((c, idx) => {
        const p = this.project(c.mesh.position)
        ctx.fillStyle = idx === this.selectedCartridge ? '#ffd580' : '#9c7742'
        ctx.fillRect(p.x - 16, p.y - 10, 32, 20)
      })
    } else if (this.stop === 'live') {
      if (this.subModel === 'voltron') {
        this.voltronSheets.forEach((s, i) => {
          const p = this.project(s.mesh.position)
          ctx.fillStyle = '#' + LAYER_COLORS[s.kind].toString(16).padStart(6, '0')
          ctx.globalAlpha = i === this.selectedLayer ? 1 : 0.7
          ctx.fillRect(p.x - 5, p.y - 54, 10, 108)
        })
        ctx.globalAlpha = 1
      } else {
        const list = this.inklingMode === 'physical' ? this.inklingPhys : this.inklingUnrollGrp.children
        list.forEach(m => {
          const p = this.project(m.position)
          ctx.fillStyle = '#68c4ff'
          ctx.fillRect(p.x - 3, p.y - 44, 6, 88)
        })
      }
    }
  }

  renderOnce() {
    this.updateCamera()
    // Animate active cartridge smoothly into dock position
    if (this.stop === 'backbone') {
      this.cartridgeMeshes.forEach((c, idx) => {
        const target = idx === this.selectedCartridge ? c.dockPos : c.restPos
        c.mesh.position.lerp(target, this.reduce ? 1 : 0.24)
      })
    }
    if (this.backend === 'webgl2') {
      this.renderer.render(this.scene, this.camera)
    } else {
      this.render2DFallback()
    }
    this.positionLabels()
  }

  start() {
    if (this.active) return
    this.active = true
    this.resize()
    const loop = () => {
      if (!this.active) return
      this.raf = requestAnimationFrame(loop)
      this.t += 0.016
      const lerp = this.reduce ? 1 : 0.14
      this.yaw += (this.tYaw - this.yaw) * lerp
      this.pitch += (this.tPitch - this.pitch) * lerp
      this.dist += (this.tDist - this.dist) * lerp
      this.renderOnce()
    }
    loop()
  }

  pause() {
    this.active = false
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
  }

  pickAt(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect()
    const mx = clientX - rect.left
    const my = clientY - rect.top

    if (this.stop === 'network') {
      let best = null,
        bestD = 38
      for (const n of this.netNodes) {
        const p = this.project(n.pos)
        const d = Math.hypot(p.x - mx, p.y - my)
        if (d < bestD) {
          bestD = d
          best = n
        }
      }
      if (best) {
        this.selectedModelId = best.id
        this.renderLabels()
        this.cb.onSelectModel?.(best.id)
      }
    } else if (this.stop === 'swarm') {
      const { items } = this.data
      const { pos } = this.swarmCoords
      const v = new THREE.Vector3()
      let best = -1,
        bestD = 18
      for (let i = 0; i < items.count; i++) {
        if (!this.swarmVis[i]) continue
        v.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])
        const p = this.project(v)
        if (!p.visible) continue
        const d = Math.hypot(p.x - mx, p.y - my)
        if (d < bestD) {
          bestD = d
          best = i
        }
      }
      if (best >= 0) {
        this.selectedItem = best
        this.updateSwarmFilter()
        this.cb.onSelectItem?.(best)
      }
    } else if (this.stop === 'backbone') {
      let best = -1,
        bestD = 42
      this.cartridgeMeshes.forEach((c, idx) => {
        const p = this.project(c.mesh.position)
        const d = Math.hypot(p.x - mx, p.y - my)
        if (d < bestD) {
          bestD = d
          best = idx
        }
      })
      if (best >= 0) {
        this.setCartridge(best)
        this.cb.onSelectCartridge?.(best)
      }
    } else if (this.stop === 'live' && this.subModel === 'voltron') {
      let best = -1,
        bestD = 28
      this.voltronSheets.forEach((s, idx) => {
        const p = this.project(s.mesh.position)
        const d = Math.hypot(p.x - mx, p.y - my)
        if (d < bestD) {
          bestD = d
          best = idx
        }
      })
      if (best >= 0) {
        this.setLayer(best)
        this.cb.onSelectLayer?.(best)
      }
    }
  }

  bindEvents() {
    this.canvas.addEventListener('pointerdown', e => {
      this.dragging = true
      this.moved = false
      this.lastX = e.clientX
      this.lastY = e.clientY
      this.canvas.setPointerCapture?.(e.pointerId)
    })
    this.canvas.addEventListener('pointermove', e => {
      if (!this.dragging) return
      const dx = e.clientX - this.lastX
      const dy = e.clientY - this.lastY
      if (Math.abs(dx) + Math.abs(dy) > 3) this.moved = true
      this.lastX = e.clientX
      this.lastY = e.clientY
      this.tYaw -= dx * 0.0065
      this.tPitch = Math.max(-1.05, Math.min(1.05, this.tPitch + dy * 0.0055))
    })
    this.canvas.addEventListener('pointerup', e => {
      this.dragging = false
      if (!this.moved) this.pickAt(e.clientX, e.clientY)
    })
    this.canvas.addEventListener(
      'wheel',
      e => {
        e.preventDefault()
        this.tDist = Math.max(6, Math.min(28, this.tDist + e.deltaY * 0.012))
      },
      { passive: false },
    )
    window.addEventListener('resize', () => {
      if (this.active) this.resize()
    })
  }
}
