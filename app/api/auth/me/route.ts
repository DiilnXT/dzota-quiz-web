import { NextResponse } from 'next/server'
import { getVerifiedAuthUser, setSessionCookie } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET() {
  const user = await getVerifiedAuthUser()
  if (!user) {
    return NextResponse.json(
      { authenticated: false, user: null },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' },
      }
    )
  }

  // Sliding 365-day session renewal so users stay logged in seamlessly
  try {
    await setSessionCookie({
      id: user.id,
      role: user.role,
      username: user.username,
      email: user.email,
      name: user.name,
      avatar: user.avatar,
      phone: user.phone,
    })
  } catch {}

  return NextResponse.json(
    {
      authenticated: true,
      user: {
        id: user.id,
        role: user.role,
        username: user.username,
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        phone: user.phone,
        maxTests: user.maxTests,
      },
    },
    {
      headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, private' },
    }
  )
}
