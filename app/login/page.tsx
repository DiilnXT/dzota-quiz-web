import React from 'react'
import { redirect } from 'next/navigation'
import { getVerifiedAuthUser } from '@/lib/auth'
import LoginClient from './LoginClient'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Đăng Nhập & Tạo Tài Khoản — Dzota Academy',
  description: 'Cổng đăng nhập thống nhất hệ sinh thái học tập & khảo thí thông minh Dzota.',
}

export default async function LoginPage() {
  const user = await getVerifiedAuthUser()
  if (user) {
    redirect('/dashboard')
  }

  return <LoginClient />
}
