import React from 'react'
import { getTopicColor } from '@/utils/topicColors'

export default function TopicTag({ topic, size = 'sm', className = '' }) {
  const { bg, label } = getTopicColor(topic)
  const sizeClass = size === 'lg' ? 'text-xs px-3 py-1' : 'text-[10px] px-2 py-0.5'

  return (
    <span
      className={`inline-block font-black tracking-editorial uppercase ${sizeClass} ${className}`}
      style={{ backgroundColor: bg, color: '#fff' }}
    >
      {label}
    </span>
  )
}
