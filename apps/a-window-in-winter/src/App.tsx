import { useEffect, useRef, useState } from 'react'
import { mountWindow } from './winter'
import './winter.css'

export default function App() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || error) return
    return mountWindow(canvas, () => setError(true))
  }, [error])
  return (
    <main className="winter" aria-label="A Window in Winter">
      {error ? (
        <p role="alert">
          This window needs WebGL 2 and a working connection to load the street.{' '}
          <a href="/">Back to ouuo</a>
        </p>
      ) : (
        <canvas
          ref={ref}
          tabIndex={0}
          aria-label="Wipe the fog from the window"
          aria-describedby="winter-help"
        />
      )}
      <span hidden id="winter-help">
        Drag with a finger or the mouse. Use arrow keys to wipe, Space to sweep
        across the window, or Escape to stop. The glass fogs up again after a
        few seconds.
      </span>
    </main>
  )
}
