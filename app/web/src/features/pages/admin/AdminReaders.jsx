'use client'

import React, { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { admin } from '@/api/client'
import AdminLayout from '@/components/admin/AdminLayout'
import { AdminPageSkeleton } from '@/components/admin/AdminSkeletons'
import {
  AdminPageHeader,
  AdminPageGuide,
  AdminStatCard,
  AdminSection,
  AdminEmptyState,
} from '@/components/admin/AdminUI'
import { Search, Users, Briefcase, Lightbulb, GraduationCap } from 'lucide-react'

const EXPERTISE_LABELS = { beginner: '入門', intermediate: '中階', advanced: '進階', expert: '專家' }
const ACTION_LABELS = { '決策參考': '決策', '市場研究': '市調', '競爭情報': '競情', '投資判斷': '投資', '學習成長': '學習' }

function InterestTag({ tag }) {
  return <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700">{tag}</span>
}

export default function AdminReaders() {
  const [search, setSearch] = useState('')

  const { data, isLoading, isFetched } = useQuery({ queryKey: ['admin-readers'], queryFn: () => admin.readers() })
  const items = (data?.items ?? []).filter(u => {
    const q = search.toLowerCase()
    return !q || u.email?.toLowerCase().includes(q) || u.profession?.toLowerCase().includes(q) || u.industry?.toLowerCase().includes(q)
  })
  const industryEntries = Object.entries(
    (data?.items ?? []).reduce((acc, user) => {
      const industry = user.industry || '未設定'
      acc[industry] = (acc[industry] || 0) + 1
      return acc
    }, {})
  ).sort((a, b) => b[1] - a[1])
  const interestEntries = Object.entries(
    (data?.items ?? []).flatMap((user) => user.interests || []).reduce((acc, interest) => {
      acc[interest] = (acc[interest] || 0) + 1
      return acc
    }, {})
  ).sort((a, b) => b[1] - a[1])
  const expertiseEntries = Object.entries(
    (data?.items ?? []).reduce((acc, user) => {
      const level = user.expertise_level || 'unknown'
      acc[level] = (acc[level] || 0) + 1
      return acc
    }, {})
  ).sort((a, b) => b[1] - a[1])

  if (!isFetched) {
    return (
      <AdminLayout>
        <AdminPageSkeleton statCount={4} sectionCount={1} />
      </AdminLayout>
    )
  }

  return (
    <AdminLayout>
      <div className="p-6 max-w-[1100px] mx-auto">
        <AdminPageHeader
          title="讀者管理"
          description={`目前共 ${data?.items?.length ?? 0} 位讀者。這一頁優先回答三件事：誰在看、想看什麼、內容應該寫到多深。`}
        />

        <AdminPageGuide storageKey="readers" title="讀者管理：認識你的讀者，讓內容更精準">
          這裡顯示所有訂閱電子報的讀者資料，包括他們的產業別、職位層級、關注的議題、以及習慣用什麼方式運用這份電子報（決策參考、市場研究、投資判斷…）。
          <br /><br />
          <strong>如何活用這份資料？</strong>看「產業分布」決定文章切入角度；看「興趣標籤」確認選題是否對路；看「專業程度」調整文字深度（偏向專家讀者就可以減少背景說明）。這一頁純粹是閱讀，不需要手動操作，讀者資料來自訂閱時填寫的問卷。
        </AdminPageGuide>

        {/* Search */}
        <div className="relative mb-5 max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm bg-white"
            placeholder="搜尋 Email、職業、產業…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        {/* Summary cards */}
        {!isLoading && data?.items?.length > 0 && (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 mb-6">
            <AdminStatCard
              icon={Users}
              label="總讀者"
              value={data.items.length}
              hint="已建立後台可辨識輪廓的讀者數。"
              accent="blue"
            />
            <AdminStatCard
              icon={Briefcase}
              label="最大產業"
              value={industryEntries[0]?.[0] || '—'}
              hint={industryEntries[0] ? `${industryEntries[0][1]} 位讀者屬於這個產業。` : '尚無產業資料。'}
              accent="orange"
            />
            <AdminStatCard
              icon={Lightbulb}
              label="熱門興趣"
              value={interestEntries[0]?.[0] || '—'}
              hint={interestEntries[0] ? `${interestEntries[0][1]} 位讀者對這個主題有興趣。` : '尚無興趣標籤資料。'}
              accent="emerald"
            />
            <AdminStatCard
              icon={GraduationCap}
              label="主流熟悉度"
              value={EXPERTISE_LABELS[expertiseEntries[0]?.[0]] || '—'}
              hint={expertiseEntries[0] ? `${expertiseEntries[0][1]} 位讀者落在這個程度。` : '尚無程度資料。'}
              accent="violet"
            />
          </div>
        )}

        {!isLoading && data?.items?.length === 0 && (
          <AdminEmptyState
            icon={Users}
            title="尚無讀者資料"
            description="需要先有讀者建立個人設定與偏好，這裡才會開始累積可供內容決策使用的輪廓。"
          />
        )}

        {/* Table */}
        <AdminSection
          icon={Users}
          title="讀者名單"
          description={search ? `目前顯示 ${items.length} 筆搜尋結果。` : '可依 Email、職業或產業搜尋，快速找到某一類讀者。'}
        >
        <div className="overflow-hidden rounded-lg border border-gray-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase">讀者</th>
                <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase hidden md:table-cell">職業 / 產業</th>
                <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase hidden lg:table-cell">興趣主題</th>
                <th className="text-center px-4 py-3 font-bold text-gray-500 text-xs uppercase hidden md:table-cell">專業程度</th>
                <th className="text-left px-4 py-3 font-bold text-gray-500 text-xs uppercase hidden lg:table-cell">閱讀目的</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={5} className="text-center py-12 text-gray-400">載入中…</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-12 text-gray-400">
                  {search ? '無符合結果' : '尚無讀者資料（需讀者填寫個人設定後才會顯示）'}
                </td></tr>
              ) : items.map(u => (
                <tr key={u.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-[#1B3A5C] flex items-center justify-center text-white text-xs font-black flex-shrink-0">
                        {(u.email || u.profession || '?')[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 text-xs">{u.email || '（無 Email）'}</p>
                        <p className="text-xs text-gray-400">{u.company_size ? `${u.company_size} 人` : ''}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <p className="text-gray-800 font-medium">{u.profession || '—'}</p>
                    <p className="text-xs text-gray-400">{u.industry || '—'}</p>
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell">
                    <div className="flex flex-wrap gap-1">
                      {(u.interests || []).slice(0, 4).map(t => <InterestTag key={t} tag={t} />)}
                      {(u.interests || []).length > 4 && <span className="text-xs text-gray-400">+{u.interests.length - 4}</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-center hidden md:table-cell">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${u.expertise_level === 'expert' ? 'bg-orange-100 text-orange-700' : u.expertise_level === 'intermediate' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'}`}>
                      {EXPERTISE_LABELS[u.expertise_level] || '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500 hidden lg:table-cell">
                    {ACTION_LABELS[u.desired_action] || u.desired_action || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </AdminSection>
      </div>
    </AdminLayout>
  )
}
