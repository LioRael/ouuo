import { useEffect, useRef, useState } from 'react'
import { homeUrl } from '@ouuo/shared'
import { Button } from '@ui-sdk/react/button'
import { useShortcut } from '@ui-sdk/react/shortcuts'
import { mountReceipt, type ReceiptState } from './interaction'
import license from './fonts/OFL.txt?url'
import './receipt.css'

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const game = useRef<ReturnType<typeof mountReceipt> | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>(
    'loading',
  )
  const [{ folded, revealed, dragging }, setState] = useState<ReceiptState>({
    folded: false,
    revealed: false,
    dragging: false,
  })
  const zh = navigator.language.startsWith('zh')
  const hint = folded
    ? zh
      ? '向外拖动展开'
      : 'Pull outward'
    : zh
      ? '从任一侧向内拖动'
      : 'Drag either side in'
  const action = folded
    ? zh
      ? '展开小票'
      : 'Unfold receipt'
    : zh
      ? '折叠小票'
      : 'Fold receipt'
  const toggle = () => game.current?.toggle()
  const reset = () => game.current?.reset()
  useShortcut('r', reset)
  useShortcut('space', toggle, {
    when: () => document.activeElement === document.body,
  })
  useEffect(() => {
    let active = true
    Promise.all(
      ['Till', 'Heavy', 'Sign'].map((name) =>
        document.fonts.load('32px ' + name),
      ),
    )
      .then(() => {
        if (!active || !canvas.current) return
        game.current = mountReceipt(canvas.current, setState)
        setStatus('ready')
      })
      .catch((error: unknown) => {
        if (active) {
          console.error(error)
          setStatus('failed')
        }
      })
    return () => {
      active = false
      game.current?.dispose()
      game.current = null
    }
  }, [])
  return (
    <main
      className="moon-receipt"
      aria-label="Moon Receipt"
      lang={zh ? 'zh' : 'en'}
      data-folded={folded}
      data-quiet={revealed && !folded}
      data-held={dragging}
    >
      <link rel="license" href={license} />
      <canvas
        ref={canvas}
        aria-label={`Moon Mart · ${revealed ? 'One more night' : 'Mineral water'} · $11.10`}
      />
      {status === 'failed' && (
        <p role="alert">
          {zh
            ? '请检查 WebGL 2 支持并重新载入。'
            : 'Check WebGL 2 support and reload.'}
        </p>
      )}
      {status === 'ready' && (
        <>
          {['left', 'right'].map((edge) => (
            <svg
              aria-hidden="true"
              key={edge}
              className={'arrow ' + edge}
              viewBox="0 0 32 24"
            >
              <path d="M2 12h27m-8-8 8 8-8 8" />
            </svg>
          ))}
          <Button className="hint" aria-label={action} onClick={toggle}>
            {hint}
          </Button>
          <Button
            className="reset"
            onClick={reset}
            aria-keyshortcuts="R"
            title="R"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20">
              <path d="M3 4v5h5M3.2 8.5A7 7 0 1 1 4 14" />
            </svg>
            {zh ? '重置' : 'Reset'}
          </Button>
          <output>{revealed ? 'One more night' : 'Mineral water'}</output>
        </>
      )}
      <a className="home" aria-label="Back to ouuo" href={homeUrl}>
        ← ouuo
      </a>
    </main>
  )
}
