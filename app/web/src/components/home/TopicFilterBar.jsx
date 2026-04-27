import React from 'react'
import Link from 'next/link'
import { FileText, Globe } from 'lucide-react'
import { getTopicOptions, REGIONS, TOPIC_COLORS } from '@/utils/topicColors'
import { getContentTypeOptions } from '@/utils/contentTypes'

function buildHomeFilterHref({ topic, region, type, q }) {
  const params = new URLSearchParams()
  if (topic && topic !== '全部') params.set('topic', topic)
  if (region && region !== '全球') params.set('region', region)
  if (type && type !== 'all') params.set('type', type)
  if (q) params.set('q', q)
  const qs = params.toString()
  return qs ? `/?${qs}` : '/'
}

export default function TopicFilterBar({
  activeTopic = '全部',
  activeRegion = '全球',
  activeType = 'all',
  activeQuery = '',
  settings = null
}) {
  const topics = getTopicOptions(settings)
  const contentTypes = getContentTypeOptions(settings)
  const showTypeRow = contentTypes.length > 0 || activeType !== 'all'

  return (
    <section className="bg-[#1B3A5C] py-5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-3">
        {/* Topic row */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="shrink-0">
            <div className="text-[10px] text-blue-300 tracking-wide uppercase">主題</div>
          </div>
          <div className="w-px h-6 bg-white/20 hidden sm:block" />
          <div className="flex flex-wrap gap-1">
            {topics.map((topic) => {
              const isActive = activeTopic === topic
              const color = TOPIC_COLORS[topic]?.bg || '#1B3A5C'
              return (
                <Link
                  key={topic}
                  href={buildHomeFilterHref({ topic, region: activeRegion, type: activeType, q: activeQuery })}
                  className={`px-3 py-1.5 text-[11px] font-bold tracking-wide transition-all whitespace-nowrap ${
                    isActive
                      ? 'text-white border-b-2'
                      : 'text-blue-300 border-b-2 border-transparent hover:text-white hover:border-white/40'
                  }`}
                  style={isActive ? { borderBottomColor: color === '#1B3A5C' ? '#E85D04' : color } : {}}
                >
                  {topic}
                </Link>
              )
            })}
          </div>
        </div>

        {/* Region row */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="shrink-0 flex items-center gap-1.5">
            <Globe size={12} className="text-blue-300" />
            <div className="text-[10px] text-blue-300 tracking-wide uppercase">區域</div>
          </div>
          <div className="w-px h-6 bg-white/20 hidden sm:block" />
          <div className="flex flex-wrap gap-1">
            {REGIONS.map((region) => {
              const isActive = activeRegion === region
              return (
                <Link
                  key={region}
                  href={buildHomeFilterHref({ topic: activeTopic, region, type: activeType, q: activeQuery })}
                  className={`px-3 py-1.5 text-[11px] font-bold tracking-wide transition-all whitespace-nowrap ${
                    isActive
                      ? 'text-white bg-white/15 rounded'
                      : 'text-blue-300 hover:text-white'
                  }`}
                >
                  {region}
                </Link>
              )
            })}
          </div>
        </div>

        {/* Content type row */}
        {showTypeRow && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="shrink-0 flex items-center gap-1.5">
              <FileText size={12} className="text-blue-300" />
              <div className="text-[10px] text-blue-300 tracking-wide uppercase">內容類型</div>
            </div>
            <div className="w-px h-6 bg-white/20 hidden sm:block" />
            <div className="flex flex-wrap gap-1">
              <Link
                href={buildHomeFilterHref({ topic: activeTopic, region: activeRegion, type: 'all', q: activeQuery })}
                className={`px-3 py-1.5 text-[11px] font-bold tracking-wide transition-all whitespace-nowrap ${
                  activeType === 'all'
                    ? 'text-white bg-white/15 rounded'
                    : 'text-blue-300 hover:text-white'
                }`}
              >
                全部類型
              </Link>
              {contentTypes.map((item) => {
                const isActive = activeType === item.id
                return (
                  <Link
                    key={item.id}
                    href={buildHomeFilterHref({ topic: activeTopic, region: activeRegion, type: item.id, q: activeQuery })}
                    className={`px-3 py-1.5 text-[11px] font-bold tracking-wide transition-all whitespace-nowrap ${
                      isActive
                        ? 'text-white bg-[#E85D04] rounded'
                        : 'text-blue-300 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
