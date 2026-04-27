'use client'

import { useReadingProgress } from '@/hooks/useReadingProgress'

export default function ReadingProgressBar() {
  const progress = useReadingProgress()

  return <div className="reading-progress" style={{ width: `${progress}%` }} />
}
