import { Suspense } from 'react'
import { AdminShellSkeleton } from '@/components/admin/AdminSkeletons'
import AdminClientShell from './AdminClientShell'

export const metadata = {
  robots: {
    index: false,
    follow: false,
  },
}

export default function AdminLayout({ children }) {
  return (
    <AdminClientShell>
      <Suspense fallback={<AdminShellSkeleton />}>
        {children}
      </Suspense>
    </AdminClientShell>
  )
}
