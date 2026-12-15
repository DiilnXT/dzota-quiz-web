import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { setSessionCookie, type SessionPayload } from '@/lib/auth'

const SUPER_ADMIN_EMAIL = 'lenhatduy.vietnam@gmail.com'

function sanitizeSessionPayload(
  user: {
    id: string
    role?: string | null
    username: string
    email?: string | null
    name?: string | null
    avatar?: string | null
    phone?: string | null
  },
  overrideRole?: string
): SessionPayload {
  const safeAvatar =
    user.avatar && !user.avatar.startsWith('data:') && user.avatar.length < 300
      ? user.avatar
      : null
  return {
    id: user.id,
    role: overrideRole || user.role || 'STUDENT',
    username: user.username,
    email: user.email ? user.email.trim().toLowerCase() : null,
    name: user.name || user.username,
    avatar: safeAvatar,
    phone: user.phone || null,
  }
}

async function getExpectedGoogleClientId(): Promise<string | null> {
  if (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID) {
    return process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID.trim()
  }
  if (process.env.GOOGLE_CLIENT_ID) {
    return process.env.GOOGLE_CLIENT_ID.trim()
  }
  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key: 'GOOGLE_CLIENT_ID' },
    })
    return setting?.value?.trim() || '900284408463-uie2edl4gq37pkk81a7bkhuud3fooeh2.apps.googleusercontent.com'
  } catch {
    return null
  }
}

/**
 * Cryptographically verify a Google ID Token (GIS credential) directly with Google's tokeninfo endpoint.
 * NEVER trust an unverified client-decoded JWT or raw googleUser object.
 */
async function verifyGoogleCredential(
  credential: string
): Promise<{ email: string; name?: string; picture?: string; sub?: string } | null> {
  try {
    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
      { cache: 'no-store' }
    )
    if (!res.ok) return null
    const info = await res.json()

    if (!info || !info.email) return null
    if (info.email_verified !== true && info.email_verified !== 'true') return null

    const expectedClientId = await getExpectedGoogleClientId()
    if (expectedClientId && info.aud && info.aud !== expectedClientId) {
      console.warn('[auth/login] Google token aud mismatch')
      return null
    }

    return {
      email: String(info.email).trim().toLowerCase(),
      name: info.name ? String(info.name) : undefined,
      picture: info.picture ? String(info.picture) : undefined,
      sub: info.sub ? String(info.sub) : undefined,
    }
  } catch (err) {
    console.error('[auth/login] Google credential verification failed:', err)
    return null
  }
}

/**
 * Verify a Google OAuth Access Token directly with Google's userinfo endpoint.
 */
async function verifyGoogleAccessToken(
  accessToken: string
): Promise<{ email: string; name?: string; picture?: string; sub?: string } | null> {
  try {
    const gRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    })
    if (!gRes.ok) return null
    const info = await gRes.json()
    if (!info || !info.email) return null
    if (info.email_verified === false) return null

    return {
      email: String(info.email).trim().toLowerCase(),
      name: info.name ? String(info.name) : undefined,
      picture: info.picture ? String(info.picture) : undefined,
      sub: info.sub ? String(info.sub) : undefined,
    }
  } catch (err) {
    console.error('[auth/login] Google accessToken verification failed:', err)
    return null
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { username, password, name, email: rawEmail, action } = body

    // ─── 1. ĐĂNG NHẬP BẰNG GOOGLE OAUTH (VERIFIED SERVER-SIDE ONLY) ───────
    // SECURITY: Raw `body.googleUser` is NEVER accepted. Must provide a Google-signed `credential` or `accessToken`.
    let resolvedGoogleUser: { email: string; name?: string; picture?: string; sub?: string } | null = null

    if (body.credential && typeof body.credential === 'string') {
      resolvedGoogleUser = await verifyGoogleCredential(body.credential)
      if (!resolvedGoogleUser) {
        return NextResponse.json(
          { error: 'Mã xác thực Google không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại!' },
          { status: 401 }
        )
      }
    } else if (body.accessToken && typeof body.accessToken === 'string') {
      resolvedGoogleUser = await verifyGoogleAccessToken(body.accessToken)
      if (!resolvedGoogleUser) {
        return NextResponse.json(
          { error: 'Phiên đăng nhập Google không hợp lệ. Vui lòng thử lại!' },
          { status: 401 }
        )
      }
    }

    if (resolvedGoogleUser && resolvedGoogleUser.email) {
      const email = resolvedGoogleUser.email
      const isSuperAdminEmail = email === SUPER_ADMIN_EMAIL

      let user = await prisma.user.findFirst({
        where: {
          OR: [
            { email: { equals: email, mode: 'insensitive' as const } },
            { username: { equals: email, mode: 'insensitive' as const } },
            ...(isSuperAdminEmail
              ? [{ username: { equals: 'DuylniEdu', mode: 'insensitive' as const } }]
              : []),
          ],
        },
      })

      if (!user) {
        const targetUsername = isSuperAdminEmail
          ? 'DuylniEdu'
          : (resolvedGoogleUser.name || email.split('@')[0]).trim()
        let uniqueUsername = targetUsername
        const exists = await prisma.user.findFirst({
          where: { username: { equals: uniqueUsername, mode: 'insensitive' } },
        })
        if (exists && !isSuperAdminEmail) {
          uniqueUsername = `${uniqueUsername}_${Date.now().toString().slice(-4)}`
        }

        user = await prisma.user.create({
          data: {
            username: isSuperAdminEmail ? 'DuylniEdu' : uniqueUsername,
            email,
            name: resolvedGoogleUser.name || (isSuperAdminEmail ? 'Lê Nhật Duy' : uniqueUsername),
            password: 'GOOGLE_OAUTH_USER',
            role: isSuperAdminEmail ? 'ADMIN' : 'STUDENT',
            maxTests: isSuperAdminEmail ? 9999 : 0,
            avatar: resolvedGoogleUser.picture || null,
          },
        })
      } else {
        const updateData: any = {}
        if (!user.email) updateData.email = email
        if (isSuperAdminEmail) {
          updateData.role = 'ADMIN'
          updateData.maxTests = 9999
        } else if (user.role === 'USER') {
          updateData.role = 'STUDENT'
        }
        if (!user.avatar && resolvedGoogleUser.picture) {
          updateData.avatar = resolvedGoogleUser.picture
        }
        if (Object.keys(updateData).length > 0) {
          user = await prisma.user.update({
            where: { id: user.id },
            data: updateData,
          })
        }
      }

      const role = isSuperAdminEmail ? 'ADMIN' : user.role || 'STUDENT'
      const sessionData = sanitizeSessionPayload(user, role)
      await setSessionCookie(sessionData)

      return NextResponse.json({ success: true, ...sessionData })
    }

    // ─── 2. ĐĂNG KÝ TÀI KHOẢN MỚI (STUDENT) ──────────────────────────────
    if (action === 'register') {
      const cleanUsername = String(username || '').trim()
      const cleanPassword = String(password || '').trim()
      const cleanName = String(name || '').trim()
      const cleanEmail = rawEmail
        ? String(rawEmail).trim().toLowerCase()
        : cleanUsername.includes('@')
          ? cleanUsername.toLowerCase()
          : null

      if (!cleanUsername || cleanUsername.length < 3) {
        return NextResponse.json(
          { error: 'Tên tài khoản hoặc Email phải có ít nhất 3 ký tự.' },
          { status: 400 }
        )
      }
      if (!cleanPassword || cleanPassword.length < 4) {
        return NextResponse.json(
          { error: 'Mật khẩu phải có ít nhất 4 ký tự.' },
          { status: 400 }
        )
      }

      // SECURITY: Prevent registering Admin email/username via public register form
      if (
        cleanEmail === SUPER_ADMIN_EMAIL ||
        cleanUsername.toLowerCase() === 'duylniedu'
      ) {
        return NextResponse.json(
          { error: 'Không thể đăng ký tài khoản quản trị bằng biểu mẫu này.' },
          { status: 403 }
        )
      }

      // SECURITY: Prevent account takeover of Classroom-enrolled Gmail addresses!
      // If a Gmail has been added to a classroom, the student MUST verify ownership via Google Sign-In.
      if (cleanEmail) {
        const classroomMatch = await prisma.classroomStudent.findFirst({
          where: { email: { equals: cleanEmail, mode: 'insensitive' } },
          select: { id: true },
        })
        if (classroomMatch) {
          return NextResponse.json(
            {
              error:
                'Gmail này đã được giáo viên thêm vào Lớp học. Để bảo mật chống giả mạo email, vui lòng bấm nút "Tiếp tục với Google" bằng chính Gmail này để vào lớp!',
            },
            { status: 403 }
          )
        }
      }

      const existingUser = await prisma.user.findFirst({
        where: {
          OR: [
            { username: { equals: cleanUsername, mode: 'insensitive' as const } },
            ...(cleanEmail ? [{ email: { equals: cleanEmail, mode: 'insensitive' as const } }] : []),
          ],
        },
      })

      if (existingUser) {
        return NextResponse.json(
          { error: 'Tài khoản hoặc Email này đã được đăng ký. Vui lòng chuyển sang Đăng nhập!' },
          { status: 409 }
        )
      }

      const newUser = await prisma.user.create({
        data: {
          username: cleanUsername,
          email: cleanEmail,
          name: cleanName || (cleanEmail ? cleanEmail.split('@')[0] : cleanUsername),
          password: cleanPassword,
          role: 'STUDENT',
          maxTests: 0,
        },
      })

      const sessionData = sanitizeSessionPayload(newUser, 'STUDENT')
      await setSessionCookie(sessionData)

      return NextResponse.json({ success: true, ...sessionData })
    }

    // ─── 3. ĐĂNG NHẬP BẰNG TÊN TÀI KHOẢN HOẶC EMAIL ─────────────────────
    const cleanInput = String(username || '').trim()
    const rawPass = String(password || '')

    if (!cleanInput || !rawPass) {
      return NextResponse.json(
        { error: 'Vui lòng nhập đầy đủ tài khoản và mật khẩu.' },
        { status: 400 }
      )
    }

    // Reject login with placeholder OAuth password
    if (rawPass.trim() === 'GOOGLE_OAUTH_USER') {
      return NextResponse.json(
        { error: 'Tài khoản Google vui lòng đăng nhập bằng nút Google Sign-In.' },
        { status: 401 }
      )
    }

    let user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: { equals: cleanInput, mode: 'insensitive' } },
          { email: { equals: cleanInput.toLowerCase(), mode: 'insensitive' } },
        ],
      },
    })

    // Khởi tạo tự động Super Admin nếu đăng nhập lần đầu bằng tài khoản gốc
    if (!user && cleanInput.toLowerCase() === 'duylniedu' && rawPass === 'The@2412@') {
      user = await prisma.user.create({
        data: {
          username: 'DuylniEdu',
          password: 'The@2412@',
          role: 'ADMIN',
          maxTests: 9999,
          name: 'Lê Nhật Duy',
        },
      })
    }

    const isSuperAdminAccount =
      user &&
      (user.username.toLowerCase() === 'duylniedu' ||
        user.email?.toLowerCase() === SUPER_ADMIN_EMAIL)

    const passwordMatched =
      user &&
      user.password !== 'GOOGLE_OAUTH_USER' &&
      (user.password === rawPass ||
        user.password === rawPass.trim() ||
        (isSuperAdminAccount && rawPass === 'The@2412@'))

    if (user && passwordMatched) {
      if (isSuperAdminAccount && user.role !== 'ADMIN') {
        user = await prisma.user.update({
          where: { id: user.id },
          data: { role: 'ADMIN', maxTests: 9999 },
        })
      }

      const effectiveRole = isSuperAdminAccount ? 'ADMIN' : user.role || 'STUDENT'
      const sessionData = sanitizeSessionPayload(user, effectiveRole)
      await setSessionCookie(sessionData)

      return NextResponse.json({ success: true, ...sessionData })
    }

    return NextResponse.json(
      { error: 'Tài khoản hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại!' },
      { status: 401 }
    )
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Lỗi máy chủ xác thực' },
      { status: 500 }
    )
  }
}
