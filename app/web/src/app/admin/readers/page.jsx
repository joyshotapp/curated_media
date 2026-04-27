import dynamic from 'next/dynamic'
import { AdminPageSkeleton } from '@/components/admin/AdminSkeletons'

const AdminReaders = dynamic(() => import('@/features/pages/admin/AdminReaders'), {
  loading: () => <AdminPageSkeleton statCount={4} sectionCount={1} />,
})

export const metadata = {
  title: '讀者管理 | Curated Media Admin',
  description: '檢視讀者輪廓、產業分布與個人化設定，支援內容與電子報調整。',
}

export default function AdminReadersPage() {
  return <AdminReaders />
}
