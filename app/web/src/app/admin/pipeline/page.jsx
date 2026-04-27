import dynamic from 'next/dynamic'
import { AdminPageSkeleton } from '@/components/admin/AdminSkeletons'

const AdminStoryPipeline = dynamic(() => import('@/features/pages/admin/AdminStoryPipeline'), {
  loading: () => <AdminPageSkeleton statCount={4} sectionCount={1} />,
})

export const metadata = {
  title: '選題流水線 | Curated Media Admin',
  description: '追蹤 Curated Media 從選題、撰稿、審核到發布的內容流水線。',
}

export default function AdminPipelinePage() {
  return <AdminStoryPipeline />
}
