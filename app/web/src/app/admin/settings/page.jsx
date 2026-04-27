import dynamic from 'next/dynamic'
import { AdminSettingsSkeleton } from '@/components/admin/AdminSkeletons'

const AdminMediaSettings = dynamic(() => import('@/features/pages/admin/AdminMediaSettings'), {
  loading: () => <AdminSettingsSkeleton />,
})

export const metadata = {
  title: '媒體設定 | Curated Media Admin',
  description: '設定 Curated Media 的來源、主題白名單、電子報頻率與 AI 模型參數。',
}

export default function AdminSettingsPage() {
  return <AdminMediaSettings />
}
