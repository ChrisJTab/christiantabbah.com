import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { Shell } from '../components/Shell'
import { unlock, WrongPassword } from '../lib/unlock'
import './secrets.css'

const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` }) as CSSProperties

type Status = 'locked' | 'opening' | 'wrong' | 'failed'

const NOTES: Record<Status, string> = {
  locked: '',
  opening: '',
  wrong: 'That’s not it. Check the spelling and try again.',
  failed: 'Something went wrong on the way. Reload the page and try again.',
}

/** GitHub Pages can't send the header that stops other sites from framing this one. */
const framed = window.top !== window.self

export function SecretsPage() {
  const [status, setStatus] = useState<Status>('locked')
  const [page, setPage] = useState<string | null>(null)
  const field = useRef<HTMLInputElement>(null)

  // Leaving locks up. Otherwise the browser keeps the open page in memory,
  // and the Back button would show it again without asking.
  useEffect(() => {
    const lock = () =>
      flushSync(() => {
        setPage(null)
        setStatus('locked')
      })
    window.addEventListener('pagehide', lock)
    return () => window.removeEventListener('pagehide', lock)
  }, [])

  async function open(e: FormEvent) {
    e.preventDefault()
    const password = field.current?.value.trim()
    if (!password || status === 'opening') return
    setStatus('opening')
    try {
      setPage(await unlock(password))
    } catch (err) {
      setStatus(err instanceof WrongPassword ? 'wrong' : 'failed')
      field.current?.select()
    }
  }

  if (page !== null) {
    return (
      <Shell page="secrets" footer={false}>
        <iframe
          className="secret-page"
          title="The unlocked page"
          srcDoc={page}
          onLoad={(e) => {
            e.currentTarget.scrollIntoView()
            e.currentTarget.focus({ preventScroll: true })
          }}
        />
      </Shell>
    )
  }

  return (
    <Shell page="secrets">
      <header className="container page-header">
        <span className="file-tab rise" style={d(0)}>
          $ cat secrets
        </span>
        <h1 className="rise" style={d(90)}>
          Secrets
        </h1>
        <p className="intro rise" style={d(160)}>
          You found the tab that hides. What’s in here is encrypted, so if I gave you the
          password, this is the place for it.
        </p>
      </header>

      <div className="container rise" style={d(230)}>
        {framed ? (
          <p>
            <a href="/secrets/" target="_top">
              Open this page on its own
            </a>{' '}
            to type the password.
          </p>
        ) : (
          <form className="lock" onSubmit={open}>
            {/* Password managers want a name to save the password under. */}
            <input type="text" autoComplete="username" value="secrets" readOnly hidden />
            <label htmlFor="password">Password</label>
            <div className="lock-row">
              <input
                ref={field}
                id="password"
                type="password"
                autoComplete="current-password"
                aria-describedby="lock-note"
                aria-invalid={status === 'wrong'}
                required
              />
              <button className="btn" type="submit">
                {status === 'opening' ? 'Unlocking…' : 'Unlock'}
              </button>
            </div>
            <p id="lock-note" className="lock-note" role="status">
              {NOTES[status]}
            </p>
          </form>
        )}
      </div>
    </Shell>
  )
}
