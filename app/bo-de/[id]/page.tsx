import React from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import prisma from '@/lib/prisma'
import BundleClient, { type PublicBundleData } from './BundleClient'

export const dynamic = 'force-dynamic'

interface PageProps {
  params: Promise<{ id: string }>
}

async function loadBundleData(id: string): Promise<PublicBundleData | null> {
  if (!id || !id.startsWith('bundle_')) return null

  const bundleRow = await prisma.quickQuiz.findUnique({
    where: { id },
    include: {
      author: { select: { name: true, username: true } },
    },
  })

  if (!bundleRow) return null

  let payload: any = {}
  try {
    payload = JSON.parse(bundleRow.data)
  } catch {}

  const rawIds: string[] = Array.isArray(payload?.quizIds)
    ? payload.quizIds.map((x: any) => String(x)).filter(Boolean)
    : []

  const quizRows = rawIds.length
    ? await prisma.quickQuiz.findMany({
        where: { id: { in: rawIds } },
        select: { id: true, title: true, data: true, createdAt: true },
      })
    : []

  const quizMap = new Map(
    quizRows.map((q) => {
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

      return [
        q.id,
        {
          id: q.id,
          title: q.title || cfg.title || 'Bài thi trắc nghiệm',
          category: cfg.category || cfg.subject || 'Chung',
          questionCount,
          timeLimit: Number(cfg.timeLimit) || 15,
          mode: (cfg.mode === 'practice' ? 'practice' : 'exam') as 'practice' | 'exam',
          isActive: cfg.isActive !== false,
          hasPassword: Boolean(cfg.password && String(cfg.password).trim().length > 0),
          url: `/?id=${encodeURIComponent(q.id)}`,
        },
      ]
    })
  )

  const quizzes = rawIds
    .map((qid) => quizMap.get(qid))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))

  const totalQuestions = quizzes.reduce((sum, item) => sum + item.questionCount, 0)

  return {
    id: bundleRow.id,
    title: payload?.title || bundleRow.title || 'Bộ đề ôn tập',
    description: payload?.description || '',
    subject: payload?.subject || '',
    authorName: bundleRow.author?.name || bundleRow.author?.username || 'Dzota',
    createdAt: bundleRow.createdAt.toISOString(),
    quizCount: quizzes.length,
    totalQuestions,
    quizzes,
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  const data = await loadBundleData(id)
  if (!data) {
    return {
      title: 'Không tìm thấy bộ đề · Dzota',
      openGraph: {
        title: 'Không tìm thấy bộ đề · Dzota',
        siteName: 'Dzota',
      },
    }
  }
  const fullTitle = `${data.title} (${data.quizCount} đề · ${data.totalQuestions} câu)`
  const desc =
    data.description ||
    `Tổng hợp ${data.quizCount} đề trắc nghiệm (${data.totalQuestions} câu hỏi) trên Dzota.`

  return {
    title: `${fullTitle} · Dzota`,
    description: desc,
    openGraph: {
      title: fullTitle,
      description: desc,
      type: 'website',
      siteName: 'Dzota',
      url: `https://dzota.vercel.app/bo-de/${data.id}`,
      images: [
        {
          url: 'https://dzota.vercel.app/logo-dzota.png',
          width: 512,
          height: 512,
          alt: data.title,
        },
      ],
    },
    twitter: {
      card: 'summary',
      title: fullTitle,
      description: desc,
      images: ['https://dzota.vercel.app/logo-dzota.png'],
    },
  }
}

export default async function StudyBundlePage({ params }: PageProps) {
  const { id } = await params
  const bundle = await loadBundleData(id)

  if (!bundle) {
    return (
      <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center p-5 font-sans">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200/80 shadow-sm p-7 text-center">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-500 font-bold text-xl">
            404
          </div>
          <h1 className="text-xl font-bold text-slate-900 mb-2">
            Không tìm thấy bộ đề ôn tập
          </h1>
          <p className="text-sm text-slate-500 leading-relaxed mb-6">
            Liên kết gộp đề này không tồn tại hoặc đã bị người tạo xóa khỏi hệ thống.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#0066CC] hover:bg-[#0055B3] text-white text-sm font-semibold transition-colors"
          >
            Về trang chủ Dzota
          </Link>
        </div>
      </div>
    )
  }

  return <BundleClient bundle={bundle} />
}
