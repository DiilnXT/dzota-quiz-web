import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getVerifiedAuthUser } from '@/lib/auth'
import { evaluateQuizAccess } from '@/lib/quiz-access'
import fs from 'fs'
import path from 'path'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id') || searchParams.get('test') || searchParams.get('editId')
    const viewParam = searchParams.get('view')

    const verifiedUser = await getVerifiedAuthUser()
    const sessionData = verifiedUser
      ? {
          id: verifiedUser.id,
          role: verifiedUser.role,
          username: verifiedUser.username,
          email: verifiedUser.email,
          name: verifiedUser.name,
          avatar: verifiedUser.avatar,
          phone: verifiedUser.phone,
        }
      : null

    if (viewParam === 'login') {
      return NextResponse.redirect(new URL(sessionData ? '/dashboard' : '/login', request.url))
    }

    const shouldServeQuizApp =
      !!id ||
      searchParams.get('mode') === 'editor' ||
      searchParams.get('action') === 'create' ||
      searchParams.get('import') === 'notebook_nd' ||
      searchParams.has('battle') ||
      viewParam === 'bank' ||
      viewParam === 'banks'

    // Học sinh đã đăng nhập khi mở trang chủ sẽ vào thẳng giao diện Lớp học của bạn luôn (không cần bấm lại)
    if (!shouldServeQuizApp && verifiedUser?.isStudent && !searchParams.has('landing')) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }

    if (shouldServeQuizApp) {
      let html = fs.readFileSync(path.join(process.cwd(), 'public/index.html'), 'utf8')
      if (sessionData) {
        const injectionScript = `<script>window.__DZOTA_SESSION__ = ${JSON.stringify(sessionData)};</script>`
        if (html.includes('</head>')) {
          html = html.replace('</head>', `${injectionScript}</head>`)
        } else {
          html = injectionScript + html
        }
      }
      if (id) {
        try {
          const quiz = await prisma.quickQuiz.findUnique({ where: { id } })
          if (quiz && quiz.title) {
            // Only expose quiz title in OG meta tags if the viewer has access or the quiz is public
            const access = await evaluateQuizAccess(verifiedUser, quiz)
            if (access.allowed) {
              const safeTitle = quiz.title
                .replace(/"/g, '&quot;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
              html = html.replace(
                /<meta property="og:title" content="[^"]*"/,
                `<meta property="og:title" content="${safeTitle}"`
              )
              html = html.replace(
                /<meta property="og:description" content="[^"]*"/,
                `<meta property="og:description" content="Nhấn để bắt đầu làm bài thi: ${safeTitle}"`
              )
              html = html.replace(/<title>.*?<\/title>/, `<title>${safeTitle} — Dzota</title>`)
            } else {
              html = html.replace(
                /<title>.*?<\/title>/,
                `<title>Bài thi bảo mật — Dzota</title>`
              )
            }
          }
        } catch (dbErr) {
          console.warn('Warning: Could not fetch quiz OG metadata in /api/home:', dbErr)
        }
      }
      return new NextResponse(html, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache, no-store, max-age=0, must-revalidate, private',
          Pragma: 'no-cache',
        },
      })
    } else {
      let landingHtml = fs.readFileSync(path.join(process.cwd(), 'public/landing.html'), 'utf8')
      if (sessionData) {
        const injectionScript = `<script>window.__DZOTA_SESSION__ = ${JSON.stringify(sessionData)};</script>`
        if (landingHtml.includes('</head>')) {
          landingHtml = landingHtml.replace('</head>', `${injectionScript}</head>`)
        } else {
          landingHtml = injectionScript + landingHtml
        }
      }
      return new NextResponse(landingHtml, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache, no-store, max-age=0, must-revalidate, private',
          Pragma: 'no-cache',
        },
      })
    }
  } catch (error) {
    console.error(error)
    return new NextResponse('Internal Server Error', { status: 500 })
  }
}
