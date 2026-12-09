import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

// See public/audio/moonlight/README.md for the asset contract and recording credit.
const soundtrackClips = {
  memory1: { src: 'memory-1-opening.mp3', label: 'Memory I · Adagio opening', loop: true },
  memory2: { src: 'memory-2-continuation.mp3', label: 'Memory II · Continuation', loop: true },
  memory3: { src: 'memory-3-espressivo.mp3', label: 'Memory III · Espressivo', loop: true },
  memory4: { src: 'memory-4-anticipation.mp3', label: 'Memory IV · Anticipation', loop: true },
  musicBox: { src: 'music-box-fuller.mp3', label: 'Music box · Fuller passage', loop: true },
  proposalBuild: { src: 'proposal-crescendo.mp3', label: 'Letter · Crescendo', loop: false },
  proposalLoop: { src: 'proposal-gentle-loop.mp3', label: 'Question · Gentle interlude', loop: true },
  yesEnding: { src: 'ending-yes-resolution.mp3', label: 'Hopeful resolution', loop: false },
  talkEnding: { src: 'ending-talk-reflection.mp3', label: 'Thoughtful resolution', loop: false },
  fullRecording: { src: 'Beethoven_Moonlight_1st_movement.ogg', label: 'Moonlight Sonata · Full recording', loop: true },
}

const audioBase = `${import.meta.env.BASE_URL}audio/moonlight/`
const transitionSeconds = 1.65
const proposalFade = 0.55
const preferencesKey = 'melody-soundtrack'
const nextStages = {
  memory1: ['memory2'],
  memory2: ['memory3'],
  memory3: ['memory4'],
  memory4: ['musicBox'],
  musicBox: ['proposalBuild', 'proposalLoop', 'yesEnding', 'talkEnding'],
  proposalBuild: ['proposalLoop'],
  proposalLoop: ['yesEnding', 'talkEnding'],
}

function createInitialState() {
  let preferences
  try {
    preferences = JSON.parse(sessionStorage.getItem(preferencesKey))
  } catch {
    // Storage may be disabled.
  }
  return {
    phase: 'idle',
    stage: null,
    muted: preferences?.muted === true,
    volume: typeof preferences?.volume === 'number' ? Math.min(1, Math.max(0, preferences.volume)) : 0.58,
    message: 'Soundtrack ready when you begin',
  }
}

class PianoSoundtrack {
  constructor(onChange) {
    this.onChange = onChange
    this.state = createInitialState()
    this.context = null
    this.master = null
    this.current = null
    this.voices = new Set()
    this.buffers = new Map()
    this.loading = new Map()
    this.requestId = 0
    this.desiredStage = null
    this.paused = false
    this.saved = null
    this.questionVisible = false
    this.handoff = null
    this.usingFullRecording = false
    this.silentEnding = false
  }

  emit(patch) {
    this.state = { ...this.state, ...patch }
    this.onChange(this.state)
  }

  async ensureContext() {
    const id = this.requestId
    const AudioContext = window.AudioContext || window.webkitAudioContext
    if (!AudioContext) {
      this.emit({ phase: 'error', message: 'This browser does not support Web Audio' })
      return false
    }

    try {
      if (!this.context) {
        this.context = new AudioContext()
        this.context.onstatechange = () => {
          if (this.context?.state === 'interrupted' && this.desiredStage && !this.paused) {
            this.emit({ phase: 'blocked', message: 'Audio interrupted. Tap play to resume.' })
          } else if (this.context?.state === 'running' && this.current &&
            this.current.stage === this.desiredStage && this.state.phase === 'blocked') {
            this.emit({ phase: 'playing', message: soundtrackClips[this.current.stage].label })
          }
        }
        this.master = this.context.createGain()
        this.master.connect(this.context.destination)
        this.applyVolume()
      }
      if (this.context.state !== 'running') await this.context.resume()
      if (this.context.state === 'running') return true
    } catch {
      // A fresh gesture may be needed after an interruption.
    }
    if (id === this.requestId) this.emit({ phase: 'blocked', message: 'Tap play to allow the soundtrack' })
    return false
  }

  async prime() {
    if (this.paused || this.silentEnding) return
    const id = this.requestId
    const ready = await this.ensureContext()
    if (ready && id === this.requestId && !this.desiredStage) {
      this.emit({ phase: 'ready', message: 'Soundtrack enabled' })
      this.preload(['memory2'])
      const opening = await this.load('memory1').catch(() => null)
      if (!opening && id === this.requestId) await this.playFullRecording(id, 'memory1')
    }
  }

  preload(stages) {
    for (const stage of stages) this.load(stage).catch(() => {})
  }

  async load(stage) {
    if (this.buffers.has(stage)) return this.buffers.get(stage)
    if (this.loading.has(stage)) return this.loading.get(stage)

    const clip = soundtrackClips[stage]
    const context = this.context
    const abort = new AbortController()
    const timeout = window.setTimeout(() => abort.abort(), 15000)
    const promise = (async () => {
      const response = await fetch(`${audioBase}${clip.src}`, { signal: abort.signal })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      if (response.headers.get('content-type')?.includes('text/html')) throw new Error('Missing audio')
      const buffer = await context.decodeAudioData(await response.arrayBuffer())
      if (context === this.context) this.buffers.set(stage, buffer)
      return buffer
    })().finally(() => {
      window.clearTimeout(timeout)
      if (this.loading.get(stage) === promise) this.loading.delete(stage)
    })
    promise.abort = () => abort.abort()
    this.loading.set(stage, promise)
    return promise
  }

  showQuestion() {
    if (this.silentEnding) return
    this.questionVisible = true
    if (this.desiredStage !== 'proposalBuild') return
    if (this.current?.stage === 'proposalBuild') this.scheduleHandoff(this.current)
    else this.transitionTo('proposalLoop')
  }

  async scheduleHandoff(voice) {
    if (!this.questionVisible || this.current !== voice || this.desiredStage !== 'proposalBuild') return
    const id = this.requestId
    const buffer = await this.load('proposalLoop').catch(() => null)
    if (!buffer || id !== this.requestId || this.current !== voice || this.handoff) return
    const end = voice.startedAt + voice.buffer.duration - voice.offset
    const start = Math.max(this.context.currentTime, end - proposalFade)
    if (start >= end) return
    // Schedule on the audio clock so background tab timer throttling cannot
    // delay the entrance. The crescendo source ends naturally at the join.
    voice.endingRamp = { from: 1, to: 0, start, duration: end - start }
    voice.gain.gain.setValueAtTime(1, start)
    voice.gain.gain.linearRampToValueAtTime(0, end)
    this.handoff = this.makeVoice('proposalLoop', buffer, start, 0, end - start)
  }

  makeVoice(stage, buffer, startAt, offset, fade) {
    const clip = soundtrackClips[stage]
    const source = this.context.createBufferSource()
    const gain = this.context.createGain()
    source.buffer = buffer
    source.loop = clip.loop
    source.connect(gain).connect(this.master)
    const voice = { source, gain, stage, buffer, startedAt: startAt, offset, ramp: null }
    this.voices.add(voice)
    this.ramp(voice, 0, 1, startAt, fade)
    source.onended = () => {
      this.voices.delete(voice)
      source.disconnect()
      gain.disconnect()
      if (this.current !== voice) return
      if (stage === 'proposalBuild' && this.handoff) {
        this.current = this.handoff
        this.handoff = null
        if (this.desiredStage === 'proposalBuild') {
          this.desiredStage = 'proposalLoop'
          this.emit({ phase: 'playing', stage: 'proposalLoop', message: soundtrackClips.proposalLoop.label })
        }
        return
      }
      this.current = null
      if (stage === 'fullRecording' && this.desiredStage?.endsWith('Ending') && !this.paused) {
        this.emit({ phase: 'ended', stage: this.desiredStage, message: 'Soundtrack complete' })
        return
      }
      if (this.desiredStage !== stage || this.paused) return
      if (stage === 'proposalBuild' && this.questionVisible) this.transitionTo('proposalLoop')
      else this.emit({ phase: 'ended', stage, message: `${clip.label} complete` })
    }
    source.start(startAt, offset)
    return voice
  }

  ramp(voice, from, to, now, duration) {
    const gain = voice.gain.gain
    gain.cancelScheduledValues(now)
    gain.setValueAtTime(from, now)
    gain.linearRampToValueAtTime(to, now + duration)
    voice.ramp = { from, to, start: now, duration }
  }

  fadeOut(now, duration) {
    for (const voice of this.voices) {
      if (voice.startedAt > now) {
        voice.source.stop(now)
        continue
      }
      const automation = voice.endingRamp && now >= voice.endingRamp.start ? voice.endingRamp : voice.ramp
      const { from, to, start, duration: previousDuration } = automation
      const progress = Math.min(1, Math.max(0, (now - start) / previousDuration))
      this.ramp(voice, from + (to - from) * progress, 0, now, duration)
      voice.endingRamp = null
      voice.source.stop(now + duration)
    }
  }

  async transitionTo(stage, { force = false, offset = 0 } = {}) {
    if (this.silentEnding) return
    if (!force && stage === this.desiredStage && !['blocked', 'unavailable', 'error'].includes(this.state.phase)) return
    this.desiredStage = stage
    const id = ++this.requestId
    if (this.paused) return
    if (this.usingFullRecording) {
      await this.playFullRecording(id, stage)
      return
    }
    if (this.current?.stage === stage) {
      if (await this.ensureContext() && id === this.requestId && this.current?.stage === stage) {
        this.emit({ phase: 'playing', stage, message: soundtrackClips[stage].label })
        if (stage === 'proposalBuild') this.scheduleHandoff(this.current)
      }
      return
    }
    const requestedAt = performance.now()
    this.emit({ phase: 'loading', message: `Loading ${soundtrackClips[stage].label}…` })
    if (!(await this.ensureContext()) || id !== this.requestId) return
    this.preload(nextStages[stage] ?? [])

    let buffer
    try {
      buffer = await this.load(stage)
    } catch {
      if (id === this.requestId) await this.playFullRecording(id, stage)
      return
    }
    if (id !== this.requestId) return

    const now = this.context.currentTime
    const fade = !this.voices.size ? (offset ? 0.12 : 0.5)
      : stage === 'proposalBuild' || stage === 'proposalLoop' || stage.endsWith('Ending') ? proposalFade
        : transitionSeconds
    if (stage === 'proposalBuild' && offset === 0) offset = (performance.now() - requestedAt) / 1000
    this.fadeOut(now, fade)
    this.handoff = null
    this.current = this.makeVoice(stage, buffer, now, Math.min(offset, Math.max(0, buffer.duration - 0.01)), fade)
    this.emit({ phase: 'playing', stage, message: soundtrackClips[stage].label })
  }

  async playFullRecording(id, stage) {
    if (!this.current || this.current.stage !== 'fullRecording') {
      this.emit({ phase: 'loading', message: 'Loading the full Moonlight Sonata recording…' })
    }
    if (!(await this.ensureContext()) || id !== this.requestId) return
    const buffer = await this.load('fullRecording').catch(() => null)
    if (id !== this.requestId) return
    if (!buffer) {
      if (stage.endsWith('Ending')) {
        this.handoff = null
        this.current = null
        this.fadeOut(this.context.currentTime, proposalFade)
      }
      this.emit({
        phase: 'unavailable',
        stage: this.current?.stage ?? null,
        message: 'Piano audio could not load. Tap play to retry.',
      })
      return
    }

    this.usingFullRecording = true
    const now = this.context.currentTime
    if (this.current?.stage !== 'fullRecording') {
      const offset = this.saved?.stage === 'fullRecording' ? this.saved.offset : 0
      this.saved = null
      this.handoff = null
      this.fadeOut(now, proposalFade)
      this.current = this.makeVoice('fullRecording', buffer, now, offset, proposalFade)
    }
    const voice = this.current
    this.emit({ phase: 'playing', stage: 'fullRecording', message: soundtrackClips.fullRecording.label })
    if (stage.endsWith('Ending')) {
      const fadeStart = now + 4
      voice.endingRamp = { from: 1, to: 0, start: fadeStart, duration: 2 }
      voice.gain.gain.setValueAtTime(1, fadeStart)
      voice.gain.gain.linearRampToValueAtTime(0, fadeStart + 2)
      voice.source.stop(fadeStart + 2)
    }
  }

  async play(fallbackStage = 'memory1') {
    if (this.silentEnding || (this.state.phase === 'ended' && this.desiredStage?.endsWith('Ending'))) return
    const stage = this.desiredStage ?? fallbackStage
    const offset = this.saved?.stage === stage ? this.saved.offset : 0
    if (!this.usingFullRecording) this.saved = null
    this.paused = false
    await this.transitionTo(stage, { force: true, offset })
  }

  pause() {
    if (this.silentEnding) return
    this.requestId += 1
    this.paused = true
    this.handoff = null
    if (this.current) {
      const { stage, startedAt, offset, buffer } = this.current
      const position = offset + Math.max(0, this.context.currentTime - startedAt)
      this.saved = { stage, offset: soundtrackClips[stage].loop ? position % buffer.duration : position }
      this.current = null
      this.fadeOut(this.context.currentTime, 0.06)
    }
    if (this.questionVisible && this.desiredStage === 'proposalBuild') this.desiredStage = 'proposalLoop'
    this.emit({ phase: 'paused', message: 'Soundtrack paused' })
  }

  setMuted(muted) {
    this.emit({ muted, volume: !muted && this.state.volume === 0 ? 0.58 : this.state.volume })
    this.saveVolume()
  }

  setVolume(volume) {
    const safeVolume = Math.min(1, Math.max(0, volume))
    this.emit({ volume: safeVolume, muted: safeVolume === 0 })
    this.saveVolume()
  }

  saveVolume() {
    const { muted, volume } = this.state
    try {
      sessionStorage.setItem(preferencesKey, JSON.stringify({ muted, volume }))
    } catch {
      // The current page still keeps the settings.
    }
    this.applyVolume()
  }

  applyVolume() {
    if (!this.master || !this.context) return
    const level = this.state.muted ? 0 : this.state.volume
    this.master.gain.cancelScheduledValues(this.context.currentTime)
    this.master.gain.setTargetAtTime(level, this.context.currentTime, 0.035)
  }

  stop() {
    this.reset()
    this.emit({ phase: 'ready', stage: null, message: 'Soundtrack ready' })
  }

  endSilently() {
    this.reset(0.32)
    this.silentEnding = true
    this.abortLoads()
    this.emit({ phase: 'silent', stage: null, message: 'Soundtrack stopped' })
  }

  reset(fade = 0.06) {
    this.requestId += 1
    this.handoff = null
    this.usingFullRecording = false
    this.silentEnding = false
    this.desiredStage = null
    this.saved = null
    this.paused = false
    this.questionVisible = false
    this.current = null
    if (this.voices.size) this.fadeOut(this.context.currentTime, fade)
  }

  abortLoads() {
    for (const promise of this.loading.values()) promise.abort()
    this.loading.clear()
  }

  dispose() {
    this.reset()
    this.abortLoads()
    this.buffers.clear()
    for (const { source, gain } of this.voices) {
      source.onended = null
      source.disconnect()
      gain.disconnect()
    }
    this.voices.clear()
    if (this.context) {
      this.context.onstatechange = null
      this.context.close().catch(() => {})
    }
    this.context = null
    this.master = null
  }
}

export function usePianoSoundtrack() {
  const [state, setState] = useState(createInitialState)
  const controllerRef = useRef(null)

  if (controllerRef.current == null) controllerRef.current = new PianoSoundtrack(setState)

  useEffect(() => {
    const controller = controllerRef.current
    return () => controller.dispose()
  }, [])

  const call = useCallback((method, ...args) => controllerRef.current[method](...args), [])
  const showQuestion = useCallback(() => call('showQuestion'), [call])
  return useMemo(() => ({
    ...state,
    prime: () => call('prime'),
    transitionTo: (stage, options) => call('transitionTo', stage, options),
    play: (fallbackStage) => call('play', fallbackStage),
    pause: () => call('pause'),
    showQuestion,
    stop: () => call('stop'),
    endSilently: () => call('endSilently'),
    setMuted: (muted) => call('setMuted', muted),
    setVolume: (volume) => call('setVolume', volume),
  }), [call, showQuestion, state])
}
