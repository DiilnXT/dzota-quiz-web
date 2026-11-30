'use client'

import React, { useState, useMemo } from 'react'
import Link from 'next/link'
import {
  FileText,
  Plus,
  Search,
  CheckCircle2,
  Lock,
  Copy,
  ExternalLink,
  School,
  ArrowRight,
  Cpu,
  Activity,
  Edit2,
  Trash2,
  LayoutGrid,
  List,
  Check,
  RefreshCw,
  Bell,
  Key,
  Folder,
} from 'lucide-react'

export interface ModernAdminDashboardProps {
  quizzes: any[]
  classes: any[]
  users: any[]
  session: {
    id?: string
    username?: string
    role?: string
    email?: string
    name?: string
    avatar?: string
    phone?: string
  }
  isTeacher: boolean
  isAdmin: boolean
  teacherLimit: number
  geminiModel?: string
  unreadCount?: number
  isLoading?: boolean
  onOpenNotif?: () => void
  onRefresh?: () => void
  onOpenChangePass?: () => void
  onSwitchTab: (tab: string) => void
  onToggleQuizStatus: (quizId: string, currentStatus: boolean) => void
  onCopyShareLink: (quizId: string) => void
  onDeleteQuiz?: (quizId: string) => void
  formatTimeAgo: (date: string | Date) => string
}

export default function ModernAdminDashboard({
  quizzes = [],
  classes = [],
  session,
  isTeacher,
  isAdmin,
  teacherLimit,
  geminiModel = 'gemini-2.5-flash',
  unreadCount = 0,
  isLoading = false,
  onOpenNotif,
  onRefresh,
  onOpenChangePass,
  onSwitchTab,
  onToggleQuizStatus,
  onCopyShareLink,
  onDeleteQuiz,
  formatTimeAgo,
}: ModernAdminDashboardProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('cards')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const greetingText = useMemo(() => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Chào buổi sáng'
    if (hour < 18) return 'Chào buổi chiều'
    return 'Chào buổi tối'
  }, [])

  const safeQuizzes = Array.isArray(quizzes) ? quizzes : []
  const safeClasses = Array.isArray(classes) ? classes : []

  const totalQuizzes = safeQuizzes.length
  const activeQuizzes = safeQuizzes.filter((q) => q && q.isActive !== false).length
  const inactiveQuizzes = safeQuizzes.filter((q) => q && q.isActive === false).length
  const activePercent = totalQuizzes > 0 ? Math.round((activeQuizzes / totalQuizzes) * 100) : 0

  const totalStudents = useMemo(() => {
    const emailSet = new Set<string>()
    safeClasses.forEach((c) => {
      c?.students?.forEach((s: any) => {
        if (s?.email) emailSet.add(s.email.toLowerCase())
      })
    })
    return emailSet.size
  }, [safeClasses])

  const categories = useMemo(() => {
    const set = new Set<string>()
    safeQuizzes.forEach((q) => {
      if (q?.category) set.add(q.category)
    })
    return Array.from(set)
  }, [quizzes])

  const filteredQuizzes = useMemo(() => {
    return safeQuizzes.filter((q) => {
      const term = searchQuery.toLowerCase().trim()
      const matchSearch =
        !term ||
        (q.title || '').toLowerCase().includes(term) ||
        (q.category || '').toLowerCase().includes(term) ||
        (q.author?.name || q.author?.username || '').toLowerCase().includes(term)

      const matchCat = selectedCategory === 'all' || q.category === selectedCategory
      const isActive = q.isActive !== false
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && isActive) ||
        (statusFilter === 'inactive' && !isActive)

      return matchSearch && matchCat && matchStatus
    })
  }, [quizzes, searchQuery, selectedCategory, statusFilter])

  const handleCopyLink = (id: string) => {
    onCopyShareLink(id)
    setCopiedId(id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  return (
    <div className="space-y-6 animate-fadeIn max-w-6xl mx-auto">
      {/* ─── 1. TOP WORKSPACE HEADER (APPLE WORKSPACE CLARITY) ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-full bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] overflow-hidden flex items-center justify-center shrink-0 shadow-2xs">
            {session.avatar ? (
              <img src={session.avatar} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <img src="/logo-dzota.png" alt="Dzota" className="w-full h-full object-contain p-1.5" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D]">
              {greetingText} · {isAdmin ? 'Quản trị viên' : isTeacher ? 'Giảng viên' : 'Học viên'}
            </p>
            <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.025em] text-[#1D1D1F] dark:text-[#F5F5F7] truncate leading-tight">
              {session.name || session.username || 'Bảng điều hành Dzota'}
            </h1>
          </div>
        </div>

        {/* Utility Actions */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {onOpenNotif && (
            <button
              onClick={onOpenNotif}
              className="relative px-3 py-2 rounded-xl bg-white dark:bg-[#1C1C1E] hover:bg-[#F2F2F7] dark:hover:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] border border-black/[0.08] dark:border-white/[0.1] transition cursor-pointer text-[13px] font-medium flex items-center gap-1.5 shadow-2xs"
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
              className="px-3 py-2 rounded-xl bg-white dark:bg-[#1C1C1E] hover:bg-[#F2F2F7] dark:hover:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] border border-black/[0.08] dark:border-white/[0.1] transition cursor-pointer text-[13px] font-medium flex items-center gap-1.5 shadow-2xs"
              title="Làm mới dữ liệu"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D] ${isLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Làm mới</span>
            </button>
          )}

          {onOpenChangePass && (
            <button
              onClick={onOpenChangePass}
              className="px-3 py-2 rounded-xl bg-white dark:bg-[#1C1C1E] hover:bg-[#F2F2F7] dark:hover:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] border border-black/[0.08] dark:border-white/[0.1] transition cursor-pointer text-[13px] font-medium flex items-center gap-1.5 shadow-2xs"
              title="Đổi mật khẩu"
            >
              <Key className="w-3.5 h-3.5 text-[#6E6E73] dark:text-[#98989D]" />
              <span className="hidden sm:inline">Mật khẩu</span>
            </button>
          )}

          <a
            href="/creator"
            className="px-4 py-2 rounded-full bg-[#0071E3] hover:bg-[#0077ED] dark:bg-[#0A84FF] dark:hover:bg-[#3399FF] text-white font-medium text-[13px] flex items-center gap-1.5 transition active:scale-[0.98] no-underline"
          >
            <Plus className="w-4 h-4" />
            <span>Soạn đề mới</span>
          </a>
        </div>
      </div>

      {/* ─── 2. CALM QUICK ACTIONS BAR (ONE PRIMARY, QUIET SECONDARIES) ─── */}
      <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.08] rounded-[20px] p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_8px_24px_-10px_rgba(0,0,0,0.05)] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-xl">
          <h2 className="text-[17px] sm:text-[18px] font-semibold tracking-[-0.015em] text-[#1D1D1F] dark:text-[#F5F5F7]">
            Trung tâm điều hành khảo thí
          </h2>
          <p className="text-[13.5px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
            Import đề từ Word tự động nhận diện đáp án in đậm, phân quyền lớp học theo Gmail và quản lý trạm chạy thực hành OSCE.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <a
            href="/creator?view=bank"
            className="px-3.5 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-[#E8E8ED] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] font-medium text-[13px] flex items-center justify-center gap-1.5 transition no-underline"
          >
            <Folder className="w-4 h-4 text-[#0071E3] dark:text-[#0A84FF] shrink-0" />
            <span className="truncate">Kho ngân hàng</span>
          </a>

          <button
            onClick={() => onSwitchTab('classes')}
            className="px-3.5 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-[#E8E8ED] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] font-medium text-[13px] flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <School className="w-4 h-4 text-[#6E6E73] dark:text-[#98989D] shrink-0" />
            <span className="truncate">Quản lý lớp</span>
          </button>

          <Link
            href="/dynex"
            target="_blank"
            className="col-span-2 sm:col-span-1 px-3.5 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-[#E8E8ED] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] font-medium text-[13px] flex items-center justify-center gap-1.5 transition no-underline"
          >
            <Activity className="w-4 h-4 text-[#1E8E3E] dark:text-[#30D158] shrink-0" />
            <span className="truncate">DYNEX OSCE</span>
            <ExternalLink className="w-3 h-3 text-[#86868B] shrink-0" />
          </Link>
        </div>
      </div>

      {/* ─── 3. CLEAN KPI METRICS GRID (APPLE HEALTH / GOOGLE ANALYTICS) ─── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Quizzes */}
        <div
          onClick={() => onSwitchTab('quizzes')}
          className="bg-white dark:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.08] hover:border-black/[0.14] dark:hover:border-white/[0.16] rounded-[20px] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition cursor-pointer group flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                {isTeacher ? 'Đề thi của bạn' : 'Tổng kho đề thi'}
              </span>
              <FileText className="w-4 h-4 text-[#0071E3] dark:text-[#0A84FF]" />
            </div>
            <div className="text-[28px] font-semibold tracking-[-0.03em] text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums leading-none">
              {totalQuizzes}
              {isTeacher && <span className="text-[13px] font-normal text-[#86868B] ml-1">/{teacherLimit}</span>}
            </div>

            <div className="space-y-1.5 mt-4">
              <div className="flex items-center justify-between text-[11.5px] font-medium">
                <span className="text-[#1E8E3E] dark:text-[#30D158]">{activeQuizzes} đang mở</span>
                <span className="text-[#86868B]">{inactiveQuizzes} đã khóa</span>
              </div>
              <div className="w-full bg-black/[0.06] dark:bg-white/[0.08] h-1.5 rounded-full overflow-hidden">
                <div className="bg-[#1E8E3E] dark:bg-[#30D158] h-full rounded-full" style={{ width: `${activePercent}%` }} />
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-black/[0.05] dark:border-white/[0.06] flex items-center justify-between text-[12px] font-medium text-[#0071E3] dark:text-[#0A84FF]">
            <span>Mở kho đề</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>

        {/* KPI 2: Classes */}
        <div
          onClick={() => onSwitchTab('classes')}
          className="bg-white dark:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.08] hover:border-black/[0.14] dark:hover:border-white/[0.16] rounded-[20px] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition cursor-pointer group flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                {isTeacher ? 'Lớp phụ trách' : 'Lớp học & Học viên'}
              </span>
              <School className="w-4 h-4 text-[#6E6E73] dark:text-[#98989D]" />
            </div>
            <div className="text-[28px] font-semibold tracking-[-0.03em] text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums leading-none">
              {safeClasses.length}
              <span className="text-[13px] font-normal text-[#86868B] ml-1.5">lớp</span>
            </div>
            <p className="text-[12.5px] text-[#6E6E73] dark:text-[#98989D] mt-3 leading-relaxed">
              Đang quản lý <strong className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">{totalStudents}</strong> học viên qua danh sách Gmail.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-black/[0.05] dark:border-white/[0.06] flex items-center justify-between text-[12px] font-medium text-[#0071E3] dark:text-[#0A84FF]">
            <span>Phân quyền lớp</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>

        {/* KPI 3: DYNEX OSCE */}
        <Link
          href="/dynex"
          target="_blank"
          className="bg-white dark:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.08] hover:border-black/[0.14] dark:hover:border-white/[0.16] rounded-[20px] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition cursor-pointer group flex flex-col justify-between no-underline"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                Chuyên khoa Y học
              </span>
              <Activity className="w-4 h-4 text-[#1E8E3E] dark:text-[#30D158]" />
            </div>
            <div className="text-[20px] font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7] leading-snug">
              DYNEX OSCE
            </div>
            <p className="text-[12.5px] text-[#6E6E73] dark:text-[#98989D] mt-2 leading-relaxed">
              Ô che tiêu bản giải phẫu, chuông 20 giây chuyển trạm và thẻ nhớ Anki SM-2.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-black/[0.05] dark:border-white/[0.06] flex items-center justify-between text-[12px] font-medium text-[#0071E3] dark:text-[#0A84FF]">
            <span>Mở Studio DYNEX</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </div>
        </Link>

        {/* KPI 4: System & AI */}
        <div
          onClick={() => onSwitchTab('settings')}
          className="bg-white dark:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.08] hover:border-black/[0.14] dark:hover:border-white/[0.16] rounded-[20px] p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition cursor-pointer group flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                Cấu hình AI & Web
              </span>
              <Cpu className="w-4 h-4 text-[#6E6E73] dark:text-[#98989D]" />
            </div>
            <div className="text-[18px] font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7] truncate">
              {geminiModel}
            </div>
            <p className="text-[12.5px] text-[#6E6E73] dark:text-[#98989D] mt-2 leading-relaxed">
              Quản lý API Keys đa tầng, tài khoản và thông báo toàn hệ thống.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-black/[0.05] dark:border-white/[0.06] flex items-center justify-between text-[12px] font-medium text-[#0071E3] dark:text-[#0A84FF]">
            <span>Cài đặt</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>
      </div>

      {/* ─── 4. QUIZ EXPLORER (APPLE FINDER × GOOGLE WORKSPACE TABLE) ─── */}
      <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.08] rounded-[20px] p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_8px_24px_-10px_rgba(0,0,0,0.05)] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[18px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tracking-[-0.02em]">
                {isTeacher ? 'Kho đề thi của bạn' : 'Ngân hàng đề thi'}
              </h2>
              <span className="text-[12px] px-2 py-0.5 rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#98989D] font-medium tabular-nums">
                {filteredQuizzes.length}/{totalQuizzes}
              </span>
            </div>
            <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] mt-0.5">
              Tìm kiếm, bật/tắt trạng thái làm bài và chia sẻ link cho học viên.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* iOS Segmented View Mode */}
            <div className="dz-segmented flex items-center">
              <button
                onClick={() => setViewMode('cards')}
                className={`dz-segmented-item p-1.5 cursor-pointer ${
                  viewMode === 'cards' ? 'dz-segmented-item-active' : 'text-[#6E6E73] dark:text-[#98989D]'
                }`}
                title="Dạng lưới"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`dz-segmented-item p-1.5 cursor-pointer ${
                  viewMode === 'table' ? 'dz-segmented-item-active' : 'text-[#6E6E73] dark:text-[#98989D]'
                }`}
                title="Dạng bảng"
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            <a
              href="/creator?view=bank"
              className="px-3.5 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-[#E8E8ED] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] font-medium text-[13px] flex items-center gap-1.5 no-underline transition"
            >
              <Folder className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#0A84FF]" />
              <span>Ngân hàng câu hỏi</span>
            </a>

            <a
              href="/creator"
              className="px-4 py-2 rounded-full bg-[#0071E3] hover:bg-[#0077ED] dark:bg-[#0A84FF] text-white font-medium text-[13px] flex items-center gap-1.5 no-underline transition active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo đề mới</span>
            </a>
          </div>
        </div>

        {/* Search & Status Segmented Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#86868B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên đề thi, chuyên mục hoặc tác giả..."
              className="w-full pl-10 pr-8 py-2 bg-[#F2F2F7] dark:bg-[#2C2C2E] border border-transparent focus:bg-white dark:focus:bg-[#1C1C1E] focus:border-[#0071E3] dark:focus:border-[#0A84FF] focus:ring-3 focus:ring-[#0071E3]/15 rounded-xl text-[13.5px] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder-[#86868B] focus:outline-none transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          <div className="dz-segmented flex items-center shrink-0">
            <button
              onClick={() => setStatusFilter('all')}
              className={`dz-segmented-item px-3 py-1.5 text-[12.5px] font-medium cursor-pointer ${
                statusFilter === 'all' ? 'dz-segmented-item-active' : 'text-[#6E6E73] dark:text-[#98989D]'
              }`}
            >
              Tất cả ({totalQuizzes})
            </button>
            <button
              onClick={() => setStatusFilter('active')}
              className={`dz-segmented-item px-3 py-1.5 text-[12.5px] font-medium cursor-pointer ${
                statusFilter === 'active' ? 'dz-segmented-item-active' : 'text-[#6E6E73] dark:text-[#98989D]'
              }`}
            >
              Đang mở ({activeQuizzes})
            </button>
            <button
              onClick={() => setStatusFilter('inactive')}
              className={`dz-segmented-item px-3 py-1.5 text-[12.5px] font-medium cursor-pointer ${
                statusFilter === 'inactive' ? 'dz-segmented-item-active' : 'text-[#6E6E73] dark:text-[#98989D]'
              }`}
            >
              Đã khóa ({inactiveQuizzes})
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        {categories.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
            <button
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1 rounded-full text-[12px] font-medium whitespace-nowrap transition cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F]'
                  : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              Tất cả chuyên mục
            </button>
            {categories.map((cat, idx) => (
              <button
                key={idx}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-full text-[12px] font-medium whitespace-nowrap transition cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F]'
                    : 'bg-[#F2F2F7] dark:bg-[#2C2C2E] text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* Empty / Cards / Table */}
        {filteredQuizzes.length === 0 ? (
          <div className="p-12 text-center bg-[#F5F5F7] dark:bg-[#2C2C2E]/40 rounded-2xl space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-white dark:bg-[#2C2C2E] border border-black/[0.06] dark:border-white/[0.08] text-[#86868B] flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <h4 className="text-[15px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
              Không tìm thấy bài thi phù hợp
            </h4>
            <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] max-w-sm mx-auto">
              Thử đổi từ khóa tìm kiếm hoặc tạo bài thi mới ngay.
            </p>
            <div className="pt-1">
              <a
                href="/creator"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0071E3] hover:bg-[#0077ED] dark:bg-[#0A84FF] text-white font-medium text-[13px] no-underline"
              >
                <Plus className="w-4 h-4" />
                <span>Soạn đề ngay</span>
              </a>
            </div>
          </div>
        ) : viewMode === 'cards' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredQuizzes.map((quiz) => {
              const isActive = quiz.isActive !== false
              const qCount = quiz.questionsCount || quiz.questions?.length || 0

              return (
                <div
                  key={quiz.id}
                  className="rounded-2xl bg-[#F5F5F7]/70 dark:bg-[#2C2C2E]/50 hover:bg-white dark:hover:bg-[#2C2C2E] border border-black/[0.06] dark:border-white/[0.08] hover:border-black/[0.13] dark:hover:border-white/[0.16] p-4.5 flex flex-col justify-between transition-all duration-180 group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-black/[0.05] dark:bg-white/[0.08] text-[#424245] dark:text-[#AEAEB2] truncate">
                        {quiz.category || 'Chung'}
                      </span>

                      <button
                        onClick={() => onToggleQuizStatus(quiz.id, isActive)}
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium transition cursor-pointer shrink-0 ${
                          isActive
                            ? 'bg-[#1E8E3E]/10 dark:bg-[#30D158]/16 text-[#1E8E3E] dark:text-[#30D158]'
                            : 'bg-[#D93025]/10 dark:bg-[#FF453A]/16 text-[#D93025] dark:text-[#FF453A]'
                        }`}
                        title={isActive ? 'Bấm để khóa bài thi' : 'Bấm để mở bài thi'}
                      >
                        {isActive ? <CheckCircle2 className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                        <span>{isActive ? 'Đang mở' : 'Đã khóa'}</span>
                      </button>
                    </div>

                    <h3 className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] text-[15px] group-hover:text-[#0071E3] dark:group-hover:text-[#0A84FF] transition-colors line-clamp-2 leading-snug">
                      <a
                        href={`/?id=${quiz.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-inherit no-underline"
                      >
                        {quiz.title}
                      </a>
                    </h3>

                    <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#6E6E73] dark:text-[#98989D] mt-3 tabular-nums">
                      <span>{qCount} câu</span>
                      <span>·</span>
                      <span>{quiz.timeLimit || 15} phút</span>
                      <span>·</span>
                      <span>{formatTimeAgo(quiz.createdAt)}</span>
                    </div>

                    {quiz.author?.name && (
                      <p className="text-[11.5px] text-[#86868B] mt-1">
                        {quiz.author.name}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleCopyLink(quiz.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1C1C1E] hover:bg-[#0071E3]/10 dark:hover:bg-[#0A84FF]/15 text-[#1D1D1F] dark:text-[#F5F5F7] hover:text-[#0071E3] dark:hover:text-[#0A84FF] border border-black/[0.08] dark:border-white/[0.1] text-[12px] font-medium flex items-center gap-1 transition cursor-pointer"
                        title="Sao chép link làm bài"
                      >
                        {copiedId === quiz.id ? <Check className="w-3.5 h-3.5 text-[#1E8E3E] dark:text-[#30D158]" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedId === quiz.id ? 'Đã chép' : 'Link'}</span>
                      </button>

                      <a
                        href={`/?id=${quiz.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg bg-white dark:bg-[#1C1C1E] hover:bg-[#F2F2F7] dark:hover:bg-[#3A3A3C] text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] border border-black/[0.08] dark:border-white/[0.1] transition inline-flex items-center no-underline"
                        title="Làm thử bài thi"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>

                      <a
                        href={`/creator?id=${quiz.id}`}
                        className="p-1.5 rounded-lg bg-white dark:bg-[#1C1C1E] hover:bg-[#F2F2F7] dark:hover:bg-[#3A3A3C] text-[#6E6E73] dark:text-[#98989D] hover:text-[#0071E3] dark:hover:text-[#0A84FF] border border-black/[0.08] dark:border-white/[0.1] transition inline-flex items-center no-underline"
                        title="Chỉnh sửa đề thi"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </a>
                    </div>

                    {onDeleteQuiz && (
                      <button
                        onClick={() => {
                          if (confirm(`Bạn có chắc chắn muốn xóa bài thi "${quiz.title}" không?`)) {
                            onDeleteQuiz(quiz.id)
                          }
                        }}
                        className="p-1.5 rounded-lg text-[#86868B] hover:text-[#D93025] dark:hover:text-[#FF453A] hover:bg-[#D93025]/10 dark:hover:bg-[#FF453A]/15 transition cursor-pointer"
                        title="Xóa bài thi"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-black/[0.07] dark:border-white/[0.08]">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#F5F5F7] dark:bg-[#2C2C2E]/70 text-[#6E6E73] dark:text-[#98989D] font-medium text-[12px] border-b border-black/[0.06] dark:border-white/[0.08]">
                <tr>
                  <th className="py-3 px-4">Tên đề thi</th>
                  <th className="py-3 px-3 text-center">Chuyên mục</th>
                  <th className="py-3 px-3 text-center">Trạng thái</th>
                  <th className="py-3 px-3 text-center">Số câu</th>
                  <th className="py-3 px-3 text-center">Thời lượng</th>
                  <th className="py-3 px-3 text-right">Ngày tạo</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {filteredQuizzes.map((quiz) => {
                  const isActive = quiz.isActive !== false
                  const qCount = quiz.questionsCount || quiz.questions?.length || 0

                  return (
                    <tr key={quiz.id} className="hover:bg-[#F5F5F7]/70 dark:hover:bg-white/[0.03] transition-colors">
                      <td className="py-3 px-4 font-medium text-[#1D1D1F] dark:text-[#F5F5F7] max-w-xs truncate">
                        <a
                          href={`/?id=${quiz.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-inherit hover:text-[#0071E3] dark:hover:text-[#0A84FF] no-underline flex items-center gap-1.5"
                        >
                          <span className="truncate">{quiz.title}</span>
                          <ExternalLink className="w-3 h-3 text-[#86868B] shrink-0" />
                        </a>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2.5 py-0.5 rounded-full text-[11.5px] font-medium bg-black/[0.04] dark:bg-white/[0.07] text-[#6E6E73] dark:text-[#AEAEB2]">
                          {quiz.category || 'Chung'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => onToggleQuizStatus(quiz.id, isActive)}
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11.5px] font-medium transition cursor-pointer ${
                            isActive
                              ? 'bg-[#1E8E3E]/10 dark:bg-[#30D158]/16 text-[#1E8E3E] dark:text-[#30D158]'
                              : 'bg-[#D93025]/10 dark:bg-[#FF453A]/16 text-[#D93025] dark:text-[#FF453A]'
                          }`}
                        >
                          {isActive ? <CheckCircle2 className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                          <span>{isActive ? 'Mở' : 'Khóa'}</span>
                        </button>
                      </td>
                      <td className="py-3 px-3 text-center font-medium text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">
                        {qCount}
                      </td>
                      <td className="py-3 px-3 text-center text-[#6E6E73] dark:text-[#98989D] tabular-nums">
                        {quiz.timeLimit || 15}p
                      </td>
                      <td className="py-3 px-3 text-right text-[#86868B] text-[12px]">
                        {formatTimeAgo(quiz.createdAt)}
                      </td>
                      <td className="py-3 px-4 text-right space-x-1 whitespace-nowrap">
                        <button
                          onClick={() => handleCopyLink(quiz.id)}
                          className="p-1.5 rounded-lg hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-[#6E6E73] dark:text-[#98989D] hover:text-[#0071E3] transition cursor-pointer inline-flex items-center"
                          title="Sao chép link"
                        >
                          {copiedId === quiz.id ? <Check className="w-3.5 h-3.5 text-[#1E8E3E]" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        <a
                          href={`/creator?id=${quiz.id}`}
                          className="p-1.5 rounded-lg hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-[#6E6E73] dark:text-[#98989D] hover:text-[#0071E3] transition inline-flex items-center no-underline"
                          title="Sửa đề"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </a>
                        {onDeleteQuiz && (
                          <button
                            onClick={() => {
                              if (confirm(`Bạn có chắc chắn muốn xóa bài thi "${quiz.title}" không?`)) {
                                onDeleteQuiz(quiz.id)
                              }
                            }}
                            className="p-1.5 rounded-lg hover:bg-[#D93025]/10 text-[#86868B] hover:text-[#D93025] dark:hover:text-[#FF453A] transition cursor-pointer inline-flex items-center"
                            title="Xóa đề"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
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
