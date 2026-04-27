import dynamic from 'next/dynamic'
import { AdminPageSkeleton } from '@/components/admin/AdminSkeletons'

const AdminCosts = dynamic(() => import('@/features/pages/admin/AdminCosts'), {
  loading: () => <AdminPageSkeleton statCount={4} sectionCount={3} />,
})

export const metadata = {
  title: '營運成本 | Curated Media Admin',
  description: '查看 Curated Media 的 LLM token 使用量、模型分布與成本趨勢。',
}

export default function AdminCostsPage() {
  return <AdminCosts />
}
