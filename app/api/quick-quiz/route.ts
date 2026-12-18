import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import {
  getVerifiedAuthUser,
  createSignedAttemptToken,
  obfuscatePayload,
} from '@/lib/auth'
import {
  evaluateQuizAccess,
  buildSanitizedStudentQuiz,
  normalizeEmailList,
} from '@/lib/quiz-access'

export const dynamic = 'force-dynamic'

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
  Pragma: 'no-cache',
}

export async function POST(request: Request) {
  try {
    const user = await getVerifiedAuthUser()
    if (!user) {
      return NextResponse.json(
        { error: 'Bạn cần đăng nhập tài khoản Giáo viên hoặc Admin để lưu đề thi.' },
        { status: 401, headers: NO_STORE_HEADERS }
      )
    }
    if (user.isStudent) {
      return NextResponse.json(
        { error: 'Tài khoản Học sinh không có quyền tạo hoặc chỉnh sửa đề thi.' },
        { status: 403, headers: NO_STORE_HEADERS }
      )
    }

    const body = await request.json()
    const { id, title, data } = body || {}
    const resolvedPayload =
      data !== undefined && data !== null
        ? data
        : body && (Array.isArray(body.questions) || body.config)
          ? body
          : null

    if (!id || !resolvedPayload) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }

    const existing = await prisma.quickQuiz.findUnique({ where: { id } })
    const stringData =
      typeof resolvedPayload === 'string'
        ? resolvedPayload
        : JSON.stringify(resolvedPayload)
    const resolvedTitle =
      title ||
      (typeof resolvedPayload === 'object' ? resolvedPayload?.config?.title : undefined) ||
      existing?.title ||
      'Bài Thi Trắc Nghiệm'

    if (existing) {
      if (!user.isAdmin && existing.authorId !== user.id) {
        return NextResponse.json(
          { error: 'Bạn không có quyền chỉnh sửa đề thi của người khác.' },
          { status: 403, headers: NO_STORE_HEADERS }
        )
      }

      await prisma.quickQuiz.update({
        where: { id },
        data: {
          title: resolvedTitle,
          data: stringData,
        },
      })

      return NextResponse.json({ success: true, id }, { headers: NO_STORE_HEADERS })
    }

    // Creating a new quiz: check teacher quota
    if (!user.isAdmin) {
      const currentCount = await prisma.quickQuiz.count({
        where: { authorId: user.id },
      })
      if (user.maxTests > 0 && currentCount >= user.maxTests) {
        return NextResponse.json(
          {
            error: `Bạn đã đạt giới hạn tạo tối đa ${user.maxTests} đề thi. Vui lòng liên hệ Admin để nâng cấp.`,
          },
          { status: 403, headers: NO_STORE_HEADERS }
        )
      }
    }

    await prisma.quickQuiz.create({
      data: {
        id,
        title: resolvedTitle,
        data: stringData,
        authorId: user.id,
      },
    })

    return NextResponse.json({ success: true, id }, { headers: NO_STORE_HEADERS })
  } catch (error: any) {
    console.error('[quick-quiz POST] error:', error)
    return NextResponse.json(
      { error: error?.message || 'Failed to save quiz' },
      { status: 500, headers: NO_STORE_HEADERS }
    )
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const filter = searchParams.get('filter')
    const mode = searchParams.get('mode')

    if (!id) {
      return NextResponse.json(
        { error: 'Missing id' },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }

    const user = await getVerifiedAuthUser()

    // ─── LIST ALL QUIZZES (ADMIN & TEACHERS ONLY — NEVER GUESTS/STUDENTS) ───
    if (id === 'all') {
      if (!user || user.isStudent) {
        return NextResponse.json(
          { error: 'Bạn không có quyền xem danh sách toàn bộ đề thi.' },
          { status: 403, headers: NO_STORE_HEADERS }
        )
      }

      const whereClause: any = {}
      if (!user.isAdmin || filter === 'mine') {
        whereClause.authorId = user.id
      }

      const quizzes = await prisma.quickQuiz.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        include: {
          author: { select: { id: true, username: true, name: true } },
        },
      })

      const formatted = quizzes
        .filter((q) => !String(q.id).startsWith('dynex_') && !String(q.id).startsWith('bundle_'))
        .map((q) => {
          let parsed: any = {}
          try {
            parsed = JSON.parse(q.data)
          } catch {}
          return {
            ...parsed,
            id: q.id,
            title: q.title || parsed?.title || parsed?.config?.title || 'Bài Thi Trắc Nghiệm',
            config: parsed?.config || {},
            questions: Array.isArray(parsed?.questions) ? parsed.questions : [],
            authorId: q.authorId,
            authorName: q.author?.name || q.author?.username || 'Giáo viên',
            createdAt: q.createdAt,
          }
        })

      return NextResponse.json(formatted, { headers: NO_STORE_HEADERS })
    }

    // ─── SINGLE QUIZ ACCESS ──────────────────────────────────────────────────
    const quiz = await prisma.quickQuiz.findUnique({ where: { id } })
    if (!quiz) {
      return NextResponse.json(
        { error: 'Quiz not found' },
        { status: 404, headers: NO_STORE_HEADERS }
      )
    }

    const access = await evaluateQuizAccess(user, quiz)
    if (!access.allowed) {
      return NextResponse.json(
        {
          accessDenied: true,
          isBlocked: access.isBlocked,
          requireLogin: Boolean(access.requireLogin),
          reason: access.reason || 'Bạn không có quyền truy cập bài thi này.',
          userEmail: user?.email || null,
        },
        { status: 403, headers: NO_STORE_HEADERS }
      )
    }

    // ─── EDIT MODE: ONLY ADMIN OR QUIZ OWNER ─────────────────────────────────
    if (mode === 'edit') {
      if (!access.isOwnerOrAdmin) {
        return NextResponse.json(
          {
            accessDenied: true,
            reason: 'Chỉ Quản trị viên hoặc tác giả mới có quyền chỉnh sửa bài thi này.',
          },
          { status: 403, headers: NO_STORE_HEADERS }
        )
      }

      return NextResponse.json(
        {
          ...access.parsed,
          id: quiz.id,
          authorId: quiz.authorId,
        },
        { headers: NO_STORE_HEADERS }
      )
    }

    // ─── SERVER-SIDE PASSWORD GATE (FOR NON-OWNER/NON-ADMIN) ─────────────────
    const quizPassword = String(access.config?.password || '').trim()
    if (quizPassword && !access.isOwnerOrAdmin) {
      const providedPassword = String(
        request.headers.get('x-quiz-password') || searchParams.get('pass') || ''
      ).trim()

      if (!providedPassword || providedPassword !== quizPassword) {
        return NextResponse.json(
          {
            requiresPassword: true,
            invalidPassword: Boolean(providedPassword),
            config: {
              title: access.config?.title || quiz.title || 'Bài Thi',
              category: access.config?.category || 'Chung',
              timeLimit: access.config?.timeLimit || 15,
              mode: access.config?.mode || 'exam',
              isActive: access.config?.isActive !== false,
              hasPassword: true,
              isRestricted: access.isRestricted,
            },
          },
          { status: 200, headers: NO_STORE_HEADERS }
        )
      }
    }

    // ─── SECURED ANTI-SCRAPING STUDENT DELIVERY ──────────────────────────────
    // Strip correct answers, explanations, allowedGmails, and password;
    // sample randomPickCount server-side; obfuscate payload with per-request ephemeral key.
    const sanitized = buildSanitizedStudentQuiz(access.parsed, quiz.id, quiz.authorId)
    const attemptToken = createSignedAttemptToken({
      quizId: quiz.id,
      userId: user?.id || null,
      email: user?.email || null,
      isRestricted: access.isRestricted,
    })

    const { nonce, payload } = obfuscatePayload(sanitized, attemptToken)

    return NextResponse.json(
      {
        secured: true,
        attemptToken,
        nonce,
        payload,
        viewerEmail: user?.email || user?.username || null,
        isOwnerOrAdmin: access.isOwnerOrAdmin,
        configPreview: {
          title: sanitized.config.title,
          category: sanitized.config.category,
          timeLimit: sanitized.config.timeLimit,
          mode: sanitized.config.mode,
          isActive: sanitized.config.isActive,
          hasPassword: sanitized.config.hasPassword,
          isRestricted: sanitized.config.isRestricted,
        },
      },
      { headers: NO_STORE_HEADERS }
    )
  } catch (error: any) {
    console.error('[quick-quiz GET] error:', error)
    return NextResponse.json(
      { error: error?.message || 'Failed to fetch quiz' },
      { status: 500, headers: NO_STORE_HEADERS }
    )
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getVerifiedAuthUser()
    if (!user || user.isStudent) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403, headers: NO_STORE_HEADERS }
      )
    }

    const { searchParams } = new URL(request.url)
    let id = searchParams.get('id')
    if (!id) {
      const body = await request.json().catch(() => ({}))
      id = body.id
    }

    if (!id) {
      return NextResponse.json(
        { error: 'Missing id' },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }

    const existing = await prisma.quickQuiz.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { error: 'Không tìm thấy bài thi' },
        { status: 404, headers: NO_STORE_HEADERS }
      )
    }

    if (!user.isAdmin && existing.authorId !== user.id) {
      return NextResponse.json(
        { error: 'Bạn không có quyền xóa bài thi của người khác.' },
        { status: 403, headers: NO_STORE_HEADERS }
      )
    }

    await prisma.quickQuiz.delete({ where: { id } })
    return NextResponse.json({ success: true }, { headers: NO_STORE_HEADERS })
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to delete quiz' },
      { status: 500, headers: NO_STORE_HEADERS }
    )
  }
}

export async function PUT(request: Request) {
  try {
    const user = await getVerifiedAuthUser()
    if (!user || user.isStudent) {
      return NextResponse.json(
        { error: 'Bạn cần đăng nhập tài khoản Giáo viên hoặc Admin để cập nhật trạng thái.' },
        { status: 403, headers: NO_STORE_HEADERS }
      )
    }

    const body = await request.json().catch(() => ({}))
    const { id, isActive } = body || {}
    if (!id || typeof isActive !== 'boolean') {
      return NextResponse.json(
        { error: 'Missing id or isActive' },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }

    const existing = await prisma.quickQuiz.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { error: 'Không tìm thấy bài thi' },
        { status: 404, headers: NO_STORE_HEADERS }
      )
    }

    if (!user.isAdmin && existing.authorId !== user.id) {
      return NextResponse.json(
        { error: 'Bạn không có quyền thay đổi trạng thái bài thi của người khác.' },
        { status: 403, headers: NO_STORE_HEADERS }
      )
    }

    let parsed: any = {}
    try {
      parsed = JSON.parse(existing.data)
    } catch {}
    parsed.config = { ...(parsed.config || {}), isActive }

    await prisma.quickQuiz.update({
      where: { id },
      data: { data: JSON.stringify(parsed) },
    })

    return NextResponse.json({ success: true, id, isActive }, { headers: NO_STORE_HEADERS })
  } catch (error: any) {
    console.error('[quick-quiz PUT] error:', error)
    return NextResponse.json(
      { error: error?.message || 'Failed to update quiz status' },
      { status: 500, headers: NO_STORE_HEADERS }
    )
  }
}
