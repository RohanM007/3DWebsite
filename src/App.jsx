import PianoScene from "./components/PianoScene";
import './App.css'

function App() {
  return (

    <main className="app">

      <header className="intro">

        <p className="eyebrow">Something a little Magical like you</p>
        <h1>The Melody I found in you</h1>

        <p className="subtitle">
          Every beautiful story deserves a melody.
        </p>
      </header>

      <PianoScene />

      <footer className="footer">
        Drag to explore, Click the Piano to discover the magic.
      </footer>
    </main>
  )
}

export default App