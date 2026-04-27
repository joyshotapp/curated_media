import dynamic from 'next/dynamic'
import { AdminPageSkeleton } from '@/components/admin/AdminSkeletons'

const AdminAnalytics = dynamic(() => import('@/features/pages/admin/AdminAnalytics'), {
  loading: () => <AdminPageSkeleton statCount={4} sectionCount={3} />,
})

export const metadata = {
  title: '數據室 | Curated Media Admin',
  description: '檢視讀者成長、文章表現與電子報成效，支援 Curated Media 內容決策。',
}

export default function AdminAnalyticsPage() {
  return <AdminAnalytics />
}
