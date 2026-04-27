'use client'

import { useEffect, useState } from 'react'
import { AdminShellSkeleton } from '@/components/admin/AdminSkeletons'

export default function AdminClientShell({ children }) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return <AdminShellSkeleton />
  }

  return children
}
