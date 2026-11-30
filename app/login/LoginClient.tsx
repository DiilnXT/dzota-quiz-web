'use client'

import React, { useState, useEffect, useRef } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
  BookOpen,
  Activity,
  AlertCircle,
  Loader2,
  Sun,
  Moon,
  Layers,
} from 'lucide-react'
import { useTheme } from '../ThemeContext'

declare global {
  interface Window {
    google?: any
  }
}

export default function LoginClient() {
  const { isDark, toggleTheme } = useTheme()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const googleBtnRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('tab') === 'register' || params.get('mode') === 'register') {
      setMode('register')
    }

    let cancelled = false
    let attempts = 0

    const setupGoogle = async () => {
      try {
        const res = await fetch('/api/auth/google-config')
        const data = await res.json()
        const clientId = data?.clientId
        if (!clientId) return

        const tryRender = () => {
          if (cancelled) return
          if (window.google?.accounts?.id && googleBtnRef.current) {
            window.google.accounts.id.initialize({
              client_id: clientId,
              callback: handleGoogleCallback,
              auto_select: false,
            })
            googleBtnRef.current.innerHTML = ''
            const btnWidth = Math.max(220, Math.min(window.innerWidth - 72, 340))
            window.google.accounts.id.renderButton(googleBtnRef.current, {
              theme: isDark ? 'filled_black' : 'outline',
              size: 'large',
              shape: 'pill',
              width: btnWidth,
              text: 'continue_with',
            })
          } else if (attempts < 25) {
            attempts += 1
            setTimeout(tryRender, 250)
          }
        }
        tryRender()
      } catch {}
    }

    setupGoogle()
    return () => {
      cancelled = true
    }
  }, [isDark])

  const handleGoogleCallback = async (response: any) => {
    if (!response?.credential) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credential: response.credential }),
      })
      const data = await res.json()
      if (res.ok && data.success) {
        setSuccessMsg('Xác thực Google thành công. Đang chuyển vào Bàn học Dzota...')
        const nextUrl = new URLSearchParams(window.location.search).get('next') || '/dashboard'
        window.location.href = nextUrl
      } else {
        setError(data.error || 'Đăng nhập Google không thành công.')
        setLoading(false)
      }
    } catch {
      setError('Không thể kết nối máy chủ. Vui lòng thử lại.')
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccessMsg(null)
    setLoading(true)

    try {
      const payload =
        mode === 'register'
          ? { action: 'register', username: username.trim(), password, name: name.trim() }
          : { username: username.trim(), password }

      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json()

      if (res.ok && data.success) {
        setSuccessMsg(
          mode === 'register'
            ? 'Tạo tài khoản thành công. Đang mở không gian học tập...'
            : 'Đăng nhập thành công. Đang chuyển vào Bàn học...'
        )
        const nextUrl = new URLSearchParams(window.location.search).get('next') || '/dashboard'
        window.location.href = nextUrl
      } else {
        setError(data.error || 'Thông tin xác thực chưa chính xác.')
        setLoading(false)
      }
    } catch {
      setError('Lỗi kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F5F7] dark:bg-[#111113] text-[#1D1D1F] dark:text-[#F5F5F7] flex flex-col lg:flex-row transition-colors duration-200">
      {/* Left Editorial Column (Desktop) */}
      <div className="hidden lg:flex lg:w-[48%] flex-col justify-between p-12 xl:p-16 bg-white dark:bg-[#1C1C1E] border-r border-black/[0.06] dark:border-white/[0.08]">
        <div className="flex items-center justify-between">
          <a href="/" className="inline-flex items-center gap-2.5 no-underline group">
            <div className="w-9 h-9 rounded-[11px] bg-white p-1.5 border border-black/[0.08] shadow-2xs flex items-center justify-center">
              <img src="/logo-dzota.png" alt="Dzota" className="w-full h-full object-contain" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[17px] font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                Dzota
              </span>
              <span className="text-[12px] font-medium text-[#86868B]">Academy</span>
            </div>
          </a>

          <a
            href="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-medium text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition no-underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Trang chủ</span>
          </a>
        </div>

        <div className="max-w-md space-y-7 my-auto py-8">
          <div className="space-y-3">
            <p className="text-[13px] font-semibold text-[#0071E3] dark:text-[#0A84FF]">
              Một tài khoản cho toàn hệ sinh thái
            </p>
            <h1 className="text-[36px] xl:text-[40px] font-semibold tracking-[-0.03em] text-[#1D1D1F] dark:text-[#F5F5F7] leading-[1.12]">
              Không gian học tập tập trung và chuẩn xác.
            </h1>
            <p className="text-[15px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
              Đồng bộ lịch sử bài thi, sổ tay lỗi sai, trợ lý giáo trình NoteBook ND, 423+ hoạt chất Dược lý và phòng chạy trạm OSCE.
            </p>
          </div>

          <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08] border-y border-black/[0.06] dark:border-white/[0.08]">
            <div className="py-4 flex items-start gap-3.5">
              <div className="w-8 h-8 rounded-lg bg-[#0071E3]/10 dark:bg-[#0A84FF]/15 text-[#0071E3] dark:text-[#0A84FF] flex items-center justify-center shrink-0 mt-0.5">
                <BookOpen className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[14px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">Khảo thí & Ngân hàng đề</div>
                <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] mt-0.5">
                  Import đề Word tự động nhận đáp án in đậm, thi Offline mượt mà và phân quyền lớp học theo Gmail.
                </p>
              </div>
            </div>

            <div className="py-4 flex items-start gap-3.5">
              <div className="w-8 h-8 rounded-lg bg-[#1E8E3E]/10 dark:bg-[#30D158]/15 text-[#1E8E3E] dark:text-[#30D158] flex items-center justify-center shrink-0 mt-0.5">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[14px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">Dược lý lâm sàng & OSCE</div>
                <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] mt-0.5">
                  423+ thuốc đối chiếu Dược thư Quốc gia, thẻ nhớ Anki SM-2 và đồng hồ chạy trạm giải phẫu.
                </p>
              </div>
            </div>

            <div className="py-4 flex items-start gap-3.5">
              <div className="w-8 h-8 rounded-lg bg-black/[0.05] dark:bg-white/[0.08] text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center shrink-0 mt-0.5">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[14px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">Trợ lý tài liệu NoteBook ND</div>
                <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] mt-0.5">
                  Đọc hiểu giáo trình PDF/Word, tóm tắt trọng tâm và sinh bộ đề bám sát nội dung học phần.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-[12px] text-[#6E6E73] dark:text-[#98989D]">
          <span>
            Phát triển bởi <strong className="font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">Lê Nhật Duy (Y Khoa K26)</strong>
          </span>
          <a
            href="https://zalo.me/0914659511"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline no-underline"
          >
            Zalo: 0914659511
          </a>
        </div>
      </div>

      {/* Right Auth Column */}
      <div className="flex-1 flex flex-col justify-between items-center px-4 py-6 sm:px-8 min-h-[100dvh]">
        {/* Top Utility Bar */}
        <div className="w-full max-w-md flex items-center justify-between">
          <div className="flex lg:hidden items-center gap-2">
            <a href="/" className="inline-flex items-center gap-2 no-underline">
              <div className="w-8 h-8 rounded-[10px] bg-white p-1 border border-black/[0.08] flex items-center justify-center">
                <img src="/logo-dzota.png" alt="Dzota" className="w-full h-full object-contain" />
              </div>
              <span className="text-[15px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tracking-[-0.02em]">
                Dzota
              </span>
            </a>
          </div>

          <div className="hidden lg:block" />

          <div className="flex items-center gap-2">
            <a
              href="/"
              className="lg:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] no-underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Trang chủ</span>
            </a>
            <button
              type="button"
              onClick={toggleTheme}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#6E6E73] dark:text-[#98989D] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition cursor-pointer"
              aria-label="Đổi chế độ Sáng / Tối"
              title={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Auth Card */}
        <div className="w-full max-w-[410px] bg-white dark:bg-[#1C1C1E] border border-black/[0.07] dark:border-white/[0.09] rounded-[24px] p-6 sm:p-8 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_12px_32px_-12px_rgba(0,0,0,0.08)] dark:shadow-[0_20px_48px_-12px_rgba(0,0,0,0.65)] my-6">
          <div className="text-center space-y-1.5 mb-6">
            <h2 className="text-[22px] font-semibold tracking-[-0.025em] text-[#1D1D1F] dark:text-[#F5F5F7]">
              {mode === 'login' ? 'Đăng nhập vào Dzota' : 'Tạo tài khoản Dzota'}
            </h2>
            <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D]">
              {mode === 'login'
                ? 'Truy cập Bảng điều khiển, Đề thi và Sổ tay học tập'
                : 'Đăng ký miễn phí để đồng bộ kết quả trên mọi thiết bị'}
            </p>
          </div>

          {/* iOS Segmented Switch */}
          <div className="dz-segmented grid grid-cols-2 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setError(null)
              }}
              className={`dz-segmented-item py-2 text-[13px] font-medium cursor-pointer ${
                mode === 'login'
                  ? 'dz-segmented-item-active'
                  : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register')
                setError(null)
              }}
              className={`dz-segmented-item py-2 text-[13px] font-medium cursor-pointer ${
                mode === 'register'
                  ? 'dz-segmented-item-active'
                  : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              Đăng ký mới
            </button>
          </div>

          {/* Google Sign-In Container */}
          <div className="flex flex-col items-center mb-5">
            <div ref={googleBtnRef} className="min-h-[44px] flex items-center justify-center" />
          </div>

          <div className="relative flex items-center justify-center my-5">
            <div className="border-t border-black/[0.08] dark:border-white/[0.09] w-full" />
            <span className="bg-white dark:bg-[#1C1C1E] px-3 text-[11px] font-medium text-[#86868B] whitespace-nowrap">
              hoặc dùng tài khoản
            </span>
            <div className="border-t border-black/[0.08] dark:border-white/[0.09] w-full" />
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D] mb-1.5">
                  Họ và tên hiển thị
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#86868B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="VD: Nguyễn Minh Anh"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] border border-transparent focus:bg-white dark:focus:bg-[#1C1C1E] focus:border-[#0071E3] dark:focus:border-[#0A84FF] focus:ring-3 focus:ring-[#0071E3]/15 focus:outline-none text-[14px] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#86868B] transition"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D] mb-1.5">
                {mode === 'login' ? 'Tên đăng nhập hoặc Email' : 'Tên đăng nhập hoặc Gmail *'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#86868B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Nhập tên đăng nhập hoặc email"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] border border-transparent focus:bg-white dark:focus:bg-[#1C1C1E] focus:border-[#0071E3] dark:focus:border-[#0A84FF] focus:ring-3 focus:ring-[#0071E3]/15 focus:outline-none text-[14px] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#86868B] transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D] mb-1.5">
                Mật khẩu *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#86868B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'login' ? 'Nhập mật khẩu' : 'Tối thiểu 4 ký tự'}
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#F2F2F7] dark:bg-[#2C2C2E] border border-transparent focus:bg-white dark:focus:bg-[#1C1C1E] focus:border-[#0071E3] dark:focus:border-[#0A84FF] focus:ring-3 focus:ring-[#0071E3]/15 focus:outline-none text-[14px] text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#86868B] transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] cursor-pointer"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-[#D93025]/10 dark:bg-[#FF453A]/15 text-[#D93025] dark:text-[#FF453A] text-[13px] font-medium flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div className="p-3 rounded-xl bg-[#1E8E3E]/10 dark:bg-[#30D158]/15 text-[#1E8E3E] dark:text-[#30D158] text-[13px] font-medium flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-5 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] dark:bg-[#0A84FF] dark:hover:bg-[#3399FF] text-white font-medium text-[14px] flex items-center justify-center gap-2 transition active:scale-[0.985] disabled:opacity-60 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang xử lý...</span>
                </>
              ) : (
                <>
                  <span>{mode === 'login' ? 'Tiếp tục' : 'Tạo tài khoản'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-black/[0.06] dark:border-white/[0.08] text-center text-[12px] text-[#6E6E73] dark:text-[#98989D]">
            Cần cấp quyền Giảng viên hoặc hỗ trợ lớp học?{' '}
            <a
              href="https://zalo.me/0914659511"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#0071E3] dark:text-[#0A84FF] font-medium hover:underline"
            >
              Zalo 0914659511
            </a>
          </div>
        </div>

        <div className="text-[11px] text-[#86868B] text-center lg:hidden">
          © 2026 Dzota Academy · Lê Nhật Duy (Y Khoa K26)
        </div>
        <div className="hidden lg:block" />
      </div>
    </div>
  )
}
