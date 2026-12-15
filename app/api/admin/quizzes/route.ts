import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getVerifiedAuthUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET() {
  const user = await getVerifiedAuthUser()
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const defaultAdmin = await prisma.user.findFirst({
      where: {
        OR: [{ username: { equals: 'DuylniEdu', mode: 'insensitive' } }, { role: 'ADMIN' }],
      },
    })

    if (defaultAdmin) {
      await prisma.quickQuiz.updateMany({
        where: { authorId: null },
        data: { authorId: defaultAdmin.id },
      })
    }
  } catch (e) {
    console.error('Error backfilling authorId:', e)
  }

  const quizzes = await prisma.quickQuiz.findMany({
    orderBy: { createdAt: 'desc' },
    include: { author: { select: { username: true } } },
  })

  return NextResponse.json(
    quizzes.map((q: any) => {
      let parsed: any = {}
      try {
        parsed = JSON.parse(q.data)
      } catch {}
      return {
        id: q.id,
        title: q.title,
        author: q.author ? { username: q.author.username } : { username: 'DuylniEdu' },
        createdAt: q.createdAt,
        data: parsed,
      }
    })
  )
}

export async function PUT(request: Request) {
  const user = await getVerifiedAuthUser()
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    const { id, isActive, password } = await request.json()
    const quiz = await prisma.quickQuiz.findUnique({ where: { id } })
    if (!quiz) return NextResponse.json({ error: 'Không tìm thấy đề thi' }, { status: 404 })

    let parsed: any = {}
    try {
      parsed = JSON.parse(quiz.data)
    } catch {}
    if (!parsed.config) parsed.config = {}
    if (isActive !== undefined) {
      parsed.config.isActive = Boolean(isActive)
    }
    if (password !== undefined) {
      parsed.config.password = String(password).trim()
    }

    await prisma.quickQuiz.update({
      where: { id },
      data: { data: JSON.stringify(parsed) },
    })

    return NextResponse.json({
      success: true,
      isActive: parsed.config.isActive,
      password: parsed.config.password,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}

export async function DELETE(request: Request) {
  const user = await getVerifiedAuthUser()
  if (!user || !user.isAdmin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  try {
    const { id } = await request.json()
    await prisma.quickQuiz.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }
}
