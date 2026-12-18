'use client'

import React, { useState, useEffect, useMemo } from 'react'
import {
  X,
  Link2,
  Copy,
  Check,
  ExternalLink,
  Search,
  Trash2,
  Edit2,
  Plus,
  Layers,
  ArrowUp,
  ArrowDown,
  FileText,
  FolderOpen,
} from 'lucide-react'

export interface BundleQuizOption {
  id: string
  title: string
  category?: string
  questionsCount?: number
  questions?: any[]
  timeLimit?: number
  isActive?: boolean
}

interface SavedBundleItem {
  id: string
  title: string
  description: string
  subject: string
  quizIds: string[]
  quizCount: number
  createdAt: string
  url: string
}

interface StudyBundleModalProps {
  isOpen: boolean
  onClose: () => void
  quizzes: BundleQuizOption[]
  initialSelectedIds: string[]
  initialCategory?: string
  onToast: (message: string, type?: 'success' | 'error' | 'info') => void
}

export default function StudyBundleModal({
  isOpen,
  onClose,
  quizzes,
  initialSelectedIds,
  initialCategory,
  onToast,
}: StudyBundleModalProps) {
  const [activeView, setActiveView] = useState<'create' | 'list'>('create')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [subject, setSubject] = useState('')
  const [pickedIds, setPickedIds] = useState<string[]>([])

  const [filterCat, setFilterCat] = useState('Tất cả')
  const [searchTerm, setSearchTerm] = useState('')

  const [saving, setSaving] = useState(false)
  const [createdUrl, setCreatedUrl] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const [bundles, setBundles] = useState<SavedBundleItem[]>([])
  const [loadingBundles, setLoadingBundles] = useState(false)

  const categories = useMemo(() => {
    const set = new Set<string>()
    quizzes.forEach((q) => {
      const c = (q.category || 'Chung').trim()
      if (c) set.add(c)
    })
    return ['Tất cả', ...Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'))]
  }, [quizzes])

  const quizMap = useMemo(() => new Map(quizzes.map((q) => [q.id, q])), [quizzes])

  const getQCount = (q: BundleQuizOption) =>
    typeof q.questionsCount === 'number'
      ? q.questionsCount
      : Array.isArray(q.questions)
        ? q.questions.length
        : 0

  const fetchBundles = async () => {
    setLoadingBundles(true)
    try {
      const res = await fetch('/api/bundles', { cache: 'no-store' })
      if (res.ok) {
        const data = await res.json()
        setBundles(Array.isArray(data?.bundles) ? data.bundles : [])
      }
    } catch {}
    setLoadingBundles(false)
  }

  useEffect(() => {
    if (!isOpen) return
    setCreatedUrl('')
    setEditingId(null)
    setSearchTerm('')
    setActiveView('create')
    fetchBundles()

    const uniqueInit = Array.from(new Set(initialSelectedIds.filter((id) => quizMap.has(id))))
    setPickedIds(uniqueInit)

    const catToUse =
      initialCategory && initialCategory !== 'Tất cả' ? initialCategory : 'Tất cả'
    setFilterCat(catToUse)

    // Auto-suggest bundle title if all selected quizzes share one folder
    if (uniqueInit.length > 0) {
      const cats = Array.from(
        new Set(uniqueInit.map((id) => (quizMap.get(id)?.category || '').trim()).filter(Boolean))
      )
      if (cats.length === 1 && cats[0] !== 'Chung') {
        setTitle(`Bộ đề ôn tập ${cats[0]}`)
        setSubject(cats[0])
      } else {
        setTitle('')
        setSubject('')
      }
    } else if (catToUse !== 'Tất cả') {
      setTitle(`Bộ đề ôn tập ${catToUse}`)
      setSubject(catToUse)
    } else {
      setTitle('')
      setSubject('')
    }
    setDescription('')
  }, [isOpen, initialSelectedIds, initialCategory, quizMap])

  const visibleQuizzes = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    return quizzes.filter((item) => {
      const itemCat = (item.category || 'Chung').trim()
      if (filterCat !== 'Tất cả' && itemCat !== filterCat) return false
      if (q && !item.title.toLowerCase().includes(q) && !itemCat.toLowerCase().includes(q)) {
        return false
      }
      return true
    })
  }, [quizzes, filterCat, searchTerm])

  if (!isOpen) return null

  const togglePick = (id: string) => {
    setPickedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  const pickAllVisible = () => {
    const visibleIds = visibleQuizzes.map((q) => q.id)
    setPickedIds((prev) => Array.from(new Set([...prev, ...visibleIds])))
    if (!title.trim() && filterCat !== 'Tất cả') {
      setTitle(`Bộ đề ôn tập ${filterCat}`)
      setSubject(filterCat)
    }
  }

  const movePicked = (index: number, delta: -1 | 1) => {
    const target = index + delta
    if (target < 0 || target >= pickedIds.length) return
    setPickedIds((prev) => {
      const next = [...prev]
      const temp = next[index]
      next[index] = next[target]
      next[target] = temp
      return next
    })
  }

  const copyText = async (text: string, markId: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(markId)
      onToast('Đã copy link bộ đề ôn tập!', 'success')
      setTimeout(() => setCopiedId(null), 2000)
    } catch {
      onToast('Không thể copy tự động, hãy bôi đen link để copy.', 'error')
    }
  }

  const handleSave = async () => {
    if (!title.trim()) {
      onToast('Vui lòng nhập tên bộ đề gộp.', 'error')
      return
    }
    if (pickedIds.length === 0) {
      onToast('Vui lòng chọn ít nhất 1 đề thi.', 'error')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/bundles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingId || undefined,
          title: title.trim(),
          description: description.trim(),
          subject: subject.trim(),
          quizIds: pickedIds,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error || 'Không thể lưu link gộp')
      }
      const fullUrl = `${window.location.origin}${data.url}`
      setCreatedUrl(fullUrl)
      setEditingId(data.id)
      onToast(
        editingId
          ? 'Đã cập nhật bộ đề gộp thành công!'
          : 'Đã tạo link gộp ôn tập thành công!',
        'success'
      )
      fetchBundles()
    } catch (err: any) {
      onToast(err?.message || 'Lỗi tạo link gộp', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleEditBundle = (b: SavedBundleItem) => {
    setEditingId(b.id)
    setTitle(b.title)
    setDescription(b.description || '')
    setSubject(b.subject || '')
    setPickedIds(b.quizIds.filter((id) => quizMap.has(id)))
    setCreatedUrl(`${window.location.origin}${b.url}`)
    setActiveView('create')
  }

  const handleDeleteBundle = async (id: string) => {
    try {
      const res = await fetch(`/api/bundles?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        const d = await res.json().catch(() => ({}))
        throw new Error(d.error || 'Xóa thất bại')
      }
      setBundles((prev) => prev.filter((b) => b.id !== id))
      if (editingId === id) {
        setEditingId(null)
        setCreatedUrl('')
      }
      onToast('Đã xóa link gộp.', 'info')
    } catch (err: any) {
      onToast(err?.message || 'Không thể xóa link gộp', 'error')
    }
  }

  const resetForNew = () => {
    setEditingId(null)
    setTitle('')
    setDescription('')
    setSubject('')
    setPickedIds([])
    setCreatedUrl('')
    setActiveView('create')
  }

  const totalPickedQuestions = pickedIds.reduce((sum, id) => {
    const q = quizMap.get(id)
    return sum + (q ? getQCount(q) : 0)
  }, 0)

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#1E293B] w-full max-w-4xl max-h-[90vh] rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-[#0066CC] dark:text-blue-400 flex items-center justify-center shrink-0">
              <Link2 size={18} />
            </div>
            <div className="min-w-0">
              <h3 className="text-[16px] sm:text-[17px] font-bold text-slate-900 dark:text-slate-100 leading-tight truncate">
                Gộp link ôn tập
              </h3>
              <p className="text-[12px] text-slate-500 dark:text-slate-400 truncate">
                Đóng gói nhiều đề thi thành 1 link duy nhất để gửi lớp học
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-[12px] font-semibold">
              <button
                type="button"
                onClick={() => setActiveView('create')}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeView === 'create'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {editingId ? 'Sửa link gộp' : 'Tạo link mới'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveView('list')
                  fetchBundles()
                }}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeView === 'list'
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                Đã gộp ({bundles.length})
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Đóng"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Body */}
        {activeView === 'create' ? (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {/* Created Link Result Banner */}
            {createdUrl && (
              <div className="p-3.5 sm:p-4 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-teal-700 dark:text-teal-300 mb-0.5">
                    Link bộ đề đã sẵn sàng chia sẻ
                  </div>
                  <div className="text-[13.5px] font-semibold text-teal-900 dark:text-teal-100 truncate">
                    {createdUrl}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => copyText(createdUrl, 'created')}
                    className="h-9 px-3.5 rounded-lg bg-[#0D7A6F] hover:bg-[#0B675E] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedId === 'created' ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedId === 'created' ? 'Đã copy' : 'Copy link'}</span>
                  </button>
                  <a
                    href={createdUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="h-9 px-3 rounded-lg bg-white dark:bg-slate-800 border border-teal-200 dark:border-teal-700 text-teal-800 dark:text-teal-200 text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-teal-100/50"
                  >
                    <ExternalLink size={14} />
                    <span>Mở xem</span>
                  </a>
                  <button
                    type="button"
                    onClick={resetForNew}
                    className="h-9 px-3 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[12.5px] font-semibold inline-flex items-center gap-1 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Gộp bộ khác</span>
                  </button>
                </div>
              </div>
            )}

            {/* Bundle Meta Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tên bộ đề hiển thị <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Ôn tập Giải phẫu học YDS (Full 9 module)"
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[13.5px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0066CC]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Môn học / Nhãn (tùy chọn)
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="VD: Giải phẫu học YDS"
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[13.5px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0066CC]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[12px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Ghi chú ngắn cho người làm bài (tùy chọn)
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="VD: Chế độ luyện tập báo đáp án ngay, không giới hạn thời gian."
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[13.5px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0066CC]"
                />
              </div>
            </div>

            {/* Dual-pane Picker (Left: Browse & Pick | Right: Ordered Selected List) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Left Pane: Available Quizzes */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden bg-slate-50/50 dark:bg-slate-900/30">
                <div className="p-3 border-b border-slate-200/80 dark:border-slate-700 space-y-2 bg-white dark:bg-slate-800/80">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-bold text-slate-800 dark:text-slate-200">
                      Chọn đề thi ({visibleQuizzes.length})
                    </span>
                    <button
                      type="button"
                      onClick={pickAllVisible}
                      className="text-[12px] font-semibold text-[#0066CC] hover:text-[#0055B3] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <FolderOpen size={13} />
                      <span>Chọn tất cả đang lọc</span>
                    </button>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <Search
                        size={14}
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        type="text"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        placeholder="Tìm tên đề..."
                        className="w-full h-8 pl-8 pr-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[12.5px] text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#0066CC]"
                      />
                    </div>
                    <select
                      value={filterCat}
                      onChange={(e) => setFilterCat(e.target.value)}
                      className="h-8 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[12px] font-medium text-slate-700 dark:text-slate-200 max-w-[190px] cursor-pointer"
                    >
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="h-[260px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {visibleQuizzes.length === 0 ? (
                    <div className="p-6 text-center text-[12.5px] text-slate-400">
                      Không có đề thi nào phù hợp.
                    </div>
                  ) : (
                    visibleQuizzes.map((q) => {
                      const checked = pickedIds.includes(q.id)
                      return (
                        <label
                          key={q.id}
                          className={`flex items-start gap-2.5 px-3 py-2.5 cursor-pointer transition-colors ${
                            checked
                              ? 'bg-blue-50/70 dark:bg-blue-950/30'
                              : 'hover:bg-white dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => togglePick(q.id)}
                            className="mt-0.5 w-4 h-4 rounded accent-[#0066CC] shrink-0 cursor-pointer"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-[13px] font-medium text-slate-800 dark:text-slate-100 leading-snug break-words">
                              {q.title}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                              <span>{getQCount(q)} câu</span>
                              <span>·</span>
                              <span className="truncate">{q.category || 'Chung'}</span>
                            </div>
                          </div>
                        </label>
                      )
                    })
                  )}
                </div>
              </div>

              {/* Right Pane: Selected Ordered Quizzes */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden bg-slate-50/50 dark:bg-slate-900/30">
                <div className="p-3 border-b border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-2 bg-white dark:bg-slate-800/80">
                  <span className="text-[12.5px] font-bold text-slate-800 dark:text-slate-200">
                    Đề trong bộ ({pickedIds.length} đề · {totalPickedQuestions} câu)
                  </span>
                  {pickedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setPickedIds([])}
                      className="text-[12px] font-medium text-rose-600 hover:text-rose-700 cursor-pointer"
                    >
                      Xóa hết
                    </button>
                  )}
                </div>

                <div className="h-[260px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  {pickedIds.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center p-6 text-center text-[12.5px] text-slate-400">
                      <Layers size={24} className="mb-2 opacity-50" />
                      Tick chọn các đề bên trái để gộp vào 1 link duy nhất.
                    </div>
                  ) : (
                    pickedIds.map((id, idx) => {
                      const q = quizMap.get(id)
                      if (!q) return null
                      return (
                        <div
                          key={id}
                          className="flex items-center justify-between gap-2 px-3 py-2 bg-white dark:bg-slate-800/40"
                        >
                          <div className="flex items-start gap-2 min-w-0 flex-1">
                            <span className="text-[11px] font-bold text-slate-400 w-5 pt-0.5 shrink-0">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <div className="min-w-0">
                              <div className="text-[12.5px] font-medium text-slate-800 dark:text-slate-100 leading-snug break-words">
                                {q.title}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {getQCount(q)} câu hỏi
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => movePicked(idx, -1)}
                              disabled={idx === 0}
                              className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-30 cursor-pointer"
                              title="Đưa lên"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => movePicked(idx, 1)}
                              disabled={idx === pickedIds.length - 1}
                              className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-white disabled:opacity-30 cursor-pointer"
                              title="Đưa xuống"
                            >
                              <ArrowDown size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => togglePick(id)}
                              className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                              title="Bỏ khỏi bộ"
                            >
                              <X size={13} />
                            </button>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Tab 2: Saved Bundles List */
          <div className="flex-1 overflow-y-auto p-4 sm:p-5">
            {loadingBundles ? (
              <div className="py-12 text-center text-sm text-slate-400">
                Đang tải danh sách link đã gộp...
              </div>
            ) : bundles.length === 0 ? (
              <div className="py-12 text-center space-y-3">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                  <Link2 size={22} />
                </div>
                <p className="text-sm text-slate-500">Chưa có link bộ đề gộp nào.</p>
                <button
                  type="button"
                  onClick={resetForNew}
                  className="px-4 py-2 rounded-xl bg-[#0066CC] text-white text-xs font-semibold cursor-pointer"
                >
                  + Tạo link gộp đầu tiên
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {bundles.map((b) => {
                  const fullUrl =
                    typeof window !== 'undefined' ? `${window.location.origin}${b.url}` : b.url
                  return (
                    <div
                      key={b.id}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-[14.5px] font-bold text-slate-900 dark:text-slate-100 break-words">
                          {b.title}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-slate-500">
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                            <FileText size={12} /> {b.quizCount} đề thi
                          </span>
                          {b.subject && (
                            <>
                              <span>·</span>
                              <span>{b.subject}</span>
                            </>
                          )}
                          <span>·</span>
                          <span className="truncate text-[#0066CC] dark:text-blue-400 font-medium">
                            {b.url}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => copyText(fullUrl, b.id)}
                          className="h-8 px-3 rounded-lg bg-[#0066CC] hover:bg-[#0055B3] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          {copiedId === b.id ? <Check size={13} /> : <Copy size={13} />}
                          <span>{copiedId === b.id ? 'Đã copy' : 'Copy link'}</span>
                        </button>
                        <a
                          href={b.url}
                          target="_blank"
                          rel="noreferrer"
                          className="h-8 px-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[12px] font-semibold inline-flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-700"
                        >
                          <ExternalLink size={13} />
                          <span>Mở</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleEditBundle(b)}
                          className="h-8 px-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[12px] font-semibold inline-flex items-center gap-1 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                        >
                          <Edit2 size={13} />
                          <span>Sửa</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteBundle(b.id)}
                          className="h-8 w-8 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-600 hover:border-rose-200 inline-flex items-center justify-center cursor-pointer"
                          title="Xóa link gộp"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Modal Footer */}
        {activeView === 'create' && (
          <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900/40 shrink-0">
            <span className="text-[12px] text-slate-500">
              Đã chọn <strong className="text-slate-800 dark:text-slate-200">{pickedIds.length}</strong> đề ({totalPickedQuestions} câu hỏi)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[13px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || pickedIds.length === 0 || !title.trim()}
                className="h-9 px-4 rounded-xl bg-[#0066CC] hover:bg-[#0055B3] disabled:opacity-50 text-white text-[13px] font-semibold inline-flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Link2 size={15} />
                <span>
                  {saving
                    ? 'Đang tạo...'
                    : editingId
                      ? 'Cập nhật link gộp'
                      : 'Tạo & Lấy link gộp'}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
