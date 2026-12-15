import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getVerifiedAuthUser } from '@/lib/auth'

async function cleanOldHistory() {
  try {
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
    await prisma.quizHistory.deleteMany({
      where: { createdAt: { lt: threeDaysAgo } },
    })
  } catch (e) {
    console.error('Error cleaning old quiz history (>3 days):', e)
  }
}

export async function GET() {
  try {
    const user = await getVerifiedAuthUser()
    if (!user?.id) {
      return NextResponse.json({ history: [] })
    }

    await cleanOldHistory()

    const history = await prisma.quizHistory.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ history })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { quizId, quizTitle, score, correctCount, totalCount, timeSpent, details } = body

    const user = await getVerifiedAuthUser()
    if (!user?.id) {
      return NextResponse.json({ success: false, guest: true, message: 'Khách chưa đăng nhập' })
    }

    if (!quizId) {
      return NextResponse.json({ error: 'Thiếu mã đề thi (quizId)' }, { status: 400 })
    }

    await cleanOldHistory()

    const record = await prisma.quizHistory.create({
      data: {
        userId: user.id,
        quizId: String(quizId),
        quizTitle: quizTitle ? String(quizTitle) : 'Bài thi',
        score: typeof score === 'number' ? score : Number(score) || 0,
        correctCount: Number(correctCount) || 0,
        totalCount: Number(totalCount) || 0,
        timeSpent: Number(timeSpent) || 0,
        details: details ? (typeof details === 'string' ? details : JSON.stringify(details)) : null,
      },
    })

    return NextResponse.json({ success: true, historyId: record.id })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
