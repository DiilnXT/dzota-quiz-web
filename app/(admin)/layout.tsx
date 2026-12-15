import React from 'react'
import { redirect } from 'next/navigation'
import { getVerifiedAuthUser } from '@/lib/auth'
import AdminNavClient from './AdminNavClient'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getVerifiedAuthUser()
  if (!user) {
    redirect('/login')
  }

  const enhancedSession = {
    id: user.id,
    role: user.role,
    username: user.username,
    email: user.email || undefined,
    name: user.name || user.username,
    avatar: user.avatar || undefined,
    phone: user.phone || undefined,
  }

  return (
    <div className="min-h-screen bg-[#F5F5F7] dark:bg-[#111113] flex flex-col md:flex-row font-sans text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors duration-200">
      <AdminNavClient session={enhancedSession} />
      {/* Main Content Area */}
      <main className="flex-1 min-w-0 overflow-x-hidden md:ml-68 p-3.5 sm:p-6 md:p-8 md:h-screen md:overflow-y-auto bg-transparent pb-24 md:pb-8">
        {children}
      </main>
    </div>
  )
}
