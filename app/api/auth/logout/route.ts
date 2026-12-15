import { NextResponse } from 'next/server'
import { clearSessionCookie } from '@/lib/auth'

export async function POST(request: Request) {
  await clearSessionCookie()

  if (request.headers.get('content-type')?.includes('application/json')) {
    return NextResponse.json({ success: true })
  }

  return NextResponse.redirect(new URL('/login', request.url), 303)
}
