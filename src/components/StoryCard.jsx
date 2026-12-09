import { useEffect, useRef, useState } from 'react'
import { noEndingTiming } from '../magicTiming'

function NoEnding({ reducedMotion, onReplay }) {
  const [step, setStep] = useState(reducedMotion ? 3 : 0)
  const panel = useRef(null)
  const visibleStep = reducedMotion ? 3 : step

  useEffect(() => {
    panel.current?.focus()
  }, [])

  useEffect(() => {
    const timers = [noEndingTiming.beat, noEndingTiming.settle, noEndingTiming.finish]
      .map((delay, index) => window.setTimeout(() => setStep((current) => Math.max(current, index + 1)), delay))
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [])

  return (
    <section className="story-card story-card--no" ref={panel} tabIndex={-1} aria-label="No ending">
      <div aria-live="polite">
        <h2 data-awaiting={visibleStep < 1} aria-hidden={visibleStep < 1}>Wait... that wasn't in the sheet music. 😭🎹</h2>
        <p data-awaiting={visibleStep < 2} aria-hidden={visibleStep < 2}>It's okay. Even the best melodies don't always end the way we expect. ❤️</p>
        <p data-awaiting={visibleStep < 3} aria-hidden={visibleStep < 3}>Thank you for being part of my story. No matter what, I'm glad our paths crossed.</p>
      </div>
      <button type="button" data-awaiting={visibleStep < 3} disabled={visibleStep < 3} onClick={onReplay}>Replay Our Melody</button>
    </section>
  )
}

function MusicBoxMessage({ ready, onLetter, onSkip, onLetterFocus }) {
  return (
    <>
      <p className="keepsake-message" aria-live="polite">
        {ready && <span>Inside this little melody, there was one last thing I wanted to tell you.</span>}
      </p>
      {ready && <p className="letter-hint">Tap the letter to open it.</p>}
      <button className={ready ? 'gold-button' : 'skip-reveal'} onClick={ready ? onLetter : onSkip}
        onFocus={() => onLetterFocus(true)} onBlur={() => onLetterFocus(false)}>
        {ready ? 'Open the Letter' : 'Skip to the Letter'}
      </button>
    </>
  )
}

export default function StoryCard({ memory, progress, total, chapter, letterReady, reducedMotion, onLetterFocus, onClose, onLetter, onSkip, onAnswer, onReplay }) {
  const heading = useRef(null)
  const panel = useRef(null)
  const card = memory?.id ?? chapter

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    panel.current?.scrollIntoView({ block: 'nearest' })
  }, [card])

  if (chapter === 'welcome' || (chapter === 'piano' && !memory)) return null
  if (chapter === 'no') return <NoEnding reducedMotion={reducedMotion} onReplay={onReplay} />

  const titles = {
    box: 'The Music Box',
    opening: 'Opening the letter…',
    letter: 'Will you be my girlfriend? ❤️',
    yes: 'Then this is where our song begins.',
    talk: 'Of course. There’s no rush.',
  }

  return (
    <section
      key={card}
      ref={panel}
      className={`story-card story-card--${memory ? 'memory' : chapter}`}
      aria-labelledby="story-card-title"
      onKeyDown={(event) => {
        if (memory && event.key === 'Escape') onClose()
      }}
    >
      {memory && (
        <button type="button" className="card-close" aria-label="Close memory" onClick={onClose}>×</button>
      )}
      <div className="card-note" aria-hidden="true">{chapter === 'yes' ? '♡' : memory ? '♪' : '✧'}</div>
      {chapter === 'letter' && <p className="letter-intro">So I wanted to ask you properly...</p>}
      <h2 id="story-card-title" ref={heading} tabIndex={-1}>{memory?.title ?? titles[chapter]}</h2>
      {memory && (
        <>
          <p>{memory.text}</p>
          <p className="card-progress">{progress} of {total} memories discovered</p>
        </>
      )}
      {chapter === 'box' && <MusicBoxMessage ready={letterReady} onLetter={onLetter} onSkip={onSkip} onLetterFocus={onLetterFocus} />}
      {chapter === 'opening' && <button className="skip-reveal" onClick={onSkip}>Skip to the question</button>}
      {chapter === 'letter' && (
        <div className="letter-actions">
          <button type="button" className="gold-button" onClick={() => onAnswer('yes')}>Yes ❤️</button>
          <button type="button" onClick={() => onAnswer('no')}>No</button>
          <button type="button" onClick={() => onAnswer('talk')}>Let's talk about it 💕</button>
        </div>
      )}
      {chapter === 'yes' && <p>And this is only the beginning. ❤️</p>}
      {chapter === 'talk' && <p>I just wanted you to know how special you've become to me. ❤️</p>}
      {(chapter === 'yes' || chapter === 'talk') && <button onClick={onReplay}>Return to the piano and replay</button>}
    </section>
  )
}
