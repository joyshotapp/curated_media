import dynamic from 'next/dynamic'
import { AdminPageSkeleton } from '@/components/admin/AdminSkeletons'

const AdminNewsletterDesk = dynamic(() => import('@/features/pages/admin/AdminNewsletterDesk'), {
  loading: () => <AdminPageSkeleton statCount={3} sectionCount={1} />,
})

export const metadata = {
  title: '電子報台 | Curated Media Admin',
  description: '管理 Curated Media 電子報草稿、審核、預覽與寄送流程。',
}

export default function AdminNewsletterDeskPage() {
  return <AdminNewsletterDesk />
}
