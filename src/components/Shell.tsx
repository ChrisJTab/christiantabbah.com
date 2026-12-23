import { useEffect, type ReactNode } from 'react'
import { profile } from '../data/profile'
import { syncThemeColor } from '../lib/themeColor'
import { Footer } from './Footer'
import { Nav, type PageId } from './Nav'
import './shell.css'

export function Shell({
  page,
  footer = true,
  children,
}: {
  page: PageId
  footer?: boolean
  children: ReactNode
}) {
  useEffect(() => {
    syncThemeColor()
    const primary = getComputedStyle(document.documentElement)
      .getPropertyValue('--primary')
      .trim()
    const mono = 'font-family: ui-monospace, monospace'
    // For fellow console-openers.
    console.log(
      `%c*  ${__COMMIT_HASH__} (HEAD -> you) opened the dev tools\n` +
        `%c|\n` +
        `|  hi! this site is a static Vite + React build. no trackers, no backend.\n` +
        `|  say hello: ${profile.email}\n` +
        `|\n` +
        `*  2018-06 the log starts at /timeline/`,
      `${mono}; color: ${primary}`,
      mono,
    )
  }, [])

  return (
    <>
      <a className="skip-link mono" href="#main">
        Skip to content
      </a>
      <Nav page={page} />
      <main id="main">{children}</main>
      {footer && <Footer />}
    </>
  )
}
