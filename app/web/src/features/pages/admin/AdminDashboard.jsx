'use client'

import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { admin, articles as articlesApi, newsletters as nlApi } from '@/api/client'
import AdminLayout from '@/components/admin/AdminLayout'
import { FileText, Mail, Users, TrendingUp, Send, Eye, MousePointerClick, Bookmark } from 'lucide-react'

// Legacy reference screen.
// The active routed admin landing page is `AdminInbox.jsx` via `/admin`.

function StatCard({ label, value, sub, icon: Icon, color = 'blue' }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-700',
    orange: 'bg-orange-50 text-orange-700',
    green: 'bg-green-50 text-green-700',
    purple: 'bg-purple-50 text-purple-700',
  }
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5 flex items-start gap-4">
      <div className={`${colors[color]} p-2.5 rounded-lg`}>
        <Icon size={20} />
      </div>
      <div>
        <p className="text-2xl font-black text-gray-900">{value ?? '—'}</p>
        <p className="text-sm font-medium text-gray-600">{label}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

function BarMini({ value, max, color = '#E85D04' }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="text-xs text-gray-500 w-10 text-right">{value}</span>
    </div>
  )
}

export default function AdminDashboard() {
  const { data: dash, isLoading } = useQuery({ queryKey: ['dashboard'], queryFn: () => admin.dashboard() })
  const { data: kpi } = useQuery({ queryKey: ['kpi'], queryFn: () => admin.kpi() })
  const { data: articlesData } = useQuery({ queryKey: ['articles'], queryFn: () => articlesApi.list() })
  const { data: nlData } = useQuery({ queryKey: ['newsletters'], queryFn: () => nlApi.list() })

  const articleCount = articlesData?.items?.length ?? 0
  const sentCount = (nlData?.items ?? []).filter(n => n.sent_at).length
  const draftCount = (nlData?.items ?? []).filter(n => !n.sent_at).length

  return (
    <AdminLayout>
      <div className="p-8">
        <div className="mb-8">
          <h1 className="text-2xl font-black text-gray-900">營運儀表板</h1>
          <p className="text-sm text-gray-500 mt-1">Curated Media 後台總覽</p>
        </div>

        {/* KPI row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard label="文章總數" value={articleCount} icon={FileText} color="blue" />
          <StatCard label="電子報已發送" value={sentCount} sub={`草稿 ${draftCount} 封`} icon={Send} color="orange" />
          <StatCard label="讀者人數" value={dash?.users_count ?? '—'} icon={Users} color="green" />
          <StatCard label="Pipeline 任務" value={dash?.proposals_count ?? '—'} icon={TrendingUp} color="purple" />
        </div>

        {/* Email performance */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="font-black text-gray-800 mb-4 text-sm uppercase tracking-wide">電子報績效</h2>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="flex items-center gap-1.5 text-gray-600"><Eye size={13} />開信率</span>
                  <span className="font-bold text-gray-800">{kpi?.open_rate ?? 0}%</span>
                </div>
                <BarMini value={kpi?.open_rate ?? 0} max={100} color="#1B3A5C" />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="flex items-center gap-1.5 text-gray-600"><MousePointerClick size={13} />點擊率</span>
                  <span className="font-bold text-gray-800">{kpi?.click_rate ?? 0}%</span>
                </div>
                <BarMini value={kpi?.click_rate ?? 0} max={100} color="#E85D04" />
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="flex items-center gap-1.5 text-gray-600"><Bookmark size={13} />文章收藏</span>
                  <span className="font-bold text-gray-800">{kpi?.save_count ?? 0}</span>
                </div>
                <BarMini value={kpi?.save_count ?? 0} max={Math.max(kpi?.save_count ?? 0, 10)} color="#2D6A4F" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h2 className="font-black text-gray-800 mb-4 text-sm uppercase tracking-wide">系統狀態</h2>
            {isLoading ? (
              <p className="text-sm text-gray-400">載入中…</p>
            ) : (
              <div className="space-y-3">
                {[
                  { label: '文章提案',     value: dash?.proposals_count },
                  { label: '電子報總數',   value: dash?.newsletters_count },
                  { label: '審查記錄',     value: dash?.reviews_count },
                  { label: '人工審核',     value: dash?.manual_checks_count },
                  { label: '發送記錄',     value: dash?.delivery_count },
                  { label: '使用者回饋',   value: dash?.feedback_count },
                ].map(row => (
                  <div key={row.label} className="flex justify-between text-sm">
                    <span className="text-gray-600">{row.label}</span>
                    <span className="font-semibold text-gray-800">{row.value ?? '—'}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent newsletters */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="font-black text-gray-800 mb-4 text-sm uppercase tracking-wide">最近電子報</h2>
          <div className="space-y-2">
            {(nlData?.items ?? []).slice(0, 5).map(nl => (
              <div key={nl.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                <div>
                  <p className="text-sm font-semibold text-gray-800">{nl.subject || nl.title || '每週精選電子報'}</p>
                  <p className="text-xs text-gray-400">
                    {nl.generated_at ? new Date(nl.generated_at).toLocaleDateString('zh-TW') : '—'}
                  </p>
                </div>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                  nl.sent_at ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                }`}>
                  {nl.sent_at ? '已發送' : '草稿'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminLayout>
  )
}
