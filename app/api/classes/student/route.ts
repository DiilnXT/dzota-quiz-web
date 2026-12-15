import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getVerifiedAuthUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

/**
 * Helper to remove a student's email from a QuickQuiz's `config.allowedGmails`
 * ONLY IF that email is no longer authorized by any other ClassroomStudent record for that quiz.
 */
async function revokeEmailFromQuizIfNotElsewhere(quizId: string, email: string) {
  const normEmail = email.trim().toLowerCase()
  try {
    // Check if another classroom enrollment still grants this quiz to this email
    const otherEnrollments = await prisma.classroomStudent.findMany({
      where: { email: { equals: normEmail, mode: 'insensitive' } },
      select: { allowedQuizIds: true },
    })

    const stillAuthorizedElsewhere = otherEnrollments.some((enr) => {
      try {
        const ids = enr.allowedQuizIds ? JSON.parse(enr.allowedQuizIds) : []
        return Array.isArray(ids) && ids.includes(quizId)
      } catch {
        return false
      }
    })
    if (stillAuthorizedElsewhere) return

    const quiz = await prisma.quickQuiz.findUnique({ where: { id: quizId } })
    if (!quiz) return

    const parsed = JSON.parse(quiz.data)
    if (!parsed.config || !Array.isArray(parsed.config.allowedGmails)) return

    const nextList = parsed.config.allowedGmails
      .map((g: string) => String(g).trim().toLowerCase())
      .filter((g: string) => g && g !== normEmail)

    if (nextList.length !== parsed.config.allowedGmails.length) {
      parsed.config.allowedGmails = nextList
      await prisma.quickQuiz.update({
        where: { id: quizId },
        data: { data: JSON.stringify(parsed) },
      })
    }
  } catch (err) {
    console.error('[classes/student] Failed to revoke email from quiz:', quizId, err)
  }
}

// POST: Thêm 1 học sinh vào lớp học
export async function POST(request: Request) {
  const auth = await getVerifiedAuthUser()
  if (!auth) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })
  if (auth.isStudent) {
    return NextResponse.json({ error: 'Chỉ Giáo viên hoặc Admin mới có quyền thêm học sinh' }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { classId, email, name } = body

    if (!classId || !email) {
      return NextResponse.json({ error: 'Thiếu ID lớp học hoặc Email học sinh' }, { status: 400 })
    }

    const classroom = await prisma.classroom.findUnique({ where: { id: classId } })
    if (!classroom) return NextResponse.json({ error: 'Không tìm thấy lớp học' }, { status: 404 })
    if (!auth.isAdmin && classroom.teacherId !== auth.id) {
      return NextResponse.json({ error: 'Bạn không có quyền thêm học sinh vào lớp này' }, { status: 403 })
    }

    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail.includes('@')) {
      return NextResponse.json({ error: 'Địa chỉ Email không hợp lệ' }, { status: 400 })
    }

    const existing = await prisma.classroomStudent.findFirst({
      where: { classId, email: cleanEmail },
    })

    if (existing) {
      return NextResponse.json({ error: 'Email này đã có trong lớp học rồi!' }, { status: 400 })
    }

    const student = await prisma.classroomStudent.create({
      data: {
        classId,
        email: cleanEmail,
        name: name?.trim() || cleanEmail.split('@')[0],
        allowedSubjects: JSON.stringify([]),
        allowedQuizIds: JSON.stringify([]),
      },
    })

    return NextResponse.json({ success: true, student })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// PUT: Cập nhật phân quyền môn học / đề thi cho từng học sinh (THÊM VÀ THU HỒI NGAY LẬP TỨC)
export async function PUT(request: Request) {
  const auth = await getVerifiedAuthUser()
  if (!auth) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })
  if (auth.isStudent) {
    return NextResponse.json({ error: 'Chỉ Giáo viên hoặc Admin mới có quyền phân quyền' }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { studentId, name, allowedSubjects, allowedQuizIds } = body

    if (!studentId) return NextResponse.json({ error: 'Thiếu ID học sinh' }, { status: 400 })

    const student = await prisma.classroomStudent.findUnique({
      where: { id: studentId },
      include: { class: true },
    })

    if (!student) return NextResponse.json({ error: 'Không tìm thấy học sinh' }, { status: 404 })
    if (!auth.isAdmin && student.class.teacherId !== auth.id) {
      return NextResponse.json({ error: 'Bạn không có quyền sửa thông tin học sinh này' }, { status: 403 })
    }

    let previousQuizIds: string[] = []
    try {
      if (student.allowedQuizIds) previousQuizIds = JSON.parse(student.allowedQuizIds)
    } catch {}

    const nextQuizIds: string[] = Array.isArray(allowedQuizIds)
      ? Array.from(new Set(allowedQuizIds.map((x: unknown) => String(x).trim()).filter(Boolean)))
      : previousQuizIds

    const updateData: any = {}
    if (name !== undefined) updateData.name = name.trim()
    if (allowedSubjects !== undefined) updateData.allowedSubjects = JSON.stringify(allowedSubjects)
    if (allowedQuizIds !== undefined) updateData.allowedQuizIds = JSON.stringify(nextQuizIds)

    const updated = await prisma.classroomStudent.update({
      where: { id: studentId },
      data: updateData,
    })

    const studentEmail = student.email.toLowerCase()

    // 1. Add email to newly granted quizzes' allowedGmails
    if (Array.isArray(allowedQuizIds)) {
      for (const qId of nextQuizIds) {
        try {
          const quiz = await prisma.quickQuiz.findUnique({ where: { id: qId } })
          if (quiz) {
            const parsed = JSON.parse(quiz.data)
            if (!parsed.config) parsed.config = {}
            const currentAllowed: string[] = Array.isArray(parsed.config.allowedGmails)
              ? parsed.config.allowedGmails.map((g: string) => String(g).trim().toLowerCase())
              : []
            if (!currentAllowed.includes(studentEmail)) {
              currentAllowed.push(studentEmail)
              parsed.config.allowedGmails = currentAllowed
              parsed.config.accessType = 'restricted'
              await prisma.quickQuiz.update({
                where: { id: qId },
                data: { data: JSON.stringify(parsed) },
              })
            }
          }
        } catch (err) {
          console.error('Lỗi đồng bộ quyền quiz:', qId, err)
        }
      }

      // 2. IMMEDIATELY REVOKE email from any previously granted quiz that was unchecked!
      const removedQuizIds = previousQuizIds.filter((oldId) => !nextQuizIds.includes(oldId))
      for (const removedId of removedQuizIds) {
        await revokeEmailFromQuizIfNotElsewhere(removedId, studentEmail)
      }
    }

    return NextResponse.json({ success: true, student: updated })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// DELETE: Xóa 1 học sinh khỏi lớp học VÀ thu hồi quyền truy cập đề thi ngay lập tức
export async function DELETE(request: Request) {
  const auth = await getVerifiedAuthUser()
  if (!auth) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })
  if (auth.isStudent) {
    return NextResponse.json({ error: 'Chỉ Giáo viên hoặc Admin mới có quyền xóa học sinh' }, { status: 403 })
  }

  try {
    const { studentId } = await request.json()
    if (!studentId) return NextResponse.json({ error: 'Thiếu ID học sinh' }, { status: 400 })

    const student = await prisma.classroomStudent.findUnique({
      where: { id: studentId },
      include: { class: true },
    })

    if (!student) return NextResponse.json({ error: 'Không tìm thấy học sinh' }, { status: 404 })
    if (!auth.isAdmin && student.class.teacherId !== auth.id) {
      return NextResponse.json({ error: 'Bạn không có quyền xóa học sinh này' }, { status: 403 })
    }

    let previousQuizIds: string[] = []
    try {
      if (student.allowedQuizIds) previousQuizIds = JSON.parse(student.allowedQuizIds)
    } catch {}

    const studentEmail = student.email.toLowerCase()

    await prisma.classroomStudent.delete({ where: { id: studentId } })

    // Immediately revoke access from all quizzes granted to this student in this class
    for (const qId of previousQuizIds) {
      await revokeEmailFromQuizIfNotElsewhere(qId, studentEmail)
    }

    return NextResponse.json({ success: true, message: 'Đã xóa học sinh khỏi lớp và thu hồi quyền truy cập' })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
