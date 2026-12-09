export default function SoundtrackControls({ soundtrack, fallbackStage }) {
  const playing = soundtrack.phase === 'playing' || soundtrack.phase === 'loading'
  const finished = soundtrack.phase === 'silent' || (soundtrack.phase === 'ended' && soundtrack.stage?.endsWith('Ending'))
  const unavailable = soundtrack.phase === 'unavailable'

  return (
    <section className="soundtrack-controls" aria-label="Piano soundtrack">
      <button
        type="button"
        className="soundtrack-play"
        disabled={finished}
        onClick={() => playing ? soundtrack.pause() : soundtrack.play(fallbackStage)}
        aria-label={playing ? 'Pause piano soundtrack' : 'Play piano soundtrack'}
      >
        <span aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span>
        {playing ? 'Pause' : 'Play'}
      </button>
      <button
        type="button"
        onClick={() => soundtrack.setMuted(!soundtrack.muted)}
        aria-pressed={soundtrack.muted}
        aria-label={soundtrack.muted ? 'Unmute piano soundtrack' : 'Mute piano soundtrack'}
      >
        {soundtrack.muted ? 'Unmute' : 'Mute'}
      </button>
      <label>
        <span>Volume</span>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={soundtrack.muted ? 0 : soundtrack.volume}
          onChange={(event) => soundtrack.setVolume(Number(event.target.value))}
        />
      </label>
      <p className={unavailable ? 'soundtrack-status soundtrack-status--warning' : 'soundtrack-status'} role="status">
        {soundtrack.message}
      </p>
    </section>
  )
}
