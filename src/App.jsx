import { useEffect, useRef, useState } from 'react'
import PianoScene from './components/PianoScene'
import StoryCard from './components/StoryCard'
import { memories } from './memories'
import { playNotes } from './pianoAudio'
import './App.css'

const progressKey = 'melody-discovered-memories'

function readProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(progressKey))
    return Array.isArray(saved) ? memories.filter(({ id }) => saved.includes(id)).map(({ id }) => id) : []
  } catch {
    return []
  }
}

function App() {
  const [discovered, setDiscovered] = useState(readProgress)
  const [memory, setMemory] = useState(null)
  const [strike, setStrike] = useState(null)
  const [chapter, setChapter] = useState('piano')
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const returnFocus = useRef(null)
  const firstKey = useRef(null)

  useEffect(() => {
    try {
      localStorage.setItem(progressKey, JSON.stringify(discovered))
    } catch {
      // In private or restricted contexts, keep progress for this visit.
    }
  }, [discovered])

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(preference.matches)
    preference.addEventListener('change', update)
    return () => preference.removeEventListener('change', update)
  }, [])

  function selectMemory(selected, trigger) {
    returnFocus.current = trigger ?? document.getElementById(`memory-${selected.id}`)
    playNotes([selected.frequency])
    setDiscovered((previous) => previous.includes(selected.id) ? previous : [...previous, selected.id])
    setStrike((previous) => ({ id: selected.id, sequence: (previous?.sequence ?? 0) + 1 }))
    setChapter('piano')
    setMemory(selected)
  }

  function closeMemory() {
    setMemory(null)
    returnFocus.current?.focus()
  }

  function openMusicBox() {
    setMemory(null)
    setChapter('box')
    playNotes(memories.map(({ frequency }) => frequency))
  }

  function answer(accepted) {
    setChapter(accepted ? 'yes' : 'talk')
    if (accepted) playNotes([261.63, 329.63, 392, 493.88, 523.25])
  }

  function replay() {
    setDiscovered([])
    setStrike(null)
    setMemory(null)
    setChapter('piano')
    requestAnimationFrame(() => firstKey.current?.focus())
  }

  const unlocked = discovered.length === memories.length

  return (
    <main className="app">
      <header className="intro">
        <p className="eyebrow">Something a little Magical like you</p>
        <h1>The Melody I Found in You</h1>
        <p className="subtitle">Every beautiful story deserves a melody.</p>
      </header>

      <div className="story-stage" data-chapter={chapter}>
        <PianoScene
          progress={discovered.length}
          chapter={chapter}
          strike={strike}
          reducedMotion={reducedMotion}
          onSelect={chapter === 'piano' ? selectMemory : undefined}
        />
        <StoryCard
          memory={memory}
          progress={discovered.length}
          total={memories.length}
          chapter={chapter}
          onClose={closeMemory}
          onLetter={() => setChapter('letter')}
          onAnswer={answer}
          onReplay={replay}
        />
      </div>

      <section className="story-controls" aria-label="Piano memories">
        <p className="story-progress" role="status">
          {discovered.length} of {memories.length} memories discovered
        </p>
        {chapter === 'piano' && (
          <>
            <p className="story-instruction">Drag to explore. Play a golden key or choose a memory below.</p>
            <div className="memory-buttons">
              {memories.map((item, index) => (
                <button
                  key={item.id}
                  id={`memory-${item.id}`}
                  ref={index === 0 ? firstKey : null}
                  data-discovered={discovered.includes(item.id)}
                  aria-expanded={memory?.id === item.id}
                  onClick={(event) => selectMemory(item, event.currentTarget)}
                >
                  <span aria-hidden="true">{discovered.includes(item.id) ? '✦' : '♪'}</span> {item.title}
                </button>
              ))}
            </div>
            {unlocked && <button className="gold-button" onClick={openMusicBox}>Open the Music Box ✨</button>}
          </>
        )}
      </section>
    </main>
  )
}

export default App
