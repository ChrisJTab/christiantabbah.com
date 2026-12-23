import { execSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// The footer shows which commit the site was built from (git-themed easter
// egg). Falls back to "dev" locally before the first commit exists.
function commitHash(): string {
  try {
    return execSync('git rev-parse --short HEAD', {
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim()
  } catch {
    return 'dev'
  }
}

const root = import.meta.dirname

// Every release-notes/<slug>/index.html is an entry of its own, so a new
// release needs no config change: add it to src/data/releases.ts and copy
// an existing release folder.
function releaseInputs(): Record<string, string> {
  const dir = resolve(root, 'release-notes')
  return Object.fromEntries(
    readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => [`release-${d.name}`, resolve(dir, d.name, 'index.html')]),
  )
}

// Every projects/<slug>/index.html is the design notes for one project
// (src/data/designs.ts); like releases, a new one needs no config change.
function designInputs(): Record<string, string> {
  const dir = resolve(root, 'projects')
  return Object.fromEntries(
    readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => [`design-${d.name}`, resolve(dir, d.name, 'index.html')]),
  )
}

// GitHub Pages can't send security headers, so /secrets/ carries its policy in
// a meta tag: files from this site, inline scripts whose hash is listed, and
// nothing else. The decrypted page opens in a frame that inherits the policy,
// so the only scripts it can run are the ones scripts/lock-page.mjs saw.
function secretsPolicy(): Plugin {
  return {
    name: 'secrets-policy',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, { path }) {
        if (path !== '/secrets/index.html') return
        const inHead = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
          ([, code]) => `sha256-${createHash('sha256').update(code).digest('base64')}`,
        )
        const locked: { scripts: string[] } = JSON.parse(
          readFileSync(resolve(root, 'src/data/locked-page.json'), 'utf8'),
        )
        const scripts = [...inHead, ...locked.scripts].map((hash) => `'${hash}'`)
        const content = [
          "default-src 'none'",
          `script-src 'self' ${scripts.join(' ')}`,
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data:",
          "font-src 'self' data:",
          "connect-src 'self'",
          "base-uri 'none'",
          "form-action 'none'",
        ].join('; ')
        return [
          {
            tag: 'meta',
            attrs: { 'http-equiv': 'Content-Security-Policy', content },
            injectTo: 'head-prepend',
          },
        ]
      },
    },
  }
}

// Real HTML entry points. Each page ships its own <title>/OG tags and gets
// its own URL on GitHub Pages: no SPA 404 hacks.
export default defineConfig({
  plugins: [react(), secretsPolicy()],
  base: '/',
  appType: 'mpa',
  define: {
    __COMMIT_HASH__: JSON.stringify(commitHash()),
  },
  build: {
    rollupOptions: {
      input: {
        home: resolve(root, 'index.html'),
        research: resolve(root, 'research/index.html'),
        projects: resolve(root, 'projects/index.html'),
        releases: resolve(root, 'release-notes/index.html'),
        timeline: resolve(root, 'timeline/index.html'),
        about: resolve(root, 'about/index.html'),
        secrets: resolve(root, 'secrets/index.html'),
        ...releaseInputs(),
        ...designInputs(),
      },
    },
  },
})
