'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  Layers,
  BookOpen,
  Award,
  Settings,
  Volume2,
  VolumeX,
  ShieldCheck,
  Timer,
  LogIn,
  ArrowLeft,
  ExternalLink,
  GraduationCap,
  Users,
  FileText,
} from 'lucide-react'
import { soundService } from '../services/soundService'

interface HeaderProps {
  currentTab: string
  setCurrentTab: (tab: any) => void
  onOpenSettings: () => void
  geminiModel?: string
  hasApiKey?: boolean
  currentUser?: any
  onOpenLogin: () => void
  onOpenCreateModal?: () => void
  isEmbedded?: boolean
  isExamCandidateMode?: boolean
  examTitle?: string
  onExitExam?: () => void
}

export default function Header({
  currentTab,
  setCurrentTab,
  onOpenSettings,
  geminiModel,
  hasApiKey,
  currentUser,
  onOpenLogin,
  isEmbedded = false,
  isExamCandidateMode = false,
  examTitle,
  onExitExam,
}: HeaderProps) {
  const [muted, setMuted] = useState(false)

  const toggleMute = () => {
    const nextState = !muted
    setMuted(nextState)
    soundService.muted = nextState
  }

  return (
    <header className="sticky top-0 z-50 bg-[#1C1C1E]/88 backdrop-blur-xl border-b border-white/[0.08]">
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-2.5">
          {/* Brand & Back */}
          <div className="flex items-center gap-2.5 shrink-0">
            {isEmbedded ? (
              <Link
                href="/dynex"
                target="_blank"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#0A84FF] hover:bg-white/[0.08] transition shrink-0"
                title="Mở DYNEX toàn màn hình"
              >
                <ExternalLink size={17} />
              </Link>
            ) : (
              <Link
                href="/dashboard"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#98989D] hover:text-[#F5F5F7] hover:bg-white/[0.08] transition shrink-0"
                title="Quay lại Bảng điều khiển Dzota"
              >
                <ArrowLeft size={17} />
              </Link>
            )}

            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-[10px] bg-[#0A84FF]/16 border border-[#0A84FF]/30 flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4 sm:w-5 sm:h-5 text-[#0A84FF]" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-[16px] sm:text-[18px] font-semibold tracking-[-0.025em] text-[#F5F5F7]">
                  DYNEX
                </span>
                <span className="text-[10.5px] px-2 py-0.5 rounded-full font-medium bg-white/[0.07] text-[#AEAEB2]">
                  OSCE Y Khoa
                </span>
              </div>
              <p className="text-[11px] text-[#86868B] hidden md:block leading-tight">
                Giải phẫu & Chạy trạm lâm sàng
              </p>
            </div>
          </div>

          {/* Center Navigation: Apple Pro Dark Segmented Control */}
          {isExamCandidateMode ? (
            <div className="flex items-center gap-2 overflow-x-auto max-w-[65vw] sm:max-w-none scrollbar-none py-1">
              <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FF453A]/15 border border-[#FF453A]/35 shrink-0">
                <Timer className="w-3.5 h-3.5 text-[#FF453A] shrink-0" />
                <span className="text-[12px] font-semibold text-[#F5F5F7] truncate max-w-[160px] sm:max-w-sm">
                  {examTitle || 'Phòng thi chạy trạm OSCE'}
                </span>
              </div>

              <button
                type="button"
                onClick={onExitExam}
                className="px-3 py-1.5 rounded-full bg-[#2C2C2E] hover:bg-[#3A3A3C] text-[#F5F5F7] text-[12px] font-medium flex items-center gap-1.5 shrink-0 transition cursor-pointer"
              >
                <GraduationCap className="w-3.5 h-3.5 text-[#0A84FF]" />
                <span>Góc học tập</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onExitExam?.()
                  setCurrentTab('exams')
                }}
                className="px-3 py-1.5 rounded-full bg-[#2C2C2E] hover:bg-[#3A3A3C] text-[#AEAEB2] hover:text-[#F5F5F7] text-[12px] font-medium flex items-center gap-1.5 shrink-0 transition cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Kho đề</span>
              </button>

              {(currentUser?.role === 'ADMIN' || currentUser?.email === 'lenhatduy.vietnam@gmail.com') && (
                <button
                  type="button"
                  onClick={() => {
                    onExitExam?.()
                    setCurrentTab('admin')
                  }}
                  className="px-3 py-1.5 rounded-full bg-[#0A84FF]/16 hover:bg-[#0A84FF]/25 text-[#0A84FF] text-[12px] font-medium flex items-center gap-1.5 shrink-0 transition cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>Studio</span>
                </button>
              )}
            </div>
          ) : (
            <nav className="hidden md:flex items-center gap-0.5 bg-[#2C2C2E]/90 p-1 rounded-xl border border-white/[0.06] overflow-x-auto scrollbar-none">
              <button
                onClick={() => setCurrentTab('learn')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-[12.5px] font-medium transition cursor-pointer whitespace-nowrap ${
                  currentTab === 'learn'
                    ? 'bg-[#3A3A3C] text-[#F5F5F7] shadow-xs'
                    : 'text-[#98989D] hover:text-[#F5F5F7]'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Học tập</span>
              </button>

              <button
                onClick={() => setCurrentTab('flashcard')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-[12.5px] font-medium transition cursor-pointer whitespace-nowrap ${
                  currentTab === 'flashcard'
                    ? 'bg-[#3A3A3C] text-[#F5F5F7] shadow-xs'
                    : 'text-[#98989D] hover:text-[#F5F5F7]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Flashcard</span>
              </button>

              <button
                onClick={() => setCurrentTab('exam')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-[12.5px] font-semibold transition cursor-pointer whitespace-nowrap ${
                  currentTab === 'exam'
                    ? 'bg-[#FF453A] text-white'
                    : 'text-[#FF453A] hover:bg-[#FF453A]/12'
                }`}
              >
                <Timer className="w-3.5 h-3.5" />
                <span>Thi chạy trạm</span>
              </button>

              <button
                onClick={() => setCurrentTab('exams')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-[12.5px] font-medium transition cursor-pointer whitespace-nowrap ${
                  currentTab === 'exams'
                    ? 'bg-[#3A3A3C] text-[#F5F5F7] shadow-xs'
                    : 'text-[#98989D] hover:text-[#F5F5F7]'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Kho đề</span>
              </button>

              <button
                onClick={() => setCurrentTab('classes')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-[12.5px] font-medium transition cursor-pointer whitespace-nowrap ${
                  currentTab === 'classes'
                    ? 'bg-[#3A3A3C] text-[#F5F5F7] shadow-xs'
                    : 'text-[#98989D] hover:text-[#F5F5F7]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Lớp học</span>
              </button>

              <button
                onClick={() => setCurrentTab('admin')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-[12.5px] font-medium transition cursor-pointer whitespace-nowrap ${
                  currentTab === 'admin'
                    ? 'bg-[#3A3A3C] text-[#F5F5F7] shadow-xs'
                    : 'text-[#98989D] hover:text-[#F5F5F7]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Soạn đề</span>
              </button>

              <button
                onClick={() => setCurrentTab('history')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-[12.5px] font-medium transition cursor-pointer whitespace-nowrap ${
                  currentTab === 'history'
                    ? 'bg-[#3A3A3C] text-[#F5F5F7] shadow-xs'
                    : 'text-[#98989D] hover:text-[#F5F5F7]'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Bảng điểm</span>
              </button>
            </nav>
          )}

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            {isExamCandidateMode ? (
              <>
                <button
                  onClick={toggleMute}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer ${
                    muted
                      ? 'bg-[#FF453A]/15 text-[#FF453A]'
                      : 'bg-[#2C2C2E] text-[#AEAEB2] hover:text-[#F5F5F7]'
                  }`}
                  title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>

                {onExitExam && (
                  <button
                    onClick={onExitExam}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2C2C2E] hover:bg-[#FF453A]/15 text-[#F5F5F7] hover:text-[#FF453A] text-[12px] font-medium transition cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Thoát</span>
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  onClick={toggleMute}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer ${
                    muted
                      ? 'bg-[#FF453A]/15 text-[#FF453A]'
                      : 'bg-[#2C2C2E] text-[#AEAEB2] hover:text-[#F5F5F7]'
                  }`}
                  title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>

                <button
                  onClick={onOpenSettings}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer ${
                    hasApiKey
                      ? 'bg-[#0A84FF]/16 text-[#0A84FF]'
                      : 'bg-[#2C2C2E] text-[#AEAEB2] hover:text-[#F5F5F7]'
                  }`}
                  title={hasApiKey ? `Gemini Vision: ${geminiModel || 'Sẵn sàng'}` : 'Cài đặt API Key'}
                >
                  <Settings className="w-4 h-4" />
                </button>

                <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2C2C2E] text-[12px]">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#30D158]" />
                  <span className="text-[#98989D]">Nhật Duy</span>
                </div>

                {currentUser?.isLoggedIn ? (
                  <div
                    onClick={onOpenLogin}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#2C2C2E] hover:bg-[#3A3A3C] cursor-pointer transition"
                    title={`Đang đăng nhập: ${currentUser.email} (${currentUser.role})`}
                  >
                    <div className="w-5 h-5 rounded-full bg-[#0A84FF] text-white font-semibold text-[10px] flex items-center justify-center">
                      {currentUser.name?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                    <span className="text-[12px] font-medium text-[#F5F5F7] hidden lg:inline max-w-[90px] truncate">
                      {currentUser.name}
                    </span>
                  </div>
                ) : (
                  <button
                    onClick={onOpenLogin}
                    className="px-3.5 py-1.5 rounded-full bg-[#0A84FF] hover:bg-[#3399FF] text-white text-[12px] font-medium flex items-center gap-1 cursor-pointer active:scale-95 transition"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Đăng nhập</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Mobile Sub-Header Tab Bar */}
        {!isExamCandidateMode && (
          <div className="md:hidden pb-2.5 -mx-1 px-1 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {[
              { id: 'learn', label: 'Học tập' },
              { id: 'flashcard', label: 'Flashcard' },
              { id: 'exam', label: 'Thi chạy trạm' },
              { id: 'exams', label: 'Kho đề' },
              { id: 'classes', label: 'Lớp học' },
              { id: 'history', label: 'Bảng điểm' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setCurrentTab(t.id)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition ${
                  currentTab === t.id
                    ? t.id === 'exam'
                      ? 'bg-[#FF453A] text-white'
                      : 'bg-[#0A84FF] text-white'
                    : 'bg-[#2C2C2E] text-[#AEAEB2]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </header>
  )
}
