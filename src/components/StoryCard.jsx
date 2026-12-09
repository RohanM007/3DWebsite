import { useEffect, useRef } from 'react'

export default function StoryCard({ memory, progress, total, chapter, onClose, onLetter, onAnswer, onReplay }) {
  const heading = useRef(null)
  const panel = useRef(null)
  const card = memory?.id ?? chapter

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    panel.current?.scrollIntoView({ block: 'nearest' })
  }, [card])

  if (chapter === 'piano' && !memory) return null

  const titles = {
    box: 'The Music Box',
    letter: 'Will you be my girlfriend? ❤️',
    yes: 'Then this is where our song begins.',
    talk: 'Of course. There’s no rush.',
  }

  return (
    <section
      key={card}
      ref={panel}
      className={`story-card story-card--${chapter}`}
      aria-labelledby="story-card-title"
      onKeyDown={(event) => {
        if (memory && event.key === 'Escape') onClose()
      }}
    >
      {memory && (
        <button type="button" className="card-close" aria-label="Close memory" onClick={onClose}>×</button>
      )}
      <div className="card-note" aria-hidden="true">{chapter === 'yes' ? '♡' : '♪'}</div>
      {chapter === 'letter' && <p>So I wanted to ask you properly...</p>}
      <h2 id="story-card-title" ref={heading} tabIndex={-1}>{memory?.title ?? titles[chapter]}</h2>
      {memory && (
        <>
          <p>{memory.text}</p>
          <p className="card-progress">{progress} of {total} memories discovered</p>
        </>
      )}
      {chapter === 'box' && (
        <>
          <p>Inside this little melody, there was one last thing I wanted to tell you.</p>
          <button className="gold-button" onClick={onLetter}>Open the Letter</button>
        </>
      )}
      {chapter === 'letter' && (
        <div className="letter-actions">
          <button className="gold-button" onClick={() => onAnswer(true)}>Yes ❤️</button>
          <button onClick={() => onAnswer(false)}>Let's talk about it 💕</button>
        </div>
      )}
      {chapter === 'yes' && <p>And this is only the beginning. ❤️</p>}
      {chapter === 'talk' && <p>I just wanted you to know how special you've become to me. ❤️</p>}
      {(chapter === 'yes' || chapter === 'talk') && <button onClick={onReplay}>Return to the piano and replay</button>}
    </section>
  )
}
