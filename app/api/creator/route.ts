import { NextResponse } from 'next/server'
import { getVerifiedAuthUser } from '@/lib/auth'
import fs from 'fs'
import path from 'path'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const user = await getVerifiedAuthUser()
  if (!user) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Học sinh không được phép truy cập trình tạo đề
  if (user.isStudent) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  try {
    let html = fs.readFileSync(path.join(process.cwd(), 'public/index.html'), 'utf8')
    const sessionData = {
      id: user.id,
      role: user.role,
      username: user.username,
      email: user.email,
      name: user.name,
      avatar: user.avatar,
      phone: user.phone,
    }

    const injectionScript = `<script>window.__DZOTA_SESSION__ = ${JSON.stringify(sessionData)};</script>`
    if (html.includes('</head>')) {
      html = html.replace('</head>', `${injectionScript}</head>`)
    } else {
      html = injectionScript + html
    }

    return new NextResponse(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache, no-store, max-age=0, must-revalidate, private',
        Pragma: 'no-cache',
      },
    })
  } catch {
    return new NextResponse('Error loading creator', { status: 500 })
  }
}
