import { useEffect, useRef, useState } from 'react'
import { homeUrl } from '@ouuo/shared'
import { Button } from '@ui-sdk/react/button'
import { mountPlayer } from './player'
import './style.css'

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const replay = useRef<() => void>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  useEffect(() => {
    const controller = new AbortController()
    mountPlayer(canvas.current!, controller.signal, () => setState('failed'))
      .then((play) => {
        if (!controller.signal.aborted && play) {
          replay.current = play
          setState('ready')
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.warn('Peel the Aurora needs WebGPU', error)
          setState('failed')
        }
      })
    return () => {
      controller.abort()
      replay.current = null
    }
  }, [])
  return (
    <main className="aurora" aria-label="Peel the Aurora">
      <a
        className="aurora-home"
        href={homeUrl}
        aria-label="Back to ouuo"
        title="Back to ouuo"
      >
        <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 12H4m7-7-7 7 7 7" />
        </svg>
      </a>
      <span hidden id="peel-instructions">
        Drag the lower right corner up and left. Hold Space to peel and release
        to return. Press R to replay or Escape to cancel.
      </span>
      <canvas
        ref={canvas}
        tabIndex={state === 'ready' ? 0 : -1}
        hidden={state === 'failed'}
        aria-label="Peel the Aurora"
        aria-describedby="peel-instructions"
        aria-keyshortcuts="Space R Escape"
      />
      {state === 'failed' && (
        <output>
          Peel the Aurora needs WebGPU.
          <br />
          Open this page in a browser with WebGPU enabled.
        </output>
      )}
      {state === 'ready' && (
        <Button
          className="aurora-replay"
          aria-label="Replay the peel"
          title="Replay the peel"
          onClick={() => replay.current?.()}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 4v6h6M4 10a8 8 0 1 1 .65 5" />
          </svg>
        </Button>
      )}
    </main>
  )
}
