import dynamic from 'next/dynamic'
import { AdminPageSkeleton } from '@/components/admin/AdminSkeletons'

const AdminInbox = dynamic(() => import('@/features/pages/admin/AdminInbox'), {
  loading: () => <AdminPageSkeleton statCount={4} sectionCount={2} />,
})

export const metadata = {
  title: '收件匣 | Curated Media Admin',
  description: 'Curated Media 編輯總台收件匣，集中處理選題、文章與電子報決策。',
}

export default function AdminPage() {
  return <AdminInbox />
}
