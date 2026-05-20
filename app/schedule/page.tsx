import { getSession, isLineConfigured } from '@/lib/schedule/auth'
import ScheduleHeader from '@/components/schedule/ScheduleHeader'
import Calendar from '@/components/schedule/Calendar'

export const dynamic = 'force-dynamic'

const ERROR_MESSAGES: Record<string, string> = {
  line_unconfigured: '尚未設定 LINE 登入，請改用名稱登入。',
  state_mismatch: '登入驗證失敗，請重試。',
  token_exchange: 'LINE 授權失敗，請重試。',
  profile: '無法取得 LINE 個人資料，請重試。',
  name_required: '請輸入名稱。',
}

export default async function SchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const [user, { error }] = await Promise.all([getSession(), searchParams])
  const lineConfigured = isLineConfigured()
  const errorMessage = error ? ERROR_MESSAGES[error] : undefined

  return (
    <div className="mx-auto flex h-[100dvh] max-w-[1400px] flex-col">
      <ScheduleHeader user={user} lineConfigured={lineConfigured} />
      {errorMessage && (
        <p className="mx-4 mt-3 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
          {errorMessage}
        </p>
      )}
      <Calendar user={user} />
    </div>
  )
}
