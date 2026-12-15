import prisma from '@/lib/prisma'
import { notFound } from 'next/navigation'
import { Metadata } from 'next'
import { getVerifiedAuthUser } from '@/lib/auth'
import { evaluateQuizAccess } from '@/lib/quiz-access'
import TestInterface from './TestInterface'
import QuickQuizRedirect from './QuickQuizRedirect'

export const dynamic = 'force-dynamic'

async function getTestData(id: string) {
  return await prisma.test.findUnique({
    where: { id },
    include: {
      questions: {
        include: {
          question: true,
        },
        orderBy: { order: 'asc' },
      },
    },
  })
}

async function getQuickQuizData(id: string) {
  return await prisma.quickQuiz.findUnique({
    where: { id },
  })
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const resolvedParams = await params
  const test = await getTestData(resolvedParams.id)

  if (!test) {
    const quickQuiz = await getQuickQuizData(resolvedParams.id)
    if (quickQuiz) {
      const user = await getVerifiedAuthUser()
      const access = await evaluateQuizAccess(user, quickQuiz)
      if (!access.allowed) {
        return {
          title: 'Bài thi bảo mật — Dzota',
          description: 'Bài thi được phân quyền theo Lớp học / Gmail.',
        }
      }
      return {
        title: quickQuiz.title,
        description: `Bắt đầu làm bài thi: ${quickQuiz.title}`,
      }
    }
    return { title: 'Bài Test Không Tồn Tại' }
  }

  return {
    title: test.title,
    description: `Tham gia bài test ${test.title} - Thời gian: ${test.timeLimit} phút`,
    openGraph: {
      title: test.title,
      description: `Tham gia bài test ${test.title} - Thời gian: ${test.timeLimit} phút`,
      type: 'website',
    },
  }
}

export default async function TestPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const resolvedParams = await params
  const test = await getTestData(resolvedParams.id)

  if (!test) {
    const quickQuiz = await getQuickQuizData(resolvedParams.id)
    if (quickQuiz) {
      return <QuickQuizRedirect id={resolvedParams.id} />
    }
    notFound()
  }

  return <TestInterface test={test} />
}
