'use client'

import React, { useState, useMemo, useEffect } from 'react'
import Link from 'next/link'
import {
  Search,
  FileText,
  Clock,
  Lock,
  Play,
  Share2,
  Check,
  BookOpen,
  Layers,
  CheckCircle2,
  X,
} from 'lucide-react'

export interface PublicBundleQuiz {
  id: string
  title: string
  category: string
  questionCount: number
  timeLimit: number
  mode: 'practice' | 'exam'
  isActive: boolean
  hasPassword: boolean
  url: string
}

export interface PublicBundleData {
  id: string
  title: string
  description: string
  subject: string
  authorName: string
  createdAt: string
  quizCount: number
  totalQuestions: number
  quizzes: PublicBundleQuiz[]
}

export default function BundleClient({ bundle }: { bundle: PublicBundleData }) {
  const [search, setSearch] = useState('')
  const [copied, setCopied] = useState(false)
  const [openedIds, setOpenedIds] = useState<string[]>([])

  const storageKey = `dzota_bundle_opened_${bundle.id}`

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '[]')
      if (Array.isArray(saved)) setOpenedIds(saved)
    } catch {}
  }, [storageKey])

  const markOpened = (quizId: string) => {
    setOpenedIds((prev) => {
      if (prev.includes(quizId)) return prev
      const next = [...prev, quizId]
      try {
        localStorage.setItem(storageKey, JSON.stringify(next))
      } catch {}
      return next
    })
  }

  const handleShare = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : ''
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {}
  }

  const filteredQuizzes = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return bundle.quizzes
    return bundle.quizzes.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    )
  }, [bundle.quizzes, search])

  const openedCount = useMemo(
    () => bundle.quizzes.filter((q) => openedIds.includes(q.id)).length,
    [bundle.quizzes, openedIds]
  )

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] font-sans antialiased selection:bg-[#0066CC]/15">
      {/* Sticky Minimal Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200/80">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 shrink-0 group">
            <div className="w-7 h-7 rounded-lg bg-white p-0.5 flex items-center justify-center border border-slate-200/90">
              <img
                src="/logo-dzota.png"
                alt="Dzota"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="font-bold text-[15px] tracking-tight text-slate-900">
              Dzota
            </span>
            <span className="text-slate-300 select-none">/</span>
            <span className="text-[13.5px] font-medium text-slate-500">
              Bộ đề ôn tập
            </span>
          </Link>

          <button
            type="button"
            onClick={handleShare}
            className="h-8 px-3 rounded-lg bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shrink-0"
          >
            {copied ? (
              <>
                <Check size={14} className="text-teal-600" />
                <span className="text-teal-700">Đã copy link</span>
              </>
            ) : (
              <>
                <Share2 size={14} className="text-slate-500" />
                <span>Chia sẻ link</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-5">
        {/* Bundle Hero Summary Card */}
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] p-5 sm:p-7">
          {bundle.subject && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-50 text-[#0D7A6F] border border-teal-200/70 text-[12px] font-semibold mb-3">
              <BookOpen size={13} />
              <span>{bundle.subject}</span>
            </div>
          )}

          <h1 className="text-[22px] sm:text-[28px] font-bold text-[#1D1D1F] tracking-tight leading-snug break-words">
            {bundle.title}
          </h1>

          {bundle.description && (
            <p className="mt-2 text-[14px] sm:text-[15px] text-[#6E6E73] leading-relaxed whitespace-pre-line">
              {bundle.description}
            </p>
          )}

          {/* Compact Stats Strip */}
          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
              <Layers size={15} className="text-[#0066CC]" />
              {bundle.quizCount} đề thi
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
              <FileText size={15} className="text-[#0D7A6F]" />
              {bundle.totalQuestions.toLocaleString('vi-VN')} câu hỏi
            </span>
            {openedCount > 0 && (
              <span className="inline-flex items-center gap-1.5 font-medium text-teal-700">
                <CheckCircle2 size={15} className="text-teal-600" />
                Đã mở {openedCount}/{bundle.quizCount} đề
              </span>
            )}
            <span className="text-slate-400 sm:ml-auto text-[12.5px]">
              Tạo bởi <strong className="text-slate-600 font-semibold">{bundle.authorName}</strong>
            </span>
          </div>
        </section>

        {/* Search Bar (shown when >= 4 quizzes) */}
        {bundle.quizzes.length >= 4 && (
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Tìm nhanh trong ${bundle.quizCount} đề thi...`}
              className="w-full h-11 pl-10 pr-10 rounded-xl bg-white border border-slate-200/90 text-[14px] text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0066CC] focus:ring-2 focus:ring-[#0066CC]/15 transition-all shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Xóa từ khóa tìm kiếm"
              >
                <X size={15} />
              </button>
            )}
          </div>
        )}

        {/* Exam Cards List */}
        {filteredQuizzes.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center">
            <p className="text-[14px] text-slate-500 font-medium">
              {search
                ? `Không tìm thấy đề thi nào khớp với "${search}".`
                : 'Bộ đề này hiện chưa có bài thi nào khả dụng.'}
            </p>
          </div>
        ) : (
          <section className="space-y-2.5 sm:space-y-3" aria-label="Danh sách đề thi">
            {filteredQuizzes.map((quiz) => {
              const originalIndex = bundle.quizzes.findIndex((x) => x.id === quiz.id)
              const indexLabel = String(originalIndex + 1).padStart(2, '0')
              const isOpened = openedIds.includes(quiz.id)
              const timeText =
                quiz.timeLimit >= 900 ? 'Không giới hạn' : `${quiz.timeLimit} phút`

              return (
                <article
                  key={quiz.id}
                  className="bg-white rounded-2xl border border-slate-200/80 hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:shadow-[0_4px_14px_rgba(15,23,42,0.06)] transition-all p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    {/* Index Number */}
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center text-[13px] font-bold shrink-0 mt-0.5 ${
                        isOpened
                          ? 'bg-teal-50 text-[#0D7A6F] border border-teal-200/80'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {indexLabel}
                    </div>

                    {/* Full Title + Metadata */}
                    <div className="min-w-0 flex-1">
                      <h2 className="text-[15px] sm:text-[16px] font-semibold text-[#1D1D1F] leading-snug break-words">
                        {quiz.title}
                      </h2>

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-slate-600">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                          <FileText size={12} className="text-slate-500" />
                          {quiz.questionCount} câu hỏi
                        </span>

                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-medium">
                          <Clock size={12} className="text-slate-400" />
                          {timeText}
                        </span>

                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md font-semibold ${
                            quiz.mode === 'practice'
                              ? 'bg-teal-50 text-[#0D7A6F]'
                              : 'bg-blue-50 text-[#0066CC]'
                          }`}
                        >
                          {quiz.mode === 'practice' ? 'Luyện tập' : 'Thi thật'}
                        </span>

                        {quiz.hasPassword && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 font-medium">
                            <Lock size={11} />
                            Có mật khẩu
                          </span>
                        )}

                        {isOpened && (
                          <span className="inline-flex items-center gap-1 text-teal-700 font-medium">
                            <CheckCircle2 size={12} />
                            Đã mở
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Primary Action Button — Full-width on mobile, crisp fixed width on laptop */}
                  <div className="shrink-0 sm:pl-2">
                    {quiz.isActive ? (
                      <a
                        href={quiz.url}
                        onClick={() => markOpened(quiz.id)}
                        className="w-full sm:w-auto h-10 px-4 sm:px-5 rounded-xl bg-[#0066CC] hover:bg-[#0055B3] text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-1.5 shadow-[0_1px_2px_rgba(0,102,204,0.28)] active:scale-[0.98] transition-all whitespace-nowrap"
                      >
                        <Play size={14} className="fill-current" />
                        <span>Làm bài</span>
                      </a>
                    ) : (
                      <span className="w-full sm:w-auto h-10 px-4 rounded-xl bg-slate-100 text-slate-400 text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-not-allowed">
                        <Lock size={13} />
                        <span>Đang khóa</span>
                      </span>
                    )}
                  </div>
                </article>
              )
            })}
          </section>
        )}

        {/* Quiet Footer */}
        <footer className="pt-4 pb-6 text-center text-[12px] text-slate-400">
          Nền tảng luyện thi trắc nghiệm y khoa <strong className="text-slate-500">Dzota</strong>
        </footer>
      </main>
    </div>
  )
}
