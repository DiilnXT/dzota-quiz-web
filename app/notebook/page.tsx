import React from 'react'
import { redirect } from 'next/navigation'
import { getVerifiedAuthUser } from '@/lib/auth'
import NotebookAppClient from './NotebookAppClient'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'NoteBook ND - Trợ lý AI Ôn Tập & Soạn Thảo Đề Thi Đẳng Cấp',
  description:
    'Giao diện tương tự Google NotebookLM, phân tích tài liệu nguồn sâu sắc và tạo trắc nghiệm chuẩn sư phạm.',
}

export default async function NotebookPage() {
  const user = await getVerifiedAuthUser()
  if (!user) {
    redirect('/login')
  }
  if (user.isStudent) {
    redirect('/dashboard')
  }

  return (
    <main className="w-screen h-screen max-h-screen overflow-hidden bg-slate-50 dark:bg-[#0B0F19] text-slate-800 dark:text-slate-100 flex flex-col">
      <NotebookAppClient currentUser={user} />
    </main>
  )
}
