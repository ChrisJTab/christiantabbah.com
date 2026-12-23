import lockedUrl from '../data/locked-page.json?url'

/** Written by scripts/lock-page.mjs. The strings are base64. */
interface LockedPage {
  iterations: number
  salt: string
  iv: string
  data: string
}

export class WrongPassword extends Error {}

const bytes = (base64: string) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))

/**
 * Decrypts the page behind /secrets/. Neither the password nor a hash of it
 * ships with the site, so there is no check to skip: a wrong password makes a
 * key that doesn't fit, and AES-GCM refuses to decrypt.
 */
export async function unlock(password: string): Promise<string> {
  const res = await fetch(lockedUrl)
  if (!res.ok) throw new Error(`${lockedUrl} answered ${res.status}`)
  const locked: LockedPage = await res.json()

  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: bytes(locked.salt),
      iterations: locked.iterations,
    },
    await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password.trim().normalize('NFKC')),
      'PBKDF2',
      false,
      ['deriveKey'],
    ),
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt'],
  )

  const page = await crypto.subtle
    .decrypt({ name: 'AES-GCM', iv: bytes(locked.iv) }, key, bytes(locked.data))
    .catch(() => {
      throw new WrongPassword()
    })
  return new TextDecoder().decode(page)
}
