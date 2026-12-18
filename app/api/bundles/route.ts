import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getVerifiedAuthUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
  Pragma: 'no-cache',
}

interface BundlePayload {
  type: 'study_bundle'
  title: string
  description?: string
  subject?: string
  quizIds: string[]
  createdAt?: string
  updatedAt?: string
}

function parseQuizSummary(q: { id: string; title: string; data: string; createdAt: Date }) {
  let parsed: any = {}
  try {
    parsed = JSON.parse(q.data)
  } catch {}
  const cfg = parsed?.config || {}
  const questions = Array.isArray(parsed?.questions) ? parsed.questions : []
  const questionCount =
    cfg.randomPickCount && Number(cfg.randomPickCount) > 0
      ? Number(cfg.randomPickCount)
      : questions.length

  return {
    id: q.id,
    title: q.title || cfg.title || 'Bài thi trắc nghiệm',
    category: cfg.category || cfg.subject || 'Chung',
    questionCount,
    timeLimit: Number(cfg.timeLimit) || 15,
    mode: cfg.mode === 'practice' ? 'practice' : 'exam',
    isActive: cfg.isActive !== false,
    hasPassword: Boolean(cfg.password && String(cfg.password).trim().length > 0),
    url: `/?id=${encodeURIComponent(q.id)}`,
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    // ─── PUBLIC: FETCH SINGLE BUNDLE BY ID ───────────────────────────────────
    if (id) {
      const bundleRow = await prisma.quickQuiz.findUnique({
        where: { id },
        include: {
          author: { select: { name: true, username: true } },
        },
      })

      if (!bundleRow || !bundleRow.id.startsWith('bundle_')) {
        return NextResponse.json(
          { error: 'Không tìm thấy bộ đề gộp này hoặc link đã bị xóa.' },
          { status: 404, headers: NO_STORE_HEADERS }
        )
      }

      let payload: BundlePayload = {
        type: 'study_bundle',
        title: bundleRow.title,
        quizIds: [],
      }
      try {
        payload = JSON.parse(bundleRow.data)
      } catch {}

      const rawIds = Array.isArray(payload.quizIds)
        ? payload.quizIds.map((x) => String(x)).filter(Boolean)
        : []

      const quizRows = rawIds.length
        ? await prisma.quickQuiz.findMany({
            where: { id: { in: rawIds } },
            select: { id: true, title: true, data: true, createdAt: true },
          })
        : []

      const quizMap = new Map(quizRows.map((q) => [q.id, parseQuizSummary(q)]))
      const quizzes = rawIds
        .map((qid) => quizMap.get(qid))
        .filter((item): item is NonNullable<typeof item> => Boolean(item))

      const totalQuestions = quizzes.reduce((sum, item) => sum + (item.questionCount || 0), 0)

      return NextResponse.json(
        {
          id: bundleRow.id,
          title: payload.title || bundleRow.title || 'Bộ đề ôn tập',
          description: payload.description || '',
          subject: payload.subject || '',
          authorName: bundleRow.author?.name || bundleRow.author?.username || 'Dzota',
          createdAt: bundleRow.createdAt,
          quizCount: quizzes.length,
          totalQuestions,
          quizzes,
        },
        { headers: NO_STORE_HEADERS }
      )
    }

    // ─── AUTHENTICATED: LIST TEACHER / ADMIN BUNDLES ─────────────────────────
    const user = await getVerifiedAuthUser()
    if (!user || user.isStudent) {
      return NextResponse.json(
        { error: 'Bạn cần đăng nhập tài khoản Giáo viên hoặc Admin.' },
        { status: 401, headers: NO_STORE_HEADERS }
      )
    }

    const whereClause: any = { id: { startsWith: 'bundle_' } }
    if (!user.isAdmin) {
      whereClause.authorId = user.id
    }

    const rows = await prisma.quickQuiz.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      include: {
        author: { select: { name: true, username: true } },
      },
    })

    const bundles = rows.map((row) => {
      let payload: BundlePayload = { type: 'study_bundle', title: row.title, quizIds: [] }
      try {
        payload = JSON.parse(row.data)
      } catch {}
      const quizIds = Array.isArray(payload.quizIds) ? payload.quizIds : []
      return {
        id: row.id,
        title: payload.title || row.title,
        description: payload.description || '',
        subject: payload.subject || '',
        quizIds,
        quizCount: quizIds.length,
        authorId: row.authorId,
        authorName: row.author?.name || row.author?.username || 'Giáo viên',
        createdAt: row.createdAt,
        url: `/bo-de/${row.id}`,
      }
    })

    return NextResponse.json({ bundles }, { headers: NO_STORE_HEADERS })
  } catch (error: any) {
    console.error('[bundles GET] error:', error)
    return NextResponse.json(
      { error: error?.message || 'Lỗi tải bộ đề gộp' },
      { status: 500, headers: NO_STORE_HEADERS }
    )
  }
}

export async function POST(request: Request) {
  try {
    const user = await getVerifiedAuthUser()
    if (!user || user.isStudent) {
      return NextResponse.json(
        { error: 'Bạn cần đăng nhập tài khoản Giáo viên hoặc Admin để tạo link gộp.' },
        { status: 403, headers: NO_STORE_HEADERS }
      )
    }

    const body = await request.json().catch(() => ({}))
    const rawTitle = String(body?.title || '').trim()
    const description = String(body?.description || '').trim()
    const subject = String(body?.subject || '').trim()
    const quizIds: string[] = Array.isArray(body?.quizIds)
      ? Array.from(new Set(body.quizIds.map((x: any) => String(x).trim()).filter(Boolean)))
      : []

    if (!rawTitle) {
      return NextResponse.json(
        { error: 'Vui lòng nhập tên bộ đề gộp.' },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }
    if (quizIds.length === 0) {
      return NextResponse.json(
        { error: 'Vui lòng chọn ít nhất 1 đề thi để gộp link.' },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }

    const requestedId =
      body?.id && String(body.id).startsWith('bundle_') ? String(body.id).trim() : null
    const nowIso = new Date().toISOString()

    if (requestedId) {
      const existing = await prisma.quickQuiz.findUnique({ where: { id: requestedId } })
      if (existing) {
        if (!user.isAdmin && existing.authorId !== user.id) {
          return NextResponse.json(
            { error: 'Bạn không có quyền chỉnh sửa link gộp của người khác.' },
            { status: 403, headers: NO_STORE_HEADERS }
          )
        }
        const payload: BundlePayload = {
          type: 'study_bundle',
          title: rawTitle,
          description,
          subject,
          quizIds,
          updatedAt: nowIso,
        }
        await prisma.quickQuiz.update({
          where: { id: requestedId },
          data: {
            title: rawTitle,
            data: JSON.stringify(payload),
          },
        })
        return NextResponse.json(
          {
            success: true,
            id: requestedId,
            url: `/bo-de/${requestedId}`,
            bundle: {
              id: requestedId,
              title: rawTitle,
              description,
              subject,
              quizIds,
              quizCount: quizIds.length,
              url: `/bo-de/${requestedId}`,
              createdAt: existing.createdAt,
            },
          },
          { headers: NO_STORE_HEADERS }
        )
      }
    }

    const shortToken =
      Date.now().toString(36) + Math.random().toString(36).substring(2, 6)
    const bundleId = `bundle_${shortToken}`
    const payload: BundlePayload = {
      type: 'study_bundle',
      title: rawTitle,
      description,
      subject,
      quizIds,
      createdAt: nowIso,
      updatedAt: nowIso,
    }

    const created = await prisma.quickQuiz.create({
      data: {
        id: bundleId,
        title: rawTitle,
        data: JSON.stringify(payload),
        authorId: user.id,
      },
    })

    return NextResponse.json(
      {
        success: true,
        id: created.id,
        url: `/bo-de/${created.id}`,
        bundle: {
          id: created.id,
          title: rawTitle,
          description,
          subject,
          quizIds,
          quizCount: quizIds.length,
          url: `/bo-de/${created.id}`,
          createdAt: created.createdAt,
        },
      },
      { headers: NO_STORE_HEADERS }
    )
  } catch (error: any) {
    console.error('[bundles POST] error:', error)
    return NextResponse.json(
      { error: error?.message || 'Lỗi tạo link gộp' },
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
    const id = searchParams.get('id')
    if (!id || !id.startsWith('bundle_')) {
      return NextResponse.json(
        { error: 'Invalid bundle id' },
        { status: 400, headers: NO_STORE_HEADERS }
      )
    }

    const existing = await prisma.quickQuiz.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { error: 'Không tìm thấy link gộp' },
        { status: 404, headers: NO_STORE_HEADERS }
      )
    }

    if (!user.isAdmin && existing.authorId !== user.id) {
      return NextResponse.json(
        { error: 'Bạn không có quyền xóa link gộp của người khác.' },
        { status: 403, headers: NO_STORE_HEADERS }
      )
    }

    await prisma.quickQuiz.delete({ where: { id } })
    return NextResponse.json({ success: true }, { headers: NO_STORE_HEADERS })
  } catch (error: any) {
    console.error('[bundles DELETE] error:', error)
    return NextResponse.json(
      { error: error?.message || 'Lỗi xóa link gộp' },
      { status: 500, headers: NO_STORE_HEADERS }
    )
  }
}
