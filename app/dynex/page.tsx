import React from 'react'
import { getVerifiedAuthUser } from '@/lib/auth'
import DynexAppClient from './DynexAppClient'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'DYNEX - Hệ Thống Giải Phẫu & Thi Chạy Trạm Y Khoa AI | Dzota Quiz',
  description:
    'Nền tảng học giải phẫu tương tác, Flashcard Anki SM-2 và thi chạy trạm 20 trạm OSCE y khoa bản quyền Nhật Duy',
}

export default async function DynexPage() {
  const user = await getVerifiedAuthUser()
  const currentUser = user
    ? {
        id: user.id,
        email: user.email || undefined,
        name: user.name || user.username,
        role: user.role,
      }
    : null

  return <DynexAppClient initialUser={currentUser} />
}
