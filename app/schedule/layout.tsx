import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: '排班表',
  description: '用 LINE 登入，排自己要的時段，像 Google 行事曆一樣的共用排班表。',
}

export default function ScheduleLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex-1 bg-white text-gray-900">{children}</div>
}
