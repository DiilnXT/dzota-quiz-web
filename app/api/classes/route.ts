import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getVerifiedAuthUser } from '@/lib/auth'
import { normalizeEmailList } from '@/lib/quiz-access'

export const dynamic = 'force-dynamic'

export async function GET() {
  const auth = await getVerifiedAuthUser()
  if (!auth) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })
  if (auth.isStudent) {
    return NextResponse.json({ error: 'Chỉ Giáo viên hoặc Admin mới có quyền quản lý lớp học' }, { status: 403 })
  }

  try {
    const whereClause: any = {}
    if (!auth.isAdmin) {
      whereClause.teacherId = auth.id
    }

    const classes = await prisma.classroom.findMany({
      where: whereClause,
      include: {
        students: {
          orderBy: { createdAt: 'desc' },
        },
        teacher: {
          select: { id: true, name: true, username: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ classes })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const auth = await getVerifiedAuthUser()
  if (!auth) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })
  if (auth.isStudent) {
    return NextResponse.json({ error: 'Chỉ Giáo viên hoặc Admin mới có quyền tạo lớp học' }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { name, description, studentEmails } = body

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Vui lòng nhập tên Lớp học' }, { status: 400 })
    }

    const cleanEmails = normalizeEmailList(studentEmails)

    const classroom = await prisma.classroom.create({
      data: {
        name: name.trim(),
        description: description ? description.trim() : null,
        teacherId: auth.id,
        students: {
          create: cleanEmails.map((email) => ({
            email,
            name: email.split('@')[0],
          })),
        },
      },
      include: {
        students: true,
      },
    })

    return NextResponse.json({ success: true, classroom })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  const auth = await getVerifiedAuthUser()
  if (!auth) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })
  if (auth.isStudent) {
    return NextResponse.json({ error: 'Bạn không có quyền chỉnh sửa lớp học' }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { id, name, description, studentEmails } = body

    if (!id) return NextResponse.json({ error: 'Thiếu ID lớp học' }, { status: 400 })

    const existing = await prisma.classroom.findUnique({
      where: { id },
      include: { students: true },
    })

    if (!existing) return NextResponse.json({ error: 'Không tìm thấy lớp học' }, { status: 404 })
    if (!auth.isAdmin && existing.teacherId !== auth.id) {
      return NextResponse.json({ error: 'Bạn không có quyền chỉnh sửa lớp học này' }, { status: 403 })
    }

    let studentsUpdate: any = undefined
    if (studentEmails !== undefined) {
      const cleanEmails = normalizeEmailList(studentEmails)
      const oldMap = new Map(existing.students.map((s) => [s.email.toLowerCase(), s]))

      await prisma.classroomStudent.deleteMany({ where: { classId: id } })
      studentsUpdate = {
        create: cleanEmails.map((email) => {
          const prev = oldMap.get(email)
          return {
            email,
            name: prev?.name || email.split('@')[0],
            allowedSubjects: prev?.allowedSubjects || null,
            allowedQuizIds: prev?.allowedQuizIds || null,
          }
        }),
      }
    }

    const updated = await prisma.classroom.update({
      where: { id },
      data: {
        ...(name ? { name: name.trim() } : {}),
        description: description !== undefined ? description?.trim() || null : existing.description,
        ...(studentsUpdate ? { students: studentsUpdate } : {}),
      },
      include: { students: true },
    })

    return NextResponse.json({ success: true, classroom: updated })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: Request) {
  const auth = await getVerifiedAuthUser()
  if (!auth) return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })
  if (auth.isStudent) {
    return NextResponse.json({ error: 'Bạn không có quyền xóa lớp học' }, { status: 403 })
  }

  try {
    const { id } = await request.json()
    if (!id) return NextResponse.json({ error: 'Thiếu ID lớp học' }, { status: 400 })

    const existing = await prisma.classroom.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Không tìm thấy lớp học' }, { status: 404 })
    if (!auth.isAdmin && existing.teacherId !== auth.id) {
      return NextResponse.json({ error: 'Bạn không có quyền xóa lớp học này' }, { status: 403 })
    }

    await prisma.classroom.delete({ where: { id } })
    return NextResponse.json({ success: true, message: 'Đã xóa lớp học thành công' })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
