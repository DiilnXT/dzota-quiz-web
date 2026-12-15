import crypto from 'crypto'
import { cookies } from 'next/headers'
import prisma from '@/lib/prisma'

export const SESSION_COOKIE_NAME = 'dzota_session'

export interface SessionPayload {
  id: string
  role: string
  username: string
  email: string | null
  name: string | null
  avatar: string | null
  phone: string | null
  iat?: number
}

export interface VerifiedAuthUser {
  id: string
  role: 'ADMIN' | 'TEACHER' | 'STUDENT'
  username: string
  email: string | null
  name: string | null
  avatar: string | null
  phone: string | null
  maxTests: number
  isAdmin: boolean
  isTeacher: boolean
  isStudent: boolean
}

export const SESSION_COOKIE_OPTIONS = {
  maxAge: 60 * 60 * 24 * 365, // 365 days persistent login
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
}

const SUPER_ADMIN_EMAIL = 'lenhatduy.vietnam@gmail.com'
const SUPER_ADMIN_USERNAME = 'duylniedu'

function getSigningSecret(): string {
  const raw =
    process.env.DZOTA_AUTH_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    process.env.DATABASE_URL ||
    'dzota-quiz-fallback-signing-key-2026-v1'
  return crypto.createHash('sha256').update(`dzota_hmac_v2:${raw}`).digest('hex')
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
}

function base64UrlDecode(input: string): string {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4))
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/') + pad
  return Buffer.from(b64, 'base64').toString('utf8')
}

function signData(data: string): string {
  return base64UrlEncode(
    crypto.createHmac('sha256', getSigningSecret()).update(data).digest()
  )
}

/**
 * Create an HMAC-SHA256 signed session cookie token: `v2.<base64url(json)>.<sig>`
 */
export function createSignedSessionToken(payload: SessionPayload): string {
  const enriched: SessionPayload = {
    id: payload.id,
    role: payload.role || 'STUDENT',
    username: payload.username,
    email: payload.email ? payload.email.trim().toLowerCase() : null,
    name: payload.name || payload.username,
    avatar:
      payload.avatar && !payload.avatar.startsWith('data:') && payload.avatar.length < 300
        ? payload.avatar
        : null,
    phone: payload.phone || null,
    iat: Math.floor(Date.now() / 1000),
  }
  const encoded = base64UrlEncode(JSON.stringify(enriched))
  const sig = signData(`v2.${encoded}`)
  return `v2.${encoded}.${sig}`
}

/**
 * Verify an HMAC-SHA256 signed session token.
 * Rejects unsigned legacy JSON cookies so attackers cannot forge `dzota_session`.
 */
export function verifySignedSessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token || typeof token !== 'string') return null
  if (!token.startsWith('v2.')) return null

  const parts = token.split('.')
  if (parts.length !== 3) return null

  const [, encoded, providedSig] = parts
  if (!encoded || !providedSig) return null

  const expectedSig = signData(`v2.${encoded}`)
  const providedBuf = Buffer.from(providedSig)
  const expectedBuf = Buffer.from(expectedSig)

  if (providedBuf.length !== expectedBuf.length) return null
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null

  try {
    const parsed = JSON.parse(base64UrlDecode(encoded))
    if (!parsed || typeof parsed !== 'object' || !parsed.id) return null
    return parsed as SessionPayload
  } catch {
    return null
  }
}

export async function setSessionCookie(payload: SessionPayload): Promise<string> {
  const token = createSignedSessionToken(payload)
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE_NAME, token, SESSION_COOKIE_OPTIONS)
  return token
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE_NAME, '', { ...SESSION_COOKIE_OPTIONS, maxAge: 0 })
}

/**
 * Reads the signed session cookie AND re-verifies the user record directly from PostgreSQL.
 * Never trusts role/email/username from an unsigned cookie.
 */
export async function getVerifiedAuthUser(): Promise<VerifiedAuthUser | null> {
  const cookieStore = await cookies()
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value
  const payload = verifySignedSessionToken(rawToken)
  if (!payload || !payload.id) return null

  try {
    const dbUser = await prisma.user.findUnique({
      where: { id: payload.id },
      select: {
        id: true,
        username: true,
        email: true,
        name: true,
        avatar: true,
        phone: true,
        role: true,
        maxTests: true,
      },
    })

    if (!dbUser) return null

    const normEmail = dbUser.email ? dbUser.email.trim().toLowerCase() : null
    const normUsername = (dbUser.username || '').trim().toLowerCase()

    const isSuperAdmin =
      normEmail === SUPER_ADMIN_EMAIL || normUsername === SUPER_ADMIN_USERNAME

    const rawRole = (dbUser.role || 'STUDENT').toUpperCase()
    const role: 'ADMIN' | 'TEACHER' | 'STUDENT' = isSuperAdmin
      ? 'ADMIN'
      : rawRole === 'ADMIN'
        ? 'ADMIN'
        : rawRole === 'TEACHER'
          ? 'TEACHER'
          : 'STUDENT'

    return {
      id: dbUser.id,
      role,
      username: dbUser.username,
      email: normEmail,
      name: dbUser.name || dbUser.username,
      avatar: dbUser.avatar || null,
      phone: dbUser.phone || null,
      maxTests: dbUser.maxTests ?? 0,
      isAdmin: role === 'ADMIN',
      isTeacher: role === 'TEACHER',
      isStudent: role === 'STUDENT',
    }
  } catch (err) {
    console.error('[auth] Failed to verify user in DB:', err)
    return null
  }
}

/**
 * Create a short-lived signed token for an active quiz attempt or payload decryption.
 */
export function createSignedAttemptToken(data: Record<string, any>, ttlSeconds = 60 * 60 * 6): string {
  const body = {
    ...data,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  }
  const encoded = base64UrlEncode(JSON.stringify(body))
  const sig = signData(`att.${encoded}`)
  return `att.${encoded}.${sig}`
}

export function verifySignedAttemptToken<T = Record<string, any>>(token: string | undefined | null): T | null {
  if (!token || typeof token !== 'string' || !token.startsWith('att.')) return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [, encoded, providedSig] = parts
  const expectedSig = signData(`att.${encoded}`)
  const pBuf = Buffer.from(providedSig)
  const eBuf = Buffer.from(expectedSig)
  if (pBuf.length !== eBuf.length || !crypto.timingSafeEqual(pBuf, eBuf)) return null

  try {
    const parsed = JSON.parse(base64UrlDecode(encoded))
    if (!parsed || typeof parsed !== 'object') return null
    if (typeof parsed.exp === 'number' && parsed.exp < Math.floor(Date.now() / 1000)) {
      return null
    }
    return parsed as T
  } catch {
    return null
  }
}

/**
 * Encode a JSON object into an opaque per-request XOR-obfuscated base64 string so raw Network tab
 * inspection cannot directly read or copy-paste exam questions.
 */
export function obfuscatePayload(obj: unknown, keyMaterial: string): { nonce: string; payload: string } {
  const nonce = crypto.randomBytes(12).toString('hex')
  const key = crypto.createHash('sha256').update(`${nonce}:${keyMaterial}`).digest()
  const plainBuf = Buffer.from(JSON.stringify(obj), 'utf8')
  const out = Buffer.allocUnsafe(plainBuf.length)
  for (let i = 0; i < plainBuf.length; i++) {
    out[i] = plainBuf[i] ^ key[i % key.length]
  }
  return {
    nonce,
    payload: out.toString('base64'),
  }
}
