import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getVerifiedAuthUser } from '@/lib/auth'
import { normalizeEmailList } from '@/lib/quiz-access'

export const dynamic = 'force-dynamic'

export async function PUT(request: Request) {
  const auth = await getVerifiedAuthUser()
  if (!auth) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })
  if (auth.isStudent) {
    return NextResponse.json({ error: 'Bạn không có quyền thay đổi phân quyền đề thi' }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { quizId, accessType, allowedGmails, classIds } = body

    if (!quizId) {
      return NextResponse.json({ error: 'Thiếu ID bài thi' }, { status: 400 })
    }

    const quiz = await prisma.quickQuiz.findUnique({ where: { id: quizId } })
    if (!quiz) {
      return NextResponse.json({ error: 'Không tìm thấy bài thi' }, { status: 404 })
    }

    if (!auth.isAdmin && quiz.authorId !== auth.id) {
      return NextResponse.json({ error: 'Bạn không có quyền sửa bài thi này' }, { status: 403 })
    }

    let finalGmails = new Set<string>(normalizeEmailList(allowedGmails))
    const cleanClassIds: string[] = Array.isArray(classIds)
      ? classIds.map((c: unknown) => String(c).trim()).filter(Boolean)
      : []

    // Also include emails from selected classes
    if (cleanClassIds.length > 0) {
      const classStudents = await prisma.classroomStudent.findMany({
        where: { classId: { in: cleanClassIds } },
        select: { email: true },
      })
      classStudents.forEach((s) => finalGmails.add(s.email.trim().toLowerCase()))
    }

    let parsed: any = {}
    try {
      parsed = JSON.parse(quiz.data)
    } catch {}
    if (!parsed.config) parsed.config = {}

    const resolvedAccessType = accessType === 'restricted' ? 'restricted' : 'public'
    parsed.config.accessType = resolvedAccessType
    parsed.config.allowedGmails = resolvedAccessType === 'restricted' ? Array.from(finalGmails) : []
    parsed.config.allowedClassIds = resolvedAccessType === 'restricted' ? cleanClassIds : []

    await prisma.quickQuiz.update({
      where: { id: quizId },
      data: { data: JSON.stringify(parsed) },
    })

    return NextResponse.json({
      success: true,
      accessType: parsed.config.accessType,
      allowedGmails: parsed.config.allowedGmails,
      allowedClassIds: parsed.config.allowedClassIds,
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
