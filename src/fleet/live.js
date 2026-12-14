// Opt-in loopback bridge client for scripts/voltron_rt.py (127.0.0.1:4175).
// Strictly zero network traffic until connect() is explicitly invoked by user click.

export function createLiveBridge(onUpdate) {
  const state = {
    mode: 'offline', // 'offline' | 'connecting' | 'telemetry' | 'live'
    baseUrl: '',
    telemetry: null,
    mlxAdmitted: null,
    mlxReason: '',
    streaming: false,
    frames: [],
    activeFrame: -1,
    error: '',
  }

  let statusSource = null
  let streamSource = null

  function emit() {
    onUpdate({ ...state })
  }

  function resolveBase() {
    const { protocol, hostname, origin } = window.location
    if (protocol === 'http:' && (hostname === '127.0.0.1' || hostname === 'localhost')) {
      return origin
    }
    return 'http://127.0.0.1:4175'
  }

  function closeStreams() {
    if (statusSource) {
      statusSource.close()
      statusSource = null
    }
    if (streamSource) {
      streamSource.close()
      streamSource = null
    }
  }

  function applyStatus(data) {
    state.telemetry = data
    if (typeof data.mlx_admitted === 'boolean') {
      state.mlxAdmitted = data.mlx_admitted
      state.mlxReason = data.mlx_reason || ''
    }
    if (!data.connected) {
      state.mode = 'offline'
      state.error = 'SLM router (:8749) unreachable via local bridge.'
    } else if (state.mlxAdmitted === false) {
      state.mode = 'telemetry'
      state.error = ''
    } else {
      state.mode = 'live'
      state.error = ''
    }
    emit()
  }

  async function connect() {
    closeStreams()
    state.mode = 'connecting'
    state.error = ''
    state.baseUrl = resolveBase()
    emit()

    try {
      const res = await fetch(`${state.baseUrl}/api/slm/status`, { cache: 'no-store' })
      if (!res.ok) throw new Error(`Bridge returned HTTP ${res.status}`)
      const data = await res.json()
      applyStatus(data)

      statusSource = new EventSource(`${state.baseUrl}/api/slm/events`)
      statusSource.onmessage = ev => {
        try {
          applyStatus(JSON.parse(ev.data))
        } catch {}
      }
      statusSource.onerror = () => {
        if (state.mode !== 'offline') {
          state.mode = 'offline'
          state.streaming = false
          state.error = 'Local bridge disconnected.'
          closeStreams()
          emit()
        }
      }
    } catch {
      state.mode = 'offline'
      state.telemetry = null
      state.mlxAdmitted = null
      state.error = 'Local bridge offline — run `npm run rt` on Studio to stream live.'
      emit()
    }
  }

  function disconnect() {
    closeStreams()
    state.mode = 'offline'
    state.streaming = false
    state.telemetry = null
    state.mlxAdmitted = null
    state.mlxReason = ''
    state.frames = []
    state.activeFrame = -1
    state.error = ''
    emit()
  }

  function runPrompt(prompt, maxTokens = 12) {
    if (state.mode === 'offline' || state.mode === 'connecting') return
    if (streamSource) {
      streamSource.close()
      streamSource = null
    }
    const clean = String(prompt || '').trim()
    if (!clean) return
    state.streaming = true
    state.frames = []
    state.activeFrame = -1
    state.error = ''
    emit()

    const url = `${state.baseUrl}/api/voltron/stream?prompt=${encodeURIComponent(clean)}&max_tokens=${encodeURIComponent(String(maxTokens))}`
    streamSource = new EventSource(url)
    streamSource.onmessage = ev => {
      try {
        const msg = JSON.parse(ev.data)
        if (msg.error) {
          state.streaming = false
          state.frames = []
          state.activeFrame = -1
          if (/memory guard|refused|SHED/i.test(msg.error)) {
            state.mode = 'telemetry'
            state.mlxAdmitted = false
            state.mlxReason = msg.error
          }
          state.error = msg.error
          streamSource.close()
          streamSource = null
          emit()
          return
        }
        if (msg.done) {
          state.streaming = false
          streamSource.close()
          streamSource = null
          emit()
          return
        }
        state.mode = 'live'
        state.mlxAdmitted = true
        state.frames.push(msg)
        state.activeFrame = state.frames.length - 1
        emit()
      } catch {}
    }
    streamSource.onerror = () => {
      state.streaming = false
      if (streamSource) {
        streamSource.close()
        streamSource = null
      }
      if (!state.frames.length && !state.error) {
        state.error = 'Voltron stream closed before returning activations.'
      }
      emit()
    }
  }

  function selectFrame(idx) {
    if (idx < 0 || idx >= state.frames.length) return
    state.activeFrame = idx
    emit()
  }

  return { state, connect, disconnect, runPrompt, selectFrame }
}
