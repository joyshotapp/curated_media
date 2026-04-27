import dynamic from 'next/dynamic'
import { AdminPageSkeleton } from '@/components/admin/AdminSkeletons'

const AdminArticles = dynamic(() => import('@/features/pages/admin/AdminArticles'), {
  loading: () => <AdminPageSkeleton statCount={4} sectionCount={2} />,
})

export const metadata = {
  title: '文章庫 | Curated Media Admin',
  description: '管理 Curated Media 文章內容、狀態與發佈前編修。',
}

export default function AdminArticlesPage() {
  return <AdminArticles />
}
