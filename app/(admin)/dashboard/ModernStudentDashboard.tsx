'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  FileText,
  Award,
  BarChart3,
  Clock,
  AlertTriangle,
  RotateCcw,
  BookOpen,
  Activity,
  Bell,
  Key,
  RefreshCw,
} from 'lucide-react'

export interface ModernStudentDashboardProps {
  history: any[]
  session: {
    id?: string
    username?: string
    role?: string
    email?: string
    name?: string
    avatar?: string
  }
  unreadCount?: number
  isLoading?: boolean
  onOpenNotif?: () => void
  onRefresh?: () => void
  onOpenChangePass?: () => void
  onSwitchTab: (tab: string) => void
  formatTimeAgo: (date: string | Date) => string
}

export default function ModernStudentDashboard({
  history = [],
  session,
  unreadCount = 0,
  isLoading = false,
  onOpenNotif,
  onRefresh,
  onOpenChangePass,
  onSwitchTab,
  formatTimeAgo,
}: ModernStudentDashboardProps) {
  const [filterScore, setFilterScore] = useState<'all' | 'high' | 'low'>('all')

  const safeHistory = Array.isArray(history) ? history : []
  const totalTests = safeHistory.length
  const avgScore =
    totalTests > 0
      ? (safeHistory.reduce((acc, cur) => acc + (cur.score || 0), 0) / totalTests).toFixed(1)
      : '0.0'
  const highestScore =
    totalTests > 0
      ? Math.max(...safeHistory.map((h) => h.score || 0)).toFixed(1)
      : '0.0'

  const totalCorrect = safeHistory.reduce((acc, cur) => acc + (cur.correctCount || 0), 0)
  const totalAnswered = safeHistory.reduce((acc, cur) => acc + (cur.totalCount || 0), 0)
  const accuracyRate = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0

  const filteredHistory = safeHistory.filter((item) => {
    if (filterScore === 'high') return (item.score || 0) >= 8
    if (filterScore === 'low') return (item.score || 0) < 5
    return true
  })

  const hour = new Date().getHours()
  const greetingText = hour < 12 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'

  return (
    <div className="space-y-6 animate-fadeIn max-w-6xl mx-auto">
      {/* ─── 1. TOP STUDENT HEADER ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-full bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] overflow-hidden flex items-center justify-center shrink-0">
            {session.avatar ? (
              <img src={session.avatar} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <img src="/logo-dzota.png" alt="Dzota" className="w-full h-full object-contain p-1.5" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D]">
              {greetingText} · Học viên Dzota
            </p>
            <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.025em] text-[#1D1D1F] dark:text-[#F5F5F7] truncate leading-tight">
              {session.name || session.username || 'Không gian ôn luyện'}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {onOpenNotif && (
            <button
              onClick={onOpenNotif}
              className="relative px-3 py-2 rounded-xl bg-white dark:bg-[#1C1C1E] hover:bg-[#F2F2F7] dark:hover:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] border border-black/[0.08] dark:border-white/[0.1] transition cursor-pointer text-[13px] font-medium flex items-center gap-1.5"
              title="Xem thông báo"
            >
              <Bell className="w-4 h-4 text-[#6E6E73] dark:text-[#98989D]" />
              <span className="hidden sm:inline">Thông báo</span>
              {unreadCount > 0 && (
                <span className="bg-[#D93025] text-white text-[10px] font-semibold px-1.5 py-0.5 rounded-full min-w-[18px] text-center leading-none tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
          )}

          {onRefresh && (
            <button
              onClick={onRefresh}
              disabled={isLoading}
              className="px-3 py-2 rounded-xl bg-white dark:bg-[#1C1C1E] hover:bg-[#F2F2F7] dark:hover:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] border border-black/[0.08] dark:border-white/[0.1] transition cursor-pointer text-[13px] font-medium flex items-center gap-1.5"
              title="Làm mới dữ liệu"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D] ${isLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Làm mới</span>
            </button>
          )}

          {onOpenChangePass && (
            <button
              onClick={onOpenChangePass}
              className="px-3 py-2 rounded-xl bg-white dark:bg-[#1C1C1E] hover:bg-[#F2F2F7] dark:hover:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] border border-black/[0.08] dark:border-white/[0.1] transition cursor-pointer text-[13px] font-medium flex items-center gap-1.5"
              title="Đổi mật khẩu"
            >
              <Key className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
              <span className="hidden sm:inline">Mật khẩu</span>
            </button>
          )}
        </div>
      </div>

      {/* ─── 2. CALM PERFORMANCE OVERVIEW CARD ─── */}
      <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.08] rounded-[20px] p-6 sm:p-7 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_8px_24px_-10px_rgba(0,0,0,0.05)] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3 max-w-xl">
          <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7] leading-snug">
            Ôn luyện & đánh giá năng lực
          </h2>
          <p className="text-[13.5px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
            Theo dõi kết quả bài thi trắc nghiệm, củng cố lỗi sai trọng tâm và thực hành chạy trạm giải phẫu OSCE.
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              onClick={() => onSwitchTab('study')}
              className="px-4 py-2 rounded-full bg-[#0071E3] hover:bg-[#0077ED] dark:bg-[#0A84FF] text-white font-medium text-[13px] flex items-center gap-1.5 transition active:scale-[0.98] cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>Vào đề thi được giao</span>
            </button>

            <Link
              href="/dynex"
              target="_blank"
              className="px-4 py-2 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-[#E8E8ED] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] font-medium text-[13px] flex items-center gap-1.5 transition no-underline"
            >
              <Activity className="w-4 h-4 text-[#1E8E3E] dark:text-[#30D158]" />
              <span>OSCE Giải phẫu</span>
            </Link>

            <button
              onClick={() => onSwitchTab('mistakes')}
              className="px-4 py-2 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-[#E8E8ED] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] font-medium text-[13px] flex items-center gap-1.5 transition cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4 text-[#C97A00] dark:text-[#FF9F0A]" />
              <span>Sổ câu sai</span>
            </button>
          </div>
        </div>

        {/* Performance Summary Pill */}
        <div className="bg-[#F5F5F7] dark:bg-[#2C2C2E]/70 border border-black/[0.06] dark:border-white/[0.07] rounded-2xl p-5 shrink-0 w-full sm:w-auto sm:min-w-[260px]">
          <div className="flex items-center justify-between pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
            <span className="text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D]">
              Hiệu suất 3 ngày gần đây
            </span>
            <span className="text-[12px] font-semibold text-[#1E8E3E] dark:text-[#30D158] tabular-nums">
              {accuracyRate}% đúng
            </span>
          </div>

          <div className="grid grid-cols-2 gap-5 pt-4">
            <div>
              <span className="text-[11px] font-medium text-[#86868B] block">Điểm trung bình</span>
              <div className="text-[26px] font-semibold tracking-[-0.03em] text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums mt-0.5 leading-none">
                {avgScore}
                <span className="text-[13px] text-[#86868B] font-normal">/10</span>
              </div>
            </div>

            <div>
              <span className="text-[11px] font-medium text-[#86868B] block">Điểm cao nhất</span>
              <div className="text-[26px] font-semibold tracking-[-0.03em] text-[#1E8E3E] dark:text-[#30D158] tabular-nums mt-0.5 leading-none">
                {highestScore}
                <span className="text-[13px] text-[#86868B] font-normal">/10</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── 3. THREE METRICS STRIP ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-[20px] bg-white dark:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.08] p-5 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#0071E3]/10 dark:bg-[#0A84FF]/15 text-[#0071E3] dark:text-[#0A84FF] flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D]">Đề thi đã hoàn thành</p>
            <p className="text-[24px] font-semibold tracking-[-0.025em] text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums leading-tight mt-0.5">
              {totalTests} bài
            </p>
          </div>
        </div>

        <div className="rounded-[20px] bg-white dark:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.08] p-5 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-[#1E8E3E]/10 dark:bg-[#30D158]/15 text-[#1E8E3E] dark:text-[#30D158] flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D]">Số câu trả lời đúng</p>
            <p className="text-[24px] font-semibold tracking-[-0.025em] text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums leading-tight mt-0.5">
              {totalCorrect}/{totalAnswered}
            </p>
          </div>
        </div>

        <div className="rounded-[20px] bg-white dark:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.08] p-5 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D]">Độ chính xác tổng quan</p>
            <p className="text-[24px] font-semibold tracking-[-0.025em] text-[#0071E3] dark:text-[#0A84FF] tabular-nums leading-tight mt-0.5">
              {accuracyRate}%
            </p>
          </div>
        </div>
      </div>

      {/* ─── 4. RECENT TEST HISTORY ─── */}
      <div className="rounded-[20px] bg-white dark:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.08] p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#0071E3] dark:text-[#0A84FF]" />
              <h2 className="text-[17px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tracking-[-0.015em]">
                Lịch sử bài thi gần đây
              </h2>
              <span className="text-[11.5px] px-2 py-0.5 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#98989D] font-medium">
                Lưu 3 ngày
              </span>
            </div>
            <p className="text-[12.5px] text-[#6E6E73] dark:text-[#98989D] mt-1">
              Dữ liệu lượt thi được tự động dọn gọn sau 3 ngày để tối ưu tốc độ hệ thống.
            </p>
          </div>

          <div className="dz-segmented flex items-center shrink-0">
            <button
              onClick={() => setFilterScore('all')}
              className={`dz-segmented-item px-3 py-1.5 text-[12px] font-medium cursor-pointer ${
                filterScore === 'all' ? 'dz-segmented-item-active' : 'text-[#6E6E73] dark:text-[#98989D]'
              }`}
            >
              Tất cả ({totalTests})
            </button>
            <button
              onClick={() => setFilterScore('high')}
              className={`dz-segmented-item px-3 py-1.5 text-[12px] font-medium cursor-pointer ${
                filterScore === 'high' ? 'dz-segmented-item-active' : 'text-[#6E6E73] dark:text-[#98989D]'
              }`}
            >
              ≥ 8.0
            </button>
            <button
              onClick={() => setFilterScore('low')}
              className={`dz-segmented-item px-3 py-1.5 text-[12px] font-medium cursor-pointer ${
                filterScore === 'low' ? 'dz-segmented-item-active' : 'text-[#6E6E73] dark:text-[#98989D]'
              }`}
            >
              &lt; 5.0
            </button>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="p-10 text-center bg-[#F5F5F7] dark:bg-[#2C2C2E]/40 rounded-2xl space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-white dark:bg-[#2C2C2E] border border-black/[0.06] dark:border-white/[0.08] text-[#86868B] flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <h4 className="text-[15px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              Chưa có bài thi nào được ghi nhận
            </h4>
            <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] max-w-sm mx-auto">
              Hãy chọn một đề thi trong góc học tập để bắt đầu làm bài và theo dõi tiến độ.
            </p>
            <div className="pt-1">
              <button
                onClick={() => onSwitchTab('study')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0071E3] hover:bg-[#0077ED] dark:bg-[#0A84FF] text-white font-medium text-[13px] cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Xem đề thi được giao</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-black/[0.07] dark:border-white/[0.08]">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#F5F5F7] dark:bg-[#2C2C2E]/70 text-[#6E6E73] dark:text-[#98989D] font-medium text-[12px] border-b border-black/[0.06] dark:border-white/[0.08]">
                <tr>
                  <th className="py-3 px-4">Tên bài thi</th>
                  <th className="py-3 px-3 text-center">Điểm số</th>
                  <th className="py-3 px-3 text-center">Số câu đúng</th>
                  <th className="py-3 px-3 text-center">Thời gian</th>
                  <th className="py-3 px-3 text-right">Nộp lúc</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {filteredHistory.map((item) => {
                  const scoreColor =
                    item.score >= 8
                      ? 'text-[#1E8E3E] dark:text-[#30D158] bg-[#1E8E3E]/10 dark:bg-[#30D158]/16'
                      : item.score >= 5
                      ? 'text-[#C97A00] dark:text-[#FF9F0A] bg-[#C97A00]/10 dark:bg-[#FF9F0A]/16'
                      : 'text-[#D93025] dark:text-[#FF453A] bg-[#D93025]/10 dark:bg-[#FF453A]/16'

                  return (
                    <tr key={item.id} className="hover:bg-[#F5F5F7]/70 dark:hover:bg-white/[0.03] transition-colors">
                      <td className="py-3 px-4 font-medium text-[#1D1D1F] dark:text-[#F5F5F7] max-w-xs truncate">
                        <a
                          href={`/?id=${item.quizId}`}
                          className="text-inherit hover:text-[#0071E3] dark:hover:text-[#0A84FF] no-underline"
                        >
                          {item.quizTitle}
                        </a>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full font-semibold tabular-nums text-[12px] ${scoreColor}`}>
                          {item.score.toFixed(1)} / 10
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center font-medium text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">
                        {item.correctCount} / {item.totalCount}
                      </td>
                      <td className="py-3 px-3 text-center text-[#6E6E73] dark:text-[#98989D] tabular-nums">
                        {Math.floor(item.timeSpent / 60)}p {item.timeSpent % 60}s
                      </td>
                      <td className="py-3 px-3 text-right text-[#86868B] text-[12px]">
                        {formatTimeAgo(item.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <a
                          href={`/?id=${item.quizId}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0071E3]/10 dark:bg-[#0A84FF]/16 hover:bg-[#0071E3] hover:text-white text-[#0071E3] dark:text-[#0A84FF] font-medium text-[12px] transition no-underline"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Làm lại</span>
                        </a>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
