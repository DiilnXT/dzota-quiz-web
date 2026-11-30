'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  FileText,
  Settings,
  Sparkles,
  BookOpen,
  School,
  Shield,
  LogOut,
  Menu,
  X,
  Sun,
  Moon,
  User as UserIcon,
  MessageCircle,
  GraduationCap,
  Clock,
  Plus,
  Activity,
  ExternalLink,
  Folder,
} from 'lucide-react'
import { useTheme } from '../ThemeContext'

interface AdminNavClientProps {
  session: {
    id?: string
    username?: string
    name?: string
    email?: string
    avatar?: string
    phone?: string
    role?: string
  }
}

type ModalType = 'bank' | null

export default function AdminNavClient({ session }: AdminNavClientProps) {
  const pathname = usePathname()
  const { isDark, toggleTheme } = useTheme()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeModal, setActiveModal] = useState<ModalType>(null)

  const isDashboardActive = pathname === '/dashboard'
  const isCreatorActive = pathname.startsWith('/creator')

  const username = session.name || session.username || 'Người dùng'
  const email = session.email?.toLowerCase() || ''
  const isDuylni =
    session.username?.toLowerCase() === 'duylniedu' ||
    email === 'lenhatduy.vietnam@gmail.com'
  const role = session.role?.toUpperCase() || 'STUDENT'
  const isAdmin = isDuylni || role === 'ADMIN'
  const isStudent = !isAdmin && role === 'STUDENT'
  const isTeacher = !isAdmin && !isStudent

  const roleName = isAdmin
    ? 'Quản trị viên'
    : isTeacher
    ? 'Giáo viên'
    : 'Học sinh'

  const [activeTab, setActiveTab] = useState<string>(isStudent ? 'study' : 'dashboard')

  useEffect(() => {
    const handleTabChange = (e: any) => {
      if (e.detail) setActiveTab(e.detail)
    }
    window.addEventListener('dzota_tab_change', handleTabChange)

    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const tab = params.get('tab')
      if (tab) {
        setActiveTab(tab)
      }
    }

    return () => {
      window.removeEventListener('dzota_tab_change', handleTabChange)
    }
  }, [isStudent])

  const handleNavigateTab = (tab: string) => {
    setMobileMenuOpen(false)
    setActiveTab(tab)
    if (pathname === '/dashboard') {
      window.history.pushState({}, '', `/dashboard?tab=${tab}`)
      window.dispatchEvent(new CustomEvent('dzota_tab_change', { detail: tab }))
    } else {
      window.location.href = `/dashboard?tab=${tab}`
    }
  }

  const isStudyActive = isDashboardActive && activeTab === 'study'
  const isMistakesActive = isDashboardActive && activeTab === 'mistakes'
  const isHistoryActive = isDashboardActive && activeTab === 'history'
  const isDashboardItemActive = isDashboardActive && (activeTab === 'dashboard' || activeTab === 'overview')
  const isQuizzesActive = isDashboardActive && activeTab === 'quizzes'
  const isClassesActive = isDashboardActive && activeTab === 'classes'
  const isTeachersActive = isDashboardActive && activeTab === 'teachers'
  const isFriendsActive = isDashboardActive && activeTab === 'friends'
  const isSettingsActive = isDashboardActive && activeTab === 'settings'
  const isProfileActive = isDashboardActive && activeTab === 'profile'
  const isNotebookNDActive = pathname.startsWith('/notebook') || (isDashboardActive && activeTab === 'notebook_nd')

  // macOS / iPadOS Sidebar item style: calm tinted active pill instead of heavy solid block
  const getNavItemClass = (isActive: boolean) =>
    `w-full flex items-center gap-2.5 px-3 py-2 rounded-[10px] text-[13.5px] transition-all duration-150 text-left cursor-pointer ${
      isActive
        ? 'bg-[#0071E3]/10 dark:bg-[#0A84FF]/16 text-[#0071E3] dark:text-[#0A84FF] font-semibold'
        : 'text-[#424245] dark:text-[#AEAEB2] font-medium hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
    }`

  return (
    <>
      {/* ─── 1. MOBILE TOP NAVIGATION BAR (APPLE FROSTED GLASS) ─── */}
      <header className="md:hidden bg-white/80 dark:bg-[#1C1C1E]/85 backdrop-blur-xl border-b border-black/[0.07] dark:border-white/[0.08] px-3.5 py-2.5 flex items-center justify-between sticky top-0 z-30 transition-colors">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#424245] dark:text-[#AEAEB2] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
            aria-label="Mở Menu"
          >
            {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
          <button
            onClick={() => handleNavigateTab(isStudent ? 'study' : 'dashboard')}
            className="flex items-center gap-2 text-left cursor-pointer"
          >
            <div className="w-7 h-7 rounded-lg bg-white p-1 flex items-center justify-center border border-black/[0.08]">
              <img src="/logo-dzota.png" alt="Dzota" className="w-full h-full object-contain" />
            </div>
            <div>
              <span className="text-[14px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tracking-[-0.015em] block leading-tight">
                Dzota
              </span>
              <span className="text-[10px] text-[#86868B] font-medium block leading-tight">
                {roleName}
              </span>
            </div>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={toggleTheme}
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#6E6E73] dark:text-[#98989D] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
            title={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>

          {!isStudent && (
            <a
              href="/creator"
              className="px-3 py-1.5 rounded-full bg-[#0071E3] hover:bg-[#0077ED] dark:bg-[#0A84FF] text-white font-medium text-[12px] flex items-center gap-1 active:scale-95 transition-all no-underline"
            >
              <Plus size={13} />
              <span>Tạo đề</span>
            </a>
          )}

          <div className="w-7 h-7 rounded-full bg-[#0071E3]/12 dark:bg-[#0A84FF]/20 text-[#0071E3] dark:text-[#0A84FF] font-semibold text-[12px] flex items-center justify-center">
            {username.charAt(0).toUpperCase()}
          </div>
        </div>
      </header>

      {/* ─── 2. MOBILE DRAWER OVERLAY ─── */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/35 backdrop-blur-[2px] z-50 md:hidden animate-fade-in"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* ─── 3. MACOS / IPADOS SIDEBAR ─── */}
      <aside
        className={`w-68 bg-white/95 dark:bg-[#1C1C1E]/95 backdrop-blur-xl border-r border-black/[0.07] dark:border-white/[0.08] flex flex-col fixed inset-y-0 left-0 z-50 transition-transform duration-250 ease-out md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-black/[0.06] dark:border-white/[0.07] shrink-0">
          <button
            onClick={() => handleNavigateTab(isStudent ? 'study' : 'dashboard')}
            className="flex items-center gap-2.5 group text-left cursor-pointer"
          >
            <div className="w-8 h-8 rounded-[10px] bg-white p-1 flex items-center justify-center border border-black/[0.08] shadow-2xs">
              <img src="/logo-dzota.png" alt="Dzota" className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[15px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tracking-[-0.02em] leading-none">
                  Dzota
                </span>
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-black/[0.05] dark:bg-white/[0.08] text-[#6E6E73] dark:text-[#98989D]">
                  {roleName}
                </span>
              </div>
              <span className="text-[11px] text-[#86868B] font-normal block leading-tight mt-0.5">
                {isStudent ? 'Không gian học tập' : 'Quản trị khảo thí'}
              </span>
            </div>
          </button>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] cursor-pointer"
          >
            <X size={17} />
          </button>
        </div>

        {/* Navigation Groups */}
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-5">
          {/* Section 1 */}
          <div>
            <h3 className="px-3 text-[11px] font-medium text-[#86868B] mb-1.5">
              {isStudent ? 'Góc học tập' : 'Tổng quan'}
            </h3>
            <div className="space-y-0.5">
              {isStudent ? (
                <>
                  <button
                    onClick={() => handleNavigateTab('study')}
                    className={getNavItemClass(isStudyActive)}
                  >
                    <GraduationCap size={16} />
                    <span>Học tập & Đề thi</span>
                  </button>

                  <button
                    onClick={() => handleNavigateTab('mistakes')}
                    className={getNavItemClass(isMistakesActive)}
                  >
                    <Sparkles size={16} />
                    <span>Sổ tay lỗi sai</span>
                  </button>

                  <Link
                    href="/notebook"
                    onClick={() => setMobileMenuOpen(false)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-[13.5px] transition-all duration-150 text-left cursor-pointer no-underline ${
                      isNotebookNDActive
                        ? 'bg-[#0071E3]/10 dark:bg-[#0A84FF]/16 text-[#0071E3] dark:text-[#0A84FF] font-semibold'
                        : 'text-[#424245] dark:text-[#AEAEB2] font-medium hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <BookOpen size={16} />
                      <span>NoteBook ND</span>
                    </div>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-md font-medium bg-black/[0.05] dark:bg-white/[0.08] text-[#6E6E73] dark:text-[#98989D]">
                      AI
                    </span>
                  </Link>

                  <Link
                    href="/dynex"
                    target="_blank"
                    onClick={() => setMobileMenuOpen(false)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-[13.5px] font-medium text-[#424245] dark:text-[#AEAEB2] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-all text-left cursor-pointer no-underline group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Activity size={16} className="shrink-0 text-[#1E8E3E] dark:text-[#30D158]" />
                      <span className="truncate">Giải Phẫu OSCE</span>
                    </div>
                    <ExternalLink size={13} className="text-[#86868B] shrink-0" />
                  </Link>

                  <button
                    onClick={() => handleNavigateTab('history')}
                    className={getNavItemClass(isHistoryActive)}
                  >
                    <Clock size={16} />
                    <span>Lịch sử làm bài</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => handleNavigateTab('dashboard')}
                    className={getNavItemClass(isDashboardItemActive)}
                  >
                    <LayoutDashboard size={16} />
                    <span>Bảng điều khiển</span>
                  </button>

                  <button
                    onClick={() => handleNavigateTab('mistakes')}
                    className={getNavItemClass(isMistakesActive)}
                  >
                    <Sparkles size={16} />
                    <span>Sổ tay lỗi sai</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Section 2: Quản lý hệ thống */}
          {!isStudent && (
            <div>
              <h3 className="px-3 text-[11px] font-medium text-[#86868B] mb-1.5">
                Quản lý
              </h3>
              <div className="space-y-0.5">
                <button
                  onClick={() => handleNavigateTab('quizzes')}
                  className={getNavItemClass(isQuizzesActive)}
                >
                  <FileText size={16} />
                  <span>{isTeacher ? 'Đề thi của tôi' : 'Kho bài thi'}</span>
                </button>

                <a
                  href="/creator?view=bank"
                  className="w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-[13.5px] font-medium text-[#424245] dark:text-[#AEAEB2] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-all text-left cursor-pointer no-underline"
                >
                  <div className="flex items-center gap-2.5">
                    <Folder size={16} />
                    <span>Ngân hàng câu hỏi</span>
                  </div>
                </a>

                <button
                  onClick={() => handleNavigateTab('classes')}
                  className={getNavItemClass(isClassesActive)}
                >
                  <School size={16} />
                  <span>Lớp học & Học sinh</span>
                </button>

                <button
                  onClick={() => handleNavigateTab('friends')}
                  className={getNavItemClass(isFriendsActive)}
                >
                  <MessageCircle size={16} />
                  <span>Trao đổi giảng viên</span>
                </button>

                {isAdmin && (
                  <button
                    onClick={() => handleNavigateTab('teachers')}
                    className={getNavItemClass(isTeachersActive)}
                  >
                    <Shield size={16} />
                    <span>Người dùng & Quyền</span>
                  </button>
                )}

                {isAdmin && (
                  <button
                    onClick={() => handleNavigateTab('settings')}
                    className={getNavItemClass(isSettingsActive)}
                  >
                    <Settings size={16} />
                    <span>Cài đặt hệ thống</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Section 3: Học cụ & Chuyên khoa */}
          {!isStudent && (
            <div>
              <h3 className="px-3 text-[11px] font-medium text-[#86868B] mb-1.5">
                Học cụ chuyên môn
              </h3>
              <div className="space-y-0.5">
                <a
                  href="/creator"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3 py-2 rounded-[10px] text-[13.5px] transition-all duration-150 no-underline ${
                    isCreatorActive
                      ? 'bg-[#0071E3]/10 dark:bg-[#0A84FF]/16 text-[#0071E3] dark:text-[#0A84FF] font-semibold'
                      : 'text-[#424245] dark:text-[#AEAEB2] font-medium hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Plus size={16} />
                    <span>Soạn đề thi mới</span>
                  </div>
                </a>

                <Link
                  href="/notebook"
                  onClick={() => setMobileMenuOpen(false)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-[13.5px] transition-all duration-150 text-left cursor-pointer no-underline ${
                    isNotebookNDActive
                      ? 'bg-[#0071E3]/10 dark:bg-[#0A84FF]/16 text-[#0071E3] dark:text-[#0A84FF] font-semibold'
                      : 'text-[#424245] dark:text-[#AEAEB2] font-medium hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <BookOpen size={16} />
                    <span>NoteBook ND</span>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-md font-medium bg-black/[0.05] dark:bg-white/[0.08] text-[#6E6E73] dark:text-[#98989D]">
                    AI
                  </span>
                </Link>

                <Link
                  href="/dynex"
                  target="_blank"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-[13.5px] font-medium text-[#424245] dark:text-[#AEAEB2] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-all text-left cursor-pointer no-underline"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Activity size={16} className="shrink-0 text-[#1E8E3E] dark:text-[#30D158]" />
                    <span className="truncate">Giải Phẫu DYNEX</span>
                  </div>
                  <ExternalLink size={13} className="text-[#86868B] shrink-0" />
                </Link>

                <Link
                  href="/duocly"
                  target="_blank"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-[10px] text-[13.5px] font-medium text-[#424245] dark:text-[#AEAEB2] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-all text-left cursor-pointer no-underline"
                >
                  <div className="flex items-center gap-2.5">
                    <Shield size={16} className="text-[#0071E3] dark:text-[#0A84FF]" />
                    <span>Dược lý lâm sàng</span>
                  </div>
                  <span className="text-[10px] font-medium text-[#86868B] tabular-nums">423+</span>
                </Link>
              </div>
            </div>
          )}

          {/* Section 4: Tài khoản */}
          <div>
            <h3 className="px-3 text-[11px] font-medium text-[#86868B] mb-1.5">
              Cá nhân
            </h3>
            <div className="space-y-0.5">
              <button
                onClick={() => handleNavigateTab('profile')}
                className={getNavItemClass(isProfileActive)}
              >
                <UserIcon size={16} />
                <span>Hồ sơ & Zalo</span>
              </button>
            </div>
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-black/[0.06] dark:border-white/[0.07] shrink-0 space-y-2">
          <div className="flex items-center justify-between p-2 rounded-xl bg-[#F5F5F7] dark:bg-[#2C2C2E]">
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-8 h-8 rounded-full bg-[#0071E3] dark:bg-[#0A84FF] text-white flex items-center justify-center font-semibold text-[12px] shrink-0">
                {username.charAt(0).toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <div className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] text-[12.5px] truncate leading-tight">
                  {username}
                </div>
                <div className="text-[11px] text-[#6E6E73] dark:text-[#98989D] truncate leading-tight mt-0.5">
                  {roleName}
                </div>
              </div>
            </div>

            <button
              onClick={toggleTheme}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
              title={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            >
              {isDark ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <a
              href="/"
              className="w-full flex items-center justify-center gap-1.5 py-1.5 text-[12px] font-medium text-[#424245] dark:text-[#AEAEB2] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] rounded-lg transition no-underline border border-black/[0.07] dark:border-white/[0.08]"
            >
              <ExternalLink size={12} />
              <span>Trang chủ</span>
            </a>
            <form action="/api/auth/logout" method="POST">
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-1.5 py-1.5 text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D] hover:text-[#D93025] dark:hover:text-[#FF453A] hover:bg-[#D93025]/[0.06] dark:hover:bg-[#FF453A]/10 rounded-lg transition cursor-pointer border border-black/[0.07] dark:border-white/[0.08]"
              >
                <LogOut size={12} />
                <span>Đăng xuất</span>
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* ─── 4. NATIVE IOS TRANSLUCENT BOTTOM TAB BAR (MOBILE) ─── */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white/85 dark:bg-[#1C1C1E]/88 backdrop-blur-xl border-t border-black/[0.07] dark:border-white/[0.08] z-40 px-2 pt-1.5 pb-[max(0.35rem,env(safe-area-inset-bottom))] flex items-center justify-around">
        {isStudent ? (
          <>
            <button
              onClick={() => handleNavigateTab('study')}
              className={`flex flex-col items-center justify-center py-0.5 px-2.5 transition cursor-pointer ${
                isStudyActive
                  ? 'text-[#0071E3] dark:text-[#0A84FF] font-semibold'
                  : 'text-[#86868B] font-medium'
              }`}
            >
              <GraduationCap size={19} strokeWidth={isStudyActive ? 2.2 : 1.7} />
              <span className="text-[10px] mt-0.5">Học tập</span>
            </button>

            <button
              onClick={() => handleNavigateTab('mistakes')}
              className={`flex flex-col items-center justify-center py-0.5 px-2.5 transition cursor-pointer ${
                isMistakesActive
                  ? 'text-[#0071E3] dark:text-[#0A84FF] font-semibold'
                  : 'text-[#86868B] font-medium'
              }`}
            >
              <Sparkles size={19} strokeWidth={isMistakesActive ? 2.2 : 1.7} />
              <span className="text-[10px] mt-0.5">Lỗi sai</span>
            </button>

            <Link
              href="/notebook"
              className={`flex flex-col items-center justify-center py-0.5 px-2.5 transition no-underline ${
                isNotebookNDActive
                  ? 'text-[#0071E3] dark:text-[#0A84FF] font-semibold'
                  : 'text-[#86868B] font-medium'
              }`}
            >
              <BookOpen size={19} strokeWidth={isNotebookNDActive ? 2.2 : 1.7} />
              <span className="text-[10px] mt-0.5">NoteBook</span>
            </Link>

            <button
              onClick={() => handleNavigateTab('history')}
              className={`flex flex-col items-center justify-center py-0.5 px-2.5 transition cursor-pointer ${
                isHistoryActive
                  ? 'text-[#0071E3] dark:text-[#0A84FF] font-semibold'
                  : 'text-[#86868B] font-medium'
              }`}
            >
              <Clock size={19} strokeWidth={isHistoryActive ? 2.2 : 1.7} />
              <span className="text-[10px] mt-0.5">Lịch sử</span>
            </button>

            <button
              onClick={() => handleNavigateTab('profile')}
              className={`flex flex-col items-center justify-center py-0.5 px-2.5 transition cursor-pointer ${
                isProfileActive
                  ? 'text-[#0071E3] dark:text-[#0A84FF] font-semibold'
                  : 'text-[#86868B] font-medium'
              }`}
            >
              <UserIcon size={19} strokeWidth={isProfileActive ? 2.2 : 1.7} />
              <span className="text-[10px] mt-0.5">Cá nhân</span>
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => handleNavigateTab('dashboard')}
              className={`flex flex-col items-center justify-center py-0.5 px-2.5 transition cursor-pointer ${
                isDashboardItemActive
                  ? 'text-[#0071E3] dark:text-[#0A84FF] font-semibold'
                  : 'text-[#86868B] font-medium'
              }`}
            >
              <LayoutDashboard size={19} strokeWidth={isDashboardItemActive ? 2.2 : 1.7} />
              <span className="text-[10px] mt-0.5">Tổng quan</span>
            </button>

            <button
              onClick={() => handleNavigateTab('quizzes')}
              className={`flex flex-col items-center justify-center py-0.5 px-2.5 transition cursor-pointer ${
                isQuizzesActive
                  ? 'text-[#0071E3] dark:text-[#0A84FF] font-semibold'
                  : 'text-[#86868B] font-medium'
              }`}
            >
              <FileText size={19} strokeWidth={isQuizzesActive ? 2.2 : 1.7} />
              <span className="text-[10px] mt-0.5">Đề thi</span>
            </button>

            <button
              onClick={() => handleNavigateTab('classes')}
              className={`flex flex-col items-center justify-center py-0.5 px-2.5 transition cursor-pointer ${
                isClassesActive
                  ? 'text-[#0071E3] dark:text-[#0A84FF] font-semibold'
                  : 'text-[#86868B] font-medium'
              }`}
            >
              <School size={19} strokeWidth={isClassesActive ? 2.2 : 1.7} />
              <span className="text-[10px] mt-0.5">Lớp học</span>
            </button>

            <button
              onClick={() => handleNavigateTab('friends')}
              className={`flex flex-col items-center justify-center py-0.5 px-2.5 transition cursor-pointer ${
                isFriendsActive
                  ? 'text-[#0071E3] dark:text-[#0A84FF] font-semibold'
                  : 'text-[#86868B] font-medium'
              }`}
            >
              <MessageCircle size={19} strokeWidth={isFriendsActive ? 2.2 : 1.7} />
              <span className="text-[10px] mt-0.5">Trao đổi</span>
            </button>

            <button
              onClick={() => setMobileMenuOpen(true)}
              className="flex flex-col items-center justify-center py-0.5 px-2.5 text-[#86868B] font-medium transition cursor-pointer"
            >
              <Menu size={19} strokeWidth={1.7} />
              <span className="text-[10px] mt-0.5">Thêm</span>
            </button>
          </>
        )}
      </nav>

      {/* ─── 5. MODAL NGÂN HÀNG CÂU HỎI ─── */}
      {activeModal === 'bank' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-[#1C1C1E] rounded-[22px] max-w-lg w-full p-6 border border-black/[0.08] dark:border-white/[0.1] shadow-2xl relative max-h-[90vh] overflow-y-auto animate-pop-in">
            <div className="flex items-center justify-between pb-4 border-b border-black/[0.06] dark:border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#0071E3]/10 dark:bg-[#0A84FF]/15 text-[#0071E3] dark:text-[#0A84FF] flex items-center justify-center">
                  <BookOpen size={18} />
                </div>
                <div>
                  <h3 className="font-semibold text-[15px] text-[#1D1D1F] dark:text-[#F5F5F7]">
                    Ngân hàng câu hỏi tự động
                  </h3>
                  <p className="text-[12px] text-[#86868B]">Dzota Admin</p>
                </div>
              </div>
              <button
                onClick={() => setActiveModal(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
              >
                <X size={17} />
              </button>
            </div>

            <div className="py-4 text-[13.5px] text-[#424245] dark:text-[#AEAEB2] space-y-4">
              <div className="p-3.5 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-xl text-[13px]">
                Ngân hàng câu hỏi cho phép import hàng trăm câu hỏi và tự động bốc ngẫu nhiên theo từng lần thi.
              </div>
              <a
                href="/creator?view=bank"
                onClick={() => setActiveModal(null)}
                className="block text-center py-2.5 bg-[#0071E3] hover:bg-[#0077ED] dark:bg-[#0A84FF] text-white font-medium text-[13px] rounded-xl transition-colors no-underline"
              >
                Mở thư viện ngân hàng đề →
              </a>
            </div>

            <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex justify-end">
              <button
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 bg-[#F2F2F7] dark:bg-[#2C2C2E] hover:bg-[#E5E5EA] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] font-medium text-[13px] rounded-xl transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
