import dynamic from 'next/dynamic'
import { AdminAgendaSkeleton } from '@/components/admin/AdminSkeletons'

const AdminAgenda = dynamic(() => import('@/features/pages/admin/AdminAgenda'), {
  loading: () => <AdminAgendaSkeleton />,
})

export const metadata = {
  title: '選題局 | Curated Media Admin',
  description: '設定本期焦點議題、接收 AI 選題建議，並同步到電子報與編輯流程。',
}

export default function AdminAgendaPage() {
  return <AdminAgenda />
}
