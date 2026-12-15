import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getVerifiedAuthUser, verifySignedAttemptToken } from '@/lib/auth'
import { evaluateQuizAccess, buildAnswerKeyMap } from '@/lib/quiz-access'

export const dynamic = 'force-dynamic'

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, private',
  Pragma: 'no-cache',
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { quizId, action, attemptToken } = body || {}

    if (!quizId || typeof quizId !== 'string') {
      return NextResponse.json({ error: 'Thiếu mã bài thi' }, { status: 400, headers: NO_STORE_HEADERS })
    }

    const user = await getVerifiedAuthUser()
    const quiz = await prisma.quickQuiz.findUnique({ where: { id: quizId } })
    if (!quiz) {
      return NextResponse.json({ error: 'Không tìm thấy bài thi' }, { status: 404, headers: NO_STORE_HEADERS })
    }

    // Enforce full server-side access control
    const access = await evaluateQuizAccess(user, quiz)
    if (!access.allowed) {
      return NextResponse.json(
        {
          accessDenied: true,
          requireLogin: Boolean(access.requireLogin),
          error: access.reason || 'Bạn không có quyền truy cập bài thi này.',
        },
        { status: 403, headers: NO_STORE_HEADERS }
      )
    }

    // Verify attemptToken when provided (or required for restricted quizzes)
    if (attemptToken) {
      const tokenData = verifySignedAttemptToken<{ quizId: string; userId?: string | null }>(attemptToken)
      if (!tokenData || tokenData.quizId !== quizId) {
        return NextResponse.json(
          { error: 'Phiên làm bài không hợp lệ hoặc đã hết hạn. Vui lòng tải lại trang.' },
          { status: 403, headers: NO_STORE_HEADERS }
        )
      }
      if (tokenData.userId && user && tokenData.userId !== user.id) {
        return NextResponse.json(
          { error: 'Phiên làm bài không khớp với tài khoản hiện tại.' },
          { status: 403, headers: NO_STORE_HEADERS }
        )
      }
    } else if (access.isRestricted && !access.isOwnerOrAdmin) {
      return NextResponse.json(
        { error: 'Thiếu mã xác thực phiên làm bài.' },
        { status: 403, headers: NO_STORE_HEADERS }
      )
    }

    const answerMap = buildAnswerKeyMap(access.parsed)

    // ─── ACTION 1: SINGLE QUESTION CHECK (PRACTICE MODE ONLY) ────────────────
    if (action === 'check') {
      const mode = String(access.config?.mode || 'exam').toLowerCase()
      if (mode !== 'practice' && !access.isOwnerOrAdmin) {
        return NextResponse.json(
          { error: 'Chế độ thi nghiêm túc không cho phép kiểm tra đáp án trước khi nộp bài.' },
          { status: 403, headers: NO_STORE_HEADERS }
        )
      }

      const { qId, _sk, selectedOption } = body
      const lookupKey = String(_sk || qId || '')
      const groundTruth = answerMap.get(lookupKey) || answerMap.get(String(qId || ''))
      if (!groundTruth) {
        return NextResponse.json({ error: 'Không tìm thấy câu hỏi' }, { status: 404, headers: NO_STORE_HEADERS })
      }

      const selected = String(selectedOption || '').trim().toUpperCase()
      const isCorrect = Boolean(selected && groundTruth.correct && selected === groundTruth.correct)

      return NextResponse.json(
        {
          success: true,
          isCorrect,
          correctOption: groundTruth.correct,
          explanation: groundTruth.explanation,
        },
        { headers: NO_STORE_HEADERS }
      )
    }

    // ─── ACTION 2: FULL EXAM / PRACTICE SUBMISSION GRADING ───────────────────
    if (action === 'submit') {
      const items: Array<{
        qId: string
        _sk?: string
        selected?: string | null
        firstAttempt?: string | null
      }> = Array.isArray(body.items) ? body.items : []

      if (items.length === 0) {
        return NextResponse.json({ error: 'Không có dữ liệu câu trả lời để chấm điểm.' }, { status: 400, headers: NO_STORE_HEADERS })
      }

      const mode = String(access.config?.mode || 'exam').toLowerCase()
      let correctCount = 0
      const gradedMap: Record<
        string,
        { isCorrect: boolean; correctOption: string; explanation: string }
      > = {}

      for (const item of items) {
        const qIdStr = String(item.qId || '')
        const lookupKey = String(item._sk || qIdStr)
        const groundTruth = answerMap.get(lookupKey) || answerMap.get(qIdStr)
        const correctOpt = groundTruth?.correct || ''
        const explanation = groundTruth?.explanation || ''

        const chosenRaw =
          mode === 'exam'
            ? item.selected
            : item.firstAttempt !== undefined && item.firstAttempt !== null
              ? item.firstAttempt
              : item.selected

        const chosen = String(chosenRaw || '').trim().toUpperCase()
        const isCorrect = Boolean(chosen && correctOpt && chosen === correctOpt)
        if (isCorrect) correctCount++

        gradedMap[qIdStr] = {
          isCorrect,
          correctOption: correctOpt,
          explanation,
        }
      }

      const totalCount = Math.max(1, items.length)
      const score = parseFloat(((correctCount / totalCount) * 10).toFixed(1))

      return NextResponse.json(
        {
          success: true,
          score,
          correctCount,
          totalCount,
          gradedMap,
        },
        { headers: NO_STORE_HEADERS }
      )
    }

    return NextResponse.json({ error: 'Action không hợp lệ' }, { status: 400, headers: NO_STORE_HEADERS })
  } catch (error: any) {
    console.error('[quick-quiz/grade] error:', error)
    return NextResponse.json(
      { error: error?.message || 'Lỗi chấm bài trên máy chủ' },
      { status: 500, headers: NO_STORE_HEADERS }
    )
  }
}
