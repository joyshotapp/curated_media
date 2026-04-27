'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/shared/Footer'
import NewsletterTemplate from '@/components/newsletter/NewsletterTemplate'
import { newsletters as newslettersApi } from '@/api/client'
import { formatDate } from '@/utils/topicColors'
import { ChevronDown, ChevronUp, Mail } from 'lucide-react'

const STATUS_BADGES = {
  sent:    { label: '已寄出', color: 'bg-green-100 text-green-800 border-green-200' },
  draft:   { label: '草稿',   color: 'bg-gray-100 text-gray-600 border-gray-200' },
  review:  { label: '審核中', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  pending: { label: '待發送', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
}

function NewsletterRow({ newsletter }) {
  const [expanded, setExpanded] = useState(false)
  const status = STATUS_BADGES[newsletter.status] || STATUS_BADGES.draft

  return (
    <div className="border-b border-editorial-border">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-start gap-6 py-6 hover:bg-gray-50 transition-colors px-2 text-left group"
      >
        {/* Date column */}
        <div className="shrink-0 w-24 text-right">
          <div className="text-xs font-black text-[#E85D04] tracking-editorial uppercase">
            {new Date(newsletter.created_date || newsletter.sent_at || Date.now()).toLocaleDateString('zh-TW', { month: 'short', day: 'numeric' })}
          </div>
          <div className="text-xs text-editorial-muted mt-0.5">
            {new Date(newsletter.created_date || newsletter.sent_at || Date.now()).getFullYear()}
          </div>
        </div>

        {/* Vertical line */}
        <div className="shrink-0 flex flex-col items-center self-stretch">
          <div className="w-3 h-3 rounded-full border-2 border-[#1B3A5C] bg-white mt-1" />
          <div className="w-px flex-1 bg-editorial-border" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 mb-1.5">
                <span className={`text-[10px] font-bold tracking-editorial uppercase px-2 py-0.5 border ${status.color}`}>
                  {status.label}
                </span>
                {newsletter.topic && (
                  <span className="text-[10px] text-editorial-muted tracking-editorial uppercase">
                    {newsletter.topic}
                  </span>
                )}
              </div>
              <h3 className="font-black text-editorial-text text-base leading-snug line-clamp-2 group-hover:text-[#1B3A5C] transition-colors">
                {newsletter.subject || newsletter.title || '每週精選電子報'}
              </h3>
              {!expanded && (
                <p className="text-sm text-editorial-muted mt-1.5 line-clamp-1">
                  {newsletter.preview_text || newsletter.summary || ''}
                </p>
              )}
            </div>
            <div className="shrink-0 text-editorial-muted group-hover:text-editorial-text transition-colors">
              {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </div>
          </div>
        </div>
      </button>

      {/* Expanded content */}
      {expanded && (
        <div className="ml-0 sm:ml-[7.5rem] pl-0 sm:pl-6 pb-8 pr-2 border-l-0 sm:border-l border-editorial-border">
          <div className="text-xs text-editorial-muted tracking-editorial uppercase mb-3 flex items-center gap-2 px-2 sm:px-0">
            <Mail size={12} />
            電子報內容預覽
          </div>
          {(newsletter.content || newsletter.body) ? (
            <NewsletterTemplate
              content={newsletter.content || newsletter.body}
              subject={newsletter.subject || newsletter.title}
            />
          ) : (
            <div className="bg-white border border-editorial-border p-6 max-w-2xl text-sm text-editorial-muted">
              （無預覽內容）
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function Newsletters() {
  const { data: newslettersData = [], isLoading } = useQuery({
    queryKey: ['newsletters'],
    queryFn: () => newslettersApi.list({ limit: 30 }),
    select: (d) => d?.items || d?.newsletters || d || [],
  })

  return (
    <div className="min-h-screen bg-editorial-bg">
      <Navbar />

      {/* Page header */}
      <div className="bg-[#1B3A5C] text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
          <div className="flex items-center gap-3 mb-3">
            <Mail size={16} className="text-blue-300" />
            <span className="text-xs tracking-editorial uppercase text-blue-300">電子報紀錄</span>
          </div>
          <h1 className="text-3xl font-black">歷史電子報</h1>
          <p className="text-blue-200 text-sm mt-2">查閱過去所有寄送的個人化電子報</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        {isLoading ? (
          <div className="space-y-4">
            {Array(5).fill(0).map((_, i) => (
              <div key={i} className="animate-pulse flex gap-6 py-6 border-b border-editorial-border">
                <div className="w-20 h-10 bg-gray-200 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 w-16 bg-gray-200" />
                  <div className="h-5 bg-gray-200" />
                  <div className="h-3 w-2/3 bg-gray-100" />
                </div>
              </div>
            ))}
          </div>
        ) : newslettersData.length === 0 ? (
          <div className="py-24 text-center">
            <Mail size={48} className="text-editorial-border mx-auto mb-4" />
            <h3 className="text-xl font-black text-editorial-text mb-2">尚無電子報紀錄</h3>
            <p className="text-editorial-muted text-sm mb-6">完成個人設定後即可開始接收每週精選</p>
            <Link
              href="/profile"
              className="inline-block bg-[#1B3A5C] text-white px-6 py-3 font-bold tracking-editorial uppercase text-sm hover:bg-[#0f2540] transition-colors"
            >
              前往個人設定
            </Link>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-4 mb-8">
              <h2 className="text-xs font-black tracking-wide uppercase text-editorial-muted">
                共 {newslettersData.length} 封
              </h2>
              <div className="h-px flex-1 bg-editorial-border" />
            </div>
            <div>
              {newslettersData.map((n) => (
                <NewsletterRow key={n.id} newsletter={n} />
              ))}
            </div>
          </>
        )}
      </div>

      <Footer />
    </div>
  )
}
