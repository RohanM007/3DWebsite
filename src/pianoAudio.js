let audioContext

export function playNotes(frequencies) {
  const AudioContext = window.AudioContext || window.webkitAudioContext
  if (!AudioContext) return

  try {
    audioContext ??= new AudioContext()
    const context = audioContext
    const play = () => {
      const start = context.currentTime

      frequencies.forEach((frequency, index) => {
        const time = start + index * 0.15
        for (const [ratio, volume, decay] of [[1, 0.15, 1.8], [2, 0.046, 0.8], [3.002, 0.022, 0.38], [4, 0.009, 0.23]]) {
          const oscillator = context.createOscillator()
          const envelope = context.createGain()
          oscillator.frequency.value = frequency * ratio
          envelope.gain.setValueAtTime(0.0001, time)
          envelope.gain.exponentialRampToValueAtTime(volume, time + 0.012)
          envelope.gain.exponentialRampToValueAtTime(0.0001, time + decay)
          oscillator.connect(envelope).connect(context.destination)
          oscillator.start(time)
          oscillator.stop(time + decay + 0.02)
        }
      })
    }

    if (context.state === 'running') play()
    else context.resume().then(play).catch(() => {})
  } catch {
    // Sound is optional. The story still works if audio is unavailable.
  }
}
