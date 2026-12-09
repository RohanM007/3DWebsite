import { useEffect, useRef, useState } from 'react'
import PianoScene from './components/PianoScene'
import StoryCard from './components/StoryCard'
import { memories } from './memories'
import { playNotes } from './pianoAudio'
import { memoryEntranceDelay } from './magicTiming'
import './App.css'

const progressKey = 'melody-discovered-memories'
const motionKey = 'melody-animation-preference'

function readMotionPreference() {
  try {
    const preference = localStorage.getItem(motionKey)
    return preference === 'full' || preference === 'reduced' ? preference : null
  } catch {
    return null
  }
}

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
  const [chapter, setChapter] = useState('welcome')
  const [systemReducedMotion, setSystemReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [motionPreference, setMotionPreference] = useState(readMotionPreference)
  const reducedMotion = motionPreference === null ? systemReducedMotion : motionPreference === 'reduced'
  const returnFocus = useRef(null)
  const title = useRef(null)
  const beginButton = useRef(null)
  const memoryTimer = useRef(null)

  useEffect(() => () => window.clearTimeout(memoryTimer.current), [])

  useEffect(() => {
    try {
      localStorage.setItem(progressKey, JSON.stringify(discovered))
    } catch {
      // In private or restricted contexts, keep progress for this visit.
    }
  }, [discovered])

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setSystemReducedMotion(preference.matches)
    preference.addEventListener('change', update)
    return () => preference.removeEventListener('change', update)
  }, [])

  function toggleMotion() {
    const preference = reducedMotion ? 'full' : 'reduced'
    setMotionPreference(preference)
    try {
      localStorage.setItem(motionKey, preference)
    } catch {
      // Keep the selected setting for this visit when storage is unavailable.
    }
  }

  function selectMemory(selected, trigger) {
    window.clearTimeout(memoryTimer.current)
    returnFocus.current = trigger ?? document.getElementById(`memory-${selected.id}`)
    playNotes([selected.frequency])
    setDiscovered((previous) => previous.includes(selected.id) ? previous : [...previous, selected.id])
    setStrike((previous) => ({ id: selected.id, sequence: (previous?.sequence ?? 0) + 1 }))
    if (reducedMotion) {
      setMemory(selected)
    } else {
      setMemory(null)
      memoryTimer.current = window.setTimeout(() => setMemory(selected), memoryEntranceDelay)
    }
  }

  function begin() {
    setChapter('piano')
    requestAnimationFrame(() => title.current?.focus())
  }

  function closeMemory() {
    setMemory(null)
    returnFocus.current?.focus()
  }

  function openMusicBox() {
    window.clearTimeout(memoryTimer.current)
    setMemory(null)
    setStrike(null)
    setChapter('box')
  }

  function answer(accepted) {
    setChapter(accepted ? 'yes' : 'talk')
    if (accepted) playNotes([261.63, 329.63, 392, 493.88, 523.25])
  }

  function replay() {
    window.clearTimeout(memoryTimer.current)
    setDiscovered([])
    setStrike(null)
    setMemory(null)
    setChapter('welcome')
    requestAnimationFrame(() => beginButton.current?.focus())
  }

  const unlocked = discovered.length === memories.length

  return (
    <main className="app" data-chapter={chapter} data-motion={reducedMotion ? 'reduced' : 'full'}>
      <button className="motion-control" type="button" onClick={toggleMotion}>
        {reducedMotion ? 'Play animations' : 'Reduce motion'}
      </button>
      <header className="intro">
        <h1 ref={title} tabIndex={-1}>The Melody I Found in You</h1>
        {chapter === 'welcome' && (
          <>
            <p className="subtitle">I've always told you that you're magical. So I thought I'd try to make you a little magic of your own.</p>
            <button className="gold-button begin-button" ref={beginButton} onClick={begin}>Begin Our Melody</button>
            <p className="story-instruction">Play the piano to discover four memories.</p>
          </>
        )}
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
          reducedMotion={reducedMotion}
          onClose={closeMemory}
          onLetter={() => setChapter('letter')}
          onAnswer={answer}
          onReplay={replay}
        />
      </div>

      <div className="controls-tray" data-open={chapter === 'piano'} inert={chapter !== 'piano'}>
        <section className="story-controls" aria-label="Piano memories">
          <div className="control-content">
            <div>
              <p className="story-progress" role="status">{discovered.length} of {memories.length} memories discovered</p>
              <div className="progress-track" aria-hidden="true">
                {memories.map(({ id }) => <span key={id} data-filled={discovered.includes(id)} />)}
              </div>
            </div>
            <p className="story-instruction">Drag to explore. Play a golden key or choose a memory below.</p>
            <div className="memory-buttons">
              {memories.map((item) => (
                <button
                  key={item.id}
                  id={`memory-${item.id}`}
                  data-discovered={discovered.includes(item.id)}
                  aria-expanded={memory?.id === item.id}
                  onClick={(event) => selectMemory(item, event.currentTarget)}
                >
                  <span aria-hidden="true">{discovered.includes(item.id) ? '✦' : '♪'}</span> {item.title}
                </button>
              ))}
            </div>
            {unlocked && <button className="gold-button" onClick={openMusicBox}>Open the Music Box ✨</button>}
          </div>
        </section>
      </div>
      <footer className="model-credit">
        <a href="https://skfb.ly/6UUnK">Grand Piano by Amatsukast</a>
        <span aria-hidden="true"> · </span>
        <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>
      </footer>
    </main>
  )
}

export default App
