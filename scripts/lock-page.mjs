// Encrypts an HTML file into the page behind /secrets/ (src/data/locked-page.json).
// This repo is public, so the encrypted copy is the only one that belongs in it:
// keep the original somewhere else, and keep the password out of commits.
// Usage: node scripts/lock-page.mjs ../page.html   (it asks for the password)
import { createHash, webcrypto } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'

// Every guess at the password costs this many rounds. OWASP asks for at least
// 600,000; five times that still opens in about a second.
const ITERATIONS = 3_000_000

const repo = resolve(import.meta.dirname, '..')

function fail(message) {
  console.error(message)
  process.exit(1)
}

/** Reads a line without showing it. Piped input works too. */
async function askHidden(question) {
  if (!process.stdin.isTTY) return readFileSync(0, 'utf8')
  process.stdout.write(question)
  const silent = new Writable({ write: (_chunk, _encoding, done) => done() })
  const prompt = createInterface({ input: process.stdin, output: silent, terminal: true })
  const answer = await prompt.question('')
  prompt.close()
  process.stdout.write('\n')
  return answer
}

async function askPassword() {
  const password = (await askHidden('Password: ')).trim()
  if (!password) fail('No password given.')
  if (process.stdin.isTTY && (await askHidden('Again: ')).trim() !== password) {
    fail('Those two don’t match.')
  }
  return password
}

if (!process.argv[2]) fail('usage: node scripts/lock-page.mjs ../page.html')
const source = resolve(process.argv[2])
if (!relative(repo, source).startsWith('..')) {
  fail('Move the original out of this folder first: everything in it can end up on GitHub.')
}

// Browsers read every line ending as \n, and the script hashes have to match that.
const html = readFileSync(source, 'utf8').replace(/\r\n?/g, '\n')

const outside = html.matchAll(
  /(?:\bsrc=|<link\b[^>]*\bhref=|\burl\()["']?((?:https?:)?\/\/[^"')\s>]+)/gi,
)
for (const [, url] of outside) console.warn(`won’t load, /secrets/ blocks other sites: ${url}`)

// Inline scripts only run if the page's policy lists them (see vite.config.ts).
const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(
  ([, code]) => `sha256-${createHash('sha256').update(code).digest('base64')}`,
)

const { subtle } = webcrypto
const encode = (text) => new TextEncoder().encode(text)
const base64 = (bytes) => Buffer.from(bytes).toString('base64')

const password = await askPassword()
const salt = webcrypto.getRandomValues(new Uint8Array(16))
const iv = webcrypto.getRandomValues(new Uint8Array(12))
const key = await subtle.deriveKey(
  { name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS },
  await subtle.importKey('raw', encode(password.normalize('NFKC')), 'PBKDF2', false, [
    'deriveKey',
  ]),
  { name: 'AES-GCM', length: 256 },
  false,
  ['encrypt'],
)
const data = await subtle.encrypt({ name: 'AES-GCM', iv }, key, encode(html))

const locked = {
  iterations: ITERATIONS,
  salt: base64(salt),
  iv: base64(iv),
  scripts,
  data: base64(data),
}
writeFileSync(
  resolve(repo, 'src/data/locked-page.json'),
  `${JSON.stringify(locked, null, 2)}\n`,
)
console.log('Locked into src/data/locked-page.json.')
