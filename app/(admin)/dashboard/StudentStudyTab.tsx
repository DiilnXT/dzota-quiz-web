'use client'

import React, { useState, useEffect, useMemo } from 'react'
import {
  GraduationCap,
  BookOpen,
  School,
  Clock,
  Play,
  CheckCircle2,
  AlertCircle,
  Search,
  RotateCcw,
  Award,
  Sparkles,
  ExternalLink,
  ChevronRight,
  Share2,
  Copy,
  QrCode,
  Flame,
  Activity,
  Layers,
  FileText,
  Download,
  Eye,
  Check,
  X,
  Lock,
  Unlock,
  ShieldCheck,
  Filter,
  Grid,
  List,
  MessageCircle,
  ArrowLeft,
  FolderOpen,
  Users
} from 'lucide-react'

interface StudentStudyTabProps {
  currentUser: any
  showToast: (msg: string, type?: 'success' | 'error' | 'warning' | 'info') => void
}

export default function StudentStudyTab({ currentUser, showToast }: StudentStudyTabProps) {
  const [loading, setLoading] = useState(true)
  const [studyData, setStudyData] = useState<{
    enrolledClasses: any[]
    assignedQuizzes: any[]
    history: any[]
  }>({
    enrolledClasses: [],
    assignedQuizzes: [],
    history: []
  })

  // State tab nội bộ của sinh viên: 'classes' (Lớp học của bạn) | 'assigned' (tất cả bài thi) | 'osce' (chạy trạm) | 'docs' (tài liệu) | 'history' (lịch sử)
  const [activeSubTab, setActiveSubTab] = useState<'classes' | 'assigned' | 'osce' | 'docs' | 'history'>('classes')
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null)
  const [selectedClassSubject, setSelectedClassSubject] = useState<string>('ALL')
  const [viewLayout, setViewLayout] = useState<'grid' | 'table'>('grid')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('ALL')

  // Share modal state
  const [shareModalItem, setShareModalItem] = useState<{
    title: string
    url: string
    id: string
    category?: string
  } | null>(null)
  const [hasCopiedLink, setHasCopiedLink] = useState(false)

  // Danh mục đề thi chạy trạm y khoa DYNEX OSCE (Thầy Nhật Duy biên soạn)
  const osceStationExams = [
    {
      id: 'osce_tieu_hoa_gan_mat',
      title: 'Chạy Trạm OSCE: Giải Phẫu Hệ Tiêu Hóa, Gan Mật & Tụy',
      category: 'Giải Phẫu Y Khoa',
      stationsCount: 20,
      timePerStation: '25 giây / trạm',
      author: 'Lê Nhật Duy (DuylniEdu)',
      badge: 'Độc Quyền OSCE',
      description: '20 trạm tiêu bản thực tế mô phỏng kỳ thi chạy trạm giải phẫu Đại học Y Dược: Mạc treo đại tràng, cuống gan, tam giác Calot, ống Wirsung.',
      examUrl: '/dynex?mode=exam&examId=exam_tieu_hoa_k26',
      flashcardUrl: '/dynex?tab=flashcard&lessonId=les_tieu_hoa',
      isVip: false
    },
    {
      id: 'osce_tuan_hoan_tim_mach',
      title: 'Chạy Trạm OSCE: Giải Phẫu Tim Mạch & Trung Thất',
      category: 'Giải Phẫu Y Khoa',
      stationsCount: 20,
      timePerStation: '20 giây / trạm',
      author: 'Lê Nhật Duy (DuylniEdu)',
      badge: 'Trọng Tâm Thi',
      description: 'Chuẩn 20 tiêu bản cấu trúc tim, rãnh vành, các nhánh động mạch vành, chuỗi hạch giao cảm cạnh sống và các mốc trung thất.',
      examUrl: '/dynex?mode=exam&examId=exam_tim_mach_osce',
      flashcardUrl: '/dynex?tab=flashcard&lessonId=les_tim_mach',
      isVip: false
    },
    {
      id: 'osce_than_kinh_so_nao',
      title: 'Chạy Trạm OSCE: Hệ Thần Kinh Trung Ương & 12 Đôi Dây TK Sọ',
      category: 'Giải Phẫu Thần Kinh',
      stationsCount: 25,
      timePerStation: '20 giây / trạm',
      author: 'Lê Nhật Duy (DuylniEdu)',
      badge: 'VIP Y Khoa',
      description: 'Bộ 25 trạm đỉnh cao: Thân não, tiểu não, các rãnh vỏ não, các lỗ nền sọ và nguyên ủy thực / hư của 12 đôi dây thần kinh sọ.',
      examUrl: '/dynex?mode=exam&examId=exam_than_kinh_k26',
      flashcardUrl: '/dynex?tab=flashcard&lessonId=les_than_kinh',
      isVip: true
    },
    {
      id: 'osce_co_xuong_khop_chi',
      title: 'Chạy Trạm OSCE: Định Hướng Xương & Cơ Chi Trên - Chi Dưới',
      category: 'Giải Phẫu Định Hướng',
      stationsCount: 20,
      timePerStation: '20 giây / trạm',
      author: 'Lê Nhật Duy (DuylniEdu)',
      badge: 'Cơ Bản Phải Đạt',
      description: 'Luyện tập định hướng xương mác, xương đùi, xương quay, các cơ vùng cẳng tay và tam giác Scarpa với âm thanh chuông báo chuẩn thi.',
      examUrl: '/dynex?mode=exam&examId=exam_co_xuong_khop',
      flashcardUrl: '/dynex?tab=flashcard&lessonId=les_co_xuong',
      isVip: false
    },
    {
      id: 'osce_duoc_ly_khang_sinh',
      title: 'Trắc Nghiệm Tình Huống: Dược Lý Kháng Sinh & Tim Mạch Lâm Sàng',
      category: 'Dược Lý Lâm Sàng',
      stationsCount: 30,
      timePerStation: '30 giây / câu',
      author: 'Lê Nhật Duy (DuylniEdu)',
      badge: 'Lâm Sàng',
      description: 'Cơ chế tác dụng, chỉ định, độc tính và tương tác thuốc: Nhóm Beta-lactam, Aminoglycosid, Macrolid, thuốc chẹn Beta & ức chế men chuyển.',
      examUrl: '/dynex?mode=exam&examId=exam_duoc_ly_ls',
      flashcardUrl: '/dynex?tab=flashcard&lessonId=les_duoc_ly',
      isVip: true
    }
  ]

  // Danh mục tài liệu y khoa & giáo trình tóm tắt (Bán / Cung cấp tài liệu trên web)
  const studyMaterialsList = [
    {
      id: 'doc_so_tay_osce_500',
      title: 'Sổ Tay 500 Tiêu Bản Giải Phẫu Chạy Trạm Đạt Điểm 10',
      type: 'Tài Liệu PDF Màu VIP',
      author: 'Lê Nhật Duy Y Khoa K26',
      pages: '148 trang',
      fileSize: '45.2 MB',
      badge: 'Bản Quyền Độc Quyền',
      description: 'Đầy đủ hình ảnh tiêu bản thật chụp tại phòng thực tập giải phẫu, có chú thích mũi tên chi tiết và mẹo nhớ nhanh không bị nhầm lẫn.',
      isHot: true,
      price: 'Tặng kèm lớp học / Liên hệ Zalo'
    },
    {
      id: 'doc_mindmap_duoc_ly',
      title: 'Sơ Đồ Tư Duy (Mindmap) Dược Lý Kháng Sinh Thế Hệ Mới',
      type: 'Sơ Đồ Mindmap HD',
      author: 'Lê Nhật Duy Y Khoa K26',
      pages: '36 sơ đồ',
      fileSize: '18.6 MB',
      badge: 'Khuyên Dùng',
      description: 'Hệ thống hóa toàn bộ phổ kháng khuẩn, cơ chế tác động và liều dùng lâm sàng của các thế hệ Cephalosporin, Carbapenem, Fluoroquinolon.',
      isHot: true,
      price: 'Miễn phí cho sinh viên'
    },
    {
      id: 'doc_ngan_hang_1000_cau',
      title: 'Ngân Hàng 1000 Câu Trắc Nghiệm Ma Trận Bộ Môn Y Dược (Có Đáp Án & Giải Thích)',
      type: 'Kho Đề Word / PDF',
      author: 'Lê Nhật Duy Y Khoa K26',
      pages: '220 trang',
      fileSize: '12.4 MB',
      badge: 'Bộ Đề Trọng Tâm',
      description: 'Bộ câu hỏi ma trận phân loại 4 mức độ: Nhận biết, Thông hiểu, Vận dụng và Vận dụng cao bám sát đề thi kết thúc học phần.',
      isHot: false,
      price: 'Tặng kèm lớp học'
    }
  ]

  const fetchStudyData = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/student/study')
      if (res.ok) {
        const data = await res.json()
        setStudyData({
          enrolledClasses: data.enrolledClasses || [],
          assignedQuizzes: data.assignedQuizzes || [],
          history: data.history || []
        })
      } else {
        showToast('Không thể tải dữ liệu góc học tập', 'error')
      }
    } catch (e) {
      showToast('Lỗi kết nối máy chủ', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchStudyData()
  }, [])

  // Danh sách các môn học có trong đề thi
  const categories = useMemo(() => {
    const set = new Set(studyData.assignedQuizzes.map(q => q.category).filter(Boolean))
    return ['ALL', ...Array.from(set)]
  }, [studyData.assignedQuizzes])

  // Lọc danh sách đề thi theo tìm kiếm & môn học
  const filteredQuizzes = useMemo(() => {
    return studyData.assignedQuizzes.filter(q => {
      const matchSearch = (q.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (q.category || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (q.author || '').toLowerCase().includes(searchTerm.toLowerCase())
      const matchCategory = selectedCategory === 'ALL' || q.category === selectedCategory
      return matchSearch && matchCategory
    })
  }, [studyData.assignedQuizzes, searchTerm, selectedCategory])

  const completedCount = studyData.assignedQuizzes.filter(q => q.hasTaken).length
  const averageScore = useMemo(() => {
    const scores = studyData.assignedQuizzes.filter(q => q.highestScore !== null).map(q => q.highestScore)
    if (scores.length === 0) return 0
    const sum = scores.reduce((a, b) => a + b, 0)
    return (sum / scores.length).toFixed(1)
  }, [studyData.assignedQuizzes])

  const handleOpenShare = (quiz: any) => {
    const url = typeof window !== 'undefined' ? `${window.location.origin}/?id=${quiz.id}` : `https://dzota.vercel.app/?id=${quiz.id}`
    setShareModalItem({
      title: quiz.title,
      url,
      id: quiz.id,
      category: quiz.category
    })
    setHasCopiedLink(false)
  }

  const handleCopyShareLink = () => {
    if (!shareModalItem) return
    navigator.clipboard.writeText(shareModalItem.url)
    setHasCopiedLink(true)
    showToast('Đã sao chép link bài thi vào clipboard!', 'success')
    setTimeout(() => setHasCopiedLink(false), 2500)
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse text-left">
        <div className="h-44 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="h-24 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          <div className="h-24 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          <div className="h-24 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
          <div className="h-24 bg-slate-200 dark:bg-slate-800 rounded-2xl" />
        </div>
        <div className="h-80 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
      </div>
    )
  }

  return (
    <div className="space-y-4 sm:space-y-6 text-left max-w-6xl mx-auto pb-6">
      {/* ─── 1. CALM APPLE LEARNING HERO HUB (MOBILE-FIRST) ─── */}
      <div className="bg-white dark:bg-[#1C1C1E] rounded-[22px] p-4 sm:p-7 border border-black/[0.07] dark:border-white/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03),0_8px_24px_-10px_rgba(0,0,0,0.05)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl bg-[#F5F5F7] dark:bg-[#2C2C2E] p-0.5 flex items-center justify-center shrink-0 border border-black/[0.07] dark:border-white/[0.08] overflow-hidden">
              <img
                src={currentUser?.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(currentUser?.username || 'student')}`}
                alt="Avatar"
                className="w-full h-full object-cover rounded-[14px]"
              />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-[19px] sm:text-[26px] font-semibold tracking-[-0.025em] text-[#1D1D1F] dark:text-[#F5F5F7] leading-tight truncate">
                Xin chào, {currentUser?.name || currentUser?.username || 'bạn học viên'}
              </h1>
              {currentUser?.email && (
                <p className="text-[12px] sm:text-[13px] text-[#0071E3] dark:text-[#0A84FF] font-medium mt-0.5 truncate">
                  {currentUser.email}
                </p>
              )}
              <p className="hidden sm:block text-[13.5px] text-[#6E6E73] dark:text-[#98989D] mt-1 max-w-xl leading-relaxed">
                Không gian lớp học riêng tư theo Gmail: xem môn học, danh sách bài test được giáo viên phân quyền và theo dõi kết quả làm bài.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={fetchStudyData}
              className="w-full sm:w-auto justify-center px-4 py-2.5 sm:py-2 rounded-full bg-[#0071E3] hover:bg-[#0077ED] dark:bg-[#0A84FF] text-white font-medium text-[13px] flex items-center gap-1.5 transition active:scale-[0.98] cursor-pointer min-h-[42px] sm:min-h-0"
            >
              <RotateCcw size={14} />
              <span>Đồng bộ lớp học</span>
            </button>
          </div>
        </div>

        {/* Clean 4-Metric Strip (2x2 Apple tiles on mobile, 4 cols on desktop) */}
        <div className="mt-4 sm:mt-6 pt-4 sm:pt-5 border-t border-black/[0.06] dark:border-white/[0.08] grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
          <div className="rounded-2xl sm:rounded-none bg-[#F5F5F7]/80 dark:bg-[#2C2C2E]/60 sm:bg-transparent sm:dark:bg-transparent p-3 sm:p-0">
            <span className="text-[11px] sm:text-[11.5px] text-[#6E6E73] dark:text-[#98989D] font-medium block">Lớp học tham gia</span>
            <span className="text-[18px] sm:text-[22px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums mt-0.5 block">
              {studyData.enrolledClasses.length} lớp
            </span>
          </div>
          <div className="rounded-2xl sm:rounded-none bg-[#F5F5F7]/80 dark:bg-[#2C2C2E]/60 sm:bg-transparent sm:dark:bg-transparent p-3 sm:p-0">
            <span className="text-[11px] sm:text-[11.5px] text-[#6E6E73] dark:text-[#98989D] font-medium block">Đề thi được giao</span>
            <span className="text-[18px] sm:text-[22px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums mt-0.5 block">
              {studyData.assignedQuizzes.length} đề
            </span>
          </div>
          <div className="rounded-2xl sm:rounded-none bg-[#F5F5F7]/80 dark:bg-[#2C2C2E]/60 sm:bg-transparent sm:dark:bg-transparent p-3 sm:p-0">
            <span className="text-[11px] sm:text-[11.5px] text-[#6E6E73] dark:text-[#98989D] font-medium block">Tiến độ</span>
            <span className="text-[18px] sm:text-[22px] font-semibold text-[#0071E3] dark:text-[#0A84FF] tabular-nums mt-0.5 block">
              {studyData.assignedQuizzes.length > 0
                ? `${Math.round((completedCount / studyData.assignedQuizzes.length) * 100)}%`
                : '0%'}
            </span>
          </div>
          <div className="rounded-2xl sm:rounded-none bg-[#F5F5F7]/80 dark:bg-[#2C2C2E]/60 sm:bg-transparent sm:dark:bg-transparent p-3 sm:p-0">
            <span className="text-[11px] sm:text-[11.5px] text-[#6E6E73] dark:text-[#98989D] font-medium block">Điểm trung bình</span>
            <span className="text-[18px] sm:text-[22px] font-semibold text-[#1E8E3E] dark:text-[#30D158] tabular-nums mt-0.5 block">
              {Number(averageScore) > 0 ? `${averageScore}/10` : '—'}
            </span>
          </div>
        </div>
      </div>

      {/* ─── 2. NATIVE IOS SEGMENTED SUB-NAVIGATION (1 ROW ON MOBILE) ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="dz-segmented grid grid-cols-3 sm:inline-flex items-center gap-0.5 w-full sm:w-auto">
          <button
            onClick={() => { setActiveSubTab('classes'); setSelectedClassId(null); setSelectedClassSubject('ALL') }}
            className={`dz-segmented-item px-2 sm:px-3.5 py-2.5 sm:py-2 text-[12px] sm:text-[13px] font-medium flex items-center justify-center sm:justify-start gap-1.5 cursor-pointer min-w-0 ${
              activeSubTab === 'classes'
                ? 'dz-segmented-item-active'
                : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <School size={14} className="shrink-0" />
            <span className="truncate sm:hidden">Lớp ({studyData.enrolledClasses.length})</span>
            <span className="truncate hidden sm:inline">Lớp học của bạn ({studyData.enrolledClasses.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('assigned')}
            className={`dz-segmented-item px-2 sm:px-3.5 py-2.5 sm:py-2 text-[12px] sm:text-[13px] font-medium flex items-center justify-center sm:justify-start gap-1.5 cursor-pointer min-w-0 ${
              activeSubTab === 'assigned'
                ? 'dz-segmented-item-active'
                : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <BookOpen size={14} className="shrink-0" />
            <span className="truncate sm:hidden">Đề ({studyData.assignedQuizzes.length})</span>
            <span className="truncate hidden sm:inline">Đề được giao ({studyData.assignedQuizzes.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('history')}
            className={`dz-segmented-item px-2 sm:px-3.5 py-2.5 sm:py-2 text-[12px] sm:text-[13px] font-medium flex items-center justify-center sm:justify-start gap-1.5 cursor-pointer min-w-0 ${
              activeSubTab === 'history'
                ? 'dz-segmented-item-active'
                : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
            }`}
          >
            <Clock size={14} className="shrink-0" />
            <span className="truncate">Lịch sử ({studyData.history.length})</span>
          </button>
        </div>

        {activeSubTab === 'assigned' && (
          <div className="dz-segmented inline-flex items-center self-end sm:self-auto">
            <button
              onClick={() => setViewLayout('grid')}
              className={`dz-segmented-item p-1.5 cursor-pointer ${
                viewLayout === 'grid'
                  ? 'dz-segmented-item-active'
                  : 'text-[#6E6E73] dark:text-[#98989D]'
              }`}
              title="Xem dạng lưới"
            >
              <Grid size={15} />
            </button>
            <button
              onClick={() => setViewLayout('table')}
              className={`dz-segmented-item p-1.5 cursor-pointer ${
                viewLayout === 'table'
                  ? 'dz-segmented-item-active'
                  : 'text-[#6E6E73] dark:text-[#98989D]'
              }`}
              title="Xem dạng danh sách"
            >
              <List size={15} />
            </button>
          </div>
        )}
      </div>

      {/* ─── 2B. TAB CONTENT 0: LỚP HỌC CỦA BẠN (CLASSROOMS -> SUBJECTS -> TEST LINKS) ─── */}
      {activeSubTab === 'classes' && (() => {
        const activeClass = studyData.enrolledClasses.find((c: any) => c.id === selectedClassId) || null

        if (!activeClass) {
          return (
            <div className="space-y-4">
              {studyData.enrolledClasses.length === 0 ? (
                <div className="bg-white dark:bg-[#1C1C1E] rounded-[22px] p-10 sm:p-12 text-center border border-black/[0.07] dark:border-white/[0.08] space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#0071E3]/10 dark:bg-[#0A84FF]/15 text-[#0071E3] dark:text-[#0A84FF] flex items-center justify-center mx-auto">
                    <School size={28} />
                  </div>
                  <h3 className="text-[18px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    Bạn chưa được thêm vào Lớp học nào
                  </h3>
                  <p className="text-[13.5px] text-[#6E6E73] dark:text-[#98989D] max-w-md mx-auto leading-relaxed">
                    Gmail hiện tại của bạn (<strong className="text-[#1D1D1F] dark:text-[#F5F5F7]">{currentUser?.email || currentUser?.username}</strong>) chưa có trong danh sách lớp học nào. Khi Admin hoặc Giáo viên thêm Gmail này vào lớp, toàn bộ môn học và link bài test sẽ tự động hiển thị tại đây.
                  </p>
                  <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      onClick={fetchStudyData}
                      className="px-4 py-2 rounded-full bg-[#0071E3] hover:bg-[#0077ED] dark:bg-[#0A84FF] text-white font-medium text-[13px] inline-flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <RotateCcw size={14} />
                      <span>Kiểm tra lại lớp học</span>
                    </button>
                    {studyData.assignedQuizzes.length > 0 && (
                      <button
                        onClick={() => setActiveSubTab('assigned')}
                        className="px-4 py-2 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-[#E8E8ED] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] font-medium text-[13px] inline-flex items-center gap-1.5 transition cursor-pointer"
                      >
                        <BookOpen size={14} />
                        <span>Xem đề được cấp riêng ({studyData.assignedQuizzes.length})</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {studyData.enrolledClasses.map((cls: any) => {
                    const subjectsList = Array.isArray(cls.subjects) ? cls.subjects : []
                    const totalQ = cls.quizzesCount || 0
                    const doneQ = cls.completedCount || 0
                    const pct = totalQ > 0 ? Math.round((doneQ / totalQ) * 100) : 0

                    return (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() => {
                          setSelectedClassId(cls.id)
                          setSelectedClassSubject('ALL')
                        }}
                        className="text-left bg-white dark:bg-[#1C1C1E] rounded-[22px] p-5 sm:p-6 border border-black/[0.07] dark:border-white/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_30px_-12px_rgba(0,113,227,0.22)] hover:border-[#0071E3]/40 dark:hover:border-[#0A84FF]/40 transition-all flex flex-col justify-between group cursor-pointer"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <div className="w-11 h-11 rounded-2xl bg-[#0071E3]/10 dark:bg-[#0A84FF]/15 text-[#0071E3] dark:text-[#0A84FF] flex items-center justify-center shrink-0">
                              <School size={22} />
                            </div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1E8E3E]/10 dark:bg-[#30D158]/15 text-[#1E8E3E] dark:text-[#30D158] text-[11px] font-semibold">
                              <ShieldCheck size={12} />
                              Đã xác thực Gmail
                            </span>
                          </div>

                          <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7] group-hover:text-[#0071E3] dark:group-hover:text-[#0A84FF] transition-colors line-clamp-2">
                            {cls.name}
                          </h3>

                          {cls.description && (
                            <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] mt-1.5 line-clamp-2 leading-relaxed">
                              {cls.description}
                            </p>
                          )}

                          <div className="mt-3 text-[12px] text-[#6E6E73] dark:text-[#98989D]">
                            Giảng viên:{' '}
                            <strong className="text-[#1D1D1F] dark:text-[#F5F5F7] font-medium">
                              {cls.teacher?.name || cls.teacher?.username || 'Giáo viên'}
                            </strong>
                          </div>

                          {/* Subject chips preview */}
                          {subjectsList.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mt-3">
                              {subjectsList.slice(0, 4).map((sub: any) => (
                                <span
                                  key={sub.name}
                                  className="px-2.5 py-0.5 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] text-[11px] font-medium"
                                >
                                  {sub.name} ({sub.quizzes?.length || 0})
                                </span>
                              ))}
                              {subjectsList.length > 4 && (
                                <span className="px-2 py-0.5 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#6E6E73] text-[11px]">
                                  +{subjectsList.length - 4} môn
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="mt-5 pt-4 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2.5">
                          <div className="flex items-center justify-between text-[12px]">
                            <span className="text-[#6E6E73] dark:text-[#98989D]">
                              {subjectsList.length} môn · <strong className="text-[#1D1D1F] dark:text-[#F5F5F7]">{totalQ} bài test</strong>
                            </span>
                            <span className="font-semibold text-[#0071E3] dark:text-[#0A84FF] tabular-nums">
                              {doneQ}/{totalQ} đã làm
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[#F2F2F7] dark:bg-[#2C2C2E] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#0071E3] dark:bg-[#0A84FF] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between pt-1 text-[13px] font-semibold text-[#0071E3] dark:text-[#0A84FF]">
                            <span>Mở danh sách môn & bài test</span>
                            <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        }

        // CLASS DETAIL VIEW: Subjects + Test Links inside this Classroom
        const classSubjects = Array.isArray(activeClass.subjects) ? activeClass.subjects : []
        const visibleSubjects =
          selectedClassSubject === 'ALL'
            ? classSubjects
            : classSubjects.filter((s: any) => s.name === selectedClassSubject)

        return (
          <div className="space-y-5">
            {/* Classroom Detail Header */}
            <div className="bg-white dark:bg-[#1C1C1E] rounded-[22px] p-5 sm:p-6 border border-black/[0.07] dark:border-white/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
              <button
                type="button"
                onClick={() => {
                  setSelectedClassId(null)
                  setSelectedClassSubject('ALL')
                }}
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline mb-3 cursor-pointer"
              >
                <ArrowLeft size={15} />
                <span>Quay lại Lớp học của bạn</span>
              </button>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#0071E3]/10 dark:bg-[#0A84FF]/15 text-[#0071E3] dark:text-[#0A84FF] text-[11.5px] font-semibold">
                      <School size={12} /> Lớp học bảo mật
                    </span>
                    <span className="text-[12px] text-[#6E6E73] dark:text-[#98989D]">
                      GV: <strong className="text-[#1D1D1F] dark:text-[#F5F5F7]">{activeClass.teacher?.name || activeClass.teacher?.username || 'Giáo viên'}</strong>
                    </span>
                  </div>
                  <h2 className="text-[22px] sm:text-[24px] font-semibold tracking-[-0.025em] text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {activeClass.name}
                  </h2>
                  {activeClass.description && (
                    <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] mt-1">{activeClass.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-3 bg-[#F5F5F7] dark:bg-[#2C2C2E]/70 px-4 py-3 rounded-2xl shrink-0">
                  <div>
                    <span className="text-[11px] text-[#6E6E73] dark:text-[#98989D] block">Môn học</span>
                    <strong className="text-[18px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] tabular-nums">
                      {classSubjects.length}
                    </strong>
                  </div>
                  <div className="w-px h-8 bg-black/[0.08] dark:bg-white/[0.1]" />
                  <div>
                    <span className="text-[11px] text-[#6E6E73] dark:text-[#98989D] block">Bài test</span>
                    <strong className="text-[18px] font-semibold text-[#0071E3] dark:text-[#0A84FF] tabular-nums">
                      {activeClass.quizzesCount || 0}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Subject Filter Bar (Horizontally scrollable pills on mobile) */}
              {classSubjects.length > 0 && (
                <div className="mt-4 pt-3.5 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center gap-2 overflow-x-auto pb-1">
                  <span className="text-[12px] font-medium text-[#6E6E73] dark:text-[#98989D] mr-0.5 flex items-center gap-1 shrink-0">
                    <FolderOpen size={14} /> Môn:
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedClassSubject('ALL')}
                    className={`px-3.5 py-2 sm:py-1.5 rounded-full text-[12.5px] font-medium transition cursor-pointer whitespace-nowrap shrink-0 ${
                      selectedClassSubject === 'ALL'
                        ? 'bg-[#0071E3] dark:bg-[#0A84FF] text-white'
                        : 'bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#E8E8ED] dark:hover:bg-[#3A3A3C]'
                    }`}
                  >
                    Tất cả ({activeClass.quizzesCount || 0})
                  </button>
                  {classSubjects.map((sub: any) => (
                    <button
                      key={sub.name}
                      type="button"
                      onClick={() => setSelectedClassSubject(sub.name)}
                      className={`px-3.5 py-2 sm:py-1.5 rounded-full text-[12.5px] font-medium transition cursor-pointer whitespace-nowrap shrink-0 ${
                        selectedClassSubject === sub.name
                          ? 'bg-[#0071E3] dark:bg-[#0A84FF] text-white'
                          : 'bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#E8E8ED] dark:hover:bg-[#3A3A3C]'
                      }`}
                    >
                      {sub.name} ({sub.quizzes?.length || 0})
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Subjects & Test Links List */}
            {visibleSubjects.length === 0 ? (
              <div className="bg-white dark:bg-[#1C1C1E] rounded-[22px] p-10 text-center border border-dashed border-black/[0.1] dark:border-white/[0.12]">
                <BookOpen size={38} className="mx-auto text-[#86868B] mb-2.5" />
                <h4 className="text-[15px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                  Chưa có bài test nào được giao trong lớp này
                </h4>
                <p className="text-[13px] text-[#6E6E73] dark:text-[#98989D] mt-1">
                  Khi giáo viên phân quyền môn học hoặc bài thi cho tài khoản của bạn, danh sách sẽ xuất hiện ngay tại đây.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {visibleSubjects.map((sub: any) => (
                  <div
                    key={sub.name}
                    className="bg-white dark:bg-[#1C1C1E] rounded-[22px] p-5 sm:p-6 border border-black/[0.07] dark:border-white/[0.08] space-y-4"
                  >
                    <div className="flex items-center justify-between pb-3 border-b border-black/[0.06] dark:border-white/[0.08]">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-[#0071E3]/10 dark:bg-[#0A84FF]/15 text-[#0071E3] dark:text-[#0A84FF] flex items-center justify-center">
                          <FolderOpen size={18} />
                        </div>
                        <div>
                          <h3 className="text-[16px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                            Môn: {sub.name}
                          </h3>
                          <p className="text-[12px] text-[#6E6E73] dark:text-[#98989D]">
                            {sub.quizzes?.length || 0} bài kiểm tra & ôn luyện
                          </p>
                        </div>
                      </div>
                    </div>

                    {(!sub.quizzes || sub.quizzes.length === 0) ? (
                      <p className="text-[13px] text-[#86868B] py-3">
                        Chưa có đề thi nào trong môn này.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        {sub.quizzes.map((quiz: any) => (
                          <div
                            key={quiz.id}
                            className="rounded-2xl p-4 bg-[#F5F5F7]/70 dark:bg-[#2C2C2E]/60 border border-black/[0.05] dark:border-white/[0.07] hover:border-[#0071E3]/40 transition flex flex-col justify-between gap-3"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-2">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-[#1C1C1E] text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D] border border-black/[0.06] dark:border-white/[0.08]">
                                  <Lock size={10} className="text-[#0071E3] dark:text-[#0A84FF]" />
                                  Riêng tư lớp học
                                </span>
                                {quiz.hasTaken ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E8E3E] dark:text-[#30D158] bg-[#1E8E3E]/10 dark:bg-[#30D158]/16 px-2 py-0.5 rounded-full">
                                    <Award size={11} /> {quiz.highestScore}/10
                                  </span>
                                ) : (
                                  <span className="text-[11px] font-medium text-[#C97A00] dark:text-[#FF9F0A] bg-[#C97A00]/10 px-2 py-0.5 rounded-full">
                                    Chưa làm
                                  </span>
                                )}
                              </div>

                              <h4 className="text-[14.5px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] leading-snug line-clamp-2">
                                {quiz.title}
                              </h4>

                              <div className="flex flex-wrap items-center gap-2.5 text-[12px] text-[#6E6E73] dark:text-[#98989D] mt-2.5">
                                <span className="inline-flex items-center gap-1">
                                  <Clock size={12} /> {quiz.timeLimit} phút
                                </span>
                                <span>·</span>
                                <span className="inline-flex items-center gap-1">
                                  <FileText size={12} /> {quiz.questionsCount} câu
                                </span>
                              </div>
                            </div>

                            <a
                              href={quiz.link}
                              target="_blank"
                              rel="noreferrer"
                              className="w-full py-2.5 rounded-full bg-[#0071E3] hover:bg-[#0077ED] dark:bg-[#0A84FF] text-white font-medium text-[13px] flex items-center justify-center gap-1.5 transition active:scale-[0.98] no-underline"
                            >
                              <Play size={13} fill="currentColor" />
                              <span>{quiz.hasTaken ? 'Làm lại bài test' : 'Vào làm bài test'}</span>
                            </a>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )
      })()}

      {/* ─── 3. TAB CONTENT 1: BÀI THI ĐƯỢC GIAO (ASSIGNED QUIZZES) ─── */}
      {activeSubTab === 'assigned' && (
        <div className="space-y-4">
          {/* Controls: Search & Category filter */}
          <div className="bg-white dark:bg-[#1E293B] p-4 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Tìm bài thi theo tên, môn học, giáo viên..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm outline-none focus:border-indigo-600 text-slate-800 dark:text-slate-100 transition"
              />
            </div>

            {categories.length > 2 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
                <span className="text-xs font-bold text-slate-400 shrink-0">Môn:</span>
                <div className="flex items-center gap-1.5">
                  {categories.map(c => (
                    <button
                      key={c}
                      onClick={() => setSelectedCategory(c)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                        selectedCategory === c
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      {c === 'ALL' ? 'Tất cả' : c}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {filteredQuizzes.length === 0 ? (
            <div className="bg-white dark:bg-[#1E293B] rounded-3xl p-12 text-center border border-dashed border-slate-200 dark:border-slate-700">
              <BookOpen size={44} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
              <h3 className="font-extrabold text-slate-700 dark:text-slate-200 text-base">Chưa tìm thấy bài thi phù hợp</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                Khi giáo viên giao bài tập hoặc thêm bạn vào lớp học, đề thi sẽ tự động hiển thị tại đây.
              </p>
            </div>
          ) : viewLayout === 'grid' ? (
            /* GRID VIEW */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredQuizzes.map(quiz => (
                <div
                  key={quiz.id}
                  className="bg-white dark:bg-[#1E293B] rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md hover:border-indigo-500/40 transition-all flex flex-col justify-between group relative"
                >
                  <div>
                    {/* Header: Category & Share (ẩn nút chia sẻ nếu là đề bảo mật lớp học/Gmail) */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-extrabold text-[11px] rounded-lg border border-indigo-100 dark:border-indigo-900/40">
                        {quiz.category}
                      </span>
                      {quiz.isRestricted ? (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#0071E3] dark:text-[#0A84FF] bg-[#0071E3]/10 px-2 py-0.5 rounded-full">
                          <Lock size={11} /> Bảo mật Gmail
                        </span>
                      ) : (
                        <button
                          onClick={() => handleOpenShare(quiz)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 transition cursor-pointer"
                          title="Chia sẻ link bài thi cho bạn bè"
                        >
                          <Share2 size={16} />
                        </button>
                      )}
                    </div>

                    <h3 className="font-black text-slate-800 dark:text-slate-100 text-base group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-2">
                      {quiz.title}
                    </h3>

                    {/* Metadata */}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <span className="flex items-center gap-1">
                        <Clock size={13} className="text-indigo-500" />
                        {quiz.timeLimit} phút
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <FileText size={13} className="text-emerald-500" />
                        {quiz.questionsCount} câu hỏi
                      </span>
                      <span>•</span>
                      <span>GV: {quiz.author}</span>
                    </div>

                    {/* Status badge */}
                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Lớp: <strong className="text-slate-700 dark:text-slate-200">{quiz.assignedClass}</strong>
                      </span>
                      {quiz.hasTaken ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded-lg">
                          <Award size={12} /> {quiz.highestScore}/10 điểm
                        </span>
                      ) : (
                        <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950 px-2 py-0.5 rounded-lg">
                          Chưa làm
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-4 mt-4 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center gap-2">
                    <a
                      href={quiz.link}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 py-2.5 rounded-full bg-[#0071E3] hover:bg-[#0077ED] dark:bg-[#0A84FF] text-white font-medium text-[13px] flex items-center justify-center gap-1.5 transition active:scale-[0.98] no-underline cursor-pointer"
                    >
                      <Play size={13} fill="currentColor" />
                      <span>{quiz.hasTaken ? 'Làm lại' : 'Bắt đầu làm bài'}</span>
                    </a>
                    {!quiz.isRestricted && (
                      <button
                        onClick={() => handleOpenShare(quiz)}
                        className="px-3.5 py-2.5 rounded-full bg-[#F2F2F7] hover:bg-[#E5E5EA] dark:bg-[#2C2C2E] dark:hover:bg-[#3A3A3C] text-[#1D1D1F] dark:text-[#F5F5F7] font-medium text-[12.5px] transition cursor-pointer flex items-center gap-1"
                        title="Chia sẻ mã đề"
                      >
                        <Share2 size={13} />
                        <span className="hidden sm:inline">Chia sẻ</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* TABLE VIEW */
            <div className="bg-white dark:bg-[#1E293B] rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase tracking-wider font-extrabold text-[11px]">
                    <th className="py-3 px-3">Tên Bài Thi</th>
                    <th className="py-3 px-3">Môn Học</th>
                    <th className="py-3 px-3 hidden md:table-cell">Lớp Phân Quyền</th>
                    <th className="py-3 px-3">Kết Quả Điểm Số</th>
                    <th className="py-3 px-3 text-right">Thao Tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredQuizzes.map(quiz => (
                    <tr key={quiz.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="py-3.5 px-3">
                        <div className="font-extrabold text-slate-800 dark:text-slate-100 text-sm line-clamp-1">
                          {quiz.title}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                          <span>⏱️ {quiz.timeLimit}p</span>
                          <span>•</span>
                          <span>📝 {quiz.questionsCount} câu</span>
                          <span>•</span>
                          <span>GV: {quiz.author}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className="px-2 py-1 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold rounded-lg text-[11px]">
                          {quiz.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 hidden md:table-cell whitespace-nowrap text-slate-600 dark:text-slate-300">
                        {quiz.assignedClass}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {quiz.hasTaken ? (
                          <div>
                            <span className="inline-flex items-center gap-1 font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded-lg text-xs">
                              <Award size={12} /> {quiz.highestScore}/10
                            </span>
                            <div className="text-[10px] text-slate-400 mt-0.5">{quiz.attempts} lượt nộp</div>
                          </div>
                        ) : (
                          <span className="text-amber-600 dark:text-amber-400 font-bold bg-amber-50 dark:bg-amber-950 px-2 py-0.5 rounded-lg text-[11px]">
                            Chưa làm
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleOpenShare(quiz)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                            title="Chia sẻ link"
                          >
                            <Share2 size={15} />
                          </button>
                          <a
                            href={quiz.link}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition active:scale-95 shadow-xs"
                          >
                            <Play size={12} fill="currentColor" />
                            <span>{quiz.hasTaken ? 'Làm lại' : 'Làm bài'}</span>
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ─── 4. TAB CONTENT 2: KHO ĐỀ THI CHẠY TRẠM DYNEX OSCE (CHUẨN Y KHOA) ─── */}
      {activeSubTab === 'osce' && (
        <div className="space-y-5">
          <div className="bg-white dark:bg-[#1C1C1E] p-6 rounded-[20px] border border-black/[0.07] dark:border-white/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <span className="text-[11.5px] font-medium px-2.5 py-0.5 rounded-full bg-[#1E8E3E]/10 dark:bg-[#30D158]/16 text-[#1E8E3E] dark:text-[#30D158]">
                  Mô phỏng chạy trạm OSCE
                </span>
                <h2 className="text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] text-[#1D1D1F] dark:text-[#F5F5F7] mt-2">
                  Kho đề thi chạy trạm Giải phẫu & OSCE Y khoa
                </h2>
                <p className="text-[13.5px] text-[#6E6E73] dark:text-[#98989D] mt-1 max-w-xl leading-relaxed">
                  Luyện phản xạ định khu tiêu bản với đồng hồ đếm ngược 20–25 giây mỗi trạm và chuông chuyển trạm thực tế.
                </p>
              </div>

              <a
                href="/dynex"
                target="_blank"
                className="px-5 py-2.5 rounded-full bg-[#0071E3] hover:bg-[#0077ED] dark:bg-[#0A84FF] text-white font-medium text-[13px] flex items-center gap-1.5 transition active:scale-[0.98] no-underline shrink-0"
              >
                <Activity size={15} />
                <span>Mở hệ thống DYNEX</span>
                <ChevronRight size={15} />
              </a>
            </div>
          </div>

          {/* Grid of OSCE Exam Stations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {osceStationExams.map(exam => (
              <div
                key={exam.id}
                className="bg-white dark:bg-[#1E293B] rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-emerald-500/40 transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2.5 py-0.8 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 font-extrabold text-[11px] border border-emerald-200 dark:border-emerald-900/50">
                      {exam.category}
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200/60">
                      {exam.badge}
                    </span>
                  </div>

                  <h3 className="font-black text-slate-800 dark:text-slate-100 text-base sm:text-lg group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    {exam.title}
                  </h3>

                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                    {exam.description}
                  </p>

                  <div className="grid grid-cols-2 gap-2 mt-4 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-700/60 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-medium">Số trạm thi:</span>
                      <strong className="text-slate-800 dark:text-slate-100 font-extrabold text-sm">{exam.stationsCount} trạm</strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block font-medium">Thời gian mỗi trạm:</span>
                      <strong className="text-emerald-600 dark:text-emerald-400 font-extrabold text-sm">{exam.timePerStation}</strong>
                    </div>
                  </div>
                </div>

                <div className="pt-4 mt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] text-slate-400 font-medium">
                    Tác giả: <strong className="text-slate-700 dark:text-slate-300">{exam.author}</strong>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={exam.flashcardUrl}
                      target="_blank"
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition flex items-center gap-1.5 no-underline"
                      title="Ôn tập thẻ ghi nhớ trước khi thi"
                    >
                      <Layers size={13} />
                      <span>Ôn Flashcard</span>
                    </a>

                    <a
                      href={exam.examUrl}
                      target="_blank"
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs transition active:scale-95 shadow-md shadow-emerald-600/30 flex items-center gap-1.5 no-underline"
                    >
                      <Play size={13} fill="currentColor" />
                      <span>Vào Thi Chạy Trạm</span>
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── 5. TAB CONTENT 3: TÀI LIỆU Y KHOA & GIÁO TRÌNH TÓM TẮT ─── */}
      {activeSubTab === 'docs' && (
        <div className="space-y-5">
          <div className="bg-gradient-to-r from-purple-900/70 via-indigo-900/60 to-slate-900 p-6 rounded-3xl border border-purple-500/30 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40">
                Tài Liệu Y Dược Độc Quyền
              </span>
              <h2 className="text-xl sm:text-2xl font-black mt-1.5">
                Kho Giáo Trình & Tài Liệu Thi Chạy Trạm
              </h2>
              <p className="text-xs sm:text-sm text-purple-100/80 mt-1 max-w-xl leading-relaxed">
                Tài liệu học tập, sách tóm tắt giải phẫu và bộ đề thi phân loại do giảng viên Lê Nhật Duy trực tiếp biên soạn cho các lớp học.
              </p>
            </div>

            <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 text-xs font-bold text-center shrink-0">
              <span className="block text-purple-200 text-[10px]">Hỗ trợ sinh viên</span>
              <span className="text-white font-black text-sm">Zalo Thầy Nhật Duy</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {studyMaterialsList.map(doc => (
              <div
                key={doc.id}
                className="bg-white dark:bg-[#1E293B] rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-purple-500/40 transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="px-2.5 py-0.5 rounded-lg bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-extrabold text-[10px]">
                      {doc.type}
                    </span>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-400">
                      {doc.badge}
                    </span>
                  </div>

                  <h3 className="font-black text-slate-800 dark:text-slate-100 text-base group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                    {doc.title}
                  </h3>

                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                    {doc.description}
                  </p>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-400">
                    <span>📄 {doc.pages}</span>
                    <span>💾 {doc.fileSize}</span>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    {doc.price}
                  </div>
                  <button
                    onClick={() => {
                      showToast(`Đã ghi nhận yêu cầu tài liệu "${doc.title}". Vui lòng liên hệ Zalo giáo viên để kích hoạt tài liệu VIP!`, 'info')
                    }}
                    className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-purple-600/20"
                  >
                    <Download size={14} />
                    <span>Tải Tài Liệu / Mở Khóa VIP</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── 6. TAB CONTENT 4: LỊCH SỬ LÀM BÀI ─── */}
      {activeSubTab === 'history' && (
        <div className="bg-white dark:bg-[#1E293B] rounded-3xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-base flex items-center gap-2">
              <Clock size={18} className="text-purple-600 dark:text-purple-400" />
              <span>Nhật Ký & Kết Quả Nộp Bài ({studyData.history.length})</span>
            </h3>
            <span className="text-[11px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-full">
              Lưu trữ 3 ngày gần nhất
            </span>
          </div>

          {studyData.history.length === 0 ? (
            <div className="text-center py-12 bg-slate-50 dark:bg-slate-800/40 rounded-2xl border border-dashed border-slate-200 dark:border-slate-700">
              <Clock size={36} className="mx-auto text-slate-300 dark:text-slate-600 mb-2" />
              <p className="font-bold text-slate-600 dark:text-slate-300 text-sm">Chưa có lịch sử làm bài</p>
              <p className="text-xs text-slate-400 mt-0.5">Chọn một bài thi bất kỳ ở mục Bài Thi Được Giao để bắt đầu rèn luyện!</p>
            </div>
          ) : (
            <>
              {/* Mobile History Cards */}
              <div className="sm:hidden space-y-2.5">
                {studyData.history.map((h, i) => {
                  const dateStr = new Date(h.createdAt).toLocaleString('vi-VN', {
                    hour: '2-digit',
                    minute: '2-digit',
                    day: '2-digit',
                    month: '2-digit',
                  })
                  const timeSpentMins = Math.floor((h.timeSpent || 0) / 60)
                  const timeSpentSecs = (h.timeSpent || 0) % 60
                  return (
                    <div
                      key={h.id || i}
                      className="rounded-2xl p-3.5 bg-[#F5F5F7]/80 dark:bg-[#2C2C2E]/60 border border-black/[0.06] dark:border-white/[0.08] space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] text-[14px] leading-snug line-clamp-2">
                          {h.quizTitle}
                        </div>
                        <span
                          className={`shrink-0 font-bold px-2.5 py-0.5 rounded-full text-[12px] tabular-nums ${
                            h.score >= 8
                              ? 'bg-[#1E8E3E]/12 text-[#1E8E3E] dark:text-[#30D158]'
                              : h.score >= 5
                              ? 'bg-[#0071E3]/12 text-[#0071E3] dark:text-[#0A84FF]'
                              : 'bg-[#D93025]/12 text-[#D93025] dark:text-[#FF453A]'
                          }`}
                        >
                          {h.score}/10
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[12px] text-[#6E6E73] dark:text-[#98989D]">
                        <span>
                          {h.correctCount}/{h.totalCount} câu · {timeSpentMins > 0 ? `${timeSpentMins}p${timeSpentSecs}s` : `${timeSpentSecs}s`} · {dateStr}
                        </span>
                        <a
                          href={`/?id=${h.quizId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#0071E3] text-white font-medium text-[12px] no-underline active:scale-95 transition"
                        >
                          <RotateCcw size={11} />
                          <span>Làm lại</span>
                        </a>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Desktop History Table */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase tracking-wider font-extrabold text-[11px]">
                    <th className="py-3 px-3">Tên Bài Thi</th>
                    <th className="py-3 px-3">Thời Gian Nộp</th>
                    <th className="py-3 px-3">Điểm Số Đạt Được</th>
                    <th className="py-3 px-3 hidden sm:table-cell">Thời Gian Hoàn Thành</th>
                    <th className="py-3 px-3 text-right">Làm Lại</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {studyData.history.map((h, i) => {
                    const dateStr = new Date(h.createdAt).toLocaleString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric'
                    })
                    const timeSpentMins = Math.floor((h.timeSpent || 0) / 60)
                    const timeSpentSecs = (h.timeSpent || 0) % 60

                    return (
                      <tr key={h.id || i} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-3.5 px-3">
                          <div className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                            {h.quizTitle}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {dateStr}
                        </td>
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <span
                            className={`inline-block font-black px-2.5 py-1 rounded-xl text-xs ${
                              h.score >= 8
                                ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400'
                                : h.score >= 5
                                ? 'bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400'
                                : 'bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {h.score} / 10 ({h.correctCount}/{h.totalCount} câu)
                          </span>
                        </td>
                        <td className="py-3.5 px-3 hidden sm:table-cell text-slate-500 whitespace-nowrap">
                          {timeSpentMins > 0 ? `${timeSpentMins}m ${timeSpentSecs}s` : `${timeSpentSecs}s`}
                        </td>
                        <td className="py-3.5 px-3 text-right whitespace-nowrap">
                          <a
                            href={`/?id=${h.quizId}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-bold text-xs transition"
                          >
                            <RotateCcw size={12} />
                            <span>Luyện lại</span>
                          </a>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>
      )}

      {/* ─── 7. SMART SHARE MODAL (CHIA SẺ BÀI THI & QR CODE) ─── */}
      {shareModalItem && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setShareModalItem(null)}
        >
          <div
            className="bg-white dark:bg-[#1E293B] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-200 dark:border-slate-700 space-y-5 animate-scale-up"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                  <Share2 size={20} />
                </div>
                <div>
                  <h3 className="font-black text-slate-800 dark:text-slate-100 text-base leading-tight">
                    Chia Sẻ Đề Thi
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">Gửi link cho bạn cùng lớp để cùng thi</p>
                </div>
              </div>
              <button
                onClick={() => setShareModalItem(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Tên bài thi</p>
              <p className="font-extrabold text-slate-800 dark:text-slate-100 text-sm">{shareModalItem.title}</p>
            </div>

            {/* QR Code */}
            <div className="bg-slate-50 dark:bg-slate-800/80 p-4 rounded-2xl text-center border border-slate-100 dark:border-slate-700 flex flex-col items-center justify-center">
              <div className="p-2 bg-white rounded-xl shadow-xs border border-slate-200">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(shareModalItem.url)}`}
                  alt="QR Code"
                  className="w-36 h-36 object-contain"
                />
              </div>
              <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mt-2">
                Quét mã QR bằng điện thoại để mở bài thi tức thì
              </p>
            </div>

            {/* Link input */}
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Link trực tiếp
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareModalItem.url}
                  className="flex-1 px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-mono text-slate-700 dark:text-slate-200 outline-none select-all"
                />
                <button
                  onClick={handleCopyShareLink}
                  className={`px-4 py-2.5 rounded-xl font-bold text-xs transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
                    hasCopiedLink
                      ? 'bg-emerald-600 text-white'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20'
                  }`}
                >
                  {hasCopiedLink ? <Check size={14} /> : <Copy size={14} />}
                  <span>{hasCopiedLink ? 'Đã chép' : 'Sao chép'}</span>
                </button>
              </div>
            </div>

            {/* Share to social */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <a
                href={`https://zalo.me/share?url=${encodeURIComponent(shareModalItem.url)}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs transition flex items-center justify-center gap-1.5 no-underline border border-blue-200"
              >
                <MessageCircle size={14} />
                <span>Chia sẻ qua Zalo</span>
              </a>
              <button
                onClick={() => setShareModalItem(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
