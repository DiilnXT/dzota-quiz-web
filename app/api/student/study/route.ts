import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getVerifiedAuthUser } from '@/lib/auth'
import { normalizeEmailList } from '@/lib/quiz-access'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const user = await getVerifiedAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Chưa đăng nhập' }, { status: 401 })
    }

    const userId = user.id
    const userEmail = (user.email || '').trim().toLowerCase()

    // 1. Tìm các lớp học mà học sinh này được thêm vào (theo Gmail đã xác thực từ DB)
    const classroomStudents = userEmail
      ? await prisma.classroomStudent.findMany({
          where: { email: { equals: userEmail, mode: 'insensitive' } },
          include: {
            class: {
              include: {
                teacher: {
                  select: { id: true, name: true, username: true, email: true },
                },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        })
      : []

    const rawClasses = classroomStudents.map((cs) => {
      let allowedSubjects: string[] = []
      let allowedQuizIds: string[] = []
      try {
        if (cs.allowedSubjects) allowedSubjects = JSON.parse(cs.allowedSubjects)
      } catch {}
      try {
        if (cs.allowedQuizIds) allowedQuizIds = JSON.parse(cs.allowedQuizIds)
      } catch {}

      return {
        id: cs.class.id,
        name: cs.class.name,
        description: cs.class.description,
        teacherId: cs.class.teacherId,
        teacher: cs.class.teacher,
        allowedSubjects: Array.isArray(allowedSubjects) ? allowedSubjects : [],
        allowedQuizIds: Array.isArray(allowedQuizIds) ? allowedQuizIds : [],
      }
    })

    // 2. Lấy toàn bộ đề thi QuickQuiz (chỉ đọc server-side, KHÔNG trả về data/đáp án!)
    const allQuizzes = await prisma.quickQuiz.findMany({
      select: {
        id: true,
        title: true,
        authorId: true,
        createdAt: true,
        author: {
          select: { id: true, name: true, username: true },
        },
        data: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    // 3. Dọn dẹp lịch sử quá 3 ngày và lấy lịch sử làm bài của học sinh
    try {
      const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
      await prisma.quizHistory.deleteMany({
        where: { createdAt: { lt: threeDaysAgo } },
      })
    } catch {}

    const histories = userId
      ? await prisma.quizHistory.findMany({
          where: { userId },
          orderBy: { createdAt: 'desc' },
        })
      : []

    const historyMap: Record<
      string,
      { attempts: number; highestScore: number; lastScore: number; lastTakenAt: Date }
    > = {}
    histories.forEach((h) => {
      const qId = h.quizId
      if (!historyMap[qId]) {
        historyMap[qId] = {
          attempts: 1,
          highestScore: h.score,
          lastScore: h.score,
          lastTakenAt: h.createdAt,
        }
      } else {
        historyMap[qId].attempts += 1
        if (h.score > historyMap[qId].highestScore) {
          historyMap[qId].highestScore = h.score
        }
      }
    })

    // 4. Phân loại đề thi vào từng Lớp học -> Môn học -> Danh sách bài test
    const classQuizBuckets: Record<string, any[]> = {}
    rawClasses.forEach((c) => {
      classQuizBuckets[c.id] = []
    })

    const assignedQuizzes: any[] = []

    allQuizzes.forEach((quiz) => {
      if (String(quiz.id).startsWith('dynex_')) return
      let parsed: any = {}
      try {
        parsed = JSON.parse(quiz.data)
      } catch {}

      const config = parsed.config || {}
      // Ẩn đề đang bị khóa (isActive === false)
      if (config.isActive === false) return

      const category = String(config.category || config.subject || 'Chung').trim()
      const categoryLower = category.toLowerCase()
      const allowedGmails = normalizeEmailList(config.allowedGmails)
      const allowedClassIds: string[] = Array.isArray(config.allowedClassIds)
        ? config.allowedClassIds.map((x: unknown) => String(x))
        : []

      const isRestricted =
        config.accessType === 'restricted' ||
        allowedGmails.length > 0 ||
        allowedClassIds.length > 0

      const isGmailAllowed = Boolean(userEmail && allowedGmails.includes(userEmail))

      // Tìm tất cả các lớp học cấp quyền cho đề thi này
      const matchedClasses = rawClasses.filter((c) => {
        const byQuizId = c.allowedQuizIds.includes(quiz.id)
        const bySubject = c.allowedSubjects.some(
          (s) => String(s).trim().toLowerCase() === categoryLower
        )
        const byClassId = allowedClassIds.includes(c.id)
        // Nếu học sinh có gmail trong allowedGmails VÀ đề thi do giáo viên của lớp đó tạo
        const byTeacherAndGmail = isGmailAllowed && quiz.authorId === c.teacherId
        return byQuizId || bySubject || byClassId || byTeacherAndGmail
      })

      // CHỈ hiển thị các đề được chỉ định đích danh cho đúng Gmail này (qua Lớp học hoặc phân quyền Gmail riêng).
      // TUYỆT ĐỐI KHÔNG tự động hiện các đề công khai / đề free vào mục "Đề thi được giao".
      if (matchedClasses.length > 0 || isGmailAllowed) {
        const hist = historyMap[quiz.id]
        const primaryClass = matchedClasses[0] || null

        const safeQuizItem = {
          id: quiz.id,
          title: quiz.title || config.title || 'Bài thi trắc nghiệm',
          category,
          timeLimit: config.timeLimit || 15,
          mode: config.mode || 'exam',
          questionsCount: Array.isArray(parsed.questions) ? parsed.questions.length : 0,
          author: quiz.author?.name || quiz.author?.username || 'Giáo viên',
          assignedClass: primaryClass ? primaryClass.name : 'Phân quyền riêng Gmail',
          classIds: matchedClasses.map((c) => c.id),
          isRestricted,
          isSpecialPermission: true,
          link: `/?id=${quiz.id}`,
          hasTaken: Boolean(hist),
          attempts: hist?.attempts || 0,
          highestScore: hist ? hist.highestScore : null,
          lastScore: hist ? hist.lastScore : null,
          lastTakenAt: hist ? hist.lastTakenAt : null,
          createdAt: quiz.createdAt,
        }

        assignedQuizzes.push(safeQuizItem)

        matchedClasses.forEach((c) => {
          classQuizBuckets[c.id].push(safeQuizItem)
        })
      }
    })

    // 5. Xây dựng cấu trúc Lớp học của bạn: Class -> Subjects -> Quizzes
    const enrolledClasses = rawClasses.map((c) => {
      const classQuizzes = classQuizBuckets[c.id] || []
      const subjectMap: Record<string, { name: string; quizzes: any[] }> = {}

      // Khởi tạo trước các môn học được giáo viên gán cho học sinh (kể cả khi chưa có đề)
      c.allowedSubjects.forEach((subName) => {
        const cleanSub = String(subName).trim()
        if (cleanSub && !subjectMap[cleanSub]) {
          subjectMap[cleanSub] = { name: cleanSub, quizzes: [] }
        }
      })

      classQuizzes.forEach((q) => {
        const subName = q.category || 'Chung'
        if (!subjectMap[subName]) {
          subjectMap[subName] = { name: subName, quizzes: [] }
        }
        subjectMap[subName].quizzes.push(q)
      })

      const subjects = Object.values(subjectMap).sort((a, b) =>
        a.name.localeCompare(b.name, 'vi')
      )

      return {
        id: c.id,
        name: c.name,
        description: c.description,
        teacher: c.teacher,
        allowedSubjects: c.allowedSubjects,
        allowedQuizIds: c.allowedQuizIds,
        subjects,
        quizzesCount: classQuizzes.length,
        completedCount: classQuizzes.filter((q) => q.hasTaken).length,
      }
    })

    return NextResponse.json(
      {
        success: true,
        enrolledClasses,
        assignedQuizzes,
        history: histories,
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate, private',
        },
      }
    )
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
