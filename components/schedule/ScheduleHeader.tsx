import type { SessionUser } from '@/lib/schedule/types'

function Avatar({ user }: { user: SessionUser }) {
  if (user.avatar) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={user.avatar} alt="" className="h-8 w-8 rounded-full object-cover" />
  }
  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500 text-sm font-semibold text-white">
      {user.name.slice(0, 1).toUpperCase()}
    </div>
  )
}

export default function ScheduleHeader({
  user,
  lineConfigured,
}: {
  user: SessionUser | null
  lineConfigured: boolean
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-4 py-3">
      <div>
        <h1 className="text-lg font-bold tracking-tight">排班表</h1>
        <p className="text-xs text-gray-500">用 LINE 登入，排自己要的時段</p>
      </div>

      {user ? (
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Avatar user={user} />
            <span className="text-sm font-medium">{user.name}</span>
          </div>
          <form action="/api/auth/logout" method="post">
            <button
              type="submit"
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              登出
            </button>
          </form>
        </div>
      ) : lineConfigured ? (
        <a
          href="/api/auth/line/login"
          className="inline-flex items-center gap-2 rounded-lg bg-[#06C755] px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#05b34c]"
        >
          <span className="text-base font-bold">LINE</span>
          登入
        </a>
      ) : (
        <form action="/api/auth/mock" method="post" className="flex items-center gap-2">
          <input
            type="text"
            name="name"
            required
            maxLength={40}
            placeholder="輸入你的名字"
            className="w-36 rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            登入
          </button>
        </form>
      )}
    </header>
  )
}
