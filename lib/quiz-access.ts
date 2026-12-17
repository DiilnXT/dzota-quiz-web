import prisma from '@/lib/prisma'
import type { VerifiedAuthUser } from '@/lib/auth'

export interface QuizAccessResult {
  allowed: boolean
  isOwnerOrAdmin: boolean
  isRestricted: boolean
  isBlocked: boolean
  requireLogin?: boolean
  reason?: string
  parsed: any
  config: any
}

export function normalizeEmailList(input: unknown): string[] {
  const arr: string[] = Array.isArray(input)
    ? input.map((v) => String(v))
    : typeof input === 'string'
      ? input.split(/[\n,;]+/)
      : []

  return Array.from(
    new Set(
      arr
        .map((e) => e.trim().toLowerCase())
        .filter((e) => e.length > 0 && e.includes('@'))
    )
  )
}

export function parseQuizData(rawData: string | null | undefined): any {
  if (!rawData) return { config: {}, questions: [] }
  try {
    const parsed = JSON.parse(rawData)
    return parsed && typeof parsed === 'object' ? parsed : { config: {}, questions: [] }
  } catch {
    return { config: {}, questions: [] }
  }
}

/**
 * Authoritative server-side permission evaluation for QuickQuiz.
 * Enforces:
 * 1. Admin or Quiz Author always has access.
 * 2. Deactivated quizzes (`config.isActive === false`) are blocked for non-admin/non-owner.
 * 3. Restricted quizzes (`accessType === 'restricted'`, non-empty `allowedGmails`, or `allowedClassIds`)
 *    require a verified signed session with a DB-verified email matching either:
 *    - `config.allowedGmails`, OR
 *    - an active `ClassroomStudent` record granting this `quizId`, `category` (subject), or `classId`.
 * 4. Removing a student from a classroom or unchecking a quiz immediately revokes access.
 */
export async function evaluateQuizAccess(
  user: VerifiedAuthUser | null,
  quiz: { id: string; authorId: string | null; data: string }
): Promise<QuizAccessResult> {
  const parsed = parseQuizData(quiz.data)
  const config = parsed.config || {}

  const isOwnerOrAdmin = Boolean(
    user && (user.isAdmin || (quiz.authorId && quiz.authorId === user.id))
  )

  const allowedGmails = normalizeEmailList(config.allowedGmails)
  const allowedClassIds: string[] = Array.isArray(config.allowedClassIds)
    ? config.allowedClassIds.map((c: unknown) => String(c).trim()).filter(Boolean)
    : []

  const isRestricted =
    config.accessType === 'restricted' ||
    allowedGmails.length > 0 ||
    allowedClassIds.length > 0

  const isBlocked = config.isActive === false

  if (isOwnerOrAdmin) {
    return {
      allowed: true,
      isOwnerOrAdmin: true,
      isRestricted,
      isBlocked,
      parsed,
      config,
    }
  }

  if (isBlocked) {
    return {
      allowed: false,
      isOwnerOrAdmin: false,
      isRestricted,
      isBlocked: true,
      reason: 'Bài thi này hiện đang tạm khóa bởi Giáo viên hoặc Quản trị viên.',
      parsed,
      config,
    }
  }

  if (!isRestricted) {
    return {
      allowed: true,
      isOwnerOrAdmin: false,
      isRestricted: false,
      isBlocked: false,
      parsed,
      config,
    }
  }

  // Restricted quiz: MUST be logged in with verified DB email
  if (!user || !user.email) {
    return {
      allowed: false,
      isOwnerOrAdmin: false,
      isRestricted: true,
      isBlocked: false,
      requireLogin: true,
      reason:
        'Bài thi này được khóa theo phân quyền Lớp học / Gmail. Vui lòng đăng nhập bằng đúng tài khoản Gmail đã được giáo viên cấp phép để tiếp tục.',
      parsed,
      config,
    }
  }

  const userEmail = user.email.trim().toLowerCase()

  // 1. Direct Gmail allowlist on quiz config
  if (allowedGmails.includes(userEmail)) {
    return {
      allowed: true,
      isOwnerOrAdmin: false,
      isRestricted: true,
      isBlocked: false,
      parsed,
      config,
    }
  }

  // 2. Active ClassroomStudent enrollment check (dynamic DB check)
  try {
    const enrollments = await prisma.classroomStudent.findMany({
      where: {
        email: { equals: userEmail, mode: 'insensitive' },
      },
      select: {
        classId: true,
        allowedQuizIds: true,
        allowedSubjects: true,
      },
    })

    const quizCategory = String(config.category || config.subject || 'Chung')
      .trim()
      .toLowerCase()

    for (const cs of enrollments) {
      if (allowedClassIds.includes(cs.classId)) {
        return {
          allowed: true,
          isOwnerOrAdmin: false,
          isRestricted: true,
          isBlocked: false,
          parsed,
          config,
        }
      }

      let studentQuizIds: string[] = []
      let studentSubjects: string[] = []
      try {
        if (cs.allowedQuizIds) studentQuizIds = JSON.parse(cs.allowedQuizIds)
      } catch {}
      try {
        if (cs.allowedSubjects) studentSubjects = JSON.parse(cs.allowedSubjects)
      } catch {}

      if (Array.isArray(studentQuizIds) && studentQuizIds.includes(quiz.id)) {
        return {
          allowed: true,
          isOwnerOrAdmin: false,
          isRestricted: true,
          isBlocked: false,
          parsed,
          config,
        }
      }

      if (
        Array.isArray(studentSubjects) &&
        studentSubjects.some((s) => String(s).trim().toLowerCase() === quizCategory)
      ) {
        return {
          allowed: true,
          isOwnerOrAdmin: false,
          isRestricted: true,
          isBlocked: false,
          parsed,
          config,
        }
      }
    }
  } catch (err) {
    console.error('[quiz-access] Failed classroom check:', err)
  }

  return {
    allowed: false,
    isOwnerOrAdmin: false,
    isRestricted: true,
    isBlocked: false,
    requireLogin: false,
    reason: `Tài khoản Gmail (${userEmail}) chưa được cấp quyền truy cập bài thi này. Vui lòng liên hệ Giáo viên hoặc Admin để được thêm vào lớp học.`,
    parsed,
    config,
  }
}

/**
 * Normalize a question object and assign a deterministic server key (`_sk`)
 * while stripping `correct`, `correctOption`, `answer`, and `explanation`.
 */
function sanitizeQuestionItem(
  q: any,
  slotIndex: number,
  variantIndex: number,
  includeAnswers = false
) {
  const {
    correct,
    correctOption,
    answer,
    explanation,
    ...rest
  } = q || {}

  const serverKey = `s${slotIndex}_v${variantIndex}`
  if (includeAnswers) {
    const normalizedCorrect = String(correct || correctOption || answer || '')
      .trim()
      .toUpperCase()
    return {
      ...rest,
      id: rest.id || serverKey,
      _sk: serverKey,
      ...(normalizedCorrect ? { correct: normalizedCorrect } : {}),
      ...(explanation ? { explanation: String(explanation).trim() } : {}),
    }
  }

  return {
    ...rest,
    id: rest.id || serverKey,
    _sk: serverKey,
  }
}

/**
 * Builds a sanitized, answer-free quiz payload for students.
 * - Strips `allowedGmails`, `allowedClassIds`, `password` (replaced with `hasPassword`)
 * - Strips `correct`, `correctOption`, `answer`, `explanation` from all questions
 * - If `randomPickCount > 0`, samples ONLY `randomPickCount` question slots on the server
 *   so the full question bank is NEVER sent to the browser.
 */
export function buildSanitizedStudentQuiz(parsed: any, quizId: string, authorId: string | null) {
  const rawConfig = parsed.config || {}
  const safeConfig = {
    title: rawConfig.title || 'Bài Thi',
    timeLimit: rawConfig.timeLimit || 15,
    mode: rawConfig.mode || 'exam',
    category: rawConfig.category || rawConfig.subject || 'Chung',
    shuffleQuestions: Boolean(rawConfig.shuffleQuestions),
    shuffleOptions: Boolean(rawConfig.shuffleOptions),
    isActive: rawConfig.isActive !== false,
    randomPickCount: rawConfig.randomPickCount || 0,
    quizType: rawConfig.quizType || (rawConfig.randomPickCount > 0 ? 'bank' : 'standard'),
    hasPassword: Boolean(rawConfig.password && String(rawConfig.password).trim().length > 0),
    isRestricted:
      rawConfig.accessType === 'restricted' ||
      normalizeEmailList(rawConfig.allowedGmails).length > 0 ||
      (Array.isArray(rawConfig.allowedClassIds) && rawConfig.allowedClassIds.length > 0),
    password: '', // NEVER send plaintext password to student browser
  }

  const isPracticeMode = safeConfig.mode === 'practice'
  const rawQuestions: any[] = Array.isArray(parsed.questions) ? parsed.questions : []
  let indexedSlots = rawQuestions.map((slot, slotIdx) => {
    if (slot && Array.isArray(slot.variants)) {
      return {
        slotIdx,
        id: slot.id || `slot_${slotIdx}`,
        variants: slot.variants.map((v: any, vIdx: number) =>
          sanitizeQuestionItem(v, slotIdx, vIdx, isPracticeMode)
        ),
      }
    }
    return {
      slotIdx,
      id: `slot_${slot?.id || slotIdx}`,
      variants: [sanitizeQuestionItem(slot, slotIdx, 0, isPracticeMode)],
    }
  })

  // In Question Bank mode, sample only randomPickCount slots server-side
  // so students can NEVER dump the full question bank from a single request
  const pickCount = Number(rawConfig.randomPickCount) || 0
  if (pickCount > 0 && pickCount < indexedSlots.length) {
    const shuffled = [...indexedSlots]
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      const tmp = shuffled[i]
      shuffled[i] = shuffled[j]
      shuffled[j] = tmp
    }
    indexedSlots = shuffled.slice(0, pickCount)
  }

  // For each slot with multiple variants, pick 1 random variant server-side
  // so unused variants are also never leaked
  const sanitizedSlots = indexedSlots.map((slot) => {
    if (slot.variants.length > 1) {
      const chosen = slot.variants[Math.floor(Math.random() * slot.variants.length)]
      return {
        id: slot.id,
        variants: [chosen],
      }
    }
    return {
      id: slot.id,
      variants: slot.variants,
    }
  })

  return {
    id: quizId,
    authorId,
    secured: true,
    config: safeConfig,
    questions: sanitizedSlots,
  }
}

/**
 * Build a lookup map from question key (`_sk` or `id`) to its ground-truth answer & explanation.
 */
export function buildAnswerKeyMap(parsed: any): Map<string, { correct: string; explanation: string }> {
  const map = new Map<string, { correct: string; explanation: string }>()
  const rawQuestions: any[] = Array.isArray(parsed.questions) ? parsed.questions : []

  rawQuestions.forEach((slot, slotIdx) => {
    const variants: any[] = slot && Array.isArray(slot.variants) ? slot.variants : [slot]
    variants.forEach((v, vIdx) => {
      if (!v) return
      const correct = String(v.correct || v.correctOption || v.answer || '')
        .trim()
        .toUpperCase()
      const explanation = String(v.explanation || '').trim()
      const entry = { correct, explanation }
      const serverKey = `s${slotIdx}_v${vIdx}`
      map.set(serverKey, entry)
      if (v.id !== undefined && v.id !== null) {
        map.set(String(v.id), entry)
      }
    })
  })

  return map
}
