import dynamic from 'next/dynamic'
import { AdminPageSkeleton } from '@/components/admin/AdminSkeletons'

const AdminAgentRoom = dynamic(() => import('@/features/pages/admin/AdminAgentRoom'), {
  loading: () => <AdminPageSkeleton statCount={4} sectionCount={2} />,
})

export const metadata = {
  title: 'AI 編輯室 | Curated Media Admin',
  description: '監看 AI Scout、Writer、Reviewer 與 Newsletter Editor 等編輯代理人的狀態與設定。',
}

export default function AdminAgentsPage() {
  return <AdminAgentRoom />
}
